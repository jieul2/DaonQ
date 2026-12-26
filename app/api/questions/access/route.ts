import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, User } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import QuestionAccessGrant from "@/models/QuestionAccessGrant";
import QuestionAccessRequest from "@/models/QuestionAccessRequest";
import { withAudit } from "@/lib/withAudit";
import {
  checkIsQuestionAdmin,
  getUserQuestionGrant,
  listQuestionCatalog,
  normalizeAccessEmail,
  sanitizeAccessPairs,
} from "@/lib/questions/access";
import {
  notifyAdminsOfQuestionAccessRequest,
  notifyUserOfQuestionAccessChange,
} from "@/lib/questions/accessNotifications";

async function syncLatestRequestOnGrantChange(params: {
  userEmail: string;
  status: "modified" | "revoked";
  grantAll: boolean;
  grantedPairs: Array<{ subject: string; examType: string }>;
  adminNote: string;
  adminEmail: string;
}) {
  const latest = await QuestionAccessRequest.findOne({
    userEmail: params.userEmail,
    status: { $in: ["approved", "modified", "revoked", "pending"] },
  }).sort({ createdAt: -1 });

  if (!latest) return;

  const now = new Date();
  latest.status = params.status;
  latest.grantAll = params.status === "revoked" ? false : params.grantAll;
  latest.grantedPairs =
    params.status === "revoked" || params.grantAll ? [] : params.grantedPairs;
  latest.adminNote = params.adminNote;
  latest.reviewedBy = params.adminEmail;
  latest.reviewedAt = now;
  latest.history.push({
    status: params.status,
    grantAll: latest.grantAll,
    grantedPairs: latest.grantedPairs,
    adminNote: params.adminNote,
    updatedBy: params.adminEmail,
    updatedAt: now,
  });
  await latest.save();
}

async function handleGet(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const userEmail = normalizeAccessEmail(session.user.email);
  const isAdmin = await checkIsQuestionAdmin(userEmail, session.user.role);
  const mode = req.nextUrl.searchParams.get("mode");
  const countOnly = req.nextUrl.searchParams.get("countOnly") === "true";

  if (mode === "admin") {
    if (!isAdmin) {
      return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
    }

    if (countOnly) {
      const pendingCount = await QuestionAccessRequest.countDocuments({ status: "pending" });
      return NextResponse.json({ pendingCount });
    }

    const [requests, grants, catalog] = await Promise.all([
      QuestionAccessRequest.find({}).sort({ createdAt: -1 }).lean(),
      QuestionAccessGrant.find({
        $or: [{ grantAll: true }, { "grants.0": { $exists: true } }],
      })
        .sort({ updatedAt: -1 })
        .lean(),
      listQuestionCatalog(),
    ]);

    const pendingCount = requests.filter((r) => r.status === "pending").length;

    return NextResponse.json({
      isAdmin: true,
      pendingCount,
      requests,
      grants,
      catalog,
    });
  }

  const [grant, myRequests] = await Promise.all([
    getUserQuestionGrant(userEmail),
    QuestionAccessRequest.find({ userEmail }).sort({ createdAt: -1 }).limit(20).lean(),
  ]);

  return NextResponse.json({
    isAdmin,
    grant,
    requests: myRequests,
  });
}

async function handlePost(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const userEmail = normalizeAccessEmail(session.user.email);
  const userName = session.user.name || userEmail.split("@")[0];
  const body = await req.json().catch(() => ({}));
  const requestedMessage =
    typeof body.requestedMessage === "string" ? body.requestedMessage.trim().slice(0, 500) : "";

  const existingPending = await QuestionAccessRequest.findOne({
    userEmail,
    status: "pending",
  });

  if (existingPending) {
    existingPending.requestedMessage = requestedMessage || existingPending.requestedMessage;
    existingPending.userName = userName;
    await existingPending.save();

    await notifyAdminsOfQuestionAccessRequest({
      requesterEmail: userEmail,
      requesterName: userName,
      requestedMessage: existingPending.requestedMessage || "",
      isUpdate: true,
    });

    return NextResponse.json({
      success: true,
      updated: true,
      request: existingPending,
    });
  }

  const created = await QuestionAccessRequest.create({
    userEmail,
    userName,
    requestedMessage,
    status: "pending",
  });

  await notifyAdminsOfQuestionAccessRequest({
    requesterEmail: userEmail,
    requesterName: userName,
    requestedMessage,
    isUpdate: false,
  });

  return NextResponse.json(
    {
      success: true,
      request: created,
    },
    { status: 201 }
  );
}

