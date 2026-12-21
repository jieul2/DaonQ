import React from "react";
import { BookCopy, BookOpen, Edit3, Maximize2, Plus, Trash2 } from "lucide-react";
import type { ContextMenuHeader, ContextMenuSection } from "@/components/common/ContextMenu";
import type { DiaryContextMenuTarget, DiaryType, NoteItem } from "./types";
import { isTodayDiary } from "./utils";

interface BuildContextMenuParams {
  target: DiaryContextMenuTarget | null;
  onToggleExpand: (id: string) => void;
  onExportDiaryToNote: (diary: DiaryType) => void;
  onEditDiary: (diary: DiaryType) => void;
  onSelectNote: (note: NoteItem) => void;
  onEditNote: (note: NoteItem) => void;
  onCreateNote: () => void;
  onDeleteNote: (noteId: string) => void;
}

export function buildDiaryContextMenuView({
  target,
  onToggleExpand,
  onExportDiaryToNote,
  onEditDiary,
  onSelectNote,
  onEditNote,
  onCreateNote,
  onDeleteNote,
}: BuildContextMenuParams): {
  header?: ContextMenuHeader;
  sections: ContextMenuSection[];
} {
  if (!target) return { sections: [] };

  if (target.kind === "diary") {
    const d = target.diary;
    const isToday = isTodayDiary(d.createdAt);
    const primaryItem =
      d.items && d.items.length > 0 ? d.items[0] : { title: d.title || "오늘의 일기" };
    const dateStr = new Date(d.createdAt).toLocaleDateString("ko-KR");
    return {
      header: {
        title: primaryItem.title || "오늘의 일기",
        subtitle: dateStr,
        badge: isToday ? "오늘" : "보관됨",
      },
      sections: [
        {
          id: "diary-actions",
          items: [
            {
              id: "toggle-diary-expand",
              label: target.expanded ? "일기 카드 접기" : "일기 상세 펼치기",
              icon: <Maximize2 size={14} className="text-primary" />,
              variant: "primary",
              onClick: () => onToggleExpand(d._id),
            },
            {
              id: "export-diary-note",
              label: "지식노트로 복사/내보내기",
              icon: <BookCopy size={14} className="text-primary" />,
              onClick: () => onExportDiaryToNote(d),
            },
            ...(isToday
              ? [
                  {
                    id: "edit-today-diary",
                    label: "오늘 일기 수정",
                    icon: <Edit3 size={14} />,
                    onClick: () => onEditDiary(d),
                  },
                ]
              : []),
          ],
        },
      ],
    };
  }

  const n = target.note;
  return {
    header: {
      title: n.title,
      subtitle: `폴더: ${n.folder}`,
      badge: n.sourceDiaryId ? "일기연동" : "지식노트",
    },
    sections: [
      {
        id: "note-actions",
        items: [
          {
            id: "open-note",
            label: "노트 본문 보기",
            icon: <BookOpen size={14} className="text-primary" />,
            variant: "primary",
            onClick: () => onSelectNote(n),
          },
          {
            id: "edit-note",
            label: "노트 수정",
            icon: <Edit3 size={14} />,
            onClick: () => onEditNote(n),
          },
          {
            id: "create-new-note",
            label: "새 지식노트 추가",
            icon: <Plus size={14} />,
            onClick: () => onCreateNote(),
          },
          {
            id: "delete-note",
            label: "노트 삭제",
            icon: <Trash2 size={14} />,
            variant: "danger",
            onClick: () => onDeleteNote(n._id),
          },
        ],
      },
    ],
  };
}
