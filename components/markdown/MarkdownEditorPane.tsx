"use client";

import React from "react";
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
import { MarkdownRenderer } from "@/components/common/MarkdownRenderer";

const CODE_LANGUAGES = [
  { label: "TypeScript", value: "typescript" },
  { label: "JavaScript", value: "javascript" },
  { label: "Java", value: "java" },
  { label: "Python", value: "python" },
  { label: "SQL", value: "sql" },
  { label: "HTML", value: "html" },
  { label: "CSS", value: "css" },
];

interface MarkdownEditorPaneProps {
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  content: string;
  isLoadingDoc: boolean;
  viewMode: "split" | "edit" | "preview";
  mobileTab: "edit" | "preview";
  selectedLang: string;
  onSelectLang: (lang: string) => void;
  onViewModeChange: (mode: "split" | "edit" | "preview") => void;
  onMobileTabChange: (tab: "edit" | "preview") => void;
  onContentChange: (next: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onWrapSelection: (
    prefix: string,
    suffix?: string,
    fallbackText?: string,
    blockPrefix?: boolean
  ) => void;
}

export function MarkdownEditorPane({
  textareaRef,
  content,
  isLoadingDoc,
  viewMode,
  mobileTab,
  selectedLang,
  onSelectLang,
  onViewModeChange,
  onMobileTabChange,
  onContentChange,
  onKeyDown,
  onWrapSelection,
}: MarkdownEditorPaneProps) {
  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden flex flex-col min-h-[580px] lg:h-[calc(100vh-225px)]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-surface-container-low border-b border-outline-variant shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap max-w-full">
          <ToolbarBtn title="제목 (H2)" onClick={() => onWrapSelection("## ", "", "소제목", true)}>
            <Heading2 size={14} />
          </ToolbarBtn>
          <ToolbarBtn title="굵게 (Ctrl+B)" onClick={() => onWrapSelection("**", "**", "굵은 텍스트")}>
            <Bold size={14} />
          </ToolbarBtn>
          <ToolbarBtn title="기울임 (Ctrl+I)" onClick={() => onWrapSelection("*", "*", "기울임 텍스트")}>
            <Italic size={14} />
          </ToolbarBtn>
          <ToolbarBtn title="취소선" onClick={() => onWrapSelection("~~", "~~", "취소선")}>
            <Strikethrough size={14} />
          </ToolbarBtn>
          <span className="h-4 w-px bg-outline-variant mx-0.5 shrink-0" />
          <ToolbarBtn title="인라인 코드" onClick={() => onWrapSelection("`", "`", "code")}>
            <Code size={14} />
          </ToolbarBtn>
          <div className="flex items-center rounded-md border border-outline-variant bg-surface-container-lowest overflow-hidden shrink-0">
            <select
              aria-label="코드 블록 언어 선택"
              value={selectedLang}
              onChange={(e) => onSelectLang(e.target.value)}
              className="bg-transparent px-1.5 py-1 text-[11px] font-mono text-on-surface-variant focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer"
            >
              {CODE_LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                onWrapSelection(`\`\`\`${selectedLang}\n`, "\n```", "// 코드를 입력하세요", true)
              }
              className="px-2 py-1 text-[11px] font-medium text-on-surface hover:bg-surface-container flex items-center gap-1 border-l border-outline-variant cursor-pointer whitespace-nowrap"
            >
              <FileCode2 size={13} className="text-primary" />
              <span>코드</span>
            </button>
          </div>
          <span className="h-4 w-px bg-outline-variant mx-0.5 shrink-0" />
          <ToolbarBtn title="목록" onClick={() => onWrapSelection("- ", "", "항목", true)}>
            <List size={14} />
          </ToolbarBtn>
          <ToolbarBtn title="체크리스트" onClick={() => onWrapSelection("- [ ] ", "", "할 일", true)}>
            <ListChecks size={14} />
          </ToolbarBtn>
          <ToolbarBtn title="인용문" onClick={() => onWrapSelection("> ", "", "인용문", true)}>
            <Quote size={14} />
          </ToolbarBtn>
          <ToolbarBtn title="링크 (Ctrl+K)" onClick={() => onWrapSelection("[", "](https://)", "링크")}>
            <LinkIcon size={14} />
          </ToolbarBtn>
          <ToolbarBtn
            title="표"
            onClick={() =>
              onWrapSelection(
                "",
                "",
                "| 항목 | 설명 | 비고 |\n| :--- | :---: | ---: |\n| 왼쪽 | 가운데 | 오른쪽 |\n",
                true
              )
            }
          >
            <TableIcon size={14} />
          </ToolbarBtn>
        </div>

        <div className="flex md:hidden items-center bg-surface-container rounded-md p-0.5 border border-outline-variant">
          <button
            type="button"
            onClick={() => onMobileTabChange("edit")}
            className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
              mobileTab === "edit" ? "bg-surface-container-lowest text-primary" : "text-on-surface-variant"
            }`}
          >
            작성
          </button>
          <button
            type="button"
            onClick={() => onMobileTabChange("preview")}
            className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
              mobileTab === "preview" ? "bg-surface-container-lowest text-primary" : "text-on-surface-variant"
            }`}
          >
            보기
          </button>
        </div>

        <div className="hidden md:flex items-center bg-surface-container rounded-md p-0.5 border border-outline-variant">
          <button
            type="button"
            onClick={() => onViewModeChange("edit")}
            className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
              viewMode === "edit" ? "bg-surface-container-lowest text-primary" : "text-on-surface-variant"
            }`}
          >
            <Pencil size={12} />
            <span>작성</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange("split")}
            className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
              viewMode === "split" ? "bg-surface-container-lowest text-primary" : "text-on-surface-variant"
            }`}
          >
            <Columns2 size={12} />
            <span>분할</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange("preview")}
            className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
              viewMode === "preview" ? "bg-surface-container-lowest text-primary" : "text-on-surface-variant"
            }`}
          >
            <Eye size={12} />
            <span>보기</span>
          </button>
        </div>
      </div>

      {isLoadingDoc ? (
        <div className="flex-1 flex items-center justify-center ui-caption text-on-surface-variant">
          문서를 불러오는 중...
        </div>
      ) : (
        <div
          className={`flex-1 min-h-0 grid grid-cols-1 ${
            viewMode === "split" ? "md:grid-cols-2 md:divide-x md:divide-outline-variant" : ""
          }`}
        >
          <div
            className={`${mobileTab === "edit" ? "block" : "hidden"} ${
              viewMode === "preview" ? "md:hidden" : "md:block"
            } min-h-[320px] h-full`}
          >
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => onContentChange(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="마크다운을 작성하거나 문법 Docs에서 삽입 버튼을 눌러보세요."
              className="w-full h-full min-h-[320px] p-4 bg-surface-container-lowest text-on-surface text-xs sm:text-[13px] font-mono leading-relaxed focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 resize-none placeholder:text-on-surface-variant/60"
            />
          </div>
          <div
            className={`${mobileTab === "preview" ? "block" : "hidden"} ${
              viewMode === "edit" ? "md:hidden" : "md:block"
            } min-h-[320px] h-full overflow-y-auto p-4 bg-surface-container-low/40 text-xs sm:text-sm`}
          >
            {content.trim() ? (
              <MarkdownRenderer content={content} />
            ) : (
              <p className="ui-caption text-on-surface-variant/70">
                작성한 마크다운이 이곳에 실시간으로 미리보기됩니다.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="px-3 py-1.5 border-t border-outline-variant bg-surface-container-low flex items-center justify-between text-[11px] text-on-surface-variant shrink-0">
        <span className="font-mono tabular-nums">
          {content.length}자 · {content ? content.split("\n").length : 0}줄
        </span>
        <span>Ctrl+S 저장 · Ctrl+B 굵게 · Ctrl+I 기울임 · Tab 들여쓰기</span>
      </div>
    </div>
  );
}

function ToolbarBtn({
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
      className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer shrink-0"
    >
      {children}
    </button>
  );
}
