"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  MessageSquareText,
  Search,
  Plus,
  ThumbsUp,
  Eye,
  MessageCircle,
  Calendar,
  Megaphone,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { stripMarkdown } from "@/lib/markdown";
import {
  ContextMenu,
  type ContextMenuHeader,
  type ContextMenuSection,
} from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import {
  BOARD_DEFAULT_CATEGORIES,
  type CommentData,
  type PostData,
} from "./types";
import { BoardPostFormModal } from "./modals/BoardPostFormModal";
import { BoardPostDetailModal } from "./modals/BoardPostDetailModal";

export function BoardView() {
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

  return (
    <div className="w-full space-y-4">
      {/* 1. 상단 플랫 헤더 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="min-w-0 flex-1 w-full">
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <h1 className="ui-page-title text-on-surface break-keep">커뮤니티 광장</h1>
            <span className="ui-badge px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-bold shrink-0">
              COMMUNITY
            </span>
          </div>
          <p className="ui-page-subtitle block mt-0.5 break-keep text-xs sm:text-sm text-on-surface-variant line-clamp-2 md:line-clamp-none">
            자유로운 소통과 토론, 질문과 정보 공유, 프로젝트 동료 모집까지 폭넓은 이야기를 나누세요. (마크다운 지원)
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start md:self-auto">
          <Link
            href="/calendar"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container hover:bg-surface-container-high border border-outline-variant text-on-surface font-medium ui-button transition-colors cursor-pointer text-xs"
          >
            <Calendar size={13} className="text-primary" />
            <span>캘린더 보기</span>
          </Link>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary font-medium ui-button hover:opacity-90 transition-all cursor-pointer text-xs"
          >
            <Plus size={13} />
            <span>글쓰기</span>
          </button>
        </div>
      </div>

      {/* 2. 카테고리 & 검색 필터 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-surface-container-lowest border border-outline-variant rounded-xl p-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap py-1 max-w-full w-full md:w-auto md:flex-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors shrink-0 whitespace-nowrap ${
                selectedCategory === cat
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:flex-initial">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="게시판 검색..."
              className="w-full sm:w-48 pl-8 pr-3 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-on-surface outline-hidden focus:border-primary"
            />
          </form>

          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value as "latest" | "popular")}
            className="px-2.5 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-on-surface outline-hidden cursor-pointer shrink-0"
          >
            <option value="latest">최신순</option>
            <option value="popular">조회순</option>
          </select>
        </div>
      </div>

      {/* 3. 게시글 목록 */}
      <div onContextMenu={(e) => openContextMenu(e, null)} className="space-y-2.5">
        {isLoading ? (
          <div className="p-12 text-center bg-surface-container-lowest border border-outline-variant rounded-xl">
            <span className="ui-caption text-on-surface-variant">게시글을 불러오는 중...</span>
          </div>
        ) : posts.length === 0 ? (
          <div className="p-12 text-center bg-surface-container-lowest border border-outline-variant rounded-xl space-y-2">
            <MessageSquareText size={28} className="mx-auto text-on-surface-variant/40" />
            <p className="ui-body text-on-surface">등록된 게시글이 없습니다.</p>
            <p className="ui-caption text-on-surface-variant">첫 번째 글을 작성하여 스터디원들과 소통해보세요.</p>
          </div>
        ) : (
          posts.map((post) => {
            const hasLiked = userEmail && post.likes?.includes(userEmail);

            return (
              <div
                key={post._id}
                onClick={() => handleOpenDetail(post)}
                onContextMenu={(e) => openContextMenu(e, post)}
                className="p-4 bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant hover:border-primary/50 rounded-xl transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`ui-badge px-2 py-0.5 rounded font-bold flex items-center gap-1 shrink-0 ${
                        post.category === "공지"
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                          : "bg-surface-container text-primary"
                      }`}
                    >
                      {post.category === "공지" && <Megaphone size={11} />}
                      {post.category}
                    </span>
                    <h3 className="ui-card-title text-on-surface group-hover:text-primary transition-colors truncate">
                      {post.title}
                    </h3>
                    {post.linkedCalendarDate && (
                      <span className="ui-badge px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center gap-1 shrink-0">
                        <Calendar size={10} />
                        {post.linkedCalendarDate}
                      </span>
                    )}
                  </div>

                  <p className="ui-caption text-on-surface-variant line-clamp-1">
                    {stripMarkdown(post.content)}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-on-surface-variant pt-1">
                    <span className="font-semibold text-on-surface">{post.authorName}</span>
                    <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                    {Array.isArray(post.tags) && post.tags.length > 0 && (
                      <div className="flex items-center gap-1">
                        {post.tags.slice(0, 3).map((tg) => (
                          <span key={tg} className="text-primary font-mono">
                            #{tg}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 반응 메타 및 작성자 빠른 액션 */}
                <div className="flex items-center gap-3 text-xs text-on-surface-variant shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-outline-variant">
                  <span className="flex items-center gap-1">
                    <Eye size={13} />
                    {post.views}
                  </span>
                  <span className={`flex items-center gap-1 ${hasLiked ? "text-primary font-bold" : ""}`}>
                    <ThumbsUp size={13} />
                    {post.likes?.length || 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageCircle size={13} />
                    {post.comments?.length || 0}
                  </span>
                  {canManage(post) && (
                    <div
                      className="flex items-center gap-1 pl-2 border-l border-outline-variant"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(post)}
                        className="p-1 rounded hover:bg-surface-container text-on-surface-variant hover:text-primary cursor-pointer transition-colors"
                        title="게시글 수정"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post)}
                        className="p-1 rounded hover:bg-destructive/10 text-on-surface-variant hover:text-destructive cursor-pointer transition-colors"
                        title="게시글 삭제"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 글쓰기 / 수정 모달 */}
      {isFormOpen && (
        <BoardPostFormModal
          key={editingPost?._id || "new"}
          isOpen={isFormOpen}
          editingPost={editingPost}
          categories={categories}
          isAdmin={isAdmin}
          onClose={() => {
            setIsFormOpen(false);
            setEditingPost(null);
          }}
          onSaved={handlePostSaved}
        />
      )}

      {/* 상세 뷰어 모달 */}
      <BoardPostDetailModal
        post={selectedPost}
        userEmail={userEmail}
        isAdmin={isAdmin}
        onClose={() => setSelectedPost(null)}
        onEdit={handleOpenEdit}
        onDelete={handleDeletePost}
        onToggleLike={handleToggleLike}
        onAddToCalendar={handleAddToCalendar}
        onCommentsUpdated={handleCommentsUpdated}
      />

      <ContextMenu
        isOpen={Boolean(boardMenuState)}
        x={boardMenuState?.x ?? 0}
        y={boardMenuState?.y ?? 0}
        onClose={closeContextMenu}
        header={
          boardMenuState?.data
            ? ({
                title: boardMenuState.data.title,
                badge: boardMenuState.data.category,
                subtitle: `작성자: ${boardMenuState.data.authorName}`,
                metaChips: [
                  { label: "조회", value: String(boardMenuState.data.views) },
                  { label: "좋아요", value: String(boardMenuState.data.likes?.length || 0) },
                  { label: "댓글", value: String(boardMenuState.data.comments?.length || 0) },
                ],
              } satisfies ContextMenuHeader)
            : ({
                title: "커뮤니티 광장",
                badge: selectedCategory,
              } satisfies ContextMenuHeader)
        }
        sections={
          (boardMenuState?.data
            ? [
                {
                  id: "post-actions",
                  items: [
                    {
                      id: "open-post",
                      label: "게시글 상세 보기",
                      icon: <Eye size={14} className="text-primary" />,
                      variant: "primary",
                      onClick: () => handleOpenDetail(boardMenuState.data!),
                    },
                    {
                      id: "like-post",
                      label:
                        userEmail && boardMenuState.data.likes?.includes(userEmail)
                          ? "좋아요 취소"
                          : "좋아요 누르기",
                      icon: <ThumbsUp size={14} className="text-sky-500" />,
                      onClick: () => handleToggleLike(boardMenuState.data!._id),
                    },
                    {
                      id: "write-new-post",
                      label: "새 게시글 작성",
                      icon: <Plus size={14} />,
                      onClick: handleOpenCreate,
                    },
                  ],
                },
                ...(canManage(boardMenuState.data)
                  ? [
                      {
                        id: "post-manage",
                        items: [
                          {
                            id: "edit-post",
                            label: "게시글 수정",
                            icon: <Pencil size={14} className="text-primary" />,
                            onClick: () => handleOpenEdit(boardMenuState.data!),
                          },
                          {
                            id: "delete-post",
                            label: "게시글 삭제",
                            icon: <Trash2 size={14} />,
                            variant: "danger" as const,
                            onClick: () => handleDeletePost(boardMenuState.data!),
                          },
                        ],
                      },
                    ]
                  : []),
              ]
            : [
                {
                  id: "board-actions",
                  items: [
                    {
                      id: "write-new-post-empty",
                      label: "새 게시글 작성하기",
                      icon: <Plus size={14} className="text-primary" />,
                      variant: "primary",
                      onClick: handleOpenCreate,
                    },
                  ],
                },
              ]) satisfies ContextMenuSection[]
        }
      />
    </div>
  );
}
