"use client";

import { useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { CollaborationShareModal } from "@/components/collaboration/CollaborationShareModal";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import type { CanvasContextMenuData, CanvasItemData } from "./workspace/types";
import { useCanvasRooms } from "./workspace/useCanvasRooms";
import { useCanvasItems } from "./workspace/useCanvasItems";
import { useCanvasViewport } from "./workspace/useCanvasViewport";
import { useMeetingTimer } from "./workspace/useMeetingTimer";
import { buildCanvasContextMenu } from "./workspace/buildCanvasContextMenu";
import { CanvasRoomGallery } from "./workspace/CanvasRoomGallery";
import { CanvasWorkspaceHeader } from "./workspace/CanvasWorkspaceHeader";
import { CanvasToolbar } from "./workspace/CanvasToolbar";
import { CanvasBoard } from "./workspace/CanvasBoard";
import { CreateRoomModal } from "./workspace/CreateRoomModal";

export function CanvasView() {
  const { data: session } = useSession();
  const userName =
    session?.user?.name || (session?.user?.email ? session.user.email.split("@")[0] : "학습자");

  const searchParams = useSearchParams();
  const selectedRoomId = searchParams.get("id") || null;
  const activeRoomId = selectedRoomId || "default-room";
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const roomsState = useCanvasRooms({ selectedRoomId });
  const itemsState = useCanvasItems({ roomId: selectedRoomId, userName });
  const timer = useMeetingTimer();

  const {
    setActiveSticker,
    handleAddSticky,
    handleAddMeetingCard,
    handleAutoLayout: autoLayoutItems,
    handleDeleteItem: deleteCanvasItem,
  } = itemsState;

  const clearActiveSticker = useCallback(() => {
    setActiveSticker(null);
  }, [setActiveSticker]);

  const viewport = useCanvasViewport({
    enabled: Boolean(selectedRoomId),
    items: itemsState.items,
    setItems: itemsState.setItems,
    onPersistPosition: itemsState.handlePersistPosition,
    onAddSticky: handleAddSticky,
    onAddMeetingCard: handleAddMeetingCard,
    onDeleteItem: deleteCanvasItem,
    onClearSticker: clearActiveSticker,
  });

  const {
    panOffset,
    zoomLevel,
    selectedItemId,
    setSelectedItemId,
    handleResetView,
  } = viewport;

  const {
    menuState: canvasMenuState,
    openContextMenu,
    closeContextMenu,
  } = useContextMenu<CanvasContextMenuData>();

  const handleContextMenu = useCallback(
    (e: React.MouseEvent, targetItem?: CanvasItemData) => {
      openContextMenu(e, {
        type: targetItem ? "item" : "canvas",
        targetItem,
      });
    },
    [openContextMenu],
  );

  const handleAddStickyAtViewport = useCallback(() => {
    handleAddSticky({ panOffset, zoomLevel });
  }, [handleAddSticky, panOffset, zoomLevel]);

  const handleAddMeetingCardAtViewport = useCallback(() => {
    handleAddMeetingCard({ panOffset, zoomLevel });
  }, [handleAddMeetingCard, panOffset, zoomLevel]);

  const handleAutoLayout = useCallback(() => {
    autoLayoutItems(handleResetView);
  }, [autoLayoutItems, handleResetView]);

  const handleDeleteItem = useCallback(
    (id: string) => {
      deleteCanvasItem(id);
      if (selectedItemId === id) {
        setSelectedItemId(null);
      }
    },
    [deleteCanvasItem, selectedItemId, setSelectedItemId],
  );

  const canvasContextMenuView = buildCanvasContextMenu({
    menuData: canvasMenuState?.data,
    itemCount: itemsState.items.length,
    onSetMeetingStatus: itemsState.handleSetMeetingStatus,
    onChangeItemColor: itemsState.handleChangeItemColor,
    onDuplicateItem: itemsState.handleDuplicateItem,
    onVote: itemsState.handleVote,
    onDeleteItem: handleDeleteItem,
    onAddSticky: handleAddStickyAtViewport,
    onAddMeetingCard: handleAddMeetingCardAtViewport,
    onAutoLayout: handleAutoLayout,
    onResetView: viewport.handleResetView,
  });

  const createRoomModal = (
    <CreateRoomModal
      isOpen={roomsState.isCreateRoomOpen}
      categories={roomsState.categories}
      title={roomsState.newRoomTitle}
      category={roomsState.newRoomCategory}
      description={roomsState.newRoomDesc}
      onTitleChange={roomsState.setNewRoomTitle}
      onCategoryChange={roomsState.setNewRoomCategory}
      onDescriptionChange={roomsState.setNewRoomDesc}
      onClose={() => roomsState.setIsCreateRoomOpen(false)}
      onSubmit={roomsState.handleCreateRoom}
    />
  );

  if (!selectedRoomId) {
    return (
      <>
        <CanvasRoomGallery
          totalRoomCount={roomsState.rooms.length}
          filteredRooms={roomsState.filteredRooms}
          categories={roomsState.categories}
          selectedCategory={roomsState.selectedCategory}
          onSelectCategory={roomsState.setSelectedCategory}
          roomScopeFilter={roomsState.roomScopeFilter}
          onChangeScopeFilter={roomsState.setRoomScopeFilter}
          searchQuery={roomsState.searchQuery}
          onSearchChange={roomsState.setSearchQuery}
          onOpenCreateModal={() => roomsState.setIsCreateRoomOpen(true)}
          onOpenRoom={(roomId) => roomsState.openRoom(roomId)}
          onDeleteRoom={roomsState.handleDeleteRoom}
        />
        {createRoomModal}
      </>
    );
  }

  return (
    <div className="w-full space-y-3.5 select-none" onMouseUp={viewport.handleMouseUp}>
      <CanvasWorkspaceHeader
        currentRoom={roomsState.currentRoom}
        rooms={roomsState.rooms}
        activeRoomId={activeRoomId}
        isRoomMenuOpen={roomsState.isRoomMenuOpen}
        onToggleRoomMenu={() => roomsState.setIsRoomMenuOpen((prev) => !prev)}
        onBackToGallery={roomsState.backToGallery}
        onSelectRoom={(roomId, title) => roomsState.openRoom(roomId, title)}
        onOpenCreateModal={() => {
          roomsState.setIsRoomMenuOpen(false);
          roomsState.setIsCreateRoomOpen(true);
        }}
        timerStr={timer.timerStr}
        isTimerRunning={timer.isTimerRunning}
        onToggleTimer={timer.toggleTimer}
        onResetTimer={timer.resetTimer}
        saveStatus={itemsState.saveStatus}
        savedTimeStr={itemsState.savedTimeStr}
        canEditRoom={itemsState.canEditRoom}
        onOpenShareModal={() => setIsShareModalOpen(true)}
      />

      <CanvasToolbar
        selectedColor={itemsState.selectedColor}
        onSelectColor={itemsState.setSelectedColor}
        activeSticker={itemsState.activeSticker}
        onSelectSticker={itemsState.setActiveSticker}
        onAddSticky={handleAddStickyAtViewport}
        onAddMeetingCard={handleAddMeetingCardAtViewport}
        onAutoLayout={handleAutoLayout}
        isHandToolActive={viewport.isHandToolActive}
        isSpaceHeld={viewport.isSpaceHeld}
        onSelectMoveTool={viewport.selectMoveTool}
        onToggleHandTool={viewport.toggleHandTool}
        zoomLevel={viewport.zoomLevel}
        onZoomOut={viewport.zoomOut}
        onZoomIn={viewport.zoomIn}
        onResetView={viewport.handleResetView}
        onClearBoard={itemsState.handleClearBoard}
      />

      <CanvasBoard
        canvasRef={viewport.canvasRef}
        items={itemsState.items}
        zoomLevel={viewport.zoomLevel}
        panOffset={viewport.panOffset}
        isPanning={viewport.isPanning}
        isHandToolActive={viewport.isHandToolActive}
        isSpaceHeld={viewport.isSpaceHeld}
        selectedItemId={viewport.selectedItemId}
        draggingItemId={viewport.draggingItemId}
        activeSticker={itemsState.activeSticker}
        onSelectItem={viewport.setSelectedItemId}
        onContextMenu={handleContextMenu}
        onMouseDownCanvas={viewport.handleMouseDownCanvas}
        onMouseMove={viewport.handleMouseMove}
        onTouchStartCanvas={viewport.handleTouchStartCanvas}
        onTouchMoveCanvas={viewport.handleTouchMoveCanvas}
        onTouchEndCanvas={viewport.handleTouchEndCanvas}
        onMouseDownItem={viewport.handleMouseDownItem}
        onTouchStartItem={viewport.handleTouchStartItem}
        onAddSticker={itemsState.handleAddStickerToItem}
        onToggleMeetingStatus={itemsState.handleToggleMeetingStatus}
        onDeleteItem={handleDeleteItem}
        onUpdateContent={itemsState.handleUpdateContent}
        onVote={itemsState.handleVote}
        contextMenu={{
          isOpen: Boolean(canvasMenuState),
          x: canvasMenuState?.x ?? 0,
          y: canvasMenuState?.y ?? 0,
          onClose: closeContextMenu,
          header: canvasContextMenuView.header,
          sections: canvasContextMenuView.sections,
        }}
      />

      {createRoomModal}

      <CollaborationShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        moduleType="canvas"
        targetId={activeRoomId}
        targetTitle={roomsState.currentRoom.title}
        onChanged={roomsState.loadRooms}
      />
    </div>
  );
}
