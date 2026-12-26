"use client";

import React from "react";
import Link from "next/link";
import { signIn, signOut } from "next-auth/react";
import { Bell, LogIn, LogOut, Moon, Settings, Sun } from "lucide-react";

interface SidebarFooterProps {
  isIconOnly: boolean;
  isDark: boolean;
  totalAlarmCount: number;
  user?: {
    name?: string | null;
    email?: string | null;
  } | null;
  isAuthLoading?: boolean;
  onToggleTheme: () => void;
  onToggleNotifications: () => void;
  onCloseMobile: () => void;
  onMouseEnterItem: (e: React.MouseEvent<HTMLElement>, label: string) => void;
  onMouseLeaveItem: () => void;
}

export function SidebarFooter({
  isIconOnly,
  isDark,
  totalAlarmCount,
  user,
  isAuthLoading = false,
  onToggleTheme,
  onToggleNotifications,
  onCloseMobile,
  onMouseEnterItem,
  onMouseLeaveItem,
}: SidebarFooterProps) {
  return (
    <div className="shrink-0 p-3 flex flex-col gap-2.5 bg-surface-container-lowest border-t border-outline-variant pb-[max(1.25rem,calc(env(safe-area-inset-bottom,0px)+1.5rem))] md:pb-3">
      <div
        className={`flex items-center py-1 text-on-surface-variant border-b border-outline-variant/60 pb-2 ${
          isIconOnly ? "flex-col gap-2" : "justify-around"
        }`}
      >
        <button
          type="button"
          onClick={onToggleTheme}
          onMouseEnter={(e) =>
            onMouseEnterItem(e, isDark ? "라이트 모드로 전환" : "다크 모드로 전환")
          }
          onMouseLeave={onMouseLeaveItem}
          className="p-1.5 rounded-lg hover:bg-surface-container-low text-on-surface hover:text-primary transition-colors cursor-pointer group active:scale-95"
          title={isIconOnly ? undefined : isDark ? "라이트 모드로 전환" : "다크 모드로 전환"}
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-amber-500" />
          ) : (
            <Moon className="w-4 h-4 text-primary" />
          )}
        </button>

        <Link
          href="/settings"
          onClick={onCloseMobile}
          onMouseEnter={(e) => onMouseEnterItem(e, "개인 설정")}
          onMouseLeave={onMouseLeaveItem}
          className="p-1.5 rounded-lg hover:bg-surface-container-low text-on-surface-variant hover:text-on-surface transition-colors group"
          title={isIconOnly ? undefined : "설정"}
        >
          <Settings className="w-4 h-4" />
        </Link>

        <button
          type="button"
          onClick={onToggleNotifications}
          onMouseEnter={(e) => {
            onMouseEnterItem(
              e,
              totalAlarmCount > 0 ? `알림 센터 (${totalAlarmCount}건)` : "알림 센터"
            );
          }}
          onMouseLeave={onMouseLeaveItem}
          className="p-1.5 rounded-lg hover:bg-surface-container-low text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer group relative"
          title={
            isIconOnly
              ? undefined
              : totalAlarmCount > 0
              ? `알림 (${totalAlarmCount}건 미확인)`
              : "알림 & 협업 요청"
          }
        >
          <Bell className={`w-4 h-4 ${totalAlarmCount > 0 ? "text-primary" : ""}`} />
          {totalAlarmCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-error text-on-error text-[10px] font-bold flex items-center justify-center leading-none ring-2 ring-surface-container-lowest tabular-nums">
              {totalAlarmCount > 99 ? "99+" : totalAlarmCount}
            </span>
          )}
        </button>
      </div>

      {isAuthLoading ? (
        <div
          className={`flex items-center py-2 ${isIconOnly ? "justify-center" : "gap-2 px-1"}`}
          aria-hidden="true"
        >
          <div className="w-7 h-7 rounded-full bg-surface-container animate-pulse shrink-0" />
          {!isIconOnly && (
            <div className="flex-1 space-y-1.5 min-w-0">
              <div className="h-3 w-16 rounded bg-surface-container animate-pulse" />
              <div className="h-2.5 w-28 rounded bg-surface-container animate-pulse" />
            </div>
          )}
        </div>
      ) : user ? (
        <div className={`flex flex-col gap-1 py-1 group ${isIconOnly ? "items-center" : "px-1"}`}>
          <div className="flex items-center justify-between w-full">
            <div
              className="flex items-center gap-2 min-w-0"
              onMouseEnter={(e) => onMouseEnterItem(e, user.name || "학습자")}
              onMouseLeave={onMouseLeaveItem}
            >
              <div className="w-7 h-7 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                {user.name ? user.name[0].toUpperCase() : "U"}
              </div>
              {!isIconOnly && (
                <div className="flex flex-col min-w-0">
                  <span className="text-sm text-on-surface truncate font-bold">
                    {user.name || "학습자"}
                  </span>
                  <span className="text-xs text-on-surface-variant truncate">{user.email}</span>
                </div>
              )}
            </div>
            {!isIconOnly && (
              <button
                type="button"
                onClick={() => signOut()}
                className="p-1 text-on-surface-variant hover:text-destructive transition-colors shrink-0 cursor-pointer"
                title="로그아웃"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>

          {!isIconOnly && (
            <div className="flex items-center justify-start gap-2 text-[10.5px] text-on-surface-variant/70 pt-1.5 border-t border-outline-variant/40">
              <Link href="/terms" onClick={onCloseMobile} className="hover:text-on-surface transition-colors">
                이용약관
              </Link>
              <span>·</span>
              <Link href="/privacy" onClick={onCloseMobile} className="hover:text-on-surface transition-colors">
                개인정보처리방침
              </Link>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            const currentPath =
              typeof window !== "undefined"
                ? window.location.pathname + window.location.search
                : "/";
            const targetUrl =
              !currentPath || currentPath.startsWith("/auth") ? "/" : currentPath;
            signIn(undefined, { callbackUrl: targetUrl });
          }}
          onMouseEnter={(e) => onMouseEnterItem(e, "로그인")}
          onMouseLeave={onMouseLeaveItem}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg bg-primary text-on-primary font-semibold text-xs hover:opacity-90 transition-opacity cursor-pointer group ${
            isIconOnly ? "w-10 h-10 p-0 mx-auto" : "w-full"
          }`}
          title={isIconOnly ? undefined : "로그인"}
        >
          <LogIn className="w-4 h-4" />
          {!isIconOnly && <span>로그인</span>}
        </button>
      )}
    </div>
  );
}
