"use client";

import React, { useEffect, useRef } from "react";
import { Copy, Hash, Send, Trash2 } from "lucide-react";
import { CHAT_QUICK_REACTIONS, type ChatMessageItem } from "../types";

interface ChatMessagePanelProps {
  activeChannel: string;
  messages: ChatMessageItem[];
  isLoadingMessages: boolean;
  userEmail?: string | null;
  isAdmin: boolean;
  inputText: string;
  onInputChange: (value: string) => void;
  onSend: (e: React.FormEvent) => void;
  onOpenContextMenu: (e: React.MouseEvent, message: ChatMessageItem) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onCopyContent: (content: string) => void;
  onDeleteMessage: (message: ChatMessageItem) => void;
}

function getDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function formatDateHeading(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  });
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitial(name: string): string {
  const trimmed = (name || "?").trim();
  return trimmed ? trimmed.slice(0, 1).toUpperCase() : "?";
}

export function ChatMessagePanel({
  activeChannel,
  messages,
  isLoadingMessages,
  userEmail,
  isAdmin,
  inputText,
  onInputChange,
  onSend,
  onOpenContextMenu,
  onToggleReaction,
  onCopyContent,
  onDeleteMessage,
}: ChatMessagePanelProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isLoadingMessages) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoadingMessages]);

  return (
    <div className="flex flex-col min-w-0 min-h-0 bg-surface-container-lowest">
      {/* 채널 상단 바 */}
      <div className="px-4 py-2.5 border-b border-outline-variant flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Hash size={15} className="text-on-surface-variant shrink-0" />
          <h2 className="text-sm font-semibold text-on-surface truncate">{activeChannel}</h2>
        </div>
        <span className="text-xs text-on-surface-variant tabular-nums shrink-0">
          {isLoadingMessages ? "불러오는 중..." : `${messages.length}건`}
        </span>
      </div>

      {/* 메시지 스트림 (Slack / Linear 스타일) */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {isLoadingMessages ? (
          <div className="h-full flex items-center justify-center text-xs text-on-surface-variant">
            메시지를 불러오는 중...
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-on-surface-variant gap-1">
            <p className="text-sm font-medium text-on-surface">#{activeChannel}</p>
            <p className="text-xs">아직 메시지가 없습니다. 첫 메시지를 남겨보세요.</p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {messages.map((msg, idx) => {
              const prev = idx > 0 ? messages[idx - 1] : null;
              const dateKey = getDateKey(msg.createdAt);
              const prevDateKey = prev ? getDateKey(prev.createdAt) : "";
              const showDateDivider = idx === 0 || (dateKey && dateKey !== prevDateKey);

              const timeDiffMs = prev
                ? new Date(msg.createdAt).getTime() - new Date(prev.createdAt).getTime()
                : Infinity;
              const isGrouped =
                !showDateDivider &&
                Boolean(prev) &&
                prev!.senderEmail === msg.senderEmail &&
                timeDiffMs < 5 * 60 * 1000;

              const isMine = Boolean(userEmail && msg.senderEmail === userEmail);
              const canDelete = Boolean(isMine || isAdmin);
              const reactions = Array.isArray(msg.reactions) ? msg.reactions : [];

              return (
                <React.Fragment key={msg._id || `msg-${idx}`}>
                  {showDateDivider && (
                    <div className="flex items-center gap-3 py-3">
                      <span className="h-px flex-1 bg-outline-variant/70" />
                      <span className="text-[11px] font-medium text-on-surface-variant tabular-nums shrink-0">
                        {formatDateHeading(msg.createdAt)}
                      </span>
                      <span className="h-px flex-1 bg-outline-variant/70" />
                    </div>
                  )}

                  <div
                    onContextMenu={(e) => onOpenContextMenu(e, msg)}
                    className={`group relative flex gap-3 px-2 -mx-2 rounded-md hover:bg-surface-container-low/65 transition-colors ${
                      isGrouped ? "py-0.5" : "pt-2 pb-1 mt-1"
                    }`}
                  >
                    {/* 아바타 또는 연속 시간 */}
                    <div className="w-8 shrink-0 flex justify-center">
                      {isGrouped ? (
                        <span className="text-[11px] text-on-surface-variant/0 group-hover:text-on-surface-variant tabular-nums leading-6 transition-colors select-none">
                          {formatTime(msg.createdAt).slice(-5)}
                        </span>
                      ) : (
                        <div
                          className={`w-8 h-8 rounded-md flex items-center justify-center text-xs font-semibold shrink-0 mt-0.5 ${
                            isMine
                              ? "bg-primary/15 text-primary"
                              : "bg-surface-container text-on-surface-variant"
                          }`}
                        >
                          {getInitial(msg.senderName)}
                        </div>
                      )}
                    </div>

                    {/* 본문 */}
                    <div className="flex-1 min-w-0">
                      {!isGrouped && (
                        <div className="flex items-baseline gap-2 mb-0.5">
                          <span className="text-sm font-semibold text-on-surface">
                            {msg.senderName}
                          </span>
                          <span className="text-[11px] text-on-surface-variant tabular-nums">
                            {formatTime(msg.createdAt)}
                          </span>
                        </div>
                      )}

                      <p className="text-sm text-on-surface leading-relaxed whitespace-pre-wrap break-words">
                        {msg.content}
                      </p>

                      {reactions.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 mt-1.5">
                          {reactions.map((r) => {
                            const reactedByMe = Boolean(userEmail && r.users.includes(userEmail));
                            return (
                              <button
                                key={r.emoji}
                                type="button"
                                onClick={() => onToggleReaction(msg._id, r.emoji)}
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[11px] border cursor-pointer transition-colors ${
                                  reactedByMe
                                    ? "bg-primary/12 border-primary/40 text-primary font-medium"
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

                    {/* 호버 퀵 액션 */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute right-2 -top-2.5 flex items-center gap-0.5 rounded-md border border-outline-variant bg-surface-container-lowest p-0.5 shadow-sm z-10">
                      {CHAT_QUICK_REACTIONS.slice(0, 3).map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => onToggleReaction(msg._id, emoji)}
                          className="w-6 h-6 flex items-center justify-center rounded text-xs hover:bg-surface-container-low cursor-pointer"
                          title={`반응 ${emoji}`}
                        >
                          {emoji}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => onCopyContent(msg.content)}
                        aria-label="복사"
                        title="복사"
                        className="w-6 h-6 flex items-center justify-center rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
                      >
                        <Copy size={12} />
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDeleteMessage(msg)}
                          aria-label="삭제"
                          title="삭제"
                          className="w-6 h-6 flex items-center justify-center rounded text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 입력 바 */}
      <form
        onSubmit={onSend}
        className="px-4 py-3 border-t border-outline-variant shrink-0 bg-surface-container-lowest"
      >
        <div className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-low/50 px-3 py-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-colors">
          <input
            type="text"
            value={inputText}
            onChange={(e) => onInputChange(e.target.value)}
            placeholder={`#${activeChannel}에 메시지 보내기`}
            aria-label="메시지 입력"
            className="flex-1 bg-transparent py-1 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            aria-label="전송"
            className="p-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed transition-opacity cursor-pointer shrink-0"
          >
            <Send size={14} />
          </button>
        </div>
      </form>
    </div>
  );
}
