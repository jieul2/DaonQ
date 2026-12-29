"use client";

import { useSession } from "next-auth/react";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import type { ChatMessageItem } from "./types";
import { useChatChannel } from "./workspace/useChatChannel";
import { ChatHeader } from "./workspace/ChatHeader";
import { ChatMobileChannelBar, ChatSidebar } from "./workspace/ChatSidebar";
import { ChatMessagePanel } from "./workspace/ChatMessagePanel";
import { ChatMessageContextMenu } from "./workspace/ChatMessageContextMenu";

export function ChatView() {
  const { data: session } = useSession();
  const userEmail = session?.user?.email;
  const isAdmin = session?.user?.role === "admin";

  const {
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
  } = useChatChannel({ userEmail });

  const {
    menuState: msgMenuState,
    openContextMenu,
    closeContextMenu,
  } = useContextMenu<ChatMessageItem>();

  return (
    <div className="w-full space-y-4">
      <ChatHeader />

      <div className="rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden flex flex-col h-[calc(100vh-170px)] min-h-[520px]">
        <ChatMobileChannelBar
          activeChannel={activeChannel}
          onSelectChannel={handleSelectChannel}
        />

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[224px_1fr] md:divide-x md:divide-outline-variant">
          <ChatSidebar
            activeChannel={activeChannel}
            myGroups={myGroups}
            onSelectChannel={handleSelectChannel}
          />

          <ChatMessagePanel
            activeChannel={activeChannel}
            messages={uniqueMessages}
            isLoadingMessages={isLoadingMessages}
            userEmail={userEmail}
            isAdmin={isAdmin}
            inputText={inputText}
            onInputChange={setInputText}
            onSend={handleSend}
            onOpenContextMenu={openContextMenu}
            onToggleReaction={handleToggleReaction}
            onCopyContent={handleCopyContent}
            onDeleteMessage={handleDeleteMessage}
          />
        </div>
      </div>

      <ChatMessageContextMenu
        menuState={msgMenuState}
        activeChannel={activeChannel}
        userEmail={userEmail}
        isAdmin={isAdmin}
        onClose={closeContextMenu}
        onToggleReaction={handleToggleReaction}
        onCopyContent={handleCopyContent}
        onDeleteMessage={handleDeleteMessage}
      />
    </div>
  );
}
