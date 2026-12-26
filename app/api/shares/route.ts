import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Group from "@/models/Group";
import Notification from "@/models/Notification";
import SharedResource, { type SharedResourceType } from "@/models/SharedResource";
import VocabSet from "@/models/VocabSet";
import Question from "@/models/Question";
import MarkdownDoc from "@/models/MarkdownDoc";
import Note from "@/models/Note";
import { withAudit } from "@/lib/withAudit";
import { emitNotificationChange } from "@/lib/notificationEmitter";
import { buildQuestionPackKey, normalizeEmail } from "@/lib/sharing/access";

const ALLOWED_RESOURCE_TYPES = new Set<SharedResourceType>([
  "question_pack",
  "vocab",
  "markdown",
  "note",
  "mindmap",
  "canvas",
  "erd",
  "drawing",
]);

const RESOURCE_LABELS: Record<string, string> = {
  vocab: "단어장",
  question_pack: "문제 세트",
  markdown: "마크다운 문서",
  note: "지식노트",
};

function resolveShareLink(
  resourceType: SharedResourceType,
  resourceKey: string,
  meta?: { subject?: string; examType?: string; ownerEmail?: string; link?: string }
): string {
  if (meta?.link) return meta.link;
  if (resourceType === "vocab") {
    return `/vocab?id=${encodeURIComponent(resourceKey)}`;
  }
  if (resourceType === "markdown") {
    return `/markdown?id=${encodeURIComponent(resourceKey)}`;
  }
  if (resourceType === "note") {
    return `/diary`;
  }
  if (resourceType === "question_pack" && meta?.subject && meta?.examType && meta?.ownerEmail) {
    return `/exam?source=personal&subject=${encodeURIComponent(meta.subject)}&examType=${encodeURIComponent(meta.examType)}&owner=${encodeURIComponent(meta.ownerEmail)}`;
  }
  return "/";
}

async function handleGet(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const userEmail = normalizeEmail(session.user.email);
  const { searchParams } = new URL(req.url);
  const resourceType = searchParams.get("resourceType") as SharedResourceType | null;
  const resourceKey = searchParams.get("resourceKey") || "";

  if (!resourceType || !resourceKey || !ALLOWED_RESOURCE_TYPES.has(resourceType)) {
    return NextResponse.json({ error: "유효한 공유 대상 정보가 필요합니다." }, { status: 400 });
  }

  const shares = await SharedResource.find({
    resourceType,
    resourceKey,
    ownerEmail: userEmail,
  })
    .sort({ createdAt: -1 })
    .lean();

  return NextResponse.json({ success: true, shares });
}

