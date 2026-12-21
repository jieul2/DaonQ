import { withAudit } from "@/lib/withAudit";
import { handleGet } from "@/lib/ideas/getHandler";
import { handlePost } from "@/lib/ideas/syncHandler";
import { handlePut } from "@/lib/ideas/putHandler";
import { handlePatch } from "@/lib/ideas/patchHandler";
import { handleDelete } from "@/lib/ideas/deleteHandler";

export const GET = withAudit(handleGet, "프로젝트 로드맵 아이디어 조회");
export const POST = withAudit(handlePost, "새로운 기능 아이디어 등록");
export const PUT = withAudit(handlePut, "기능 아이디어 수정 및 커밋");
export const PATCH = withAudit(handlePatch, "백로그 카드 이메일 즉시 공유 관리");
export const DELETE = withAudit(handleDelete, "기능 아이디어 삭제");
