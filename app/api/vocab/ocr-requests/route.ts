import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions, User } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import VocabOcrRequest from "@/models/VocabOcrRequest";
import VocabWorksheet from "@/models/VocabWorksheet";
import VocabProgress, { type IVocabProgressEntry } from "@/models/VocabProgress";
import { gradeVocabAnswer } from "@/lib/vocab/grader";
import {
  VocabOcrConfigError,
  runVocabCellsOcr,
  runVocabSheetOcr,
} from "@/lib/vocab/ocrEngine";
import { withAudit } from "@/lib/withAudit";

async function checkIsAdmin(email: string, role?: string | null): Promise<boolean> {
  if (role === "admin") return true;
  const dbUser = (await User.findOne({ email }).select("role").lean()) as { role?: string } | null;
  return dbUser?.role === "admin";
}

// 1. AI 채점 요청 목록/단건/건수 조회
async function handleGet(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("mode");
  const id = searchParams.get("id");
  const setId = searchParams.get("setId");
  const countOnly = searchParams.get("countOnly") === "true";
  const isAdmin = await checkIsAdmin(session.user.email, session.user.role);

  if (id) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "유효하지 않은 요청 ID입니다." }, { status: 400 });
    }
    const doc = await VocabOcrRequest.findById(id).lean();
    if (!doc) {
      return NextResponse.json({ success: false, error: "요청을 찾을 수 없습니다." }, { status: 404 });
    }
    if (doc.userEmail !== session.user.email && !isAdmin) {
      return NextResponse.json({ success: false, error: "권한이 없습니다." }, { status: 403 });
    }
    return NextResponse.json({ success: true, request: doc });
  }

  if (mode === "admin") {
    if (!isAdmin) {
      return NextResponse.json({ success: false, error: "관리자 권한이 필요합니다." }, { status: 403 });
    }
    if (countOnly) {
      const pendingCount = await VocabOcrRequest.countDocuments({ status: "pending" });
      return NextResponse.json({ success: true, pendingCount });
    }
    const statusFilter = searchParams.get("status");
    const query: Record<string, unknown> = {};
    if (statusFilter && ["pending", "approved", "rejected"].includes(statusFilter)) {
      query.status = statusFilter;
    }
    const requests = await VocabOcrRequest.find(query)
      .select("-fileDataUrl -cells.imageDataUrl")
      .sort({ status: 1, createdAt: -1 })
      .limit(100)
      .lean();
    const pendingCount = await VocabOcrRequest.countDocuments({ status: "pending" });
    return NextResponse.json({ success: true, requests, pendingCount });
  }

  const query: Record<string, unknown> = { userEmail: session.user.email };
  if (setId) query.setId = setId;
  const requests = await VocabOcrRequest.find(query)
    .select("-fileDataUrl -cells.imageDataUrl")
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  return NextResponse.json({ success: true, requests });
}

// 2. 일반 사용자 AI 채점 승인 요청 제출
async function handlePost(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const body = (await req.json()) as {
    setId: string;
    setTitle: string;
    worksheetId?: string | null;
    sheetCode?: string | null;
    mode: "cells" | "sheet";
    cells?: Array<{ index: number; answerSide: "term" | "meaning"; imageDataUrl: string }>;
    fileDataUrl?: string | null;
    mimeType?: string | null;
    fileName?: string | null;
    expectedCount?: number;
  };

  if (!body.setId || !body.setTitle) {
    return NextResponse.json({ success: false, error: "단어장 정보가 필요합니다." }, { status: 400 });
  }
  if (body.mode === "cells" && (!Array.isArray(body.cells) || body.cells.length === 0)) {
    return NextResponse.json({ success: false, error: "손글씨 이미지가 없습니다." }, { status: 400 });
  }
  if (body.mode === "sheet" && !body.fileDataUrl) {
    return NextResponse.json({ success: false, error: "업로드할 답안지 파일이 없습니다." }, { status: 400 });
  }

  const created = await VocabOcrRequest.create({
    userEmail: session.user.email,
    userName: session.user.name || session.user.email.split("@")[0] || "학습자",
    setId: body.setId,
    setTitle: body.setTitle,
    worksheetId: body.worksheetId || null,
    sheetCode: body.sheetCode || null,
    mode: body.mode,
    cells: body.mode === "cells" ? body.cells || [] : [],
    fileDataUrl: body.mode === "sheet" ? body.fileDataUrl || null : null,
    mimeType: body.mode === "sheet" ? body.mimeType || "image/png" : null,
    fileName: body.mode === "sheet" ? body.fileName || null : null,
    expectedCount: body.expectedCount || (body.cells?.length ?? 0),
    status: "pending",
  });

  const obj = typeof created.toObject === "function" ? created.toObject() : created;
  const { fileDataUrl: _omitFile, cells: _omitCells, ...summary } = obj as Record<string, unknown>;
  void _omitFile;
  void _omitCells;

  return NextResponse.json({ success: true, request: summary }, { status: 201 });
}

