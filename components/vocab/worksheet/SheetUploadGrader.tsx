"use client";

import React, { useState } from "react";
import { Upload, ScanText, CheckCircle2, XCircle, Loader2, Save } from "lucide-react";
import { gradeVocabAnswer } from "@/lib/vocab/grader";
import { toast } from "@/lib/toast";
import type { VocabWorksheetDoc, VocabWorksheetItem } from "../types";

interface SheetUploadGraderProps {
  setId: string;
  setTitle: string;
  isAdmin: boolean;
  worksheets: VocabWorksheetDoc[];
  onWorksheetUpdated: (updated: VocabWorksheetDoc) => void;
  onRequestSubmitted?: () => void;
}

export function SheetUploadGrader({
  setId,
  setTitle,
  isAdmin,
  worksheets,
  onWorksheetUpdated,
  onRequestSubmitted,
}: SheetUploadGraderProps) {
  const [selectedCode, setSelectedCode] = useState(worksheets[0]?.sheetCode || "");
  const [fileDataUrl, setFileDataUrl] = useState<string | null>(null);
  const [fileMime, setFileMime] = useState<string>("image/png");
  const [fileName, setFileName] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [ocrNotice, setOcrNotice] = useState<string | null>(null);
  const [gradingItems, setGradingItems] = useState<VocabWorksheetItem[]>([]);
  const [activeSheet, setActiveSheet] = useState<VocabWorksheetDoc | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const loadSheetByCode = async (code: string): Promise<VocabWorksheetDoc | null> => {
    const clean = code.trim().toUpperCase();
    const local = worksheets.find((w) => w.sheetCode === clean);
    if (local) return local;
    try {
      const res = await fetch(`/api/vocab/worksheets?code=${encodeURIComponent(clean)}`);
      if (!res.ok) return null;
      const data = await res.json();
      return (data.worksheet as VocabWorksheetDoc) || null;
    } catch {
      return null;
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast.error("파일 크기는 15MB 이하만 업로드할 수 있습니다.");
      return;
    }
    setFileMime(file.type || "image/png");
    setFileName(file.name);
    setOcrNotice(null);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setFileDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleOpenManualSheet = async () => {
    if (!selectedCode.trim()) {
      toast.warning("채점할 워크시트 코드를 선택하거나 입력해 주세요.");
      return;
    }
    const found = await loadSheetByCode(selectedCode);
    if (!found) {
      toast.error("해당 코드의 워크시트를 찾을 수 없습니다.");
      return;
    }
    setActiveSheet(found);
    setGradingItems(found.items.map((it) => ({ ...it })));
  };

  const handleRunAiOcr = async () => {
    if (!fileDataUrl) {
      toast.warning("채운 답안지 이미지 또는 PDF를 먼저 업로드해 주세요.");
      return;
    }

    setIsAnalyzing(true);
    setOcrNotice(null);
    try {
      const preSelected = selectedCode ? await loadSheetByCode(selectedCode) : null;

      // 일반 사용자는 직접 AI 호출 불가 → 관리자 승인 요청으로 접수
      if (!isAdmin) {
        const reqRes = await fetch("/api/vocab/ocr-requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            setId,
            setTitle,
            worksheetId: preSelected?._id || null,
            sheetCode: preSelected?.sheetCode || selectedCode || null,
            mode: "sheet",
            fileDataUrl,
            mimeType: fileMime,
            fileName,
            expectedCount: preSelected?.items.length || 0,
          }),
        });
        const reqData = await reqRes.json();
        if (!reqRes.ok || !reqData.success) {
          toast.error(reqData.error || "AI 채점 요청 접수에 실패했습니다.");
          return;
        }
        setOcrNotice(
          "AI 채점 요청을 접수했습니다. 관리자가 승인하면 판독 결과가 시험지 이력에 반영됩니다."
        );
        window.dispatchEvent(new CustomEvent("daonq:vocab-ocr-updated"));
        onRequestSubmitted?.();
        toast.success("AI 채점 요청을 관리자에게 전송했습니다.");
        return;
      }

      const res = await fetch("/api/vocab/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "sheet",
          fileDataUrl,
          mimeType: fileMime,
          expectedCount: preSelected?.items.length,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setOcrNotice(
          data.error || "손글씨 자동 판독에 실패했습니다. 아래에서 직접 입력해 채점할 수 있습니다."
        );
        if (preSelected) {
          setActiveSheet(preSelected);
          setGradingItems(preSelected.items.map((it) => ({ ...it })));
        }
        toast.warning("자동 판독 대신 수동 보정 채점 모드로 전환했습니다.");
        return;
      }

      const detectedCode: string = data.sheetCode || selectedCode;
      const targetSheet = detectedCode ? await loadSheetByCode(detectedCode) : preSelected;
      if (!targetSheet) {
        toast.warning(
          "답안 판독은 완료되었으나 워크시트 코드를 찾지 못했습니다. 위에서 시험지 코드를 선택해 다시 시도하세요."
        );
        return;
      }

      setSelectedCode(targetSheet.sheetCode);
      const ocrAnswers = (data.answers || {}) as Record<string, string>;
      const graded = targetSheet.items.map((it) => {
        const ocrVal = (ocrAnswers[String(it.index)] || "").trim();
        const answerSide = it.promptSide === "term" ? "meaning" : "term";
        const expected = answerSide === "term" ? it.term : it.meaning;
        return {
          ...it,
          ocrText: ocrVal,
          userAnswer: ocrVal,
          isCorrect: gradeVocabAnswer(ocrVal, expected, answerSide),
        };
      });

      setActiveSheet(targetSheet);
      setGradingItems(graded);
      setOcrNotice(`AI(${data.provider})로 ${targetSheet.sheetCode} 답안지 판독 및 자동 채점을 완료했습니다. 오인식 항목은 직접 수정할 수 있습니다.`);
      toast.success("답안지 자동 판독 및 채점 완료");
    } catch {
      toast.error("OCR 요청 중 오류가 발생했습니다.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUpdateAnswer = (idx: number, nextVal: string) => {
    setGradingItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        const answerSide = it.promptSide === "term" ? "meaning" : "term";
        const expected = answerSide === "term" ? it.term : it.meaning;
        return {
          ...it,
          userAnswer: nextVal,
          isCorrect: gradeVocabAnswer(nextVal, expected, answerSide),
        };
      })
    );
  };

  const handleToggleCorrect = (idx: number) => {
    setGradingItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, isCorrect: !it.isCorrect } : it))
    );
  };

  const handleSaveGrade = async () => {
    if (!activeSheet) return;
    setIsSaving(true);
    try {
      const res = await fetch("/api/vocab/worksheets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _id: activeSheet._id, items: gradingItems }),
      });
      const data = await res.json();
      if (res.ok && data.worksheet) {
        setActiveSheet(data.worksheet);
        onWorksheetUpdated(data.worksheet);
        toast.success(
          `채점 결과 저장 완료 (${data.worksheet.score?.correct}/${data.worksheet.score?.total} 정답)`
        );
      } else {
        toast.error(data.error || "저장 실패");
      }
    } catch {
      toast.error("네트워크 오류");
    } finally {
      setIsSaving(false);
    }
  };

  const correctCount = gradingItems.filter((it) => it.isCorrect === true).length;

  return (
    <div className="space-y-4">
      <div className="p-4 bg-surface-container-lowest border border-outline-variant rounded-xl space-y-3">
        <div className="space-y-1">
          <h3 className="ui-card-title text-on-surface">
            외부 필기 앱(굿노트·삼성노트 등) 답안지 업로드 채점
          </h3>
          <p className="ui-caption text-on-surface-variant">
            내보낸 PNG/PDF 시험지에 손글씨를 채워 저장한 뒤 업로드하면 워크시트 코드(DQ-XXXXXX)로 정답 키를 매칭해 자동 판독·채점합니다.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
          <div className="md:col-span-5">
            <label className="block ui-caption font-semibold text-on-surface mb-1">
              채점할 워크시트 코드
            </label>
            <select
              value={selectedCode}
              onChange={(e) => setSelectedCode(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface font-mono focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary"
            >
              <option value="">자동 인식 (또는 직접 선택)</option>
              {worksheets.map((w) => (
                <option key={w._id} value={w.sheetCode}>
                  {w.sheetCode} — {w.setTitle} ({w.items.length}문항)
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="block ui-caption font-semibold text-on-surface mb-1">
              답안지 파일 (PNG / JPG / PDF)
            </label>
            <label className="flex items-center gap-2 px-3 py-2 rounded-md border border-dashed border-outline-variant bg-surface-container-low hover:border-primary/60 text-xs text-on-surface-variant cursor-pointer truncate">
              <Upload size={14} className="text-primary shrink-0" />
              <span className="truncate">{fileName || "파일 선택..."}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <div className="md:col-span-3 flex gap-1.5">
            <button
              type="button"
              onClick={handleRunAiOcr}
              disabled={isAnalyzing || !fileDataUrl}
              className="flex-1 ui-button inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {isAnalyzing ? <Loader2 size={13} className="animate-spin" /> : <ScanText size={13} />}
              <span>
                {isAnalyzing
                  ? isAdmin
                    ? "판독 중..."
                    : "요청 중..."
                  : isAdmin
                  ? "AI 채점"
                  : "AI 채점 요청"}
              </span>
            </button>
            <button
              type="button"
              onClick={handleOpenManualSheet}
              disabled={!selectedCode}
              className="ui-button px-2.5 py-2 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-xs text-on-surface cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              수동 채점
            </button>
          </div>
        </div>

        {ocrNotice && (
          <p className="ui-caption px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-on-surface-variant">
            {ocrNotice}
          </p>
        )}
      </div>

      {/* 업로드 원본 + 채점 결과 보정 테이블 */}
      {(fileDataUrl || activeSheet) && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {fileDataUrl && (
            <div className="xl:col-span-5 p-3 bg-surface-container-lowest border border-outline-variant rounded-xl space-y-2">
              <div className="text-xs font-semibold text-on-surface">업로드한 답안지 원본</div>
              {fileMime === "application/pdf" ? (
                <iframe
                  src={fileDataUrl}
                  title="업로드 PDF 미리보기"
                  className="w-full h-[520px] rounded border border-outline-variant bg-white"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={fileDataUrl}
                  alt="업로드 답안지 미리보기"
                  className="w-full h-auto rounded border border-outline-variant bg-white"
                />
              )}
            </div>
          )}

          {activeSheet && (
            <div
              className={`${
                fileDataUrl ? "xl:col-span-7" : "xl:col-span-12"
              } bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden`}
            >
              <div className="p-3 bg-surface-container-low border-b border-outline-variant flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-primary">{activeSheet.sheetCode}</span>
                  <span className="font-semibold text-on-surface">
                    정답 {correctCount} / {gradingItems.length} (
                    {gradingItems.length > 0
                      ? Math.round((correctCount / gradingItems.length) * 100)
                      : 0}
                    %)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSaveGrade}
                  disabled={isSaving}
                  className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary cursor-pointer disabled:opacity-60"
                >
                  <Save size={13} />
                  <span>{isSaving ? "저장 중..." : "채점 결과 저장"}</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface-container-low/50 text-on-surface-variant">
                      <th className="py-2 px-2 w-10 text-center">No</th>
                      <th className="py-2 px-2.5 text-left">문제</th>
                      <th className="py-2 px-2.5 text-left">정답</th>
                      <th className="py-2 px-2.5 text-left">판독 / 입력 답안</th>
                      <th className="py-2 px-2 w-16 text-center">판정</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {gradingItems.map((it, idx) => {
                      const prompt = it.promptSide === "term" ? it.term : it.meaning;
                      const expected = it.promptSide === "term" ? it.meaning : it.term;
                      return (
                        <tr key={it.index}>
                          <td className="py-2 px-2 text-center font-mono text-on-surface-variant">
                            {it.index}
                          </td>
                          <td className="py-2 px-2.5 font-semibold text-on-surface">{prompt}</td>
                          <td className="py-2 px-2.5 text-on-surface-variant">{expected}</td>
                          <td className="py-2 px-2.5">
                            <input
                              type="text"
                              value={it.userAnswer || ""}
                              onChange={(e) => handleUpdateAnswer(idx, e.target.value)}
                              placeholder="직접 입력/보정"
                              className="w-full px-2 py-1 rounded border border-outline-variant bg-surface-container-low text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary"
                            />
                          </td>
                          <td className="py-2 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleCorrect(idx)}
                              className={`inline-flex items-center justify-center p-1 rounded cursor-pointer ${
                                it.isCorrect
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-red-600 dark:text-red-400"
                              }`}
                              title="클릭하여 정/오답 수동 전환"
                            >
                              {it.isCorrect ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
