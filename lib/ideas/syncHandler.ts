import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Idea from "@/models/Idea";
import { getCollabAccess } from "@/lib/collaborationServer";
import { normalizeEmailList } from "./helpers";

interface SyncItemPayload {
  id?: string;
  _id?: unknown;
  title?: unknown;
  description?: unknown;
  status?: unknown;
  priority?: unknown;
  authorEmail?: string;
  sharedWithEmails?: unknown;
  tags?: unknown;
  isPublic?: unknown;
  assignee?: unknown;
  promotedToProjectId?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  color?: unknown;
  completedAt?: string | number | Date;
}

function buildBulkWriteOperation(
  item: SyncItemPayload,
  userEmail: string,
  normalizedEmail: string,
  workspaceOwner: string,
  now: Date
) {
  const itemId =
    item.id ||
    (item._id
      ? String(item._id)
      : `idea-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const isObjectId = item._id && String(item._id).length === 24;
  const itemOwner = item.authorEmail || workspaceOwner;
  const accessFilter =
    workspaceOwner !== userEmail
      ? { authorEmail: workspaceOwner }
      : {
          $or: [
            { authorEmail: userEmail },
            { sharedWithEmails: { $in: [userEmail, normalizedEmail] } },
          ],
        };

  const filter = isObjectId
    ? { _id: item._id, ...accessFilter }
    : { id: itemId, ...accessFilter };

  const updateFields: Record<string, unknown> = {
    id: itemId,
    title: item.title,
    description: item.description || "",
    status: item.status || "idea",
    priority: item.priority || "medium",
    tags: Array.isArray(item.tags) ? item.tags : [],
    isPublic: item.isPublic !== undefined ? item.isPublic : false,
    assignee: item.assignee,
    promotedToProjectId: item.promotedToProjectId,
    startDate: item.startDate,
    endDate: item.endDate,
    color: item.color || "#0284c7",
    completedAt: item.completedAt ? new Date(item.completedAt) : undefined,
    updatedAt: now,
  };

  const setOnInsertFields: Record<string, unknown> = {
    authorEmail: itemOwner,
    createdAt: now,
    historyLogs: [
      { message: "✨ 최초 아이디어 생성", changes: [], updatedAt: now },
    ],
  };

  // 소유자 본인만 sharedWithEmails 배열 변경 가능 ($set과 $setOnInsert 경로 충돌 방지)
  if (itemOwner === userEmail && Array.isArray(item.sharedWithEmails)) {
    updateFields.sharedWithEmails = normalizeEmailList(item.sharedWithEmails);
  } else {
    setOnInsertFields.sharedWithEmails = [];
  }

  return {
    updateOne: {
      filter,
      update: {
        $set: updateFields,
        $setOnInsert: setOnInsertFields,
      },
      upsert: itemOwner === userEmail,
    },
  };
}

// 2. 생성 및 일괄 배치 동기화 (소유자 + 카드 공유 대상 + 협업 워크스페이스 허용)
export async function handlePost(req: Request) {
  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email;
  if (!userEmail) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const { searchParams } = new URL(req.url);
  const workspaceOwner = searchParams.get("workspaceOwner") || userEmail;
  const normalizedEmail = userEmail.toLowerCase();

  if (workspaceOwner !== userEmail) {
    const access = await getCollabAccess(
      "backlog",
      workspaceOwner,
      userEmail,
      workspaceOwner
    );
    if (!access.canEdit) {
      return NextResponse.json(
        { error: "공유 백로그 편집 권한이 없습니다." },
        { status: 403 }
      );
    }
  }

  const body = await req.json();

  if (Array.isArray(body)) {
    if (body.length === 0) {
      return NextResponse.json({ success: true, count: 0 }, { status: 200 });
    }

    const now = new Date();
    const operations = body.map((item: SyncItemPayload) =>
      buildBulkWriteOperation(item, userEmail, normalizedEmail, workspaceOwner, now)
    );

    await Idea.bulkWrite(operations);
    return NextResponse.json(
      { success: true, count: operations.length },
      { status: 201 }
    );
  }

  // 단일 아이템 생성
  const newDocData = {
    ...body,
    id: body.id || `idea-${Date.now()}`,
    authorEmail: workspaceOwner,
    sharedWithEmails: Array.isArray(body.sharedWithEmails)
      ? normalizeEmailList(body.sharedWithEmails)
      : [],
    isPublic: body.isPublic !== undefined ? body.isPublic : false,
    createdAt: new Date(),
    updatedAt: new Date(),
    completedAt: body.status === "completed" ? new Date() : null,
    historyLogs: [
      { message: "✨ 최초 아이디어 생성", changes: [], updatedAt: new Date() },
    ],
  };

  const newIdea = await Idea.create(newDocData);
  return NextResponse.json({ success: true, data: newIdea }, { status: 201 });
}
