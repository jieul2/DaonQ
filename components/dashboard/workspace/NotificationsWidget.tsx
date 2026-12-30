"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck } from "lucide-react";
import { CustomScrollArea } from "@/components/common/CustomScrollArea";
import {
  getCollabModuleHref,
  dispatchNotificationsUpdated,
  type NotificationItem,
} from "@/lib/collaborationTypes";

function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "방금 전";
  if (mins < 60) return `${mins}분 전`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}일 전`;
  return new Date(isoDate).toLocaleDateString("ko-KR");
}

function resolveNotificationHref(n: NotificationItem): string | null {
  if (!n.moduleType) return null;
  try {
    return getCollabModuleHref(
      n.moduleType as Parameters<typeof getCollabModuleHref>[0],
      n.targetId || ""
    );
  } catch {
    return null;
  }
}

export function NotificationsWidget() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setNotifications(Array.isArray(data.notifications) ? data.notifications.slice(0, 15) : []);
        setUnreadCount(typeof data.unreadCount === "number" ? data.unreadCount : 0);
      }
    } catch {}
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadNotifications();
    }, 0);
    const handleUpdate = () => {
      void loadNotifications();
    };
    window.addEventListener("daonq:notifications-updated", handleUpdate);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("daonq:notifications-updated", handleUpdate);
    };
  }, [loadNotifications]);

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
        dispatchNotificationsUpdated();
      }
    } catch {}
  };

  const handleItemClick = async (n: NotificationItem) => {
    if (!n.isRead) {
      try {
        await fetch("/api/notifications", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: n._id }),
        });
        setNotifications((prev) =>
          prev.map((item) => (item._id === n._id ? { ...item, isRead: true } : item))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
        dispatchNotificationsUpdated();
      } catch {}
    }
    const href = resolveNotificationHref(n);
    if (href) router.push(href);
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center ui-caption">알림 로딩 중...</div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0 gap-2">
      <div className="flex items-center justify-between pb-1.5 border-b border-outline-variant/60 shrink-0 text-[11px]">
        <span className="text-on-surface-variant tabular-nums">
          읽지 않음{" "}
          <strong className={unreadCount > 0 ? "text-primary font-semibold" : "text-on-surface font-medium"}>
            {unreadCount}건
          </strong>
        </span>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1 text-primary font-medium hover:underline cursor-pointer"
          >
            <CheckCheck size={12} />
            <span>모두 읽음</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="flex-1 flex items-center justify-center ui-empty-state">
          새로운 알림이 없습니다.
        </div>
      ) : (
        <CustomScrollArea
          className="flex-1 min-h-0"
          viewportClassName="divide-y divide-outline-variant/50 pr-1.5"
        >
          {notifications.map((n) => (
            <button
              key={n._id}
              type="button"
              onClick={() => handleItemClick(n)}
              className="w-full text-left py-2 px-1.5 -mx-1.5 rounded-md hover:bg-surface-container-low/60 transition-colors cursor-pointer flex items-start justify-between gap-2"
            >
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                    n.isRead ? "bg-outline-variant" : "bg-primary"
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs truncate ${
                      n.isRead ? "text-on-surface-variant" : "text-on-surface font-medium"
                    }`}
                  >
                    {n.targetTitle || n.message || "알림"}
                  </p>
                  {n.message && n.targetTitle && (
                    <p className="text-[11px] text-on-surface-variant truncate mt-0.5">
                      {n.message}
                    </p>
                  )}
                </div>
              </div>
              <span className="text-[11px] text-on-surface-variant tabular-nums shrink-0">
                {formatRelativeTime(n.createdAt)}
              </span>
            </button>
          ))}
        </CustomScrollArea>
      )}
    </div>
  );
}
