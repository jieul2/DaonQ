import { handleGetInvites } from "@/lib/collaboration/invites/getHandler";
import { handlePostInvite } from "@/lib/collaboration/invites/postHandler";
import { handlePatchInvite } from "@/lib/collaboration/invites/patchHandler";

export async function GET(req: Request) {
  return handleGetInvites(req);
}

export async function POST(req: Request) {
  return handlePostInvite(req);
}

export async function PATCH(req: Request) {
  return handlePatchInvite(req);
}
