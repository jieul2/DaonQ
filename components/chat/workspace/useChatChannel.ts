"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import type { ChatMessageItem } from "../types";
import { DEFAULT_CHAT_CHANNEL, type GroupSummary } from "./types";

interface UseChatChannelParams {
  userEmail?: string | null;
}

export function useChatChannel({ userEmail }: UseChatChannelParams) {
  const [activeChannel, setActiveChannel] = useState<string>(DEFAULT_CHAT_CHANNEL);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loadedChannel, setLoadedChannel] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const [myGroups, setMyGroups] = useState<GroupSummary[]>([]);

  const activeChannelRef = useRef(activeChannel);

  useEffect(() => {
    activeChannelRef.current = activeChannel;
  }, [activeChannel]);

  // 1. 내 그룹 목록 조회
  useEffect(() => {
    let ignore = false;
    async function fetchGroups() {
      try {
        const res = await fetch("/api/groups");
        if (res.ok && !ignore) {
          const data = await res.json();
          setMyGroups(data.myGroups || []);
        }
      } catch (e) {
        console.error(e);
      }
    }
    fetchGroups();
    return () => {
      ignore = true;
    };
  }, []);

  // 2. 채널별 메시지 독립 로드 및 실시간 SSE 동기화 (방 전환 시 이전 방 메시지 혼입 차단)
  useEffect(() => {
    let ignore = false;
    const currentChannel = activeChannel;

    async function loadMessages() {
      try {
        const res = await fetch(
          `/api/chat?groupId=global&channel=${encodeURIComponent(currentChannel)}`
        );
        if (res.ok && !ignore) {
          const data = await res.json();
          const list: ChatMessageItem[] = Array.isArray(data.messages) ? data.messages : [];
          setMessages(list);
          setLoadedChannel(currentChannel);
        }
      } catch (err) {
        console.error(err);
      }
    }

    loadMessages();

    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource(
        `/api/chat/stream?groupId=global&channel=${encodeURIComponent(currentChannel)}`
      );

      eventSource.onmessage = (event) => {
        try {
          if (!event.data || event.data.startsWith(":")) return;
          const payload = JSON.parse(event.data);
          if (ignore || activeChannelRef.current !== currentChannel) return;

          if (payload?.type === "delete_message" && payload.messageId) {
            const targetId = String(payload.messageId);
            setMessages((prev) => prev.filter((m) => String(m._id) !== targetId));
            return;
          }

          if (payload?.type === "update_message" && payload.message?._id) {
            const updated: ChatMessageItem = payload.message;
            if (updated.channelName && updated.channelName !== currentChannel) return;
            const targetId = String(updated._id);
            setMessages((prev) =>
              prev.map((m) => (String(m._id) === targetId ? { ...m, ...updated } : m))
            );
            return;
          }

          if (payload && payload._id) {
            if (payload.channelName && payload.channelName !== currentChannel) return;
            const idStr = String(payload._id);
            setMessages((prev) => {
              if (prev.some((m) => String(m._id) === idStr)) return prev;
              return [...prev, payload];
            });
          }
        } catch (parseErr) {
          console.error("SSE message parse error:", parseErr);
        }
      };
    } catch (sseErr) {
      console.warn("EventSource not supported or failed to connect:", sseErr);
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        loadMessages();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      ignore = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [activeChannel]);

  const handleSelectChannel = useCallback(
    (ch: string) => {
      if (ch === activeChannel) return;
      setMessages([]);
      setLoadedChannel(null);
      setActiveChannel(ch);
    },
    [activeChannel]
  );

  // 현재 활성 채널 메시지만 중복 없이 정렬
  const uniqueMessages = useMemo(() => {
    const map = new Map<string, ChatMessageItem>();
    messages.forEach((m) => {
      if (!m || !m._id) return;
      if (m.channelName && m.channelName !== activeChannel) return;
      map.set(String(m._id), m);
    });
    return Array.from(map.values()).sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [messages, activeChannel]);

  const isLoadingMessages = loadedChannel !== activeChannel;

  // 3. 메시지 전송
  const handleSend = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!inputText.trim()) return;

      const sendingChannel = activeChannel;
      const sendingContent = inputText.trim();
      setInputText("");

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            groupId: "global",
            channelName: sendingChannel,
            content: sendingContent,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          const createdMsg = data.message;
          if (createdMsg && createdMsg._id && activeChannelRef.current === sendingChannel) {
            const idStr = String(createdMsg._id);
            setMessages((prev) => {
              if (prev.some((m) => String(m._id) === idStr)) return prev;
              return [...prev, createdMsg];
            });
          }
        } else {
          toast.error("메시지 전송에 실패했습니다.");
        }
      } catch {
        toast.error("메시지 전송에 실패했습니다.");
      }
    },
    [activeChannel, inputText]
  );

  // 4. 이모티콘 반응 토글
  const handleToggleReaction = useCallback(
    async (messageId: string, emoji: string) => {
      if (!userEmail) {
        toast.info("로그인이 필요합니다.");
        return;
      }

      try {
        const res = await fetch(`/api/chat/${messageId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "toggle_reaction", emoji }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.message?._id) {
            setMessages((prev) =>
              prev.map((m) =>
                String(m._id) === String(data.message._id) ? { ...m, ...data.message } : m
              )
            );
          }
        } else {
          const err = await res.json().catch(() => ({}));
          toast.error(err.error || "반응 등록 실패");
        }
      } catch {
        toast.error("네트워크 오류가 발생했습니다.");
      }
    },
    [userEmail]
  );

  // 5. 메시지 삭제
  const handleDeleteMessage = useCallback(async (msg: ChatMessageItem) => {
    const confirmed = await alertModal.confirm({
      title: "메시지 삭제",
      message: "이 메시지를 삭제하시겠습니까?",
      confirmText: "삭제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/chat/${msg._id}`, { method: "DELETE" });
      if (res.ok) {
        setMessages((prev) => prev.filter((m) => String(m._id) !== String(msg._id)));
        toast.success("메시지가 삭제되었습니다.");
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "삭제 실패");
      }
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    }
  }, []);

  const handleCopyContent = useCallback(async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success("메시지를 복사했습니다.");
    } catch {
      toast.error("복사에 실패했습니다.");
    }
  }, []);

  return {
    activeChannel,
    inputText,
    setInputText,
    myGroups,
    uniqueMessages,
    isLoadingMessages,
    handleSelectChannel,
    handleSend,
    handleToggleReaction,
    handleDeleteMessage,
    handleCopyContent,
  };
}
