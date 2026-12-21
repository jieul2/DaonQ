"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import {
  BOARD_DEFAULT_CATEGORIES,
  type CommentData,
  type PostData,
} from "../types";

export function useBoardWorkspace() {
  const searchParams = useSearchParams();
  const initialCategoryParam = searchParams.get("category");
  const { data: session } = useSession();
  const userEmail = session?.user?.email;
  const isAdmin = session?.user?.role === "admin";

  const [posts, setPosts] = useState<PostData[]>([]);
  const [categories, setCategories] = useState<string[]>(BOARD_DEFAULT_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState(initialCategoryParam || "전체");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState<"latest" | "popular">("latest");
  const [isLoading, setIsLoading] = useState(true);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<PostData | null>(null);
  const [selectedPost, setSelectedPost] = useState<PostData | null>(null);

  const {
    menuState: boardMenuState,
    openContextMenu,
    closeContextMenu,
  } = useContextMenu<PostData | null>();

  useEffect(() => {
    let ignore = false;
    async function fetchCategories() {
      try {
        const res = await fetch("/api/categories?type=board");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data.categories) && data.categories.length > 0) {
            const names = data.categories.map((c: { name: string }) => c.name);
            setCategories(Array.from(new Set(["전체", "공지", ...names])));
          }
        }
      } catch {}
    }
    fetchCategories();
    return () => {
      ignore = true;
    };
  }, []);

  const loadPosts = async () => {
    try {
      const catParam =
        selectedCategory !== "전체" ? `&category=${encodeURIComponent(selectedCategory)}` : "";
      const searchParam = searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : "";
      const res = await fetch(`/api/board?sort=${sortOption}${catParam}${searchParam}`);
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const catParam =
          selectedCategory !== "전체" ? `&category=${encodeURIComponent(selectedCategory)}` : "";
        const res = await fetch(`/api/board?sort=${sortOption}${catParam}`);
        if (res.ok && !ignore) {
          const data = await res.json();
          setPosts(data.posts || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [selectedCategory, sortOption]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadPosts();
  };

  const handleOpenCreate = () => {
    setEditingPost(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (post: PostData) => {
    setSelectedPost(null);
    setEditingPost(post);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingPost(null);
  };

  const handleCloseDetail = () => {
    setSelectedPost(null);
  };

  const handlePostSaved = (savedPost: PostData, isEdit: boolean) => {
    if (isEdit) {
      setPosts((prev) => prev.map((p) => (p._id === savedPost._id ? savedPost : p)));
      setSelectedPost(savedPost);
    } else {
      loadPosts();
    }
  };

  const handleDeletePost = async (post: PostData) => {
    const confirmed = await alertModal.confirm({
      title: "게시글 삭제",
      message: `'${post.title}' 게시글을 영구 삭제하시겠습니까?`,
      confirmText: "삭제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/board/${post._id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p._id !== post._id));
        if (selectedPost?._id === post._id) {
          setSelectedPost(null);
        }
        toast.success("게시글이 삭제되었습니다.");
      } else {
        toast.error(data.error || "삭제 실패");
      }
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    }
  };

  const handleOpenDetail = async (post: PostData) => {
    setSelectedPost(post);
    try {
      const res = await fetch(`/api/board/${post._id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedPost(data.post);
        setPosts((prev) => prev.map((p) => (p._id === post._id ? data.post : p)));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleLike = async (postId: string) => {
    if (!userEmail) {
      toast.info("로그인이 필요합니다.");
      return;
    }

    try {
      const res = await fetch(`/api/board/${postId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_like" }),
      });

      if (res.ok) {
        const data = await res.json();
        if (selectedPost && selectedPost._id === postId) {
          setSelectedPost({ ...selectedPost, likes: data.likes });
        }
        setPosts((prev) =>
          prev.map((p) => (p._id === postId ? { ...p, likes: data.likes } : p))
        );
      }
    } catch {
      toast.error("오류가 발생했습니다.");
    }
  };

  const handleCommentsUpdated = (postId: string, comments: CommentData[]) => {
    setSelectedPost((prev) => (prev && prev._id === postId ? { ...prev, comments } : prev));
    setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, comments } : p)));
  };

  const handleAddToCalendar = async (dateStr: string, title: string) => {
    if (!userEmail) {
      toast.info("로그인이 필요합니다.");
      return;
    }

    try {
      const startDate = new Date(dateStr);
      startDate.setHours(9, 0, 0, 0);
      const endDate = new Date(dateStr);
      endDate.setHours(18, 0, 0, 0);

      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `[커뮤니티] ${title}`,
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          category: "exam",
          description: "다온큐 커뮤니티 게시판에서 등록된 스터디/시험 일정입니다.",
        }),
      });

      if (res.ok) {
        toast.success(`'${dateStr}' 일정이 개인 캘린더에 등록되었습니다.`);
      } else {
        toast.error("캘린더 일정 등록 실패");
      }
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    }
  };

  const canManage = (post: PostData) =>
    Boolean(userEmail && (post.authorEmail === userEmail || isAdmin));

  return {
    userEmail,
    isAdmin,
    posts,
    categories,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    sortOption,
    setSortOption,
    isLoading,
    isFormOpen,
    editingPost,
    selectedPost,
    boardMenuState,
    openContextMenu,
    closeContextMenu,
    handleSearchSubmit,
    handleOpenCreate,
    handleOpenEdit,
    handleCloseForm,
    handleCloseDetail,
    handlePostSaved,
    handleDeletePost,
    handleOpenDetail,
    handleToggleLike,
    handleCommentsUpdated,
    handleAddToCalendar,
    canManage,
  };
}
