"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { getDaonqStorage } from "@/lib/storage";
import type { SavedMarkdownDoc } from "./types";

interface UseMarkdownDocActionsOptions {
  docId: string | null;
  legacyDraftKey: string;
  setDocs: React.Dispatch<React.SetStateAction<SavedMarkdownDoc[]>>;
  setHasLocalDraft: React.Dispatch<React.SetStateAction<boolean>>;
}

export function useMarkdownDocActions({
  docId,
  legacyDraftKey,
  setDocs,
  setHasLocalDraft,
}: UseMarkdownDocActionsOptions) {
  const router = useRouter();

  const handleImportLocalDraft = useCallback(async () => {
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
  }, [legacyDraftKey, router, setDocs, setHasLocalDraft]);

  const handleDuplicateDoc = useCallback(
    async (doc: SavedMarkdownDoc) => {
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
    },
    [setDocs]
  );

  const handleDeleteDoc = useCallback(
    async (doc: SavedMarkdownDoc) => {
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
    },
    [docId, router, setDocs]
  );

  const handleCloneCurrentDoc = useCallback(async () => {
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
  }, [docId, router, setDocs]);

  return {
    handleImportLocalDraft,
    handleDuplicateDoc,
    handleDeleteDoc,
    handleCloneCurrentDoc,
  };
}
