"use client";

import React from "react";
import {
  ChevronDown,
  ChevronRight,
  Code,
  Crop,
  FileEdit,
  Image as ImageIcon,
  Megaphone,
  Trash2,
} from "lucide-react";
import type { QuestionFormState } from "./types";

interface QuestionOptionalCardsProps {
  formData: QuestionFormState;
  editMode: boolean;
  showRevisionOptions?: boolean;
  onChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => void;
  onPatch: (patch: Partial<QuestionFormState>) => void;
  onPickImageFile: (file: File) => void;
}

export function QuestionOptionalCards({
  formData,
  editMode,
  showRevisionOptions = true,
  onChange,
  onPatch,
  onPickImageFile,
}: QuestionOptionalCardsProps) {
  return (
    <>
      <div className="rounded-xl border border-outline-variant bg-surface-container-low/50 overflow-hidden">
        <button
          type="button"
          onClick={() => onPatch({ showSnippetCard: !formData.showSnippetCard })}
          className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-surface-container-low transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Code size={15} className="text-primary shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-on-surface truncate">
              코드 스니펫 / 첨부 텍스트 (선택)
            </span>
            {formData.codeSnippet.trim() && (
              <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-semibold shrink-0">
                입력됨
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-on-surface-variant shrink-0">
            <span>{formData.showSnippetCard ? "접기" : "열기"}</span>
            {formData.showSnippetCard ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          </div>
        </button>

        {formData.showSnippetCard && (
          <div className="px-4 pb-4 pt-1 border-t border-outline-variant/60">
            <textarea
              name="codeSnippet"
              value={formData.codeSnippet}
              onChange={onChange}
              rows={4}
              placeholder="소스코드 또는 알고리즘 입력 (```java, ```css 마크다운 지원)..."
              className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-xs sm:text-sm focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 text-on-surface placeholder:text-on-surface-variant/50 font-mono"
            />
          </div>
        )}
      </div>

      <div className="rounded-xl border border-outline-variant bg-surface-container-low/50 overflow-hidden">
        <button
          type="button"
          onClick={() => onPatch({ showImageCard: !formData.showImageCard })}
          className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-surface-container-low transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <ImageIcon size={15} className="text-primary shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-on-surface truncate">
              문제 첨부 사진 (선택 · 16:9 카드 꽉 채움)
            </span>
            {formData.imageUrl && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-semibold shrink-0">
                첨부됨
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-on-surface-variant shrink-0">
            <span>{formData.showImageCard ? "접기" : "열기"}</span>
            {formData.showImageCard ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          </div>
        </button>

        {formData.showImageCard && (
          <div className="px-4 pb-4 pt-2 border-t border-outline-variant/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-on-surface-variant">
                업로드 전 16:9(1200×675) 고정 크기로 자른 뒤 Cloudinary에 저장합니다.
              </p>

              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-90 cursor-pointer transition-opacity">
                  <Crop size={13} />
                  <span>{formData.imageUrl ? "사진 교체" : "사진 선택 & 자르기"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const picked = e.target.files?.[0];
                      if (picked) onPickImageFile(picked);
                      e.target.value = "";
                    }}
                  />
                </label>
                {formData.imageUrl && (
                  <button
                    type="button"
                    onClick={() => onPatch({ imageUrl: "" })}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface-container hover:bg-surface-container-high text-error text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <Trash2 size={13} />
                    <span>삭제</span>
                  </button>
                )}
              </div>
            </div>

            {formData.imageUrl ? (
              <div className="w-full aspect-video rounded-lg overflow-hidden border border-outline-variant bg-surface-container-lowest">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={formData.imageUrl}
                  alt="첨부된 문제 이미지"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-full py-5 rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest/70 flex flex-col items-center justify-center text-center px-4 gap-1">
                <ImageIcon size={18} className="text-on-surface-variant/60" />
                <span className="text-xs text-on-surface-variant">
                  도표·회로도·ERD·화면 캡처 이미지를 16:9 비율로 맞춰 업로드할 수 있습니다.
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {editMode && showRevisionOptions && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 overflow-hidden">
          <button
            type="button"
            onClick={() => onPatch({ showRevisionCard: !formData.showRevisionCard })}
            className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-amber-500/10 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <FileEdit size={15} className="text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="text-xs sm:text-sm font-semibold text-amber-600 dark:text-amber-400 truncate">
                문항 수정 내용 & 수정 이유 (선택 · 입력 시 응시자 1회 안내)
              </span>
              {(formData.revisionSummary.trim() ||
                formData.revisionReason.trim() ||
                formData.publishToCommunity) && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-semibold shrink-0">
                  작성 중
                </span>
              )}
              {formData.existingRevision?.summary && (
                <span className="text-[11px] text-on-surface-variant truncate max-w-[220px]">
                  (최근: {formData.existingRevision.summary})
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-on-surface-variant shrink-0">
              <span>{formData.showRevisionCard ? "접기" : "열기"}</span>
              {formData.showRevisionCard ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
            </div>
          </button>

          {formData.showRevisionCard && (
            <div className="px-4 pb-4 pt-2 border-t border-amber-500/20 space-y-2.5">
              <div>
                <label className="block text-[11px] font-semibold mb-1 text-on-surface-variant">
                  수정 내용 (무엇을 수정했나요?)
                </label>
                <input
                  type="text"
                  name="revisionSummary"
                  value={formData.revisionSummary}
                  onChange={onChange}
                  placeholder="예: 보기 2번 오탈자 수정 및 정답 정정"
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-xs sm:text-sm focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 text-on-surface placeholder:text-on-surface-variant/50"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1 text-on-surface-variant">
                  수정 이유 (왜 수정했나요?)
                </label>
                <textarea
                  name="revisionReason"
                  value={formData.revisionReason}
                  onChange={onChange}
                  rows={2}
                  placeholder="예: 기존 보기에 모호한 표현이 있어 실제 기출문제 기준으로 명확하게 수정했습니다."
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-xs sm:text-sm focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 text-on-surface placeholder:text-on-surface-variant/50 leading-relaxed"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.publishToCommunity}
                  onChange={(e) => onPatch({ publishToCommunity: e.target.checked })}
                  className="accent-primary w-4 h-4 cursor-pointer"
                />
                <Megaphone size={14} className="text-primary shrink-0" />
                <span className="text-xs font-semibold text-on-surface">
                  커뮤니티 [공지] 게시판에도 이 문항 수정 내역 올리기
                </span>
              </label>
            </div>
          )}
        </div>
      )}
    </>
  );
}
