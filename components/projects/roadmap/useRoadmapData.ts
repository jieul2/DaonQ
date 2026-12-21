"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { getDaonqStorage } from "@/lib/storage";
import { ProjectRoadmap, BacklogItem } from "@/lib/roadmapTypes";
import { toast } from "@/lib/toast";
import { SaveStatus } from "@/components/common/SaveStatusIndicator";
import { INITIAL_ROADMAP } from "./types";
import { formatLocalDate } from "./timelineUtils";

interface UseRoadmapDataOptions {
  userEmail: string;
  selectedProjectId: string | null;
  onSyncEditDates?: (startDate: string, endDate: string) => void;
}

export function useRoadmapData({
  userEmail,
  selectedProjectId,
  onSyncEditDates,
}: UseRoadmapDataOptions) {
  const [roadmap, setRoadmap] = useState<ProjectRoadmap>(INITIAL_ROADMAP);
  const [backlogList, setBacklogList] = useState<BacklogItem[]>([]);
  const [sharedRoadmapIds, setSharedRoadmapIds] = useState<Set<string>>(new Set());

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [savedTimeStr, setSavedTimeStr] = useState<string>("");

  const markSaved = useCallback(() => {
    const now = new Date();
    setSavedTimeStr(
      `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
    );
    setSaveStatus("saved");
  }, []);

  const refreshBacklogs = useCallback(async () => {
    if (!userEmail) return;
    const backlogCacheKey = `daonq_backlog_items_${userEmail}`;
    try {
      const [ideasRes, roadmapsRes] = await Promise.all([
        fetch("/api/ideas"),
        fetch("/api/roadmap?list=true"),
      ]);

      const mergedMap = new Map<string, BacklogItem>();
      const sharedSet = new Set<string>();

      if (ideasRes.ok) {
        const data = await ideasRes.json();
        if (Array.isArray(data)) {
          for (const item of data as Record<string, unknown>[]) {
            let st: BacklogItem["status"] = "idea";
            if (item.status === "completed") st = "completed";
            else if (item.status === "progress" || item.status === "approved") st = "approved";
            else if (item.status === "promoted") st = "promoted";
            else if (item.status === "review") st = "review";

            const idVal = String(item.id || item._id || "");
            mergedMap.set(idVal, {
              id: idVal,
              _id: item._id ? String(item._id) : undefined,
              title: String(item.title || "무제"),
              description: String(item.description || ""),
              status: st,
              priority: (item.priority as BacklogItem["priority"]) || "medium",
              isPublic: item.isPublic !== undefined ? Boolean(item.isPublic) : false,
              tags: Array.isArray(item.tags) ? (item.tags as string[]) : [],
              assignee: item.assignee ? String(item.assignee) : "",
              promotedToProjectId: item.promotedToProjectId
                ? String(item.promotedToProjectId)
                : st === "promoted"
                ? idVal
                : undefined,
              startDate: item.startDate ? String(item.startDate) : undefined,
              endDate: item.endDate ? String(item.endDate) : undefined,
              color: item.color ? String(item.color) : undefined,
              completedAt: item.completedAt ? String(item.completedAt) : undefined,
              createdAt: item.createdAt ? String(item.createdAt).slice(0, 10) : "2026-11-04",
            });
          }
        }
      }

      if (roadmapsRes.ok) {
        const rmList = await roadmapsRes.json();
        if (Array.isArray(rmList)) {
          for (const rm of rmList as Record<string, unknown>[]) {
            const pid = String(rm.projectId || "");
            if (!pid) continue;
            if (rm.isOwner === false) {
              sharedSet.add(pid);
              if (!mergedMap.has(pid)) {
                mergedMap.set(pid, {
                  id: pid,
                  title: String(rm.name || "공유 로드맵"),
                  description: String(rm.description || ""),
                  status: "promoted",
                  priority: "medium",
                  isPublic: false,
                  tags: [`공유:${String(rm.ownerName || "팀원")}`],
                  promotedToProjectId: pid,
                  startDate: rm.startDate ? String(rm.startDate) : "2026-10-15",
                  endDate: rm.endDate ? String(rm.endDate) : "2026-11-04",
                  createdAt: rm.createdAt ? String(rm.createdAt).slice(0, 10) : "2026-11-04",
                });
              }
            }
          }
        }
      }

      setSharedRoadmapIds(sharedSet);
      const normalized = Array.from(mergedMap.values());
      setBacklogList(normalized);
      if (typeof window !== "undefined") {
        localStorage.setItem(backlogCacheKey, JSON.stringify(normalized));
      }
      return;
    } catch {}

    if (typeof window !== "undefined") {
      const saved = getDaonqStorage(backlogCacheKey);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setTimeout(() => setBacklogList(parsed), 0);
          }
        } catch {}
      }
    }
  }, [userEmail]);

  useEffect(() => {
    const timer = setTimeout(() => {
      refreshBacklogs();
    }, 0);
    const handleCollabUpdate = () => {
      refreshBacklogs();
    };
    window.addEventListener("daonq:collab-updated", handleCollabUpdate);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("daonq:collab-updated", handleCollabUpdate);
    };
  }, [refreshBacklogs]);

  const confirmedProjects = useMemo(() => {
    return backlogList.filter(
      (b) =>
        (b.status === "approved" || b.status === "promoted" || !!b.promotedToProjectId) &&
        b.status !== "completed"
    );
  }, [backlogList]);

  const completedProjects = useMemo(() => {
    return backlogList.filter((b) => b.status === "completed");
  }, [backlogList]);

  const activeProject = useMemo(() => {
    if (backlogList.length === 0) return null;
    if (selectedProjectId) {
      const found = backlogList.find(
        (p) =>
          p.id === selectedProjectId ||
          p._id === selectedProjectId ||
          p.promotedToProjectId === selectedProjectId ||
          (p.title && p.title === selectedProjectId)
      );
      if (found) return found;
    }
    return confirmedProjects[0] || completedProjects[0] || null;
  }, [backlogList, confirmedProjects, completedProjects, selectedProjectId]);

  const persistBacklogList = useCallback(
    async (items: BacklogItem[]) => {
      setBacklogList(items);
      if (typeof window !== "undefined" && userEmail) {
        try {
          localStorage.setItem(`daonq_backlog_items_${userEmail}`, JSON.stringify(items));
        } catch {}
      }

      if (userEmail) {
        try {
          await fetch("/api/ideas", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(items),
          });
        } catch {}
      }
    },
    [userEmail]
  );

  const handleCompleteProject = useCallback(
    (proj: BacklogItem) => {
      const todayStr = formatLocalDate(new Date());
      const updated = backlogList.map((b) =>
        b.id === proj.id ? { ...b, status: "completed" as const, completedAt: todayStr } : b
      );
      persistBacklogList(updated);
      toast.success(`'${proj.title}' 프로젝트가 완료 처리되어 '끝난 보관함'으로 이동되었습니다.`);
    },
    [backlogList, persistBacklogList]
  );

  const handleRestoreProject = useCallback(
    (proj: BacklogItem) => {
      const updated = backlogList.map((b) =>
        b.id === proj.id ? { ...b, status: "promoted" as const, completedAt: undefined } : b
      );
      persistBacklogList(updated);
      toast.success(`'${proj.title}' 프로젝트가 다시 진행 중으로 복원되었습니다.`);
    },
    [backlogList, persistBacklogList]
  );

  // 선택된 프로젝트의 제목/기간으로 로드맵 메타데이터 동기화
  useEffect(() => {
    if (!activeProject) return;
    const timer = setTimeout(() => {
      setRoadmap((prev) => {
        if (prev.id === activeProject.id && prev.name === activeProject.title) return prev;
        return {
          ...prev,
          id: activeProject.id,
          name: activeProject.title,
          description: activeProject.description || prev.description,
          startDate: activeProject.startDate || prev.startDate,
          endDate: activeProject.endDate || prev.endDate,
        };
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [activeProject]);

  const persistRoadmap = useCallback(
    async (updated: ProjectRoadmap) => {
      const projId = activeProject?.id || updated.id || "proj-1";
      const payload = { ...updated, id: projId, projectId: projId };
      setSaveStatus("saving");
      setRoadmap(payload);
      if (typeof window !== "undefined" && userEmail) {
        try {
          localStorage.setItem(`daonq_roadmap_data_${userEmail}_${projId}`, JSON.stringify(payload));
        } catch {}
      }

      if (userEmail) {
        try {
          const res = await fetch("/api/roadmap", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          if (!res.ok) throw new Error("DB 저장 실패");
          markSaved();
        } catch {
          setSaveStatus("error");
        }
      } else {
        markSaved();
      }
    },
    [activeProject?.id, userEmail, markSaved]
  );

  // 프로젝트별 독립 로드맵 로드 (localStorage 캐시 선반영 -> DB 동기화)
  useEffect(() => {
    if (!activeProject?.id) return;
    const projId = activeProject.id;
    const currentProj = activeProject;
    let isMounted = true;

    const localTimer = setTimeout(() => {
      if (typeof window !== "undefined" && isMounted && userEmail) {
        const saved = getDaonqStorage(`daonq_roadmap_data_${userEmail}_${projId}`);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (parsed) setRoadmap(parsed);
          } catch {}
        } else {
          setRoadmap({
            id: projId,
            name: currentProj.title,
            description: currentProj.description || "",
            startDate: currentProj.startDate || "2026-10-15",
            endDate: currentProj.endDate || "2026-11-04",
            createdAt: currentProj.createdAt || "2026-11-04",
            isPublic: false,
            members: [],
            items:
              currentProj.startDate && currentProj.endDate
                ? [
                    {
                      id: `item-${projId}-main`,
                      title: currentProj.title,
                      startDate: currentProj.startDate,
                      endDate: currentProj.endDate,
                      color: currentProj.color || "#0284c7",
                      comments: [],
                    },
                  ]
                : [],
          });
        }
      }
    }, 0);

    async function loadProjectRoadmap() {
      if (userEmail) {
        try {
          const res = await fetch(`/api/roadmap?projectId=${projId}`);
          if (res.ok) {
            const data = await res.json();
            if (data && isMounted) {
              const loaded: ProjectRoadmap = {
                id: projId,
                name: data.name || currentProj.title,
                description: data.description || currentProj.description || "",
                startDate: data.startDate || currentProj.startDate || "2026-10-15",
                endDate: data.endDate || currentProj.endDate || "2026-11-04",
                createdAt: data.createdAt ? String(data.createdAt).slice(0, 10) : "2026-11-04",
                isPublic: data.isPublic !== undefined ? data.isPublic : false,
                members: data.members || [],
                items: data.items || [],
              };
              setRoadmap(loaded);
              onSyncEditDates?.(loaded.startDate, loaded.endDate);
              if (typeof window !== "undefined") {
                localStorage.setItem(
                  `daonq_roadmap_data_${userEmail}_${projId}`,
                  JSON.stringify(loaded)
                );
              }
              markSaved();
              return;
            }
          }
        } catch (e) {
          console.warn("Roadmap DB fetch failed", e);
        }
      }
      if (isMounted) markSaved();
    }

    loadProjectRoadmap();
    return () => {
      isMounted = false;
      clearTimeout(localTimer);
    };
  }, [activeProject, userEmail, markSaved, onSyncEditDates]);

  return {
    roadmap,
    backlogList,
    sharedRoadmapIds,
    confirmedProjects,
    completedProjects,
    activeProject,
    saveStatus,
    savedTimeStr,
    refreshBacklogs,
    persistRoadmap,
    handleCompleteProject,
    handleRestoreProject,
  };
}
