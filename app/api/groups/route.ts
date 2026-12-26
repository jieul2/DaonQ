import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Group from "@/models/Group";

function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// 1. 내가 가입한 그룹 및 공개 탐색용 스터디 그룹 목록
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userEmail = session?.user?.email?.trim().toLowerCase() || "";

    await dbConnect();

    const myGroups = userEmail
      ? await Group.find({ "members.email": userEmail }).sort({ updatedAt: -1 }).lean()
      : [];

    const rawPublicGroups = await Group.find({})
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    // 비멤버에게는 초대 코드와 다른 사람의 가입 요청 내역을 절대 노출하지 않음
    const publicGroups = rawPublicGroups.map((g) => {
      const isMember =
        Boolean(userEmail) &&
        (g.ownerEmail?.toLowerCase() === userEmail ||
          (g.members || []).some((m: { email: string }) => m.email?.toLowerCase() === userEmail));
      const myReq = userEmail
        ? (g.joinRequests || []).find(
            (r: { email: string; status: string }) => r.email?.toLowerCase() === userEmail
          )
        : null;

      return {
        _id: g._id,
        name: g.name,
        description: g.description,
        category: g.category,
        ownerEmail: g.ownerEmail,
        ownerName: g.ownerName,
        inviteCode: isMember ? g.inviteCode : undefined,
        memberCount: (g.members || []).length,
        sharedCount: (g.sharedItems || []).length,
        members: isMember ? g.members : [],
        sharedItems: isMember ? g.sharedItems : [],
        isMember,
        myRequestStatus: myReq?.status || null,
        createdAt: g.createdAt,
      };
    });

    return NextResponse.json({
      success: true,
      myGroups: myGroups.map((g) => ({
        ...g,
        memberCount: (g.members || []).length,
        sharedCount: (g.sharedItems || []).length,
        pendingRequestCount: (g.joinRequests || []).filter(
          (r: { status: string }) => r.status === "pending"
        ).length,
      })),
      publicGroups,
    });
  } catch (error) {
    console.error("GET /api/groups error:", error);
    return NextResponse.json(
      { error: "스터디 그룹 목록을 불러오지 못했습니다." },
      { status: 500 }
    );
  }
}

// 2. 신규 스터디 그룹 생성 (하드코딩 더미 데이터 없이 빈 그룹으로 생성)
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    const body = await req.json();
    const { name, description = "", category = "시험대비" } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: "그룹 이름을 입력해주세요." }, { status: 400 });
    }

    await dbConnect();

    let inviteCode = generateInviteCode();
    let existing = await Group.findOne({ inviteCode });
    while (existing) {
      inviteCode = generateInviteCode();
      existing = await Group.findOne({ inviteCode });
    }

    const ownerEmail = session.user.email.trim().toLowerCase();
    const ownerName =
      session.user.name || (ownerEmail ? ownerEmail.split("@")[0] : "스터디장");

    const newGroup = await Group.create({
      name: name.trim(),
      description: description.trim(),
      category,
      ownerEmail,
      ownerName,
      inviteCode,
      members: [
        {
          email: ownerEmail,
          name: ownerName,
          role: "owner",
          joinedAt: new Date(),
        },
      ],
      joinRequests: [],
      sharedItems: [],
      channels: ["일반", "공지사항", "질문답변", "자료공유"],
    });

    return NextResponse.json({ success: true, group: newGroup }, { status: 201 });
  } catch (error) {
    console.error("POST /api/groups error:", error);
    return NextResponse.json(
      { error: "그룹 생성 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
