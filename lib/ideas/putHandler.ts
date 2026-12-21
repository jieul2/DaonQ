import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Idea, { IHistoryChange } from "@/models/Idea";
import { getCollabAccess } from "@/lib/collaborationServer";

interface ExistingIdeaFields {
  title: string;
  description?: string;
  status: string;
  priority: string;
}

interface IdeaChangeInput {
  title: string;
  description?: string;
  status?: string;
  priority?: string;
}

function collectIdeaChanges(
  existing: ExistingIdeaFields,
  next: IdeaChangeInput
): IHistoryChange[] {
  const changes: IHistoryChange[] = [];
  if (existing.title !== next.title) {
    changes.push({
      field: "제목 (Title)",
      oldValue: existing.title,
      newValue: next.title,
    });
  }
  if (existing.description !== next.description) {
    changes.push({
      field: "설명 (Description)",
      oldValue: existing.description || "(없음)",
      newValue: next.description || "(없음)",
    });
  }
  if (existing.status !== next.status) {
    changes.push({
      field: "상태 (Status)",
      oldValue: existing.status,
      newValue: next.status ?? "",
    });
  }
  if (existing.priority !== next.priority) {
    changes.push({
      field: "우선순위 (Priority)",
      oldValue: existing.priority,
      newValue: next.priority ?? "",
    });
  }
  return changes;
}

// 3. 수정 및 커밋 히스토리 기록
export async function handlePut(req: Request) {
  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email;
  if (!userEmail) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const body = await req.json();
  const targetId = body._id || body.id;

  if (!targetId) {
    return NextResponse.json(
      { success: false, error: "ID is required" },
      { status: 400 }
    );
  }

  let existing = null;
  if (String(targetId).length === 24) {
    existing = await Idea.findById(targetId);
  }
  if (!existing) {
    existing = await Idea.findOne({ id: targetId });
  }

  const normalizedEmail = userEmail.toLowerCase();
  if (existing && existing.authorEmail && existing.authorEmail !== userEmail) {
    const isCardShared = existing.sharedWithEmails?.some(
      (e: string) => e.toLowerCase() === normalizedEmail
    );
    if (!isCardShared) {
      const access = await getCollabAccess(
        "backlog",
        existing.authorEmail,
        userEmail,
        existing.authorEmail
      );
      if (!access.canEdit) {
        return NextResponse.json(
          { success: false, error: "수정 권한이 없습니다." },
          { status: 403 }
        );
      }
    }
  }

  const {
    status,
    priority,
    title,
    description,
    commitMessage,
    tags,
    isPublic,
    assignee,
    promotedToProjectId,
    startDate,
    endDate,
    color,
  } = body;

  const changes: IHistoryChange[] = existing
    ? collectIdeaChanges(existing, { title, description, status, priority })
    : [];

  const updateData: Record<string, unknown> = {
    title,
    description,
    status: status || existing?.status || "idea",
    priority: priority || existing?.priority || "medium",
    tags: Array.isArray(tags) ? tags : existing?.tags || [],
    isPublic: isPublic !== undefined ? isPublic : existing?.isPublic ?? false,
    assignee: assignee !== undefined ? assignee : existing?.assignee,
    promotedToProjectId:
      promotedToProjectId !== undefined
        ? promotedToProjectId
        : existing?.promotedToProjectId,
    startDate: startDate !== undefined ? startDate : existing?.startDate,
    endDate: endDate !== undefined ? endDate : existing?.endDate,
    color: color !== undefined ? color : existing?.color,
    updatedAt: new Date(),
  };

  if (status === "completed" && existing?.status !== "completed") {
    updateData.completedAt = new Date();
  } else if (status && status !== "completed") {
    updateData.completedAt = null;
  }

  const logMsg =
    commitMessage && commitMessage.trim() !== ""
      ? commitMessage
      : changes.length > 0
      ? changes.map((c) => c.field).join(", ") + " 수정"
      : "📝 문서 업데이트";

  let updated = null;
  if (existing) {
    updated = await Idea.findByIdAndUpdate(
      existing._id,
      {
        ...updateData,
        $push: {
          historyLogs: { message: logMsg, changes, updatedAt: new Date() },
        },
      },
      { returnDocument: "after" }
    );
  } else {
    updated = await Idea.create({
      ...updateData,
      id: targetId,
      authorEmail: userEmail,
      createdAt: new Date(),
      historyLogs: [
        { message: "✨ 최초 생성", changes: [], updatedAt: new Date() },
      ],
    });
  }

  return NextResponse.json({ success: true, data: updated }, { status: 200 });
}
