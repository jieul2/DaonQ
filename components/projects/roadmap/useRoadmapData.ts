"use client";

import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { ProjectRoadmap, BacklogItem, RoadmapItem } from "@/lib/roadmapTypes";
import { toast } from "@/lib/toast";
import { SaveStatus } from "@/components/common/SaveStatusIndicator";
import { RoadmapSummaryMeta } from "./types";
import { formatLocalDate, getDefaultProjectPeriod } from "./timelineUtils";

interface UseRoadmapDataOptions {
  userEmail: string;
  selectedProjectId: string | null;
  onSyncEditDates?: (startDate: string, endDate: string) => void;
}

function buildEmptyRoadmap(project: BacklogItem): ProjectRoadmap {
  const defaults = getDefaultProjectPeriod();
  return {
    id: project.id,
    name: project.title,
    description: project.description || "",
    startDate: project.startDate || defaults.startDate,
    endDate: project.endDate || defaults.endDate,
    createdAt: project.createdAt || formatLocalDate(new Date()),
    isPublic: false,
    members: [],
    items: [],
  };
}

export function useRoadmapData({
  userEmail,
  selectedProjectId,
  onSyncEditDates,
}: UseRoadmapDataOptions) {
  const [backlogList, setBacklogList] = useState<BacklogItem[]>([]);
  const [roadmapMetaMap, setRoadmapMetaMap] = useState<Record<string, RoadmapSummaryMeta>>({});
  const [sharedRoadmapIds, setSharedRoadmapIds] = useState<Set<string>>(new Set());
  const [isLoadingList, setIsLoadingList] = useState(true);

  const [roadmapState, setRoadmapState] = useState<ProjectRoadmap | null>(null);
  const [loadedProjectId, setLoadedProjectId] = useState<string | null>(null);
  const [collabRoleMap, setCollabRoleMap] = useState<Record<string, "owner" | "editor" | "viewer">>({});

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [savedTimeStr, setSavedTimeStr] = useState<string>("");

  const activeRequestIdRef = useRef(0);
  const onSyncEditDatesRef = useRef(onSyncEditDates);
  useEffect(() => {
    onSyncEditDatesRef.current = onSyncEditDates;
  }, [onSyncEditDates]);

  const markSaved = useCallback(() => {
    const now = new Date();
    setSavedTimeStr(
      `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
    );
    setSaveStatus("saved");
  }, []);

  const refreshBacklogs = useCallback(async () => {
    if (!userEmail) {
      setIsLoadingList(false);
      return;
    }
    try {
      const [ideasRes, roadmapsRes] = await Promise.all([
        fetch("/api/ideas"),
        fetch("/api/roadmap?list=true"),
      ]);

      const mergedMap = new Map<string, BacklogItem>();
      const metaRecord: Record<string, RoadmapSummaryMeta> = {};
      const sharedSet = new Set<string>();
      const defaults = getDefaultProjectPeriod();

      if (ideasRes.ok) {
        const data = await ideasRes.json();
        if (Array.isArray(data)) {
          for (const item of data as Record<string, unknown>[]) {
            let st: BacklogItem["status"] = "idea";
            if (item.status === "completed") st = "completed";
            else if (item.status === "progress" || item.status === "approved") st = "approved";
            else if (item.status === "promoted") st = "promoted";
            else if (item.status === "review") st = "review";

            const idVal = String(item.id || item._id || "").trim();
            if (!idVal) continue;

            mergedMap.set(idVal, {
              id: idVal,
              _id: item._id ? String(item._id) : undefined,
              title: String(item.title || "제목 없음"),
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
              completedAt: item.completedAt ? String(item.completedAt).slice(0, 10) : undefined,
              createdAt: item.createdAt
                ? String(item.createdAt).slice(0, 10)
                : formatLocalDate(new Date()),
            });
          }
        }
      }

      if (roadmapsRes.ok) {
        const rmList = await roadmapsRes.json();
        if (Array.isArray(rmList)) {
          for (const rm of rmList as Record<string, unknown>[]) {
            const pid = String(rm.projectId || "").trim();
            if (!pid) continue;

            const isOwner = rm.isOwner !== false;
            const role = (rm.collabRole as "owner" | "editor" | "viewer") || (isOwner ? "owner" : "viewer");
            metaRecord[pid] = {
              itemCount:
                typeof rm.itemCount === "number"
                  ? rm.itemCount
                  : Array.isArray(rm.items)
                  ? rm.items.length
                  : 0,
              startDate: rm.startDate ? String(rm.startDate) : undefined,
              endDate: rm.endDate ? String(rm.endDate) : undefined,
              collabRole: role,
              isOwner,
              isShared: Boolean(rm.isShared),
              ownerName: rm.ownerName ? String(rm.ownerName) : undefined,
              memberCount: typeof rm.memberCount === "number" ? rm.memberCount : 1,
            };

            if (!isOwner) {
              sharedSet.add(pid);
              if (!mergedMap.has(pid)) {
                mergedMap.set(pid, {
                  id: pid,
                  title: String(rm.name || "공유 프로젝트"),
                  description: String(rm.description || ""),
                  status: "promoted",
                  priority: "medium",
                  isPublic: false,
                  tags: [],
                  promotedToProjectId: pid,
                  startDate: rm.startDate ? String(rm.startDate) : defaults.startDate,
                  endDate: rm.endDate ? String(rm.endDate) : defaults.endDate,
                  createdAt: rm.createdAt
                    ? String(rm.createdAt).slice(0, 10)
                    : formatLocalDate(new Date()),
                });
              }
            }
          }
        }
      }

      setSharedRoadmapIds(sharedSet);
      setRoadmapMetaMap(metaRecord);
      setBacklogList(Array.from(mergedMap.values()));
    } catch {
      toast.error("프로젝트 목록을 불러오지 못했습니다.");
    } finally {
      setIsLoadingList(false);
    }
  }, [userEmail]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void refreshBacklogs();
    }, 0);
    const handleCollabUpdate = () => {
      void refreshBacklogs();
    };
    window.addEventListener("daonq:collab-updated", handleCollabUpdate);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("daonq:collab-updated", handleCollabUpdate);
    };
  }, [refreshBacklogs]);

  // 진행 중 프로젝트 (완료 상태 절대 제외)
  const confirmedProjects = useMemo(() => {
    return backlogList.filter(
      (b) =>
        b.status !== "completed" &&
        (b.status === "approved" || b.status === "promoted" || Boolean(b.promotedToProjectId))
    );
  }, [backlogList]);

  // 완료된 프로젝트만 분리
  const completedProjects = useMemo(() => {
    return backlogList.filter((b) => b.status === "completed");
  }, [backlogList]);

  // 로드맵 모달에서 가져올 미완료 백로그 항목만 노출
  const selectableBacklogs = useMemo(() => {
    return backlogList.filter((b) => b.status !== "completed");
  }, [backlogList]);

  // 선택된 프로젝트는 오직 selectedProjectId와 정확히 일치하는 프로젝트만 반환 (다른 프로젝트 fallback 금지!)
  const activeProject = useMemo(() => {
    if (!selectedProjectId) return null;
    return (
      backlogList.find(
        (p) =>
          p.id === selectedProjectId ||
          p._id === selectedProjectId ||
          p.promotedToProjectId === selectedProjectId
      ) || null
    );
  }, [backlogList, selectedProjectId]);

  const activeProjectId = activeProject?.id || null;

  // 선택된 프로젝트 ID와 일치하는 로드맵만 노출 (다른 프로젝트 잔상 원천 차단)
  const roadmap = useMemo(() => {
    if (!activeProjectId || !roadmapState) return null;
    return roadmapState.id === activeProjectId ? roadmapState : null;
  }, [activeProjectId, roadmapState]);

  const isLoadingRoadmap = Boolean(
    selectedProjectId && activeProjectId && loadedProjectId !== activeProjectId
  );

  const myCollabRole: "owner" | "editor" | "viewer" =
    (activeProjectId && (collabRoleMap[activeProjectId] || roadmapMetaMap[activeProjectId]?.collabRole)) ||
    "owner";

  // 선택 프로젝트가 바뀔 때마다 abort/requestId로 격리해 해당 프로젝트만 로드
  useEffect(() => {
    if (!selectedProjectId || !activeProject) return;

    const reqId = ++activeRequestIdRef.current;
    const controller = new AbortController();
    const targetProject = activeProject;
    const emptyBase = buildEmptyRoadmap(targetProject);

    async function fetchRoadmap() {
      try {
        const res = await fetch(
          `/api/roadmap?projectId=${encodeURIComponent(targetProject.id)}`,
          { signal: controller.signal }
        );
        if (reqId !== activeRequestIdRef.current) return;

        if (res.ok) {
          const data = await res.json();
          if (reqId !== activeRequestIdRef.current) return;

          if (data && typeof data === "object") {
            const defaults = getDefaultProjectPeriod();
            const items: RoadmapItem[] = Array.isArray(data.items) ? data.items : [];
            const loaded: ProjectRoadmap = {
              id: targetProject.id,
              name: targetProject.title || data.name || "프로젝트 로드맵",
              description: targetProject.description || data.description || "",
              startDate: data.startDate || targetProject.startDate || defaults.startDate,
              endDate: data.endDate || targetProject.endDate || defaults.endDate,
              createdAt: data.createdAt
                ? String(data.createdAt).slice(0, 10)
                : emptyBase.createdAt,
              isPublic: data.isPublic !== undefined ? Boolean(data.isPublic) : false,
              members: Array.isArray(data.members) ? data.members : [],
              items,
            };
            const role = (data.collabRole as "owner" | "editor" | "viewer") || "owner";
            setRoadmapState(loaded);
            setCollabRoleMap((prev) => ({ ...prev, [targetProject.id]: role }));
            setLoadedProjectId(targetProject.id);
            onSyncEditDatesRef.current?.(loaded.startDate, loaded.endDate);
            markSaved();
            return;
          }
        }
        // DB에 해당 프로젝트 로드맵 문서가 없으면 빈 로드맵 반환
        setRoadmapState(emptyBase);
        setLoadedProjectId(targetProject.id);
        onSyncEditDatesRef.current?.(emptyBase.startDate, emptyBase.endDate);
        markSaved();
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        if (reqId === activeRequestIdRef.current) {
          setRoadmapState(emptyBase);
          setLoadedProjectId(targetProject.id);
          setSaveStatus("error");
          toast.error("로드맵 데이터를 불러오지 못했습니다.");
        }
      }
    }

    void fetchRoadmap();
    return () => {
      controller.abort();
    };
  }, [selectedProjectId, activeProjectId, activeProject, markSaved]);

  const persistRoadmap = useCallback(
    async (updated: ProjectRoadmap) => {
      if (!activeProjectId) return;
      if (myCollabRole === "viewer") {
        toast.error("읽기 전용 로드맵은 수정할 수 없습니다.");
        return;
      }

      const payload: ProjectRoadmap = { ...updated, id: activeProjectId };
      setSaveStatus("saving");
      setRoadmapState(payload);
      setLoadedProjectId(activeProjectId);
      setRoadmapMetaMap((prev) => ({
        ...prev,
        [activeProjectId]: {
          ...prev[activeProjectId],
          itemCount: payload.items.length,
          startDate: payload.startDate,
          endDate: payload.endDate,
        },
      }));

      try {
        const res = await fetch("/api/roadmap", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, projectId: activeProjectId }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => null);
          throw new Error(err?.error || "저장 실패");
        }
        markSaved();
      } catch (err) {
        setSaveStatus("error");
        toast.error(err instanceof Error ? err.message : "로드맵 저장에 실패했습니다.");
      }
    },
    [activeProjectId, myCollabRole, markSaved]
  );

  // 단건 상태/기간 업데이트 (전체 배열 덮어쓰기 대신 PUT /api/ideas 사용)
  const updateProjectMeta = useCallback(
    async (proj: BacklogItem, patch: Partial<BacklogItem>): Promise<boolean> => {
      const updatedItem: BacklogItem = { ...proj, ...patch };
      setBacklogList((prev) => prev.map((b) => (b.id === proj.id ? updatedItem : b)));

      try {
        const res = await fetch("/api/ideas", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: proj.id,
            _id: proj._id,
            title: updatedItem.title,
            description: updatedItem.description,
            status: updatedItem.status,
            priority: updatedItem.priority,
            tags: updatedItem.tags,
            isPublic: updatedItem.isPublic,
            assignee: updatedItem.assignee,
            promotedToProjectId: updatedItem.promotedToProjectId || proj.id,
            startDate: updatedItem.startDate,
            endDate: updatedItem.endDate,
            color: updatedItem.color,
          }),
        });
        if (!res.ok) throw new Error("업데이트 실패");
        return true;
      } catch {
        // 실패 시 롤백
        setBacklogList((prev) => prev.map((b) => (b.id === proj.id ? proj : b)));
        toast.error("프로젝트 정보를 저장하지 못했습니다.");
        return false;
      }
    },
    []
  );

  const handleCompleteProject = useCallback(
    async (proj: BacklogItem) => {
      const todayStr = formatLocalDate(new Date());
      const ok = await updateProjectMeta(proj, { status: "completed", completedAt: todayStr });
      if (ok) {
        toast.success(`'${proj.title}'을 완료 보관함으로 이동했습니다.`);
      }
    },
    [updateProjectMeta]
  );

  const handleRestoreProject = useCallback(
    async (proj: BacklogItem) => {
      const ok = await updateProjectMeta(proj, { status: "promoted", completedAt: undefined });
      if (ok) {
        toast.success(`'${proj.title}'을 진행 중으로 복원했습니다.`);
      }
    },
    [updateProjectMeta]
  );

  const handleCreateProject = useCallback(
    async (input: {
      title: string;
      description: string;
      startDate: string;
      endDate: string;
      color: string;
    }): Promise<BacklogItem | null> => {
      const id = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      try {
        const res = await fetch("/api/ideas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id,
            title: input.title,
            description: input.description,
            status: "promoted",
            priority: "medium",
            tags: [],
            isPublic: false,
            promotedToProjectId: id,
            startDate: input.startDate,
            endDate: input.endDate,
            color: input.color,
          }),
        });
        if (!res.ok) throw new Error("생성 실패");
        const createdItem: BacklogItem = {
          id,
          title: input.title,
          description: input.description,
          status: "promoted",
          priority: "medium",
          isPublic: false,
          tags: [],
          promotedToProjectId: id,
          startDate: input.startDate,
          endDate: input.endDate,
          color: input.color,
          createdAt: formatLocalDate(new Date()),
        };
        setBacklogList((prev) => [createdItem, ...prev]);
        toast.success("새 프로젝트를 생성했습니다.");
        return createdItem;
      } catch {
        toast.error("프로젝트 생성에 실패했습니다.");
        return null;
      }
    },
    []
  );

  return {
    roadmap,
    isLoadingList,
    isLoadingRoadmap,
    myCollabRole,
    backlogList: selectableBacklogs,
    roadmapMetaMap,
    sharedRoadmapIds,
    confirmedProjects,
    completedProjects,
    activeProject,
    saveStatus,
    savedTimeStr,
    refreshBacklogs,
    persistRoadmap,
    updateProjectMeta,
    handleCompleteProject,
    handleRestoreProject,
    handleCreateProject,
  };
}
