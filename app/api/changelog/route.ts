import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { parseChangelogMarkdown } from "@/lib/changelog";

export async function GET() {
  try {
    const filePath = path.join(process.cwd(), "USER_CHANGELOG.md");
    const [raw, stat] = await Promise.all([
      fs.readFile(filePath, "utf8"),
      fs.stat(filePath),
    ]);
    const releases = parseChangelogMarkdown(raw);

    return NextResponse.json({
      releases,
      updatedAt: stat.mtime.toISOString(),
    });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      return NextResponse.json({
        releases: [],
        updatedAt: null,
      });
    }
    return NextResponse.json(
      { error: "업데이트 노트를 불러오지 못했습니다." },
      { status: 500 }
    );
  }
}
