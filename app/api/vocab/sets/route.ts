import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions, User } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import VocabSet from "@/models/VocabSet";
import { withAudit } from "@/lib/withAudit";
import { getSharedAccess, listSharedWithUser, normalizeEmail } from "@/lib/sharing/access";

async function checkIsAdmin(email: string, role?: string | null): Promise<boolean> {
  if (role === "admin") return true;
  const dbUser = (await User.findOne({ email }).select("role").lean()) as { role?: string } | null;
  return dbUser?.role === "admin";
}

function sanitizeEntries(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const e = item as Record<string, unknown>;
      return {
        term: typeof e.term === "string" ? e.term.trim() : "",
        meaning: typeof e.meaning === "string" ? e.meaning.trim() : "",
        example: typeof e.example === "string" ? e.example.trim() : "",
        note: typeof e.note === "string" ? e.note.trim() : "",
      };
    })
    .filter((e) => e.term && e.meaning);
}

// 1. 단어 세트 목록 또는 단건 조회
async function handleGet(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const mode = searchParams.get("mode");
  const isAdmin = await checkIsAdmin(session.user.email, session.user.role);

  if (id) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "유효하지 않은 ID입니다." }, { status: 400 });
    }
    const doc = await VocabSet.findById(id).lean();
    if (!doc) {
      return NextResponse.json({ success: false, error: "단어 세트를 찾을 수 없습니다." }, { status: 404 });
    }
    const isOwner = normalizeEmail(doc.ownerEmail) === normalizeEmail(session.user.email);
    const sharedAccess =
      doc.scope === "personal" && !isOwner
        ? await getSharedAccess("vocab", doc._id.toString(), session.user.email)
        : { canRead: false, canEdit: false, permission: null };
    const canView =
      (doc.scope === "global" && (doc.isPublished || isAdmin)) ||
      isOwner ||
      sharedAccess.canRead ||
      isAdmin;
    if (!canView) {
      return NextResponse.json({ success: false, error: "접근 권한이 없습니다." }, { status: 403 });
    }
    return NextResponse.json({
      success: true,
      set: {
        ...doc,
        accessRole:
          doc.scope === "global"
            ? isAdmin
              ? "owner"
              : "global"
            : isOwner || isAdmin
            ? "owner"
            : sharedAccess.permission || "viewer",
        isSharedWithMe: doc.scope === "personal" && !isOwner && sharedAccess.canRead,
      },
    });
  }

  if (mode === "admin") {
    if (!isAdmin) {
      return NextResponse.json({ success: false, error: "관리자 권한이 필요합니다." }, { status: 403 });
    }
    const sets = await VocabSet.find({ scope: "global" }).sort({ updatedAt: -1 }).lean();
    return NextResponse.json({ success: true, sets });
  }

  const userEmail = normalizeEmail(session.user.email);
  const sharedEntries = await listSharedWithUser("vocab", userEmail);
  const sharedPermMap = new Map<string, "viewer" | "editor">();
  const sharedIds: mongoose.Types.ObjectId[] = [];
  for (const s of sharedEntries) {
    if (!mongoose.Types.ObjectId.isValid(s.resourceKey)) continue;
    const prev = sharedPermMap.get(s.resourceKey);
    const next = prev === "editor" || s.permission === "editor" ? "editor" : "viewer";
    sharedPermMap.set(s.resourceKey, next);
    if (!prev) sharedIds.push(new mongoose.Types.ObjectId(s.resourceKey));
  }

  const rawSets = await VocabSet.find({
    $or: [
      { scope: "global", isPublished: true },
      { scope: "personal", ownerEmail: session.user.email },
      ...(sharedIds.length > 0 ? [{ _id: { $in: sharedIds } }] : []),
    ],
  })
    .sort({ scope: 1, updatedAt: -1 })
    .lean();

  const sets = rawSets.map((doc) => {
    const idStr = doc._id.toString();
    const isOwner = normalizeEmail(doc.ownerEmail) === userEmail;
    const isSharedWithMe = doc.scope === "personal" && !isOwner && sharedPermMap.has(idStr);
    const accessRole =
      doc.scope === "global"
        ? isAdmin
          ? "owner"
          : "global"
        : isOwner || isAdmin
        ? "owner"
        : sharedPermMap.get(idStr) || "viewer";
    return {
      ...doc,
      accessRole,
      isSharedWithMe,
    };
  });

  return NextResponse.json({ success: true, sets });
}

