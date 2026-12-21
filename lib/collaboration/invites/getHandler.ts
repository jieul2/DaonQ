import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import CollaborationInvite from "@/models/CollaborationInvite";
import CollaborationGroup from "@/models/CollaborationGroup";
import { resolveResourceOwner } from "@/lib/collaborationServer";
import { isValidModule } from "./helpers";

/**
 * GET /api/collaboration/invites?moduleType=...&targetId=...
 * 해당 모듈/리소스의 협업 그룹 멤버 및 대기 중인 초대 목록 조회
 */
export async function handleGetInvites(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userEmail = session?.user?.email;
    if (!userEmail) {
      return NextResponse.json(
        { error: "로그인이 필요합니다." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const moduleType = searchParams.get("moduleType");
    const targetId = searchParams.get("targetId");

    await dbConnect();

    if (isValidModule(moduleType) && targetId) {
      const ownerInfo = await resolveResourceOwner(moduleType, targetId, {
        email: userEmail,
        name: session.user?.name,
      });

      const group = await CollaborationGroup.findOne({
        moduleType,
        targetId,
      }).lean();

      const isOwner =
        ownerInfo?.ownerEmail === userEmail || group?.ownerEmail === userEmail;
      const memberEntry = group?.members?.find((m) => m.email === userEmail);

      if (!isOwner && !memberEntry) {
        return NextResponse.json(
          { error: "접근 권한이 없습니다." },
          { status: 403 }
        );
      }

      const pendingInvites = await CollaborationInvite.find({
        moduleType,
        targetId,
        status: "pending",
      })
        .sort({ createdAt: -1 })
        .lean();

      return NextResponse.json({
        success: true,
        isOwner,
        myRole: isOwner ? "owner" : memberEntry?.role || null,
        owner: {
          email: group?.ownerEmail || ownerInfo?.ownerEmail || userEmail,
          name:
            group?.ownerName ||
            ownerInfo?.ownerName ||
            userEmail.split("@")[0],
        },
        targetTitle:
          group?.targetTitle || ownerInfo?.targetTitle || "공유 워크스페이스",
        members: group?.members || [],
        pendingInvites,
      });
    }

    // 전체: 내가 받은 대기 중인 초대 + 내가 협업 중인 그룹 목록
    const [incomingInvites, outgoingInvites, groups] = await Promise.all([
      CollaborationInvite.find({
        receiverEmail: userEmail,
        status: "pending",
      })
        .sort({ createdAt: -1 })
        .lean(),
      CollaborationInvite.find({
        senderEmail: userEmail,
        status: "pending",
      })
        .sort({ createdAt: -1 })
        .lean(),
      CollaborationGroup.find({
        $or: [{ ownerEmail: userEmail }, { "members.email": userEmail }],
      })
        .sort({ updatedAt: -1 })
        .lean(),
    ]);

    return NextResponse.json({
      success: true,
      incomingInvites,
      outgoingInvites,
      groups,
    });
  } catch (error) {
    console.error("GET /api/collaboration/invites error:", error);
    return NextResponse.json(
      { error: "협업 정보 조회 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
