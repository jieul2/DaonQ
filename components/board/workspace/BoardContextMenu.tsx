"use client";

import React from "react";
import { Eye, Pencil, Plus, ThumbsUp, Trash2 } from "lucide-react";
import {
  ContextMenu,
  type ContextMenuHeader,
  type ContextMenuSection,
} from "@/components/common/ContextMenu";
import type { PostData } from "../types";

interface BoardContextMenuState {
  x: number;
  y: number;
  data: PostData | null;
}

interface BoardContextMenuProps {
  menuState: BoardContextMenuState | null;
  selectedCategory: string;
  userEmail?: string | null;
  canManage: (post: PostData) => boolean;
  onClose: () => void;
  onOpenDetail: (post: PostData) => void;
  onToggleLike: (postId: string) => void;
  onOpenCreate: () => void;
  onOpenEdit: (post: PostData) => void;
  onDeletePost: (post: PostData) => void;
}

export function BoardContextMenu({
  menuState,
  selectedCategory,
  userEmail,
  canManage,
  onClose,
  onOpenDetail,
  onToggleLike,
  onOpenCreate,
  onOpenEdit,
  onDeletePost,
}: BoardContextMenuProps) {
  const menuPost = menuState?.data ?? null;

  const header: ContextMenuHeader = menuPost
    ? {
        title: menuPost.title,
        badge: menuPost.category,
        subtitle: `작성자: ${menuPost.authorName}`,
        metaChips: [
          { label: "조회", value: String(menuPost.views) },
          { label: "좋아요", value: String(menuPost.likes?.length || 0) },
          { label: "댓글", value: String(menuPost.comments?.length || 0) },
        ],
      }
    : {
        title: "커뮤니티 광장",
        badge: selectedCategory,
      };

  const sections: ContextMenuSection[] = menuPost
    ? [
        {
          id: "post-actions",
          items: [
            {
              id: "open-post",
              label: "게시글 상세 보기",
              icon: <Eye size={14} className="text-primary" />,
              variant: "primary",
              onClick: () => onOpenDetail(menuPost),
            },
            {
              id: "like-post",
              label:
                userEmail && menuPost.likes?.includes(userEmail)
                  ? "좋아요 취소"
                  : "좋아요 누르기",
              icon: <ThumbsUp size={14} className="text-sky-500" />,
              onClick: () => onToggleLike(menuPost._id),
            },
            {
              id: "write-new-post",
              label: "새 게시글 작성",
              icon: <Plus size={14} />,
              onClick: onOpenCreate,
            },
          ],
        },
        ...(canManage(menuPost)
          ? [
              {
                id: "post-manage",
                items: [
                  {
                    id: "edit-post",
                    label: "게시글 수정",
                    icon: <Pencil size={14} className="text-primary" />,
                    onClick: () => onOpenEdit(menuPost),
                  },
                  {
                    id: "delete-post",
                    label: "게시글 삭제",
                    icon: <Trash2 size={14} />,
                    variant: "danger" as const,
                    onClick: () => onDeletePost(menuPost),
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
              onClick: onOpenCreate,
            },
          ],
        },
      ];

  return (
    <ContextMenu
      isOpen={Boolean(menuState)}
      x={menuState?.x ?? 0}
      y={menuState?.y ?? 0}
      onClose={onClose}
      header={header}
      sections={sections}
    />
  );
}
