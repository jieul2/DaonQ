"use client";

import { useCallback, useEffect, useState } from "react";
import type { SaveStatus } from "@/components/common/SaveStatusIndicator";
import { getDaonqStorage } from "@/lib/storage";
import { CategoryItem, DEFAULT_CATEGORIES, TaskItem } from "./types";

function formatNowTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

export function useTasksData(userEmail?: string | null) {
  const tasksStorageKey = userEmail ? `daonq_tasks_items_${userEmail}` : "daonq_tasks_items_guest";
  const catsStorageKey = userEmail
    ? `daonq_tasks_categories_${userEmail}`
    : "daonq_tasks_categories_guest";

  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [savedTimeStr, setSavedTimeStr] = useState<string>("");

  useEffect(() => {
    let ignore = false;
    async function loadServerData() {
      if (!userEmail) return;

      if (typeof window !== "undefined") {
        try {
          const cached = getDaonqStorage(tasksStorageKey);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && !ignore) setTasks(parsed);
          } else if (!ignore) {
            setTasks([]);
          }
          const cachedCats = getDaonqStorage(catsStorageKey);
          if (cachedCats) {
            const parsedCats = JSON.parse(cachedCats);
            if (Array.isArray(parsedCats) && parsedCats.length > 0 && !ignore) {
              setCategories(parsedCats);
            }
          } else if (!ignore) {
            setCategories(DEFAULT_CATEGORIES);
          }
        } catch {}
      }

      try {
        const [tasksRes, catsRes] = await Promise.all([
          fetch("/api/tasks"),
          fetch("/api/tasks/categories"),
        ]);
        if (tasksRes.ok && !ignore) {
          const data = await tasksRes.json();
          if (Array.isArray(data)) {
            const mapped: TaskItem[] = data.map(
              (t: {
                _id?: string;
                id?: string;
                categoryId?: string;
                title: string;
                memo?: string;
                dueDate?: string | null;
                completed?: boolean;
                completedAt?: string | null;
                updatedAt?: string;
                createdAt?: string;
              }) => ({
                id: t._id || t.id || `task-${Date.now()}`,
                categoryId: t.categoryId || "cat-today",
                title: t.title,
                memo: t.memo || "",
                dueDate: t.dueDate || null,
                completed: !!t.completed,
                completedAt: t.completed
                  ? t.completedAt
                    ? String(t.completedAt)
                    : t.updatedAt
                    ? String(t.updatedAt)
                    : null
                  : null,
                createdAt: t.createdAt
                  ? String(t.createdAt).slice(0, 10)
                  : new Date().toISOString().slice(0, 10),
              })
            );
            setTasks(mapped);
            if (typeof window !== "undefined") {
              localStorage.setItem(tasksStorageKey, JSON.stringify(mapped));
            }
          }
        }
        if (catsRes.ok && !ignore) {
          const catData = await catsRes.json();
          if (Array.isArray(catData) && catData.length > 0) {
            const mappedCats: CategoryItem[] = catData.map(
              (c: { categoryId?: string; id?: string; name: string }) => ({
                id: c.categoryId || c.id || `cat-${Date.now()}`,
                name: c.name,
              })
            );
            setCategories(mappedCats);
            if (typeof window !== "undefined") {
              localStorage.setItem(catsStorageKey, JSON.stringify(mappedCats));
            }
          }
        }
      } catch (e) {
        console.error("Failed to fetch tasks from server:", e);
      }
    }
    loadServerData();
    return () => {
      ignore = true;
    };
  }, [userEmail, tasksStorageKey, catsStorageKey]);

  const persistTasks = useCallback(
    (newTasks: TaskItem[]) => {
      setTasks(newTasks);
      if (typeof window !== "undefined") {
        localStorage.setItem(tasksStorageKey, JSON.stringify(newTasks));
        window.dispatchEvent(new Event("daonq_tasks_updated"));
      }
      setSaveStatus("saving");

      if (userEmail) {
        fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newTasks),
        })
          .then((res) => {
            if (res.ok) {
              setSavedTimeStr(formatNowTime());
              setSaveStatus("saved");
            } else {
              setSaveStatus("error");
            }
          })
          .catch(() => setSaveStatus("error"));
      } else {
        setSavedTimeStr(formatNowTime());
        setSaveStatus("saved");
      }
    },
    [userEmail, tasksStorageKey]
  );

  const persistCategories = useCallback(
    (newCategories: CategoryItem[]) => {
      setCategories(newCategories);
      if (typeof window !== "undefined") {
        localStorage.setItem(catsStorageKey, JSON.stringify(newCategories));
      }
      setSaveStatus("saving");

      if (userEmail) {
        fetch("/api/tasks/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newCategories),
        })
          .then((res) => {
            if (res.ok) {
              setSavedTimeStr(formatNowTime());
              setSaveStatus("saved");
            } else {
              setSaveStatus("error");
            }
          })
          .catch(() => setSaveStatus("error"));
      } else {
        setSavedTimeStr(formatNowTime());
        setSaveStatus("saved");
      }
    },
    [userEmail, catsStorageKey]
  );

  return {
    categories,
    tasks,
    saveStatus,
    savedTimeStr,
    persistTasks,
    persistCategories,
  };
}
