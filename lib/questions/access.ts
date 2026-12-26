import dbConnect from "@/lib/mongodb";
import { User } from "@/lib/auth";
import Question from "@/models/Question";
import QuestionAccessGrant, { type IQuestionAccessPair } from "@/models/QuestionAccessGrant";
import { buildQuestionPackKey, getSharedAccess } from "@/lib/sharing/access";

export interface NormalizedQuestionGrant {
  grantAll: boolean;
  grants: IQuestionAccessPair[];
  note: string;
}

export interface QuestionCatalogSubject {
  subject: string;
  examTypes: Array<{ examType: string; questionCount: number }>;
  totalQuestions: number;
}

export function normalizeAccessEmail(email?: string | null): string {
  return (email || "").trim().toLowerCase();
}

export function sanitizeAccessPairs(raw: unknown): IQuestionAccessPair[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: IQuestionAccessPair[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const subject = String((item as { subject?: unknown }).subject || "").trim();
    const examType = String((item as { examType?: unknown }).examType || "").trim();
    if (!subject || !examType) continue;
    const key = `${subject}\0${examType}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ subject, examType });
  }

  return result;
}

export async function checkIsQuestionAdmin(
  email?: string | null,
  role?: string | null
): Promise<boolean> {
  if (role === "admin") return true;
  const normalized = normalizeAccessEmail(email);
  if (!normalized) return false;
  await dbConnect();
  const dbUser = (await User.findOne({ email: normalized })
    .select("role")
    .lean()) as { role?: string } | null;
  return dbUser?.role === "admin";
}

export async function getUserQuestionGrant(
  email?: string | null
): Promise<NormalizedQuestionGrant> {
  const normalized = normalizeAccessEmail(email);
  if (!normalized) {
    return { grantAll: false, grants: [], note: "" };
  }
  await dbConnect();
  const doc = (await QuestionAccessGrant.findOne({ userEmail: normalized }).lean()) as {
    grantAll?: boolean;
    grants?: IQuestionAccessPair[];
    note?: string;
  } | null;

  if (!doc) {
    return { grantAll: false, grants: [], note: "" };
  }

  return {
    grantAll: Boolean(doc.grantAll),
    grants: sanitizeAccessPairs(doc.grants),
    note: doc.note || "",
  };
}

export async function buildAllowedQuestionsFilter(
  email?: string | null
): Promise<Record<string, unknown> | null> {
  const grant = await getUserQuestionGrant(email);
  if (grant.grantAll) {
    return { scope: { $ne: "personal" }, isActive: { $ne: false } };
  }
  if (grant.grants.length === 0) {
    return null;
  }
  return {
    scope: { $ne: "personal" },
    isActive: { $ne: false },
    $or: grant.grants.map((g) => ({
      subject: g.subject,
      examType: g.examType,
    })),
  };
}

export async function canUserAccessQuestion(
  email?: string | null,
  role?: string | null,
  question?: {
    scope?: string;
    ownerEmail?: string;
    subject?: string;
    examType?: string;
    isActive?: boolean;
  } | null
): Promise<boolean> {
  if (!question) return false;
  const normalized = normalizeAccessEmail(email);

  // 개인 제작 문제(scope === "personal")는 작성자 본인 또는 직접/그룹 공유받은 사용자만 접근 허용
  if (question.scope === "personal") {
    if (!normalized) return false;
    const owner = normalizeAccessEmail(question.ownerEmail);
    if (owner && owner === normalized) return true;
    const subject = (question.subject || "").trim();
    const examType = (question.examType || "").trim();
    if (!owner || !subject || !examType) return false;
    const packKey = buildQuestionPackKey(owner, subject, examType);
    const shared = await getSharedAccess("question_pack", packKey, normalized);
    return shared.canRead;
  }

  if (await checkIsQuestionAdmin(email, role)) return true;
  if (question.isActive === false) return false;

  const grant = await getUserQuestionGrant(email);
  if (grant.grantAll) return true;

  const subject = (question.subject || "").trim();
  const examType = (question.examType || "").trim();
  return grant.grants.some((g) => g.subject === subject && g.examType === examType);
}

export async function listQuestionCatalog(): Promise<QuestionCatalogSubject[]> {
  await dbConnect();
  const rows = (await Question.aggregate([
    {
      $match: {
        scope: { $ne: "personal" },
        subject: { $exists: true, $ne: "" },
        examType: { $exists: true, $ne: "" },
      },
    },
    {
      $group: {
        _id: { subject: "$subject", examType: "$examType" },
        questionCount: { $sum: 1 },
      },
    },
    { $sort: { "_id.subject": 1, "_id.examType": -1 } },
  ])) as Array<{ _id: { subject: string; examType: string }; questionCount: number }>;

  const map = new Map<string, QuestionCatalogSubject>();
  for (const row of rows) {
    const subject = row._id.subject;
    const examType = row._id.examType;
    let entry = map.get(subject);
    if (!entry) {
      entry = { subject, examTypes: [], totalQuestions: 0 };
      map.set(subject, entry);
    }
    entry.examTypes.push({ examType, questionCount: row.questionCount });
    entry.totalQuestions += row.questionCount;
  }

  return Array.from(map.values());
}
