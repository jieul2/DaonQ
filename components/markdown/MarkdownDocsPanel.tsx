"use client";

import React, { useMemo, useState } from "react";
import { Search, Plus, Keyboard, FileText } from "lucide-react";
import {
  MARKDOWN_DOCS,
  MARKDOWN_DOC_CATEGORIES,
  MARKDOWN_SHORTCUTS,
  MARKDOWN_TEMPLATES,
  type MarkdownTemplate,
} from "./markdownDocs";

interface MarkdownDocsPanelProps {
  onInsertSnippet: (snippet: string) => void;
  onApplyTemplate: (template: MarkdownTemplate) => void;
}

export function MarkdownDocsPanel({
  onInsertSnippet,
  onApplyTemplate,
}: MarkdownDocsPanelProps) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("전체");

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MARKDOWN_DOCS.filter((item) => {
      const matchCat = activeCategory === "전체" || item.category === activeCategory;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.syntax.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [query, activeCategory]);

  return (
    <aside className="bg-surface-container-lowest border border-outline-variant rounded-xl flex flex-col overflow-hidden h-full">
      <div className="p-3 border-b border-outline-variant space-y-2.5 shrink-0">
        <div className="flex items-center justify-between">
          <h2 className="ui-card-title text-on-surface">문법 레퍼런스 (Docs)</h2>
          <span className="ui-caption text-on-surface-variant">클릭 시 즉시 삽입</span>
        </div>

        <div className="relative">
          <Search
            size={13}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="문법 검색 (예: 표, 코드, 링크)"
            className="w-full pl-8 pr-3 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-on-surface outline-hidden focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap py-0.5">
          {MARKDOWN_DOC_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer shrink-0 whitespace-nowrap transition-colors ${
                activeCategory === cat
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* 스타터 템플릿 */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-on-surface-variant">
            <FileText size={12} className="text-primary" />
            <span>빠른 템플릿 적용</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {MARKDOWN_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onApplyTemplate(tpl)}
                className="text-left px-2.5 py-2 rounded-lg border border-outline-variant bg-surface-container-low hover:bg-surface-container hover:border-primary/40 transition-colors cursor-pointer"
              >
                <div className="text-xs font-semibold text-on-surface">{tpl.name}</div>
                <div className="text-[10px] text-on-surface-variant truncate">
                  {tpl.description}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 문법 카드 리스트 */}
        <div className="space-y-2 pt-2 border-t border-outline-variant">
          {filteredDocs.length === 0 ? (
            <p className="ui-caption text-center text-on-surface-variant py-6">
              검색 조건에 맞는 문법이 없습니다.
            </p>
          ) : (
            filteredDocs.map((doc) => (
              <div
                key={doc.id}
                className="p-2.5 rounded-lg border border-outline-variant bg-surface-container-low/60 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-semibold text-on-surface">{doc.title}</span>
                      {doc.shortcut && (
                        <kbd className="px-1.5 py-0.5 rounded bg-surface-container-lowest border border-outline-variant text-[10px] font-mono text-on-surface-variant">
                          {doc.shortcut}
                        </kbd>
                      )}
                    </div>
                    <p className="text-[11px] text-on-surface-variant leading-snug">
                      {doc.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInsertSnippet(doc.syntax)}
                    className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md bg-primary text-on-primary text-[11px] font-medium hover:opacity-90 cursor-pointer shrink-0"
                    title="커서 위치에 삽입"
                  >
                    <Plus size={11} />
                    <span>삽입</span>
                  </button>
                </div>
                <pre className="p-2 rounded-md bg-surface-container-lowest border border-outline-variant text-[11px] font-mono text-on-surface overflow-x-auto whitespace-pre">
                  {doc.syntax}
                </pre>
              </div>
            ))
          )}
        </div>

        {/* 키보드 단축키 요약 */}
        <div className="pt-2 border-t border-outline-variant space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-on-surface-variant">
            <Keyboard size={12} className="text-primary" />
            <span>키보드 단축키</span>
          </div>
          <div className="space-y-1">
            {MARKDOWN_SHORTCUTS.map((sc) => (
              <div
                key={sc.keys}
                className="flex items-center justify-between gap-2 text-[11px] px-2 py-1 rounded bg-surface-container-low"
              >
                <span className="text-on-surface-variant">{sc.action}</span>
                <kbd className="font-mono text-[10px] text-on-surface bg-surface-container-lowest border border-outline-variant px-1.5 py-0.5 rounded shrink-0">
                  {sc.keys}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
