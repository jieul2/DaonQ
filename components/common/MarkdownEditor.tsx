"use client";

import React, { useRef, useState } from "react";
import {
  Bold,
  Italic,
  Strikethrough,
  Heading2,
  Code,
  FileCode2,
  List,
  ListChecks,
  Quote,
  Link as LinkIcon,
  Table as TableIcon,
  Columns2,
  Pencil,
  Eye,
} from "lucide-react";
import { MarkdownRenderer } from "./MarkdownRenderer";

export type MarkdownEditorViewMode = "split" | "edit" | "preview";

export interface MarkdownEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  rows?: number;
  required?: boolean;
  id?: string;
  name?: string;
  defaultViewMode?: MarkdownEditorViewMode;
  className?: string;
  minHeightClass?: string;
}

const CODE_LANGUAGES = [
  { label: "Java", value: "java" },
  { label: "Python", value: "python" },
  { label: "JavaScript", value: "javascript" },
  { label: "TypeScript", value: "typescript" },
  { label: "SQL", value: "sql" },
  { label: "C", value: "c" },
  { label: "CSS", value: "css" },
  { label: "HTML", value: "html" },
];

export function MarkdownEditor({
  value,
  onChange,
  placeholder = "마크다운으로 작성하세요",
  rows = 12,
  required = false,
  id,
  name,
  defaultViewMode = "split",
  className = "",
  minHeightClass = "min-h-[280px]",
}: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [viewMode, setViewMode] = useState<MarkdownEditorViewMode>(defaultViewMode);
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [selectedLang, setSelectedLang] = useState("java");

  const insertSyntax = (
    prefix: string,
    suffix = "",
    fallbackText = "",
    blockPrefix = false
  ) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(
        `${value}${blockPrefix && value && !value.endsWith("\n") ? "\n" : ""}${prefix}${fallbackText}${suffix}`
      );
      return;
    }

    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const target = selected || fallbackText;
    const needsLeadingNewline = blockPrefix && start > 0 && value[start - 1] !== "\n";
    const leading = needsLeadingNewline ? "\n" : "";

    const inserted = `${leading}${prefix}${target}${suffix}`;
    const nextValue = value.slice(0, start) + inserted + value.slice(end);
    onChange(nextValue);

    const selectionStart = start + leading.length + prefix.length;
    const selectionEnd = selectionStart + target.length;
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(selectionStart, selectionEnd);
    });
  };

  const insertCodeBlock = (lang: string) => {
    insertSyntax(`\`\`\`${lang}\n`, "\n```", "// 코드", true);
  };

  const insertAlignedTable = () => {
    const template =
      "| 항목 | 설명 | 비고 |\n| :--- | :---: | ---: |\n| 값 1 | 값 2 | 값 3 |\n";
    insertSyntax("", "", template, true);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      e.key !== "Tab" ||
      e.nativeEvent.isComposing ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    ) {
      return;
    }

    e.preventDefault();
    const el = e.currentTarget;
    const indent = "  ";
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;

    if (start === end && !e.shiftKey) {
      const nextValue = value.slice(0, start) + indent + value.slice(end);
      onChange(nextValue);
      const nextPos = start + indent.length;
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(nextPos, nextPos);
      });
      return;
    }

    const lineStart = start === 0 ? 0 : value.lastIndexOf("\n", start - 1) + 1;
    const endForSearch = end > start && value[end - 1] === "\n" ? end - 1 : end;
    const rawLineEnd = value.indexOf("\n", endForSearch);
    const lineEnd = rawLineEnd === -1 ? value.length : rawLineEnd;

    const lines = value.slice(lineStart, lineEnd).split("\n");
    let firstLineDelta = 0;
    let totalDelta = 0;

    const updatedLines = lines.map((line, idx) => {
      if (e.shiftKey) {
        const match = /^( {1,2}|\t)/.exec(line);
        const removed = match ? match[1].length : 0;
        if (idx === 0) firstLineDelta = -removed;
        totalDelta -= removed;
        return line.slice(removed);
      }
      if (idx === 0) firstLineDelta = indent.length;
      totalDelta += indent.length;
      return `${indent}${line}`;
    });

    const nextValue =
      value.slice(0, lineStart) + updatedLines.join("\n") + value.slice(lineEnd);
    onChange(nextValue);

    const nextStart = Math.max(lineStart, start + firstLineDelta);
    const nextEnd = Math.max(nextStart, end + totalDelta);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextStart, nextEnd);
    });
  };

  return (
    <div
      className={`rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden flex flex-col ${className}`}
    >
      {/* 서식 툴바 */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 border-b border-outline-variant bg-surface-container-low/60">
        <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap max-w-full py-0.5">
          <ToolbarButton title="제목 (H2)" onClick={() => insertSyntax("## ", "", "소제목", true)}>
            <Heading2 size={14} />
          </ToolbarButton>
          <ToolbarButton title="굵게" onClick={() => insertSyntax("**", "**", "텍스트")}>
            <Bold size={14} />
          </ToolbarButton>
          <ToolbarButton title="기울임" onClick={() => insertSyntax("*", "*", "텍스트")}>
            <Italic size={14} />
          </ToolbarButton>
          <ToolbarButton title="취소선" onClick={() => insertSyntax("~~", "~~", "텍스트")}>
            <Strikethrough size={14} />
          </ToolbarButton>

          <span className="h-3.5 w-px bg-outline-variant mx-1 shrink-0" />

          <ToolbarButton title="인라인 코드" onClick={() => insertSyntax("`", "`", "code")}>
            <Code size={14} />
          </ToolbarButton>

          <div className="inline-flex items-center rounded border border-outline-variant bg-surface-container-lowest overflow-hidden shrink-0 mx-0.5">
            <select
              aria-label="코드 블록 언어"
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
              className="bg-transparent px-1.5 py-0.5 text-[11px] text-on-surface-variant focus:outline-none cursor-pointer"
            >
              {CODE_LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => insertCodeBlock(selectedLang)}
              title={`코드 블록 (\`\`\`${selectedLang})`}
              className="px-1.5 py-0.5 text-[11px] text-on-surface hover:bg-surface-container inline-flex items-center gap-1 border-l border-outline-variant cursor-pointer transition-colors whitespace-nowrap"
            >
              <FileCode2 size={12} className="text-on-surface-variant" />
              <span>코드</span>
            </button>
          </div>

          <span className="h-3.5 w-px bg-outline-variant mx-1 shrink-0" />

          <ToolbarButton title="목록" onClick={() => insertSyntax("- ", "", "항목", true)}>
            <List size={14} />
          </ToolbarButton>
          <ToolbarButton title="체크리스트" onClick={() => insertSyntax("- [ ] ", "", "항목", true)}>
            <ListChecks size={14} />
          </ToolbarButton>
          <ToolbarButton title="인용문" onClick={() => insertSyntax("> ", "", "인용문", true)}>
            <Quote size={14} />
          </ToolbarButton>
          <ToolbarButton title="링크" onClick={() => insertSyntax("[", "](https://)", "링크")}>
            <LinkIcon size={14} />
          </ToolbarButton>
          <ToolbarButton title="표" onClick={insertAlignedTable}>
            <TableIcon size={14} />
          </ToolbarButton>
        </div>

        {/* 모바일 탭 */}
        <div className="flex md:hidden items-center bg-surface-container-lowest rounded-md p-0.5 border border-outline-variant shrink-0">
          <button
            type="button"
            onClick={() => setMobileTab("edit")}
            className={`px-2 py-0.5 rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
              mobileTab === "edit"
                ? "bg-primary/10 text-primary"
                : "text-on-surface-variant"
            }`}
          >
            <Pencil size={11} />
            <span>작성</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("preview")}
            className={`px-2 py-0.5 rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
              mobileTab === "preview"
                ? "bg-primary/10 text-primary"
                : "text-on-surface-variant"
            }`}
          >
            <Eye size={11} />
            <span>미리보기</span>
          </button>
        </div>

        {/* 데스크톱 전환 */}
        <div className="hidden md:flex items-center bg-surface-container-lowest rounded-md p-0.5 border border-outline-variant shrink-0">
          <button
            type="button"
            onClick={() => setViewMode("edit")}
            className={`px-2 py-0.5 rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
              viewMode === "edit"
                ? "bg-primary/10 text-primary"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Pencil size={11} />
            <span>작성</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("split")}
            className={`px-2 py-0.5 rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
              viewMode === "split"
                ? "bg-primary/10 text-primary"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Columns2 size={11} />
            <span>분할</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("preview")}
            className={`px-2 py-0.5 rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
              viewMode === "preview"
                ? "bg-primary/10 text-primary"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Eye size={11} />
            <span>미리보기</span>
          </button>
        </div>
      </div>

      {/* 본문 */}
      <div
        className={`grid grid-cols-1 ${
          viewMode === "split" ? "md:grid-cols-2 md:divide-x md:divide-outline-variant" : ""
        }`}
      >
        <div
          className={`${mobileTab === "edit" ? "block" : "hidden"} ${
            viewMode === "preview" ? "md:hidden" : "md:block"
          }`}
        >
          <textarea
            ref={textareaRef}
            id={id}
            name={name}
            required={required}
            rows={rows}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={`w-full h-full ${minHeightClass} p-4 bg-surface-container-lowest text-on-surface text-sm leading-7 focus:outline-none resize-y placeholder:text-on-surface-variant/55`}
          />
        </div>

        <div
          className={`${mobileTab === "preview" ? "block" : "hidden"} ${
            viewMode === "edit" ? "md:hidden" : "md:block"
          } ${minHeightClass} max-h-[560px] overflow-y-auto p-4 bg-surface-container-low/20 text-sm`}
        >
          {value.trim() ? (
            <MarkdownRenderer content={value} />
          ) : (
            <p className="text-xs text-on-surface-variant/65">미리보기 영역</p>
          )}
        </div>
      </div>
    </div>
  );
}

function ToolbarButton({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer shrink-0"
    >
      {children}
    </button>
  );
}
