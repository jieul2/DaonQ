"use client";

import React, { useState, useEffect } from "react";
import { AlertCircle, Check, CheckCircle, Eye, Loader2, Save, X } from "lucide-react";
import { ImageCropUploadModal } from "@/components/common/ImageCropUploadModal";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { invalidateQuestionsCache } from "@/lib/questionsClient";
import {
  defaultQuestionFormData,
  parseCorrectAnswers,
  type QuestionData,
  type QuestionFormModalProps,
  type QuestionFormState,
} from "./questionForm/types";
import { QuestionModalHeader } from "./questionForm/QuestionModalHeader";
import { QuestionPreviewPane } from "./questionForm/QuestionPreviewPane";
import { QuestionBasicFields } from "./questionForm/QuestionBasicFields";
import { QuestionOptionalCards } from "./questionForm/QuestionOptionalCards";
import { QuestionOptionsEditor } from "./questionForm/QuestionOptionsEditor";

export type { QuestionData, QuestionFormModalProps };

function buildInitialState(
  source: QuestionData | null | undefined,
  defaultSubject?: string,
  defaultExamType?: string,
  defaultQuestionNumber?: number | string
): QuestionFormState {
  if (!source) {
    return {
      ...defaultQuestionFormData,
      subject: defaultSubject || "",
      examType: defaultExamType || "",
      questionNumber: String(defaultQuestionNumber ?? "1"),
      correctAnswer: ["1"],
    };
  }

  return {
    subject: source.subject || defaultSubject || "",
    examType: source.examType || defaultExamType || "",
    questionNumber: String(source.questionNumber ?? defaultQuestionNumber ?? "1"),
    questionType: source.questionType || "multiple-choice",
    title: source.title || "",
    codeSnippet: source.codeSnippet || "",
    imageUrl: source.imageUrl || "",
    options: source.options && source.options.length >= 2 ? source.options : ["", "", "", ""],
    correctAnswer: parseCorrectAnswers(source.correctAnswer),
    currentTagInput: "",
    explanation: source.explanation || "",
    revisionSummary: "",
    revisionReason: "",
    publishToCommunity: false,
    existingRevision: source.latestRevision || null,
    showSnippetCard: Boolean((source.codeSnippet || "").trim()),
    showImageCard: Boolean((source.imageUrl || "").trim()),
    showRevisionCard: false,
  };
}

export function QuestionFormModal(props: QuestionFormModalProps) {
  if (!props.isOpen) return null;
  const modalKey = `${props.questionId || props.initialData?._id || "new"}-${props.defaultSubject || ""}-${props.defaultExamType || ""}-${props.defaultQuestionNumber ?? ""}`;
  return <QuestionFormModalContent key={modalKey} {...props} />;
}

