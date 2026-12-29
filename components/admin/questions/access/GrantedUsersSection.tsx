"use client";

import React, { useMemo, useState } from "react";
import { Loader2, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "@/lib/toast";
import type { AdminQuestionAccessGrant, GrantEditorTarget } from "./types";

interface GrantedUsersSectionProps {
  grants: AdminQuestionAccessGrant[];
  grantMap: Map<string, AdminQuestionAccessGrant>;
  isLoading: boolean;
  onEditGrant: (target: GrantEditorTarget) => void;
  onRevokeGrant: (email: string, name?: string) => Promise<void> | void;
}

export function GrantedUsersSection({
  grants,
  grantMap,
  isLoading,
  onEditGrant,
  onRevokeGrant,
}: GrantedUsersSectionProps) {
  const [grantSearch, setGrantSearch] = useState("");
  const [manualEmail, setManualEmail] = useState("");

  const filteredGrants = useMemo(() => {
    const q = grantSearch.trim().toLowerCase();
    return grants.filter((g) => {
      if (!q) return true;
      return (
        (g.userName || "").toLowerCase().includes(q) ||
        (g.userEmail || "").toLowerCase().includes(q)
      );
    });
  }, [grants, grantSearch]);

  const handleOpenManualGrant = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = manualEmail.trim().toLowerCase();
    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      toast.warning("올바른 사용자 이메일을 입력해 주세요.");
      return;
    }
    const existing = grantMap.get(normalized);
    onEditGrant({
      mode: "grant",
      userEmail: normalized,
      userName: existing?.userName || "",
      initialGrantAll: Boolean(existing?.grantAll),
      initialGrants: existing?.grants || [],
      initialNote: existing?.note || "",
    });
    setManualEmail("");
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-outline-variant">
        <div>
          <h3 className="ui-card-title text-on-surface tabular-nums">
            권한 부여된 사용자 ({filteredGrants.length}명)
          </h3>
          <p className="ui-caption text-on-surface-variant mt-0.5">
            현재 기출문제 열람 권한이 있는 사용자만 표시됩니다.
          </p>
        </div>
        <div className="relative min-w-[200px] sm:w-56">
          <Search
            size={14}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
          />
          <input
            type="text"
            value={grantSearch}
            onChange={(e) => setGrantSearch(e.target.value)}
            placeholder="이름, 이메일 검색..."
            className="w-full pl-8 pr-3 py-1.5 rounded-md bg-surface-container-lowest border border-outline-variant text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          />
        </div>
      </div>

      <form
        onSubmit={handleOpenManualGrant}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pb-3 border-b border-outline-variant/60"
      >
        <input
          type="email"
          value={manualEmail}
          onChange={(e) => setManualEmail(e.target.value)}
          placeholder="권한을 부여할 이메일 입력 (예: user@example.com)"
          className="flex-1 px-3 py-1.5 rounded-md bg-surface-container-lowest border border-outline-variant text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        />
        <button
          type="submit"
          className="ui-button inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary text-on-primary text-xs hover:opacity-90 cursor-pointer shrink-0"
        >
          <Plus size={14} />
          <span>이메일로 부여</span>
        </button>
      </form>

      {isLoading ? (
        <div className="py-8 text-center">
          <Loader2 size={18} className="animate-spin text-primary mx-auto mb-1.5" />
          <p className="ui-caption text-on-surface-variant">불러오는 중...</p>
        </div>
      ) : filteredGrants.length === 0 ? (
        <div className="py-8 text-center ui-caption text-on-surface-variant border-b border-outline-variant">
          {grantSearch.trim()
            ? "검색 조건과 일치하는 사용자가 없습니다."
            : "권한이 부여된 일반 사용자가 없습니다."}
        </div>
      ) : (
        <div className="divide-y divide-outline-variant/60 border-b border-outline-variant">
          {filteredGrants.map((grant) => (
            <div
              key={grant._id}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-on-surface truncate">
                    {grant.userName || "사용자"}
                  </span>
                  <span className="text-xs text-on-surface-variant truncate">
                    {grant.userEmail}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {grant.grantAll ? (
                    <span className="ui-badge px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                      전체 과목·회차 허용
                    </span>
                  ) : (
                    <>
                      {grant.grants.slice(0, 4).map((g, i) => (
                        <span
                          key={`${g.subject}-${g.examType}-${i}`}
                          className="ui-badge px-1.5 py-0.5 rounded bg-surface-container-low text-on-surface-variant border border-outline-variant"
                        >
                          {g.subject} · {g.examType}
                        </span>
                      ))}
                      {grant.grants.length > 4 && (
                        <span className="ui-caption text-on-surface-variant tabular-nums">
                          외 {grant.grants.length - 4}개
                        </span>
                      )}
                    </>
                  )}
                </div>
                {grant.note && (
                  <p className="text-[11px] text-on-surface-variant">메모: {grant.note}</p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onEditGrant({
                      mode: "grant",
                      userEmail: grant.userEmail,
                      userName: grant.userName || "",
                      initialGrantAll: Boolean(grant.grantAll),
                      initialGrants: grant.grants || [],
                      initialNote: grant.note || "",
                    })
                  }
                  className="ui-button px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface text-xs cursor-pointer"
                >
                  권한 설정
                </button>
                <button
                  type="button"
                  onClick={() => onRevokeGrant(grant.userEmail, grant.userName)}
                  className="p-1.5 rounded-md border border-outline-variant text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer"
                  title="권한 전체 해제"
                  aria-label="권한 전체 해제"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
