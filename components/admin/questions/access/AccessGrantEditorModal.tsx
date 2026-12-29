"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { toast } from "@/lib/toast";
import type {
  AdminQuestionAccessPair,
  AdminQuestionCatalogSubject,
  GrantEditorTarget,
} from "./types";

interface AccessGrantEditorModalProps {
  target: GrantEditorTarget | null;
  catalog: AdminQuestionCatalogSubject[];
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}

function pairKey(subject: string, examType: string) {
  return `${subject}\0${examType}`;
}

export function AccessGrantEditorModal({
  target,
  catalog,
  onClose,
  onSaved,
}: AccessGrantEditorModalProps) {
  if (!target) return null;
  return (
    <AccessGrantEditorModalContent
      key={`${target.mode}-${target.requestId || target.userEmail}`}
      target={target}
      catalog={catalog}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function AccessGrantEditorModalContent({
  target,
  catalog,
  onClose,
  onSaved,
}: {
  target: GrantEditorTarget;
  catalog: AdminQuestionCatalogSubject[];
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const [grantAll, setGrantAll] = useState(target.initialGrantAll);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(
    () => new Set(target.initialGrants.map((g) => pairKey(g.subject, g.examType)))
  );
  const [adminNote, setAdminNote] = useState(target.initialNote);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const selectedPairs = useMemo<AdminQuestionAccessPair[]>(() => {
    return Array.from(selectedKeys).map((k) => {
      const [subject, examType] = k.split("\0");
      return { subject, examType };
    });
  }, [selectedKeys]);

  const togglePair = (subject: string, examType: string) => {
    const key = pairKey(subject, examType);
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleSubjectAll = (subj: AdminQuestionCatalogSubject) => {
    const keys = subj.examTypes.map((e) => pairKey(subj.subject, e.examType));
    setSelectedKeys((prev) => {
      const allSelected = keys.every((k) => prev.has(k));
      const next = new Set(prev);
      keys.forEach((k) => {
        if (allSelected) next.delete(k);
        else next.add(k);
      });
      return next;
    });
  };

  const handleSave = async () => {
    if (target.mode === "approve" && !grantAll && selectedPairs.length === 0) {
      toast.warning("승인할 과목·회차를 선택하거나 전체 허용을 켜 주세요.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/questions/access", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          target.mode === "approve"
            ? {
                action: "approve",
                requestId: target.requestId,
                grantAll,
                grants: selectedPairs,
                adminNote: adminNote.trim(),
              }
            : {
                action: "grant",
                userEmail: target.userEmail,
                userName: target.userName,
                grantAll,
                grants: selectedPairs,
                adminNote: adminNote.trim(),
              }
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "권한 저장에 실패했습니다.");
        return;
      }

      if (target.mode === "approve") {
        toast.success(`${target.userName || target.userEmail}님 요청을 승인했습니다.`);
      } else if (data.revoked) {
        toast.success(`${target.userName || target.userEmail}님의 기출 접근 권한을 해제했습니다.`);
      } else {
        toast.success(`${target.userName || target.userEmail}님의 접근 권한을 저장했습니다.`);
      }

      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("daonq:question-access-updated"));
      }
      await onSaved();
      onClose();
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-outline-variant flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="ui-section-title text-on-surface">
              {target.mode === "approve" ? "접근 요청 승인 및 권한 지정" : "사용자 기출 접근 권한 설정"}
            </h3>
            <p className="ui-caption text-on-surface-variant mt-0.5 truncate">
              {target.userName ? `${target.userName} · ` : ""}
              <span className="font-mono">{target.userEmail}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer shrink-0"
            aria-label="닫기"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {target.requestedMessage && (
            <div className="p-3 rounded-lg bg-surface-container-low border border-outline-variant space-y-1">
              <span className="ui-badge text-on-surface-variant font-semibold">사용자 요청 메시지</span>
              <p className="ui-caption text-on-surface whitespace-pre-wrap break-keep">
                {target.requestedMessage}
              </p>
            </div>
          )}

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-surface-container-low border border-outline-variant cursor-pointer select-none">
            <div>
              <div className="text-xs sm:text-sm font-semibold text-on-surface">
                전체 과목·회차 허용
              </div>
              <div className="ui-caption text-on-surface-variant">
                향후 새로 추가되는 기출 과목과 회차까지 모두 열람할 수 있게 합니다.
              </div>
            </div>
            <input
              type="checkbox"
              checked={grantAll}
              onChange={(e) => setGrantAll(e.target.checked)}
              className="accent-primary w-4 h-4 cursor-pointer shrink-0"
            />
          </label>

          {!grantAll && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="ui-card-title text-on-surface">과목 및 회차 선택</span>
                <span className="ui-caption text-on-surface-variant font-mono tabular-nums">
                  {selectedPairs.length}개 선택됨
                </span>
              </div>

              {catalog.length === 0 ? (
                <div className="p-6 text-center rounded-lg border border-outline-variant bg-surface-container-low ui-caption text-on-surface-variant">
                  등록된 기출문제가 없습니다. 먼저 문항을 등록해 주세요.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {catalog.map((subj) => {
                    const subjKeys = subj.examTypes.map((e) => pairKey(subj.subject, e.examType));
                    const selectedCount = subjKeys.filter((k) => selectedKeys.has(k)).length;
                    const allChecked = subjKeys.length > 0 && selectedCount === subjKeys.length;

                    return (
                      <div
                        key={subj.subject}
                        className="rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden"
                      >
                        <div className="px-3.5 py-2.5 bg-surface-container-low border-b border-outline-variant/60 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs sm:text-sm font-semibold text-on-surface truncate">
                              {subj.subject}
                            </span>
                            <span className="ui-caption text-on-surface-variant font-mono tabular-nums">
                              {selectedCount}/{subj.examTypes.length}회차 ({subj.totalQuestions}문항)
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleSubjectAll(subj)}
                            className="ui-caption font-semibold text-primary hover:underline cursor-pointer shrink-0"
                          >
                            {allChecked ? "전체 해제" : "과목 전체 선택"}
                          </button>
                        </div>

                        <div className="p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {subj.examTypes.map((et) => {
                            const checked = selectedKeys.has(pairKey(subj.subject, et.examType));
                            return (
                              <button
                                key={et.examType}
                                type="button"
                                onClick={() => togglePair(subj.subject, et.examType)}
                                className={`px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                  checked
                                    ? "bg-primary/10 border-primary/40 text-on-surface"
                                    : "bg-surface-container-low border-outline-variant text-on-surface-variant hover:text-on-surface"
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                      checked
                                        ? "bg-primary border-primary text-on-primary"
                                        : "border-outline-variant bg-surface-container-lowest"
                                    }`}
                                  >
                                    {checked && <Check size={11} />}
                                  </span>
                                  <span className="text-xs font-medium truncate">
                                    {et.examType}
                                  </span>
                                </div>
                                <span className="text-[11px] font-mono tabular-nums text-on-surface-variant shrink-0">
                                  {et.questionCount}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block ui-caption font-semibold text-on-surface mb-1">
              관리자 메모 (선택)
            </label>
            <input
              type="text"
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              maxLength={500}
              placeholder="예: 2026 1회 스터디 멤버 승인"
              className="w-full px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary"
            />
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-outline-variant flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="ui-button px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface text-xs cursor-pointer"
          >
            취소
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="ui-button px-4 py-2 rounded-lg bg-primary text-on-primary hover:opacity-90 text-xs cursor-pointer disabled:opacity-60"
          >
            {isSaving
              ? "저장 중..."
              : target.mode === "approve"
              ? "선택 권한으로 승인"
              : !grantAll && selectedPairs.length === 0
              ? "권한 해제"
              : "권한 저장"}
          </button>
        </div>
      </div>
    </div>
  );
}
