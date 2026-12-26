import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import MarkdownDoc from "@/models/MarkdownDoc";
import { withAudit } from "@/lib/withAudit";
import { getSharedAccess, listSharedWithUser, normalizeEmail } from "@/lib/sharing/access";

// 1. 내 마크다운 문서 + 공유받은 문서 목록 또는 단건 조회
async function handleGet(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json(
      { success: false, error: "인증되지 않은 사용자입니다." },
      { status: 401 }
    );
  }

  await dbConnect();
  const userEmail = normalizeEmail(session.user.email);
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (id) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: "유효하지 않은 문서 ID입니다." },
        { status: 400 }
      );
    }

    const doc = await MarkdownDoc.findById(id).lean();
    if (!doc) {
      return NextResponse.json(
        { success: false, error: "문서를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const isOwner = normalizeEmail(doc.userEmail) === userEmail;
    const shared = isOwner
      ? { canRead: true, canEdit: true, permission: null }
      : await getSharedAccess("markdown", id, userEmail);

    if (!isOwner && !shared.canRead) {
      return NextResponse.json(
        { success: false, error: "문서 접근 권한이 없습니다." },
        { status: 403 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        doc: {
          ...doc,
          accessRole: isOwner ? "owner" : shared.permission || "viewer",
          isSharedWithMe: !isOwner,
        },
      },
      { status: 200 }
    );
  }

  const sharedEntries = await listSharedWithUser("markdown", userEmail);
  const sharedPermMap = new Map<string, "viewer" | "editor">();
  const sharedIds: mongoose.Types.ObjectId[] = [];
  for (const s of sharedEntries) {
    if (!mongoose.Types.ObjectId.isValid(s.resourceKey)) continue;
    const prev = sharedPermMap.get(s.resourceKey);
    const next = prev === "editor" || s.permission === "editor" ? "editor" : "viewer";
    sharedPermMap.set(s.resourceKey, next);
    if (!prev) sharedIds.push(new mongoose.Types.ObjectId(s.resourceKey));
  }

  const rawDocs = await MarkdownDoc.find({
    $or: [
      { userEmail: session.user.email },
      ...(sharedIds.length > 0 ? [{ _id: { $in: sharedIds } }] : []),
    ],
  })
    .sort({ updatedAt: -1 })
    .lean();

  const docs = rawDocs.map((doc) => {
    const idStr = doc._id.toString();
    const isOwner = normalizeEmail(doc.userEmail) === userEmail;
    return {
      ...doc,
      accessRole: isOwner ? "owner" : sharedPermMap.get(idStr) || "viewer",
      isSharedWithMe: !isOwner && sharedPermMap.has(idStr),
    };
  });

  return NextResponse.json({ success: true, docs }, { status: 200 });
}

// 2. 새 마크다운 문서 저장 또는 공유받은 문서 복제(clone)
async function handlePost(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json(
      { success: false, error: "인증되지 않은 사용자입니다." },
      { status: 401 }
    );
  }

  await dbConnect();
  const userEmail = normalizeEmail(session.user.email);
  const body = (await req.json()) as {
    action?: "clone";
    sourceId?: string;
    title?: string;
    content?: string;
    tags?: string[];
  };

  if (body.action === "clone") {
    const sourceId = (body.sourceId || "").trim();
    if (!sourceId || !mongoose.Types.ObjectId.isValid(sourceId)) {
      return NextResponse.json({ success: false, error: "유효한 원본 문서 ID가 필요합니다." }, { status: 400 });
    }
    const original = await MarkdownDoc.findById(sourceId).lean();
    if (!original) {
      return NextResponse.json({ success: false, error: "원본 문서를 찾을 수 없습니다." }, { status: 404 });
    }
    const isOwner = normalizeEmail(original.userEmail) === userEmail;
    const shared = isOwner
      ? { canRead: true }
      : await getSharedAccess("markdown", sourceId, userEmail);
    if (!isOwner && !shared.canRead) {
      return NextResponse.json({ success: false, error: "복사 권한이 없습니다." }, { status: 403 });
    }
    const cloned = await MarkdownDoc.create({
      userEmail: session.user.email,
      title: `${original.title} (복사본)`,
      content: original.content || "",
      tags: Array.isArray(original.tags) ? original.tags : [],
    });
    return NextResponse.json(
      { success: true, doc: { ...cloned.toObject(), accessRole: "owner", isSharedWithMe: false } },
      { status: 201 }
    );
  }

  const title = (body.title || "").trim() || "제목 없는 문서";
  const content = typeof body.content === "string" ? body.content : "";
  const tags = Array.isArray(body.tags)
    ? body.tags.map((t) => String(t).trim()).filter(Boolean)
    : [];

  const created = await MarkdownDoc.create({
    userEmail: session.user.email,
    title,
    content,
    tags,
  });

  return NextResponse.json(
    { success: true, doc: { ...created.toObject(), accessRole: "owner", isSharedWithMe: false } },
    { status: 201 }
  );
}

// 3. 마크다운 문서 수정 (소유자 또는 편집 권한 공유자)
async function handlePut(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json(
      { success: false, error: "인증되지 않은 사용자입니다." },
      { status: 401 }
    );
  }

  await dbConnect();
  const userEmail = normalizeEmail(session.user.email);
  const body = (await req.json()) as {
    _id?: string;
    id?: string;
    title?: string;
    content?: string;
    tags?: string[];
  };

  const targetId = body._id || body.id;
  if (!targetId || !mongoose.Types.ObjectId.isValid(targetId)) {
    return NextResponse.json(
      { success: false, error: "유효한 문서 ID가 필요합니다." },
      { status: 400 }
    );
  }

  const existing = await MarkdownDoc.findById(targetId);
  if (!existing) {
    return NextResponse.json({ success: false, error: "문서를 찾을 수 없습니다." }, { status: 404 });
  }

  const isOwner = normalizeEmail(existing.userEmail) === userEmail;
  if (!isOwner) {
    const shared = await getSharedAccess("markdown", targetId, userEmail);
    if (!shared.canEdit) {
      return NextResponse.json({ success: false, error: "수정 권한이 없습니다." }, { status: 403 });
    }
  }

  if (typeof body.title === "string") {
    existing.title = body.title.trim() || "제목 없는 문서";
  }
  if (typeof body.content === "string") {
    existing.content = body.content;
  }
  if (Array.isArray(body.tags)) {
    existing.tags = body.tags.map((t) => String(t).trim()).filter(Boolean);
  }
  await existing.save();

  return NextResponse.json(
    {
      success: true,
      doc: {
        ...existing.toObject(),
        accessRole: isOwner ? "owner" : "editor",
        isSharedWithMe: !isOwner,
      },
    },
    { status: 200 }
  );
}

// 4. 내 마크다운 문서 삭제 (소유자 전용)
async function handleDelete(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json(
      { success: false, error: "인증되지 않은 사용자입니다." },
      { status: 401 }
    );
  }

  await dbConnect();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json(
      { success: false, error: "유효한 문서 ID가 필요합니다." },
      { status: 400 }
    );
  }

  const deleted = await MarkdownDoc.findOneAndDelete({
    _id: id,
    userEmail: session.user.email,
  }).lean();

  if (!deleted) {
    return NextResponse.json(
      { success: false, error: "문서를 찾을 수 없거나 삭제 권한이 없습니다." },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true }, { status: 200 });
}

export const GET = withAudit(handleGet, "마크다운 문서 조회");
export const POST = withAudit(handlePost, "마크다운 문서 생성");
export const PUT = withAudit(handlePut, "마크다운 문서 수정");
export const DELETE = withAudit(handleDelete, "마크다운 문서 삭제");
