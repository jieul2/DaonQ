import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import MarkdownDoc from "@/models/MarkdownDoc";
import { withAudit } from "@/lib/withAudit";

// 1. 내 마크다운 문서 목록 또는 단건 조회
async function handleGet(req: Request) {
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

  if (id) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: "유효하지 않은 문서 ID입니다." },
        { status: 400 }
      );
    }

    const doc = await MarkdownDoc.findOne({
      _id: id,
      userEmail: session.user.email,
    }).lean();

    if (!doc) {
      return NextResponse.json(
        { success: false, error: "문서를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, doc }, { status: 200 });
  }

  const docs = await MarkdownDoc.find({ userEmail: session.user.email })
    .sort({ updatedAt: -1 })
    .lean();

  return NextResponse.json({ success: true, docs }, { status: 200 });
}

// 2. 새 마크다운 문서 저장
async function handlePost(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json(
      { success: false, error: "인증되지 않은 사용자입니다." },
      { status: 401 }
    );
  }

  await dbConnect();
  const body = (await req.json()) as {
    title?: string;
    content?: string;
    tags?: string[];
  };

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

  return NextResponse.json({ success: true, doc: created }, { status: 201 });
}

// 3. 내 마크다운 문서 수정
async function handlePut(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json(
      { success: false, error: "인증되지 않은 사용자입니다." },
      { status: 401 }
    );
  }

  await dbConnect();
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

  const updateFields: Record<string, unknown> = {};
  if (typeof body.title === "string") {
    updateFields.title = body.title.trim() || "제목 없는 문서";
  }
  if (typeof body.content === "string") {
    updateFields.content = body.content;
  }
  if (Array.isArray(body.tags)) {
    updateFields.tags = body.tags.map((t) => String(t).trim()).filter(Boolean);
  }

  const updated = await MarkdownDoc.findOneAndUpdate(
    { _id: targetId, userEmail: session.user.email },
    { $set: updateFields },
    { returnDocument: "after" }
  ).lean();

  if (!updated) {
    return NextResponse.json(
      { success: false, error: "문서를 찾을 수 없거나 수정 권한이 없습니다." },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, doc: updated }, { status: 200 });
}

// 4. 내 마크다운 문서 삭제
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
