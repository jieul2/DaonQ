"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { GoogleIcon, KakaoIcon } from "../../../common/AuthIcons";
import { getAuthProvider } from "../accountUtils";
import type { UserAccountType } from "../types";

interface UserDetailModalProps {
  user: UserAccountType | null;
  currentUserEmail?: string | null;
  onClose: () => void;
  onToggleRole: (userId: string, currentRole: "admin" | "user") => Promise<boolean>;
}

export function UserDetailModal({
  user,
  currentUserEmail,
  onClose,
  onToggleRole,
}: UserDetailModalProps) {
  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [user, onClose]);

  if (!user) return null;

  const provider = getAuthProvider(user);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 w-full max-w-md space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <h3 className="ui-section-title text-on-surface">사용자 상세</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex items-center gap-3.5 pb-4 border-b border-outline-variant/70">
          {user.image ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={user.image}
              alt={user.name || user.email}
              className="w-12 h-12 rounded-full object-cover border border-outline-variant shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-surface-container-low text-on-surface font-semibold text-base flex items-center justify-center shrink-0 border border-outline-variant">
              {user.name ? user.name[0].toUpperCase() : user.email[0].toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="ui-card-title text-on-surface truncate">
                {user.name || "학습자"}
              </h4>
              <span
                className={`ui-badge px-1.5 py-0.5 rounded text-[11px] font-medium border ${
                  user.role === "admin"
                    ? "bg-primary/10 text-primary border-primary/25"
                    : "bg-surface-container-low text-on-surface-variant border-outline-variant"
                }`}
              >
                {user.role === "admin" ? "관리자" : "일반"}
              </span>
            </div>
            <p className="ui-caption text-on-surface-variant truncate mt-0.5">
              {user.email}
            </p>
          </div>
        </div>

        <dl className="divide-y divide-outline-variant/60 text-xs">
          <div className="py-2 flex items-center justify-between gap-3">
            <dt className="text-on-surface-variant shrink-0">계정 ID</dt>
            <dd className="font-mono text-on-surface text-[11px] truncate">{user._id}</dd>
          </div>
          <div className="py-2 flex items-center justify-between gap-3">
            <dt className="text-on-surface-variant shrink-0">최근 접속</dt>
            <dd className="text-on-surface tabular-nums">
              {user.lastLoginAt
                ? new Date(user.lastLoginAt).toLocaleString("ko-KR")
                : "기록 없음"}
            </dd>
          </div>
          <div className="py-2 flex items-center justify-between gap-3">
            <dt className="text-on-surface-variant shrink-0">로그인 방식</dt>
            <dd className="text-on-surface flex items-center gap-1.5">
              {provider === "kakao" ? (
                <>
                  <KakaoIcon className="w-3.5 h-3.5 text-on-surface" />
                  <span>Kakao</span>
                </>
              ) : (
                <>
                  <GoogleIcon className="w-3.5 h-3.5" />
                  <span>Google</span>
                </>
              )}
            </dd>
          </div>
        </dl>

        <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-on-surface">
              {user.role === "admin" ? "관리자 권한" : "일반 사용자 권한"}
            </p>
            <p className="ui-caption text-on-surface-variant">
              {user.role === "admin"
                ? "운영 설정 및 전체 관리 메뉴에 접근할 수 있습니다."
                : "기본 학습 및 작업 공간을 이용합니다."}
            </p>
          </div>
          {user.email === currentUserEmail ? (
            <span className="ui-badge px-2 py-1 rounded border border-outline-variant bg-surface-container-low text-on-surface-variant text-[11px] shrink-0">
              본인
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                void onToggleRole(user._id, user.role);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium shrink-0 cursor-pointer transition-colors ${
                user.role === "admin"
                  ? "border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low"
                  : "bg-primary text-on-primary hover:opacity-90"
              }`}
            >
              {user.role === "admin" ? "일반으로 변경" : "관리자 승격"}
            </button>
          )}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-md bg-surface-container-lowest hover:bg-surface-container-low text-on-surface ui-caption font-medium transition-colors cursor-pointer border border-outline-variant"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
