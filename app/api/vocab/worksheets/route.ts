import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import VocabWorksheet, { type VocabWorksheetMode } from "@/models/VocabWorksheet";
import { generateSheetCode, gradeVocabAnswer } from "@/lib/vocab/grader";
import { withAudit } from "@/lib/withAudit";

// 1. 내 워크시트 목록 또는 시트코드/ID 단건 조회
async function handleGet(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const setId = searchParams.get("setId");

  if (code) {
    const cleanCode = code.trim().toUpperCase();
    const sheet = await VocabWorksheet.findOne({
      sheetCode: cleanCode,
      userEmail: session.user.email,
    }).lean();
    if (!sheet) {
      return NextResponse.json(
        { success: false, error: `워크시트 코드(${cleanCode})를 찾을 수 없습니다.` },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, worksheet: sheet });
  }

  const query: Record<string, unknown> = { userEmail: session.user.email };
  if (setId) query.setId = setId;

  const worksheets = await VocabWorksheet.find(query)
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return NextResponse.json({ success: true, worksheets });
}

// 2. 새 셔플 워크시트 저장 (내보내기·채점용 고유 코드 발급)
async function handlePost(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const body = (await req.json()) as {
    setId: string;
    setTitle: string;
    mode: VocabWorksheetMode;
    items: {
      index: number;
      entryId?: string;
      term: string;
      meaning: string;
      promptSide: "term" | "meaning";
      userAnswer?: string;
      ocrText?: string;
      isCorrect?: boolean | null;
    }[];
    autoGrade?: boolean;
  };

  if (!body.setId || !Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json({ success: false, error: "출제 항목이 필요합니다." }, { status: 400 });
  }

  let sheetCode = generateSheetCode();
  for (let i = 0; i < 5; i++) {
    const exists = await VocabWorksheet.exists({ sheetCode });
    if (!exists) break;
    sheetCode = generateSheetCode();
  }

  const normalizedItems = body.items.map((item, idx) => {
    const answerSide = item.promptSide === "term" ? "meaning" : "term";
    const expected = answerSide === "term" ? item.term : item.meaning;
    const ans = item.userAnswer || "";
    const isCorrect =
      body.autoGrade
        ? gradeVocabAnswer(ans, expected, answerSide)
        : typeof item.isCorrect === "boolean"
        ? item.isCorrect
        : null;

    return {
      index: item.index || idx + 1,
      entryId: item.entryId || "",
      term: item.term,
      meaning: item.meaning,
      promptSide: item.promptSide,
      userAnswer: ans,
      ocrText: item.ocrText || "",
      isCorrect,
    };
  });

  let score = null;
  let gradedAt = null;
  if (body.autoGrade) {
    const correct = normalizedItems.filter((it) => it.isCorrect === true).length;
    const total = normalizedItems.length;
    score = {
      correct,
      total,
      accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
    };
    gradedAt = new Date();
  }

  const created = await VocabWorksheet.create({
    sheetCode,
    userEmail: session.user.email,
    setId: body.setId,
    setTitle: body.setTitle || "영단어 워크시트",
    mode: body.mode || "mixed",
    items: normalizedItems,
    score,
    gradedAt,
  });

  return NextResponse.json({ success: true, worksheet: created }, { status: 201 });
}

// 3. 채점 결과 저장 / 수동 정정 반영
async function handlePatch(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const body = (await req.json()) as {
    _id: string;
    items: {
      index: number;
      entryId?: string;
      term: string;
      meaning: string;
      promptSide: "term" | "meaning";
      userAnswer?: string;
      ocrText?: string;
      isCorrect?: boolean | null;
    }[];
  };

  if (!body._id || !mongoose.Types.ObjectId.isValid(body._id)) {
    return NextResponse.json({ success: false, error: "유효한 워크시트 ID가 필요합니다." }, { status: 400 });
  }

  const sheet = await VocabWorksheet.findOne({
    _id: body._id,
    userEmail: session.user.email,
  });
  if (!sheet) {
    return NextResponse.json({ success: false, error: "워크시트를 찾을 수 없습니다." }, { status: 404 });
  }

  const updatedItems = (body.items || []).map((it, idx) => {
    const answerSide = it.promptSide === "term" ? "meaning" : "term";
    const expected = answerSide === "term" ? it.term : it.meaning;
    const ans = typeof it.userAnswer === "string" ? it.userAnswer : "";
    const isCorrect =
      typeof it.isCorrect === "boolean"
        ? it.isCorrect
        : gradeVocabAnswer(ans, expected, answerSide);

    return {
      index: it.index || idx + 1,
      entryId: it.entryId || "",
      term: it.term,
      meaning: it.meaning,
      promptSide: it.promptSide,
      userAnswer: ans,
      ocrText: it.ocrText || "",
      isCorrect,
    };
  });

  const correct = updatedItems.filter((it) => it.isCorrect === true).length;
  const total = updatedItems.length;

  sheet.items = updatedItems;
  sheet.score = {
    correct,
    total,
    accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
  };
  sheet.gradedAt = new Date();
  sheet.markModified("items");
  await sheet.save();

  return NextResponse.json({ success: true, worksheet: sheet });
}

// 4. 워크시트 삭제
async function handleDelete(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ success: false, error: "유효한 ID가 필요합니다." }, { status: 400 });
  }

  const deleted = await VocabWorksheet.findOneAndDelete({
    _id: id,
    userEmail: session.user.email,
  });
  if (!deleted) {
    return NextResponse.json({ success: false, error: "워크시트를 찾을 수 없습니다." }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}

export const GET = withAudit(handleGet, "영단어 워크시트 조회");
export const POST = withAudit(handlePost, "영단어 워크시트 생성");
export const PATCH = withAudit(handlePatch, "영단어 워크시트 채점 저장");
export const DELETE = withAudit(handleDelete, "영단어 워크시트 삭제");
