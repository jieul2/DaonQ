"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import type { BacklogItem } from "@/lib/roadmapTypes";
import type { SaveStatus } from "@/components/common/SaveStatusIndicator";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { getDaonqStorage } from "@/lib/storage";
import { normalizeBacklogItems, type BacklogWorkspace } from "./types";

interface UseBacklogDataOptions {
  userEmail: string;
  paramWorkspace: string | null;
}

export function useBacklogData({ userEmail, paramWorkspace }: UseBacklogDataOptions) {
  const [backlogs, setBacklogs] = useState<BacklogItem[]>([]);
  const [workspaces, setWorkspaces] = useState<BacklogWorkspace[]>([]);
  const [selectedWorkspaceOwner, setSelectedWorkspaceOwner] = useState<string>("");
  const [myCollabRole, setMyCollabRole] = useState<"owner" | "editor" | "viewer">("owner");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [savedTimeStr, setSavedTimeStr] = useState<string>("");
  const [isCardShareBusy, setIsCardShareBusy] = useState(false);

  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeWorkspaceOwner = selectedWorkspaceOwner || paramWorkspace || userEmail;
  const activeWorkspaceInfo = workspaces.find((w) => w.ownerEmail === activeWorkspaceOwner);

  const markSaved = useCallback(() => {
    const now = new Date();
    setSavedTimeStr(
      `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
    );
    setSaveStatus("saved");
  }, []);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // UI와 localStorage는 즉시 반응, DB 저장은 300ms 디바운스로 배치 전송
  const persistBacklogs = useCallback(
    (items: BacklogItem[], immediate = false) => {
      if (myCollabRole === "viewer") {
        toast.error("읽기 전용 권한에서는 백로그를 수정할 수 없습니다.");
        return;
      }
      setSaveStatus("saving");
      setBacklogs(items);
      const storageKey = `daonq_backlog_items_${activeWorkspaceOwner || userEmail || "guest"}`;
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(storageKey, JSON.stringify(items));
        } catch {}
      }

      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      const sendToDb = async () => {
        try {
          const query = activeWorkspaceOwner
            ? `?workspaceOwner=${encodeURIComponent(activeWorkspaceOwner)}`
            : "";
          const res = await fetch(`/api/ideas${query}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(items),
          });
          if (!res.ok) throw new Error("DB 저장 실패");
          markSaved();
        } catch {
          setSaveStatus("error");
        }
      };

      if (immediate) {
        sendToDb();
      } else {
        saveTimeoutRef.current = setTimeout(sendToDb, 300);
      }
    },
    [markSaved, myCollabRole, activeWorkspaceOwner, userEmail]
  );

  // DB 로드 (Idea DB 연동 + 협업 워크스페이스 목록 동기화)
  const loadData = useCallback(async () => {
    if (!userEmail) return;
    const targetOwner = selectedWorkspaceOwner || paramWorkspace || userEmail;
    const storageKey = `daonq_backlog_items_${targetOwner}`;
    try {
      const res = await fetch(
        `/api/ideas?meta=true&workspaceOwner=${encodeURIComponent(targetOwner)}`
      );
      if (res.ok) {
        const payload = await res.json();
        const data = Array.isArray(payload) ? payload : payload.items || [];
        if (Array.isArray(payload.workspaces)) {
          setWorkspaces(payload.workspaces);
        }
        if (payload.myRole) {
          setMyCollabRole(payload.myRole);
        }

        const normalized = normalizeBacklogItems(data as Record<string, unknown>[]);
        setBacklogs(normalized);
        markSaved();
        if (typeof window !== "undefined") {
          localStorage.setItem(storageKey, JSON.stringify(normalized));
        }
        return;
      }
    } catch (e) {
      console.warn("Ideas DB fetch failed, falling back to localStorage", e);
    }

    if (typeof window !== "undefined") {
      const saved = getDaonqStorage(storageKey);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setBacklogs(parsed);
            markSaved();
            return;
          }
        } catch {}
      }
    }

    setBacklogs([]);
    markSaved();
  }, [userEmail, selectedWorkspaceOwner, paramWorkspace, markSaved]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 0);
    const handleCollabUpdate = () => {
      loadData();
    };
    window.addEventListener("daonq:collab-updated", handleCollabUpdate);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("daonq:collab-updated", handleCollabUpdate);
    };
  }, [loadData]);

  const handleCompleteBacklog = useCallback(
    (item: BacklogItem) => {
      const todayStr = new Date().toISOString().slice(0, 10);
      const updated = backlogs.map((b) =>
        b.id === item.id ? { ...b, status: "completed" as const, completedAt: todayStr } : b
      );
      persistBacklogs(updated);
      toast.success(`'${item.title}' 프로젝트가 완료 처리되어 '끝난 보관함'으로 이동되었습니다.`);
    },
    [backlogs, persistBacklogs]
  );

  const handleRestoreBacklog = useCallback(
    (item: BacklogItem) => {
      const updated = backlogs.map((b) =>
        b.id === item.id ? { ...b, status: "promoted" as const, completedAt: undefined } : b
      );
      persistBacklogs(updated);
      toast.success(`'${item.title}' 프로젝트가 다시 진행 중으로 복원되었습니다.`);
    },
    [backlogs, persistBacklogs]
  );

  const handleDeleteBacklog = useCallback(
    async (id: string) => {
      const ok = await alertModal.confirm(
        "정말 이 백로그 항목을 삭제하시겠습니까?",
        "백로그 삭제"
      );
      if (ok) {
        const updated = backlogs.filter((b) => b.id !== id);
        persistBacklogs(updated, true);
        try {
          await fetch(`/api/ideas?id=${encodeURIComponent(id)}`, { method: "DELETE" });
        } catch {}
      }
    },
    [backlogs, persistBacklogs]
  );

  const handleCardShareAction = useCallback(
    async (
      card: BacklogItem,
      action: "addEmail" | "removeEmail",
      email: string,
      onAdded?: () => void
    ) => {
      const trimmed = email.trim().toLowerCase();
      if (!trimmed) return;
      setIsCardShareBusy(true);
      try {
        const res = await fetch("/api/ideas", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: card._id || card.id,
            fallbackId: card.id,
            action,
            email: trimmed,
            cardData: {
              title: card.title,
              description: card.description,
              status: card.status,
              priority: card.priority,
              tags: card.tags,
              assignee: card.assignee,
              startDate: card.startDate,
              endDate: card.endDate,
              color: card.color,
            },
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error || "공유 처리에 실패했습니다.");
          return;
        }

        const nextEmails: string[] = Array.isArray(data.sharedWithEmails)
          ? data.sharedWithEmails
          : [];
        setBacklogs((prev) =>
          prev.map((b) =>
            b.id === card.id || (card._id && b._id === card._id)
              ? { ...b, sharedWithEmails: nextEmails }
              : b
          )
        );
        if (action === "addEmail") {
          onAdded?.();
          toast.success(`${trimmed} 님에게 이 카드가 즉시 공유되었습니다.`);
        } else {
          toast.info(`${trimmed} 님의 카드 공유가 해제되었습니다.`);
        }
      } catch {
        toast.error("네트워크 오류가 발생했습니다.");
      } finally {
        setIsCardShareBusy(false);
      }
    },
    []
  );

  return {
    backlogs,
    workspaces,
    selectedWorkspaceOwner,
    setSelectedWorkspaceOwner,
    activeWorkspaceOwner,
    activeWorkspaceInfo,
    myCollabRole,
    saveStatus,
    savedTimeStr,
    isCardShareBusy,
    loadData,
    persistBacklogs,
    handleCompleteBacklog,
    handleRestoreBacklog,
    handleDeleteBacklog,
    handleCardShareAction,
  };
}
