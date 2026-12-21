"use client";

import { useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { CollaborationShareModal } from "@/components/collaboration/CollaborationShareModal";
import { useMounted } from "@/lib/hooks/useMounted";
import { DrawTool } from "./types";
import { DrawingGallery } from "./DrawingGallery";
import { DrawingHeader } from "./DrawingHeader";
import { DrawingToolbar } from "./DrawingToolbar";
import { copyCanvasToClipboard, downloadCanvas, ExportFormat } from "./workspace/canvasExport";
import { useDrawingPersistence } from "./workspace/useDrawingPersistence";
import { useCanvasInteraction } from "./workspace/useCanvasInteraction";
import { useDrawingShortcuts } from "./workspace/useDrawingShortcuts";
import { DrawingCanvasStage } from "./workspace/DrawingCanvasStage";
import { DrawingTextModal } from "./workspace/DrawingTextModal";

export function DrawingView() {
  const mounted = useMounted();
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryId = searchParams.get("id");
  const userEmail = session?.user?.email;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prevToolRef = useRef<DrawTool>("pen");

  const [tool, setTool] = useState<DrawTool>("pen");
  const [color, setColor] = useState("#1e293b");
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [isFilled, setIsFilled] = useState(false);
  const [customColor, setCustomColor] = useState("#1e293b");
  const [drawingSearchQuery, setDrawingSearchQuery] = useState("");
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);

  const persistence = useDrawingPersistence({
    mounted,
    userEmail,
    queryId,
    canvasRef,
    router,
  });

  const interaction = useCanvasInteraction({
    canvasRef,
    containerRef,
    tool,
    color,
    strokeWidth,
    isFilled,
    bgPattern: persistence.bgPattern,
    elements: persistence.elements,
    commitElement: persistence.commitElement,
  });

  useDrawingShortcuts({
    queryId,
    prevToolRef,
    setTool,
    setZoomLevel: interaction.setZoomLevel,
    setPanOffset: interaction.setPanOffset,
    handleUndo: persistence.handleUndo,
    handleRedo: persistence.handleRedo,
  });

  const handleDownload = (format: ExportFormat) => {
    downloadCanvas(
      canvasRef.current,
      format,
      persistence.title,
      persistence.elements,
      persistence.bgPattern
    );
    setIsDownloadOpen(false);
  };

  if (!queryId) {
    return (
      <DrawingGallery
        savedList={persistence.savedList}
        searchQuery={drawingSearchQuery}
        onSearchChange={setDrawingSearchQuery}
        onSelectDrawing={(id) => router.push(`/drawing?id=${id}`)}
        onNewDrawing={() => router.push("/drawing?id=new")}
        onDeleteDrawing={persistence.handleDeleteSavedDrawing}
      />
    );
  }

  return (
    <div className="w-full space-y-4 pb-12">
      <DrawingHeader
        title={persistence.title}
        isEditingTitle={persistence.isEditingTitle}
        tempTitle={persistence.tempTitle}
        mounted={mounted}
        saveStatus={persistence.saveStatus}
        savedTimeStr={persistence.savedTimeStr}
        isSavingCard={persistence.isSavingCard}
        isAddingToDiary={persistence.isAddingToDiary}
        isDownloadOpen={isDownloadOpen}
        onBackToList={() => router.push("/drawing")}
        onTitleClick={() => {
          persistence.setTempTitle(persistence.title);
          persistence.setIsEditingTitle(true);
        }}
        onTempTitleChange={persistence.setTempTitle}
        onTitleSave={persistence.handleTitleSave}
        onTitleCancel={() => {
          persistence.setTempTitle(persistence.title);
          persistence.setIsEditingTitle(false);
        }}
        onSaveAsNewCard={persistence.handleSaveAsNewCard}
        onAddToTodayDiary={persistence.handleAddToTodayDiary}
        onNewDrawing={async () => router.push("/drawing?id=new")}
        onCopyClipboard={() => copyCanvasToClipboard(canvasRef.current)}
        onOpenShareModal={
          persistence.currentId && persistence.currentId !== "new"
            ? () => setIsShareModalOpen(true)
            : undefined
        }
        onToggleDownload={() => setIsDownloadOpen((prev) => !prev)}
        onCloseDownload={() => setIsDownloadOpen(false)}
        onDownload={handleDownload}
      />

      <DrawingToolbar
        tool={tool}
        color={color}
        strokeWidth={strokeWidth}
        isFilled={isFilled}
        bgPattern={persistence.bgPattern}
        zoomLevel={interaction.zoomLevel}
        canUndo={persistence.canUndo}
        canRedo={persistence.canRedo}
        customColor={customColor}
        onSelectTool={setTool}
        onSelectColor={setColor}
        onSelectStrokeWidth={setStrokeWidth}
        onToggleFilled={() => setIsFilled((prev) => !prev)}
        onSelectBgPattern={persistence.handleSelectBgPattern}
        onCustomColorChange={setCustomColor}
        onUndo={persistence.handleUndo}
        onRedo={persistence.handleRedo}
        onClear={persistence.handleClearCanvas}
        onZoomIn={interaction.handleZoomIn}
        onZoomOut={interaction.handleZoomOut}
        onResetView={interaction.handleResetView}
      />

      <DrawingCanvasStage
        containerRef={containerRef}
        canvasRef={canvasRef}
        tool={tool}
        isDrawing={interaction.isDrawing}
        mounted={mounted}
        elementCount={persistence.elements.length}
        onPointerDown={interaction.handlePointerDown}
        onPointerMove={interaction.handlePointerMove}
        onPointerUp={interaction.handlePointerUp}
        onTouchStart={interaction.handleTouchStart}
        onTouchMove={interaction.handleTouchMove}
        onTouchEnd={interaction.handleTouchEnd}
      />

      <DrawingTextModal
        textModal={interaction.textModal}
        setTextModal={interaction.setTextModal}
        onConfirm={interaction.handleConfirmText}
      />

      {persistence.currentId && persistence.currentId !== "new" && (
        <CollaborationShareModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          moduleType="drawing"
          targetId={persistence.currentId}
          targetTitle={persistence.title}
          onChanged={persistence.fetchDrawingList}
        />
      )}
    </div>
  );
}
