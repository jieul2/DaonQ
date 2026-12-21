"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import {
  PenTool,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { gradeVocabAnswer } from "@/lib/vocab/grader";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import {
  getVocabEntryKey,
  type VocabBlankMode,
  type VocabSetItem,
  type VocabWorksheetDoc,
  type VocabWorksheetItem,
} from "./types";
import { downloadWorksheetAsPng, printWorksheetAsPdf } from "./worksheet/exportWorksheetImage";
import { SheetUploadGrader } from "./worksheet/SheetUploadGrader";
import { WorksheetHistoryTable } from "./worksheet/WorksheetHistoryTable";
import { WorksheetRequestsList, type MyOcrRequestItem } from "./worksheet/WorksheetRequestsList";
import { WorksheetToolbar } from "./worksheet/WorksheetToolbar";
import { WorksheetTable } from "./worksheet/WorksheetTable";
import { WorksheetRowMenu } from "./worksheet/WorksheetRowMenu";
import { WorksheetSubTabs, type WorksheetSubTab } from "./worksheet/WorksheetSubTabs";
import { buildWorksheetItems } from "./worksheet/worksheetHelpers";

interface VocabWorksheetTabProps {
  vocabSet: VocabSetItem;
  onRecordResults: (results: Array<{ entryKey: string; isCorrect: boolean }>) => void;
}

