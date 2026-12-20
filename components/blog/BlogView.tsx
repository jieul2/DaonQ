"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import {
  BookOpen,
  Plus,
  Clock,
  Eye,
  ThumbsUp,
  Search,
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
import { BLOG_DEFAULT_CATEGORIES, type BlogPostItem } from "./types";
import { BlogArticleFormModal } from "./modals/BlogArticleFormModal";
import { BlogArticleDetailModal } from "./modals/BlogArticleDetailModal";

export function BlogView() {
  const { data: session } = useSession();
  const userEmail = session?.user?.email;
  const isAdmin = session?.user?.role === "admin";

  const [articles, setArticles] = useState<BlogPostItem[]>([]);
  const [categories, setCategories] = useState<string[]>(BLOG_DEFAULT_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState("전체");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<BlogPostItem | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<BlogPostItem | null>(null);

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

  const loadArticles = async () => {
    try {
      const catParam =
        selectedCategory !== "전체" ? `&category=${encodeURIComponent(selectedCategory)}` : "";
      const searchParam = searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : "";
      const res = await fetch(`/api/blog?limit=24${catParam}${searchParam}`);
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
        const res = await fetch(`/api/blog?limit=24${catParam}`);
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

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadArticles();
  };

  const handleOpenCreate = () => {
    setEditingArticle(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (article: BlogPostItem) => {
    setSelectedArticle(null);
    setEditingArticle(article);
    setIsFormOpen(true);
  };

  const handleArticleSaved = (savedArticle: BlogPostItem, isEdit: boolean) => {
    if (isEdit) {
      setArticles((prev) => prev.map((a) => (a._id === savedArticle._id ? savedArticle : a)));
      setSelectedArticle(savedArticle);
    } else {
      loadArticles();
    }
  };

  const handleDeleteArticle = async (article: BlogPostItem) => {
    const confirmed = await alertModal.confirm({
      title: "아티클 삭제",
      message: `'${article.title}' 아티클을 영구 삭제하시겠습니까?`,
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
        if (selectedArticle?._id === article._id) {
          setSelectedArticle(null);
        }
        toast.success("아티클이 삭제되었습니다.");
      } else {
        toast.error(data.error || "삭제 실패");
      }
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    }
  };

  const handleOpenDetail = async (post: BlogPostItem) => {
    setSelectedArticle(post);
    try {
      const res = await fetch(`/api/blog/${post._id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedArticle(data.post);
        setArticles((prev) => prev.map((a) => (a._id === post._id ? data.post : a)));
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
      const res = await fetch(`/api/blog/${postId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_like" }),
      });

      if (res.ok) {
        const data = await res.json();
        if (selectedArticle && selectedArticle._id === postId) {
          setSelectedArticle({ ...selectedArticle, likes: data.likes });
        }
        setArticles((prev) =>
          prev.map((a) => (a._id === postId ? { ...a, likes: data.likes } : a))
        );
      }
    } catch {
      toast.error("오류가 발생했습니다.");
    }
  };

  const canManage = (article: BlogPostItem) =>
    Boolean(userEmail && (article.authorEmail === userEmail || isAdmin));

  return (
    <div className="w-full space-y-4">
      {/* 1. 상단 플랫 헤더 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="min-w-0 flex-1 w-full">
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <h1 className="ui-page-title text-on-surface break-keep">인사이트 & 테크 블로그</h1>
            <span className="ui-badge px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-bold shrink-0">
              BLOG
            </span>
          </div>
          <p className="ui-page-subtitle block mt-0.5 break-keep text-xs sm:text-sm text-on-surface-variant line-clamp-2 md:line-clamp-none">
            기술 아티클, 업무 노하우, 생산성 인사이트 및 다양한 생각과 기록을 공유하는 블로그 공간입니다.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary font-medium ui-button hover:opacity-90 transition-all cursor-pointer shrink-0 self-start md:self-auto"
        >
          <Plus size={13} />
          <span>아티클 작성</span>
        </button>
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

        <form onSubmit={handleSearch} className="relative w-full md:w-auto shrink-0">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="아티클 검색..."
            className="w-full md:w-56 pl-8 pr-3 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-on-surface outline-hidden focus:border-primary"
          />
        </form>
      </div>

      {/* 3. 아티클 카드 그리드 */}
      <div
        onContextMenu={(e) => openContextMenu(e, null)}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {isLoading ? (
          <div className="col-span-full p-12 text-center bg-surface-container-lowest border border-outline-variant rounded-xl">
            <span className="ui-caption text-on-surface-variant">아티클을 불러오는 중...</span>
          </div>
        ) : articles.length === 0 ? (
          <div className="col-span-full p-12 text-center bg-surface-container-lowest border border-outline-variant rounded-xl space-y-2">
            <BookOpen size={28} className="mx-auto text-on-surface-variant/40" />
            <p className="ui-body text-on-surface">발행된 블로그 아티클이 없습니다.</p>
            <p className="ui-caption text-on-surface-variant">첫 번째 학습 아티클을 작성해보세요.</p>
          </div>
        ) : (
          articles.map((item) => (
            <div
              key={item._id}
              onClick={() => handleOpenDetail(item)}
              onContextMenu={(e) => openContextMenu(e, item)}
              className="group p-5 bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant hover:border-primary/50 rounded-xl transition-all cursor-pointer flex flex-col justify-between space-y-3.5"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="ui-badge px-2 py-0.5 rounded font-bold bg-primary/10 text-primary">
                    {item.category}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-on-surface-variant flex items-center gap-1 font-mono">
                      <Clock size={11} />
                      {item.readTime}분 읽기
                    </span>
                    {canManage(item) && (
                      <div
                        className="flex items-center gap-0.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="p-1 rounded hover:bg-surface-container text-on-surface-variant hover:text-primary cursor-pointer transition-colors"
                          title="아티클 수정"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteArticle(item)}
                          className="p-1 rounded hover:bg-destructive/10 text-on-surface-variant hover:text-destructive cursor-pointer transition-colors"
                          title="아티클 삭제"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <h3 className="ui-card-title text-on-surface group-hover:text-primary transition-colors line-clamp-2">
                  {item.title}
                </h3>

                <p className="ui-caption text-on-surface-variant line-clamp-3 leading-relaxed">
                  {stripMarkdown(item.excerpt || item.content || "").slice(0, 140)}
                </p>
              </div>

              <div className="pt-3 border-t border-outline-variant flex items-center justify-between text-xs text-on-surface-variant">
                <span className="font-semibold text-on-surface">{item.authorName}</span>
                <div className="flex items-center gap-2.5">
                  <span className="flex items-center gap-1">
                    <Eye size={12} />
                    {item.views}
                  </span>
                  <span className="flex items-center gap-1 text-primary">
                    <ThumbsUp size={12} />
                    {item.likes?.length || 0}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 아티클 작성 / 수정 모달 */}
      {isFormOpen && (
        <BlogArticleFormModal
          key={editingArticle?._id || "new"}
          isOpen={isFormOpen}
          editingArticle={editingArticle}
          categories={categories}
          onClose={() => {
            setIsFormOpen(false);
            setEditingArticle(null);
          }}
          onSaved={handleArticleSaved}
        />
      )}

      {/* 아티클 상세 리더 모달 */}
      <BlogArticleDetailModal
        article={selectedArticle}
        userEmail={userEmail}
        isAdmin={isAdmin}
        onClose={() => setSelectedArticle(null)}
        onEdit={handleOpenEdit}
        onDelete={handleDeleteArticle}
        onToggleLike={handleToggleLike}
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
                subtitle: `작성자: ${blogMenuState.data.authorName}`,
                metaChips: [
                  { label: "조회", value: String(blogMenuState.data.views) },
                  { label: "좋아요", value: String(blogMenuState.data.likes?.length || 0) },
                  { label: "읽기", value: `${blogMenuState.data.readTime}분` },
                ],
              } satisfies ContextMenuHeader)
            : ({
                title: "인사이트 & 테크 블로그",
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
                      onClick: () => handleOpenDetail(blogMenuState.data!),
                    },
                    {
                      id: "like-article",
                      label:
                        userEmail && blogMenuState.data.likes?.includes(userEmail)
                          ? "도움돼요 취소"
                          : "도움이 됐어요",
                      icon: <ThumbsUp size={14} className="text-sky-500" />,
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
                            label: "아티클 수정",
                            icon: <Pencil size={14} className="text-primary" />,
                            onClick: () => handleOpenEdit(blogMenuState.data!),
                          },
                          {
                            id: "delete-article",
                            label: "아티클 삭제",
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
                      label: "새 아티클 작성하기",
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