async function handlePost(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const ownerEmail = normalizeEmail(session.user.email);
  const ownerName = session.user.name || ownerEmail.split("@")[0];
  const body = await req.json().catch(() => ({}));

  const resourceType = body.resourceType as SharedResourceType;
  let resourceKey = String(body.resourceKey || "").trim();
  const resourceTitle = String(body.resourceTitle || "").trim();
  const targetType = body.targetType === "group" ? "group" : "user";
  const permission = body.permission === "editor" ? "editor" : "viewer";
  const metaInput = (body.meta || {}) as {
    subject?: string;
    examType?: string;
    ownerEmail?: string;
    link?: string;
  };

  if (!ALLOWED_RESOURCE_TYPES.has(resourceType)) {
    return NextResponse.json({ error: "지원하지 않는 공유 유형입니다." }, { status: 400 });
  }

  // 소유권 확인
  if (resourceType === "vocab") {
    if (!mongoose.Types.ObjectId.isValid(resourceKey)) {
      return NextResponse.json({ error: "유효한 단어장 ID가 아닙니다." }, { status: 400 });
    }
    const vocab = (await VocabSet.findById(resourceKey)
      .select("ownerEmail scope title")
      .lean()) as { ownerEmail?: string; scope?: string; title?: string } | null;
    if (!vocab) {
      return NextResponse.json({ error: "단어장을 찾을 수 없습니다." }, { status: 404 });
    }
    if (normalizeEmail(vocab.ownerEmail) !== ownerEmail && vocab.scope !== "global") {
      return NextResponse.json({ error: "본인의 단어장만 공유할 수 있습니다." }, { status: 403 });
    }
  } else if (resourceType === "question_pack") {
    const subject = String(metaInput.subject || "").trim();
    const examType = String(metaInput.examType || "").trim();
    if (!subject || !examType) {
      return NextResponse.json({ error: "공유할 과목과 회차 정보가 필요합니다." }, { status: 400 });
    }
    const count = await Question.countDocuments({
      scope: "personal",
      ownerEmail,
      subject,
      examType,
    });
    if (count === 0) {
      return NextResponse.json({ error: "본인이 만든 문제 세트만 공유할 수 있습니다." }, { status: 403 });
    }
    resourceKey = buildQuestionPackKey(ownerEmail, subject, examType);
  } else if (resourceType === "markdown") {
    if (!mongoose.Types.ObjectId.isValid(resourceKey)) {
      return NextResponse.json({ error: "유효한 문서 ID가 아닙니다." }, { status: 400 });
    }
    const md = (await MarkdownDoc.findById(resourceKey)
      .select("userEmail")
      .lean()) as { userEmail?: string } | null;
    if (!md) {
      return NextResponse.json({ error: "문서를 찾을 수 없습니다." }, { status: 404 });
    }
    if (normalizeEmail(md.userEmail) !== ownerEmail) {
      return NextResponse.json({ error: "본인의 문서만 공유할 수 있습니다." }, { status: 403 });
    }
  } else if (resourceType === "note") {
    if (!mongoose.Types.ObjectId.isValid(resourceKey)) {
      return NextResponse.json({ error: "유효한 노트 ID가 아닙니다." }, { status: 400 });
    }
    const note = (await Note.findById(resourceKey)
      .select("userEmail")
      .lean()) as { userEmail?: string } | null;
    if (!note) {
      return NextResponse.json({ error: "지식노트를 찾을 수 없습니다." }, { status: 404 });
    }
    if (normalizeEmail(note.userEmail) !== ownerEmail) {
      return NextResponse.json({ error: "본인의 노트만 공유할 수 있습니다." }, { status: 403 });
    }
  }

  if (!resourceKey || !resourceTitle) {
    return NextResponse.json({ error: "공유할 대상 제목과 키가 필요합니다." }, { status: 400 });
  }

  const meta = {
    subject: metaInput.subject,
    examType: metaInput.examType,
    ownerEmail: resourceType === "question_pack" ? ownerEmail : metaInput.ownerEmail,
    link: resolveShareLink(resourceType, resourceKey, {
      ...metaInput,
      ownerEmail: resourceType === "question_pack" ? ownerEmail : metaInput.ownerEmail,
    }),
  };

  if (targetType === "user") {
    const targetEmail = normalizeEmail(body.targetEmail);
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      return NextResponse.json({ error: "올바른 수신자 이메일을 입력해 주세요." }, { status: 400 });
    }
    if (targetEmail === ownerEmail) {
      return NextResponse.json({ error: "본인에게는 공유할 수 없습니다." }, { status: 400 });
    }

    const share = await SharedResource.findOneAndUpdate(
      { resourceType, resourceKey, targetType: "user", targetEmail, targetGroupId: "" },
      {
        $set: {
          resourceTitle,
          ownerEmail,
          ownerName,
          permission,
          meta,
          targetGroupId: "",
          targetGroupName: "",
        },
      },
      { upsert: true, returnDocument: "after" }
    );

    if (
      resourceType === "vocab" ||
      resourceType === "question_pack" ||
      resourceType === "markdown" ||
      resourceType === "note"
    ) {
      const label = RESOURCE_LABELS[resourceType] || "자료";
      await Notification.create({
        recipientEmail: targetEmail,
        senderEmail: ownerEmail,
        senderName: ownerName,
        type: "system",
        moduleType: resourceType,
        targetId:
          resourceType === "vocab" || resourceType === "markdown"
            ? resourceKey
            : meta.link || "/",
        targetTitle: resourceTitle,
        title: `${ownerName}님이 ${label}을 공유했습니다`,
        message: `[${resourceTitle}] (${permission === "editor" ? "편집 가능" : "열람·복사 가능"})`,
        actionStatus: "none",
        isRead: false,
      });
      emitNotificationChange(targetEmail, "resource_shared");
    }

    return NextResponse.json({ success: true, share }, { status: 201 });
  }

  // targetType === "group"
  const groupId = String(body.targetGroupId || "").trim();
  if (!groupId || !mongoose.Types.ObjectId.isValid(groupId)) {
    return NextResponse.json({ error: "유효한 스터디 그룹을 선택해 주세요." }, { status: 400 });
  }
  const group = await Group.findById(groupId);
  if (!group) {
    return NextResponse.json({ error: "스터디 그룹을 찾을 수 없습니다." }, { status: 404 });
  }

  const isMember =
    normalizeEmail(group.ownerEmail) === ownerEmail ||
    (group.members || []).some((m: { email: string }) => normalizeEmail(m.email) === ownerEmail);
  if (!isMember) {
    return NextResponse.json({ error: "가입한 스터디 그룹에만 공유할 수 있습니다." }, { status: 403 });
  }

  const share = await SharedResource.findOneAndUpdate(
    { resourceType, resourceKey, targetType: "group", targetEmail: "", targetGroupId: groupId },
    {
      $set: {
        resourceTitle,
        ownerEmail,
        ownerName,
        targetEmail: "",
        targetGroupName: group.name,
        permission,
        meta,
      },
    },
    { upsert: true, returnDocument: "after" }
  );

  // 그룹 공유 탭(sharedItems)에도 실제 열람 링크 자동 등록
  if (
    resourceType === "vocab" ||
    resourceType === "question_pack" ||
    resourceType === "markdown" ||
    resourceType === "note"
  ) {
    const label = RESOURCE_LABELS[resourceType] || "자료";
    const groupItemType =
      resourceType === "markdown" || resourceType === "note" ? "note" : resourceType;
    const shareRefId = share._id.toString();
    const alreadyExists = (group.sharedItems || []).some(
      (item: { shareRefId?: string; link?: string }) =>
        item.shareRefId === shareRefId || item.link === meta.link
    );
    if (!alreadyExists) {
      group.sharedItems.unshift({
        type: groupItemType,
        title: resourceTitle,
        link: meta.link,
        sharedBy: ownerName,
        shareRefId,
        createdAt: new Date(),
      });
      await group.save();
    }

    const recipients = new Set<string>();
    const gOwner = normalizeEmail(group.ownerEmail);
    if (gOwner && gOwner !== ownerEmail) recipients.add(gOwner);
    for (const m of group.members || []) {
      const mEmail = normalizeEmail(m.email);
      if (mEmail && mEmail !== ownerEmail) recipients.add(mEmail);
    }

    if (recipients.size > 0) {
      await Notification.insertMany(
        Array.from(recipients).map((recipientEmail) => ({
          recipientEmail,
          senderEmail: ownerEmail,
          senderName: ownerName,
          type: "system",
          moduleType: resourceType,
          targetId:
            resourceType === "vocab" || resourceType === "markdown"
              ? resourceKey
              : meta.link || "/",
          targetTitle: resourceTitle,
          title: `[${group.name}] ${label} 공유`,
          message: `${ownerName}님이 [${resourceTitle}]을 그룹에 공유했습니다.`,
          actionStatus: "none",
          isRead: false,
        }))
      );
      recipients.forEach((email) => emitNotificationChange(email, "resource_shared"));
    }
  }

  return NextResponse.json({ success: true, share }, { status: 201 });
}

async function handleDelete(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const userEmail = normalizeEmail(session.user.email);
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "유효한 공유 ID가 필요합니다." }, { status: 400 });
  }

  const share = await SharedResource.findById(id);
  if (!share) {
    return NextResponse.json({ error: "공유 항목을 찾을 수 없습니다." }, { status: 404 });
  }
  if (normalizeEmail(share.ownerEmail) !== userEmail && session.user.role !== "admin") {
    return NextResponse.json({ error: "공유 해제 권한이 없습니다." }, { status: 403 });
  }

  if (share.targetType === "group" && share.targetGroupId) {
    await Group.findByIdAndUpdate(share.targetGroupId, {
      $pull: { sharedItems: { shareRefId: share._id.toString() } },
    });
  }

  await SharedResource.findByIdAndDelete(id);
  return NextResponse.json({ success: true });
}

export const GET = withAudit(handleGet, "공유 대상 목록 조회");
export const POST = withAudit(handlePost, "리소스 공유 추가");
export const DELETE = withAudit(handleDelete, "리소스 공유 해제");
