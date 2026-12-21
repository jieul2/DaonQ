"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { getDaonqStorage } from "@/lib/storage";
import { getLocalDateKey } from "@/components/calendar/calendarTypes";
import { toast } from "@/lib/toast";
import type { DashboardTaskItem, StoredTaskItem } from "./types";

export function useDashboardTasks(userEmail: string | null | undefined, todayKey: string) {
  const [tasks, setTasks] = useState<DashboardTaskItem[]>([]);
  const [newTaskInput, setNewTaskInput] = useState("");

  // 계정별 할일 독립 격리 저장소 키
  const tasksStorageKey = userEmail ? `daonq_tasks_items_${userEmail}` : "daonq_tasks_items_guest";
  const dashTasksStorageKey = userEmail
    ? `daonq_dashboard_tasks_${userEmail}`
    : "daonq_dashboard_tasks_guest";

  const persistTasks = useCallback(
    (newTasks: DashboardTaskItem[]) => {
      // 중복 ID 방어 제거
      const uniqueTasks = Array.from(new Map(newTasks.map((t) => [t.id, t])).values());
      setTasks(uniqueTasks);

      if (typeof window !== "undefined") {
        localStorage.setItem(dashTasksStorageKey, JSON.stringify(uniqueTasks));
        try {
          const savedTasks = getDaonqStorage(tasksStorageKey);
          const allTasks: StoredTaskItem[] = savedTasks ? JSON.parse(savedTasks) : [];

          // 오늘 카테고리가 아닌 다른 할일 보존
          const otherCategoryTasks = allTasks.filter(
            (at) => at.categoryId && at.categoryId !== "cat-today"
          );

          // uniqueTasks를 StoredTaskItem으로 정규화 (완료 일시 보존)
          const todayStoredItems: StoredTaskItem[] = uniqueTasks.map((nt) => {
            const existing = allTasks.find((at) => at.id === nt.id);
            return {
              id: nt.id,
              categoryId: "cat-today",
              title: nt.text,
              memo: existing?.memo || "",
              dueDate: existing?.dueDate || null,
              completed: nt.done,
              completedAt: nt.done
                ? nt.completedAt || existing?.completedAt || new Date().toISOString()
                : null,
              createdAt: existing?.createdAt || new Date().toISOString().slice(0, 10),
            };
          });

          const combined = [...otherCategoryTasks, ...todayStoredItems];
          localStorage.setItem(tasksStorageKey, JSON.stringify(combined));
        } catch {}
        window.dispatchEvent(new Event("daonq_tasks_updated"));
      }
    },
    [dashTasksStorageKey, tasksStorageKey]
  );

  // 외부(할일 페이지 등)에서 할일 변경 시 대시보드도 즉시 반영
  useEffect(() => {
    const handleSyncTasks = () => {
      if (typeof window !== "undefined") {
        const savedTasks = getDaonqStorage(tasksStorageKey);
        if (savedTasks) {
          try {
            const parsed = JSON.parse(savedTasks);
            if (Array.isArray(parsed)) {
              const todayItems: DashboardTaskItem[] = parsed
                .filter((t: StoredTaskItem) => t.categoryId === "cat-today" || !t.categoryId)
                .map((t: StoredTaskItem) => ({
                  id: t.id,
                  text: t.title || t.text || "",
                  done: !!t.completed,
                  completedAt: t.completed ? t.completedAt || t.updatedAt || null : null,
                }));
              const unique = Array.from(new Map(todayItems.map((t) => [t.id, t])).values());
              setTasks(unique);
            }
          } catch {}
        }
      }
    };
    window.addEventListener("daonq_tasks_updated", handleSyncTasks);
    window.addEventListener("storage", handleSyncTasks);
    return () => {
      window.removeEventListener("daonq_tasks_updated", handleSyncTasks);
      window.removeEventListener("storage", handleSyncTasks);
    };
  }, [tasksStorageKey]);

  // 마운트 후 로컬스토리지 및 DB에서 할일 목록 로드
  useEffect(() => {
    let ignore = false;

    // 1단계: 로컬스토리지에서 비동기 로드 (하이드레이션 불일치 및 cascading render 방지)
    const timer = setTimeout(() => {
      if (typeof window !== "undefined" && !ignore) {
        const savedTasks = getDaonqStorage(tasksStorageKey);
        if (savedTasks) {
          try {
            const parsed = JSON.parse(savedTasks);
            if (Array.isArray(parsed) && !ignore) {
              const todayItems: DashboardTaskItem[] = parsed
                .filter((t: StoredTaskItem) => t.categoryId === "cat-today" || !t.categoryId)
                .map((t: StoredTaskItem) => ({
                  id: t.id,
                  text: t.title || t.text || "",
                  done: !!t.completed,
                  completedAt: t.completed ? t.completedAt || t.updatedAt || null : null,
                }));
              const unique = Array.from(new Map(todayItems.map((t) => [t.id, t])).values());
              setTasks(unique);
            }
          } catch {}
        } else {
          const savedDash = localStorage.getItem(dashTasksStorageKey);
          if (savedDash) {
            try {
              const parsed = JSON.parse(savedDash);
              if (Array.isArray(parsed) && !ignore) {
                const unique = Array.from(
                  new Map((parsed as DashboardTaskItem[]).map((t) => [t.id, t])).values()
                );
                setTasks(unique);
              }
            } catch {}
          }
        }
      }
    }, 0);

    // 2단계: DB에서 최신 데이터 조회 및 동기화
    async function fetchDbTasks() {
      try {
        const res = await fetch("/api/tasks");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data)) {
            const now = new Date();
            const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
            const todayItems: DashboardTaskItem[] = data
              .filter(
                (t: Record<string, unknown>) =>
                  t.categoryId === "cat-today" || t.dueDate === todayStr || !t.categoryId
              )
              .map((t: Record<string, unknown>) => {
                const done = Boolean(t.completed);
                return {
                  id: String(t._id || t.id),
                  text: String(t.title || ""),
                  done,
                  completedAt: done
                    ? t.completedAt
                      ? String(t.completedAt)
                      : t.updatedAt
                        ? String(t.updatedAt)
                        : null
                    : null,
                };
              });
            const unique = Array.from(new Map(todayItems.map((t) => [t.id, t])).values());
            setTasks(unique);
          }
        }
      } catch {}
    }
    fetchDbTasks();

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [dashTasksStorageKey, tasksStorageKey]);

  const handleAddTask = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const text = newTaskInput.trim();
      if (!text) return;

      const tempId = `t-${Date.now()}`;
      const optimisticTasks = [...tasks, { id: tempId, text, done: false }];
      persistTasks(optimisticTasks);
      setNewTaskInput("");

      try {
        const res = await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: text,
            categoryId: "cat-today",
            completed: false,
          }),
        });
        if (res.ok) {
          const result = await res.json();
          const createdTask = result.data || result;
          const realId = createdTask._id || createdTask.id;
          if (realId) {
            const realIdStr = String(realId);
            setTasks((prev) => prev.map((t) => (t.id === tempId ? { ...t, id: realIdStr } : t)));
            if (typeof window !== "undefined") {
              try {
                const saved = localStorage.getItem(tasksStorageKey);
                if (saved) {
                  const parsed: StoredTaskItem[] = JSON.parse(saved);
                  const updatedAll = parsed.map((item) =>
                    item.id === tempId ? { ...item, id: realIdStr } : item
                  );
                  localStorage.setItem(tasksStorageKey, JSON.stringify(updatedAll));
                }
                const savedDash = getDaonqStorage(dashTasksStorageKey);
                if (savedDash) {
                  const parsedDash = JSON.parse(savedDash);
                  const updatedDash = parsedDash.map((t: { id: string }) =>
                    t.id === tempId ? { ...t, id: realIdStr } : t
                  );
                  localStorage.setItem(dashTasksStorageKey, JSON.stringify(updatedDash));
                }
              } catch {}
              window.dispatchEvent(new Event("daonq_tasks_updated"));
            }
          }
          toast.success("할일이 DB에 저장되었습니다.");
        }
      } catch {
        // 오프라인이거나 에러 시 로컬 저장 유지
      }
    },
    [dashTasksStorageKey, newTaskInput, persistTasks, tasks, tasksStorageKey]
  );

  const handleToggleTask = useCallback(
    async (id: string) => {
      const target = tasks.find((t) => t.id === id);
      if (!target) return;
      const nextDone = !target.done;
      const nextCompletedAt = nextDone ? new Date().toISOString() : null;

      const updated = tasks.map((t) =>
        t.id === id ? { ...t, done: nextDone, completedAt: nextCompletedAt } : t
      );
      persistTasks(updated);

      try {
        await fetch("/api/tasks", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id,
            completed: nextDone,
            completedAt: nextCompletedAt,
          }),
        });
      } catch {}
    },
    [persistTasks, tasks]
  );

  // 대시보드 '오늘 할일' 필터링: 미완료 항목 전부 + 오늘(로컬 날짜 기준) 완료된 항목만 표시
  const visibleDashboardTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (!t.done) return true;
      if (!t.completedAt) return false;
      return getLocalDateKey(t.completedAt) === todayKey;
    });
  }, [tasks, todayKey]);

  const archivedDoneCount = tasks.length - visibleDashboardTasks.length;
  const taskCount = visibleDashboardTasks.length;
  const completedCount = visibleDashboardTasks.filter((t) => t.done).length;
  const completionRate = taskCount > 0 ? Math.round((completedCount / taskCount) * 100) : 0;

  return {
    visibleDashboardTasks,
    archivedDoneCount,
    taskCount,
    completionRate,
    newTaskInput,
    setNewTaskInput,
    handleAddTask,
    handleToggleTask,
  };
}
