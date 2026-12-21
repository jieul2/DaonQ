import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, User } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import CollaborationInvite from "@/models/CollaborationInvite";
import CollaborationGroup from "@/models/CollaborationGroup";
import Notification from "@/models/Notification";
import {
  COLLAB_MODULE_META,
  type CollabRole,
} from "@/lib/collaborationTypes";
import { resolveResourceOwner } from "@/lib/collaborationServer";
import { emitNotificationChange } from "@/lib/notificationEmitter";
import { getUserDisplayName, isValidModule } from "./helpers";

interface PostInviteBody {
  moduleType: string;
  targetId: string;
  targetTitle?: string;
  receiverEmail: string;
  role?: CollabRole;
  message?: string;
}

/**
 * POST /api/collaboration/invites
 * 회원 검색 결과 대상에게 특정 모듈 리소스 협업 요청 전송
 */
export async function handlePostInvite(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const senderEmail = session?.user?.email;
    if (!senderEmail) {
      return NextResponse.json(
        { error: "로그인이 필요합니다." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as PostInviteBody;
    const {
      moduleType,
      targetId,
      targetTitle: bodyTitle,
      receiverEmail,
      role = "editor",
      message = "",
    } = body;

    if (!isValidModule(moduleType) || !targetId || !receiverEmail) {
      return NextResponse.json(
        { error: "모듈, 대상 ID, 초대할 회원을 모두 선택해주세요." },
        { status: 400 }
      );
    }

    if (receiverEmail === senderEmail) {
      return NextResponse.json(
        { error: "본인에게는 협업 요청을 보낼 수 없습니다." },
        { status: 400 }
      );
    }

    await dbConnect();

    const receiver = await User.findOne({ email: receiverEmail })
      .select("name email")
      .lean();
    if (!receiver || !receiver.email) {
      return NextResponse.json(
        { error: "초대할 회원을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const ownerInfo = await resolveResourceOwner(moduleType, targetId, {
      email: senderEmail,
      name: session.user?.name,
    });

    if (!ownerInfo) {
      return NextResponse.json(
        { error: "공유할 대상을 찾을 수 없습니다. 먼저 저장 후 시도해주세요." },
        { status: 404 }
      );
    }

    const existingGroup = await CollaborationGroup.findOne({
      moduleType,
      targetId,
    }).lean();

    const isOwner = ownerInfo.ownerEmail === senderEmail;
    const isEditorMember = existingGroup?.members?.some(
      (m) => m.email === senderEmail && m.role === "editor"
    );

    if (!isOwner && !isEditorMember) {
      return NextResponse.json(
        { error: "이 리소스에 협업자를 초대할 권한이 없습니다." },
        { status: 403 }
      );
    }

    if (
      ownerInfo.ownerEmail === receiverEmail ||
      existingGroup?.members?.some((m) => m.email === receiverEmail)
    ) {
      return NextResponse.json(
        { error: "이미 해당 모듈 협업 그룹에 참여 중인 회원입니다." },
        { status: 409 }
      );
    }

    const duplicatePending = await CollaborationInvite.findOne({
      moduleType,
      targetId,
      receiverEmail,
      status: "pending",
    });
    if (duplicatePending) {
      return NextResponse.json(
        { error: "이미 수락 대기 중인 협업 요청이 있습니다." },
        { status: 409 }
      );
    }

    const senderName = getUserDisplayName(session.user?.name, senderEmail);
    const receiverName = getUserDisplayName(receiver.name, receiver.email);
    const resolvedTitle = (bodyTitle || ownerInfo.targetTitle).trim();
    const normalizedRole: CollabRole = role === "viewer" ? "viewer" : "editor";
    const moduleLabel = COLLAB_MODULE_META[moduleType].label;

    const invite = await CollaborationInvite.create({
      moduleType,
      targetId,
      targetTitle: resolvedTitle,
      role: normalizedRole,
      senderEmail,
      senderName,
      receiverEmail,
      receiverName,
      message: String(message || "").trim(),
      status: "pending",
    });

    await Notification.create({
      recipientEmail: receiverEmail,
      senderEmail,
      senderName,
      type: "collab_invite",
      moduleType,
      targetId,
      targetTitle: resolvedTitle,
      inviteId: String(invite._id),
      role: normalizedRole,
      title: `${senderName}님의 ${moduleLabel} 협업 요청`,
      message:
        String(message || "").trim() ||
        `[${resolvedTitle}] ${
          normalizedRole === "editor" ? "편집 가능" : "읽기 전용"
        } 협업에 초대했습니다.`,
      actionStatus: "pending",
      isRead: false,
    });

    emitNotificationChange(receiverEmail, "collab_invite");

    return NextResponse.json(
      {
        success: true,
        message: `${receiverName}님에게 협업 요청을 보냈습니다.`,
        invite,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/collaboration/invites error:", error);
    return NextResponse.json(
      { error: "협업 요청 전송 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
