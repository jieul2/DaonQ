"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { alertModal } from "@/lib/alert";
import { toast } from "@/lib/toast";
import { MindmapGallery } from "./workspace/MindmapGallery";
import { MindmapWorkspace } from "./workspace/MindmapWorkspace";
import { CreateMindmapModal } from "./workspace/modals/CreateMindmapModal";
import { DEFAULT_STARTER_NODES, MindmapItem, MindmapNode } from "./workspace/types";
import {
  createStarterMapNodes,
  getNodesForItem,
  normalizeMindmapItem,
} from "./workspace/utils";

export type { MindmapItem, MindmapNode } from "./workspace/types";

export function MindmapView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryId = searchParams.get("id");
  const { data: session } = useSession();

  const [mindmaps, setMindmaps] = useState<MindmapItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateMapModalOpen, setIsCreateMapModalOpen] = useState(false);
  const [newMapTitleInput, setNewMapTitleInput] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadMindmaps() {
      if (!session?.user?.email) return;
      try {
        const res = await fetch("/api/mindmap");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setMindmaps(data.map(normalizeMindmapItem));
          }
        }
      } catch (err) {
        console.warn("Mindmap fetch error:", err);
      }
    }

    loadMindmaps();
    return () => {
      ignore = true;
    };
  }, [session?.user?.email]);

  const handleMapCreated = useCallback(
    (createdId: string, item: MindmapItem) => {
      setMindmaps((prev) => [item, ...prev.filter((m) => m.id !== createdId)]);
      router.push(`/mindmap?id=${createdId}`);
    },
    [router]
  );

  const handleMapUpdated = useCallback(
    (updatedId: string, updatedNodes: MindmapNode[], title: string) => {
      const root = updatedNodes.find((n) => n.isRoot) || updatedNodes[0];
      const branches = updatedNodes.filter((n) => !n.isRoot).map((n) => n.label);
      setMindmaps((prev) =>
        prev.map((item) =>
          item.id === updatedId || item._id === updatedId
            ? {
                ...item,
                title,
                rootNode: root ? root.label : title,
                nodeCount: updatedNodes.length,
                branches,
                nodes: updatedNodes,
                lastEdited: new Date().toISOString().slice(0, 10),
              }
            : item
        )
      );
    },
    []
  );

  const handleSelectMindmap = useCallback(
    (item: MindmapItem) => {
      router.push(`/mindmap?id=${item.id}`);
    },
    [router]
  );

  const handleBackToList = useCallback(() => {
    router.push("/mindmap");
  }, [router]);

  const handleDeleteMindmap = useCallback(
    async (e: React.MouseEvent, mapId: string) => {
      e.stopPropagation();
      const confirmed = await alertModal.confirm({
        title: "마인드맵 삭제",
        message: "정말 이 마인드맵을 삭제하시겠습니까?",
        confirmText: "삭제",
        cancelText: "취소",
        isDestructive: true,
      });
      if (!confirmed) return;

      try {
        const res = await fetch(`/api/mindmap?id=${encodeURIComponent(mapId)}`, {
          method: "DELETE",
        });
        if (res.ok) {
          toast.success("마인드맵이 삭제되었습니다.");
          setMindmaps((prev) => prev.filter((m) => m.id !== mapId));
          if (queryId === mapId) {
            router.push("/mindmap");
          }
        } else {
          toast.error("마인드맵 삭제에 실패했습니다.");
        }
      } catch {
        toast.error("통신 오류가 발생했습니다.");
      }
    },
    [queryId, router]
  );

  const handleCreateNewMapSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const title = newMapTitleInput.trim();
      if (!title) {
        toast.error("마인드맵 제목을 입력해주세요.");
        return;
      }

      const initialNodes = createStarterMapNodes(title);
      const branches = initialNodes.filter((n) => !n.isRoot).map((n) => n.label);
      const payload = {
        id: "",
        _id: "",
        title,
        rootNode: title,
        nodeCount: initialNodes.length,
        branches,
        nodes: initialNodes,
      };

      setIsCreateMapModalOpen(false);
      setNewMapTitleInput("");

      if (!session?.user?.email) {
        toast.error("로그인 후 마인드맵을 생성할 수 있습니다.");
        return;
      }

      try {
        const res = await fetch("/api/mindmap", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          const resData = await res.json();
          const createdId = resData.data?._id || resData.data?.id;
          if (createdId) {
            const newItem: MindmapItem = {
              id: createdId,
              _id: createdId,
              title,
              rootNode: title,
              nodeCount: initialNodes.length,
              branches,
              nodes: initialNodes,
              lastEdited: new Date().toISOString().slice(0, 10),
            };
            toast.success(`'${title}' 마인드맵이 개설되었습니다.`);
            handleMapCreated(createdId, newItem);
            return;
          }
        }
        toast.error("마인드맵 생성에 실패했습니다.");
      } catch {
        toast.error("통신 오류가 발생했습니다.");
      }
    },
    [newMapTitleInput, session?.user?.email, handleMapCreated]
  );

  const activeItem = queryId
    ? mindmaps.find((m) => m.id === queryId || m._id === queryId) || null
    : null;

  return (
    <>
      {!queryId ? (
        <MindmapGallery
          mindmaps={mindmaps}
          searchQuery={searchQuery}
          onChangeSearchQuery={setSearchQuery}
          onOpenCreateModal={() => setIsCreateMapModalOpen(true)}
          onSelectMindmap={handleSelectMindmap}
          onDeleteMindmap={handleDeleteMindmap}
        />
      ) : (
        <MindmapWorkspace
          key={activeItem ? `loaded-${activeItem.id}` : `pending-${queryId}`}
          initialMapId={activeItem?.id || queryId}
          mapTitle={activeItem?.title || "새 마인드맵"}
          initialNodes={activeItem ? getNodesForItem(activeItem) : DEFAULT_STARTER_NODES}
          userEmail={session?.user?.email}
          onBackToList={handleBackToList}
          onOpenCreateModal={() => setIsCreateMapModalOpen(true)}
          onMapCreated={handleMapCreated}
          onMapUpdated={handleMapUpdated}
        />
      )}

      <CreateMindmapModal
        isOpen={isCreateMapModalOpen}
        titleInput={newMapTitleInput}
        onChangeTitle={setNewMapTitleInput}
        onClose={() => setIsCreateMapModalOpen(false)}
        onSubmit={handleCreateNewMapSubmit}
      />
    </>
  );
}
