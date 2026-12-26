import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Group from "@/models/Group";
import Notification from "@/models/Notification";
import { emitNotificationChange } from "@/lib/notificationEmitter";

async function requireGroupManager(groupId: string, userEmail: string, role?: string | null) {
  const group = await Group.findById(groupId);
  if (!group) return { error: "그룹을 찾을 수 없습니다.", status: 404 as const };
  const isOwner = group.ownerEmail?.toLowerCase() === userEmail;
  const isGroupAdmin = (group.members || []).some(
    (m: { email: string; role: string }) => m.email?.toLowerCase() === userEmail && m.role === "admin"
  );
  if (!isOwner && !isGroupAdmin && role !== "admin") {
    return { error: "스터디장 또는 관리자 권한이 필요합니다.", status: 403 as const };
  }
  return { group };
}

// 가입 신청 승인/거부
export async function PATCH(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
    }
    const adminEmail = session.user.email.trim().toLowerCase();
    const adminName = session.user.name || "스터디장";
    const { id } = await props.params;
    const body = await req.json().catch(() => ({}));
    const action = body.action as "approve" | "reject";
    const targetEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!targetEmail || (action !== "approve" && action !== "reject")) {
      return NextResponse.json({ error: "유효한 요청 정보가 필요합니다." }, { status: 400 });
    }

    await dbConnect();
    const check = await requireGroupManager(id, adminEmail, session.user.role);
    if ("error" in check) {
      return NextResponse.json({ error: check.error }, { status: check.status });
    }

    const { group } = check;
    const reqEntry = (group.joinRequests || []).find(
      (r: { email: string }) => r.email?.toLowerCase() === targetEmail
    );
    if (!reqEntry) {
      return NextResponse.json({ error: "해당 가입 신청을 찾을 수 없습니다." }, { status: 404 });
    }

    reqEntry.status = action === "approve" ? "approved" : "rejected";
    reqEntry.reviewedAt = new Date();

    if (action === "approve") {
      const exists = (group.members || []).some(
        (m: { email: string }) => m.email?.toLowerCase() === targetEmail
      );
      if (!exists) {
        group.members.push({
          email: targetEmail,
          name: reqEntry.name || targetEmail.split("@")[0],
          role: "member",
          joinedAt: new Date(),
        });
      }
    }

    await group.save();

    await Notification.create({
      recipientEmail: targetEmail,
      senderEmail: adminEmail,
      senderName: adminName,
      type: "system",
      moduleType: "group",
      targetId: group._id.toString(),
      targetTitle: group.name,
      title:
        action === "approve"
          ? `[${group.name}] 가입 신청 승인됨`
          : `[${group.name}] 가입 신청 거부됨`,
      message:
        action === "approve"
          ? "스터디 그룹 가입이 승인되었습니다. 지금 바로 입장할 수 있습니다."
          : "스터디장 검토 결과 가입 신청이 거부되었습니다.",
      actionStatus: "none",
      isRead: false,
    });
    emitNotificationChange(targetEmail, "group_join_reviewed");

    return NextResponse.json({ success: true, group });
  } catch (error) {
    console.error("PATCH /api/groups/[id]/members error:", error);
    return NextResponse.json({ error: "가입 신청 처리 실패" }, { status: 500 });
  }
}

// 멤버 내보내기 (강퇴)
export async function DELETE(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
    }
    const adminEmail = session.user.email.trim().toLowerCase();
    const adminName = session.user.name || "스터디장";
    const { id } = await props.params;
    const { searchParams } = new URL(req.url);
    const targetEmail = (searchParams.get("email") || "").trim().toLowerCase();

    if (!targetEmail) {
      return NextResponse.json({ error: "내보낼 멤버 이메일이 필요합니다." }, { status: 400 });
    }

    await dbConnect();
    const check = await requireGroupManager(id, adminEmail, session.user.role);
    if ("error" in check) {
      return NextResponse.json({ error: check.error }, { status: check.status });
    }

    const { group } = check;
    if (group.ownerEmail?.toLowerCase() === targetEmail) {
      return NextResponse.json({ error: "스터디장은 내보낼 수 없습니다." }, { status: 400 });
    }

    const beforeLen = (group.members || []).length;
    group.members = (group.members || []).filter(
      (m: { email: string }) => m.email?.toLowerCase() !== targetEmail
    );
    if (group.members.length === beforeLen) {
      return NextResponse.json({ error: "해당 멤버를 찾을 수 없습니다." }, { status: 404 });
    }

    await group.save();

    await Notification.create({
      recipientEmail: targetEmail,
      senderEmail: adminEmail,
      senderName: adminName,
      type: "system",
      moduleType: "group",
      targetId: "",
      targetTitle: group.name,
      title: `[${group.name}] 그룹에서 제외됨`,
      message: `${adminName}님에 의해 스터디 그룹 멤버에서 제외되었습니다.`,
      actionStatus: "none",
      isRead: false,
    });
    emitNotificationChange(targetEmail, "group_member_removed");

    return NextResponse.json({ success: true, group });
  } catch (error) {
    console.error("DELETE /api/groups/[id]/members error:", error);
    return NextResponse.json({ error: "멤버 내보내기 실패" }, { status: 500 });
  }
}
