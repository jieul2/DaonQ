"use client";

import React from "react";
import { Copy, Download, Lightbulb, Printer, Shuffle } from "lucide-react";
import { toast } from "@/lib/toast";
import {
  ContextMenu,
  type ContextMenuHeader,
  type ContextMenuSection,
} from "@/components/common/ContextMenu";
import type { ContextMenuPoint } from "@/lib/hooks/useContextMenu";
import type { VocabWorksheetItem } from "../types";

interface WorksheetRowMenuProps {
  menuState: ContextMenuPoint<VocabWorksheetItem> | null;
  onClose: () => void;
  onReshuffle: () => void;
  onExportPng: () => void;
  onExportPdf: () => void;
}

export function WorksheetRowMenu({
  menuState,
  onClose,
  onReshuffle,
  onExportPng,
  onExportPdf,
}: WorksheetRowMenuProps) {
  const row = menuState?.data;

  const header: ContextMenuHeader | undefined = row
    ? {
        title: `${row.index}번 문항`,
        badge: row.promptSide === "term" ? "EN → KR" : "KR → EN",
        subtitle: row.promptSide === "term" ? row.term : row.meaning,
      }
    : undefined;

  const sections: ContextMenuSection[] = row
    ? [
        {
          id: "worksheet-row-actions",
          items: [
            {
              id: "peek-answer",
              label: "정답 힌트 보기",
              icon: <Lightbulb size={14} className="text-amber-500" />,
              onClick: () => {
                toast.info(`${row.index}번 정답: ${row.promptSide === "term" ? row.meaning : row.term}`);
              },
            },
            {
              id: "copy-prompt",
              label: "문제 텍스트 복사",
              icon: <Copy size={14} />,
              onClick: async () => {
                try {
                  await navigator.clipboard.writeText(
                    row.promptSide === "term" ? row.term : row.meaning
                  );
                  toast.success("문제 텍스트를 복사했습니다.");
                } catch {
                  toast.error("복사에 실패했습니다.");
                }
              },
            },
            {
              id: "reshuffle-sheet",
              label: "문항 다시 섞기",
              icon: <Shuffle size={14} className="text-primary" />,
              onClick: onReshuffle,
            },
            {
              id: "export-png-sheet",
              label: "PNG 시험지 저장",
              icon: <Download size={14} />,
              onClick: onExportPng,
            },
            {
              id: "export-pdf-sheet",
              label: "PDF 인쇄하기",
              icon: <Printer size={14} />,
              onClick: onExportPdf,
            },
          ],
        },
      ]
    : [];

  return (
    <ContextMenu
      isOpen={Boolean(menuState)}
      x={menuState?.x ?? 0}
      y={menuState?.y ?? 0}
      onClose={onClose}
      header={header}
      sections={sections}
    />
  );
}
