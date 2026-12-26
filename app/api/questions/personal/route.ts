import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Question from "@/models/Question";
import SharedResource from "@/models/SharedResource";
import { withAudit } from "@/lib/withAudit";
import {
  buildQuestionPackKey,
  getSharedAccess,
  listSharedWithUser,
  normalizeEmail,
} from "@/lib/sharing/access";

interface RawPersonalQuestion {
  _id: mongoose.Types.ObjectId;
  scope?: string;
  ownerEmail?: string;
  ownerName?: string;
  subject?: string;
  examType?: string;
  questionNumber?: number;
  questionType?: "multiple-choice" | "short-answer";
  title?: string;
  codeSnippet?: string;
  imageUrl?: string;
  options?: string[];
  correctAnswer?: string[];
  explanation?: string;
}

function groupQuestionsIntoPacks(
  questions: RawPersonalQuestion[],
  relation: "mine" | "shared",
  permissionMap?: Map<string, "viewer" | "editor">
) {
  const map = new Map<
    string,
    {
      packKey: string;
      ownerEmail: string;
      ownerName: string;
      subject: string;
      examType: string;
      relation: "mine" | "shared";
      permission: "owner" | "editor" | "viewer";
      questionCount: number;
      questions: RawPersonalQuestion[];
    }
  >();

  for (const q of questions) {
    const ownerEmail = normalizeEmail(q.ownerEmail);
    const subject = (q.subject || "").trim();
    const examType = (q.examType || "").trim();
    if (!ownerEmail || !subject || !examType) continue;
    const packKey = buildQuestionPackKey(ownerEmail, subject, examType);
    let pack = map.get(packKey);
    if (!pack) {
      const perm =
        relation === "mine" ? "owner" : permissionMap?.get(packKey) || "viewer";
      pack = {
        packKey,
        ownerEmail,
        ownerName: q.ownerName || ownerEmail.split("@")[0],
        subject,
        examType,
        relation,
        permission: perm,
        questionCount: 0,
        questions: [],
      };
      map.set(packKey, pack);
    }
    pack.questions.push(q);
    pack.questionCount += 1;
  }

  return Array.from(map.values()).sort((a, b) =>
    `${a.subject} ${a.examType}`.localeCompare(`${b.subject} ${b.examType}`, "ko")
  );
}

async function handleGet() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const userEmail = normalizeEmail(session.user.email);

  const [myQuestions, sharedEntries] = await Promise.all([
    Question.find({ scope: "personal", ownerEmail: userEmail })
      .sort({ subject: 1, examType: 1, questionNumber: 1 })
      .lean<RawPersonalQuestion[]>(),
    listSharedWithUser("question_pack", userEmail),
  ]);

  const sharedPermissionMap = new Map<string, "viewer" | "editor">();
  const sharedConditions: Array<Record<string, unknown>> = [];

  for (const entry of sharedEntries) {
    const meta = entry.meta as { subject?: string; examType?: string; ownerEmail?: string } | undefined;
    const owner = normalizeEmail(meta?.ownerEmail || entry.ownerEmail);
    const subject = (meta?.subject || "").trim();
    const examType = (meta?.examType || "").trim();
    if (!owner || !subject || !examType) continue;

    const key = buildQuestionPackKey(owner, subject, examType);
    const prevPerm = sharedPermissionMap.get(key);
    const nextPerm = prevPerm === "editor" || entry.permission === "editor" ? "editor" : "viewer";
    sharedPermissionMap.set(key, nextPerm);

    if (!prevPerm) {
      sharedConditions.push({
        scope: "personal",
        ownerEmail: owner,
        subject,
        examType,
      });
    }
  }

  const sharedQuestions =
    sharedConditions.length > 0
      ? await Question.find({ $or: sharedConditions })
          .sort({ subject: 1, examType: 1, questionNumber: 1 })
          .lean<RawPersonalQuestion[]>()
      : [];

  return NextResponse.json({
    success: true,
    myPacks: groupQuestionsIntoPacks(myQuestions, "mine"),
    sharedPacks: groupQuestionsIntoPacks(sharedQuestions, "shared", sharedPermissionMap),
  });
}

