import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, User } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Idea from "@/models/Idea";
import Notification from "@/models/Notification";
import { emitNotificationChange } from "@/lib/notificationEmitter";

interface PatchCardData {
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  tags?: string[];
  assignee?: string;
  startDate?: string;
  endDate?: string;
  color?: string;
}

interface PatchPayload {
  id?: string;
  fallbackId?: string;
  action?: "addEmail" | "removeEmail";
  email?: string;
  cardData?: PatchCardData;
}

// 4. PATCH: 백로그 카드 단위 즉시 이메일 공유 추가/해제 (수락·거절 불필요)
export async function handlePatch(req: Request) {
  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email;
  if (!userEmail) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const body = (await req.json()) as PatchPayload;
  const { id, fallbackId, action, email, cardData } = body;

  if (!id || !action || !email) {
    return NextResponse.json(
      { error: "카드 ID, 작업 유형, 대상 이메일이 필요합니다." },
      { status: 400 }
    );
  }

  const normalizedTarget = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedTarget)) {
    return NextResponse.json(
      { error: "올바른 이메일 형식을 입력해주세요." },
      { status: 400 }
    );
  }

  if (normalizedTarget === userEmail.toLowerCase()) {
    return NextResponse.json(
      { error: "본인 이메일은 추가할 수 없습니다." },
      { status: 400 }
    );
  }

  const candidateIds = Array.from(
    new Set([String(id), ...(fallbackId ? [String(fallbackId)] : [])])
  );
  const objectIds = candidateIds.filter((v) => v.length === 24);

  let existing = await Idea.findOne({
    $or: [
      { id: { $in: candidateIds } },
      ...(objectIds.length > 0 ? [{ _id: { $in: objectIds } }] : []),
    ],
  });

  // 아직 DB에 반영되기 직전(로컬 캐시/생성 직후)인 경우 카드 데이터를 함께 저장 후 즉시 공유
  if (!existing && action === "addEmail" && cardData?.title) {
    existing = await Idea.create({
      id: fallbackId || String(id),
      title: cardData.title,
      description: cardData.description || "",
      status: cardData.status || "idea",
      priority: cardData.priority || "medium",
      tags: Array.isArray(cardData.tags) ? cardData.tags : [],
      assignee: cardData.assignee || "",
      startDate: cardData.startDate || "",
      endDate: cardData.endDate || "",
      color: cardData.color || "#0284c7",
      authorEmail: userEmail,
      sharedWithEmails: [],
      isPublic: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      historyLogs: [
        { message: "✨ 최초 아이디어 생성", changes: [], updatedAt: new Date() },
      ],
    });
  }

  if (!existing) {
    return NextResponse.json(
      { error: "해당 백로그 카드를 찾을 수 없습니다." },
      { status: 404 }
    );
  }

  if (existing.authorEmail && existing.authorEmail !== userEmail) {
    return NextResponse.json(
      { error: "카드 작성자만 공유 이메일을 관리할 수 있습니다." },
      { status: 403 }
    );
  }

  let updated;
  if (action === "addEmail") {
    updated = await Idea.findByIdAndUpdate(
      existing._id,
      { $addToSet: { sharedWithEmails: normalizedTarget } },
      { returnDocument: "after" }
    );

    // 가입된 회원인 경우 알림 위젯에도 즉시 공유 안내 기록 (수락/거절 절차 없음)
    const targetUser = await User.findOne({ email: normalizedTarget })
      .select("email")
      .lean();
    if (targetUser) {
      const senderName =
        session.user?.name || userEmail.split("@")[0] || "회원";
      await Notification.create({
        recipientEmail: normalizedTarget,
        senderEmail: userEmail,
        senderName,
        type: "system",
        moduleType: "backlog",
        targetId: userEmail,
        targetTitle: existing.title,
        title: `${senderName}님이 백로그 카드를 공유했습니다`,
        message: `[${existing.title}] 카드에 이메일이 등록되어 즉시 열람할 수 있습니다.`,
        actionStatus: "none",
        isRead: false,
      });
      emitNotificationChange(normalizedTarget, "backlog_shared");
    }
  } else if (action === "removeEmail") {
    updated = await Idea.findByIdAndUpdate(
      existing._id,
      { $pull: { sharedWithEmails: normalizedTarget } },
      { returnDocument: "after" }
    );
  } else {
    return NextResponse.json(
      { error: "지원하지 않는 작업입니다." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    success: true,
    sharedWithEmails: updated?.sharedWithEmails || [],
  });
}
