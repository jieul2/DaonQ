import { NextResponse } from "next/server";
import CollaborationInvite from "@/models/CollaborationInvite";
import CollaborationGroup from "@/models/CollaborationGroup";
import Notification from "@/models/Notification";
import ProjectRoadmap from "@/models/ProjectRoadmap";
import { COLLAB_MODULE_META } from "@/lib/collaborationTypes";
import { resolveResourceOwner } from "@/lib/collaborationServer";
import { emitNotificationChange } from "@/lib/notificationEmitter";

interface RespondToInviteParams {
  action: "accept" | "reject";
  inviteId?: string;
  rejectReason?: string;
  userEmail: string;
  currentUserName: string;
}

/**
 * 1. 수락 또는 거절 (수신자 전용)
 */
export async function handleRespondToInvite({
  action,
  inviteId,
  rejectReason,
  userEmail,
  currentUserName,
}: RespondToInviteParams) {
  if (!inviteId) {
    return NextResponse.json(
      { error: "초대 ID가 필요합니다." },
      { status: 400 }
    );
  }

  const invite = await CollaborationInvite.findById(inviteId);
  if (!invite) {
    return NextResponse.json(
      { error: "협업 요청을 찾을 수 없습니다." },
      { status: 404 }
    );
  }
  if (invite.receiverEmail !== userEmail) {
    return NextResponse.json(
      { error: "본인에게 온 요청만 처리할 수 있습니다." },
      { status: 403 }
    );
  }
  if (invite.status !== "pending") {
    return NextResponse.json(
      { error: "이미 처리된 협업 요청입니다." },
      { status: 409 }
    );
  }

  const moduleLabel = COLLAB_MODULE_META[invite.moduleType].label;

  if (action === "accept") {
    invite.status = "accepted";
    invite.respondedAt = new Date();
    await invite.save();

    const ownerInfo = await resolveResourceOwner(
      invite.moduleType,
      invite.targetId,
      { email: invite.senderEmail, name: invite.senderName }
    );

    const group = await CollaborationGroup.findOneAndUpdate(
      { moduleType: invite.moduleType, targetId: invite.targetId },
      {
        $setOnInsert: {
          moduleType: invite.moduleType,
          targetId: invite.targetId,
          ownerEmail: ownerInfo?.ownerEmail || invite.senderEmail,
          ownerName: ownerInfo?.ownerName || invite.senderName,
        },
        $set: {
          targetTitle: ownerInfo?.targetTitle || invite.targetTitle,
        },
      },
      { upsert: true, returnDocument: "after" }
    );

    const alreadyInMembers = group.members.some((m) => m.email === userEmail);
    if (!alreadyInMembers && group.ownerEmail !== userEmail) {
      group.members.push({
        email: userEmail,
        name: currentUserName,
        role: invite.role,
        joinedAt: new Date(),
      });
      await group.save();
    }

    // 프로젝트 로드맵일 경우 ProjectRoadmap.members에도 동기화
    if (invite.moduleType === "roadmap") {
      await ProjectRoadmap.findOneAndUpdate(
        { projectId: invite.targetId },
        {
          $pull: { members: { email: userEmail } },
        }
      );
      await ProjectRoadmap.findOneAndUpdate(
        { projectId: invite.targetId },
        {
          $push: {
            members: {
              email: userEmail,
              name: currentUserName,
              role: invite.role,
            },
          },
        }
      );
    }

    await Notification.updateMany(
      { inviteId: String(invite._id), recipientEmail: userEmail },
      { $set: { actionStatus: "accepted", isRead: true } }
    );

    await Notification.create({
      recipientEmail: invite.senderEmail,
      senderEmail: userEmail,
      senderName: currentUserName,
      type: "collab_accepted",
      moduleType: invite.moduleType,
      targetId: invite.targetId,
      targetTitle: invite.targetTitle,
      inviteId: String(invite._id),
      role: invite.role,
      title: `${currentUserName}님이 협업 요청을 수락했습니다`,
      message: `[${moduleLabel} · ${invite.targetTitle}] 협업 그룹에 합류했습니다.`,
      actionStatus: "none",
      isRead: false,
    });

    emitNotificationChange(userEmail, "collab_accepted");
    emitNotificationChange(invite.senderEmail, "collab_accepted");

    return NextResponse.json({
      success: true,
      message: `[${invite.targetTitle}] 협업 그룹에 참여했습니다.`,
      invite,
      group,
    });
  }

  // 거절 처리
  invite.status = "rejected";
  invite.rejectReason = String(rejectReason || "").trim();
  invite.respondedAt = new Date();
  await invite.save();

  await Notification.updateMany(
    { inviteId: String(invite._id), recipientEmail: userEmail },
    { $set: { actionStatus: "rejected", isRead: true } }
  );

  await Notification.create({
    recipientEmail: invite.senderEmail,
    senderEmail: userEmail,
    senderName: currentUserName,
    type: "collab_rejected",
    moduleType: invite.moduleType,
    targetId: invite.targetId,
    targetTitle: invite.targetTitle,
    inviteId: String(invite._id),
    title: `${currentUserName}님이 협업 요청을 거절했습니다`,
    message: invite.rejectReason
      ? `[${moduleLabel} · ${invite.targetTitle}] 거절 사유: ${invite.rejectReason}`
      : `[${moduleLabel} · ${invite.targetTitle}] 협업 요청이 거절되었습니다.`,
    actionStatus: "none",
    isRead: false,
  });

  emitNotificationChange(userEmail, "collab_rejected");
  emitNotificationChange(invite.senderEmail, "collab_rejected");

  return NextResponse.json({
    success: true,
    message: "협업 요청을 거절하고 요청자에게 알림을 보냈습니다.",
    invite,
  });
}

interface CancelInviteParams {
  inviteId?: string;
  userEmail: string;
}

/**
 * 2. 발신자의 초대 취소
 */
export async function handleCancelInvite({
  inviteId,
  userEmail,
}: CancelInviteParams) {
  if (!inviteId) {
    return NextResponse.json(
      { error: "초대 ID가 필요합니다." },
      { status: 400 }
    );
  }
  const invite = await CollaborationInvite.findById(inviteId);
  if (!invite || invite.senderEmail !== userEmail) {
    return NextResponse.json(
      { error: "취소할 권한이 없습니다." },
      { status: 403 }
    );
  }
  if (invite.status !== "pending") {
    return NextResponse.json(
      { error: "대기 중인 요청만 취소할 수 있습니다." },
      { status: 409 }
    );
  }
  invite.status = "cancelled";
  await invite.save();

  await Notification.deleteMany({
    inviteId: String(invite._id),
    type: "collab_invite",
  });

  emitNotificationChange(invite.receiverEmail, "collab_cancelled");

  return NextResponse.json({
    success: true,
    message: "협업 요청을 취소했습니다.",
  });
}
