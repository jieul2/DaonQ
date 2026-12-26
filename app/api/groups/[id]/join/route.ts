import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Group from "@/models/Group";
import Notification from "@/models/Notification";
import { emitNotificationChange } from "@/lib/notificationEmitter";

// 초대코드 즉시 가입 또는 공개 그룹 가입 신청(스터디장 승인 대기)
export async function POST(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    const { id } = await props.params;
    const body = await req.json().catch(() => ({}));
    const inviteCode =
      typeof body.inviteCode === "string" ? body.inviteCode.trim().toUpperCase() : "";
    const message =
      typeof body.message === "string" ? body.message.trim().slice(0, 300) : "";

    await dbConnect();

    const group = await Group.findById(id);
    if (!group) {
      return NextResponse.json({ error: "그룹을 찾을 수 없습니다." }, { status: 404 });
    }

    const userEmail = session.user.email.trim().toLowerCase();
    const userName = session.user.name || userEmail.split("@")[0];

    const alreadyMember = (group.members || []).some(
      (m: { email: string }) => m.email?.toLowerCase() === userEmail
    );
    if (alreadyMember) {
      return NextResponse.json({ success: true, joined: true, message: "이미 가입된 그룹입니다.", group });
    }

    // 1. 초대 코드가 입력된 경우: 코드 일치 시 즉시 가입
    if (inviteCode) {
      if (group.inviteCode !== inviteCode) {
        return NextResponse.json({ error: "초대 코드가 일치하지 않습니다." }, { status: 400 });
      }
      group.members.push({
        email: userEmail,
        name: userName,
        role: "member",
        joinedAt: new Date(),
      });
      group.joinRequests = (group.joinRequests || []).filter(
        (r: { email: string }) => r.email?.toLowerCase() !== userEmail
      );
      await group.save();
      return NextResponse.json({
        success: true,
        joined: true,
        message: "초대 코드로 그룹에 바로 참여했습니다.",
        group,
      });
    }

    // 2. 초대 코드 없이 공개 그룹 가입 신청: 스터디장 승인 대기 등록 + 알림 발송
    if (!Array.isArray(group.joinRequests)) {
      group.joinRequests = [];
    }

    const existingReq = group.joinRequests.find(
      (r: { email: string; status: string }) => r.email?.toLowerCase() === userEmail
    );

    if (existingReq && existingReq.status === "pending") {
      existingReq.message = message || existingReq.message;
      existingReq.name = userName;
      existingReq.requestedAt = new Date();
    } else if (existingReq) {
      existingReq.status = "pending";
      existingReq.name = userName;
      existingReq.message = message;
      existingReq.requestedAt = new Date();
      existingReq.reviewedAt = undefined;
    } else {
      group.joinRequests.push({
        email: userEmail,
        name: userName,
        message,
        status: "pending",
        requestedAt: new Date(),
      });
    }

    await group.save();

    const ownerEmail = group.ownerEmail?.trim().toLowerCase();
    if (ownerEmail && ownerEmail !== userEmail) {
      await Notification.create({
        recipientEmail: ownerEmail,
        senderEmail: userEmail,
        senderName: userName,
        type: "system",
        moduleType: "group",
        targetId: group._id.toString(),
        targetTitle: group.name,
        title: `[${group.name}] 새 스터디 가입 신청`,
        message: message
          ? `${userName}님이 가입을 신청했습니다: "${message}"`
          : `${userName}님(${userEmail})이 스터디 가입을 신청했습니다.`,
        actionStatus: "none",
        isRead: false,
      });
      emitNotificationChange(ownerEmail, "group_join_request");
    }

    return NextResponse.json({
      success: true,
      joined: false,
      pending: true,
      message: "스터디 가입을 신청했습니다. 스터디장 승인 후 참여됩니다.",
    });
  } catch (error) {
    console.error("POST /api/groups/[id]/join error:", error);
    return NextResponse.json(
      { error: "그룹 가입 처리 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
