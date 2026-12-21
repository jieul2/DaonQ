import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, User } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import { withAudit } from "@/lib/withAudit";
import {
  VocabOcrConfigError,
  runVocabCellsOcr,
  runVocabSheetOcr,
  type OcrCellInput,
} from "@/lib/vocab/ocrEngine";

async function checkIsAdmin(email: string, role?: string | null): Promise<boolean> {
  if (role === "admin") return true;
  await dbConnect();
  const dbUser = (await User.findOne({ email }).select("role").lean()) as { role?: string } | null;
  return dbUser?.role === "admin";
}

// 직접 AI OCR 실행은 관리자(ADMIN) 전용입니다.
// 일반 사용자는 /api/vocab/ocr-requests를 통해 승인 요청을 제출해야 합니다.
async function handlePost(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  const isAdmin = await checkIsAdmin(session.user.email, session.user.role);
  if (!isAdmin) {
    return NextResponse.json(
      {
        success: false,
        code: "ADMIN_APPROVAL_REQUIRED",
        error:
          "AI 손글씨 채점은 관리자 승인이 필요합니다. 'AI 채점 요청' 버튼으로 요청해 주세요.",
      },
      { status: 403 }
    );
  }

  const body = (await req.json()) as {
    mode: "cells" | "sheet";
    items?: OcrCellInput[];
    fileDataUrl?: string;
    mimeType?: string;
    expectedCount?: number;
  };

  try {
    if (body.mode === "cells") {
      const cells = Array.isArray(body.items) ? body.items : [];
      if (cells.length === 0) {
        return NextResponse.json(
          { success: false, error: "판독할 손글씨 이미지가 없습니다." },
          { status: 400 }
        );
      }
      const result = await runVocabCellsOcr(cells);
      return NextResponse.json({ success: true, ...result });
    }

    if (body.mode === "sheet") {
      if (!body.fileDataUrl) {
        return NextResponse.json(
          { success: false, error: "업로드된 파일 데이터가 없습니다." },
          { status: 400 }
        );
      }
      const result = await runVocabSheetOcr({
        fileDataUrl: body.fileDataUrl,
        mimeType: body.mimeType,
        expectedCount: body.expectedCount,
      });
      return NextResponse.json({ success: true, ...result });
    }

    return NextResponse.json({ success: false, error: "지원하지 않는 OCR 모드입니다." }, { status: 400 });
  } catch (err) {
    if (err instanceof VocabOcrConfigError) {
      return NextResponse.json(
        { success: false, code: err.code, error: err.message },
        { status: err.code === "AI_NOT_CONFIGURED" ? 503 : 400 }
      );
    }
    console.error("POST /api/vocab/ocr error:", err);
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "손글씨 판독 중 오류가 발생했습니다.",
      },
      { status: 500 }
    );
  }
}

export const POST = withAudit(handlePost, "영단어 손글씨 AI OCR 실행(관리자)");
