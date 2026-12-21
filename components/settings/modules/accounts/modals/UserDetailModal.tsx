"use client";

import { Users, X } from "lucide-react";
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
  if (!user) return null;

  const provider = getAuthProvider(user);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 w-full max-w-md space-y-4 shadow-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Users size={16} />
            </div>
            <h3 className="ui-card-title text-on-surface font-bold">사용자 상세 정보</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex items-center gap-3.5 p-3.5 rounded-lg bg-surface-container-low border border-outline-variant">
          {user.image ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={user.image}
              alt={user.name || user.email}
              className="w-14 h-14 rounded-full object-cover ring-2 ring-primary/40 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-primary/10 text-primary font-bold text-xl flex items-center justify-center shrink-0 border border-primary/20">
              {user.name ? user.name[0].toUpperCase() : user.email[0].toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-base font-bold text-on-surface truncate">
                {user.name || "학습자"}
              </h4>

              {provider === "kakao" ? (
                <span className="ui-badge px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FEE500]/25 text-[#855900] dark:text-[#FEE500] border border-[#FEE500]/40 flex items-center gap-1">
                  <KakaoIcon className="w-2.5 h-2.5 text-[#3C1E1E] dark:text-[#FEE500]" />
                  <span>Kakao</span>
                </span>
              ) : (
                <span className="ui-badge px-1.5 py-0.5 rounded text-[10px] font-bold bg-surface-container text-on-surface-variant border border-outline-variant flex items-center gap-1">
                  <GoogleIcon className="w-2.5 h-2.5" />
                  <span>Google</span>
                </span>
              )}

              <span
                className={`ui-badge px-2 py-0.5 rounded text-[11px] font-bold ${
                  user.role === "admin"
                    ? "bg-primary/20 text-primary border border-primary/30"
                    : "bg-surface-container text-on-surface-variant border border-outline-variant"
                }`}
              >
                {user.role === "admin" ? "관리자" : "일반 유저"}
              </span>
            </div>
            <p className="ui-caption font-mono text-on-surface-variant truncate mt-0.5">
              {user.email}
            </p>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between p-2.5 rounded-md bg-surface-container-low/60 border border-outline-variant/60">
            <span className="text-on-surface-variant">고유 식별자 (ID)</span>
            <span className="font-mono text-on-surface text-[11px] truncate max-w-[200px]">
              {user._id}
            </span>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-md bg-surface-container-low/60 border border-outline-variant/60">
            <span className="text-on-surface-variant">최근 접속 일시</span>
            <span className="font-medium text-on-surface">
              {user.lastLoginAt
                ? new Date(user.lastLoginAt).toLocaleString("ko-KR")
                : "접속 기록 없음"}
            </span>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-md bg-surface-container-low/60 border border-outline-variant/60">
            <span className="text-on-surface-variant">인증 방식</span>
            {provider === "kakao" ? (
              <span className="font-semibold text-xs text-on-surface flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-[#FEE500] flex items-center justify-center p-0.5 shrink-0 shadow-2xs">
                  <KakaoIcon className="w-2.5 h-2.5 text-[#191919]" />
                </span>
                <span>Kakao OAuth 연동 계정</span>
              </span>
            ) : (
              <span className="font-semibold text-xs text-on-surface flex items-center gap-1.5">
                <GoogleIcon className="w-4 h-4" />
                <span>Google OAuth 연동 계정</span>
              </span>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-outline-variant space-y-2">
          <label className="ui-caption font-semibold text-on-surface block">권한 관리</label>
          <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface-container-low border border-outline-variant">
            <div>
              <p className="ui-card-title text-on-surface">
                {user.role === "admin" ? "관리자 권한 보유" : "일반 사용자 권한"}
              </p>
              <p className="ui-caption text-on-surface-variant font-light">
                {user.role === "admin"
                  ? "문항 관리, 시스템 운영 설정, 전체 감사 로그에 접근 가능합니다."
                  : "기본 학습 및 모의고사 기능만 이용 가능합니다."}
              </p>
            </div>
            {user.email === currentUserEmail ? (
              <span className="ui-badge px-2 py-1 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20 text-xs shrink-0">
                본인 계정
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  void onToggleRole(user._id, user.role);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                  user.role === "admin"
                    ? "bg-surface-container text-on-surface hover:bg-surface-container-high border border-outline-variant"
                    : "bg-primary text-on-primary hover:opacity-90 shadow-xs"
                }`}
              >
                {user.role === "admin" ? "일반 유저로 변경" : "관리자로 승격"}
              </button>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-md bg-surface-container hover:bg-surface-container-high text-on-surface ui-caption font-medium transition-colors cursor-pointer border border-outline-variant"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
