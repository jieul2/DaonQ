"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import type { DiaryType, NoteItem } from "./types";
import {
  buildNotePayloadFromDiary,
  computeDynamicFolders,
  filterNotesByQuery,
} from "./utils";

interface UseNotesControllerOptions {
  status: string;
  searchQuery: string;
  markSaved: () => void;
  setSaving: () => void;
  setSaveError: () => void;
}

export function useNotesController({
  status,
  searchQuery,
  markSaved,
  setSaving,
  setSaveError,
}: UseNotesControllerOptions) {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [isLoadingNotes, setIsLoadingNotes] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState<string>("전체");
  const [selectedNote, setSelectedNote] = useState<NoteItem | null>(null);

  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteFolder, setNoteFolder] = useState("일반");
  const [noteCustomFolder, setNoteCustomFolder] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteTags, setNoteTags] = useState<string[]>([]);
  const [noteTagInput, setNoteTagInput] = useState("");
  const [isNoteSubmitting, setIsNoteSubmitting] = useState(false);
  const [copiedNoteId, setCopiedNoteId] = useState<string | null>(null);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    async function loadNotes() {
      if (status === "authenticated") {
        try {
          const res = await fetch("/api/notes");
          if (res.ok && !ignore) {
            const data = await res.json();
            if (Array.isArray(data)) {
              setNotes(data);
              if (typeof window !== "undefined") {
                localStorage.setItem("daonq_notes_data", JSON.stringify(data));
              }
            }
          }
        } catch (e) {
          console.error("Failed to fetch notes:", e);
        } finally {
          if (!ignore) setIsLoadingNotes(false);
        }
      } else if (status === "unauthenticated") {
        if (!ignore) setIsLoadingNotes(false);
      }
    }
    loadNotes();
    return () => {
      ignore = true;
    };
  }, [status]);

  const dynamicFolders = useMemo(() => computeDynamicFolders(notes), [notes]);
  const filteredNotes = useMemo(
    () => filterNotesByQuery(notes, selectedFolder, searchQuery),
    [notes, selectedFolder, searchQuery]
  );

  const handleOpenCreateNoteModal = () => {
    setEditingNote(null);
    setNoteTitle("");
    setNoteFolder(selectedFolder !== "전체" ? selectedFolder : "일반");
    setNoteCustomFolder("");
    setNoteContent("");
    setNoteTags([]);
    setNoteTagInput("");
    setShowNoteModal(true);
  };

  const handleOpenEditNoteModal = (note: NoteItem) => {
    setEditingNote(note);
    setNoteTitle(note.title);
    setNoteFolder(note.folder);
    setNoteCustomFolder("");
    setNoteContent(note.content);
    setNoteTags(note.tags || []);
    setNoteTagInput("");
    setShowNoteModal(true);
  };

  const handleAddNoteTag = () => {
    const val = noteTagInput.trim().replace(/^#/, "");
    if (val && !noteTags.includes(val)) {
      setNoteTags((prev) => [...prev, val]);
      setNoteTagInput("");
    }
  };

  const handleRemoveNoteTag = (index: number) => {
    setNoteTags((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCopyNote = (note: NoteItem) => {
    navigator.clipboard.writeText(note.content);
    setCopiedNoteId(note._id);
    toast.success("노트 내용이 클립보드에 복사되었습니다.");
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedNoteId(null), 2000);
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) {
      toast.warning("노트 제목을 입력해주세요.");
      return;
    }
    const targetFolder =
      noteFolder === "__new__" ? noteCustomFolder.trim() || "일반" : noteFolder;

    setIsNoteSubmitting(true);
    setSaving();
    try {
      const res = await fetch("/api/notes", {
        method: editingNote ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingNote
            ? {
                id: editingNote._id,
                title: noteTitle.trim(),
                content: noteContent,
                folder: targetFolder,
                tags: noteTags,
              }
            : {
                title: noteTitle.trim(),
                content: noteContent,
                folder: targetFolder,
                tags: noteTags,
              }
        ),
      });

      if (res.ok) {
        const { note } = await res.json();
        if (editingNote) {
          setNotes((prev) => prev.map((n) => (n._id === note._id ? note : n)));
          toast.success("지식노트가 성공적으로 수정되었습니다.");
        } else {
          setNotes((prev) => [note, ...prev]);
          setSelectedFolder(targetFolder);
          toast.success("새 지식노트가 등록되었습니다.");
        }
        setSelectedNote(note);
        setShowNoteModal(false);
        markSaved();
      } else {
        setSaveError();
        toast.error(editingNote ? "노트 수정에 실패했습니다." : "노트 생성에 실패했습니다.");
      }
    } catch {
      setSaveError();
      toast.error("서버 통신 오류가 발생했습니다.");
    } finally {
      setIsNoteSubmitting(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    const ok = await alertModal.confirm("정말 이 지식노트를 삭제하시겠습니까?", "지식노트 삭제");
    if (!ok) return;
    try {
      const res = await fetch(`/api/notes?id=${noteId}`, { method: "DELETE" });
      if (res.ok) {
        setNotes((prev) => prev.filter((n) => n._id !== noteId));
        if (selectedNote?._id === noteId) {
          setSelectedNote(null);
        }
        toast.success("지식노트가 삭제되었습니다.");
      } else {
        toast.error("노트 삭제 실패");
      }
    } catch {
      toast.error("서버 통신 실패");
    }
  };

  const handleExportDiaryToNote = async (diary: DiaryType) => {
    try {
      setSaving();
      const payload = buildNotePayloadFromDiary(diary);
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const { note } = await res.json();
        setNotes((prev) => [note, ...prev]);
        setSelectedFolder("오늘의 일기");
        setSelectedNote(note);
        markSaved();
        toast.success("일기가 지식노트('오늘의 일기' 폴더)로 복사되었습니다!", 3500);
      } else {
        setSaveError();
        toast.error("지식노트 저장에 실패했습니다.");
      }
    } catch {
      setSaveError();
      toast.error("통신 오류가 발생했습니다.");
    }
  };

  const handleCloneNote = async (target: NoteItem) => {
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clone", sourceId: target._id }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.note) {
        setNotes((prev) => [data.note, ...prev]);
        setSelectedNote(data.note);
        toast.success("내 지식노트로 복사했습니다.");
      } else {
        toast.error(data.error || "복사에 실패했습니다.");
      }
    } catch {
      toast.error("통신 오류가 발생했습니다.");
    }
  };

  return {
    notes,
    isLoadingNotes,
    selectedFolder,
    setSelectedFolder,
    selectedNote,
    setSelectedNote,
    dynamicFolders,
    filteredNotes,
    showNoteModal,
    setShowNoteModal,
    editingNote,
    noteTitle,
    setNoteTitle,
    noteFolder,
    setNoteFolder,
    noteCustomFolder,
    setNoteCustomFolder,
    noteContent,
    setNoteContent,
    noteTags,
    noteTagInput,
    setNoteTagInput,
    isNoteSubmitting,
    copiedNoteId,
    handleOpenCreateNoteModal,
    handleOpenEditNoteModal,
    handleAddNoteTag,
    handleRemoveNoteTag,
    handleCopyNote,
    handleSaveNote,
    handleDeleteNote,
    handleCloneNote,
    handleExportDiaryToNote,
  };
}
