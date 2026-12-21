import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions, User } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import VocabSet from "@/models/VocabSet";
import { withAudit } from "@/lib/withAudit";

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
    const canView =
      (doc.scope === "global" && (doc.isPublished || isAdmin)) ||
      doc.ownerEmail === session.user.email ||
      isAdmin;
    if (!canView) {
      return NextResponse.json({ success: false, error: "접근 권한이 없습니다." }, { status: 403 });
    }
    return NextResponse.json({ success: true, set: doc });
  }

  if (mode === "admin") {
    if (!isAdmin) {
      return NextResponse.json({ success: false, error: "관리자 권한이 필요합니다." }, { status: 403 });
    }
    const sets = await VocabSet.find({ scope: "global" }).sort({ updatedAt: -1 }).lean();
    return NextResponse.json({ success: true, sets });
  }

  const sets = await VocabSet.find({
    $or: [
      { scope: "global", isPublished: true },
      { scope: "personal", ownerEmail: session.user.email },
    ],
  })
    .sort({ scope: 1, updatedAt: -1 })
    .lean();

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
    title?: string;
    description?: string;
    category?: string;
    scope?: "global" | "personal";
    isPublished?: boolean;
    entries?: unknown[];
  };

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
  if (existing.scope === "personal" && existing.ownerEmail !== session.user.email && !isAdmin) {
    return NextResponse.json({ success: false, error: "수정 권한이 없습니다." }, { status: 403 });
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
