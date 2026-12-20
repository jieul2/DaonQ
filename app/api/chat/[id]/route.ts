import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, User } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import ChatMessage, { type IChatReaction } from "@/models/ChatMessage";
import { chatEmitter } from "@/lib/chatEmitter";

async function checkIsAdmin(email: string, role?: string | null): Promise<boolean> {
  if (role === "admin") return true;
  const dbUser = (await User.findOne({ email }).select("role").lean()) as { role?: string } | null;
  return dbUser?.role === "admin";
}

// 1. 메시지 리액션(이모티콘) 토글 (PATCH)
export async function PATCH(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    const { id } = await props.params;
    const body = await req.json();
    const { action, emoji } = body as { action?: string; emoji?: string };

    if (action !== "toggle_reaction" || !emoji || !emoji.trim()) {
      return NextResponse.json({ error: "유효하지 않은 요청입니다." }, { status: 400 });
    }

    await dbConnect();
    const msg = await ChatMessage.findById(id);
    if (!msg) {
      return NextResponse.json({ error: "메시지를 찾을 수 없습니다." }, { status: 404 });
    }

    const cleanEmoji = emoji.trim().slice(0, 8);
    const userEmail = session.user.email;
    const reactions: IChatReaction[] = Array.isArray(msg.reactions) ? [...msg.reactions] : [];

    const existingIdx = reactions.findIndex((r) => r.emoji === cleanEmoji);
    if (existingIdx > -1) {
      const target = reactions[existingIdx];
      const userIdx = target.users.indexOf(userEmail);
      if (userIdx > -1) {
        const nextUsers = target.users.filter((u) => u !== userEmail);
        if (nextUsers.length === 0) {
          reactions.splice(existingIdx, 1);
        } else {
          reactions[existingIdx] = { emoji: cleanEmoji, users: nextUsers };
        }
      } else {
        reactions[existingIdx] = { emoji: cleanEmoji, users: [...target.users, userEmail] };
      }
    } else {
      reactions.push({ emoji: cleanEmoji, users: [userEmail] });
    }

    msg.reactions = reactions;
    msg.markModified("reactions");
    await msg.save();

    const msgObj = typeof msg.toObject === "function" ? msg.toObject() : msg;
    const sanitizedMsg = {
      ...msgObj,
      _id: String(msg._id),
    };

    try {
      chatEmitter.emit("update_message", sanitizedMsg);
    } catch (emitterErr) {
      console.error("ChatEmitter update broadcast error:", emitterErr);
    }

    return NextResponse.json({ success: true, message: sanitizedMsg });
  } catch (error) {
    console.error("PATCH /api/chat/[id] error:", error);
    return NextResponse.json(
      { error: "이모티콘 반응 처리 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

// 2. 메시지 삭제 (작성자 또는 관리자)
export async function DELETE(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
    }

    const { id } = await props.params;
    await dbConnect();

    const msg = await ChatMessage.findById(id);
    if (!msg) {
      return NextResponse.json({ error: "메시지를 찾을 수 없습니다." }, { status: 404 });
    }

    const isAdmin = await checkIsAdmin(session.user.email, session.user.role);
    if (msg.senderEmail !== session.user.email && !isAdmin) {
      return NextResponse.json(
        { error: "작성자 또는 관리자만 삭제할 수 있습니다." },
        { status: 403 }
      );
    }

    const payload = {
      _id: String(msg._id),
      groupId: msg.groupId,
      channelName: msg.channelName,
    };

    await ChatMessage.findByIdAndDelete(id);

    try {
      chatEmitter.emit("delete_message", payload);
    } catch (emitterErr) {
      console.error("ChatEmitter delete broadcast error:", emitterErr);
    }

    return NextResponse.json({ success: true, deletedId: payload._id });
  } catch (error) {
    console.error("DELETE /api/chat/[id] error:", error);
    return NextResponse.json(
      { error: "메시지 삭제 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
