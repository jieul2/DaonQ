import { User } from "@/lib/auth";
import Notification from "@/models/Notification";
import { emitNotificationChange } from "@/lib/notificationEmitter";
import type { IQuestionAccessPair } from "@/models/QuestionAccessGrant";

export function formatGrantSummary(grantAll: boolean, pairs: IQuestionAccessPair[]): string {
  if (grantAll) return "전체 과목·회차";
  if (pairs.length === 0) return "권한 없음";
  const head = pairs
    .slice(0, 3)
    .map((p) => `${p.subject} · ${p.examType}`)
    .join(", ");
  return pairs.length > 3 ? `${head} 외 ${pairs.length - 3}개` : head;
}

export async function notifyAdminsOfQuestionAccessRequest(params: {
  requesterEmail: string;
  requesterName: string;
  requestedMessage: string;
  isUpdate?: boolean;
}) {
  const admins = (await User.find({ role: "admin" })
    .select("email")
    .lean()) as Array<{ email?: string }>;

  const adminEmails = Array.from(
    new Set(
      admins
        .map((a) => (a.email || "").trim().toLowerCase())
        .filter(Boolean)
    )
  );
  if (adminEmails.length === 0) return;

  const title = params.isUpdate
    ? "기출문제 접근 요청 내용 변경"
    : "새 기출문제 접근 권한 요청";
  const bodySnippet = params.requestedMessage
    ? `: ${params.requestedMessage.slice(0, 120)}`
    : "";
  const message = `${params.requesterName} (${params.requesterEmail})님이 기출문제 접근 권한을 ${
    params.isUpdate ? "다시 요청했습니다" : "요청했습니다"
  }${bodySnippet}`;

  await Notification.insertMany(
    adminEmails.map((recipientEmail) => ({
      recipientEmail,
      senderEmail: params.requesterEmail,
      senderName: params.requesterName,
      type: "system",
      moduleType: "questions",
      targetId: "admin-access",
      targetTitle: "기출문제 접근 권한 관리",
      title,
      message,
      actionStatus: "none",
      isRead: false,
    }))
  );

  adminEmails.forEach((email) => {
    emitNotificationChange(email, "question_access_updated");
  });
}

export async function notifyUserOfQuestionAccessChange(params: {
  userEmail: string;
  adminEmail: string;
  adminName: string;
  status: "approved" | "modified" | "rejected" | "revoked";
  grantAll?: boolean;
  pairs?: IQuestionAccessPair[];
  adminNote?: string;
}) {
  const summary = formatGrantSummary(Boolean(params.grantAll), params.pairs || []);
  const titleMap = {
    approved: "기출문제 접근 권한이 승인되었습니다",
    modified: "기출문제 접근 권한이 변경되었습니다",
    rejected: "기출문제 접근 요청이 거부되었습니다",
    revoked: "기출문제 접근 권한이 해제되었습니다",
  };

  let message = "";
  if (params.status === "approved") {
    message = `허용 항목: ${summary}`;
  } else if (params.status === "modified") {
    message = `변경된 허용 항목: ${summary}`;
  } else if (params.status === "revoked") {
    message = "관리자가 기출문제 접근 권한을 해제했습니다.";
  } else {
    message = "관리자가 요청을 거부했습니다.";
  }
  if (params.adminNote) {
    message += ` (메모: ${params.adminNote})`;
  }

  await Notification.create({
    recipientEmail: params.userEmail.trim().toLowerCase(),
    senderEmail: params.adminEmail,
    senderName: params.adminName,
    type: "system",
    moduleType: "questions",
    targetId: "user-access",
    targetTitle: "기출문제 학습",
    title: titleMap[params.status],
    message,
    actionStatus: "none",
    isRead: false,
  });

  emitNotificationChange(params.userEmail, "question_access_updated");
}
