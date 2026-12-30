"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import { useMounted } from "@/lib/hooks/useMounted";
import { CustomScrollArea } from "@/components/common/CustomScrollArea";
import { NotificationCenterWidget } from "@/components/layout/NotificationCenterWidget";
import { EyeOff, PanelLeft, PanelLeftOpen, Search, X } from "lucide-react";
import { SIDEBAR_NAV_SECTIONS } from "./sidebarConfig";
import { useSidebarNotifications } from "./useSidebarNotifications";
import { SidebarFooter } from "./SidebarFooter";

export type SidebarMode = "hidden" | "icon" | "full";

export interface SidebarProps {
  onOpenThemeModal?: () => void;
  mode?: SidebarMode;
  onChangeMode?: (mode: SidebarMode) => void;
  onCycleMode?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  enableTransitions?: boolean;
}

export function Sidebar({
  mode,
  onChangeMode,
  isCollapsed: legacyCollapsed,
  onToggleCollapse: legacyToggle,
  isMobileOpen,
  onCloseMobile,
  enableTransitions = true,
}: SidebarProps) {
  const pathname = usePathname();
  const { data: session, status: sessionStatus } = useSession();
  const mounted = useMounted();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const isDark = mounted && (resolvedTheme || theme) === "dark";

  const [searchQuery, setSearchQuery] = useState("");
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<{ label: string; x: number; y: number } | null>(
    null
  );

  const currentMode: SidebarMode = mode || (legacyCollapsed ? "icon" : "full");
  const isIconOnly = currentMode === "icon";
  const isHidden = currentMode === "hidden";

  const {
    pendingFeedbackCount,
    notifications,
    totalAlarmCount,
    isNotifLoading,
    loadNotifications,
    loadPendingFeedback,
  } = useSidebarNotifications(session?.user?.email, session?.user?.role);

  const handleModeSelect = (newMode: SidebarMode) => {
    if (onChangeMode) onChangeMode(newMode);
    else if (legacyToggle) legacyToggle();
  };

  const handleMouseEnterItem = (e: React.MouseEvent<HTMLElement>, label: string) => {
    if (!isIconOnly) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setHoveredNav({
      label,
      x: 78,
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  const handleMouseLeaveItem = () => {
    setHoveredNav(null);
  };

  const isActive = (path: string) => {
    if (path === "/") return pathname === "/";
    return pathname.startsWith(path);
  };

  const filteredSections = SIDEBAR_NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((i) =>
      i.label.toLowerCase().includes(searchQuery.toLowerCase())
    ),
  })).filter((section) => section.items.length > 0);

  return (
    <>
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden animate-fade-in"
        />
      )}

      <aside
        data-app-sidebar="true"
        className={`fixed left-0 top-0 h-screen h-[100dvh] max-h-[100dvh] bg-surface-container-lowest z-50 flex flex-col justify-between overflow-hidden md:overflow-visible border-r border-outline-variant ${
          enableTransitions ? "transition-[width,transform,opacity] duration-200" : ""
        } ${
          isMobileOpen
            ? isIconOnly
              ? "translate-x-0 w-24 max-w-[85vw] pointer-events-auto"
              : "translate-x-0 w-72 max-w-[85vw] pointer-events-auto"
            : isHidden
            ? "-translate-x-full md:-translate-x-full w-0 pointer-events-none opacity-0"
            : "-translate-x-full md:translate-x-0 opacity-100"
        } ${isIconOnly ? "md:w-[72px]" : currentMode === "full" ? "md:w-60" : "md:w-0"}`}
      >
        <div className="p-3 pt-[max(0.75rem,env(safe-area-inset-top,0px))] shrink-0 flex flex-col gap-2.5">
          {isIconOnly ? (
            <div className="flex flex-col items-center gap-2 pt-1 w-full">
              <div className="w-full flex justify-end md:hidden">
                <button
                  type="button"
                  onClick={onCloseMobile}
                  className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer"
                  title="메뉴 닫기"
                >
                  <X size={18} />
                </button>
              </div>

              <Link
                href="/"
                onClick={onCloseMobile}
                className="flex items-center justify-center group"
                title="다온큐 홈으로 이동"
              >
                <Image
                  src="/icon-192x192.png"
                  alt="다온큐 로고"
                  width={36}
                  height={36}
                  unoptimized
                  className="w-9 h-9 object-contain shrink-0 group-hover:scale-105 transition-transform logo-light"
                />
                <Image
                  src="/icon-192x192-dark.png"
                  alt="다온큐 로고"
                  width={36}
                  height={36}
                  unoptimized
                  className="w-9 h-9 object-contain shrink-0 group-hover:scale-105 transition-transform logo-dark"
                />
              </Link>
            </div>
          ) : (
            <div className="flex items-center justify-between min-w-0 w-full gap-2 pt-1">
              <Link
                href="/"
                onClick={onCloseMobile}
                className="flex items-center gap-2.5 min-w-0 flex-1 group"
                title="다온큐 홈으로 이동"
              >
                <Image
                  src="/icon-192x192.png"
                  alt="다온큐 로고"
                  width={36}
                  height={36}
                  unoptimized
                  className="w-9 h-9 object-contain shrink-0 group-hover:scale-105 transition-transform logo-light"
                />
                <Image
                  src="/icon-192x192-dark.png"
                  alt="다온큐 로고"
                  width={36}
                  height={36}
                  unoptimized
                  className="w-9 h-9 object-contain shrink-0 group-hover:scale-105 transition-transform logo-dark"
                />

                <div data-sidebar-full-only="true" className="flex flex-col min-w-0 overflow-hidden">
                  <span className="text-[17px] font-bold tracking-tight text-on-surface leading-tight truncate">
                    다온큐
                  </span>
                  <span className="text-[10px] text-on-surface-variant font-medium tracking-wide truncate">
                    All-in-One Workspace
                  </span>
                </div>
              </Link>

              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container md:hidden cursor-pointer shrink-0"
                title="메뉴 닫기"
              >
                <X size={20} />
              </button>

              <div className="hidden md:flex items-center gap-0.5 bg-surface-container-low p-0.5 rounded-lg border border-outline-variant/60 shrink-0">
                <button
                  type="button"
                  onClick={() => handleModeSelect("hidden")}
                  className="p-1 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                  title="사이드바 완전히 숨기기 (0px)"
                >
                  <EyeOff size={13} />
                </button>
              </div>
            </div>
          )}

          <div
            className={`flex items-center bg-surface-container-low p-1 rounded-lg border border-outline-variant/60 gap-1 select-none ${
              isIconOnly ? "flex-col" : "w-full"
            }`}
          >
            <button
              type="button"
              onClick={() => handleModeSelect("icon")}
              className={`flex items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                isIconOnly
                  ? "bg-primary text-on-primary p-1.5 w-full"
                  : "flex-1 py-1 px-2 text-on-surface-variant hover:text-on-surface"
              }`}
              title="아이콘만 표시 모드"
            >
              <PanelLeft size={13} />
              {!isIconOnly && <span>아이콘만</span>}
            </button>
            <button
              type="button"
              onClick={() => handleModeSelect("full")}
              className={`flex items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                !isIconOnly
                  ? "bg-primary text-on-primary flex-1 py-1 px-2"
                  : "p-1.5 w-full text-on-surface-variant hover:text-on-surface"
              }`}
              title="글씨 포함 전체 표시 모드"
            >
              <PanelLeftOpen size={13} />
              {!isIconOnly && <span>글씨 포함</span>}
            </button>
          </div>

          {!isIconOnly && (
            <div data-sidebar-full-only="true" className="relative flex items-center mt-1">
              <Search className="w-4 h-4 absolute left-2.5 text-on-surface-variant pointer-events-none" />
              <input
                type="text"
                placeholder="메뉴 검색..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-surface-container-low pl-8 pr-3 py-2 rounded-lg text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary transition-colors border border-transparent"
              />
            </div>
          )}
        </div>

        <CustomScrollArea
          className="flex-1 min-h-0 py-1"
          isIconOnly={isIconOnly}
          onScroll={() => setHoveredNav(null)}
        >
          <nav className="flex flex-col gap-2">
            {filteredSections.map((section, sIdx) => (
              <div key={section.title} className="flex flex-col gap-1">
                {!isIconOnly && (
                  <div
                    data-sidebar-full-only="true"
                    className="px-3 pt-2 pb-0.5 text-[11px] font-semibold text-on-surface-variant/70"
                  >
                    {section.title}
                  </div>
                )}
                {isIconOnly && sIdx > 0 && (
                  <div className="h-px bg-outline-variant/60 my-1 mx-2" />
                )}

                {section.items.map((item) => {
                  const active = isActive(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => {
                        onCloseMobile();
                        if (item.href === "/exam/subject" && typeof window !== "undefined") {
                          window.dispatchEvent(new CustomEvent("daonq:reset-exam-selection"));
                        }
                      }}
                      onMouseEnter={(e) => handleMouseEnterItem(e, item.label)}
                      onMouseLeave={handleMouseLeaveItem}
                      className={`group relative flex items-center rounded-lg transition-colors font-semibold text-sm ${
                        isIconOnly
                          ? "justify-center w-10 h-10 mx-auto shrink-0 overflow-visible"
                          : "justify-between px-3 py-2"
                      } ${
                        active
                          ? "bg-surface-container text-on-surface font-bold border border-outline-variant/60"
                          : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                      }`}
                    >
                      {isIconOnly ? (
                        <Icon
                          className={`w-[19px] h-[19px] shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                            active
                              ? "text-primary"
                              : "text-on-surface-variant group-hover:text-on-surface"
                          }`}
                        />
                      ) : (
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`w-[18px] h-[18px] shrink-0 ${
                              active ? "text-primary" : "text-on-surface-variant"
                            }`}
                          />
                          <span data-sidebar-full-only="true" className="truncate whitespace-nowrap">
                            {item.label}
                          </span>
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </CustomScrollArea>

        <SidebarFooter
          isIconOnly={isIconOnly}
          isDark={isDark}
          totalAlarmCount={totalAlarmCount}
          user={mounted ? session?.user : null}
          isAuthLoading={!mounted || sessionStatus === "loading"}
          onToggleTheme={() => setTheme(isDark ? "light" : "dark")}
          onToggleNotifications={() => {
            setIsNotifOpen((prev) => !prev);
            loadNotifications();
            loadPendingFeedback();
          }}
          onCloseMobile={onCloseMobile}
          onMouseEnterItem={handleMouseEnterItem}
          onMouseLeaveItem={handleMouseLeaveItem}
        />
      </aside>

      {mounted &&
        isIconOnly &&
        hoveredNav &&
        createPortal(
          <div
            style={{ top: `${hoveredNav.y}px`, left: `${hoveredNav.x}px` }}
            className="hidden md:flex fixed -translate-y-1/2 items-center px-3 py-1.5 bg-neutral-900 text-white border border-neutral-700/80 rounded-lg text-xs font-semibold whitespace-nowrap z-[999999] pointer-events-none"
          >
            <span className="absolute -left-1.5 top-1/2 -translate-y-1/2 border-y-[5px] border-y-transparent border-r-[6px] border-r-neutral-900" />
            <span className="leading-none">{hoveredNav.label}</span>
          </div>,
          document.body
        )}

      <NotificationCenterWidget
        isOpen={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
        notifications={notifications}
        isLoading={isNotifLoading}
        isAdmin={session?.user?.role === "admin"}
        pendingFeedbackCount={pendingFeedbackCount}
        onRefresh={async () => {
          await Promise.all([loadNotifications(), loadPendingFeedback()]);
        }}
      />
    </>
  );
}
