"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Send } from "lucide-react";
import { CustomScrollArea } from "@/components/common/CustomScrollArea";
import type { ChatMessageItem } from "./types";

// 채팅 위젯 (실제 /api/chat DB 실시간 SSE 연동 및 대시보드 퀵 메시지 전송)
export function ChatWidget() {
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [inputMsg, setInputMsg] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const fetchChat = useCallback(async () => {
    try {
      const res = await fetch("/api/chat?groupId=global&limit=20");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
      }
    } catch {}
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let ignore = false;
    let eventSource: EventSource | null = null;

    async function loadChat() {
      try {
        const res = await fetch("/api/chat?groupId=global&limit=20");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data.messages)) {
            const list: ChatMessageItem[] = data.messages;
            setMessages((prev) => {
              const map = new Map<string, ChatMessageItem>();
              list.forEach((m) => {
                if (m && m._id) map.set(String(m._id), m);
              });
              prev.forEach((m) => {
                if (m && m._id && !map.has(String(m._id))) {
                  map.set(String(m._id), m);
                }
              });
              return Array.from(map.values()).sort(
                (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
              );
            });
          }
        }
      } catch {}
      if (!ignore) setIsLoading(false);
    }
    loadChat();

    // 실시간 SSE 연결 (새 메시지 도착 시 서버에서 즉각 푸시)
    try {
      eventSource = new EventSource("/api/chat/stream?groupId=global");
      eventSource.onmessage = (event) => {
        try {
          if (!event.data || event.data.startsWith(":")) return;
          const newMsg = JSON.parse(event.data);
          if (newMsg && newMsg._id) {
            const idStr = String(newMsg._id);
            setMessages((prev) => {
              if (prev.some((m) => String(m._id) === idStr)) return prev;
              return [...prev, newMsg];
            });
          }
        } catch {}
      };
    } catch (sseErr) {
      console.warn("Dashboard Chat SSE error:", sseErr);
    }

    // 탭 복귀/화면 활성화 시 1회 최신 동기화
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        loadChat();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      ignore = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (eventSource) eventSource.close();
    };
  }, []);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputMsg.trim();
    if (!text) return;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId: "global",
          channelName: "일반",
          content: text,
        }),
      });
      if (res.ok) {
        setInputMsg("");
        fetchChat();
      }
    } catch {}
  };

  const uniqueMessages = useMemo(() => {
    const map = new Map<string, ChatMessageItem>();
    messages.forEach((m) => {
      if (m && m._id) {
        map.set(String(m._id), m);
      }
    });
    return Array.from(map.values()).sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [messages]);

  return (
    <div className="flex flex-col justify-between h-full space-y-2">
      <CustomScrollArea className="flex-1 min-h-0" viewportClassName="space-y-1.5 pr-1.5">
        {isLoading ? (
          <div className="h-full flex items-center justify-center ui-caption">채팅 로딩 중...</div>
        ) : uniqueMessages.length === 0 ? (
          <div className="h-full flex items-center justify-center ui-empty-state py-4">
            아직 메시지가 없습니다. 첫 메시지를 남겨 주세요.
          </div>
        ) : (
          uniqueMessages.map((m, idx) => (
            <div
              key={m._id || `dash-msg-${idx}`}
              className="p-1 rounded text-xs flex items-start gap-1.5"
            >
              <span className="font-bold text-primary shrink-0">{m.senderName}:</span>
              <span className="text-on-surface truncate">{m.content}</span>
            </div>
          ))
        )}
      </CustomScrollArea>

      {/* 대시보드 인라인 퀵 채팅 입력창 */}
      <form onSubmit={handleSendChat} className="flex items-center gap-1.5 pt-1">
        <input
          type="text"
          value={inputMsg}
          onChange={(e) => setInputMsg(e.target.value)}
          placeholder="라운지에 메시지 전송..."
          className="flex-1 px-2.5 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-on-surface placeholder:text-on-surface-variant/60 focus:outline-hidden focus:border-primary font-medium"
        />
        <button
          type="submit"
          className="p-1.5 bg-primary text-on-primary rounded-lg hover:opacity-90 transition-opacity cursor-pointer shadow-xs shrink-0"
          title="전송"
        >
          <Send size={13} />
        </button>
      </form>
    </div>
  );
}