// 2. 단어 세트 생성 (personal: 모든 로그인 사용자 / global: 관리자 전용)
async function handlePost(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const body = (await req.json()) as {
    action?: "clone";
    sourceId?: string;
    title?: string;
    description?: string;
    category?: string;
    scope?: "global" | "personal";
    isPublished?: boolean;
    entries?: unknown[];
  };

  // 공유받은/공용 단어장을 내 개인 단어장으로 1클릭 복사
  if (body.action === "clone") {
    const sourceId = (body.sourceId || "").trim();
    if (!sourceId || !mongoose.Types.ObjectId.isValid(sourceId)) {
      return NextResponse.json({ success: false, error: "유효한 원본 단어장 ID가 필요합니다." }, { status: 400 });
    }
    const original = await VocabSet.findById(sourceId).lean();
    if (!original) {
      return NextResponse.json({ success: false, error: "원본 단어장을 찾을 수 없습니다." }, { status: 404 });
    }
    const isAdmin = await checkIsAdmin(session.user.email, session.user.role);
    const isOwner = normalizeEmail(original.ownerEmail) === normalizeEmail(session.user.email);
    const shared =
      original.scope === "personal" && !isOwner
        ? await getSharedAccess("vocab", sourceId, session.user.email)
        : { canRead: false, canEdit: false, permission: null };
    if (!(original.scope === "global" && original.isPublished) && !isOwner && !shared.canRead && !isAdmin) {
      return NextResponse.json({ success: false, error: "복사 권한이 없습니다." }, { status: 403 });
    }

    const cloned = await VocabSet.create({
      title: `${original.title} (복사본)`,
      description: original.description || "",
      category: original.category || "단어/숙어",
      scope: "personal",
      ownerEmail: session.user.email,
      isPublished: true,
      entries: (original.entries || []).map((e: { term: string; meaning: string; example?: string; note?: string }) => ({
        term: e.term,
        meaning: e.meaning,
        example: e.example || "",
        note: e.note || "",
      })),
    });

    return NextResponse.json(
      { success: true, set: { ...cloned.toObject(), accessRole: "owner", isSharedWithMe: false } },
      { status: 201 }
    );
  }

  const title = (body.title || "").trim();
  if (!title) {
    return NextResponse.json({ success: false, error: "단어장 제목을 입력해 주세요." }, { status: 400 });
  }

  const requestedScope = body.scope === "global" ? "global" : "personal";
  if (requestedScope === "global") {
    const isAdmin = await checkIsAdmin(session.user.email, session.user.role);
    if (!isAdmin) {
      return NextResponse.json(
        { success: false, error: "공용 단어장은 관리자만 등록할 수 있습니다." },
        { status: 403 }
      );
    }
  }

  const entries = sanitizeEntries(body.entries);
  const created = await VocabSet.create({
    title,
    description: (body.description || "").trim(),
    category: (body.category || "단어/숙어").trim(),
    scope: requestedScope,
    ownerEmail: session.user.email,
    isPublished: requestedScope === "global" ? body.isPublished !== false : true,
    entries,
  });

  return NextResponse.json({ success: true, set: created }, { status: 201 });
}

// 3. 단어 세트 수정
async function handlePut(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const body = (await req.json()) as {
    _id?: string;
    title?: string;
    description?: string;
    category?: string;
    isPublished?: boolean;
    entries?: unknown[];
  };

  if (!body._id || !mongoose.Types.ObjectId.isValid(body._id)) {
    return NextResponse.json({ success: false, error: "유효한 ID가 필요합니다." }, { status: 400 });
  }

  const existing = await VocabSet.findById(body._id);
  if (!existing) {
    return NextResponse.json({ success: false, error: "단어 세트를 찾을 수 없습니다." }, { status: 404 });
  }

  const isAdmin = await checkIsAdmin(session.user.email, session.user.role);
  if (existing.scope === "global" && !isAdmin) {
    return NextResponse.json({ success: false, error: "관리자 권한이 필요합니다." }, { status: 403 });
  }
  const isOwner = normalizeEmail(existing.ownerEmail) === normalizeEmail(session.user.email);
  if (existing.scope === "personal" && !isOwner && !isAdmin) {
    const shared = await getSharedAccess("vocab", existing._id.toString(), session.user.email);
    if (!shared.canEdit) {
      return NextResponse.json({ success: false, error: "수정 권한이 없습니다." }, { status: 403 });
    }
  }

  if (typeof body.title === "string" && body.title.trim()) {
    existing.title = body.title.trim();
  }
  if (typeof body.description === "string") {
    existing.description = body.description.trim();
  }
  if (typeof body.category === "string" && body.category.trim()) {
    existing.category = body.category.trim();
  }
  if (typeof body.isPublished === "boolean" && existing.scope === "global") {
    existing.isPublished = body.isPublished;
  }
  if (Array.isArray(body.entries)) {
    existing.entries = sanitizeEntries(body.entries);
  }

  await existing.save();
  return NextResponse.json({ success: true, set: existing });
}

// 4. 단어 세트 삭제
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

  const existing = await VocabSet.findById(id);
  if (!existing) {
    return NextResponse.json({ success: false, error: "단어 세트를 찾을 수 없습니다." }, { status: 404 });
  }

  const isAdmin = await checkIsAdmin(session.user.email, session.user.role);
  if (existing.scope === "global" && !isAdmin) {
    return NextResponse.json({ success: false, error: "관리자 권한이 필요합니다." }, { status: 403 });
  }
  if (existing.scope === "personal" && existing.ownerEmail !== session.user.email && !isAdmin) {
    return NextResponse.json({ success: false, error: "삭제 권한이 없습니다." }, { status: 403 });
  }

  await VocabSet.findByIdAndDelete(id);
  return NextResponse.json({ success: true });
}

export const GET = withAudit(handleGet, "영단어 세트 조회");
export const POST = withAudit(handlePost, "영단어 세트 생성");
export const PUT = withAudit(handlePut, "영단어 세트 수정");
export const DELETE = withAudit(handleDelete, "영단어 세트 삭제");