async function handlePatch(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  const adminEmail = normalizeAccessEmail(session.user.email);
  const adminName = session.user.name || "관리자";
  const isAdmin = await checkIsQuestionAdmin(adminEmail, session.user.role);
  if (!isAdmin) {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  await dbConnect();
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "");
  const adminNote = typeof body.adminNote === "string" ? body.adminNote.trim().slice(0, 500) : "";

  if (action === "approve") {
    const requestId = String(body.requestId || "");
    if (!requestId) {
      return NextResponse.json({ error: "요청 ID가 필요합니다." }, { status: 400 });
    }
    const reqDoc = await QuestionAccessRequest.findById(requestId);
    if (!reqDoc) {
      return NextResponse.json({ error: "요청을 찾을 수 없습니다." }, { status: 404 });
    }

    const grantAll = Boolean(body.grantAll);
    const sanitizedPairs = sanitizeAccessPairs(body.grants);

    if (!grantAll && sanitizedPairs.length === 0) {
      return NextResponse.json(
        { error: "최소 한 개 이상의 과목·회차를 선택하거나 전체 허용을 선택해 주세요." },
        { status: 400 }
      );
    }

    const now = new Date();
    const updatedGrant = await QuestionAccessGrant.findOneAndUpdate(
      { userEmail: reqDoc.userEmail },
      {
        $set: {
          userEmail: reqDoc.userEmail,
          userName: reqDoc.userName || "",
          grantAll,
          grants: grantAll ? [] : sanitizedPairs,
          note: adminNote,
          updatedBy: adminEmail,
        },
      },
      { upsert: true, returnDocument: "after" }
    );

    reqDoc.status = "approved";
    reqDoc.grantAll = grantAll;
    reqDoc.grantedPairs = grantAll ? [] : sanitizedPairs;
    reqDoc.adminNote = adminNote;
    reqDoc.reviewedBy = adminEmail;
    reqDoc.reviewedAt = now;
    reqDoc.history.push({
      status: "approved",
      grantAll,
      grantedPairs: grantAll ? [] : sanitizedPairs,
      adminNote,
      updatedBy: adminEmail,
      updatedAt: now,
    });
    await reqDoc.save();

    await notifyUserOfQuestionAccessChange({
      userEmail: reqDoc.userEmail,
      adminEmail,
      adminName,
      status: "approved",
      grantAll,
      pairs: sanitizedPairs,
      adminNote,
    });

    return NextResponse.json({ success: true, request: reqDoc, grant: updatedGrant });
  }

  if (action === "reject") {
    const requestId = String(body.requestId || "");
    if (!requestId) {
      return NextResponse.json({ error: "요청 ID가 필요합니다." }, { status: 400 });
    }
    const reqDoc = await QuestionAccessRequest.findById(requestId);
    if (!reqDoc) {
      return NextResponse.json({ error: "요청을 찾을 수 없습니다." }, { status: 404 });
    }

    const now = new Date();
    reqDoc.status = "rejected";
    reqDoc.adminNote = adminNote;
    reqDoc.reviewedBy = adminEmail;
    reqDoc.reviewedAt = now;
    reqDoc.history.push({
      status: "rejected",
      grantAll: false,
      grantedPairs: [],
      adminNote,
      updatedBy: adminEmail,
      updatedAt: now,
    });
    await reqDoc.save();

    await notifyUserOfQuestionAccessChange({
      userEmail: reqDoc.userEmail,
      adminEmail,
      adminName,
      status: "rejected",
      adminNote,
    });

    return NextResponse.json({ success: true, request: reqDoc });
  }

  if (action === "grant") {
    const targetEmail = normalizeAccessEmail(body.userEmail);
    if (!targetEmail || !targetEmail.includes("@")) {
      return NextResponse.json({ error: "유효한 사용자 이메일이 필요합니다." }, { status: 400 });
    }

    const matchedUser = (await User.findOne({ email: targetEmail })
      .select("name")
      .lean()) as { name?: string } | null;
    const targetName =
      typeof body.userName === "string" && body.userName.trim()
        ? body.userName.trim()
        : matchedUser?.name || "";

    const grantAll = Boolean(body.grantAll);
    const sanitizedPairs = sanitizeAccessPairs(body.grants);

    if (!grantAll && sanitizedPairs.length === 0) {
      await QuestionAccessGrant.deleteOne({ userEmail: targetEmail });
      await syncLatestRequestOnGrantChange({
        userEmail: targetEmail,
        status: "revoked",
        grantAll: false,
        grantedPairs: [],
        adminNote,
        adminEmail,
      });
      await notifyUserOfQuestionAccessChange({
        userEmail: targetEmail,
        adminEmail,
        adminName,
        status: "revoked",
        adminNote,
      });
      return NextResponse.json({ success: true, grant: null, revoked: true });
    }

    const updatedGrant = await QuestionAccessGrant.findOneAndUpdate(
      { userEmail: targetEmail },
      {
        $set: {
          userEmail: targetEmail,
          userName: targetName,
          grantAll,
          grants: grantAll ? [] : sanitizedPairs,
          note: adminNote,
          updatedBy: adminEmail,
        },
      },
      { upsert: true, returnDocument: "after" }
    );

    await syncLatestRequestOnGrantChange({
      userEmail: targetEmail,
      status: "modified",
      grantAll,
      grantedPairs: sanitizedPairs,
      adminNote,
      adminEmail,
    });

    await notifyUserOfQuestionAccessChange({
      userEmail: targetEmail,
      adminEmail,
      adminName,
      status: "modified",
      grantAll,
      pairs: sanitizedPairs,
      adminNote,
    });

    return NextResponse.json({ success: true, grant: updatedGrant });
  }

  return NextResponse.json({ error: "지원하지 않는 작업입니다." }, { status: 400 });
}

