"use client";

import { useCallback, useEffect, useState } from "react";
import type { NotificationItem } from "@/lib/collaborationTypes";

export function useSidebarNotifications(userEmail?: string | null, userRole?: string | null) {
  const [pendingFeedbackCount, setPendingFeedbackCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [isNotifLoading, setIsNotifLoading] = useState(false);

  const isAdmin = userRole === "admin";

  const loadNotifications = useCallback(
    async (silent = false) => {
      if (!userEmail) return;
      if (!silent) setIsNotifLoading(true);
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.notifications)) {
            setNotifications(data.notifications);
          }
          if (typeof data.unreadCount === "number") {
            setUnreadNotifCount(data.unreadCount);
          }
        }
      } catch {
      } finally {
        if (!silent) setIsNotifLoading(false);
      }
    },
    [userEmail]
  );

  const loadPendingFeedback = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const res = await fetch("/api/feedback?limit=1", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.pendingCount === "number") {
          setPendingFeedbackCount(data.pendingCount);
        }
      }
    } catch {}
  }, [isAdmin]);

  const totalAlarmCount = unreadNotifCount + (isAdmin ? pendingFeedbackCount : 0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("daonq:nav-alarm-count", {
        detail: { total: totalAlarmCount },
      })
    );
  }, [totalAlarmCount]);

  useEffect(() => {
    if (!userEmail && !isAdmin) return;

    const initTimer = setTimeout(() => {
      loadNotifications();
      loadPendingFeedback();
    }, 0);

    let eventSource: EventSource | null = null;
    if (userEmail && typeof EventSource !== "undefined") {
      try {
        eventSource = new EventSource("/api/notifications/stream");
        eventSource.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data) as { type?: string; reason?: string };
            if (payload.type === "notifications") {
              loadNotifications(true);
              if (payload.reason && payload.reason.startsWith("collab_")) {
                window.dispatchEvent(new CustomEvent("daonq:collab-updated"));
              }
            } else if (payload.type === "feedback") {
              loadPendingFeedback();
              window.dispatchEvent(new CustomEvent("daonq:feedback-count-updated"));
            }
          } catch {}
        };
      } catch {}
    }

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        bc = new BroadcastChannel("daonq_notifications");
        bc.onmessage = () => {
          loadNotifications(true);
          loadPendingFeedback();
        };
      } catch {
        bc = null;
      }
    }

    const intervalId = setInterval(() => {
      loadNotifications(true);
      loadPendingFeedback();
    }, 15000);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        loadNotifications(true);
        loadPendingFeedback();
      }
    };

    const handleCustomUpdate = () => {
      loadNotifications(true);
      loadPendingFeedback();
      try {
        bc?.postMessage({ type: "sync", ts: Date.now() });
      } catch {}
    };

    window.addEventListener("daonq:notifications-updated", handleCustomUpdate);
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      clearTimeout(initTimer);
      clearInterval(intervalId);
      if (eventSource) eventSource.close();
      if (bc) bc.close();
      window.removeEventListener("daonq:notifications-updated", handleCustomUpdate);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [userEmail, isAdmin, loadNotifications, loadPendingFeedback]);

  return {
    pendingFeedbackCount,
    notifications,
    totalAlarmCount,
    isNotifLoading,
    loadNotifications,
    loadPendingFeedback,
  };
}
