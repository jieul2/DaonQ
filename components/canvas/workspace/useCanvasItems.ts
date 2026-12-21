"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { SaveStatus } from "@/components/common/SaveStatusIndicator";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import type { CanvasItemData, CanvasViewportState } from "./types";

interface UseCanvasItemsParams {
  roomId: string | null;
  userName: string;
}

const DEFAULT_VIEWPORT: CanvasViewportState = {
  panOffset: { x: 0, y: 0 },
  zoomLevel: 1,
};

export function useCanvasItems({ roomId, userName }: UseCanvasItemsParams) {
  const activeRoomId = roomId || "default-room";
  const [items, setItems] = useState<CanvasItemData[]>([]);
  const [canEditRoom, setCanEditRoom] = useState(true);
  const [selectedColor, setSelectedColor] = useState("yellow");
  const [activeSticker, setActiveSticker] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [savedTimeStr, setSavedTimeStr] = useState("");

  const itemsRef = useRef<CanvasItemData[]>(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const markSaved = useCallback(() => {
    const now = new Date();
    setSavedTimeStr(
      `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
    );
    setSaveStatus("saved");
  }, []);

  useEffect(() => {
    if (!roomId) return;
    let ignore = false;
    async function loadCanvas() {
      try {
        const res = await fetch(`/api/canvas?boardId=${encodeURIComponent(roomId || "")}`);
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data.items)) {
            setItems(data.items);
            setCanEditRoom(data.canEdit !== false);
            markSaved();
          }
        }
      } catch (err) {
        console.error("Canvas load error:", err);
      }
    }
    loadCanvas();
    const syncTimer = setInterval(loadCanvas, 6000);
    return () => {
      ignore = true;
      clearInterval(syncTimer);
    };
  }, [roomId, markSaved]);

  const handleAddSticky = useCallback(
    async (viewport: CanvasViewportState = DEFAULT_VIEWPORT) => {
      setSaveStatus("saving");
      const newItemPayload = {
        boardId: activeRoomId,
        type: "sticky",
        x:
          Math.max(40, Math.round((140 - viewport.panOffset.x) / viewport.zoomLevel)) +
          Math.floor(Math.random() * 80),
        y:
          Math.max(40, Math.round((120 - viewport.panOffset.y) / viewport.zoomLevel)) +
          Math.floor(Math.random() * 60),
        width: 220,
        height: 190,
        color: selectedColor,
        content: "",
        authorName: userName,
        stickers: [],
        votes: 0,
      };

      try {
        const res = await fetch("/api/canvas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newItemPayload),
        });
        if (res.ok) {
          const data = await res.json();
          setItems((prev) => [...prev, data.item]);
          markSaved();
          toast.success("새 포스트잇 메모지가 부착되었습니다.");
        }
      } catch {
        toast.error("포스트잇 생성에 실패했습니다.");
        setSaveStatus("error");
      }
    },
    [activeRoomId, selectedColor, userName, markSaved],
  );

  const handleAddMeetingCard = useCallback(
    async (viewport: CanvasViewportState = DEFAULT_VIEWPORT) => {
      setSaveStatus("saving");
      const newCardPayload = {
        boardId: activeRoomId,
        type: "meeting_card",
        x:
          Math.max(40, Math.round((160 - viewport.panOffset.x) / viewport.zoomLevel)) +
          Math.floor(Math.random() * 60),
        y:
          Math.max(40, Math.round((140 - viewport.panOffset.y) / viewport.zoomLevel)) +
          Math.floor(Math.random() * 50),
        width: 260,
        height: 160,
        color: "blue",
        content: "오늘의 주요 회의 안건 또는 결정사항",
        authorName: userName,
        meetingStatus: "todo",
        stickers: [],
        votes: 0,
      };

      try {
        const res = await fetch("/api/canvas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newCardPayload),
        });
        if (res.ok) {
          const data = await res.json();
          setItems((prev) => [...prev, data.item]);
          markSaved();
          toast.success("회의 안건 카드가 추가되었습니다.");
        }
      } catch {
        toast.error("안건 카드 생성 실패");
        setSaveStatus("error");
      }
    },
    [activeRoomId, userName, markSaved],
  );

  const handleUpdateContent = useCallback(
    async (id: string, newContent: string) => {
      setItems((prev) =>
        prev.map((it) => (it._id === id ? { ...it, content: newContent } : it)),
      );
      setSaveStatus("saving");
      try {
        await fetch("/api/canvas", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, content: newContent }),
        });
        markSaved();
      } catch {
        setSaveStatus("error");
      }
    },
    [markSaved],
  );

  const handleDeleteItem = useCallback(
    async (id: string) => {
      setItems((prev) => prev.filter((it) => it._id !== id));
      setSaveStatus("saving");
      try {
        await fetch(`/api/canvas?id=${id}`, { method: "DELETE" });
        markSaved();
        toast.info("아이템이 삭제되었습니다.");
      } catch {
        setSaveStatus("error");
      }
    },
    [markSaved],
  );

  const handleVote = useCallback(
    async (id: string) => {
      const target = itemsRef.current.find((it) => it._id === id);
      if (!target) return;
      const newVotes = (target.votes || 0) + 1;

      setItems((prev) =>
        prev.map((it) => (it._id === id ? { ...it, votes: newVotes } : it)),
      );
      setSaveStatus("saving");
      try {
        await fetch("/api/canvas", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, votes: newVotes }),
        });
        markSaved();
      } catch {
        setSaveStatus("error");
      }
    },
    [markSaved],
  );

  const handleAddStickerToItem = useCallback(
    async (id: string, sticker: string) => {
      const target = itemsRef.current.find((it) => it._id === id);
      if (!target) return;
      const newStickers = [...(target.stickers || []), sticker];

      setItems((prev) =>
        prev.map((it) => (it._id === id ? { ...it, stickers: newStickers } : it)),
      );
      setSaveStatus("saving");
      try {
        await fetch("/api/canvas", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, stickers: newStickers }),
        });
        markSaved();
        toast.success(`${sticker} 스티커를 부착했습니다.`);
      } catch {
        setSaveStatus("error");
      }
    },
    [markSaved],
  );

  const handleSetMeetingStatus = useCallback(
    async (id: string, nextStatus: "todo" | "in_progress" | "done") => {
      setItems((prev) =>
        prev.map((it) => (it._id === id ? { ...it, meetingStatus: nextStatus } : it)),
      );
      setSaveStatus("saving");
      try {
        await fetch("/api/canvas", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, meetingStatus: nextStatus }),
        });
        markSaved();
      } catch {
        setSaveStatus("error");
      }
    },
    [markSaved],
  );

  const handleToggleMeetingStatus = useCallback(
    async (id: string) => {
      const target = itemsRef.current.find((it) => it._id === id);
      if (!target) return;
      const nextStatus =
        target.meetingStatus === "todo"
          ? "in_progress"
          : target.meetingStatus === "in_progress"
          ? "done"
          : "todo";
      await handleSetMeetingStatus(id, nextStatus);
    },
    [handleSetMeetingStatus],
  );

  const handleClearBoard = useCallback(async () => {
    const ok = await alertModal.confirm(
      "캔버스의 모든 포스트잇과 회의 카드를 비우시겠습니까?",
      "캔버스 초기화",
    );
    if (!ok) return;
    setItems([]);
    setSaveStatus("saving");
    try {
      await fetch(`/api/canvas?boardId=${encodeURIComponent(activeRoomId)}&clearAll=true`, {
        method: "DELETE",
      });
      markSaved();
      toast.info("캔버스가 초기화되었습니다.");
    } catch {
      setSaveStatus("error");
    }
  }, [activeRoomId, markSaved]);

  const handleAutoLayout = useCallback(
    async (onResetView?: () => void) => {
      const currentItems = itemsRef.current;
      if (currentItems.length === 0) return;
      const COLS = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(currentItems.length))));
      const GAP_X = 280;
      const GAP_Y = 250;
      const START_X = 80;
      const START_Y = 80;

      const updated = currentItems.map((it, idx) => {
        const col = idx % COLS;
        const row = Math.floor(idx / COLS);
        return {
          ...it,
          x: START_X + col * GAP_X,
          y: START_Y + row * GAP_Y,
        };
      });

      setItems(updated);
      onResetView?.();
      toast.success("캔버스 아이템이 자동 정렬되었습니다.");

      setSaveStatus("saving");
      try {
        await Promise.all(
          updated.map((it) =>
            fetch("/api/canvas", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id: it._id, x: it.x, y: it.y }),
            }),
          ),
        );
        markSaved();
      } catch {
        setSaveStatus("error");
      }
    },
    [markSaved],
  );

  const handleDuplicateItem = useCallback(
    async (item: CanvasItemData) => {
      setSaveStatus("saving");
      try {
        const res = await fetch("/api/canvas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            boardId: activeRoomId,
            type: item.type,
            x: item.x + 30,
            y: item.y + 30,
            width: item.width,
            height: item.height,
            color: item.color,
            content: item.content,
            authorName: userName,
            stickers: item.stickers || [],
            votes: 0,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setItems((prev) => [...prev, data.item]);
          markSaved();
          toast.success("아이템이 복제되었습니다.");
        }
      } catch {
        setSaveStatus("error");
      }
    },
    [activeRoomId, userName, markSaved],
  );

  const handleChangeItemColor = useCallback(
    async (id: string, color: string) => {
      setItems((prev) => prev.map((it) => (it._id === id ? { ...it, color } : it)));
      setSaveStatus("saving");
      try {
        await fetch("/api/canvas", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, color }),
        });
        markSaved();
      } catch {
        setSaveStatus("error");
      }
    },
    [markSaved],
  );

  const handlePersistPosition = useCallback(
    async (id: string, x: number, y: number) => {
      setSaveStatus("saving");
      try {
        await fetch("/api/canvas", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, x, y }),
        });
        markSaved();
      } catch {
        setSaveStatus("error");
      }
    },
    [markSaved],
  );

  return {
    items,
    setItems,
    canEditRoom,
    selectedColor,
    setSelectedColor,
    activeSticker,
    setActiveSticker,
    saveStatus,
    savedTimeStr,
    handleAddSticky,
    handleAddMeetingCard,
    handleUpdateContent,
    handleDeleteItem,
    handleVote,
    handleAddStickerToItem,
    handleSetMeetingStatus,
    handleToggleMeetingStatus,
    handleClearBoard,
    handleAutoLayout,
    handleDuplicateItem,
    handleChangeItemColor,
    handlePersistPosition,
  };
}
