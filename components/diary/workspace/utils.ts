import { CLOUD_NAME, DEFAULT_NOTE_FOLDERS, UPLOAD_PRESET } from "./constants";
import type { DiaryItemType, DiaryType, NoteItem } from "./types";

export function formatSavedTime(date: Date = new Date()): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function isTodayDiary(createdAt: string): boolean {
  const d = new Date(createdAt);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function normalizeDiaryItems(diary: DiaryType): DiaryItemType[] {
  if (diary.items && diary.items.length > 0) {
    return diary.items;
  }
  return [
    {
      title: diary.title || "오늘의 일기",
      content: diary.content || "",
      images: [],
    },
  ];
}

export async function extractResponseError(res: Response): Promise<string | null> {
  try {
    const json = await res.json();
    return json.error || json.message || null;
  } catch {
    return null;
  }
}

export function buildNotePayloadFromDiary(diary: DiaryType) {
  const items = normalizeDiaryItems(diary);
  const primaryItem = items[0];
  const dateFormatted = new Date(diary.createdAt).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const noteTitle = primaryItem.title
    ? `[일기 요약] ${primaryItem.title}`
    : `${dateFormatted} 오늘의 일기`;

  let combinedContent = "";
  if (diary.items && diary.items.length > 0) {
    combinedContent = diary.items
      .map((it) => {
        let itemText = `### ${it.title}\n\n${it.content}`;
        if (it.images && it.images.length > 0) {
          itemText +=
            `\n\n> 첨부 사진 ${it.images.length}장 포함\n` +
            it.images.map((url) => `![](${url})`).join("\n");
        }
        return itemText;
      })
      .join("\n\n---\n\n");
  } else {
    combinedContent = diary.content || "";
  }

  const fullContent = `> 원본 일기 작성일: ${dateFormatted} (${diary.weather || "맑음"})\n\n${combinedContent}`;

  return {
    title: noteTitle,
    content: fullContent,
    folder: "오늘의 일기",
    tags: ["일기", "일상기록"],
    sourceDiaryId: diary._id,
  };
}

export interface CloudinaryUploadResult {
  urls: string[];
  missingConfig: boolean;
}

export async function uploadImagesToCloudinary(files: FileList): Promise<CloudinaryUploadResult> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    return { urls: [], missingConfig: true };
  }

  const urls: string[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", UPLOAD_PRESET);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
      method: "POST",
      body: formData,
    });

    if (response.ok) {
      const data = await response.json();
      if (data.secure_url) {
        urls.push(data.secure_url);
      }
    } else {
      console.error("Cloudinary upload failed for file:", file.name);
    }
  }

  return { urls, missingConfig: false };
}

export function computeDynamicFolders(notes: NoteItem[]): string[] {
  const defaults = Array.from(DEFAULT_NOTE_FOLDERS);
  const custom = new Set<string>();
  notes.forEach((n) => {
    if (n.folder && !defaults.includes(n.folder as (typeof DEFAULT_NOTE_FOLDERS)[number])) {
      custom.add(n.folder);
    }
  });
  return [...defaults, ...Array.from(custom)];
}

export function filterDiariesByQuery(diaries: DiaryType[], query: string): DiaryType[] {
  const q = query.toLowerCase();
  if (!q) return diaries;
  return diaries.filter((d) => {
    const matchWeather = (d.weather || "").toLowerCase().includes(q);
    const matchItems = d.items?.some(
      (it) => it.title.toLowerCase().includes(q) || it.content.toLowerCase().includes(q)
    );
    const matchLegacy =
      (d.title || "").toLowerCase().includes(q) || (d.content || "").toLowerCase().includes(q);
    return matchWeather || matchItems || matchLegacy;
  });
}

export function filterNotesByQuery(
  notes: NoteItem[],
  selectedFolder: string,
  searchQuery: string
): NoteItem[] {
  let list = notes;
  if (selectedFolder !== "전체") {
    list = list.filter((n) => n.folder === selectedFolder);
  }
  const q = searchQuery.toLowerCase().trim();
  if (q) {
    list = list.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags?.some((t) => t.toLowerCase().includes(q))
    );
  }
  return list;
}
