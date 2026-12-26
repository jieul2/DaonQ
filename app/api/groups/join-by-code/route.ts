import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Group from "@/models/Group";

// 6자리 초대코드만으로 즉시 스터디 그룹 참여
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const rawCode = typeof body.inviteCode === "string" ? body.inviteCode.trim().toUpperCase() : "";
    if (!rawCode) {
      return NextResponse.json({ error: "초대 코드를 입력해주세요." }, { status: 400 });
    }

    await dbConnect();
    const group = await Group.findOne({ inviteCode: rawCode });
    if (!group) {
      return NextResponse.json(
        { error: "해당 초대 코드와 일치하는 스터디 그룹을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const userEmail = session.user.email.trim().toLowerCase();
    const userName = session.user.name || userEmail.split("@")[0];

    const alreadyMember = (group.members || []).some(
      (m: { email: string }) => m.email?.toLowerCase() === userEmail
    );
    if (alreadyMember) {
      return NextResponse.json({
        success: true,
        alreadyMember: true,
        message: "이미 가입된 그룹입니다.",
        groupId: group._id.toString(),
        group,
      });
    }

    group.members.push({
      email: userEmail,
      name: userName,
      role: "member",
      joinedAt: new Date(),
    });

    // 기존 가입 신청이 있었다면 승인 완료로 정리
    if (Array.isArray(group.joinRequests)) {
      group.joinRequests = group.joinRequests.filter(
        (r: { email: string }) => r.email?.toLowerCase() !== userEmail
      );
    }

    await group.save();

    return NextResponse.json({
      success: true,
      message: `'${group.name}' 그룹에 바로 참여했습니다.`,
      groupId: group._id.toString(),
      group,
    });
  } catch (error) {
    console.error("POST /api/groups/join-by-code error:", error);
    return NextResponse.json(
      { error: "초대 코드 가입 처리 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
