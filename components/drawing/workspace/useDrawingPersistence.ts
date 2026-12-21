"use client";

import { useState, useEffect, useRef, useCallback, RefObject, MouseEvent } from "react";
import { SaveStatus } from "@/components/common/SaveStatusIndicator";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { BgPattern, DrawElement, SavedDrawingMeta } from "../types";
import { getDrawingStorageKey } from "./canvasRenderer";
import { saveDrawingToTodayDiary } from "./canvasExport";

interface UseDrawingPersistenceOptions {
  mounted: boolean;
  userEmail?: string | null;
  queryId: string | null;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  router: { push: (href: string) => void };
}

export function useDrawingPersistence({
  mounted,
  userEmail,
  queryId,
  canvasRef,
  router,
}: UseDrawingPersistenceOptions) {
  const [savedList, setSavedList] = useState<SavedDrawingMeta[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const currentIdRef = useRef<string | null>(null);

  const [title, setTitle] = useState("새로운 스케치");
  const [tempTitle, setTempTitle] = useState("새로운 스케치");
  const [isEditingTitle, setIsEditingTitle] = useState(false);

  const [elements, setElements] = useState<DrawElement[]>([]);
  const [undoStack, setUndoStack] = useState<DrawElement[][]>([]);
  const [redoStack, setRedoStack] = useState<DrawElement[][]>([]);
  const [bgPattern, setBgPattern] = useState<BgPattern>("blank");

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [savedTimeStr, setSavedTimeStr] = useState("최신");
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isSavingCard, setIsSavingCard] = useState(false);
  const [isAddingToDiary, setIsAddingToDiary] = useState(false);

  const setActiveId = useCallback((id: string | null) => {
    currentIdRef.current = id;
    setCurrentId(id);
  }, []);

  const fetchDrawingList = useCallback(async () => {
    if (!userEmail) return [];
    try {
      const res = await fetch("/api/drawing");
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list)) {
          setSavedList(list);
          return list;
        }
      }
    } catch (e) {
      console.error("Failed to load drawings:", e);
    }
    return [];
  }, [userEmail]);

  useEffect(() => {
    if (!mounted || !userEmail) return;
    let cancelled = false;
    fetch("/api/drawing")
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (!cancelled && Array.isArray(list)) {
          setSavedList(list);
        }
      })
      .catch((e) => {
        console.error("Failed to load drawings:", e);
      });
    return () => {
      cancelled = true;
    };
  }, [mounted, userEmail]);

  useEffect(() => {
    if (!mounted || !queryId) return;

    let cancelled = false;

    if (queryId === "new") {
      Promise.resolve().then(() => {
        if (cancelled) return;
        setActiveId(null);
        setTitle("새로운 스케치");
        setTempTitle("새로운 스케치");
        setElements([]);
        setUndoStack([]);
        setRedoStack([]);
        setBgPattern("blank");
      });
      return () => {
        cancelled = true;
      };
    }

    if (currentIdRef.current === queryId) {
      return;
    }

    async function loadDrawing(id: string) {
      try {
        const res = await fetch(`/api/drawing?id=${id}`);
        if (res.ok && !cancelled) {
          const doc = await res.json();
          setActiveId(doc._id);
          setTitle(doc.title || "새로운 스케치");
          setTempTitle(doc.title || "새로운 스케치");
          setElements(Array.isArray(doc.elements) ? doc.elements : []);
          setBgPattern(doc.backgroundPattern || "blank");
          setUndoStack([]);
          setRedoStack([]);
        }
      } catch (e) {
        console.error("Failed to load drawing:", e);
      }
    }

    loadDrawing(queryId);
    return () => {
      cancelled = true;
    };
  }, [mounted, queryId, setActiveId]);

  const triggerAutoSave = useCallback(
    (newElements: DrawElement[], currentTitle: string, currentPattern: BgPattern) => {
      setSaveStatus("saving");

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }

      const targetId = currentIdRef.current;

      saveTimerRef.current = setTimeout(async () => {
        try {
          const canvas = canvasRef.current;
          const thumbnail = canvas ? canvas.toDataURL("image/png", 0.3) : "";

          const storageKey = getDrawingStorageKey(userEmail);
          localStorage.setItem(
            storageKey,
            JSON.stringify({
              id: targetId,
              title: currentTitle,
              elements: newElements,
              backgroundPattern: currentPattern,
              thumbnail,
              updatedAt: new Date().toISOString(),
            })
          );

          if (userEmail) {
            const res = await fetch("/api/drawing", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                id: targetId || undefined,
                title: currentTitle,
                elements: newElements,
                backgroundPattern: currentPattern,
                thumbnail,
              }),
            });

            if (res.ok) {
              const data = await res.json();
              if (data?.drawing?._id && !currentIdRef.current) {
                setActiveId(data.drawing._id);
              }
            }
          }

          const now = new Date();
          const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(
            now.getMinutes()
          ).padStart(2, "0")}`;
          setSavedTimeStr(timeStr);
          setSaveStatus("saved");
        } catch {
          setSaveStatus("error");
        }
      }, 500);
    },
    [canvasRef, userEmail, setActiveId]
  );

  const commitElement = useCallback(
    (newEl: DrawElement) => {
      setUndoStack((prev) => [...prev, elements]);
      setRedoStack([]);
      const nextElements = [...elements, newEl];
      setElements(nextElements);
      triggerAutoSave(nextElements, title, bgPattern);
    },
    [elements, title, bgPattern, triggerAutoSave]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((stack) => stack.slice(0, stack.length - 1));
    setRedoStack((stack) => [...stack, elements]);
    setElements(prev);
    triggerAutoSave(prev, title, bgPattern);
  }, [undoStack, elements, title, bgPattern, triggerAutoSave]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((stack) => stack.slice(0, stack.length - 1));
    setUndoStack((stack) => [...stack, elements]);
    setElements(next);
    triggerAutoSave(next, title, bgPattern);
  }, [redoStack, elements, title, bgPattern, triggerAutoSave]);

  const handleClearCanvas = useCallback(async () => {
    if (elements.length === 0) return;
    const confirmed = await alertModal.confirm({
      title: "캔버스 초기화",
      message: "캔버스의 모든 그림을 지우시겠습니까? (되돌리기로 복원 가능)",
      confirmText: "초기화",
      cancelText: "취소",
      isDestructive: true,
    });
    if (confirmed) {
      setUndoStack((prev) => [...prev, elements]);
      setRedoStack([]);
      setElements([]);
      triggerAutoSave([], title, bgPattern);
      toast.success("캔버스를 전체 초기화했습니다.");
    }
  }, [elements, title, bgPattern, triggerAutoSave]);

  const handleDeleteSavedDrawing = useCallback(
    async (e: MouseEvent, id: string) => {
      e.stopPropagation();
      const confirmed = await alertModal.confirm({
        title: "스케치 삭제",
        message: "이 스케치를 보관함에서 영구 삭제하시겠습니까?",
        confirmText: "삭제",
        cancelText: "취소",
        isDestructive: true,
      });
      if (!confirmed) return;
      try {
        const res = await fetch(`/api/drawing?id=${id}`, { method: "DELETE" });
        if (res.ok) {
          setSavedList((list) => list.filter((i) => i._id !== id));
          if (currentIdRef.current === id || queryId === id) {
            setActiveId(null);
            router.push("/drawing");
          }
          toast.success("스케치가 삭제되었습니다.");
        }
      } catch {
        toast.error("삭제 실패");
      }
    },
    [queryId, router, setActiveId]
  );

  const handleSaveAsNewCard = useCallback(async () => {
    if (!userEmail) {
      toast.warning("계정에 카드로 보관하려면 로그인이 필요합니다.");
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    setIsSavingCard(true);
    try {
      const thumbnail = canvas.toDataURL("image/png", 0.5);
      const res = await fetch("/api/drawing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || "새로운 스케치",
          elements,
          backgroundPattern: bgPattern,
          thumbnail,
        }),
      });

      if (!res.ok) throw new Error("카드 저장에 실패했습니다.");
      const data = await res.json();
      const newDrawing = data.drawing;

      if (newDrawing?._id) {
        setActiveId(newDrawing._id);
        const storageKey = getDrawingStorageKey(userEmail);
        localStorage.setItem(
          storageKey,
          JSON.stringify({
            id: newDrawing._id,
            title: newDrawing.title,
            elements: newDrawing.elements,
            backgroundPattern: newDrawing.backgroundPattern,
            thumbnail,
            updatedAt: new Date().toISOString(),
          })
        );

        setSavedList((prev) => [
          {
            _id: newDrawing._id,
            title: newDrawing.title,
            thumbnail,
            backgroundPattern: newDrawing.backgroundPattern,
            elementCount: newDrawing.elements?.length || 0,
            updatedAt: new Date().toISOString(),
          },
          ...prev.filter((i) => i._id !== newDrawing._id),
        ]);

        toast.success(`'${newDrawing.title}' 카드로 보관함에 저장되었습니다.`);
        router.push(`/drawing?id=${newDrawing._id}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "카드 저장 실패");
    } finally {
      setIsSavingCard(false);
    }
  }, [userEmail, canvasRef, title, elements, bgPattern, setActiveId, router]);

  const handleAddToTodayDiary = useCallback(
    async (customTitle?: string, customThumbnail?: string) => {
      if (!userEmail) {
        toast.warning("일기에 그림을 추가하려면 로그인이 필요합니다.");
        return;
      }

      const canvas = canvasRef.current;
      if (!canvas && !customThumbnail) return;

      setIsAddingToDiary(true);
      try {
        const resData = await saveDrawingToTodayDiary({
          canvas,
          title,
          customTitle,
          customThumbnail,
        });
        toast.success(
          resData.isNewDiary
            ? "오늘 일기가 생성되고 스케치가 등록되었습니다."
            : "오늘 일기에 스케치가 성공적으로 추가되었습니다."
        );
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "일기 추가 중 오류가 발생했습니다.");
      } finally {
        setIsAddingToDiary(false);
      }
    },
    [userEmail, canvasRef, title]
  );

  const handleTitleSave = useCallback(() => {
    const resolved = tempTitle.trim() || "무제 스케치";
    setTitle(resolved);
    setIsEditingTitle(false);
    triggerAutoSave(elements, resolved, bgPattern);
  }, [tempTitle, elements, bgPattern, triggerAutoSave]);

  const handleSelectBgPattern = useCallback(
    (pattern: BgPattern) => {
      setBgPattern(pattern);
      triggerAutoSave(elements, title, pattern);
    },
    [elements, title, triggerAutoSave]
  );

  return {
    savedList,
    fetchDrawingList,
    currentId,
    title,
    tempTitle,
    setTempTitle,
    isEditingTitle,
    setIsEditingTitle,
    elements,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    bgPattern,
    saveStatus,
    savedTimeStr,
    isSavingCard,
    isAddingToDiary,
    commitElement,
    handleUndo,
    handleRedo,
    handleClearCanvas,
    handleDeleteSavedDrawing,
    handleSaveAsNewCard,
    handleAddToTodayDiary,
    handleTitleSave,
    handleSelectBgPattern,
  };
}