async function handleDelete(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  const adminEmail = normalizeAccessEmail(session.user.email);
  const adminName = session.user.name || "관리자";
  const isAdmin = await checkIsQuestionAdmin(adminEmail, session.user.role);
  if (!isAdmin) {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  await dbConnect();
  const { searchParams } = new URL(req.url);
  const targetEmail = normalizeAccessEmail(searchParams.get("email"));
  const requestId = searchParams.get("requestId");

  if (requestId) {
    await QuestionAccessRequest.findByIdAndDelete(requestId);
    return NextResponse.json({ success: true });
  }

  if (!targetEmail) {
    return NextResponse.json({ error: "대상 이메일 또는 요청 ID가 필요합니다." }, { status: 400 });
  }

  await QuestionAccessGrant.deleteOne({ userEmail: targetEmail });
  await syncLatestRequestOnGrantChange({
    userEmail: targetEmail,
    status: "revoked",
    grantAll: false,
    grantedPairs: [],
    adminNote: "",
    adminEmail,
  });
  await notifyUserOfQuestionAccessChange({
    userEmail: targetEmail,
    adminEmail,
    adminName,
    status: "revoked",
  });

  return NextResponse.json({ success: true });
}

export const GET = handleGet;
export const POST = withAudit(handlePost, "기출문제 접근 권한 요청");
export const PATCH = withAudit(handlePatch, "기출문제 접근 권한 승인/변경");
export const DELETE = withAudit(handleDelete, "기출문제 접근 권한 해제/요청 삭제");
