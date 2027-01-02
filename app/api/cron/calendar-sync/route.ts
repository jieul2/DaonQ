import crypto from "node:crypto";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { User } from "@/lib/auth";
import { syncICloudCalendarForUser } from "@/lib/icloudCalendar";

export const runtime = "nodejs";

function verifyBearerSecret(authHeader: string | null, expectedSecret: string): boolean {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const provided = authHeader.slice(7);
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expectedSecret, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return NextResponse.json(
      { success: false, error: "CRON_SECRET is not configured" },
      { status: 500 },
    );
  }

  if (!verifyBearerSecret(req.headers.get("authorization"), cronSecret)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  await dbConnect();
  const users = await User.find({
    "icloudCalendar.connected": true,
    "icloudCalendar.autoSync": { $ne: false },
    email: { $exists: true, $ne: null },
  })
    .select("email")
    .limit(50)
    .lean();

  let processed = 0;
  let pulled = 0;
  let pushed = 0;
  let failed = 0;

  for (const user of users) {
    const email = (user as { email?: string }).email;
    if (!email) continue;
    try {
      const result = await syncICloudCalendarForUser(email, {
        pushLocalToICloud: false,
      });
      processed += 1;
      pulled += result.pulled;
      pushed += result.pushed;
    } catch (err) {
      failed += 1;
      console.warn(
        "Cron iCloud sync warning:",
        err instanceof Error ? err.message : "unknown",
      );
    }
  }

  return NextResponse.json({
    success: true,
    processed,
    pulled,
    pushed,
    failed,
  });
}
