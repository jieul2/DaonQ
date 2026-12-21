import { NextResponse } from "next/server";
import CollaborationGroup from "@/models/CollaborationGroup";
import Notification from "@/models/Notification";
import ProjectRoadmap from "@/models/ProjectRoadmap";
import {
  COLLAB_MODULE_META,
  type CollabModuleType,
  type CollabRole,
} from "@/lib/collaborationTypes";
import { emitNotificationChange } from "@/lib/notificationEmitter";
import { isValidModule } from "./helpers";

interface GroupMemberActionParams {
  action: "updateRole" | "removeMember" | "leave" | string;
  moduleType?: CollabModuleType;
  targetId?: string;
  memberEmail?: string;
  role?: CollabRole;
  userEmail: string;
  currentUserName: string;
}

/**
 * 3. 멤버 권한 변경 / 내보내기 / 나가기
 */
export async function handleGroupMemberAction({
  action,
  moduleType,
  targetId,
  memberEmail,
  role,
  userEmail,
  currentUserName,
}: GroupMemberActionParams) {
  if (!isValidModule(moduleType || null) || !targetId) {
    return NextResponse.json(
      { error: "모듈 및 대상 ID가 필요합니다." },
      { status: 400 }
    );
  }

  const validModuleType = moduleType as CollabModuleType;
  const group = await CollaborationGroup.findOne({
    moduleType: validModuleType,
    targetId,
  });
  if (!group) {
    return NextResponse.json(
      { error: "협업 그룹을 찾을 수 없습니다." },
      { status: 404 }
    );
  }

  const moduleLabel = COLLAB_MODULE_META[validModuleType].label;

  if (action === "leave") {
    if (group.ownerEmail === userEmail) {
      return NextResponse.json(
        { error: "소유자는 협업 그룹에서 나갈 수 없습니다." },
        { status: 400 }
      );
    }
    group.members = group.members.filter((m) => m.email !== userEmail);
    await group.save();

    if (validModuleType === "roadmap") {
      await ProjectRoadmap.findOneAndUpdate(
        { projectId: targetId },
        { $pull: { members: { email: userEmail } } }
      );
    }

    await Notification.create({
      recipientEmail: group.ownerEmail,
      senderEmail: userEmail,
      senderName: currentUserName,
      type: "collab_left",
      moduleType: validModuleType,
      targetId,
      targetTitle: group.targetTitle,
      title: `${currentUserName}님이 협업 그룹에서 나갔습니다`,
      message: `[${moduleLabel} · ${group.targetTitle}] 협업 참여를 종료했습니다.`,
      actionStatus: "none",
      isRead: false,
    });

    emitNotificationChange(group.ownerEmail, "collab_left");

    return NextResponse.json({
      success: true,
      message: "협업 그룹에서 나갔습니다.",
    });
  }

  // 소유자 전용 작업 (권한 변경 / 멤버 내보내기)
  if (group.ownerEmail !== userEmail) {
    return NextResponse.json(
      { error: "소유자만 멤버 권한을 관리할 수 있습니다." },
      { status: 403 }
    );
  }

  if (!memberEmail) {
    return NextResponse.json(
      { error: "대상 멤버 이메일이 필요합니다." },
      { status: 400 }
    );
  }

  if (action === "updateRole") {
    const nextRole: CollabRole = role === "viewer" ? "viewer" : "editor";
    group.members = group.members.map((m) =>
      m.email === memberEmail ? { ...m, role: nextRole } : m
    );
    await group.save();

    if (validModuleType === "roadmap") {
      await ProjectRoadmap.findOneAndUpdate(
        { projectId: targetId, "members.email": memberEmail },
        { $set: { "members.$.role": nextRole } }
      );
    }

    await Notification.create({
      recipientEmail: memberEmail,
      senderEmail: userEmail,
      senderName: currentUserName,
      type: "collab_role_changed",
      moduleType: validModuleType,
      targetId,
      targetTitle: group.targetTitle,
      role: nextRole,
      title: `협업 권한이 변경되었습니다`,
      message: `[${moduleLabel} · ${group.targetTitle}] 권한이 '${
        nextRole === "editor" ? "편집 가능" : "읽기 전용"
      }'(으)로 변경되었습니다.`,
      actionStatus: "none",
      isRead: false,
    });

    emitNotificationChange(memberEmail, "collab_role_changed");

    return NextResponse.json({
      success: true,
      message: "멤버 권한이 변경되었습니다.",
      members: group.members,
    });
  }

  if (action === "removeMember") {
    group.members = group.members.filter((m) => m.email !== memberEmail);
    await group.save();

    if (validModuleType === "roadmap") {
      await ProjectRoadmap.findOneAndUpdate(
        { projectId: targetId },
        { $pull: { members: { email: memberEmail } } }
      );
    }

    await Notification.create({
      recipientEmail: memberEmail,
      senderEmail: userEmail,
      senderName: currentUserName,
      type: "collab_removed",
      moduleType: validModuleType,
      targetId,
      targetTitle: group.targetTitle,
      title: `협업 공유가 해제되었습니다`,
      message: `[${moduleLabel} · ${group.targetTitle}] 협업 그룹에서 제외되었습니다.`,
      actionStatus: "none",
      isRead: false,
    });

    emitNotificationChange(memberEmail, "collab_removed");

    return NextResponse.json({
      success: true,
      message: "멤버를 협업 그룹에서 제외했습니다.",
      members: group.members,
    });
  }

  return NextResponse.json(
    { error: "지원하지 않는 작업입니다." },
    { status: 400 }
  );
}
