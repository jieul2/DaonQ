import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import ProjectRoadmap from "@/models/ProjectRoadmap";
import Idea from "@/models/Idea";
import { withAudit } from "@/lib/withAudit";
import { getCollabAccess, getUserCollabGroups } from "@/lib/collaborationServer";

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDefaultPeriod(): { startDate: string; endDate: string } {
  const start = new Date();
  const end = new Date(start);
  end.setDate(end.getDate() + 27);
  return {
    startDate: formatLocalDate(start),
    endDate: formatLocalDate(end),
  };
}

// 1. 로드맵 조회 (단건 또는 본인+협업 수락된 공유 로드맵 목록)
async function handleGet(req: Request) {
  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email;
  if (!userEmail) {
    return NextResponse.json(
      { success: false, error: "인증되지 않은 사용자입니다." },
      { status: 401 }
    );
  }

  await dbConnect();
  const url = new URL(req.url);
  const projectId = url.searchParams.get("projectId")?.trim() || "";
  const listMode = url.searchParams.get("list") === "true";

  const groups = await getUserCollabGroups("roadmap", userEmail);
  const groupByProjectId = new Map(groups.map((g) => [g.targetId, g]));
  const sharedProjectIds = groups
    .filter((g) => g.ownerEmail !== userEmail)
    .map((g) => g.targetId);

  const defaults = getDefaultPeriod();

  if (listMode) {
    const [roadmaps, sharedIdeas] = await Promise.all([
      ProjectRoadmap.find({
        $or: [
          { authorEmail: userEmail },
          { "members.email": userEmail },
          ...(sharedProjectIds.length > 0
            ? [{ projectId: { $in: sharedProjectIds } }]
            : []),
        ],
      })
        .sort({ updatedAt: -1 })
        .lean(),
      sharedProjectIds.length > 0
        ? Idea.find({ id: { $in: sharedProjectIds } }).lean()
        : Promise.resolve([]),
    ]);

    const resultMap = new Map<string, Record<string, unknown>>();

    for (const r of roadmaps) {
      const pid = String(r.projectId || r._id);
      const isOwner = r.authorEmail === userEmail;
      const group = groupByProjectId.get(pid);
      const groupMember = group?.members?.find((m) => m.email === userEmail);
      const legacyMember = r.members?.find((m) => m.email === userEmail);
      const collabRole = isOwner
        ? "owner"
        : groupMember?.role || legacyMember?.role || "viewer";

      resultMap.set(pid, {
        ...r,
        projectId: pid,
        itemCount: Array.isArray(r.items) ? r.items.length : 0,
        isOwner,
        isShared: !isOwner || (group?.members?.length || r.members?.length || 0) > 0,
        collabRole,
        ownerName: group?.ownerName || r.authorEmail.split("@")[0],
        memberCount: (group?.members?.length || r.members?.length || 0) + 1,
      });
    }

    // 협업 수락됐으나 아직 ProjectRoadmap 문서가 생성되기 전인 공유 프로젝트 포함
    for (const group of groups) {
      if (group.ownerEmail !== userEmail && !resultMap.has(group.targetId)) {
        const linkedIdea = sharedIdeas.find((i) => i.id === group.targetId);
        const member = group.members?.find((m) => m.email === userEmail);
        resultMap.set(group.targetId, {
          projectId: group.targetId,
          authorEmail: group.ownerEmail,
          name: linkedIdea?.title || group.targetTitle,
          description: linkedIdea?.description || "",
          startDate: linkedIdea?.startDate || defaults.startDate,
          endDate: linkedIdea?.endDate || defaults.endDate,
          createdAt: group.createdAt,
          itemCount: 0,
          isOwner: false,
          isShared: true,
          collabRole: member?.role || "viewer",
          ownerName: group.ownerName,
          memberCount: (group?.members?.length || 0) + 1,
          items: [],
        });
      }
    }

    return NextResponse.json(Array.from(resultMap.values()), { status: 200 });
  }

  if (projectId) {
    const isSharedAccess = sharedProjectIds.includes(projectId);
    const roadmap = await ProjectRoadmap.findOne({
      projectId,
      $or: [
        { authorEmail: userEmail },
        { "members.email": userEmail },
        ...(isSharedAccess ? [{ projectId }] : []),
      ],
    }).lean();

    if (!roadmap) {
      return NextResponse.json(null, { status: 200 });
    }

    const isOwner = roadmap.authorEmail === userEmail;
    const group = groupByProjectId.get(projectId);
    const groupMember = group?.members?.find((m) => m.email === userEmail);
    const legacyMember = roadmap.members?.find((m) => m.email === userEmail);
    const collabRole = isOwner
      ? "owner"
      : groupMember?.role || legacyMember?.role || "viewer";

    return NextResponse.json(
      {
        ...roadmap,
        isOwner,
        isShared: !isOwner || (group?.members?.length || roadmap.members?.length || 0) > 0,
        collabRole,
        ownerName: group?.ownerName || roadmap.authorEmail.split("@")[0],
      },
      { status: 200 }
    );
  }

  return NextResponse.json(null, { status: 200 });
}