async function handlePost(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const userEmail = normalizeEmail(session.user.email);
  const userName = session.user.name || userEmail.split("@")[0];
  const body = await req.json().catch(() => ({}));

  // 공유받은 문제 세트를 내 문제로 1클릭 복제
  if (body.action === "clone") {
    const sourceOwner = normalizeEmail(body.sourceOwnerEmail);
    const sourceSubject = String(body.sourceSubject || "").trim();
    const sourceExamType = String(body.sourceExamType || "").trim();
    const targetSubject = String(body.targetSubject || sourceSubject).trim();
    const targetExamType = String(body.targetExamType || `${sourceExamType} (복사본)`).trim();

    if (!sourceOwner || !sourceSubject || !sourceExamType) {
      return NextResponse.json({ error: "복사할 원본 세트 정보가 필요합니다." }, { status: 400 });
    }

    if (sourceOwner !== userEmail) {
      const key = buildQuestionPackKey(sourceOwner, sourceSubject, sourceExamType);
      const access = await getSharedAccess("question_pack", key, userEmail);
      if (!access.canRead) {
        return NextResponse.json({ error: "공유받은 문제 세트만 복사할 수 있습니다." }, { status: 403 });
      }
    }

    const originals = await Question.find({
      scope: "personal",
      ownerEmail: sourceOwner,
      subject: sourceSubject,
      examType: sourceExamType,
    })
      .sort({ questionNumber: 1 })
      .lean<RawPersonalQuestion[]>();

    if (originals.length === 0) {
      return NextResponse.json({ error: "복사할 문제가 없습니다." }, { status: 404 });
    }

    const docs = originals.map((q, idx) => ({
      scope: "personal",
      ownerEmail: userEmail,
      ownerName: userName,
      subject: targetSubject,
      examType: targetExamType,
      questionNumber: q.questionNumber || idx + 1,
      questionType: q.questionType || "multiple-choice",
      title: q.title || "제목 없음",
      codeSnippet: q.codeSnippet || "",
      imageUrl: q.imageUrl || "",
      options: q.questionType === "short-answer" ? [] : q.options || ["", "", "", ""],
      correctAnswer: q.correctAnswer && q.correctAnswer.length > 0 ? q.correctAnswer : ["1"],
      explanation: q.explanation || "",
      isActive: true,
      history: [],
    }));

    await Question.insertMany(docs);
    return NextResponse.json({ success: true, copiedCount: docs.length }, { status: 201 });
  }

  // 단건 개인 문제 생성
  const subject = String(body.subject || "").trim();
  const examType = String(body.examType || "").trim();
  const title = String(body.title || "").trim();
  const questionType = body.questionType === "short-answer" ? "short-answer" : "multiple-choice";
  const targetOwnerEmail = normalizeEmail(body.ownerEmail || userEmail);

  if (!subject || !examType || !title) {
    return NextResponse.json(
      { error: "과목, 회차, 문제 내용을 모두 입력해 주세요." },
      { status: 400 }
    );
  }

  if (targetOwnerEmail !== userEmail) {
    const packKey = buildQuestionPackKey(targetOwnerEmail, subject, examType);
    const access = await getSharedAccess("question_pack", packKey, userEmail);
    if (!access.canEdit) {
      return NextResponse.json({ error: "이 문제 세트에 추가할 권한이 없습니다." }, { status: 403 });
    }
  }

  const options =
    questionType === "short-answer"
      ? []
      : Array.isArray(body.options)
      ? body.options.map((o: unknown) => String(o || "").trim()).filter(Boolean)
      : [];

  if (questionType === "multiple-choice" && options.length < 2) {
    return NextResponse.json(
      { error: "객관식 문제는 최소 2개 이상의 보기를 입력해 주세요." },
      { status: 400 }
    );
  }

  const correctAnswer = Array.isArray(body.correctAnswer)
    ? body.correctAnswer.map((a: unknown) => String(a || "").trim()).filter(Boolean)
    : typeof body.correctAnswer === "string" && body.correctAnswer.trim()
    ? [body.correctAnswer.trim()]
    : [];

  if (correctAnswer.length === 0) {
    return NextResponse.json({ error: "정답을 입력해 주세요." }, { status: 400 });
  }

  let questionNumber = Number(body.questionNumber);
  if (!Number.isFinite(questionNumber) || questionNumber < 1) {
    const last = (await Question.findOne({
      scope: "personal",
      ownerEmail: targetOwnerEmail,
      subject,
      examType,
    })
      .sort({ questionNumber: -1 })
      .select("questionNumber")
      .lean()) as { questionNumber?: number } | null;
    questionNumber = (last?.questionNumber || 0) + 1;
  }

  const created = await Question.create({
    scope: "personal",
    ownerEmail: targetOwnerEmail,
    ownerName: targetOwnerEmail === userEmail ? userName : undefined,
    subject,
    examType,
    questionNumber,
    questionType,
    title,
    codeSnippet: typeof body.codeSnippet === "string" ? body.codeSnippet : "",
    imageUrl: typeof body.imageUrl === "string" ? body.imageUrl.trim() : "",
    options,
    correctAnswer,
    explanation: typeof body.explanation === "string" ? body.explanation.trim() : "",
    isActive: true,
    history: [],
  });

  return NextResponse.json({ success: true, question: created, data: created }, { status: 201 });
}

