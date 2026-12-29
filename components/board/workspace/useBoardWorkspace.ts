"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCategoryParam = searchParams.get("category");
  const postIdParam = searchParams.get("id");
  const isWriteParam = searchParams.get("write") === "1";
  const editIdParam = searchParams.get("edit");
  const { data: session } = useSession();
  const userEmail = session?.user?.email;
  const isAdmin = session?.user?.role === "admin";

  const [posts, setPosts] = useState<PostData[]>([]);
  const [categories, setCategories] = useState<string[]>(BOARD_DEFAULT_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState(initialCategoryParam || "전체");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState<"latest" | "popular">("latest");
  const [isLoading, setIsLoading] = useState(true);

  const [detailPost, setDetailPost] = useState<PostData | null>(null);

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
      const searchParam = searchQuery.trim()
        ? `&search=${encodeURIComponent(searchQuery.trim())}`
        : "";
      const res = await fetch(`/api/board?limit=100&sort=${sortOption}${catParam}${searchParam}`);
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
        const res = await fetch(`/api/board?limit=100&sort=${sortOption}${catParam}`);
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

  const targetDetailId = postIdParam || editIdParam;
  useEffect(() => {
    if (!targetDetailId) return;
    let ignore = false;
    async function fetchDetail() {
      try {
        const res = await fetch(`/api/board/${targetDetailId}`);
        if (res.ok && !ignore) {
          const data = await res.json();
          if (data.post) {
            setDetailPost(data.post);
            setPosts((prev) =>
              prev.some((p) => p._id === data.post._id)
                ? prev.map((p) => (p._id === data.post._id ? data.post : p))
                : prev
            );
          }
        }
      } catch {}
    }
    fetchDetail();
    return () => {
      ignore = true;
    };
  }, [targetDetailId]);

  const activePost = useMemo(() => {
    if (!targetDetailId) return null;
    if (detailPost && detailPost._id === targetDetailId) return detailPost;
    return posts.find((p) => p._id === targetDetailId) || null;
  }, [targetDetailId, detailPost, posts]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadPosts();
  };

  const handleOpenCreate = () => {
    router.push("/board?write=1");
  };

  const handleOpenEdit = (post: PostData) => {
    setDetailPost(post);
    router.push(`/board?edit=${encodeURIComponent(post._id)}`);
  };

  const handleCancelEdit = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else if (editIdParam) {
      router.push(`/board?id=${encodeURIComponent(editIdParam)}`);
    } else {
      router.push("/board");
    }
  };

  const handleBackToList = () => {
    router.push("/board");
  };

  const handlePostSaved = (savedPost: PostData, isEdit: boolean) => {
    if (isEdit) {
      setPosts((prev) => prev.map((p) => (p._id === savedPost._id ? savedPost : p)));
    } else {
      setPosts((prev) => [savedPost, ...prev]);
    }
    setDetailPost(savedPost);
    router.replace(`/board?id=${encodeURIComponent(savedPost._id)}`);
  };

  const handleDeletePost = async (post: PostData) => {
    const confirmed = await alertModal.confirm({
      title: "게시글 삭제",
      message: `'${post.title}' 게시글을 삭제하시겠습니까?`,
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
        if (postIdParam === post._id) {
          router.push("/board");
        }
        toast.success("게시글을 삭제했습니다.");
      } else {
        toast.error(data.error || "삭제 실패");
      }
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    }
  };

  const handleOpenDetail = (post: PostData) => {
    setDetailPost(post);
    router.push(`/board?id=${encodeURIComponent(post._id)}`);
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
        setDetailPost((prev) =>
          prev && prev._id === postId ? { ...prev, likes: data.likes } : prev
        );
        setPosts((prev) =>
          prev.map((p) => (p._id === postId ? { ...p, likes: data.likes } : p))
        );
      }
    } catch {
      toast.error("오류가 발생했습니다.");
    }
  };

  const handleCommentsUpdated = (postId: string, comments: CommentData[]) => {
    setDetailPost((prev) => (prev && prev._id === postId ? { ...prev, comments } : prev));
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
          description: "다온큐 커뮤니티 게시판에서 등록된 일정입니다.",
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
    postIdParam,
    isWriteParam,
    editIdParam,
    posts,
    categories,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    sortOption,
    setSortOption,
    isLoading,
    activePost,
    boardMenuState,
    openContextMenu,
    closeContextMenu,
    handleSearchSubmit,
    handleOpenCreate,
    handleOpenEdit,
    handleCancelEdit,
    handleBackToList,
    handlePostSaved,
    handleDeletePost,
    handleOpenDetail,
    handleToggleLike,
    handleCommentsUpdated,
    handleAddToCalendar,
    canManage,
  };
}