// 3. 관리자 승인(즉시 AI OCR 실행 + 채점 반영) 또는 거부
async function handlePatch(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const isAdmin = await checkIsAdmin(session.user.email, session.user.role);
  if (!isAdmin) {
    return NextResponse.json(
      { success: false, error: "관리자만 승인/거부할 수 있습니다." },
      { status: 403 }
    );
  }

  const body = (await req.json()) as {
    _id: string;
    action: "approve" | "reject";
    rejectReason?: string;
  };

  if (!body._id || !mongoose.Types.ObjectId.isValid(body._id)) {
    return NextResponse.json({ success: false, error: "유효한 요청 ID가 필요합니다." }, { status: 400 });
  }

  const requestDoc = await VocabOcrRequest.findById(body._id);
  if (!requestDoc) {
    return NextResponse.json({ success: false, error: "요청을 찾을 수 없습니다." }, { status: 404 });
  }
  if (requestDoc.status !== "pending") {
    return NextResponse.json(
      { success: false, error: "이미 처리된 요청입니다." },
      { status: 400 }
    );
  }

  if (body.action === "reject") {
    requestDoc.status = "rejected";
    requestDoc.rejectReason = (body.rejectReason || "").trim();
    requestDoc.reviewedBy = session.user.email;
    requestDoc.reviewedAt = new Date();
    await requestDoc.save();

    const pendingCount = await VocabOcrRequest.countDocuments({ status: "pending" });
    return NextResponse.json({
      success: true,
      request: {
        _id: String(requestDoc._id),
        status: requestDoc.status,
        rejectReason: requestDoc.rejectReason,
        reviewedBy: requestDoc.reviewedBy,
        reviewedAt: requestDoc.reviewedAt,
      },
      pendingCount,
    });
  }

  if (body.action === "approve") {
    try {
      let provider: "gemini" | "openai" = "gemini";
      let detectedSheetCode: string | null = requestDoc.sheetCode || null;
      let answers: Record<string, string> = {};

      if (requestDoc.mode === "cells") {
        const res = await runVocabCellsOcr(requestDoc.cells || []);
        provider = res.provider;
        answers = res.answers;
      } else {
        if (!requestDoc.fileDataUrl) {
          return NextResponse.json(
            { success: false, error: "답안지 파일 데이터가 존재하지 않습니다." },
            { status: 400 }
          );
        }
        const res = await runVocabSheetOcr({
          fileDataUrl: requestDoc.fileDataUrl,
          mimeType: requestDoc.mimeType || "image/png",
          expectedCount: requestDoc.expectedCount || undefined,
        });
        provider = res.provider;
        detectedSheetCode = res.sheetCode || requestDoc.sheetCode || null;
        answers = res.answers;
      }

      // 연결된 워크시트가 있으면 자동 채점 및 DB 반영
      let targetSheet = null;
      if (requestDoc.worksheetId && mongoose.Types.ObjectId.isValid(requestDoc.worksheetId)) {
        targetSheet = await VocabWorksheet.findById(requestDoc.worksheetId);
      }
      if (!targetSheet && detectedSheetCode) {
        targetSheet = await VocabWorksheet.findOne({
          sheetCode: detectedSheetCode.toUpperCase(),
          userEmail: requestDoc.userEmail,
        });
      }

      let correct: number | undefined;
      let total: number | undefined;
      let accuracy: number | undefined;

      if (targetSheet) {
        const updatedItems = targetSheet.items.map((it: {
          index: number;
          entryId: string;
          term: string;
          meaning: string;
          promptSide: "term" | "meaning";
          userAnswer?: string;
        }) => {
          const ocrVal = (answers[String(it.index)] ?? it.userAnswer ?? "").trim();
          const answerSide = it.promptSide === "term" ? "meaning" : "term";
          const expected = answerSide === "term" ? it.term : it.meaning;
          return {
            index: it.index,
            entryId: it.entryId || "",
            term: it.term,
            meaning: it.meaning,
            promptSide: it.promptSide,
            ocrText: ocrVal,
            userAnswer: ocrVal,
            isCorrect: gradeVocabAnswer(ocrVal, expected, answerSide),
          };
        });

        const c = updatedItems.filter((i: { isCorrect: boolean }) => i.isCorrect).length;
        const t = updatedItems.length;
        const a = t > 0 ? Math.round((c / t) * 100) : 0;

        correct = c;
        total = t;
        accuracy = a;

        targetSheet.items = updatedItems;
        targetSheet.score = { correct: c, total: t, accuracy: a };
        targetSheet.gradedAt = new Date();
        targetSheet.markModified("items");
        await targetSheet.save();
        requestDoc.worksheetId = String(targetSheet._id);
        requestDoc.sheetCode = targetSheet.sheetCode;

        // 승인·채점된 결과를 요청자의 최근 5회 시험 기록(VocabProgress)에도 자동 반영
        let progressDoc = await VocabProgress.findOne({
          userEmail: requestDoc.userEmail,
          setId: requestDoc.setId,
        });
        if (!progressDoc) {
          progressDoc = await VocabProgress.create({
            userEmail: requestDoc.userEmail,
            setId: requestDoc.setId,
            items: [],
          });
        }
        const pItems: IVocabProgressEntry[] = Array.isArray(progressDoc.items)
          ? [...progressDoc.items]
          : [];
        const pIndex = new Map<string, number>();
        pItems.forEach((p, idx) => pIndex.set(p.entryKey, idx));
        const now = new Date();
        for (const it of updatedItems) {
          const entryKey = (it.entryId || it.term || "").trim();
          if (!entryKey) continue;
          const foundIdx = pIndex.get(entryKey);
          if (foundIdx !== undefined) {
            const existing = pItems[foundIdx];
            pItems[foundIdx] = {
              entryKey,
              mastered: Boolean(existing.mastered),
              recentResults: [...(existing.recentResults || []), Boolean(it.isCorrect)].slice(-5),
              updatedAt: now,
            };
          } else {
            pIndex.set(entryKey, pItems.length);
            pItems.push({
              entryKey,
              mastered: false,
              recentResults: [Boolean(it.isCorrect)],
              updatedAt: now,
            });
          }
        }
        progressDoc.items = pItems;
        progressDoc.markModified("items");
        await progressDoc.save();
      }

      requestDoc.status = "approved";
      requestDoc.reviewedBy = session.user.email;
      requestDoc.reviewedAt = new Date();
      requestDoc.ocrResult = {
        provider,
        detectedSheetCode,
        answers,
        ...(total !== undefined ? { correct, total, accuracy } : {}),
      };
      requestDoc.markModified("ocrResult");
      await requestDoc.save();

      const pendingCount = await VocabOcrRequest.countDocuments({ status: "pending" });
      return NextResponse.json({
        success: true,
        request: {
          _id: String(requestDoc._id),
          status: requestDoc.status,
          sheetCode: requestDoc.sheetCode,
          reviewedBy: requestDoc.reviewedBy,
          reviewedAt: requestDoc.reviewedAt,
          ocrResult: requestDoc.ocrResult,
        },
        pendingCount,
      });
    } catch (err) {
      if (err instanceof VocabOcrConfigError) {
        return NextResponse.json(
          { success: false, code: err.code, error: err.message },
          { status: err.code === "AI_NOT_CONFIGURED" ? 503 : 400 }
        );
      }
      console.error("PATCH /api/vocab/ocr-requests approve error:", err);
      return NextResponse.json(
        {
          success: false,
          error: err instanceof Error ? err.message : "AI 채점 실행 중 오류가 발생했습니다.",
        },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ success: false, error: "지원하지 않는 액션입니다." }, { status: 400 });
}

// 4. 대기 중인 본인 요청 취소 또는 관리자 삭제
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

  const doc = await VocabOcrRequest.findById(id);
  if (!doc) {
    return NextResponse.json({ success: false, error: "요청을 찾을 수 없습니다." }, { status: 404 });
  }

  const isAdmin = await checkIsAdmin(session.user.email, session.user.role);
  if (!isAdmin && doc.userEmail !== session.user.email) {
    return NextResponse.json({ success: false, error: "권한이 없습니다." }, { status: 403 });
  }

  await VocabOcrRequest.findByIdAndDelete(id);
  return NextResponse.json({ success: true });
}

export const GET = withAudit(handleGet, "영단어 AI 채점 요청 조회");
export const POST = withAudit(handlePost, "영단어 AI 채점 요청 등록");
export const PATCH = withAudit(handlePatch, "영단어 AI 채점 요청 승인·거부");
export const DELETE = withAudit(handleDelete, "영단어 AI 채점 요청 삭제");
