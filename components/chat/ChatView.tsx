"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  ShieldCheck,
  MessageSquare,
  Send,
  Users,
  Hash,
  ExternalLink,
  Copy,
  Trash2,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import {
  ContextMenu,
  type ContextMenuHeader,
  type ContextMenuSection,
} from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { CHAT_QUICK_REACTIONS, type ChatMessageItem } from "./types";

interface GroupSummary {
  _id: string;
  name: string;
  category: string;
}

const CHANNELS = ["전체 라운지", "기출 풀이 Q&A", "공부 인증", "스터디 모집"];

export function ChatView() {
  const { data: session } = useSession();
  const userEmail = session?.user?.email;
  const isAdmin = session?.user?.role === "admin";

  const [activeChannel, setActiveChannel] = useState("전체 라운지");
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loadedChannel, setLoadedChannel] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const [myGroups, setMyGroups] = useState<GroupSummary[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const activeChannelRef = useRef(activeChannel);

  useEffect(() => {
    activeChannelRef.current = activeChannel;
  }, [activeChannel]);

  const {
    menuState: msgMenuState,
    openContextMenu,
    closeContextMenu,
  } = useContextMenu<ChatMessageItem>();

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

  const handleSelectChannel = (ch: string) => {
    if (ch === activeChannel) return;
    setMessages([]);
    setLoadedChannel(null);
    setActiveChannel(ch);
  };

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

  useEffect(() => {
    if (!isLoadingMessages) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [uniqueMessages, isLoadingMessages]);

  // 3. 메시지 전송
  const handleSend = async (e: React.FormEvent) => {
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
  };

  // 4. 이모티콘 반응 토글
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
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "반응 등록 실패");
      }
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    }
  };

  // 5. 메시지 삭제
  const handleDeleteMessage = async (msg: ChatMessageItem) => {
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
  };

  const handleCopyContent = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success("메시지를 복사했습니다.");
    } catch {
      toast.error("복사에 실패했습니다.");
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* 상단 플랫 헤더 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="min-w-0 flex-1 w-full">
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <h1 className="ui-page-title text-on-surface break-keep">스터디 라운지 & 그룹 채팅</h1>
            <span className="ui-badge inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-container text-primary border border-outline-variant font-semibold shrink-0">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" />
              실시간 라운지
            </span>
          </div>
          <p className="ui-page-subtitle block mt-0.5 break-keep text-xs sm:text-sm text-on-surface-variant line-clamp-2 md:line-clamp-none">
            채널별로 구분된 실시간 채팅을 나누고, 메시지 우클릭으로 이모티콘 반응과 삭제를 이용하세요.
          </p>
        </div>

        <Link
          href="/groups"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary font-medium ui-button hover:opacity-90 transition-all cursor-pointer self-start md:self-auto shrink-0"
        >
          <Users size={13} />
          <span>스터디 그룹 관리</span>
        </Link>
      </div>

      {/* 모바일 전용 상단 수평 채널 칩 바 */}
      <div className="flex md:hidden items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none pb-1">
        {CHANNELS.map((ch) => (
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

      {/* 2열 구조 (채널 + 채팅 화면) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 h-[520px] md:h-[580px]">
        {/* 좌측 채널 및 소속 그룹 (데스크톱 전용) */}
        <div className="hidden md:flex md:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-xl p-3 flex-col justify-between overflow-y-auto">
          <div className="space-y-4">
            <div>
              <span className="ui-caption font-bold text-on-surface-variant px-1 block mb-1">
                공개 라운지 채널
              </span>
              <div className="space-y-1">
                {CHANNELS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => handleSelectChannel(ch)}
                    className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg ui-body transition-colors cursor-pointer text-left ${
                      activeChannel === ch
                        ? "bg-surface-container text-primary font-semibold"
                        : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                    }`}
                  >
                    <Hash
                      size={14}
                      className={activeChannel === ch ? "text-primary" : "text-on-surface-variant"}
                    />
                    <span>{ch}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-outline-variant">
              <div className="flex items-center justify-between px-1 mb-1.5">
                <span className="ui-caption font-bold text-on-surface-variant">
                  내 스터디 그룹 ({myGroups.length})
                </span>
                <Link href="/groups" className="text-[11px] text-primary hover:underline">
                  전체보기
                </Link>
              </div>

              {myGroups.length === 0 ? (
                <div className="p-3 text-center bg-surface-container-low rounded-lg text-xs text-on-surface-variant">
                  참여 중인 스터디 그룹이 없습니다.
                </div>
              ) : (
                <div className="space-y-1">
                  {myGroups.map((g) => (
                    <Link
                      key={g._id}
                      href={`/groups/${g._id}`}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container border border-outline-variant/60 text-xs transition-colors group"
                    >
                      <div className="flex items-center gap-1.5">
                        <Users size={12} className="text-secondary" />
                        <span className="font-semibold text-on-surface group-hover:text-primary transition-colors">
                          {g.name}
                        </span>
                      </div>
                      <ExternalLink size={11} className="text-on-surface-variant" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="p-2.5 bg-surface-container-low rounded-lg text-xs text-on-surface-variant">
            메시지를 우클릭하면 이모티콘 반응 추가·복사·삭제가 가능합니다.
          </div>
        </div>

        {/* 우측 채팅 영역 */}
        <div className="md:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-outline-variant flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Hash size={16} className="text-primary" />
              <span className="ui-card-title text-on-surface">{activeChannel}</span>
            </div>
            <span className="text-[11px] text-on-surface-variant">
              {isLoadingMessages ? "불러오는 중..." : `${uniqueMessages.length}개 메시지`}
            </span>
          </div>

          {/* 메시지 스트림 */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {isLoadingMessages ? (
              <div className="h-full flex items-center justify-center text-xs text-on-surface-variant">
                #{activeChannel} 채널 메시지를 불러오는 중...
              </div>
            ) : uniqueMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-on-surface-variant gap-2">
                <MessageSquare size={24} className="opacity-40" />
                <p className="ui-body">#{activeChannel} 채널에 아직 메시지가 없습니다.</p>
                <p className="ui-caption">동료 학습자들에게 인사를 건네보세요.</p>
              </div>
            ) : (
              uniqueMessages.map((msg: ChatMessageItem, idx: number) => {
                const isMine = msg.senderEmail === userEmail;
                const reactions = Array.isArray(msg.reactions) ? msg.reactions : [];

                return (
                  <div
                    key={msg._id || `msg-${idx}`}
                    className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                  >
                    <div className="flex items-center gap-1.5 text-[10px] text-on-surface-variant px-1 mb-0.5">
                      <span className="font-semibold">{msg.senderName}</span>
                      <span>
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <div
                      onContextMenu={(e) => openContextMenu(e, msg)}
                      className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed cursor-context-menu whitespace-pre-wrap break-words ${
                        isMine
                          ? "bg-primary text-on-primary rounded-tr-none"
                          : "bg-surface-container text-on-surface rounded-tl-none border border-outline-variant"
                      }`}
                      title="우클릭하여 반응 추가 또는 삭제"
                    >
                      {msg.content}
                    </div>
                    {reactions.length > 0 && (
                      <div
                        className={`flex flex-wrap items-center gap-1 mt-1 px-1 ${
                          isMine ? "justify-end" : "justify-start"
                        }`}
                      >
                        {reactions.map((r) => {
                          const reactedByMe = Boolean(userEmail && r.users.includes(userEmail));
                          return (
                            <button
                              key={r.emoji}
                              type="button"
                              onClick={() => handleToggleReaction(msg._id, r.emoji)}
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[11px] border cursor-pointer transition-colors ${
                                reactedByMe
                                  ? "bg-primary/15 border-primary text-primary font-semibold"
                                  : "bg-surface-container-low border-outline-variant text-on-surface-variant hover:bg-surface-container"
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
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSend}
            className="p-3 border-t border-outline-variant flex items-center gap-2 bg-surface-container-lowest"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={`#${activeChannel} 채널에 메시지 입력...`}
              className="flex-1 px-3.5 py-2.5 bg-surface-container-low border border-outline-variant rounded-xl text-xs text-on-surface outline-hidden focus:border-primary transition-colors"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="p-2.5 bg-primary disabled:opacity-40 text-on-primary rounded-xl hover:opacity-90 transition-opacity cursor-pointer shrink-0"
              aria-label="메시지 전송"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      </div>

      {/* 메시지 우클릭 컨텍스트 메뉴 (이모티콘 반응 / 복사 / 삭제) */}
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
                  id: "chat-reactions",
                  items: [
                    {
                      type: "pills",
                      id: "quick-reactions",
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
                  id: "chat-actions",
                  items: [
                    {
                      id: "copy-message",
                      label: "메시지 복사",
                      icon: <Copy size={14} />,
                      onClick: () => handleCopyContent(msgMenuState.data.content),
                    },
                    ...(userEmail &&
                    (msgMenuState.data.senderEmail === userEmail || isAdmin)
                      ? [
                          {
                            id: "delete-message",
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
