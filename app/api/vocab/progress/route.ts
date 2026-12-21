import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import VocabProgress, { type IVocabProgressEntry } from "@/models/VocabProgress";
import { withAudit } from "@/lib/withAudit";

function itemsToMap(items: IVocabProgressEntry[]) {
  const map: Record<string, { mastered: boolean; recentResults: boolean[] }> = {};
  for (const it of items || []) {
    if (!it.entryKey) continue;
    map[it.entryKey] = {
      mastered: Boolean(it.mastered),
      recentResults: Array.isArray(it.recentResults) ? it.recentResults.slice(-5) : [],
    };
  }
  return map;
}

// 1. 특정 단어장의 내 암기/최근 5회 정오답 기록 조회
async function handleGet(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const setId = searchParams.get("setId");
  if (!setId) {
    return NextResponse.json({ success: false, error: "setId가 필요합니다." }, { status: 400 });
  }

  await dbConnect();
  const doc = await VocabProgress.findOne({
    userEmail: session.user.email,
    setId,
  }).lean();

  return NextResponse.json({
    success: true,
    progress: doc ? itemsToMap(doc.items as IVocabProgressEntry[]) : {},
  });
}

// 2. 암기완료 토글 또는 시험 정오답 결과 반영 (최근 5회 롤링 유지)
async function handlePatch(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  const body = (await req.json()) as {
    setId?: string;
    updates?: Array<{
      entryKey: string;
      mastered?: boolean;
      result?: boolean;
    }>;
  };

  if (!body.setId || !Array.isArray(body.updates) || body.updates.length === 0) {
    return NextResponse.json({ success: false, error: "유효한 요청이 필요합니다." }, { status: 400 });
  }

  await dbConnect();
  let doc = await VocabProgress.findOne({
    userEmail: session.user.email,
    setId: body.setId,
  });

  if (!doc) {
    doc = await VocabProgress.create({
      userEmail: session.user.email,
      setId: body.setId,
      items: [],
    });
  }

  const items: IVocabProgressEntry[] = Array.isArray(doc.items) ? [...doc.items] : [];
  const indexMap = new Map<string, number>();
  items.forEach((it, idx) => indexMap.set(it.entryKey, idx));

  const now = new Date();
  for (const upd of body.updates) {
    const key = typeof upd.entryKey === "string" ? upd.entryKey.trim() : "";
    if (!key) continue;

    const existingIdx = indexMap.get(key);
    const current: IVocabProgressEntry =
      existingIdx !== undefined
        ? {
            entryKey: key,
            mastered: Boolean(items[existingIdx].mastered),
            recentResults: Array.isArray(items[existingIdx].recentResults)
              ? [...items[existingIdx].recentResults]
              : [],
            updatedAt: now,
          }
        : {
            entryKey: key,
            mastered: false,
            recentResults: [],
            updatedAt: now,
          };

    if (typeof upd.mastered === "boolean") {
      current.mastered = upd.mastered;
    }
    if (typeof upd.result === "boolean") {
      current.recentResults = [...current.recentResults, upd.result].slice(-5);
    }

    if (existingIdx !== undefined) {
      items[existingIdx] = current;
    } else {
      indexMap.set(key, items.length);
      items.push(current);
    }
  }

  doc.items = items;
  doc.markModified("items");
  await doc.save();

  return NextResponse.json({
    success: true,
    progress: itemsToMap(items),
  });
}

export const GET = withAudit(handleGet, "영단어 암기 기록 조회");
export const PATCH = withAudit(handlePatch, "영단어 암기 기록 업데이트");
