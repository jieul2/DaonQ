"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Hash, Send } from "lucide-react";
import { CustomScrollArea } from "@/components/common/CustomScrollArea";
import { CHAT_CHANNELS, DEFAULT_CHAT_CHANNEL, type GroupSummary } from "@/components/chat/workspace/types";
import { getDaonqStorage } from "@/lib/storage";
import type { ChatMessageItem } from "./types";

interface ChatRoomOption {
  key: string;
  groupId: string;
  channel: string;
  label: string;
}

const STORAGE_KEY = "daonq_dashboard_chat_room";

function parseRoomKey(key: string): { groupId: string; channel: string } {
  const sepIdx = key.indexOf("::");
  if (sepIdx === -1) return { groupId: "global", channel: DEFAULT_CHAT_CHANNEL };
  return {
    groupId: key.slice(0, sepIdx) || "global",
    channel: key.slice(sepIdx + 2) || DEFAULT_CHAT_CHANNEL,
  };
}

// 채팅 위젯 (채널/스터디 그룹 전환 및 실시간 SSE 연동)
export function ChatWidget() {
  const [selectedKey, setSelectedKey] = useState<string>(`global::${DEFAULT_CHAT_CHANNEL}`);
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [inputMsg, setInputMsg] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (typeof window === "undefined") return;
      const saved = getDaonqStorage(STORAGE_KEY);
      if (saved && saved.includes("::")) {
        setSelectedKey(saved);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let ignore = false;
    async function fetchGroups() {
      try {
        const res = await fetch("/api/groups");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data.myGroups)) {
            setGroups(data.myGroups);
          }
        }
      } catch {}
    }
    fetchGroups();
    return () => {
      ignore = true;
    };
  }, []);

  const roomOptions = useMemo<ChatRoomOption[]>(() => {
    const globalRooms = CHAT_CHANNELS.map((ch) => ({
      key: `global::${ch}`,
      groupId: "global",
      channel: ch,
      label: `# ${ch}`,
    }));
    const groupRooms = groups.map((g) => ({
      key: `${g._id}::일반`,
      groupId: g._id,
      channel: "일반",
      label: `그룹 · ${g.name}`,
    }));
    return [...globalRooms, ...groupRooms];
  }, [groups]);

  const activeRoom = useMemo(() => {
    const found = roomOptions.find((r) => r.key === selectedKey);
    if (found) return found;
    const parsed = parseRoomKey(selectedKey);
    return {
      key: selectedKey,
      groupId: parsed.groupId,
      channel: parsed.channel,
      label: parsed.groupId === "global" ? `# ${parsed.channel}` : "그룹 채팅",
    };
  }, [roomOptions, selectedKey]);

  const fetchChat = useCallback(async (groupId: string, channel: string) => {
    try {
      const res = await fetch(
        `/api/chat?groupId=${encodeURIComponent(groupId)}&channel=${encodeURIComponent(channel)}&limit=50`
      );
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
    const { groupId, channel } = activeRoom;

    async function loadChat() {
      try {
        const res = await fetch(
          `/api/chat?groupId=${encodeURIComponent(groupId)}&channel=${encodeURIComponent(channel)}&limit=50`
        );
        if (res.ok && !ignore) {
          const data = await res.json();
          const list: ChatMessageItem[] = Array.isArray(data.messages) ? data.messages : [];
          setMessages(list);
        }
      } catch {}
      if (!ignore) setIsLoading(false);
    }
    loadChat();

    try {
      eventSource = new EventSource(
        `/api/chat/stream?groupId=${encodeURIComponent(groupId)}&channel=${encodeURIComponent(channel)}`
      );
      eventSource.onmessage = (event) => {
        try {
          if (!event.data || event.data.startsWith(":")) return;
          const payload = JSON.parse(event.data);
          if (payload?.type === "delete_message" && payload.messageId) {
            setMessages((prev) => prev.filter((m) => String(m._id) !== String(payload.messageId)));
            return;
          }
          if (payload?.type === "update_message" && payload.message?._id) {
            setMessages((prev) =>
              prev.map((m) =>
                String(m._id) === String(payload.message._id) ? payload.message : m
              )
            );
            return;
          }
          if (payload && payload._id) {
            const idStr = String(payload._id);
            setMessages((prev) => {
              if (prev.some((m) => String(m._id) === idStr)) return prev;
              return [...prev, payload];
            });
          }
        } catch {}
      };
    } catch (sseErr) {
      console.warn("Dashboard Chat SSE error:", sseErr);
    }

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
  }, [activeRoom]);

  const handleRoomChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextKey = e.target.value;
    setSelectedKey(nextKey);
    setMessages([]);
    setIsLoading(true);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, nextKey);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputMsg.trim();
    if (!text) return;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId: activeRoom.groupId,
          channelName: activeRoom.channel,
          content: text,
        }),
      });
      if (res.ok) {
        setInputMsg("");
        fetchChat(activeRoom.groupId, activeRoom.channel);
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
    <div className="flex flex-col justify-between h-full gap-2">
      {/* 현재 채팅방 표시 & 전환 */}
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-outline-variant/60 shrink-0">
        <div className="flex items-center gap-1 min-w-0 text-[11px] text-on-surface-variant">
          <Hash size={12} className="text-primary shrink-0" />
          <span className="truncate font-medium text-on-surface">
            {activeRoom.label.replace(/^#\s*/, "")}
          </span>
        </div>
        <select
          value={activeRoom.key}
          onChange={handleRoomChange}
          aria-label="채팅방 선택"
          className="max-w-[140px] text-[11px] font-medium bg-surface-container-lowest border border-outline-variant rounded-md px-1.5 py-0.5 text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer shrink-0"
        >
          <optgroup label="공용 채널">
            {roomOptions
              .filter((r) => r.groupId === "global")
              .map((r) => (
                <option key={r.key} value={r.key}>
                  {r.channel}
                </option>
              ))}
          </optgroup>
          {roomOptions.some((r) => r.groupId !== "global") && (
            <optgroup label="내 스터디 그룹">
              {roomOptions
                .filter((r) => r.groupId !== "global")
                .map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.label.replace(/^그룹 · /, "")}
                  </option>
                ))}
            </optgroup>
          )}
        </select>
      </div>

      <CustomScrollArea className="flex-1 min-h-0" viewportClassName="space-y-1 pr-1.5">
        {isLoading ? (
          <div className="h-full flex items-center justify-center ui-caption">채팅 로딩 중...</div>
        ) : uniqueMessages.length === 0 ? (
          <div className="h-full flex items-center justify-center ui-empty-state py-4">
            아직 메시지가 없습니다.
          </div>
        ) : (
          uniqueMessages.map((m, idx) => (
            <div
              key={m._id || `dash-msg-${idx}`}
              className="py-1 px-1 rounded text-xs flex items-start gap-1.5"
            >
              <span className="font-semibold text-primary shrink-0">{m.senderName}:</span>
              <span className="text-on-surface break-words min-w-0">{m.content}</span>
            </div>
          ))
        )}
      </CustomScrollArea>

      <form onSubmit={handleSendChat} className="flex items-center gap-1.5 pt-1 border-t border-outline-variant/60">
        <input
          type="text"
          value={inputMsg}
          onChange={(e) => setInputMsg(e.target.value)}
          placeholder={`${activeRoom.channel}에 메시지...`}
          className="flex-1 min-w-0 px-2.5 py-1.5 bg-surface-container-low/70 border border-outline-variant rounded-md text-xs text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        />
        <button
          type="submit"
          className="p-1.5 bg-primary text-on-primary rounded-md hover:opacity-90 transition-opacity cursor-pointer shrink-0"
          title="전송"
          aria-label="메시지 전송"
        >
          <Send size={13} />
        </button>
      </form>
    </div>
  );
}
