"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Copy, Hash, MessageSquare, Send, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import {
  ContextMenu,
  type ContextMenuHeader,
  type ContextMenuSection,
} from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { CHAT_QUICK_REACTIONS } from "@/components/chat/types";
import type { GroupChatMsg } from "./types";

interface GroupChatTabProps {
  groupId: string;
  channels: string[];
  userEmail?: string | null;
  isAdmin: boolean;
}

export function GroupChatTab({ groupId, channels, userEmail, isAdmin }: GroupChatTabProps) {
  const [activeChannel, setActiveChannel] = useState(channels[0] || "일반");
  const [messages, setMessages] = useState<GroupChatMsg[]>([]);
  const [loadedChannel, setLoadedChannel] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const activeChannelRef = useRef(activeChannel);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const {
    menuState: msgMenuState,
    openContextMenu,
    closeContextMenu,
  } = useContextMenu<GroupChatMsg>();

  useEffect(() => {
    activeChannelRef.current = activeChannel;
  }, [activeChannel]);

  useEffect(() => {
    let ignore = false;
    let eventSource: EventSource | null = null;
    const currentChannel = activeChannel;

    async function loadMessages() {
      try {
        const res = await fetch(
          `/api/chat?groupId=${groupId}&channel=${encodeURIComponent(currentChannel)}`
        );
        if (res.ok && !ignore) {
          const data = await res.json();
          setMessages(Array.isArray(data.messages) ? data.messages : []);
          setLoadedChannel(currentChannel);
        }
      } catch {}
    }

    loadMessages();

    try {
      eventSource = new EventSource(
        `/api/chat/stream?groupId=${encodeURIComponent(groupId)}&channel=${encodeURIComponent(currentChannel)}`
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
            const updated: GroupChatMsg = payload.message;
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
        } catch {}
      };
    } catch {}

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") loadMessages();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      ignore = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (eventSource) eventSource.close();
    };
  }, [groupId, activeChannel]);

  const handleSelectChannel = (ch: string) => {
    if (ch === activeChannel) return;
    setMessages([]);
    setLoadedChannel(null);
    setActiveChannel(ch);
  };

  const handleToggleReaction = async (messageId: string, emoji: string) => {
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
      }
    } catch {
      toast.error("반응 처리 실패");
    }
  };

  const handleDeleteMessage = async (msg: GroupChatMsg) => {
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
      toast.error("네트워크 오류");
    }
  };

  const uniqueMessages = useMemo(() => {
    const map = new Map<string, GroupChatMsg>();
    messages.forEach((m) => {
      if (!m || !m._id) return;
      if (m.channelName && m.channelName !== activeChannel) return;
      map.set(String(m._id), m);
    });
    return Array.from(map.values()).sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [messages, activeChannel]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [uniqueMessages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const content = inputText.trim();
    setInputText("");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupId, channelName: activeChannel, content }),
      });

      if (res.ok) {
        const data = await res.json();
        const createdMsg = data.message;
        if (createdMsg && createdMsg._id) {
          const idStr = String(createdMsg._id);
          setMessages((prev) => {
            if (prev.some((m) => String(m._id) === idStr)) return prev;
            return [...prev, createdMsg];
          });
        }
      }
    } catch {
      toast.error("메시지 전송에 실패했습니다.");
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex md:hidden items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none pb-1">
        {channels.map((ch) => (
          <button
            key={ch}
            type="button"
            onClick={() => handleSelectChannel(ch)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeChannel === ch
                ? "bg-primary text-on-primary"
                : "bg-surface-container-low text-on-surface-variant hover:text-on-surface border border-outline-variant"
            }`}
          >
            #{ch}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 h-[520px]">
        <div className="hidden md:block md:col-span-3 bg-surface-container-lowest border border-outline-variant rounded-xl p-2 space-y-1">
          <span className="block px-2 py-1 ui-caption font-semibold text-on-surface-variant">
            채널 목록
          </span>
          {channels.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => handleSelectChannel(ch)}
              className={`w-full flex items-center gap-1.5 px-2.5 py-1.5 rounded-md ui-body transition-colors cursor-pointer text-left ${
                activeChannel === ch
                  ? "bg-surface-container text-primary font-semibold"
                  : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
              }`}
            >
              <Hash size={13} className="text-on-surface-variant" />
              <span>{ch}</span>
            </button>
          ))}
        </div>

        <div className="col-span-1 md:col-span-9 bg-surface-container-lowest border border-outline-variant rounded-xl flex flex-col overflow-hidden">
          <div className="px-3 py-2 border-b border-outline-variant flex items-center justify-between">
            <span className="ui-card-title flex items-center gap-1 text-on-surface">
              <Hash size={14} className="text-primary" />
              {activeChannel}
            </span>
            <span className="text-[11px] text-on-surface-variant flex items-center gap-1">
              <ShieldCheck size={12} className="text-emerald-500" />
              그룹 비공개 채널
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {loadedChannel !== activeChannel ? (
              <div className="h-full flex items-center justify-center text-xs text-on-surface-variant">
                #{activeChannel} 채널 메시지를 불러오는 중...
              </div>
            ) : uniqueMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-on-surface-variant gap-1">
                <MessageSquare size={20} className="opacity-40" />
                <span className="ui-caption">#{activeChannel} 채널의 첫 메시지를 남겨보세요.</span>
              </div>
            ) : (
              uniqueMessages.map((m, idx) => {
                const isMine = m.senderEmail === userEmail;
                const reactions = Array.isArray(m.reactions) ? m.reactions : [];
                return (
                  <div
                    key={m._id || `grp-msg-${idx}`}
                    className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                  >
                    <div className="flex items-center gap-1.5 text-[10px] text-on-surface-variant px-1 mb-0.5">
                      <span className="font-semibold">{m.senderName}</span>
                      <span>
                        {new Date(m.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <div
                      onContextMenu={(e) => openContextMenu(e, m)}
                      className={`max-w-[75%] px-3 py-2 rounded-xl text-xs cursor-context-menu whitespace-pre-wrap break-words ${
                        isMine
                          ? "bg-primary text-on-primary rounded-tr-none"
                          : "bg-surface-container text-on-surface rounded-tl-none border border-outline-variant"
                      }`}
                      title="우클릭하여 반응 추가 또는 삭제"
                    >
                      {m.content}
                    </div>
                    {reactions.length > 0 && (
                      <div
                        className={`flex flex-wrap gap-1 mt-1 px-1 ${
                          isMine ? "justify-end" : "justify-start"
                        }`}
                      >
                        {reactions.map((r) => {
                          const reacted = Boolean(userEmail && r.users.includes(userEmail));
                          return (
                            <button
                              key={r.emoji}
                              type="button"
                              onClick={() => handleToggleReaction(m._id, r.emoji)}
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[11px] border cursor-pointer ${
                                reacted
                                  ? "bg-primary/15 border-primary text-primary font-semibold"
                                  : "bg-surface-container-low border-outline-variant text-on-surface-variant"
                              }`}
                            >
                              <span>{r.emoji}</span>
                              <span className="tabular-nums">{r.users.length}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleSendMessage} className="p-2 border-t border-outline-variant flex items-center gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={`#${activeChannel} 채널에 메시지 입력...`}
              className="flex-1 px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-on-surface outline-hidden focus:border-primary"
            />
            <button
              type="submit"
              className="p-2 bg-primary text-on-primary rounded-lg hover:opacity-90 transition-opacity cursor-pointer shrink-0"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      </div>

      <ContextMenu
        isOpen={Boolean(msgMenuState)}
        x={msgMenuState?.x ?? 0}
        y={msgMenuState?.y ?? 0}
        onClose={closeContextMenu}
        header={
          msgMenuState?.data
            ? ({
                title: msgMenuState.data.senderName,
                subtitle:
                  msgMenuState.data.content.length > 48
                    ? `${msgMenuState.data.content.slice(0, 48)}...`
                    : msgMenuState.data.content,
                badge: `#${activeChannel}`,
              } satisfies ContextMenuHeader)
            : undefined
        }
        sections={
          (msgMenuState?.data
            ? [
                {
                  id: "grp-chat-reactions",
                  items: [
                    {
                      type: "pills",
                      id: "grp-quick-reactions",
                      label: "이모티콘 반응",
                      options: CHAT_QUICK_REACTIONS.map((emoji) => ({
                        id: emoji,
                        label: emoji,
                        onSelect: () => handleToggleReaction(msgMenuState.data._id, emoji),
                      })),
                    },
                  ],
                },
                {
                  id: "grp-chat-actions",
                  items: [
                    {
                      id: "grp-copy-message",
                      label: "메시지 복사",
                      icon: <Copy size={14} />,
                      onClick: async () => {
                        try {
                          await navigator.clipboard.writeText(msgMenuState.data.content);
                          toast.success("메시지를 복사했습니다.");
                        } catch {
                          toast.error("복사에 실패했습니다.");
                        }
                      },
                    },
                    ...(userEmail && (msgMenuState.data.senderEmail === userEmail || isAdmin)
                      ? [
                          {
                            id: "grp-delete-message",
                            label: "메시지 삭제",
                            icon: <Trash2 size={14} />,
                            variant: "danger" as const,
                            onClick: () => handleDeleteMessage(msgMenuState.data),
                          },
                        ]
                      : []),
                  ],
                },
              ]
            : []) satisfies ContextMenuSection[]
        }
      />
    </div>
  );
}
