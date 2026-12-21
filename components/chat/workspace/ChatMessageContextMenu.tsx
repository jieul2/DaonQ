"use client";

import { Copy, Trash2 } from "lucide-react";
import {
  ContextMenu,
  type ContextMenuHeader,
  type ContextMenuSection,
} from "@/components/common/ContextMenu";
import { CHAT_QUICK_REACTIONS, type ChatMessageItem } from "../types";

interface ChatMessageContextMenuState {
  x: number;
  y: number;
  data: ChatMessageItem;
}

interface ChatMessageContextMenuProps {
  menuState: ChatMessageContextMenuState | null;
  activeChannel: string;
  userEmail?: string | null;
  isAdmin: boolean;
  onClose: () => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onCopyContent: (content: string) => void;
  onDeleteMessage: (message: ChatMessageItem) => void;
}

export function ChatMessageContextMenu({
  menuState,
  activeChannel,
  userEmail,
  isAdmin,
  onClose,
  onToggleReaction,
  onCopyContent,
  onDeleteMessage,
}: ChatMessageContextMenuProps) {
  const targetMessage = menuState?.data;

  const header: ContextMenuHeader | undefined = targetMessage
    ? {
        title: targetMessage.senderName,
        subtitle:
          targetMessage.content.length > 48
            ? `${targetMessage.content.slice(0, 48)}...`
            : targetMessage.content,
        badge: `#${activeChannel}`,
      }
    : undefined;

  const sections: ContextMenuSection[] = targetMessage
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
                onSelect: () => onToggleReaction(targetMessage._id, emoji),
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
              onClick: () => onCopyContent(targetMessage.content),
            },
            ...(userEmail && (targetMessage.senderEmail === userEmail || isAdmin)
              ? [
                  {
                    id: "delete-message",
                    label: "메시지 삭제",
                    icon: <Trash2 size={14} />,
                    variant: "danger" as const,
                    onClick: () => onDeleteMessage(targetMessage),
                  },
                ]
              : []),
          ],
        },
      ]
    : [];

  return (
    <ContextMenu
      isOpen={Boolean(menuState)}
      x={menuState?.x ?? 0}
      y={menuState?.y ?? 0}
      onClose={onClose}
      header={header}
      sections={sections}
    />
  );
}
