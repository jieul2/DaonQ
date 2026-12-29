"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Eye, Pencil, Plus, Search, ThumbsUp, Trash2, X } from "lucide-react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { PageHeader } from "@/components/common/PageHeader";
import {
  ContextMenu,
  type ContextMenuHeader,
  type ContextMenuSection,
} from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { BLOG_DEFAULT_CATEGORIES, type BlogPostItem } from "./types";
import { BlogFeedList } from "./BlogFeedList";
import { BlogArticleReader } from "./BlogArticleReader";
import { BlogArticleEditor } from "./BlogArticleEditor";

export function BlogView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const articleIdParam = searchParams.get("id");
  const isWriteParam = searchParams.get("write") === "1";
  const editIdParam = searchParams.get("edit");
  const { data: session } = useSession();
  const userEmail = session?.user?.email;
  const isAdmin = session?.user?.role === "admin";

  const [articles, setArticles] = useState<BlogPostItem[]>([]);
  const [categories, setCategories] = useState<string[]>(BLOG_DEFAULT_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState("전체");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const [detailArticle, setDetailArticle] = useState<BlogPostItem | null>(null);

  const {
    menuState: blogMenuState,
    openContextMenu,
    closeContextMenu,
  } = useContextMenu<BlogPostItem | null>();

  useEffect(() => {
    let ignore = false;
    async function fetchCategories() {
      try {
        const res = await fetch("/api/categories?type=blog");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data.categories) && data.categories.length > 0) {
            const names = data.categories.map((c: { name: string }) => c.name);
            setCategories(["전체", ...names]);
          }
        }
      } catch {}
    }
    fetchCategories();
    return () => {
      ignore = true;
    };
  }, []);

  const loadArticles = async (categoryOverride?: string, searchOverride?: string) => {
    const cat = categoryOverride ?? selectedCategory;
    const sq = searchOverride ?? searchQuery;
    try {
      const catParam = cat !== "전체" ? `&category=${encodeURIComponent(cat)}` : "";
      const searchParam = sq.trim() ? `&search=${encodeURIComponent(sq.trim())}` : "";
      const res = await fetch(`/api/blog?limit=100${catParam}${searchParam}`);
      if (res.ok) {
        const data = await res.json();
        setArticles(data.posts || []);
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
        const res = await fetch(`/api/blog?limit=100${catParam}`);
        if (res.ok && !ignore) {
          const data = await res.json();
          setArticles(data.posts || []);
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
  }, [selectedCategory]);

  // URL ?id= 또는 ?edit= 진입 시 해당 글 상세 조회
  const targetDetailId = articleIdParam || editIdParam;
  useEffect(() => {
    if (!targetDetailId) return;
    let ignore = false;
    async function fetchDetail() {
      try {
        const res = await fetch(`/api/blog/${targetDetailId}`);
        if (res.ok && !ignore) {
          const data = await res.json();
          if (data.post) {
            setDetailArticle(data.post);
            setArticles((prev) =>
              prev.some((a) => a._id === data.post._id)
                ? prev.map((a) => (a._id === data.post._id ? data.post : a))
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

  const activeArticle = useMemo(() => {
    if (!targetDetailId) return null;
    if (detailArticle && detailArticle._id === targetDetailId) return detailArticle;
    return articles.find((a) => a._id === targetDetailId) || null;
  }, [targetDetailId, detailArticle, articles]);

  const { prevArticle, nextArticle } = useMemo(() => {
    if (!activeArticle) return { prevArticle: null, nextArticle: null };
    const idx = articles.findIndex((a) => a._id === activeArticle._id);
    if (idx === -1) return { prevArticle: null, nextArticle: null };
    return {
      prevArticle: idx > 0 ? articles[idx - 1] : null,
      nextArticle: idx < articles.length - 1 ? articles[idx + 1] : null,
    };
  }, [activeArticle, articles]);

  const canManage = (article: BlogPostItem) =>
    Boolean(userEmail && (article.authorEmail === userEmail || isAdmin));

  const handleOpenArticle = (post: BlogPostItem) => {
    setDetailArticle(post);
    router.push(`/blog?id=${encodeURIComponent(post._id)}`);
  };

  const handleBackToList = () => {
    router.push("/blog");
  };

  const handleOpenCreate = () => {
    router.push("/blog?write=1");
  };

  const handleOpenEdit = (article: BlogPostItem) => {
    setDetailArticle(article);
    router.push(`/blog?edit=${encodeURIComponent(article._id)}`);
  };

  const handleCancelEdit = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else if (editIdParam) {
      router.push(`/blog?id=${encodeURIComponent(editIdParam)}`);
    } else {
      router.push("/blog");
    }
  };

  const handleSaved = (savedArticle: BlogPostItem, isEdit: boolean) => {
    if (isEdit) {
      setArticles((prev) => prev.map((a) => (a._id === savedArticle._id ? savedArticle : a)));
    } else {
      setArticles((prev) => [savedArticle, ...prev]);
    }
    setDetailArticle(savedArticle);
    router.replace(`/blog?id=${encodeURIComponent(savedArticle._id)}`);
  };

  const handleDeleteArticle = async (article: BlogPostItem) => {
    const confirmed = await alertModal.confirm({
      title: "아티클 삭제",
      message: `'${article.title}' 아티클을 삭제하시겠습니까?`,
      confirmText: "삭제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/blog/${article._id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        setArticles((prev) => prev.filter((a) => a._id !== article._id));
        if (articleIdParam === article._id) {
          router.push("/blog");
        }
        toast.success("아티클을 삭제했습니다.");
      } else {
        toast.error(data.error || "삭제 실패");
      }
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    }
  };

  const handleToggleLike = async (postId: string) => {
    if (!userEmail) {
      toast.info("로그인이 필요합니다.");
      return;
    }

    try {
      const res = await fetch(`/api/blog/${postId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_like" }),
      });

      if (res.ok) {
        const data = await res.json();
        setDetailArticle((prev) =>
          prev && prev._id === postId ? { ...prev, likes: data.likes } : prev
        );
        setArticles((prev) =>
          prev.map((a) => (a._id === postId ? { ...a, likes: data.likes } : a))
        );
      }
    } catch {
      toast.error("오류가 발생했습니다.");
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadArticles();
  };

  const handleTagClick = (tag: string) => {
    setSearchQuery(tag);
    loadArticles(selectedCategory, tag);
  };

  // 1. 전체화면 글쓰기 / 수정 모드 (URL ?write=1 또는 ?edit=...)
  if (isWriteParam) {
    return (
      <BlogArticleEditor
        key="new"
        editingArticle={null}
        categories={categories}
        onCancel={handleCancelEdit}
        onSaved={handleSaved}
      />
    );
  }

  if (editIdParam) {
    if (!activeArticle) {
      return (
        <div className="w-full py-16 text-center text-xs text-on-surface-variant">
          글 정보를 불러오는 중...
        </div>
      );
    }
    return (
      <BlogArticleEditor
        key={activeArticle._id}
        editingArticle={activeArticle}
        categories={categories}
        onCancel={handleCancelEdit}
        onSaved={handleSaved}
      />
    );
  }

  // 2. 전체화면 아티클 리더 모드 (?id=...)
  if (articleIdParam && activeArticle) {
    return (
      <BlogArticleReader
        article={activeArticle}
        userEmail={userEmail}
        canManage={canManage(activeArticle)}
        prevArticle={prevArticle}
        nextArticle={nextArticle}
        onBack={handleBackToList}
        onSelectArticle={handleOpenArticle}
        onEdit={handleOpenEdit}
        onDelete={handleDeleteArticle}
        onToggleLike={handleToggleLike}
      />
    );
  }

  // 3. 피드 목록 모드
  return (
    <div className="w-full space-y-4 pb-12">
      <PageHeader
        title="테크 블로그"
        badge={`${articles.length}편`}
        actions={
          <>
            <form onSubmit={handleSearch} className="relative w-44 sm:w-56 shrink-0">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="아티클 검색"
                aria-label="아티클 검색"
                className="w-full pl-8 pr-7 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    loadArticles(selectedCategory, "");
                  }}
                  aria-label="검색어 지우기"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </form>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus size={14} />
              <span>글쓰기</span>
            </button>
          </>
        }
      />

      {/* 언더라인 카테고리 탭 */}
      <div className="flex items-center gap-4 border-b border-outline-variant overflow-x-auto no-scrollbar scrollbar-none flex-nowrap">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`pb-2.5 text-xs sm:text-sm border-b-2 -mb-px cursor-pointer transition-colors shrink-0 whitespace-nowrap ${
              selectedCategory === cat
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <BlogFeedList
        articles={articles}
        isLoading={isLoading}
        canManage={canManage}
        onOpenArticle={handleOpenArticle}
        onEditArticle={handleOpenEdit}
        onDeleteArticle={handleDeleteArticle}
        onTagClick={handleTagClick}
        onContextMenu={openContextMenu}
      />

      <ContextMenu
        isOpen={Boolean(blogMenuState)}
        x={blogMenuState?.x ?? 0}
        y={blogMenuState?.y ?? 0}
        onClose={closeContextMenu}
        header={
          blogMenuState?.data
            ? ({
                title: blogMenuState.data.title,
                badge: blogMenuState.data.category,
                subtitle: blogMenuState.data.authorName,
                metaChips: [
                  { label: "조회", value: String(blogMenuState.data.views) },
                  { label: "좋아요", value: String(blogMenuState.data.likes?.length || 0) },
                ],
              } satisfies ContextMenuHeader)
            : ({
                title: "테크 블로그",
                badge: selectedCategory,
              } satisfies ContextMenuHeader)
        }
        sections={
          (blogMenuState?.data
            ? [
                {
                  id: "article-actions",
                  items: [
                    {
                      id: "open-article",
                      label: "아티클 읽기",
                      icon: <Eye size={14} className="text-primary" />,
                      variant: "primary",
                      onClick: () => handleOpenArticle(blogMenuState.data!),
                    },
                    {
                      id: "like-article",
                      label:
                        userEmail && blogMenuState.data.likes?.includes(userEmail)
                          ? "도움돼요 취소"
                          : "도움이 됐어요",
                      icon: <ThumbsUp size={14} />,
                      onClick: () => handleToggleLike(blogMenuState.data!._id),
                    },
                    {
                      id: "write-new-article",
                      label: "새 아티클 작성",
                      icon: <Plus size={14} />,
                      onClick: handleOpenCreate,
                    },
                  ],
                },
                ...(canManage(blogMenuState.data)
                  ? [
                      {
                        id: "article-manage",
                        items: [
                          {
                            id: "edit-article",
                            label: "수정",
                            icon: <Pencil size={14} className="text-primary" />,
                            onClick: () => handleOpenEdit(blogMenuState.data!),
                          },
                          {
                            id: "delete-article",
                            label: "삭제",
                            icon: <Trash2 size={14} />,
                            variant: "danger" as const,
                            onClick: () => handleDeleteArticle(blogMenuState.data!),
                          },
                        ],
                      },
                    ]
                  : []),
              ]
            : [
                {
                  id: "blog-actions",
                  items: [
                    {
                      id: "write-new-article-empty",
                      label: "새 아티클 작성",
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
