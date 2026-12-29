"use client";

import React, { useState } from "react";
import { X, Plus, Trash2, FileText, ListPlus } from "lucide-react";
import { parseVocabLines } from "@/lib/vocab/grader";
import { toast } from "@/lib/toast";
import { VOCAB_CATEGORIES, type VocabEntry, type VocabSetItem } from "../types";

interface VocabSetFormModalProps {
  isOpen: boolean;
  editingSet?: VocabSetItem | null;
  scope: "global" | "personal";
  onClose: () => void;
  onSaved: (set: VocabSetItem, isEdit: boolean) => void;
}

export function VocabSetFormModal({
  isOpen,
  editingSet,
  scope,
  onClose,
  onSaved,
}: VocabSetFormModalProps) {
  const isEdit = Boolean(editingSet);
  const [title, setTitle] = useState(editingSet?.title || "");
  const [description, setDescription] = useState(editingSet?.description || "");
  const [category, setCategory] = useState(editingSet?.category || "단어/숙어");
  const [isPublished, setIsPublished] = useState(editingSet?.isPublished ?? true);
  const [inputMode, setInputMode] = useState<"bulk" | "rows">(isEdit ? "rows" : "bulk");
  const [bulkText, setBulkText] = useState("");
  const [entries, setEntries] = useState<VocabEntry[]>(
    editingSet?.entries?.length
      ? editingSet.entries
      : [{ term: "", meaning: "", example: "" }]
  );
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleApplyBulk = () => {
    const parsed = parseVocabLines(bulkText);
    if (parsed.length === 0) {
      toast.warning("인식된 단어가 없습니다. `영어 = 뜻` 형식으로 한 줄에 하나씩 입력해 주세요.");
      return;
    }
    const existingFilled = entries.filter((e) => e.term.trim() && e.meaning.trim());
    setEntries([...existingFilled, ...parsed]);
    setBulkText("");
    setInputMode("rows");
    toast.success(`${parsed.length}개 단어/숙어를 목록에 추가했습니다.`);
  };

  const handleUpdateRow = (idx: number, field: keyof VocabEntry, val: string) => {
    setEntries((prev) => prev.map((e, i) => (i === idx ? { ...e, [field]: val } : e)));
  };

  const handleRemoveRow = (idx: number) => {
    setEntries((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("단어장 제목을 입력해 주세요.");
      return;
    }

    let finalEntries = entries.filter((item) => item.term.trim() && item.meaning.trim());
    if (inputMode === "bulk" && bulkText.trim()) {
      const parsed = parseVocabLines(bulkText);
      finalEntries = [...finalEntries, ...parsed];
    }

    if (finalEntries.length === 0) {
      toast.error("최소 1개 이상의 단어(영어=뜻)를 추가해 주세요.");
      return;
    }

    setIsSaving(true);
    try {
      const res = editingSet
        ? await fetch("/api/vocab/sets", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              _id: editingSet._id,
              title: title.trim(),
              description: description.trim(),
              category,
              isPublished,
              entries: finalEntries,
            }),
          })
        : await fetch("/api/vocab/sets", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: title.trim(),
              description: description.trim(),
              category,
              scope,
              isPublished,
              entries: finalEntries,
            }),
          });

      const data = await res.json();
      if (res.ok && data.set) {
        toast.success(isEdit ? "단어장이 수정되었습니다." : "단어장이 생성되었습니다.");
        onSaved(data.set as VocabSetItem, isEdit);
        onClose();
      } else {
        toast.error(data.error || "저장 실패");
      }
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-3xl bg-surface-container-lowest border border-outline-variant rounded-xl p-5 space-y-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-outline-variant pb-3 shrink-0">
          <div className="flex items-center gap-2">
            <h3 className="ui-section-title text-on-surface">
              {isEdit ? "단어장 수정" : scope === "global" ? "공용 단어장 등록 (관리자)" : "내 단어장 만들기"}
            </h3>
            <span className="ui-badge px-2 py-0.5 rounded bg-primary/10 text-primary">
              {scope === "global" ? "GLOBAL" : "PERSONAL"}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-3.5 pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block ui-caption font-semibold text-on-surface mb-1">
                단어장 제목 *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: 필수 숙어 30선 / TOEIC Day 1"
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary"
                required
              />
            </div>

            <div>
              <label className="block ui-caption font-semibold text-on-surface mb-1">카테고리</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary"
              >
                {VOCAB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className={scope === "global" ? "sm:col-span-2" : "sm:col-span-3"}>
              <label className="block ui-caption font-semibold text-on-surface mb-1">
                설명 (선택)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="단어장 설명이나 학습 범위를 적어주세요"
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary"
              />
            </div>

            {scope === "global" && (
              <label className="flex items-center gap-2 px-3 py-2 rounded-md border border-outline-variant bg-surface-container-low cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="accent-primary w-3.5 h-3.5"
                />
                <span className="font-medium text-on-surface">사용자에게 공개</span>
              </label>
            )}
          </div>

          {/* 입력 방식 전환 (a=b 일괄 붙여넣기 vs 개별 행 편집) */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setInputMode("bulk")}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  inputMode === "bulk"
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container text-on-surface-variant"
                }`}
              >
                <FileText size={13} />
                <span>a=b 일괄 붙여넣기</span>
              </button>
              <button
                type="button"
                onClick={() => setInputMode("rows")}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  inputMode === "rows"
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container text-on-surface-variant"
                }`}
              >
                <ListPlus size={13} />
                <span>개별 편집 ({entries.filter((e) => e.term.trim() && e.meaning.trim()).length})</span>
              </button>
            </div>
          </div>

          {inputMode === "bulk" ? (
            <div className="space-y-2">
              <p className="ui-caption text-on-surface-variant">
                한 줄에 하나씩 <code className="font-mono text-primary">영어 = 뜻</code> 형태로 입력하세요.
                예문까지 넣으려면 <code className="font-mono text-primary">영어 = 뜻 | 예문</code> 형식을 사용하세요.
              </p>
              <textarea
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                rows={8}
                placeholder={`take off = 이륙하다, 벗다 | The plane took off on time.\nput off = 미루다, 연기하다\nbreak down = 고장 나다, 분석하다\ncome across = 우연히 마주치다`}
                className="w-full p-3 bg-surface-container-low border border-outline-variant rounded-lg text-xs font-mono text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary resize-y leading-relaxed"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleApplyBulk}
                  className="ui-button inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 cursor-pointer"
                >
                  <Plus size={13} />
                  <span>파싱해서 목록에 추가</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {entries.map((entry, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                    <span className="col-span-1 text-center font-mono text-[11px] text-on-surface-variant">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={entry.term}
                      onChange={(e) => handleUpdateRow(idx, "term", e.target.value)}
                      placeholder="영어 단어/숙어"
                      className="col-span-4 px-2.5 py-1.5 bg-surface-container-low border border-outline-variant rounded text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary"
                    />
                    <input
                      type="text"
                      value={entry.meaning}
                      onChange={(e) => handleUpdateRow(idx, "meaning", e.target.value)}
                      placeholder="뜻 (쉼표로 복수 가능)"
                      className="col-span-3 px-2.5 py-1.5 bg-surface-container-low border border-outline-variant rounded text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary"
                    />
                    <input
                      type="text"
                      value={entry.example || ""}
                      onChange={(e) => handleUpdateRow(idx, "example", e.target.value)}
                      placeholder="예문 (선택)"
                      className="col-span-3 px-2.5 py-1.5 bg-surface-container-low border border-outline-variant rounded text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(idx)}
                      className="col-span-1 p-1.5 text-on-surface-variant hover:text-destructive cursor-pointer flex justify-center"
                      aria-label="행 삭제"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  setEntries((prev) => [...prev, { term: "", meaning: "", example: "" }])
                }
                className="ui-button inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-xs text-on-surface cursor-pointer"
              >
                <Plus size={13} />
                <span>단어 행 추가</span>
              </button>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="ui-button px-3.5 py-2 rounded-md bg-surface-container text-on-surface-variant hover:bg-surface-container-high cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="ui-button px-4 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer disabled:opacity-60"
            >
              {isSaving ? "저장 중..." : isEdit ? "수정 완료" : "단어장 저장"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