function QuestionFormModalContent({
  onClose,
  questionId,
  initialData,
  defaultSubject,
  defaultExamType,
  defaultQuestionNumber,
  feedbackId,
  apiEndpoint = "/api/questions",
  ownerEmail,
  showRevisionOptions = true,
  onSuccess,
  onResolveFeedback,
}: QuestionFormModalProps) {
  const hasInlineData = Boolean(initialData && (!questionId || initialData._id === questionId));
  const [formData, setFormData] = useState<QuestionFormState>(() =>
    buildInitialState(
      hasInlineData ? initialData : null,
      defaultSubject,
      defaultExamType,
      defaultQuestionNumber
    )
  );
  const [targetId, setTargetId] = useState<string | null>(
    hasInlineData ? initialData?._id || null : questionId || null
  );
  const [isLoading, setIsLoading] = useState(Boolean(!hasInlineData && questionId));
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [cropTargetFile, setCropTargetFile] = useState<File | null>(null);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);

  const editMode = Boolean(targetId || questionId || initialData?._id);

  const patchForm = (patch: Partial<QuestionFormState>) => {
    setFormData((prev) => ({ ...prev, ...patch }));
  };

  useEffect(() => {
    if (hasInlineData || !questionId) return;
    let ignore = false;
    fetch(`/api/questions?id=${questionId}`)
      .then((res) => {
        if (!res.ok) throw new Error("문항을 불러오지 못했습니다.");
        return res.json();
      })
      .then((data) => {
        if (ignore) return;
        const q: QuestionData | undefined = Array.isArray(data) ? data[0] : data;
        if (q) {
          setTargetId(q._id || questionId);
          setFormData(
            buildInitialState(q, defaultSubject, defaultExamType, defaultQuestionNumber)
          );
        }
      })
      .catch(() => {
        if (!ignore) toast.error("문항 상세 정보를 불러오지 못했습니다.");
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [hasInlineData, questionId, defaultSubject, defaultExamType, defaultQuestionNumber]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleTypeChange = (type: "multiple-choice" | "short-answer") => {
    setFormData((prev) => {
      if (prev.questionType === type) return prev;
      return {
        ...prev,
        questionType: type,
        correctAnswer:
          prev.correctAnswer.length > 0
            ? prev.correctAnswer
            : type === "multiple-choice"
            ? ["1"]
            : [],
      };
    });
  };

  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    patchForm({ options: newOptions });
  };

  const handleRemoveOption = (index: number) => {
    if (formData.options.length <= 2) {
      alertModal.warning("객관식 보기는 최소 2개 이상이어야 합니다.");
      return;
    }
    patchForm({ options: formData.options.filter((_, i) => i !== index) });
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const val = formData.currentTagInput.trim();
      if (val && !formData.correctAnswer.includes(val)) {
        patchForm({ correctAnswer: [...formData.correctAnswer, val], currentTagInput: "" });
      }
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    if (formData.correctAnswer.length <= 1) {
      alertModal.warning("최소 한 개 이상의 정답이 필요합니다.");
      return;
    }
    patchForm({ correctAnswer: formData.correctAnswer.filter((tag) => tag !== tagToRemove) });
  };

  const handleSubmit = async (e?: React.FormEvent, resolveAlso: boolean = false) => {
    if (e) e.preventDefault();
    setMessage(null);

    if (!formData.title.trim()) {
      toast.warning("문제 지문을 입력해주세요.");
      return;
    }

    const finalAnswers = [...formData.correctAnswer];
    const leftover = formData.currentTagInput.trim();
    if (leftover && !finalAnswers.includes(leftover)) finalAnswers.push(leftover);

    if (finalAnswers.length === 0) {
      toast.warning("최소 한 개 이상의 정답을 입력해주세요.");
      return;
    }

    const submitId = targetId || questionId || initialData?._id;
    const submitData = {
      subject: formData.subject,
      examType: formData.examType,
      questionNumber: Number(formData.questionNumber) || 1,
      questionType: formData.questionType,
      title: formData.title,
      codeSnippet: formData.codeSnippet,
      imageUrl: formData.imageUrl.trim(),
      options: formData.questionType === "multiple-choice" ? formData.options : [],
      correctAnswer: finalAnswers,
      explanation: formData.explanation,
      ...(ownerEmail ? { ownerEmail } : {}),
      ...(editMode && submitId
        ? {
            _id: submitId,
            ...(showRevisionOptions
              ? {
                  revisionSummary: formData.revisionSummary,
                  revisionReason: formData.revisionReason,
                  publishToCommunity: formData.publishToCommunity,
                }
              : {}),
          }
        : {}),
    };

    setIsSaving(true);
    try {
      const res = await fetch(apiEndpoint, {
        method: editMode ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submitData),
      });

      if (res.ok) {
        const resData = await res.json();
        const savedQ: QuestionData = resData.data || submitData;
        invalidateQuestionsCache();
        toast.success(
          editMode ? "문제가 성공적으로 수정되었습니다." : "새 문제가 성공적으로 등록되었습니다."
        );
        if (resData.communityPostCreated) {
          toast.info("커뮤니티 [공지] 게시판에도 문항 수정 공지가 등록되었습니다.");
        }
        onSuccess?.(savedQ);

        if (resolveAlso && feedbackId && onResolveFeedback) {
          const replyText = `신고해주신 문항(과목: ${formData.subject || "-"}, #${formData.questionNumber}번)의 오류가 수정·반영되었습니다. 감사합니다.`;
          await onResolveFeedback(feedbackId, replyText);
        }

        onClose();
      } else {
        const errorData = await res.json();
        const errMsg = errorData.error || errorData.message || "문제 저장 중 오류가 발생했습니다.";
        setMessage({ type: "error", text: errMsg });
        toast.error(errMsg);
      }
    } catch {
      const errMsg = "서버와 통신하는 중 문제가 발생했습니다.";
      setMessage({ type: "error", text: errMsg });
      toast.error(errMsg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-surface-container-lowest w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl flex flex-col border border-outline-variant">
        <QuestionModalHeader
          editMode={editMode}
          targetId={targetId}
          isPreviewMode={isPreviewMode}
          onTogglePreview={() => setIsPreviewMode((prev) => !prev)}
          onSetPreview={setIsPreviewMode}
          onClose={onClose}
        />

        <div className="p-5 sm:p-6 space-y-5">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center text-on-surface-variant space-y-2">
              <Loader2 size={24} className="animate-spin text-primary" />
              <span className="text-xs font-medium">문항 정보를 불러오는 중입니다...</span>
            </div>
          ) : (
            <>
              {message && (
                <div
                  className={`p-3.5 rounded-lg border ${
                    message.type === "success"
                      ? "bg-secondary/15 text-secondary border-secondary/30"
                      : "bg-destructive/15 text-destructive border-destructive/30"
                  } flex items-center gap-2 text-xs sm:text-sm font-medium`}
                >
                  {message.type === "success" ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                  <span>{message.text}</span>
                </div>
              )}

              {isPreviewMode ? (
                <QuestionPreviewPane
                  formData={formData}
                  editMode={editMode}
                  isSaving={isSaving}
                  showResolveButton={Boolean(feedbackId && onResolveFeedback)}
                  onBackToEdit={() => setIsPreviewMode(false)}
                  onSave={(resolveAlso) => handleSubmit(undefined, resolveAlso)}
                />
              ) : (
                <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-5">
                  <QuestionBasicFields
                    formData={formData}
                    onChange={handleChange}
                    onTypeChange={handleTypeChange}
                  />

                  <QuestionOptionalCards
                    formData={formData}
                    editMode={editMode}
                    showRevisionOptions={showRevisionOptions}
                    onChange={handleChange}
                    onPatch={patchForm}
                    onPickImageFile={(picked) => {
                      setCropTargetFile(picked);
                      setIsCropModalOpen(true);
                    }}
                  />

                  {formData.questionType === "multiple-choice" && (
                    <QuestionOptionsEditor
                      options={formData.options}
                      correctAnswer={formData.correctAnswer}
                      onSelectCorrect={(optNum) => patchForm({ correctAnswer: [String(optNum)] })}
                      onChangeOption={handleOptionChange}
                      onAddOption={() => patchForm({ options: [...formData.options, ""] })}
                      onRemoveOption={handleRemoveOption}
                    />
                  )}

                  <div className="space-y-2">
                    <label className="block text-xs sm:text-sm font-semibold text-on-surface">
                      정답 관리 (입력 후 <strong>Enter</strong> 또는 <strong>쉼표(,)</strong> 입력)
                    </label>
                    <div className="flex flex-wrap items-center gap-2 bg-surface-container-low border border-outline-variant rounded-lg p-2.5 min-h-[44px]">
                      {formData.correctAnswer.map((tag, idx) => (
                        <span
                          key={idx}
                          className="flex items-center gap-1.5 bg-primary/15 text-primary text-xs font-semibold px-2.5 py-1 rounded border border-primary/30"
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(tag)}
                            className="hover:text-destructive cursor-pointer"
                            title="삭제"
                          >
                            <X size={13} />
                          </button>
                        </span>
                      ))}
                      <input
                        type="text"
                        name="currentTagInput"
                        value={formData.currentTagInput}
                        onChange={handleChange}
                        onKeyDown={handleTagKeyDown}
                        placeholder={
                          formData.correctAnswer.length === 0
                            ? "정답을 입력하고 Enter를 누르세요..."
                            : "추가 정답 입력..."
                        }
                        className="flex-1 bg-transparent border-none outline-none text-xs sm:text-sm min-w-[140px] text-on-surface placeholder:text-on-surface-variant/50"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-semibold mb-1.5 text-on-surface">
                      해설 (선택)
                    </label>
                    <textarea
                      name="explanation"
                      value={formData.explanation}
                      onChange={handleChange}
                      rows={4}
                      placeholder="해설 내용을 입력하세요 (마크다운 지원)..."
                      className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-xs sm:text-sm focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 text-on-surface placeholder:text-on-surface-variant/50 leading-relaxed"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-outline-variant">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onClose}
                        className="ui-button px-4 py-2 rounded-lg border border-outline-variant bg-surface-container hover:bg-surface-container-high text-on-surface text-xs cursor-pointer"
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsPreviewMode(true)}
                        className="ui-button flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 text-xs cursor-pointer"
                      >
                        <Eye size={14} />
                        <span>미리보기</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      {feedbackId && onResolveFeedback && (
                        <button
                          type="button"
                          onClick={() => handleSubmit(undefined, true)}
                          disabled={isSaving}
                          className="ui-button flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs cursor-pointer disabled:opacity-50"
                        >
                          {isSaving ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Check size={14} />
                          )}
                          <span>수정 & 신고 해결완료 보관</span>
                        </button>
                      )}

                      <button
                        type="submit"
                        disabled={isSaving}
                        className="ui-button flex items-center gap-1.5 px-5 py-2 bg-primary hover:opacity-90 text-on-primary rounded-lg transition-opacity text-xs sm:text-sm cursor-pointer disabled:opacity-50"
                      >
                        {isSaving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                        <span>{editMode ? "수정 완료 (저장)" : "새 문항 저장"}</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      <ImageCropUploadModal
        isOpen={isCropModalOpen}
        file={cropTargetFile}
        onClose={() => {
          setIsCropModalOpen(false);
          setCropTargetFile(null);
        }}
        onUploaded={(url) => patchForm({ imageUrl: url })}
      />
    </div>
  );
}
