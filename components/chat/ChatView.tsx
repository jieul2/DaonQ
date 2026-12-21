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

      <ChatMobileChannelBar
        activeChannel={activeChannel}
        onSelectChannel={handleSelectChannel}
      />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 h-[520px] md:h-[580px]">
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
          inputText={inputText}
          onInputChange={setInputText}
          onSend={handleSend}
          onOpenContextMenu={openContextMenu}
          onToggleReaction={handleToggleReaction}
        />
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
