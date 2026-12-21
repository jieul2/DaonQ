"use client";

import React, { useEffect, useRef } from "react";
import { Hash, MessageSquare, Send } from "lucide-react";
import type { ChatMessageItem } from "../types";

interface ChatMessagePanelProps {
  activeChannel: string;
  messages: ChatMessageItem[];
  isLoadingMessages: boolean;
  userEmail?: string | null;
  inputText: string;
  onInputChange: (value: string) => void;
  onSend: (e: React.FormEvent) => void;
  onOpenContextMenu: (e: React.MouseEvent, message: ChatMessageItem) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
}

export function ChatMessagePanel({
  activeChannel,
  messages,
  isLoadingMessages,
  userEmail,
  inputText,
  onInputChange,
  onSend,
  onOpenContextMenu,
  onToggleReaction,
}: ChatMessagePanelProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isLoadingMessages) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoadingMessages]);

  return (
    <div className="md:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-xl flex flex-col overflow-hidden">
      <div className="px-4 py-3 border-b border-outline-variant flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Hash size={16} className="text-primary" />
          <span className="ui-card-title text-on-surface">{activeChannel}</span>
        </div>
        <span className="text-[11px] text-on-surface-variant">
          {isLoadingMessages ? "불러오는 중..." : `${messages.length}개 메시지`}
        </span>
      </div>

      {/* 메시지 스트림 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {isLoadingMessages ? (
          <div className="h-full flex items-center justify-center text-xs text-on-surface-variant">
            #{activeChannel} 채널 메시지를 불러오는 중...
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-on-surface-variant gap-2">
            <MessageSquare size={24} className="opacity-40" />
            <p className="ui-body">#{activeChannel} 채널에 아직 메시지가 없습니다.</p>
            <p className="ui-caption">동료 학습자들에게 인사를 건네보세요.</p>
          </div>
        ) : (
          messages.map((msg: ChatMessageItem, idx: number) => {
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
                  onContextMenu={(e) => onOpenContextMenu(e, msg)}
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
                          onClick={() => onToggleReaction(msg._id, r.emoji)}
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
        onSubmit={onSend}
        className="p-3 border-t border-outline-variant flex items-center gap-2 bg-surface-container-lowest"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => onInputChange(e.target.value)}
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
  );
}
