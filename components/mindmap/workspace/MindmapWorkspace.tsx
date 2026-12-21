"use client";

import React, { useState } from "react";
import { CollaborationShareModal } from "@/components/collaboration/CollaborationShareModal";
import { MindmapCanvas } from "./MindmapCanvas";
import { MindmapContextMenu } from "./MindmapContextMenu";
import { MindmapHeader } from "./MindmapHeader";
import { MindmapItem, MindmapNode } from "./types";
import { useMindmapCanvas } from "./useMindmapCanvas";

interface MindmapWorkspaceProps {
  initialMapId: string;
  mapTitle: string;
  initialNodes: MindmapNode[];
  userEmail?: string | null;
  onBackToList: () => void;
  onOpenCreateModal: () => void;
  onMapCreated: (createdId: string, item: MindmapItem) => void;
  onMapUpdated: (updatedId: string, nodes: MindmapNode[], title: string) => void;
}

export function MindmapWorkspace({
  initialMapId,
  mapTitle,
  initialNodes,
  userEmail,
  onBackToList,
  onOpenCreateModal,
  onMapCreated,
  onMapUpdated,
}: MindmapWorkspaceProps) {
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const canvas = useMindmapCanvas({
    initialMapId,
    initialTitle: mapTitle,
    initialNodes,
    userEmail,
    onMapCreated,
    onMapUpdated,
  });

  return (
    <div
      onClick={canvas.closeContextMenu}
      className="w-full space-y-4 pb-6 animate-fade-in select-none"
    >
      <MindmapHeader
        mapTitle={mapTitle}
        saveStatus={canvas.saveStatus}
        savedTimeStr={canvas.savedTimeStr}
        zoomLevel={canvas.zoomLevel}
        isHandToolActive={canvas.isHandToolActive}
        isSpaceHeld={canvas.isSpaceHeld}
        onBackToList={onBackToList}
        onZoomOut={canvas.handleZoomOut}
        onZoomIn={canvas.handleZoomIn}
        onResetView={canvas.handleResetView}
        onSelectMode={() => {
          canvas.setIsHandToolActive(false);
          canvas.setIsSpaceHeld(false);
        }}
        onToggleHandMode={() => canvas.setIsHandToolActive((prev) => !prev)}
        onAutoLayout={canvas.handleAutoLayout}
        onAddRootNode={() => canvas.handleAddRootNode()}
        onOpenShareModal={() => setIsShareModalOpen(true)}
        onOpenCreateModal={onOpenCreateModal}
      />

      <MindmapCanvas
        canvasRef={canvas.canvasRef}
        nodes={canvas.nodes}
        zoomLevel={canvas.zoomLevel}
        panOffset={canvas.panOffset}
        isPanning={canvas.isPanning}
        isHandToolActive={canvas.isHandToolActive}
        isSpaceHeld={canvas.isSpaceHeld}
        selectedNodeId={canvas.selectedNodeId}
        draggingNodeId={canvas.draggingNodeId}
        editingNodeId={canvas.editingNodeId}
        editingText={canvas.editingText}
        onMouseDownCanvas={canvas.handleMouseDownCanvas}
        onMouseMove={canvas.handleMouseMove}
        onMouseUp={canvas.finalizePointer}
        onTouchStartCanvas={canvas.handleTouchStartCanvas}
        onTouchMoveCanvas={canvas.handleTouchMoveCanvas}
        onTouchEndCanvas={canvas.finalizePointer}
        onContextMenuCanvas={canvas.handleContextMenuCanvas}
        onMouseDownNode={canvas.handleMouseDownNode}
        onTouchStartNode={canvas.handleTouchStartNode}
        onSelectNode={canvas.setSelectedNodeId}
        onContextMenuNode={canvas.handleContextMenuNode}
        onStartEditingNode={canvas.startEditingNode}
        onChangeEditingText={canvas.setEditingText}
        onFinishEditing={canvas.handleFinishEditing}
        onCancelEditing={() => canvas.setEditingNodeId(null)}
        onAddChildNode={canvas.handleAddChildNode}
        onCycleNodeColor={canvas.handleCycleNodeColor}
        onDeleteNode={canvas.handleDeleteNode}
      />

      <MindmapContextMenu
        menuState={canvas.contextMenu}
        nodes={canvas.nodes}
        onClose={canvas.closeContextMenu}
        onAddChildNode={canvas.handleAddChildNode}
        onAddRootNode={canvas.handleAddRootNode}
        onStartEditingNode={canvas.startEditingNode}
        onAutoLayout={canvas.handleAutoLayout}
        onChangeNodeColor={canvas.handleChangeNodeColor}
        onDeleteNode={canvas.handleDeleteNode}
        onResetZoom={canvas.handleResetZoomOnly}
      />

      {canvas.activeMapId && (
        <CollaborationShareModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          moduleType="mindmap"
          targetId={canvas.activeMapId}
          targetTitle={mapTitle}
        />
      )}
    </div>
  );
}
