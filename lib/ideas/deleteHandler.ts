import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Idea from "@/models/Idea";
import { getCollabAccess } from "@/lib/collaborationServer";

// 5. 삭제 (카드 소유자 또는 editor 권한 확인)
export async function handleDelete(req: Request) {
  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email;
  if (!userEmail) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { success: false, error: "ID is required" },
      { status: 400 }
    );
  }

  const existing =
    id.length === 24 ? await Idea.findById(id) : await Idea.findOne({ id });

  if (!existing) {
    return NextResponse.json(
      { success: false, error: "삭제할 항목을 찾을 수 없습니다." },
      { status: 404 }
    );
  }

  if (existing.authorEmail && existing.authorEmail !== userEmail) {
    const access = await getCollabAccess(
      "backlog",
      existing.authorEmail,
      userEmail,
      existing.authorEmail
    );
    if (!access.canEdit) {
      return NextResponse.json(
        { success: false, error: "삭제 권한이 없습니다." },
        { status: 403 }
      );
    }
  }

  await Idea.findByIdAndDelete(existing._id);
  return NextResponse.json({ success: true }, { status: 200 });
}
