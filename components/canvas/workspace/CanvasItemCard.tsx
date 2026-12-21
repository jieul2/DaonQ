"use client";

import { ThumbsUp, Trash2 } from "lucide-react";
import { COLOR_PRESETS, type CanvasItemData } from "./types";

interface CanvasItemCardProps {
  item: CanvasItemData;
  isSelected: boolean;
  isDragging: boolean;
  activeSticker: string | null;
  onContextMenu: (e: React.MouseEvent, item: CanvasItemData) => void;
  onMouseDown: (e: React.MouseEvent, item: CanvasItemData) => void;
  onTouchStart: (e: React.TouchEvent, item: CanvasItemData) => void;
  onSelect: (id: string) => void;
  onAddSticker: (id: string, sticker: string) => void;
  onToggleMeetingStatus: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdateContent: (id: string, content: string) => void;
  onVote: (id: string) => void;
}

export function CanvasItemCard({
  item,
  isSelected,
  isDragging,
  activeSticker,
  onContextMenu,
  onMouseDown,
  onTouchStart,
  onSelect,
  onAddSticker,
  onToggleMeetingStatus,
  onDelete,
  onUpdateContent,
  onVote,
}: CanvasItemCardProps) {
  const colorPreset = COLOR_PRESETS.find((c) => c.id === item.color) || COLOR_PRESETS[0];

  const handleClick = () => {
    onSelect(item._id);
    if (activeSticker) {
      onAddSticker(item._id, activeSticker);
    }
  };

  if (item.type === "meeting_card") {
    return (
      <div
        onContextMenu={(e) => onContextMenu(e, item)}
        onMouseDown={(e) => onMouseDown(e, item)}
        onTouchStart={(e) => onTouchStart(e, item)}
        onClick={handleClick}
        style={{
          transform: `translate(${item.x}px, ${item.y}px)`,
          width: `${item.width}px`,
        }}
        className={`absolute p-3 rounded-lg border-2 shadow-sm bg-surface-container-low border-secondary/50 cursor-grab active:cursor-grabbing transition-shadow ${
          isDragging
            ? "shadow-lg ring-2 ring-primary z-50 opacity-90 scale-102"
            : isSelected
            ? "ring-2 ring-primary z-40 shadow-md"
            : "z-10"
        }`}
      >
        <div className="flex items-center justify-between pb-1.5 border-b border-outline-variant">
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onToggleMeetingStatus(item._id);
            }}
            className={`ui-badge px-2 py-0.5 rounded font-bold cursor-pointer transition-colors ${
              item.meetingStatus === "done"
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                : item.meetingStatus === "in_progress"
                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                : "bg-surface-container text-on-surface-variant border border-outline-variant"
            }`}
          >
            {item.meetingStatus === "done"
              ? "완료"
              : item.meetingStatus === "in_progress"
              ? "진행중"
              : "회의 안건"}
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(item._id);
            }}
            className="text-on-surface-variant hover:text-error p-1 rounded cursor-pointer"
            title="삭제"
          >
            <Trash2 size={12} />
          </button>
        </div>

        <textarea
          value={item.content}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onChange={(e) => onUpdateContent(item._id, e.target.value)}
          placeholder="회의 아젠다 및 실행 방안을 작성하세요..."
          className="w-full mt-2 h-18 bg-transparent resize-none text-xs text-on-surface outline-hidden placeholder:text-on-surface-variant/50 font-sans"
        />

        <div className="flex items-center justify-between pt-1 border-t border-outline-variant/50 mt-1">
          <span className="text-[10px] text-on-surface-variant">{item.authorName}</span>
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onVote(item._id);
            }}
            className="flex items-center gap-1 text-[11px] font-semibold text-primary hover:opacity-80 cursor-pointer"
          >
            <ThumbsUp size={11} />
            <span>{item.votes || 0}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onContextMenu={(e) => onContextMenu(e, item)}
      onMouseDown={(e) => onMouseDown(e, item)}
      onTouchStart={(e) => onTouchStart(e, item)}
      onClick={handleClick}
      style={{
        transform: `translate(${item.x}px, ${item.y}px)`,
        width: `${item.width}px`,
      }}
      className={`absolute p-3 rounded-lg border shadow-sm ${colorPreset.bg} cursor-grab active:cursor-grabbing transition-shadow ${
        isDragging
          ? "shadow-lg ring-2 ring-primary z-50 opacity-95 scale-102"
          : isSelected
          ? "ring-2 ring-primary z-40 shadow-md"
          : "z-10"
      }`}
    >
      {/* 상단 핀 & 작성자 & 삭제 */}
      <div className="flex items-center justify-between pb-1.5 border-b border-black/10 dark:border-white/10">
        <span className="text-[11px] font-bold opacity-80">{item.authorName}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onVote(item._id);
            }}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 text-[10px] font-bold hover:bg-black/10 cursor-pointer"
            title="좋아요 +1"
          >
            <ThumbsUp size={10} />
            <span>{item.votes || 0}</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(item._id);
            }}
            className="p-1 text-black/50 dark:text-white/50 hover:text-error rounded cursor-pointer"
            title="삭제"
          >
            <Trash2 size={11} />
          </button>
        </div>
      </div>

      {/* 메모 본문 */}
      <textarea
        value={item.content}
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onChange={(e) => onUpdateContent(item._id, e.target.value)}
        placeholder="아이디어, 메모, 질문을 입력하세요..."
        className="w-full mt-2 h-24 bg-transparent resize-none text-xs outline-hidden placeholder:opacity-50 font-sans leading-relaxed"
      />

      {/* 하단 스티커 반응 뱃지들 */}
      {item.stickers && item.stickers.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-black/10 dark:border-white/10 mt-1">
          {item.stickers.map((stk, idx) => (
            <span
              key={idx}
              className="text-xs px-1 py-0.5 rounded bg-black/5 dark:bg-white/10"
            >
              {stk}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