async function handlePut(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const userEmail = normalizeEmail(session.user.email);
  const body = await req.json().catch(() => ({}));
  const id = String(body._id || body.id || "");

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "유효한 문제 ID가 필요합니다." }, { status: 400 });
  }

  const existing = await Question.findById(id);
  if (!existing || existing.scope !== "personal") {
    return NextResponse.json({ error: "수정할 개인 문제를 찾을 수 없습니다." }, { status: 404 });
  }

  const owner = normalizeEmail(existing.ownerEmail);
  if (owner !== userEmail) {
    const key = buildQuestionPackKey(owner, existing.subject || "", existing.examType || "");
    const access = await getSharedAccess("question_pack", key, userEmail);
    if (!access.canEdit) {
      return NextResponse.json({ error: "수정 권한이 없습니다." }, { status: 403 });
    }
  }

  if (typeof body.subject === "string" && body.subject.trim()) {
    existing.subject = body.subject.trim();
  }
  if (typeof body.examType === "string" && body.examType.trim()) {
    existing.examType = body.examType.trim();
  }
  if (typeof body.title === "string" && body.title.trim()) {
    existing.title = body.title.trim();
  }
  if (Number.isFinite(Number(body.questionNumber)) && Number(body.questionNumber) >= 1) {
    existing.questionNumber = Number(body.questionNumber);
  }
  if (body.questionType === "short-answer" || body.questionType === "multiple-choice") {
    existing.questionType = body.questionType;
  }
  if (typeof body.codeSnippet === "string") {
    existing.codeSnippet = body.codeSnippet;
  }
  if (typeof body.imageUrl === "string") {
    existing.imageUrl = body.imageUrl.trim();
  }
  if (typeof body.explanation === "string") {
    existing.explanation = body.explanation.trim();
  }
  if (Array.isArray(body.options)) {
    existing.options = body.options.map((o: unknown) => String(o || "").trim()).filter(Boolean);
  }
  if (Array.isArray(body.correctAnswer)) {
    existing.correctAnswer = body.correctAnswer
      .map((a: unknown) => String(a || "").trim())
      .filter(Boolean);
  }

  await existing.save();
  return NextResponse.json({ success: true, question: existing, data: existing });
}

async function handleDelete(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const userEmail = normalizeEmail(session.user.email);
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const subject = searchParams.get("subject");
  const examType = searchParams.get("examType");

  if (id) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "유효한 문제 ID가 필요합니다." }, { status: 400 });
    }
    const existing = await Question.findById(id);
    if (!existing || existing.scope !== "personal") {
      return NextResponse.json({ error: "삭제할 개인 문제를 찾을 수 없습니다." }, { status: 404 });
    }
    const owner = normalizeEmail(existing.ownerEmail);
    if (owner !== userEmail) {
      const key = buildQuestionPackKey(owner, existing.subject || "", existing.examType || "");
      const access = await getSharedAccess("question_pack", key, userEmail);
      if (!access.canEdit) {
        return NextResponse.json({ error: "삭제 권한이 없습니다." }, { status: 403 });
      }
    }
    await Question.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  }

  if (subject && examType) {
    await Question.deleteMany({
      scope: "personal",
      ownerEmail: userEmail,
      subject,
      examType,
    });
    const key = buildQuestionPackKey(userEmail, subject, examType);
    await SharedResource.deleteMany({
      resourceType: "question_pack",
      resourceKey: key,
      ownerEmail: userEmail,
    });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "삭제할 문제 ID 또는 과목·회차가 필요합니다." }, { status: 400 });
}

export const GET = withAudit(handleGet, "개인/공유 문제 목록 조회");
export const POST = withAudit(handlePost, "개인 문제 생성/세트 복사");
export const PUT = withAudit(handlePut, "개인 문제 수정");
export const DELETE = withAudit(handleDelete, "개인 문제 삭제");