export function VocabWorksheetTab({ vocabSet, onRecordResults }: VocabWorksheetTabProps) {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";
  const [subTab, setSubTab] = useState<WorksheetSubTab>("solve");
  const [mode, setMode] = useState<VocabBlankMode>("mixed");
  const [inputType, setInputType] = useState<"keyboard" | "handwriting">("keyboard");
  const [items, setItems] = useState<VocabWorksheetItem[]>(() =>
    buildWorksheetItems(vocabSet, "mixed")
  );
  const [graded, setGraded] = useState(false);
  const [activeSheet, setActiveSheet] = useState<VocabWorksheetDoc | null>(null);
  const [savedWorksheets, setSavedWorksheets] = useState<VocabWorksheetDoc[]>([]);
  const [myRequests, setMyRequests] = useState<MyOcrRequestItem[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [isGradingOcr, setIsGradingOcr] = useState(false);
  const [ocrNotice, setOcrNotice] = useState<string | null>(null);

  const canvasDataMapRef = useRef<Record<number, string>>({});
  const {
    menuState: rowMenuState,
    openContextMenu: openRowContextMenu,
    closeContextMenu: closeRowContextMenu,
  } = useContextMenu<VocabWorksheetItem>();

  const reloadMyRequests = async () => {
    try {
      const res = await fetch(
        `/api/vocab/ocr-requests?setId=${encodeURIComponent(vocabSet._id)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        setMyRequests(Array.isArray(data.requests) ? data.requests : []);
      }
    } catch {}
  };

  useEffect(() => {
    let ignore = false;
    async function loadHistory() {
      try {
        const [wsRes, reqRes] = await Promise.all([
          fetch(`/api/vocab/worksheets?setId=${encodeURIComponent(vocabSet._id)}`),
          fetch(`/api/vocab/ocr-requests?setId=${encodeURIComponent(vocabSet._id)}`, {
            cache: "no-store",
          }),
        ]);
        if (wsRes.ok && !ignore) {
          const data = await wsRes.json();
          setSavedWorksheets(Array.isArray(data.worksheets) ? data.worksheets : []);
        }
        if (reqRes.ok && !ignore) {
          const data = await reqRes.json();
          setMyRequests(Array.isArray(data.requests) ? data.requests : []);
        }
      } catch {}
    }
    loadHistory();
    return () => {
      ignore = true;
    };
  }, [vocabSet._id]);

  const regenerateSheet = (nextMode: VocabBlankMode = mode) => {
    setMode(nextMode);
    setItems(buildWorksheetItems(vocabSet, nextMode));
    setGraded(false);
    setActiveSheet(null);
    setOcrNotice(null);
    canvasDataMapRef.current = {};
  };

  const ensureWorksheetSaved = async (): Promise<VocabWorksheetDoc | null> => {
    if (activeSheet) return activeSheet;
    try {
      const res = await fetch("/api/vocab/worksheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          setId: vocabSet._id,
          setTitle: vocabSet.title,
          mode,
          items,
        }),
      });
      const data = await res.json();
      if (res.ok && data.worksheet) {
        const created = data.worksheet as VocabWorksheetDoc;
        setActiveSheet(created);
        setSavedWorksheets((prev) => [created, ...prev.filter((w) => w._id !== created._id)]);
        return created;
      }
      toast.error(data.error || "워크시트 코드 발급 실패");
      return null;
    } catch {
      toast.error("네트워크 오류");
      return null;
    }
  };

  const handleExport = async (kind: "png" | "pdf") => {
    if (items.length === 0) return;
    setIsExporting(true);
    try {
      const sheet = await ensureWorksheetSaved();
      if (!sheet) return;
      if (kind === "png") {
        downloadWorksheetAsPng({
          setTitle: vocabSet.title,
          sheetCode: sheet.sheetCode,
          items: sheet.items,
        });
        toast.success(`PNG 시험지(${sheet.sheetCode})를 저장했습니다.`);
      } else {
        printWorksheetAsPdf({
          setTitle: vocabSet.title,
          sheetCode: sheet.sheetCode,
          items: sheet.items,
        });
      }
    } finally {
      setIsExporting(false);
    }
  };

  const persistGrade = async (gradedItems: VocabWorksheetItem[]) => {
    if (activeSheet) {
      const res = await fetch("/api/vocab/worksheets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _id: activeSheet._id, items: gradedItems }),
      });
      if (res.ok) {
        const data = await res.json();
        setActiveSheet(data.worksheet);
        setSavedWorksheets((prev) =>
          prev.map((w) => (w._id === data.worksheet._id ? data.worksheet : w))
        );
      }
    } else {
      const res = await fetch("/api/vocab/worksheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          setId: vocabSet._id,
          setTitle: vocabSet.title,
          mode,
          items: gradedItems,
          autoGrade: true,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setActiveSheet(data.worksheet);
        setSavedWorksheets((prev) => [data.worksheet, ...prev]);
      }
    }
  };

  const handleGradeKeyboard = async () => {
    const next = items.map((it) => {
      const answerSide = it.promptSide === "term" ? "meaning" : "term";
      const expected = answerSide === "term" ? it.term : it.meaning;
      return {
        ...it,
        isCorrect: gradeVocabAnswer(it.userAnswer || "", expected, answerSide),
      };
    });
    setItems(next);
    setGraded(true);
    const correct = next.filter((it) => it.isCorrect).length;
    await persistGrade(next);
    onRecordResults(
      next.map((it) => ({
        entryKey: getVocabEntryKey(it),
        isCorrect: Boolean(it.isCorrect),
      }))
    );
    toast.success(`채점 완료: ${correct} / ${next.length} 정답`);
  };

  const handleGradeHandwriting = async () => {
    const payloadCells = items
      .filter((it) => Boolean(canvasDataMapRef.current[it.index]))
      .map((it) => ({
        index: it.index,
        answerSide: (it.promptSide === "term" ? "meaning" : "term") as "term" | "meaning",
        imageDataUrl: canvasDataMapRef.current[it.index],
      }));

    if (payloadCells.length === 0) {
      toast.warning("먼저 빈칸에 손글씨로 답을 작성해 주세요.");
      return;
    }

    setIsGradingOcr(true);
    setOcrNotice(null);
    try {
      if (!isAdmin) {
        const sheet = await ensureWorksheetSaved();
        if (!sheet) return;
        const reqRes = await fetch("/api/vocab/ocr-requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            setId: vocabSet._id,
            setTitle: vocabSet.title,
            worksheetId: sheet._id,
            sheetCode: sheet.sheetCode,
            mode: "cells",
            cells: payloadCells,
            expectedCount: payloadCells.length,
          }),
        });
        const reqData = await reqRes.json();
        if (!reqRes.ok || !reqData.success) {
          toast.error(reqData.error || "AI 채점 요청 접수 실패");
          return;
        }
        setOcrNotice(
          `AI 채점 요청(${sheet.sheetCode})이 접수되었습니다. 관리자 승인 후 자동으로 채점 결과가 반영됩니다.`
        );
        window.dispatchEvent(new CustomEvent("daonq:vocab-ocr-updated"));
        await reloadMyRequests();
        toast.success("AI 채점 요청을 관리자에게 전송했습니다.");
        return;
      }

      const res = await fetch("/api/vocab/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "cells", items: payloadCells }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setOcrNotice(
          data.error ||
            "손글씨 AI 판독을 사용할 수 없습니다. 아래 입력칸에 답을 적어 수동 채점해 주세요."
        );
        setGraded(false);
        setInputType("keyboard");
        toast.warning("AI 판독 키가 설정되지 않아 키보드 보정 모드로 안내했습니다.");
        return;
      }

      const ocrAnswers = (data.answers || {}) as Record<string, string>;
      const next = items.map((it) => {
        const recognized = (ocrAnswers[String(it.index)] ?? it.userAnswer ?? "").trim();
        const answerSide = it.promptSide === "term" ? "meaning" : "term";
        const expected = answerSide === "term" ? it.term : it.meaning;
        return {
          ...it,
          ocrText: recognized,
          userAnswer: recognized,
          isCorrect: gradeVocabAnswer(recognized, expected, answerSide),
        };
      });

      setItems(next);
      setGraded(true);
      await persistGrade(next);
      onRecordResults(
        next.map((it) => ({
          entryKey: getVocabEntryKey(it),
          isCorrect: Boolean(it.isCorrect),
        }))
      );
      const correct = next.filter((it) => it.isCorrect).length;
      setOcrNotice(`AI(${data.provider}) 판독 완료! 오인식된 답안은 텍스트로 고친 뒤 정/오답을 토글할 수 있습니다.`);
      toast.success(`손글씨 판독 및 채점 완료: ${correct} / ${next.length} 정답`);
    } catch {
      toast.error("손글씨 판독 요청 중 오류가 발생했습니다.");
    } finally {
      setIsGradingOcr(false);
    }
  };

  const handleDeleteWorksheet = async (id: string) => {
    const ok = await alertModal.confirm({
      title: "시험지 이력 삭제",
      message: "이 워크시트 기록을 삭제하시겠습니까?",
      confirmText: "삭제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!ok) return;
    const res = await fetch(`/api/vocab/worksheets?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setSavedWorksheets((prev) => prev.filter((w) => w._id !== id));
      if (activeSheet?._id === id) setActiveSheet(null);
      toast.success("삭제했습니다.");
    }
  };

  const correctCount = items.filter((it) => it.isCorrect === true).length;

  return (
    <div className="space-y-4">
      <WorksheetSubTabs
        subTab={subTab}
        historyCount={savedWorksheets.length}
        sheetCode={activeSheet?.sheetCode}
        onChangeSubTab={setSubTab}
      />

      {subTab === "upload" && (
        <SheetUploadGrader
          setId={vocabSet._id}
          setTitle={vocabSet.title}
          isAdmin={isAdmin}
          worksheets={savedWorksheets}
          onWorksheetUpdated={(updated) => {
            setSavedWorksheets((prev) =>
              prev.some((w) => w._id === updated._id)
                ? prev.map((w) => (w._id === updated._id ? updated : w))
                : [updated, ...prev]
            );
          }}
          onRequestSubmitted={reloadMyRequests}
        />
      )}

      {subTab === "history" && (
        <div className="space-y-4">
          <WorksheetHistoryTable
            worksheets={savedWorksheets}
            onOpenWorksheet={(w) => {
              setActiveSheet(w);
              setMode(w.mode);
              setItems(w.items);
              setGraded(Boolean(w.gradedAt));
              setSubTab("solve");
            }}
            onDeleteWorksheet={handleDeleteWorksheet}
          />
          <WorksheetRequestsList requests={myRequests} />
        </div>
      )}

      {subTab === "solve" && (
        <div className="space-y-3">
          <WorksheetToolbar
            mode={mode}
            inputType={inputType}
            isExporting={isExporting}
            onChangeMode={regenerateSheet}
            onChangeInputType={setInputType}
            onReshuffle={() => regenerateSheet(mode)}
            onExportPng={() => handleExport("png")}
            onExportPdf={() => handleExport("pdf")}
          />

          {ocrNotice && (
            <p className="ui-caption px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-on-surface-variant">
              {ocrNotice}
            </p>
          )}

          {graded && (
            <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant flex items-center justify-between gap-2 flex-wrap">
              <div className="text-sm font-semibold text-on-surface">
                채점 결과:{" "}
                <span className="text-primary tabular-nums">
                  {correctCount} / {items.length} (
                  {items.length > 0 ? Math.round((correctCount / items.length) * 100) : 0}%)
                </span>
              </div>
              <button
                type="button"
                onClick={() => regenerateSheet(mode)}
                className="ui-button inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-on-primary text-xs cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>새 시험지 생성</span>
              </button>
            </div>
          )}

          <WorksheetTable
            items={items}
            inputType={inputType}
            graded={graded}
            onCanvasChange={(idx, url) => {
              if (url) canvasDataMapRef.current[idx] = url;
              else delete canvasDataMapRef.current[idx];
            }}
            onItemsChange={setItems}
            onRowContextMenu={openRowContextMenu}
          />

          <div className="flex items-center justify-end gap-2">
            {inputType === "handwriting" ? (
              <button
                type="button"
                onClick={handleGradeHandwriting}
                disabled={isGradingOcr}
                className="ui-button inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer disabled:opacity-60"
              >
                {isGradingOcr ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <PenTool size={15} />
                )}
                <span>
                  {isGradingOcr
                    ? isAdmin
                      ? "손글씨 판독·채점 중..."
                      : "요청 전송 중..."
                    : isAdmin
                    ? "손글씨 AI 판독 및 채점"
                    : "AI 채점 요청 (관리자 승인)"}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGradeKeyboard}
                className="ui-button inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
              >
                <CheckCircle2 size={15} />
                <span>{graded ? "다시 채점 및 저장" : "채점하기"}</span>
              </button>
            )}
          </div>
        </div>
      )}

      <WorksheetRowMenu
        menuState={rowMenuState}
        onClose={closeRowContextMenu}
        onReshuffle={() => regenerateSheet(mode)}
        onExportPng={() => handleExport("png")}
        onExportPdf={() => handleExport("pdf")}
      />
    </div>
  );
}
