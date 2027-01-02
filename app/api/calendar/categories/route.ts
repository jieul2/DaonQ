import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, User } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import { DEFAULT_CATEGORIES } from "@/components/calendar/calendarTypes";
import { isAllowedICloudUrl } from "@/lib/icloudCalendar/caldav";

interface StoredCategory {
  id: string;
  label: string;
  color: string;
  enabled?: boolean;
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function fallbackCategories() {
  return DEFAULT_CATEGORIES.map((c) => ({
    id: c.id,
    label: c.label,
    color: c.color,
    enabled: true,
  }));
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증되지 않은 사용자입니다." }, { status: 401 });
  }

  await dbConnect();
  const userDoc = await User.findOne({ email: session.user.email }).select("calendarPreferences");
  const prefs = userDoc?.calendarPreferences;
  const savedCats: StoredCategory[] = Array.isArray(prefs?.defaultCategories)
    ? prefs.defaultCategories
    : [];

  return NextResponse.json({
    showDefaultCategories: prefs?.showDefaultCategories !== false,
    syncBuiltinCategoriesToICloud: prefs?.syncBuiltinCategoriesToICloud === true,
    prefixBuiltinCategoryTag: prefs?.prefixBuiltinCategoryTag !== false,
    builtinICloudCalendarUrl: prefs?.builtinICloudCalendarUrl || "",
    builtinICloudCalendarName: prefs?.builtinICloudCalendarName || "",
    defaultCategories:
      savedCats.length > 0
        ? savedCats.map((c) => ({
            id: c.id,
            label: c.label,
            color: c.color,
            enabled: c.enabled !== false,
          }))
        : fallbackCategories(),
  });
}

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증되지 않은 사용자입니다." }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    showDefaultCategories?: boolean;
    syncBuiltinCategoriesToICloud?: boolean;
    prefixBuiltinCategoryTag?: boolean;
    builtinICloudCalendarUrl?: string;
    builtinICloudCalendarName?: string;
    defaultCategories?: StoredCategory[];
  };

  const showDefaultCategories =
    typeof body.showDefaultCategories === "boolean" ? body.showDefaultCategories : true;
  const syncBuiltinCategoriesToICloud =
    typeof body.syncBuiltinCategoriesToICloud === "boolean"
      ? body.syncBuiltinCategoriesToICloud
      : false;
  const prefixBuiltinCategoryTag =
    typeof body.prefixBuiltinCategoryTag === "boolean"
      ? body.prefixBuiltinCategoryTag
      : true;
  const builtinICloudCalendarUrl = String(body.builtinICloudCalendarUrl || "").trim();
  const builtinICloudCalendarName = String(body.builtinICloudCalendarName || "").trim().slice(0, 60);

  let sanitized: Array<{ id: string; label: string; color: string; enabled: boolean }> = [];
  if (Array.isArray(body.defaultCategories)) {
    const seen = new Set<string>();
    sanitized = body.defaultCategories
      .slice(0, 20)
      .map((item) => {
        const id = String(item?.id || "").trim().slice(0, 40);
        const label = String(item?.label || "").trim().slice(0, 20);
        const colorRaw = String(item?.color || "").trim();
        const color = HEX_COLOR_RE.test(colorRaw) ? colorRaw.toLowerCase() : "#d97706";
        return {
          id,
          label,
          color,
          enabled: item?.enabled !== false,
        };
      })
      .filter((item) => {
        if (!item.id || !item.label || item.id.startsWith("icloud:") || seen.has(item.id)) {
          return false;
        }
        seen.add(item.id);
        return true;
      });
  }

  const nextCats = sanitized.length > 0 ? sanitized : fallbackCategories();

  await dbConnect();
  if (builtinICloudCalendarUrl) {
    if (!isAllowedICloudUrl(builtinICloudCalendarUrl)) {
      return NextResponse.json(
        { error: "유효한 iCloud 캘린더 URL이 아닙니다." },
        { status: 400 },
      );
    }
    const existingUser = await User.findOne({ email: session.user.email }).select(
      "icloudCalendar.selectedCalendars",
    );
    const selectedUrls = new Set<string>(
      Array.isArray(existingUser?.icloudCalendar?.selectedCalendars)
        ? existingUser.icloudCalendar.selectedCalendars
            .map((c: { url?: string }) => c?.url)
            .filter((u: unknown): u is string => typeof u === "string" && u.length > 0)
        : [],
    );
    if (selectedUrls.size > 0 && !selectedUrls.has(builtinICloudCalendarUrl)) {
      return NextResponse.json(
        { error: "선택된 iCloud 캘린더 목록에 없는 URL입니다." },
        { status: 400 },
      );
    }
  }

  await User.updateOne(
    { email: session.user.email },
    {
      $set: {
        "calendarPreferences.showDefaultCategories": showDefaultCategories,
        "calendarPreferences.syncBuiltinCategoriesToICloud": syncBuiltinCategoriesToICloud,
        "calendarPreferences.prefixBuiltinCategoryTag": prefixBuiltinCategoryTag,
        "calendarPreferences.builtinICloudCalendarUrl": builtinICloudCalendarUrl,
        "calendarPreferences.builtinICloudCalendarName": builtinICloudCalendarName,
        "calendarPreferences.defaultCategories": nextCats,
      },
    },
  );

  return NextResponse.json({
    success: true,
    showDefaultCategories,
    syncBuiltinCategoriesToICloud,
    prefixBuiltinCategoryTag,
    builtinICloudCalendarUrl,
    builtinICloudCalendarName,
    defaultCategories: nextCats,
  });
}
