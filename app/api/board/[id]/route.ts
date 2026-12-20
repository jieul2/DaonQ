import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, User } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import CommunityPost from "@/models/CommunityPost";

async function checkIsAdmin(email: string, role?: string | null): Promise<boolean> {
  if (role === "admin") return true;
  const dbUser = (await User.findOne({ email }).select("role").lean()) as { role?: string } | null;
  return dbUser?.role === "admin";
}

// 1. 단건 상세 조회 (조회수 +1)
export async function GET(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    await dbConnect();

    const post = await CommunityPost.findByIdAndUpdate(
      id,
      { $inc: { views: 1 } },
      { new: true, returnDocument: "after" }
    ).lean();

    if (!post) {
      return NextResponse.json({ error: "게시글을 찾을 수 없습니다." }, { status: 404 });
    }

    return NextResponse.json({ success: true, post });
  } catch (error) {
    console.error("GET /api/board/[id] error:", error);
    return NextResponse.json(
      { error: "게시글 조회 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

// 2. 게시글 수정 / 좋아요 / 댓글 CRUD (PUT)
export async function PUT(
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
    const { action, commentText, commentId, title, content, category, tags, linkedCalendarDate } = body;

    await dbConnect();

    const post = await CommunityPost.findById(id);
    if (!post) {
      return NextResponse.json({ error: "게시글을 찾을 수 없습니다." }, { status: 404 });
    }

    const userEmail = session.user.email;
    const userName =
      session.user.name || (session.user.email ? session.user.email.split("@")[0] : "학습자");

    if (action === "update_post") {
      const isAuthor = post.authorEmail === userEmail;
      const isAdmin = await checkIsAdmin(userEmail, session.user.role);
      if (!isAuthor && !isAdmin) {
        return NextResponse.json(
          { error: "작성자 또는 관리자만 수정할 수 있습니다." },
          { status: 403 }
        );
      }

      if (!title || !String(title).trim() || !content || !String(content).trim()) {
        return NextResponse.json(
          { error: "제목과 본문 내용을 모두 입력해주세요." },
          { status: 400 }
        );
      }

      const nextCategory = typeof category === "string" && category.trim() ? category.trim() : post.category;
      if (nextCategory === "공지" && !isAdmin) {
        return NextResponse.json(
          { error: "공지 카테고리는 관리자만 설정할 수 있습니다." },
          { status: 403 }
        );
      }

      post.title = String(title).trim();
      post.content = String(content).trim();
      post.category = nextCategory;
      if (Array.isArray(tags)) {
        post.tags = tags.map((t) => String(t).trim()).filter(Boolean);
      }
      if (linkedCalendarDate !== undefined) {
        post.linkedCalendarDate = linkedCalendarDate || null;
      }
      await post.save();
      return NextResponse.json({ success: true, post });
    }

    if (action === "toggle_like") {
      const idx = post.likes.indexOf(userEmail);
      if (idx > -1) {
        post.likes.splice(idx, 1);
      } else {
        post.likes.push(userEmail);
      }
      await post.save();
      return NextResponse.json({ success: true, likes: post.likes });
    }

    if (action === "add_comment") {
      if (!commentText || !commentText.trim()) {
        return NextResponse.json({ error: "댓글 내용을 입력해주세요." }, { status: 400 });
      }

      post.comments.push({
        id: String(Date.now()),
        authorEmail: userEmail,
        authorName: userName,
        content: commentText.trim(),
        createdAt: new Date(),
      });

      await post.save();
      return NextResponse.json({ success: true, comments: post.comments });
    }

    if (action === "edit_comment") {
      if (!commentId || !commentText || !String(commentText).trim()) {
        return NextResponse.json({ error: "수정할 댓글 내용을 입력해주세요." }, { status: 400 });
      }
      const target = post.comments.find((c: { id: string }) => c.id === String(commentId));
      if (!target) {
        return NextResponse.json({ error: "댓글을 찾을 수 없습니다." }, { status: 404 });
      }
      const isAdmin = await checkIsAdmin(userEmail, session.user.role);
      if (target.authorEmail !== userEmail && !isAdmin) {
        return NextResponse.json({ error: "댓글 작성자 또는 관리자만 수정할 수 있습니다." }, { status: 403 });
      }
      target.content = String(commentText).trim();
      post.markModified("comments");
      await post.save();
      return NextResponse.json({ success: true, comments: post.comments });
    }

    if (action === "delete_comment") {
      if (!commentId) {
        return NextResponse.json({ error: "삭제할 댓글 ID가 필요합니다." }, { status: 400 });
      }
      const idx = post.comments.findIndex((c: { id: string }) => c.id === String(commentId));
      if (idx === -1) {
        return NextResponse.json({ error: "댓글을 찾을 수 없습니다." }, { status: 404 });
      }
      const target = post.comments[idx];
      const isAdmin = await checkIsAdmin(userEmail, session.user.role);
      const isPostAuthor = post.authorEmail === userEmail;
      if (target.authorEmail !== userEmail && !isPostAuthor && !isAdmin) {
        return NextResponse.json({ error: "삭제 권한이 없습니다." }, { status: 403 });
      }
      post.comments.splice(idx, 1);
      post.markModified("comments");
      await post.save();
      return NextResponse.json({ success: true, comments: post.comments });
    }

    return NextResponse.json({ error: "지원하지 않는 액션입니다." }, { status: 400 });
  } catch (error) {
    console.error("PUT /api/board/[id] error:", error);
    return NextResponse.json(
      { error: "게시글 처리 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

// 3. 게시글 삭제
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

    const post = await CommunityPost.findById(id);
    if (!post) {
      return NextResponse.json({ error: "게시글을 찾을 수 없습니다." }, { status: 404 });
    }

    const isAdmin = await checkIsAdmin(session.user.email, session.user.role);
    if (post.authorEmail !== session.user.email && !isAdmin) {
      return NextResponse.json({ error: "작성자 또는 관리자만 삭제할 수 있습니다." }, { status: 403 });
    }

    await CommunityPost.findByIdAndDelete(id);
    return NextResponse.json({ success: true, message: "게시글이 삭제되었습니다." });
  } catch (error) {
    console.error("DELETE /api/board/[id] error:", error);
    return NextResponse.json(
      { error: "게시글 삭제 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
