import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import {
  type CollabModuleType,
  type CollabRole,
} from "@/lib/collaborationTypes";
import { getUserDisplayName } from "./helpers";
import { handleCancelInvite, handleRespondToInvite } from "./inviteActions";
import { handleGroupMemberAction } from "./memberActions";

type PatchInviteAction =
  | "accept"
  | "reject"
  | "cancel"
  | "updateRole"
  | "removeMember"
  | "leave";

interface PatchInviteBody {
  action: PatchInviteAction;
  inviteId?: string;
  moduleType?: CollabModuleType;
  targetId?: string;
  memberEmail?: string;
  role?: CollabRole;
  rejectReason?: string;
}

/**
 * PATCH /api/collaboration/invites
 * 협업 요청 수락 / 거절 / 취소 / 멤버 권한 변경 / 멤버 내보내기 / 나가기
 */
export async function handlePatchInvite(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userEmail = session?.user?.email;
    if (!userEmail) {
      return NextResponse.json(
        { error: "로그인이 필요합니다." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as PatchInviteBody;
    const {
      action,
      inviteId,
      moduleType,
      targetId,
      memberEmail,
      role,
      rejectReason,
    } = body;

    await dbConnect();
    const currentUserName = getUserDisplayName(session.user?.name, userEmail);

    if (action === "accept" || action === "reject") {
      return handleRespondToInvite({
        action,
        inviteId,
        rejectReason,
        userEmail,
        currentUserName,
      });
    }

    if (action === "cancel") {
      return handleCancelInvite({ inviteId, userEmail });
    }

    return handleGroupMemberAction({
      action,
      moduleType,
      targetId,
      memberEmail,
      role,
      userEmail,
      currentUserName,
    });
  } catch (error) {
    console.error("PATCH /api/collaboration/invites error:", error);
    return NextResponse.json(
      { error: "협업 상태 변경 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