// 2. 로드맵 생성/동기화 (소유자 및 editor 권한 협업자 허용)
async function handlePost(req: Request) {
  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email;
  if (!userEmail) {
    return NextResponse.json(
      { success: false, error: "인증되지 않은 사용자입니다." },
      { status: 401 }
    );
  }

  await dbConnect();
  const body = await req.json();
  const projectId = String(body.projectId || body.id || "").trim();
  if (!projectId) {
    return NextResponse.json(
      { success: false, error: "projectId가 필요합니다." },
      { status: 400 }
    );
  }

  const defaults = getDefaultPeriod();
  const existing = await ProjectRoadmap.findOne({ projectId }).lean();
  const access = await getCollabAccess(
    "roadmap",
    projectId,
    userEmail,
    existing?.authorEmail
  );

  if (existing) {
    const legacyMember = existing.members?.find((m) => m.email === userEmail);
    const canEdit =
      access.canEdit ||
      existing.authorEmail === userEmail ||
      legacyMember?.role === "editor" ||
      legacyMember?.role === "admin";

    if (!canEdit) {
      return NextResponse.json(
        { success: false, error: "로드맵 편집 권한이 없습니다." },
        { status: 403 }
      );
    }

    const updated = await ProjectRoadmap.findOneAndUpdate(
      { _id: existing._id },
      {
        $set: {
          name: body.name || existing.name || "프로젝트 로드맵",
          description:
            body.description !== undefined
              ? body.description
              : existing.description || "",
          startDate: body.startDate || existing.startDate || defaults.startDate,
          endDate: body.endDate || existing.endDate || defaults.endDate,
          isPublic:
            body.isPublic !== undefined ? body.isPublic : existing.isPublic,
          items: Array.isArray(body.items) ? body.items : [],
        },
      },
      { returnDocument: "after" }
    );

    return NextResponse.json({ success: true, data: updated }, { status: 200 });
  }

  const targetOwnerEmail =
    access.group?.ownerEmail && access.canEdit
      ? access.group.ownerEmail
      : userEmail;

  const roadmapData = {
    authorEmail: targetOwnerEmail,
    projectId,
    name: body.name || "프로젝트 로드맵",
    description: body.description || "",
    startDate: body.startDate || defaults.startDate,
    endDate: body.endDate || defaults.endDate,
    isPublic: body.isPublic !== undefined ? body.isPublic : false,
    members:
      access.group?.members?.map((m) => ({
        email: m.email,
        name: m.name,
        role: m.role,
      })) ||
      body.members ||
      [],
    items: Array.isArray(body.items) ? body.items : [],
  };

  const created = await ProjectRoadmap.findOneAndUpdate(
    { authorEmail: targetOwnerEmail, projectId },
    roadmapData,
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );

  return NextResponse.json({ success: true, data: created }, { status: 200 });
}

export const GET = withAudit(handleGet, "로드맵 데이터 조회");
export const POST = withAudit(handlePost, "로드맵 데이터 동기화 및 저장");
