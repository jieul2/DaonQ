"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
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
import { type SaveStatus } from "@/components/common/SaveStatusIndicator";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { getDaonqStorage } from "@/lib/storage";
import { MARKDOWN_TEMPLATES, type MarkdownTemplate } from "./markdownDocs";
import { MarkdownDocsPanel } from "./MarkdownDocsPanel";
import { MarkdownGallery } from "./MarkdownGallery";
import { MarkdownStudioHeader } from "./MarkdownStudioHeader";
import type { SavedMarkdownDoc } from "./types";

const CODE_LANGUAGES = [
  { label: "TypeScript", value: "typescript" },
  { label: "JavaScript", value: "javascript" },
  { label: "Java", value: "java" },
  { label: "Python", value: "python" },
  { label: "SQL", value: "sql" },
  { label: "HTML", value: "html" },
  { label: "CSS", value: "css" },
];

export function MarkdownStudioView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryId = searchParams.get("id");
  const { data: session } = useSession();
  const userEmail = session?.user?.email;
  const legacyDraftKey = `daonq_markdown_studio_draft_${userEmail || "guest"}`;

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const activeDocIdRef = useRef<string | null>(null);

  const [docs, setDocs] = useState<SavedMarkdownDoc[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [hasLocalDraft, setHasLocalDraft] = useState(false);

  const [docId, setDocId] = useState<string | null>(null);
  const [docTitle, setDocTitle] = useState("새 마크다운 문서");
  const [content, setContent] = useState(MARKDOWN_TEMPLATES[0].content);
  const [isLoadingDoc, setIsLoadingDoc] = useState(false);
  const [viewMode, setViewMode] = useState<"split" | "edit" | "preview">("split");
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [showDocs, setShowDocs] = useState(true);
  const [selectedLang, setSelectedLang] = useState("typescript");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [savedAt, setSavedAt] = useState("준비됨");

  useEffect(() => {
    activeDocIdRef.current = docId;
  }, [docId]);

  const formatNowTime = () => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;
  };

  // 1. 내 저장 문서 목록 조회
  useEffect(() => {
    if (!userEmail) return;
    let ignore = false;

    async function loadDocs() {
      try {
        const res = await fetch("/api/markdown");
        if (res.ok && !ignore) {
          const data = await res.json();
          setDocs(Array.isArray(data.docs) ? data.docs : []);
        }
      } catch (err) {
        console.error("Failed to fetch markdown docs:", err);
      } finally {
        if (!ignore) setIsLoadingList(false);
      }
    }

    loadDocs();
    const timer = setTimeout(() => {
      if (ignore) return;
      try {
        const raw = getDaonqStorage(legacyDraftKey);
        setHasLocalDraft(Boolean(raw && raw.trim()));
      } catch {
        setHasLocalDraft(false);
      }
    }, 0);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [userEmail, legacyDraftKey]);

  // 2. ?id= 쿼리에 따른 단건 로드
  useEffect(() => {
    if (!queryId || !userEmail) return;
    if (queryId === "new") {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      const timer = setTimeout(() => {
        setDocId(null);
        activeDocIdRef.current = null;
        setDocTitle("새 마크다운 문서");
        setContent(MARKDOWN_TEMPLATES[0].content);
        setSaveStatus("saved");
        setSavedAt("미저장");
        setIsLoadingDoc(false);
      }, 0);
      return () => clearTimeout(timer);
    }

    let ignore = false;
    async function loadDoc(id: string) {
      setIsLoadingDoc(true);
      try {
        const res = await fetch(`/api/markdown?id=${encodeURIComponent(id)}`);
        if (!res.ok) {
          if (!ignore) {
            toast.error("문서를 찾을 수 없거나 접근 권한이 없습니다.");
            router.replace("/markdown");
          }
          return;
        }
        const data = await res.json();
        if (!ignore && data.doc) {
          setDocId(data.doc._id);
          activeDocIdRef.current = data.doc._id;
          setDocTitle(data.doc.title || "제목 없는 문서");
          setContent(data.doc.content || "");
          setSaveStatus("saved");
          setSavedAt("동기화됨");
        }
      } catch {
        if (!ignore) toast.error("문서를 불러오는 중 오류가 발생했습니다.");
      } finally {
        if (!ignore) setIsLoadingDoc(false);
      }
    }

    loadDoc(queryId);
    return () => {
      ignore = true;
    };
  }, [queryId, userEmail, router]);

  // 3. DB 저장 (신규면 POST 후 URL 교체, 기존이면 PUT)
  const saveToServer = useCallback(
    async (nextTitle: string, nextContent: string, showToast = false) => {
      if (!userEmail) {
        toast.info("로그인이 필요합니다.");
        return null;
      }
      setSaveStatus("saving");
      try {
        const currentId = activeDocIdRef.current;
        const cleanTitle = nextTitle.trim() || "제목 없는 문서";

        const res = currentId
          ? await fetch("/api/markdown", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ _id: currentId, title: cleanTitle, content: nextContent }),
            })
          : await fetch("/api/markdown", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ title: cleanTitle, content: nextContent }),
            });

        const data = await res.json();
        if (!res.ok || !data.doc) {
          setSaveStatus("error");
          if (showToast) toast.error(data.error || "저장에 실패했습니다.");
          return null;
        }

        const savedDoc: SavedMarkdownDoc = data.doc;
        setDocId(savedDoc._id);
        activeDocIdRef.current = savedDoc._id;
        setDocs((prev) => {
          const filtered = prev.filter((d) => d._id !== savedDoc._id);
          return [savedDoc, ...filtered];
        });
        if (!currentId) {
          router.replace(`/markdown?id=${savedDoc._id}`);
        }
        setSavedAt(formatNowTime());
        setSaveStatus("saved");
        if (showToast) toast.success("내 계정에 저장되었습니다.");
        return savedDoc;
      } catch {
        setSaveStatus("error");
        if (showToast) toast.error("저장 중 네트워크 오류가 발생했습니다.");
        return null;
      }
    },
    [userEmail, router]
  );

  const scheduleSave = useCallback(
    (nextTitle: string, nextContent: string) => {
      if (!queryId) return;
      setSaveStatus("saving");
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        saveToServer(nextTitle, nextContent, false);
      }, 700);
    },
    [queryId, saveToServer]
  );

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const handleContentChange = (next: string) => {
    setContent(next);
    scheduleSave(docTitle, next);
  };

  const handleTitleChange = (next: string) => {
    setDocTitle(next);
    scheduleSave(next, content);
  };

  const handleManualSave = async () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    await saveToServer(docTitle, content, true);
  };

  const handleImportLocalDraft = async () => {
    try {
      const raw = getDaonqStorage(legacyDraftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { title?: string; content?: string };
      const res = await fetch("/api/markdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: (parsed.title || "임시 초안").trim() || "임시 초안",
          content: parsed.content || "",
        }),
      });
      const data = await res.json();
      if (res.ok && data.doc) {
        localStorage.removeItem(legacyDraftKey);
        setHasLocalDraft(false);
        setDocs((prev) => [data.doc, ...prev]);
        toast.success("이전 임시 초안을 내 문서함에 저장했습니다.");
        router.push(`/markdown?id=${data.doc._id}`);
      }
    } catch {
      toast.error("임시 초안 가져오기에 실패했습니다.");
    }
  };

  const handleDuplicateDoc = async (doc: SavedMarkdownDoc) => {
    try {
      const res = await fetch("/api/markdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${doc.title} (복사본)`,
          content: doc.content || "",
        }),
      });
      const data = await res.json();
      if (res.ok && data.doc) {
        setDocs((prev) => [data.doc, ...prev]);
        toast.success("문서를 복제했습니다.");
      }
    } catch {
      toast.error("문서 복제 실패");
    }
  };

  const handleDeleteDoc = async (doc: SavedMarkdownDoc) => {
    const ok = await alertModal.confirm({
      title: "문서 삭제",
      message: `'${doc.title}' 문서를 삭제하시겠습니까?`,
      confirmText: "삭제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/markdown?id=${encodeURIComponent(doc._id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDocs((prev) => prev.filter((d) => d._id !== doc._id));
        if (docId === doc._id) {
          router.push("/markdown");
        }
        toast.success("문서를 삭제했습니다.");
      } else {
        toast.error("문서 삭제 실패");
      }
    } catch {
      toast.error("네트워크 오류");
    }
  };

  const downloadMdFile = (title: string, body: string) => {
    const fileName = `${(title.trim() || "markdown-doc").replace(/[\\/:*?"<>|]/g, "-")}.md`;
    const blob = new Blob([body], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${fileName} 파일로 저장했습니다.`);
  };

  const wrapSelection = (prefix: string, suffix = "", fallbackText = "", blockPrefix = false) => {
    const el = textareaRef.current;
    if (!el) {
      const lead = blockPrefix && content && !content.endsWith("\n") ? "\n\n" : "";
      handleContentChange(`${content}${lead}${prefix}${fallbackText}${suffix}`);
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const target = content.slice(start, end) || fallbackText;
    const leading = blockPrefix && start > 0 && content[start - 1] !== "\n" ? "\n" : "";
    const inserted = `${leading}${prefix}${target}${suffix}`;
    handleContentChange(content.slice(0, start) + inserted + content.slice(end));
    const selStart = start + leading.length + prefix.length;
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(selStart, selStart + target.length);
    });
  };

  const handleInsertSnippet = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      const sep = content && !content.endsWith("\n") ? "\n\n" : "";
      handleContentChange(`${content}${sep}${snippet}\n`);
      toast.success("문법 스니펫을 추가했습니다.");
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const leading = snippet.includes("\n") && start > 0 && content[start - 1] !== "\n" ? "\n\n" : "";
    const inserted = `${leading}${snippet}`;
    handleContentChange(content.slice(0, start) + inserted + content.slice(end));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + inserted.length, start + inserted.length);
    });
    toast.success("커서 위치에 삽입했습니다.");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      const key = e.key.toLowerCase();
      if (key === "s") {
        e.preventDefault();
        handleManualSave();
        return;
      }
      if (key === "b") {
        e.preventDefault();
        wrapSelection("**", "**", "굵은 텍스트");
        return;
      }
      if (key === "i") {
        e.preventDefault();
        wrapSelection("*", "*", "기울임 텍스트");
        return;
      }
      if (key === "k") {
        e.preventDefault();
        wrapSelection("[", "](https://)", "링크 텍스트");
        return;
      }
      if (e.shiftKey && key === "c") {
        e.preventDefault();
        wrapSelection(`\`\`\`${selectedLang}\n`, "\n```", "// 코드를 입력하세요", true);
        return;
      }
    }
    if (e.key === "Tab" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const el = e.currentTarget;
      const indent = "  ";
      const start = el.selectionStart ?? 0;
      const end = el.selectionEnd ?? 0;
      if (start === end && !e.shiftKey) {
        handleContentChange(content.slice(0, start) + indent + content.slice(end));
        requestAnimationFrame(() => {
          el.focus();
          el.setSelectionRange(start + indent.length, start + indent.length);
        });
        return;
      }
      const lineStart = start === 0 ? 0 : content.lastIndexOf("\n", start - 1) + 1;
      const rawLineEnd = content.indexOf("\n", end > start && content[end - 1] === "\n" ? end - 1 : end);
      const lineEnd = rawLineEnd === -1 ? content.length : rawLineEnd;
      let firstDelta = 0;
      let totalDelta = 0;
      const updated = content
        .slice(lineStart, lineEnd)
        .split("\n")
        .map((line, idx) => {
          if (e.shiftKey) {
            const m = /^( {1,2}|\t)/.exec(line);
            const removed = m ? m[1].length : 0;
            if (idx === 0) firstDelta = -removed;
            totalDelta -= removed;
            return line.slice(removed);
          }
          if (idx === 0) firstDelta = indent.length;
          totalDelta += indent.length;
          return `${indent}${line}`;
        });
      handleContentChange(content.slice(0, lineStart) + updated.join("\n") + content.slice(lineEnd));
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(Math.max(lineStart, start + firstDelta), Math.max(lineStart, end + totalDelta));
      });
    }
  };

  const handleApplyTemplate = async (template: MarkdownTemplate) => {
    if (content.trim() && content !== template.content) {
      const ok = await alertModal.confirm({
        title: "템플릿 적용",
        message: `'${template.name}' 템플릿으로 현재 작성 중인 내용을 교체하시겠습니까?`,
        confirmText: "적용",
        cancelText: "취소",
      });
      if (!ok) return;
    }
    handleContentChange(template.content);
    toast.success(`'${template.name}' 템플릿을 적용했습니다.`);
  };

  // 갤러리 뷰 (!queryId) - 글로벌 워크스페이스 표준
  if (!queryId) {
    return (
      <MarkdownGallery
        docs={docs}
        isLoading={isLoadingList}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelectDoc={(id) => router.push(`/markdown?id=${id}`)}
        onCreateNew={() => router.push("/markdown?id=new")}
        onDuplicateDoc={handleDuplicateDoc}
        onDeleteDoc={handleDeleteDoc}
        onDownloadDoc={(doc) => downloadMdFile(doc.title, doc.content || "")}
        hasLocalDraft={hasLocalDraft}
        onImportLocalDraft={handleImportLocalDraft}
      />
    );
  }

  return (
    <div className="w-full space-y-4 pb-8">
      <MarkdownStudioHeader
        docTitle={docTitle}
        saveStatus={saveStatus}
        savedAt={savedAt}
        showDocs={showDocs}
        onBackToList={() => router.push("/markdown")}
        onTitleChange={handleTitleChange}
        onSave={handleManualSave}
        onToggleDocs={() => setShowDocs((v) => !v)}
        onReset={async () => {
          const ok = await alertModal.confirm({
            title: "초기화",
            message: "작성 중인 내용을 모두 비우시겠습니까?",
            confirmText: "비우기",
            cancelText: "취소",
            isDestructive: true,
          });
          if (ok) handleContentChange("");
        }}
        onCopy={async () => {
          try {
            await navigator.clipboard.writeText(content);
            toast.success("마크다운 원문을 복사했습니다.");
          } catch {
            toast.error("복사에 실패했습니다.");
          }
        }}
        onDownload={() => downloadMdFile(docTitle, content)}
      />

      {/* 메인 에디터 + 문법 Docs 패널 */}
      <div className={`grid grid-cols-1 gap-4 ${showDocs ? "xl:grid-cols-12" : ""}`}>
        <div
          className={`${showDocs ? "xl:col-span-8" : ""} rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden flex flex-col min-h-[580px] lg:h-[calc(100vh-225px)]`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-surface-container-low border-b border-outline-variant shrink-0">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap max-w-full">
              <ToolbarBtn title="제목 (H2)" onClick={() => wrapSelection("## ", "", "소제목", true)}><Heading2 size={14} /></ToolbarBtn>
              <ToolbarBtn title="굵게 (Ctrl+B)" onClick={() => wrapSelection("**", "**", "굵은 텍스트")}><Bold size={14} /></ToolbarBtn>
              <ToolbarBtn title="기울임 (Ctrl+I)" onClick={() => wrapSelection("*", "*", "기울임 텍스트")}><Italic size={14} /></ToolbarBtn>
              <ToolbarBtn title="취소선" onClick={() => wrapSelection("~~", "~~", "취소선")}><Strikethrough size={14} /></ToolbarBtn>
              <span className="h-4 w-px bg-outline-variant mx-0.5 shrink-0" />
              <ToolbarBtn title="인라인 코드" onClick={() => wrapSelection("`", "`", "code")}><Code size={14} /></ToolbarBtn>
              <div className="flex items-center rounded-md border border-outline-variant bg-surface-container-lowest overflow-hidden shrink-0">
                <select
                  aria-label="코드 블록 언어 선택"
                  value={selectedLang}
                  onChange={(e) => setSelectedLang(e.target.value)}
                  className="bg-transparent px-1.5 py-1 text-[11px] font-mono text-on-surface-variant focus:outline-none cursor-pointer"
                >
                  {CODE_LANGUAGES.map((l) => (
                    <option key={l.value} value={l.value}>{l.label}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => wrapSelection(`\`\`\`${selectedLang}\n`, "\n```", "// 코드를 입력하세요", true)}
                  className="px-2 py-1 text-[11px] font-medium text-on-surface hover:bg-surface-container flex items-center gap-1 border-l border-outline-variant cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 size={13} className="text-primary" />
                  <span>코드</span>
                </button>
              </div>
              <span className="h-4 w-px bg-outline-variant mx-0.5 shrink-0" />
              <ToolbarBtn title="목록" onClick={() => wrapSelection("- ", "", "항목", true)}><List size={14} /></ToolbarBtn>
              <ToolbarBtn title="체크리스트" onClick={() => wrapSelection("- [ ] ", "", "할 일", true)}><ListChecks size={14} /></ToolbarBtn>
              <ToolbarBtn title="인용문" onClick={() => wrapSelection("> ", "", "인용문", true)}><Quote size={14} /></ToolbarBtn>
              <ToolbarBtn title="링크 (Ctrl+K)" onClick={() => wrapSelection("[", "](https://)", "링크")}><LinkIcon size={14} /></ToolbarBtn>
              <ToolbarBtn
                title="표"
                onClick={() => wrapSelection("", "", "| 항목 | 설명 | 비고 |\n| :--- | :---: | ---: |\n| 왼쪽 | 가운데 | 오른쪽 |\n", true)}
              >
                <TableIcon size={14} />
              </ToolbarBtn>
            </div>

            <div className="flex md:hidden items-center bg-surface-container rounded-md p-0.5 border border-outline-variant">
              <button type="button" onClick={() => setMobileTab("edit")} className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${mobileTab === "edit" ? "bg-surface-container-lowest text-primary" : "text-on-surface-variant"}`}>작성</button>
              <button type="button" onClick={() => setMobileTab("preview")} className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${mobileTab === "preview" ? "bg-surface-container-lowest text-primary" : "text-on-surface-variant"}`}>보기</button>
            </div>

            <div className="hidden md:flex items-center bg-surface-container rounded-md p-0.5 border border-outline-variant">
              <button type="button" onClick={() => setViewMode("edit")} className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${viewMode === "edit" ? "bg-surface-container-lowest text-primary" : "text-on-surface-variant"}`}><Pencil size={12} /><span>작성</span></button>
              <button type="button" onClick={() => setViewMode("split")} className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${viewMode === "split" ? "bg-surface-container-lowest text-primary" : "text-on-surface-variant"}`}><Columns2 size={12} /><span>분할</span></button>
              <button type="button" onClick={() => setViewMode("preview")} className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${viewMode === "preview" ? "bg-surface-container-lowest text-primary" : "text-on-surface-variant"}`}><Eye size={12} /><span>보기</span></button>
            </div>
          </div>

          {isLoadingDoc ? (
            <div className="flex-1 flex items-center justify-center ui-caption text-on-surface-variant">
              문서를 불러오는 중...
            </div>
          ) : (
            <div className={`flex-1 min-h-0 grid grid-cols-1 ${viewMode === "split" ? "md:grid-cols-2 md:divide-x md:divide-outline-variant" : ""}`}>
              <div className={`${mobileTab === "edit" ? "block" : "hidden"} ${viewMode === "preview" ? "md:hidden" : "md:block"} min-h-[320px] h-full`}>
                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={(e) => handleContentChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="마크다운을 작성하거나 문법 Docs에서 삽입 버튼을 눌러보세요."
                  className="w-full h-full min-h-[320px] p-4 bg-surface-container-lowest text-on-surface text-xs sm:text-[13px] font-mono leading-relaxed focus:outline-none resize-none placeholder:text-on-surface-variant/60"
                />
              </div>
              <div className={`${mobileTab === "preview" ? "block" : "hidden"} ${viewMode === "edit" ? "md:hidden" : "md:block"} min-h-[320px] h-full overflow-y-auto p-4 bg-surface-container-low/40 text-xs sm:text-sm`}>
                {content.trim() ? (
                  <MarkdownRenderer content={content} />
                ) : (
                  <p className="ui-caption text-on-surface-variant/70">작성한 마크다운이 이곳에 실시간으로 미리보기됩니다.</p>
                )}
              </div>
            </div>
          )}

          <div className="px-3 py-1.5 border-t border-outline-variant bg-surface-container-low flex items-center justify-between text-[11px] text-on-surface-variant shrink-0">
            <span className="font-mono tabular-nums">{content.length}자 · {content ? content.split("\n").length : 0}줄</span>
            <span>Ctrl+S 저장 · Ctrl+B 굵게 · Ctrl+I 기울임 · Tab 들여쓰기</span>
          </div>
        </div>

        {showDocs && (
          <div className="xl:col-span-4 min-h-[420px] lg:h-[calc(100vh-225px)]">
            <MarkdownDocsPanel onInsertSnippet={handleInsertSnippet} onApplyTemplate={handleApplyTemplate} />
          </div>
        )}
      </div>
    </div>
  );
}

function ToolbarBtn({ title, onClick, children }: { title: string; onClick: () => void; children: React.ReactNode }) {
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
