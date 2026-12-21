"use client";

import React, { useState } from "react";
import { Share2 } from "lucide-react";
import { toast } from "@/lib/toast";
import type { SharedItemType } from "../types";

interface GroupShareModalProps {
  isOpen: boolean;
  groupId: string;
  onClose: () => void;
  onShared: () => void;
}

const SHARE_TYPE_OPTIONS: Array<{ id: SharedItemType; label: string; defaultLink: string }> = [
  { id: "quiz", label: "기출문제", defaultLink: "/exam" },
  { id: "note", label: "지식노트", defaultLink: "/diary" },
  { id: "calendar", label: "캘린더 일정", defaultLink: "/calendar" },
  { id: "canvas", label: "아이디어 캔버스", defaultLink: "/canvas" },
];

export function GroupShareModal({ isOpen, groupId, onClose, onShared }: GroupShareModalProps) {
  const [shareType, setShareType] = useState<SharedItemType>("quiz");
  const [shareTitle, setShareTitle] = useState("");
  const [shareLink, setShareLink] = useState("/exam");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareTitle.trim()) {
      toast.error("자료 제목을 입력해주세요.");
      return;
    }

    try {
      const res = await fetch(`/api/groups/${groupId}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: shareType,
          title: shareTitle.trim(),
          link: shareLink.trim(),
        }),
      });

      if (res.ok) {
        toast.success("스터디 자료가 그룹에 공유되었습니다.");
        setShareTitle("");
        onClose();
        onShared();
      }
    } catch {
      toast.error("공유에 실패했습니다.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-xl p-5 space-y-4">
        <h3 className="ui-section-title text-on-surface flex items-center gap-1.5">
          <Share2 size={16} className="text-primary" />
          학습 기능 & 자료 공유
        </h3>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block ui-caption font-semibold text-on-surface mb-1">
              공유 유형 *
            </label>
            <div className="grid grid-cols-2 gap-2">
              {SHARE_TYPE_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setShareType(t.id);
                    setShareLink(t.defaultLink);
                  }}
                  className={`p-2 rounded-md border text-xs font-semibold cursor-pointer transition-colors ${
                    shareType === t.id
                      ? "bg-primary/10 border-primary text-primary"
                      : "bg-surface-container-low border-outline-variant text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block ui-caption font-semibold text-on-surface mb-1">
              자료 제목 *
            </label>
            <input
              type="text"
              value={shareTitle}
              onChange={(e) => setShareTitle(e.target.value)}
              placeholder="예: 2026 실기 핵심 오답노트"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface outline-hidden focus:border-primary"
              required
            />
          </div>

          <div>
            <label className="block ui-caption font-semibold text-on-surface mb-1">
              연결 링크
            </label>
            <input
              type="text"
              value={shareLink}
              onChange={(e) => setShareLink(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface font-mono outline-hidden focus:border-primary"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="ui-button px-3 py-1.5 rounded-md bg-surface-container text-on-surface-variant hover:bg-surface-container-high cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="ui-button px-4 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
            >
              공유 등록
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
