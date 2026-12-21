"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import {
  DEFAULT_CATEGORIES,
  type CanvasRoom,
  type RoomScopeFilter,
} from "./types";

interface UseCanvasRoomsParams {
  selectedRoomId: string | null;
}

export function useCanvasRooms({ selectedRoomId }: UseCanvasRoomsParams) {
  const router = useRouter();
  const [rooms, setRooms] = useState<CanvasRoom[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [roomScopeFilter, setRoomScopeFilter] = useState<RoomScopeFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("전체");

  const [isRoomMenuOpen, setIsRoomMenuOpen] = useState(false);
  const [isCreateRoomOpen, setIsCreateRoomOpen] = useState(false);
  const [newRoomTitle, setNewRoomTitle] = useState("");
  const [newRoomCategory, setNewRoomCategory] = useState("브레인스토밍");
  const [newRoomDesc, setNewRoomDesc] = useState("");

  useEffect(() => {
    let ignore = false;
    async function fetchCategories() {
      try {
        const res = await fetch("/api/categories?type=canvas");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data.categories) && data.categories.length > 0) {
            const names = data.categories.map((c: { name: string }) => c.name);
            setCategories(["전체", ...names]);
          }
        }
      } catch {
        // Fallback to default categories when category config is unavailable
      }
    }
    fetchCategories();
    return () => {
      ignore = true;
    };
  }, []);

  const loadRooms = useCallback(async () => {
    try {
      const res = await fetch("/api/canvas/rooms");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.rooms)) {
          setRooms(data.rooms);
        }
      }
    } catch (e) {
      console.error("Room fetch error:", e);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    async function fetchRooms() {
      try {
        const res = await fetch("/api/canvas/rooms");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data.rooms)) {
            setRooms(data.rooms);
          }
        }
      } catch (e) {
        console.error("Room fetch error:", e);
      }
    }
    fetchRooms();
    const handleCollabUpdate = () => {
      fetchRooms();
    };
    window.addEventListener("daonq:collab-updated", handleCollabUpdate);
    return () => {
      ignore = true;
      window.removeEventListener("daonq:collab-updated", handleCollabUpdate);
    };
  }, []);

  const handleCreateRoom = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newRoomTitle.trim()) {
        toast.error("회의실 이름을 입력해주세요.");
        return;
      }
      try {
        const res = await fetch("/api/canvas/rooms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: newRoomTitle.trim(),
            category: newRoomCategory,
            description: newRoomDesc.trim(),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          toast.success(`새 회의실 '${data.room.title}'이 개설되었습니다.`);
          setIsCreateRoomOpen(false);
          setNewRoomTitle("");
          setNewRoomDesc("");
          loadRooms();
          router.push(`/canvas?id=${data.room.roomId}`);
        }
      } catch {
        toast.error("회의실 개설 실패");
      }
    },
    [newRoomTitle, newRoomCategory, newRoomDesc, loadRooms, router],
  );

  const handleDeleteRoom = useCallback(
    async (e: React.MouseEvent, roomId: string) => {
      e.stopPropagation();
      const ok = await alertModal.confirm(
        "정말 이 회의실을 삭제하시겠습니까? 안의 모든 메모도 함께 삭제됩니다.",
        "회의실 삭제",
      );
      if (!ok) return;
      try {
        const res = await fetch(
          `/api/canvas/rooms?roomId=${encodeURIComponent(roomId)}`,
          { method: "DELETE" },
        );
        if (res.ok) {
          toast.success("회의실이 삭제되었습니다.");
          loadRooms();
          if (selectedRoomId === roomId) {
            router.push("/canvas");
          }
        } else {
          const err = await res.json();
          toast.error(err.error || "기본 회의실은 삭제할 수 없습니다.");
        }
      } catch {
        toast.error("통신 오류 발생");
      }
    },
    [loadRooms, router, selectedRoomId],
  );

  const openRoom = useCallback(
    (roomId: string, notifyTitle?: string) => {
      setIsRoomMenuOpen(false);
      router.push(`/canvas?id=${roomId}`);
      if (notifyTitle) {
        toast.info(`'${notifyTitle}' 회의실로 이동했습니다.`);
      }
    },
    [router],
  );

  const backToGallery = useCallback(() => {
    setIsRoomMenuOpen(false);
    router.push("/canvas");
  }, [router]);

  const currentRoom = useMemo<CanvasRoom>(() => {
    const targetId = selectedRoomId || "default-room";
    return (
      rooms.find((r) => r.roomId === targetId) || {
        roomId: targetId,
        title: targetId === "default-room" ? "메인 브레인스토밍 룸" : "회의실",
        category: "회의실",
        description: "",
      }
    );
  }, [rooms, selectedRoomId]);

  const filteredRooms = useMemo(() => {
    const normalizedQuery = searchQuery.toLowerCase();
    return rooms.filter((r) => {
      const matchCat = selectedCategory === "전체" || r.category === selectedCategory;
      const matchSearch =
        r.title.toLowerCase().includes(normalizedQuery) ||
        Boolean(r.description && r.description.toLowerCase().includes(normalizedQuery));
      if (!matchCat || !matchSearch) return false;
      if (roomScopeFilter === "mine") return r.isOwner !== false;
      if (roomScopeFilter === "shared") return r.isOwner === false || Boolean(r.isShared);
      return true;
    });
  }, [rooms, selectedCategory, searchQuery, roomScopeFilter]);

  return {
    rooms,
    filteredRooms,
    currentRoom,
    categories,
    roomScopeFilter,
    setRoomScopeFilter,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    isRoomMenuOpen,
    setIsRoomMenuOpen,
    isCreateRoomOpen,
    setIsCreateRoomOpen,
    newRoomTitle,
    setNewRoomTitle,
    newRoomCategory,
    setNewRoomCategory,
    newRoomDesc,
    setNewRoomDesc,
    loadRooms,
    handleCreateRoom,
    handleDeleteRoom,
    openRoom,
    backToGallery,
  };
}
