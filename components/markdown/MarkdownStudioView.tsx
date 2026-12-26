"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { type SaveStatus } from "@/components/common/SaveStatusIndicator";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { getDaonqStorage } from "@/lib/storage";
import { MARKDOWN_TEMPLATES, type MarkdownTemplate } from "./markdownDocs";
import { MarkdownDocsPanel } from "./MarkdownDocsPanel";
import { MarkdownGallery } from "./MarkdownGallery";
import { MarkdownStudioHeader } from "./MarkdownStudioHeader";
import { MarkdownEditorPane } from "./MarkdownEditorPane";
import { ShareResourceModal } from "@/components/common/ShareResourceModal";
import { computeTabIndent, downloadMarkdownFile, formatNowTime } from "./editorHelpers";
import type { SavedMarkdownDoc } from "./types";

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
  const [accessRole, setAccessRole] = useState<"owner" | "editor" | "viewer">("owner");
  const [isSharedWithMe, setIsSharedWithMe] = useState(false);
  const [shareTarget, setShareTarget] = useState<SavedMarkdownDoc | null>(null);

  useEffect(() => {
    activeDocIdRef.current = docId;
  }, [docId]);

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
        setAccessRole("owner");
        setIsSharedWithMe(false);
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
          setAccessRole(data.doc.accessRole || "owner");
          setIsSharedWithMe(Boolean(data.doc.isSharedWithMe));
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
        setDocs((prev) => [savedDoc, ...prev.filter((d) => d._id !== savedDoc._id)]);
        if (!currentId) router.replace(`/markdown?id=${savedDoc._id}`);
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
      if (!queryId || accessRole === "viewer") return;
      setSaveStatus("saving");
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        saveToServer(nextTitle, nextContent, false);
      }, 700);
    },
    [queryId, accessRole, saveToServer]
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
        if (docId === doc._id) router.push("/markdown");
        toast.success("문서를 삭제했습니다.");
      } else {
        toast.error("문서 삭제 실패");
      }
    } catch {
      toast.error("네트워크 오류");
    }
  };

  const downloadMdFile = (title: string, body: string) => {
    downloadMarkdownFile(title, body);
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
      if (key === "s") { e.preventDefault(); handleManualSave(); return; }
      if (key === "b") { e.preventDefault(); wrapSelection("**", "**", "굵은 텍스트"); return; }
      if (key === "i") { e.preventDefault(); wrapSelection("*", "*", "기울임 텍스트"); return; }
      if (key === "k") { e.preventDefault(); wrapSelection("[", "](https://)", "링크 텍스트"); return; }
      if (e.shiftKey && key === "c") {
        e.preventDefault();
        wrapSelection(`\`\`\`${selectedLang}\n`, "\n```", "// 코드를 입력하세요", true);
        return;
      }
    }
    if (e.key === "Tab" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const el = e.currentTarget;
      const { nextContent, selStart, selEnd } = computeTabIndent(
        content,
        el.selectionStart ?? 0,
        el.selectionEnd ?? 0,
        e.shiftKey
      );
      handleContentChange(nextContent);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(selStart, selEnd);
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

  const handleCloneCurrentDoc = async () => {
    if (!docId) return;
    try {
      const res = await fetch("/api/markdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clone", sourceId: docId }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.doc) {
        setDocs((prev) => [data.doc, ...prev]);
        toast.success("내 문서함으로 복사했습니다.");
        router.push(`/markdown?id=${data.doc._id}`);
      } else {
        toast.error(data.error || "복사에 실패했습니다.");
      }
    } catch {
      toast.error("네트워크 오류");
    }
  };

  if (!queryId) {
    return (
      <>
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
          onShareDoc={setShareTarget}
          hasLocalDraft={hasLocalDraft}
          onImportLocalDraft={handleImportLocalDraft}
        />
        <ShareResourceModal
          isOpen={Boolean(shareTarget)}
          resourceType="markdown"
          resourceKey={shareTarget?._id || ""}
          resourceTitle={shareTarget?.title || ""}
          onClose={() => setShareTarget(null)}
        />
      </>
    );
  }

  return (
    <div className="w-full space-y-4 pb-8">
      <MarkdownStudioHeader
        docTitle={docTitle}
        saveStatus={saveStatus}
        savedAt={savedAt}
        showDocs={showDocs}
        canShare={Boolean(docId && !isSharedWithMe)}
        canEdit={accessRole !== "viewer"}
        isSharedWithMe={isSharedWithMe}
        onBackToList={() => router.push("/markdown")}
        onTitleChange={handleTitleChange}
        onSave={handleManualSave}
        onToggleDocs={() => setShowDocs((v) => !v)}
        onShare={() => {
          if (docId) setShareTarget({ _id: docId, title: docTitle, content });
        }}
        onClone={handleCloneCurrentDoc}
        onReset={async () => {
          const ok = await alertModal.confirm({ title: "초기화", message: "작성 중인 내용을 모두 비우시겠습니까?", confirmText: "비우기", cancelText: "취소", isDestructive: true });
          if (ok) handleContentChange("");
        }}
        onCopy={async () => {
          try { await navigator.clipboard.writeText(content); toast.success("마크다운 원문을 복사했습니다."); }
          catch { toast.error("복사에 실패했습니다."); }
        }}
        onDownload={() => downloadMdFile(docTitle, content)}
      />

      <div className={`grid grid-cols-1 gap-4 ${showDocs ? "xl:grid-cols-12" : ""}`}>
        <div className={showDocs ? "xl:col-span-8" : ""}>
          <MarkdownEditorPane
            textareaRef={textareaRef}
            content={content}
            isLoadingDoc={isLoadingDoc}
            viewMode={viewMode}
            mobileTab={mobileTab}
            selectedLang={selectedLang}
            onSelectLang={setSelectedLang}
            onViewModeChange={setViewMode}
            onMobileTabChange={setMobileTab}
            onContentChange={handleContentChange}
            onKeyDown={handleKeyDown}
            onWrapSelection={wrapSelection}
          />
        </div>

        {showDocs && (
          <div className="xl:col-span-4 min-h-[420px] lg:h-[calc(100vh-225px)]">
            <MarkdownDocsPanel
              onInsertSnippet={handleInsertSnippet}
              onApplyTemplate={handleApplyTemplate}
            />
          </div>
        )}
      </div>

      <ShareResourceModal
        isOpen={Boolean(shareTarget)}
        resourceType="markdown"
        resourceKey={shareTarget?._id || ""}
        resourceTitle={shareTarget?.title || ""}
        onClose={() => setShareTarget(null)}
      />
    </div>
  );
}
