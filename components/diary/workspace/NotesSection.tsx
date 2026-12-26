"use client";

import React from "react";
import {
  BookCopy,
  BookOpen,
  Check,
  Copy,
  Edit3,
  FilePlus,
  Folder,
  Loader2,
  Share2,
  Tag,
  Trash2,
  Users,
} from "lucide-react";
import type { DiaryContextMenuTarget, NoteItem } from "./types";

interface NotesSectionProps {
  notes: NoteItem[];
  filteredNotes: NoteItem[];
  folders: string[];
  selectedFolder: string;
  onSelectFolder: (folder: string) => void;
  selectedNote: NoteItem | null;
  onSelectNote: (note: NoteItem) => void;
  isLoadingNotes: boolean;
  searchQuery: string;
  copiedNoteId: string | null;
  onCopyNote: (note: NoteItem) => void;
  onOpenCreateNote: () => void;
  onOpenEditNote: (note: NoteItem) => void;
  onDeleteNote: (noteId: string) => void;
  onShareNote?: (note: NoteItem) => void;
  onCloneNote?: (note: NoteItem) => void;
  onContextMenu: (e: React.MouseEvent, target: DiaryContextMenuTarget) => void;
}

export function NotesSection({
  notes,
  filteredNotes,
  folders,
  selectedFolder,
  onSelectFolder,
  selectedNote,
  onSelectNote,
  isLoadingNotes,
  searchQuery,
  copiedNoteId,
  onCopyNote,
  onOpenCreateNote,
  onOpenEditNote,
  onDeleteNote,
  onShareNote,
  onCloneNote,
  onContextMenu,
}: NotesSectionProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
      <div className="md:col-span-5 flex flex-col gap-3">
        <div className="p-3 bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-on-surface-variant">폴더 선택</span>
            <span className="text-[11px] text-on-surface-variant">총 {notes.length}개의 노트</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {folders.map((folderName) => {
              const count =
                folderName === "전체"
                  ? notes.length
                  : notes.filter((n) => n.folder === folderName).length;
              const isSelected = selectedFolder === folderName;
              return (
                <button
                  key={folderName}
                  type="button"
                  onClick={() => onSelectFolder(folderName)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    isSelected
                      ? "bg-primary text-on-primary shadow-xs font-bold"
                      : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container border border-outline-variant/60"
                  }`}
                >
                  <Folder className="w-3 h-3" />
                  <span>{folderName}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      isSelected
                        ? "bg-on-primary/20 text-on-primary"
                        : "bg-surface-container-high text-on-surface-variant"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2 max-h-[700px] overflow-y-auto pr-1">
          {isLoadingNotes ? (
            <div className="p-8 text-center text-on-surface-variant flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span className="text-xs">노트를 불러오는 중...</span>
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="p-8 text-center bg-surface-container-lowest rounded-xl border border-dashed border-outline-variant flex flex-col items-center gap-2">
              <FilePlus className="w-8 h-8 text-on-surface-variant opacity-40 mb-1" />
              <p className="font-semibold text-xs text-on-surface">작성된 지식노트가 없습니다</p>
              <p className="text-[11px] text-on-surface-variant">
                {searchQuery
                  ? `"${searchQuery}"에 일치하는 노트가 없습니다.`
                  : selectedFolder !== "전체"
                  ? `"${selectedFolder}" 폴더에 노트가 없습니다.`
                  : "일기에서 복사하거나 새 지식노트를 작성해보세요."}
              </p>
              <button
                type="button"
                onClick={onOpenCreateNote}
                className="mt-2 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold shadow-xs cursor-pointer hover:opacity-90 transition-opacity"
              >
                + 새 지식노트 만들기
              </button>
            </div>
          ) : (
            filteredNotes.map((note) => {
              const isSelected = selectedNote?._id === note._id;
              const dateStr = note.updatedAt
                ? new Date(note.updatedAt).toLocaleDateString("ko-KR", {
                    month: "short",
                    day: "numeric",
                  })
                : "";

              return (
                <div
                  key={note._id}
                  onClick={() => onSelectNote(note)}
                  onContextMenu={(e) => onContextMenu(e, { kind: "note", note })}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5 group ${
                    isSelected
                      ? "bg-surface-container-low border-primary ring-1 ring-primary/30 shadow-xs"
                      : "bg-surface-container-lowest border-outline-variant hover:border-primary/40 hover:bg-surface-container-lowest/80"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20 shrink-0">
                        {note.folder}
                      </span>
                      {note.isSharedWithMe && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-surface-container text-primary border border-outline-variant shrink-0 flex items-center gap-0.5">
                          <Users size={9} />
                          <span>공유받음</span>
                        </span>
                      )}
                      {note.sourceDiaryId && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-surface-container text-on-surface-variant border border-outline-variant shrink-0 flex items-center gap-1">
                          <BookCopy size={9} className="text-primary" />
                          <span>일기연동</span>
                        </span>
                      )}
                      <h4
                        className={`text-xs sm:text-sm font-semibold truncate ${
                          isSelected ? "text-primary" : "text-on-surface group-hover:text-primary"
                        }`}
                      >
                        {note.title}
                      </h4>
                    </div>
                    {dateStr && (
                      <span className="text-[10px] text-on-surface-variant/70 shrink-0 font-mono">
                        {dateStr}
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-on-surface-variant line-clamp-2 leading-relaxed font-light">
                    {note.content}
                  </p>

                  {note.tags && note.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {note.tags.map((t, idx) => (
                        <span
                          key={`${t}-${idx}`}
                          className="text-[9px] px-1.5 py-0.2 rounded bg-surface-container text-on-surface-variant border border-outline-variant/60"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="md:col-span-7 bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xs p-4 sm:p-5 flex flex-col min-h-[500px]">
        {selectedNote ? (
          <div className="flex flex-col h-full gap-3">
            <div className="flex items-start justify-between border-b border-outline-variant/60 pb-3 gap-2">
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                    {selectedNote.folder}
                  </span>
                  {selectedNote.sourceDiaryId && (
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-surface-container text-on-surface-variant border border-outline-variant flex items-center gap-1">
                      <BookCopy size={11} className="text-primary" />
                      <span>일기에서 가져온 노트</span>
                    </span>
                  )}
                  <span className="text-[11px] text-on-surface-variant font-mono">
                    {selectedNote.updatedAt
                      ? `수정일: ${new Date(selectedNote.updatedAt).toLocaleDateString("ko-KR", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}`
                      : ""}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-on-surface mt-1">
                  {selectedNote.title}
                </h3>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onCopyNote(selectedNote)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface text-xs font-medium border border-outline-variant transition-colors cursor-pointer"
                  title="내용 클립보드 복사"
                >
                  {copiedNoteId === selectedNote._id ? (
                    <>
                      <Check size={12} className="text-primary" />
                      <span className="text-primary font-semibold">복사됨</span>
                    </>
                  ) : (
                    <>
                      <Copy size={12} />
                      <span>복사</span>
                    </>
                  )}
                </button>

                {!selectedNote.isSharedWithMe && onShareNote && (
                  <button
                    type="button"
                    onClick={() => onShareNote(selectedNote)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface text-xs font-medium border border-outline-variant transition-colors cursor-pointer"
                    title="노트 공유"
                  >
                    <Share2 size={12} className="text-primary" />
                    <span>공유</span>
                  </button>
                )}

                {selectedNote.isSharedWithMe && onCloneNote && (
                  <button
                    type="button"
                    onClick={() => onCloneNote(selectedNote)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface text-xs font-medium border border-outline-variant transition-colors cursor-pointer"
                    title="내 노트로 복사"
                  >
                    <Copy size={12} className="text-primary" />
                    <span>내 노트로 복사</span>
                  </button>
                )}

                {(!selectedNote.isSharedWithMe || selectedNote.accessRole === "editor") && (
                  <button
                    type="button"
                    onClick={() => onOpenEditNote(selectedNote)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface text-xs font-medium border border-outline-variant transition-colors cursor-pointer"
                    title="노트 수정"
                  >
                    <Edit3 size={12} />
                    <span>수정</span>
                  </button>
                )}

                {!selectedNote.isSharedWithMe && (
                  <button
                    type="button"
                    onClick={() => onDeleteNote(selectedNote._id)}
                    className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-error/10 hover:bg-error/20 text-error text-xs font-medium border border-error/30 transition-colors cursor-pointer"
                    title="노트 삭제"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            </div>

            {selectedNote.tags && selectedNote.tags.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                <Tag size={12} className="text-on-surface-variant" />
                {selectedNote.tags.map((t, idx) => (
                  <span
                    key={`${t}-${idx}`}
                    className="text-xs px-2 py-0.5 rounded-md bg-surface-container text-on-surface-variant border border-outline-variant font-medium"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}

            <div className="flex-1 mt-2 p-3 sm:p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/60 overflow-y-auto max-h-[550px]">
              <p className="text-xs sm:text-sm text-on-surface font-normal whitespace-pre-wrap leading-relaxed select-text">
                {selectedNote.content}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-on-surface-variant gap-2.5">
            <BookOpen className="w-10 h-10 opacity-30 text-primary" />
            <p className="text-sm font-semibold text-on-surface">노트를 선택해주세요</p>
            <p className="text-xs max-w-xs leading-relaxed">
              좌측 목록에서 노트를 클릭하여 상세 내용을 보거나, 상단의 새 지식노트 작성 버튼을
              눌러보세요.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
