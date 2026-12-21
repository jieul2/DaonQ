"use client";

import React from "react";
import { Shuffle, Keyboard, PenTool, Download, Printer } from "lucide-react";
import type { VocabBlankMode } from "../types";

interface WorksheetToolbarProps {
  mode: VocabBlankMode;
  inputType: "keyboard" | "handwriting";
  isExporting: boolean;
  onChangeMode: (nextMode: VocabBlankMode) => void;
  onChangeInputType: (nextType: "keyboard" | "handwriting") => void;
  onReshuffle: () => void;
  onExportPng: () => void;
  onExportPdf: () => void;
}

export function WorksheetToolbar({
  mode,
  inputType,
  isExporting,
  onChangeMode,
  onChangeInputType,
  onReshuffle,
  onExportPng,
  onExportPdf,
}: WorksheetToolbarProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 bg-surface-container-lowest border border-outline-variant rounded-xl p-3">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap">
        {[
          { id: "mixed", label: "랜덤 혼합" },
          { id: "en_to_ko", label: "뜻 빈칸 (영→한)" },
          { id: "ko_to_en", label: "영어 빈칸 (한→영)" },
        ].map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onChangeMode(m.id as VocabBlankMode)}
            className={`px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap ${
              mode === m.id
                ? "bg-primary text-on-primary"
                : "bg-surface-container text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {m.label}
          </button>
        ))}

        <span className="h-4 w-px bg-outline-variant mx-1 shrink-0" />

        <button
          type="button"
          onClick={() => onChangeInputType("keyboard")}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap border ${
            inputType === "keyboard"
              ? "border-primary bg-primary/10 text-primary"
              : "border-outline-variant text-on-surface-variant"
          }`}
        >
          <Keyboard size={13} />
          <span>키보드</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeInputType("handwriting")}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap border ${
            inputType === "handwriting"
              ? "border-primary bg-primary/10 text-primary"
              : "border-outline-variant text-on-surface-variant"
          }`}
        >
          <PenTool size={13} />
          <span>손글씨(태블릿)</span>
        </button>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap">
        <button
          type="button"
          onClick={onReshuffle}
          className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface text-xs cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Shuffle size={13} />
          <span>다시 섞기</span>
        </button>
        <button
          type="button"
          onClick={onExportPng}
          disabled={isExporting}
          className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface text-xs cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Download size={13} />
          <span>PNG 저장</span>
        </button>
        <button
          type="button"
          onClick={onExportPdf}
          disabled={isExporting}
          className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface text-xs cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Printer size={13} />
          <span>PDF 인쇄</span>
        </button>
      </div>
    </div>
  );
}
