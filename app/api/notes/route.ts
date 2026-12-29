import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Note from "@/models/Note";
import { withAudit } from "@/lib/withAudit";
import { getSharedAccess, listSharedWithUser, normalizeEmail } from "@/lib/sharing/access";

// GET: 내 지식노트 + 공유받은 지식노트 목록 조회
async function handleGet(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증되지 않은 사용자입니다." }, { status: 401 });
  }

  await dbConnect();
  const userEmail = normalizeEmail(session.user.email);
  const { searchParams } = new URL(req.url);
  const folder = searchParams.get("folder");
  const search = searchParams.get("search");

  const sharedEntries = await listSharedWithUser("note", userEmail);
  const sharedPermMap = new Map<string, "viewer" | "editor">();
  const sharedIds: mongoose.Types.ObjectId[] = [];
  for (const s of sharedEntries) {
    if (!mongoose.Types.ObjectId.isValid(s.resourceKey)) continue;
    const prev = sharedPermMap.get(s.resourceKey);
    const next = prev === "editor" || s.permission === "editor" ? "editor" : "viewer";
    sharedPermMap.set(s.resourceKey, next);
    if (!prev) sharedIds.push(new mongoose.Types.ObjectId(s.resourceKey));
  }

  const baseFilter: Record<string, unknown> = {
    $or: [
      { userEmail: session.user.email },
      ...(sharedIds.length > 0 ? [{ _id: { $in: sharedIds } }] : []),
    ],
  };

  const conditions: Array<Record<string, unknown>> = [baseFilter];
  if (folder && folder !== "전체") {
    conditions.push({ folder });
  }
  if (search && search.trim()) {
    const q = search.trim();
    conditions.push({
      $or: [
        { title: { $regex: q, $options: "i" } },
        { content: { $regex: q, $options: "i" } },
        { tags: { $in: [new RegExp(q, "i")] } },
      ],
    });
  }

  const rawNotes = await Note.find(conditions.length === 1 ? baseFilter : { $and: conditions })
    .sort({ updatedAt: -1 })
    .lean();

  const notes = rawNotes.map((n) => {
    const idStr = n._id.toString();
    const isOwner = normalizeEmail(n.userEmail) === userEmail;
    return {
      ...n,
      accessRole: isOwner ? "owner" : sharedPermMap.get(idStr) || "viewer",
      isSharedWithMe: !isOwner && sharedPermMap.has(idStr),
    };
  });

  return NextResponse.json(notes, { status: 200 });
}

// POST: 신규 지식노트 생성 (일기 변환 및 공유 노트 복제 포함)
async function handlePost(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증되지 않은 사용자입니다." }, { status: 401 });
  }

  await dbConnect();
  const userEmail = normalizeEmail(session.user.email);
  const body = await req.json();

  if (body.action === "clone") {
    const sourceId = String(body.sourceId || "").trim();
    if (!sourceId || !mongoose.Types.ObjectId.isValid(sourceId)) {
      return NextResponse.json({ error: "유효한 원본 노트 ID가 필요합니다." }, { status: 400 });
    }
    const original = await Note.findById(sourceId).lean();
    if (!original) {
      return NextResponse.json({ error: "원본 노트를 찾을 수 없습니다." }, { status: 404 });
    }
    const isOwner = normalizeEmail(original.userEmail) === userEmail;
    const shared = isOwner
      ? { canRead: true }
      : await getSharedAccess("note", sourceId, userEmail);
    if (!isOwner && !shared.canRead) {
      return NextResponse.json({ error: "복사 권한이 없습니다." }, { status: 403 });
    }
    const cloned = await Note.create({
      userEmail: session.user.email,
      title: `${original.title} (복사본)`,
      content: original.content || "",
      folder: original.folder || "일반",
      tags: Array.isArray(original.tags) ? original.tags : [],
    });
    return NextResponse.json(
      {
        success: true,
        note: { ...cloned.toObject(), accessRole: "owner", isSharedWithMe: false },
      },
      { status: 201 }
    );
  }

  const { title, content, folder, tags, sourceDiaryId } = body;
  if (!title || !title.trim()) {
    return NextResponse.json({ error: "노트 제목은 필수입니다." }, { status: 400 });
  }

  const newNote = await Note.create({
    userEmail: session.user.email,
    title: title.trim(),
    content: content || "",
    folder: folder && folder.trim() ? folder.trim() : "일반",
    tags: Array.isArray(tags) ? tags : [],
    sourceDiaryId: sourceDiaryId || null,
  });

  return NextResponse.json(
    { success: true, note: { ...newNote.toObject(), accessRole: "owner", isSharedWithMe: false } },
    { status: 201 }
  );
}

// PUT: 지식노트 내용 수정 (소유자 또는 편집 권한 공유자)
async function handlePut(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증되지 않은 사용자입니다." }, { status: 401 });
  }

  await dbConnect();
  const userEmail = normalizeEmail(session.user.email);
  const body = await req.json();
  const { id, title, content, folder, tags } = body;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "노트 ID가 필요합니다." }, { status: 400 });
  }

  const note = await Note.findById(id);
  if (!note) {
    return NextResponse.json({ error: "노트를 찾을 수 없거나 권한이 없습니다." }, { status: 404 });
  }

  const isOwner = normalizeEmail(note.userEmail) === userEmail;
  if (!isOwner) {
    const shared = await getSharedAccess("note", id, userEmail);
    if (!shared.canEdit) {
      return NextResponse.json({ error: "수정 권한이 없습니다." }, { status: 403 });
    }
  }

  if (title !== undefined) note.title = title.trim();
  if (content !== undefined) note.content = content;
  if (folder !== undefined) note.folder = folder.trim() || "일반";
  if (tags !== undefined && Array.isArray(tags)) note.tags = tags;
  note.updatedAt = new Date();

  await note.save();

  return NextResponse.json(
    {
      success: true,
      note: {
        ...note.toObject(),
        accessRole: isOwner ? "owner" : "editor",
        isSharedWithMe: !isOwner,
      },
    },
    { status: 200 }
  );
}

// DELETE: 지식노트 삭제 (소유자 전용)
async function handleDelete(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증되지 않은 사용자입니다." }, { status: 401 });
  }

  await dbConnect();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "삭제할 노트 ID가 필요합니다." }, { status: 400 });
  }

  const deleted = await Note.findOneAndDelete({ _id: id, userEmail: session.user.email });
  if (!deleted) {
    return NextResponse.json({ error: "노트를 찾을 수 없거나 권한이 없습니다." }, { status: 404 });
  }

  return NextResponse.json({ success: true, message: "노트가 삭제되었습니다." }, { status: 200 });
}

export const GET = withAudit(handleGet, "지식노트 목록 조회");
export const POST = withAudit(handlePost, "지식노트 생성");
export const PUT = withAudit(handlePut, "지식노트 수정");
export const DELETE = withAudit(handleDelete, "지식노트 삭제");
