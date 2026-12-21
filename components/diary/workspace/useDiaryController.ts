"use client";

import React, { useEffect, useMemo, useState } from "react";
import { toast } from "@/lib/toast";
import type { DiaryType } from "./types";
import {
  extractResponseError,
  filterDiariesByQuery,
  uploadImagesToCloudinary,
} from "./utils";

interface UseDiaryControllerOptions {
  status: string;
  searchQuery: string;
  markSaved: () => void;
  setSaving: () => void;
  setSaveError: () => void;
}

export function useDiaryController({
  status,
  searchQuery,
  markSaved,
  setSaving,
  setSaveError,
}: UseDiaryControllerOptions) {
  const [diaries, setDiaries] = useState<DiaryType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedDiaryIds, setExpandedDiaryIds] = useState<Set<string>>(new Set());

  // Create modal state
  const [weather, setWeather] = useState("sunny");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showWriteModal, setShowWriteModal] = useState(false);

  // Edit modal state
  const [editingDiary, setEditingDiary] = useState<DiaryType | null>(null);
  const [editWeather, setEditWeather] = useState("sunny");
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editImages, setEditImages] = useState<string[]>([]);
  const [isEditSubmitting, setIsEditSubmitting] = useState(false);
  const [isEditUploading, setIsEditUploading] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function loadDiaries() {
      if (status === "authenticated") {
        try {
          const res = await fetch("/api/diary");
          if (res.ok && !ignore) {
            const data = await res.json();
            setDiaries(data);
          }
        } catch (e) {
          console.error("Failed to load diaries:", e);
        } finally {
          if (!ignore) setIsLoading(false);
        }
      } else if (status === "unauthenticated") {
        if (!ignore) setIsLoading(false);
      }
    }
    loadDiaries();
    return () => {
      ignore = true;
    };
  }, [status]);

  const fetchDiaries = async () => {
    try {
      const res = await fetch("/api/diary");
      if (res.ok) {
        const data = await res.json();
        setDiaries(data);
      }
    } catch (e) {
      console.error("Failed to load diaries:", e);
    }
  };

  const filteredDiaries = useMemo(
    () => filterDiariesByQuery(diaries, searchQuery),
    [diaries, searchQuery]
  );

  const toggleExpand = (id: string) => {
    setExpandedDiaryIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const allDiariesExpanded =
    filteredDiaries.length > 0 && expandedDiaryIds.size === filteredDiaries.length;

  const handleToggleExpandAll = () => {
    if (allDiariesExpanded) {
      setExpandedDiaryIds(new Set());
    } else {
      setExpandedDiaryIds(new Set(filteredDiaries.map((d) => d._id)));
    }
  };

  const handleOpenWriteModal = () => {
    setTitle("");
    setContent("");
    setImages([]);
    setShowWriteModal(true);
  };

  const handleOpenEditModal = (diary: DiaryType) => {
    setEditingDiary(diary);
    setEditWeather(diary.weather || "sunny");
    const firstItem = diary.items && diary.items[0];
    setEditTitle(firstItem?.title || diary.title || "");
    setEditContent(firstItem?.content || diary.content || "");
    setEditImages(firstItem?.images || []);
  };

  const uploadToTarget = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setLoading: React.Dispatch<React.SetStateAction<boolean>>,
    setTargetImages: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setLoading(true);
    try {
      const result = await uploadImagesToCloudinary(files);
      if (result.missingConfig) {
        toast.warning("Cloudinary 환경 변수가 설정되지 않았습니다.");
        return;
      }
      setTargetImages((prev) => Array.from(new Set([...prev, ...result.urls])));
    } catch (err) {
      console.error("Cloudinary upload error:", err);
      toast.error("사진 업로드 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  const handleUploadCreateImages = (e: React.ChangeEvent<HTMLInputElement>) =>
    uploadToTarget(e, setIsUploading, setImages);

  const handleUploadEditImages = (e: React.ChangeEvent<HTMLInputElement>) =>
    uploadToTarget(e, setIsEditUploading, setEditImages);

  const handleCreateDiary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setIsSubmitting(true);
    setSaving();
    try {
      const res = await fetch("/api/diary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weather,
          items: [{ title: title.trim(), content: content.trim(), images }],
        }),
      });
      if (res.ok) {
        setTitle("");
        setContent("");
        setImages([]);
        setShowWriteModal(false);
        await fetchDiaries();
        markSaved();
        toast.success("오늘의 일기가 성공적으로 등록되었습니다!");
      } else {
        setSaveError();
        const err = await extractResponseError(res);
        toast.error(err || "일기 등록에 실패했습니다. (하루 1회 작성 제한)");
      }
    } catch {
      setSaveError();
      toast.error("서버 통신 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDiary) return;
    if (!editTitle.trim() || !editContent.trim()) {
      toast.warning("제목과 내용을 입력해주세요.");
      return;
    }

    setIsEditSubmitting(true);
    setSaving();
    try {
      const res = await fetch("/api/diary", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingDiary._id,
          weather: editWeather,
          items: [{ title: editTitle.trim(), content: editContent.trim(), images: editImages }],
        }),
      });

      if (res.ok) {
        setEditingDiary(null);
        await fetchDiaries();
        markSaved();
        toast.success("일기가 성공적으로 수정되었습니다.");
      } else {
        setSaveError();
        const err = await extractResponseError(res);
        toast.error(err || "일기 수정에 실패했습니다. (자정이 지난 일기는 수정 불가)");
      }
    } catch {
      setSaveError();
      toast.error("서버 통신 오류가 발생했습니다.");
    } finally {
      setIsEditSubmitting(false);
    }
  };

  return {
    isLoading,
    filteredDiaries,
    expandedDiaryIds,
    allDiariesExpanded,
    toggleExpand,
    handleToggleExpandAll,
    weather,
    setWeather,
    title,
    setTitle,
    content,
    setContent,
    images,
    setImages,
    isSubmitting,
    isUploading,
    showWriteModal,
    setShowWriteModal,
    editingDiary,
    setEditingDiary,
    editWeather,
    setEditWeather,
    editTitle,
    setEditTitle,
    editContent,
    setEditContent,
    editImages,
    setEditImages,
    isEditSubmitting,
    isEditUploading,
    handleOpenWriteModal,
    handleOpenEditModal,
    handleUploadCreateImages,
    handleUploadEditImages,
    handleCreateDiary,
    handleEditSubmit,
  };
}
