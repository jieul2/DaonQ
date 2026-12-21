"use client";

import Link from "next/link";
import { ExternalLink, Share2 } from "lucide-react";
import { SHARED_TYPE_LABELS, type SharedItem } from "./types";

interface GroupSharedTabProps {
  sharedItems?: SharedItem[];
}

export function GroupSharedTab({ sharedItems = [] }: GroupSharedTabProps) {
  if (sharedItems.length === 0) {
    return (
      <div className="p-8 text-center bg-surface-container-lowest border border-outline-variant rounded-xl space-y-2">
        <Share2 size={24} className="mx-auto text-on-surface-variant/50" />
        <p className="ui-body text-on-surface">아직 공유된 학습 자료가 없습니다.</p>
        <p className="ui-caption text-on-surface-variant">
          상단의 [기능·자료 공유] 버튼을 눌러 기출문제 세트, 지식노트, 캘린더 일정을 그룹원들과 나눠보세요.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {sharedItems.map((item, idx) => (
        <div
          key={idx}
          className="p-4 bg-surface-container-lowest border border-outline-variant rounded-xl flex flex-col justify-between space-y-3 hover:border-primary/50 transition-colors"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="ui-badge px-2 py-0.5 rounded font-semibold bg-surface-container text-primary">
                {SHARED_TYPE_LABELS[item.type] || "공유 자료"}
              </span>
              <span className="text-[11px] text-on-surface-variant truncate">
                {item.sharedBy} 공유
              </span>
            </div>
            <h4 className="ui-card-title text-on-surface">{item.title}</h4>
          </div>

          <div className="pt-2 border-t border-outline-variant flex items-center justify-between">
            <span className="text-[11px] text-on-surface-variant font-mono">
              {new Date(item.createdAt).toLocaleDateString()}
            </span>
            <Link
              href={item.link}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>바로 열기</span>
              <ExternalLink size={11} />
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}
