import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Idea from "@/models/Idea";
import {
  buildBacklogWorkspaces,
  DocShape,
  mapIdeaDoc,
} from "./helpers";

// 1. 조회 (본인 소유 + 카드 이메일 직접 공유 + 협업 워크스페이스만 엄격 격리 조회)
export async function handleGet(req: Request) {
  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email;
  if (!userEmail) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  await dbConnect();

  const { searchParams } = new URL(req.url);
  const workspaceOwner = searchParams.get("workspaceOwner");
  const metaMode = searchParams.get("meta") === "true";
  const normalizedEmail = userEmail.toLowerCase();

  const { roleMap, workspaces } = await buildBacklogWorkspaces(
    userEmail,
    session.user?.name
  );

  let queryFilter: Record<string, unknown>;

  if (workspaceOwner && workspaceOwner !== userEmail) {
    if (!roleMap.has(workspaceOwner)) {
      return NextResponse.json(
        { error: "해당 백로그 워크스페이스에 접근할 권한이 없습니다." },
        { status: 403 }
      );
    }
    queryFilter = { authorEmail: workspaceOwner };
  } else if (workspaceOwner === userEmail) {
    // 내 워크스페이스 조회 시: 내가 작성한 카드 + 개별 카드에 내 이메일이 직접 공유된 카드 모두 포함
    queryFilter = {
      $or: [
        { authorEmail: userEmail },
        { sharedWithEmails: { $in: [userEmail, normalizedEmail] } },
      ],
    };
  } else {
    const allowedOwners = Array.from(roleMap.keys());
    queryFilter = {
      $or: [
        { authorEmail: { $in: allowedOwners } },
        { sharedWithEmails: { $in: [userEmail, normalizedEmail] } },
      ],
    };
  }

  const ideas = await Idea.find(queryFilter).sort({ createdAt: -1 }).lean();
  const mapped = ideas.map((doc: DocShape) =>
    mapIdeaDoc(doc, userEmail, roleMap)
  );

  if (metaMode) {
    const activeOwner = workspaceOwner || userEmail;
    return NextResponse.json(
      {
        items: mapped,
        workspaces,
        activeWorkspaceOwner: activeOwner,
        myRole: roleMap.get(activeOwner) || "owner",
      },
      { status: 200 }
    );
  }

  return NextResponse.json(mapped, { status: 200 });
}
