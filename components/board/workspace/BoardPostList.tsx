"use client";

import React, { useMemo, useState } from "react";
import { Calendar, Megaphone, Pencil, Trash2 } from "lucide-react";
import { Pagination } from "@/components/common/Pagination";
import type { PostData } from "../types";

interface BoardPostListProps {
  posts: PostData[];
  isLoading: boolean;
  userEmail?: string | null;
  canManage: (post: PostData) => boolean;
  onOpenDetail: (post: PostData) => void;
  onOpenEdit: (post: PostData) => void;
  onDeletePost: (post: PostData) => void;
  onContextMenu: (e: React.MouseEvent, post: PostData | null) => void;
}

const PAGE_SIZE = 15;

export function BoardPostList({
  posts,
  isLoading,
  userEmail,
  canManage,
  onOpenDetail,
  onOpenEdit,
  onDeletePost,
  onContextMenu,
}: BoardPostListProps) {
  const [page, setPage] = useState(1);

  // 공지글 상단 고정 정렬
  const orderedPosts = useMemo(() => {
    const notices = posts.filter((p) => p.category === "공지");
    const regulars = posts.filter((p) => p.category !== "공지");
    return [...notices, ...regulars];
  }, [posts]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(orderedPosts.length / PAGE_SIZE)));
  const pagedPosts = orderedPosts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div onContextMenu={(e) => onContextMenu(e, null)} className="space-y-3">
      <div className="border border-outline-variant rounded-lg bg-surface-container-lowest overflow-hidden">
        {/* 데스크톱 게시판 컬럼 헤더 */}
        <div className="hidden md:grid grid-cols-12 gap-3 px-4 py-2 bg-surface-container-low border-b border-outline-variant text-xs font-medium text-on-surface-variant">
          <div className="col-span-1">분류</div>
          <div className="col-span-6">제목</div>
          <div className="col-span-2">작성자</div>
          <div className="col-span-1 text-center">작성일</div>
          <div className="col-span-1 text-center">조회</div>
          <div className="col-span-1 text-center">추천</div>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-xs text-on-surface-variant">
            게시글을 불러오는 중...
          </div>
        ) : orderedPosts.length === 0 ? (
          <div className="p-16 text-center space-y-1.5">
            <p className="text-sm font-medium text-on-surface">등록된 게시글이 없습니다.</p>
            <p className="text-xs text-on-surface-variant">첫 번째 글을 작성해 보세요.</p>
          </div>
        ) : (
          <ul className="divide-y divide-outline-variant/70">
            {pagedPosts.map((post) => {
              const isNotice = post.category === "공지";
              const hasLiked = Boolean(userEmail && post.likes?.includes(userEmail));
              const commentCount = post.comments?.length || 0;
              const dateLabel = new Date(post.createdAt).toLocaleDateString("ko-KR", {
                month: "2-digit",
                day: "2-digit",
              });

              return (
                <li
                  key={post._id}
                  onClick={() => onOpenDetail(post)}
                  onContextMenu={(e) => {
                    e.stopPropagation();
                    onContextMenu(e, post);
                  }}
                  className={`group grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 px-4 py-2.5 items-center hover:bg-surface-container-low/70 transition-colors cursor-pointer ${
                    isNotice ? "bg-surface-container-low/45" : ""
                  }`}
                >
                  {/* 분류 */}
                  <div className="md:col-span-1 flex items-center">
                    <span
                      className={`text-[11px] px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 shrink-0 ${
                        isNotice
                          ? "bg-primary/12 text-primary font-semibold"
                          : "bg-surface-container text-on-surface-variant"
                      }`}
                    >
                      {isNotice && <Megaphone size={10} />}
                      {post.category}
                    </span>
                  </div>

                  {/* 제목 + 댓글 수 + 일정 배지 + 호버 액션 */}
                  <div className="md:col-span-6 flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <span
                        className={`text-sm truncate group-hover:text-primary transition-colors ${
                          isNotice ? "font-semibold text-on-surface" : "font-medium text-on-surface"
                        }`}
                      >
                        {post.title}
                      </span>
                      {commentCount > 0 && (
                        <span className="text-xs font-medium text-primary tabular-nums shrink-0">
                          [{commentCount}]
                        </span>
                      )}
                      {post.linkedCalendarDate && (
                        <span
                          className="hidden sm:inline-flex items-center gap-0.5 text-[11px] px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant tabular-nums shrink-0"
                          title="연계 일정"
                        >
                          <Calendar size={10} />
                          {post.linkedCalendarDate.slice(5)}
                        </span>
                      )}
                    </div>

                    {canManage(post) && (
                      <div
                        className="flex items-center gap-0.5 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onOpenEdit(post)}
                          className="p-1 rounded hover:bg-surface-container text-on-surface-variant hover:text-on-surface cursor-pointer"
                          title="수정"
                          aria-label="게시글 수정"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePost(post)}
                          className="p-1 rounded hover:bg-error/10 text-on-surface-variant hover:text-error cursor-pointer"
                          title="삭제"
                          aria-label="게시글 삭제"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 모바일 메타 요약 */}
                  <div className="flex md:hidden items-center gap-2 text-[11px] text-on-surface-variant tabular-nums">
                    <span>{post.authorName}</span>
                    <span>·</span>
                    <span>{dateLabel}</span>
                    <span>·</span>
                    <span>조회 {post.views}</span>
                    <span>·</span>
                    <span className={hasLiked ? "text-primary font-medium" : ""}>
                      추천 {post.likes?.length || 0}
                    </span>
                  </div>

                  {/* 데스크톱 컬럼 값 */}
                  <div className="hidden md:block md:col-span-2 text-xs text-on-surface-variant truncate">
                    {post.authorName}
                  </div>
                  <div className="hidden md:block md:col-span-1 text-center text-xs text-on-surface-variant tabular-nums">
                    {dateLabel}
                  </div>
                  <div className="hidden md:block md:col-span-1 text-center text-xs text-on-surface-variant tabular-nums">
                    {post.views}
                  </div>
                  <div
                    className={`hidden md:block md:col-span-1 text-center text-xs tabular-nums ${
                      hasLiked ? "text-primary font-medium" : "text-on-surface-variant"
                    }`}
                  >
                    {post.likes?.length || 0}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Pagination
        currentPage={safePage}
        totalItems={orderedPosts.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  );
}
