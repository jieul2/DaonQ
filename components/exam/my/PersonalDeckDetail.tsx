"use client";

import React from "react";
import { ArrowLeft, Copy, PencilLine, Play, Plus, Share2, Trash2 } from "lucide-react";
import type { PersonalQuestionItem, PersonalQuestionPack } from "./types";

interface PersonalDeckDetailProps {
  pack: PersonalQuestionPack;
  onBack: () => void;
  onStartExam: (pack: PersonalQuestionPack) => void;
  onShare: (pack: PersonalQuestionPack) => void;
  onClone: (pack: PersonalQuestionPack) => void;
  onAddQuestion: (pack: PersonalQuestionPack) => void;
  onEditQuestion: (q: PersonalQuestionItem) => void;
  onDeleteQuestion: (q: PersonalQuestionItem) => void;
}

export function PersonalDeckDetail({
  pack,
  onBack,
  onStartExam,
  onShare,
  onClone,
  onAddQuestion,
  onEditQuestion,
  onDeleteQuestion,
}: PersonalDeckDetailProps) {
  const canEdit = pack.relation === "mine" || pack.permission === "editor";

  return (
    <div className="w-full space-y-4 pb-12 text-on-surface">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-low hover:bg-surface-container text-xs font-semibold cursor-pointer shrink-0"
          >
            <ArrowLeft size={14} className="text-primary" />
            <span>목록으로</span>
          </button>
          <div className="min-w-0">
            <h1 className="ui-page-title text-on-surface truncate">
              {pack.subject} · {pack.examType}
            </h1>
            <p className="ui-caption text-on-surface-variant">
              총 {pack.questionCount}문항
              {pack.relation === "shared" ? ` · ${pack.ownerName}님 공유` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onStartExam(pack)}
            className="ui-button inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs hover:opacity-90 cursor-pointer"
          >
            <Play size={13} />
            <span>이 세트 풀기</span>
          </button>
          {pack.relation === "mine" && (
            <button
              type="button"
              onClick={() => onShare(pack)}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-low hover:bg-surface-container text-xs text-on-surface cursor-pointer"
            >
              <Share2 size={13} />
              <span>공유</span>
            </button>
          )}
          {pack.relation === "shared" && (
            <button
              type="button"
              onClick={() => onClone(pack)}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-low hover:bg-surface-container text-xs text-on-surface cursor-pointer"
            >
              <Copy size={13} />
              <span>내 문제로 복사</span>
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={() => onAddQuestion(pack)}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-primary/40 bg-primary/10 text-primary text-xs hover:bg-primary/20 cursor-pointer"
            >
              <Plus size={13} />
              <span>문제 추가</span>
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        {pack.questions.map((q) => (
          <div
            key={q._id}
            className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant flex items-start justify-between gap-3"
          >
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="ui-badge px-2 py-0.5 rounded bg-surface-container text-primary font-mono">
                  {q.questionNumber}번
                </span>
                <span className="ui-badge px-1.5 py-0.5 rounded bg-surface-container-low text-on-surface-variant border border-outline-variant">
                  {q.questionType === "short-answer" ? "주관식" : "객관식"}
                </span>
              </div>
              <p className="ui-body text-on-surface whitespace-pre-wrap break-keep">{q.title}</p>
              <p className="text-[11px] text-on-surface-variant">
                정답: <span className="text-on-surface font-semibold">{q.correctAnswer.join(", ")}</span>
              </p>
            </div>

            {canEdit && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onEditQuestion(q)}
                  className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container cursor-pointer"
                  title="수정"
                >
                  <PencilLine size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteQuestion(q)}
                  className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer"
                  title="삭제"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
