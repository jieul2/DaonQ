"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import {
  Shuffle,
  Keyboard,
  PenTool,
  Download,
  Printer,
  CheckCircle2,
  XCircle,
  Sparkles,
  Loader2,
  Upload,
  History,
  RotateCcw,
  Copy,
  Lightbulb,
} from "lucide-react";
import { gradeVocabAnswer, shuffleArray } from "@/lib/vocab/grader";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import {
  ContextMenu,
  type ContextMenuHeader,
  type ContextMenuSection,
} from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import {
  getVocabEntryKey,
  type VocabBlankMode,
  type VocabSetItem,
  type VocabWorksheetDoc,
  type VocabWorksheetItem,
} from "./types";
import { HandwritingPad } from "./worksheet/HandwritingPad";
import { downloadWorksheetAsPng, printWorksheetAsPdf } from "./worksheet/exportWorksheetImage";
import { SheetUploadGrader } from "./worksheet/SheetUploadGrader";
import { WorksheetHistoryTable } from "./worksheet/WorksheetHistoryTable";

interface VocabWorksheetTabProps {
  vocabSet: VocabSetItem;
  onRecordResults: (results: Array<{ entryKey: string; isCorrect: boolean }>) => void;
}

function buildItems(vocabSet: VocabSetItem, mode: VocabBlankMode): VocabWorksheetItem[] {
  return shuffleArray(vocabSet.entries).map((entry, idx) => {
    const promptSide: "term" | "meaning" =
      mode === "en_to_ko"
        ? "term"
        : mode === "ko_to_en"
        ? "meaning"
        : Math.random() < 0.5
        ? "term"
        : "meaning";
    return {
      index: idx + 1,
      entryId: entry._id || String(idx + 1),
      term: entry.term,
      meaning: entry.meaning,
      promptSide,
      userAnswer: "",
      ocrText: "",
      isCorrect: null,
    };
  });
}

interface MyOcrRequestItem {
  _id: string;
  sheetCode?: string | null;
  mode: "cells" | "sheet";
  status: "pending" | "approved" | "rejected";
  rejectReason?: string;
  ocrResult?: { correct?: number; total?: number; accuracy?: number } | null;
  createdAt: string;
}

export function VocabWorksheetTab({ vocabSet, onRecordResults }: VocabWorksheetTabProps) {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";
  const [subTab, setSubTab] = useState<"solve" | "upload" | "history">("solve");
  const [mode, setMode] = useState<VocabBlankMode>("mixed");
  const [inputType, setInputType] = useState<"keyboard" | "handwriting">("keyboard");
  const [items, setItems] = useState<VocabWorksheetItem[]>(() => buildItems(vocabSet, "mixed"));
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
    setItems(buildItems(vocabSet, nextMode));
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
      // 일반 사용자는 직접 AI 호출 불가 → 워크시트 저장 후 관리자 승인 요청 등록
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
      {/* 워크시트 하위 탭 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap">
          {[
            { id: "solve", label: "빈칸 풀기", icon: PenTool },
            { id: "upload", label: "답안지 업로드 채점", icon: Upload },
            { id: "history", label: `시험지 이력 (${savedWorksheets.length})`, icon: History },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as "solve" | "upload" | "history")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap ${
                  subTab === t.id
                    ? "bg-surface-container text-primary border border-primary/30"
                    : "text-on-surface-variant hover:bg-surface-container-low border border-outline-variant"
                }`}
              >
                <Icon size={13} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {activeSheet && subTab === "solve" && (
          <span className="ui-badge font-mono px-2.5 py-1 rounded bg-surface-container text-on-surface border border-outline-variant">
            코드: {activeSheet.sheetCode}
          </span>
        )}
      </div>

      {subTab === "upload" && (
        <SheetUploadGrader
          setId={vocabSet._id}
          setTitle={vocabSet.title}
          isAdmin={isAdmin}
          worksheets={savedWorksheets}
          onWorksheetUpdated={(updated) => {
            setSavedWorksheets((prev) => {
              const exists = prev.some((w) => w._id === updated._id);
              return exists
                ? prev.map((w) => (w._id === updated._id ? updated : w))
                : [updated, ...prev];
            });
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
          {myRequests.length > 0 && (
            <div className="p-3.5 rounded-xl border border-outline-variant bg-surface-container-lowest space-y-2">
              <div className="text-xs font-semibold text-on-surface">
                AI 채점 요청 현황 ({myRequests.length}건)
              </div>
              <div className="space-y-1.5">
                {myRequests.map((reqItem) => (
                  <div
                    key={reqItem._id}
                    className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant flex-wrap"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-primary font-semibold">
                        {reqItem.sheetCode || "코드 미지정"}
                      </span>
                      <span className="text-on-surface-variant">
                        {reqItem.mode === "sheet" ? "답안지 업로드" : "손글씨 캔버스"}
                      </span>
                      <span className="text-[11px] text-on-surface-variant">
                        {new Date(reqItem.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {reqItem.status === "pending" && (
                        <span className="ui-badge px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                          관리자 승인 대기
                        </span>
                      )}
                      {reqItem.status === "approved" && (
                        <span className="ui-badge px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                          승인 완료
                          {reqItem.ocrResult?.total !== undefined
                            ? ` (${reqItem.ocrResult.correct}/${reqItem.ocrResult.total})`
                            : ""}
                        </span>
                      )}
                      {reqItem.status === "rejected" && (
                        <span className="ui-badge px-2 py-0.5 rounded bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/30">
                          거부됨{reqItem.rejectReason ? `: ${reqItem.rejectReason}` : ""}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === "solve" && (
        <div className="space-y-3">
          {/* 컨트롤 툴바 */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 bg-surface-container-lowest border border-outline-variant rounded-xl p-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap">
              {[
                { id: "mixed", label: "랜덤 혼합" },
                { id: "en_to_ko", label: "뜻 빈칸 (영→한)" },
                { id: "ko_to_en", label: "영어 빈칸 (한→영)" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => regenerateSheet(m.id as VocabBlankMode)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap ${
                    mode === m.id
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {m.label}
                </button>
              ))}

              <span className="h-4 w-px bg-outline-variant mx-1 shrink-0" />

              <button
                type="button"
                onClick={() => setInputType("keyboard")}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap border ${
                  inputType === "keyboard"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-outline-variant text-on-surface-variant"
                }`}
              >
                <Keyboard size={13} />
                <span>키보드</span>
              </button>
              <button
                type="button"
                onClick={() => setInputType("handwriting")}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap border ${
                  inputType === "handwriting"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-outline-variant text-on-surface-variant"
                }`}
              >
                <PenTool size={13} />
                <span>손글씨(태블릿)</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap">
              <button
                type="button"
                onClick={() => regenerateSheet(mode)}
                className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface text-xs cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Shuffle size={13} />
                <span>다시 섞기</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport("png")}
                disabled={isExporting}
                className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface text-xs cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Download size={13} />
                <span>PNG 저장</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport("pdf")}
                disabled={isExporting}
                className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface text-xs cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Printer size={13} />
                <span>PDF 인쇄</span>
              </button>
            </div>
          </div>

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

          {/* 빈칸 채우기 테이블 */}
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant text-on-surface-variant text-xs">
                  <th className="py-2.5 px-3 w-12 text-center font-semibold">No.</th>
                  <th className="py-2.5 px-3 w-[38%] font-semibold">영어 단어 / 숙어</th>
                  <th className="py-2.5 px-3 w-[44%] font-semibold">뜻</th>
                  {graded && <th className="py-2.5 px-3 w-16 text-center font-semibold">채점</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {items.map((it, idx) => {
                  const isTermBlank = it.promptSide === "meaning";
                  const renderBlank = (expected: string, answerSide: "term" | "meaning") => (
                    <div className="space-y-1.5">
                      {inputType === "handwriting" && !graded ? (
                        <HandwritingPad
                          onChangeDataUrl={(url) => {
                            if (url) canvasDataMapRef.current[it.index] = url;
                            else delete canvasDataMapRef.current[it.index];
                          }}
                        />
                      ) : (
                        <input
                          type="text"
                          value={it.userAnswer || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            setItems((prev) =>
                              prev.map((row, rIdx) => {
                                if (rIdx !== idx) return row;
                                return {
                                  ...row,
                                  userAnswer: val,
                                  ...(graded
                                    ? { isCorrect: gradeVocabAnswer(val, expected, answerSide) }
                                    : {}),
                                };
                              })
                            );
                          }}
                          placeholder={answerSide === "term" ? "영어 단어/숙어 입력" : "뜻 입력"}
                          className={`w-full px-3 py-2 rounded-md border text-xs sm:text-sm focus:outline-none ${
                            graded
                              ? it.isCorrect
                                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                : "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
                              : "border-outline-variant bg-surface-container-low text-on-surface focus:border-primary"
                          }`}
                        />
                      )}
                      {graded && !it.isCorrect && (
                        <div className="text-[11px] text-on-surface-variant">
                          정답: <span className="font-semibold text-on-surface">{expected}</span>
                        </div>
                      )}
                    </div>
                  );

                  return (
                    <tr
                      key={it.index}
                      onContextMenu={(e) => openRowContextMenu(e, it)}
                    >
                      <td className="py-2.5 px-3 text-center font-mono text-xs text-on-surface-variant align-top pt-4">
                        {it.index}
                      </td>
                      <td className="py-2.5 px-3 align-top">
                        {isTermBlank ? (
                          renderBlank(it.term, "term")
                        ) : (
                          <div className="font-semibold text-on-surface pt-1.5">{it.term}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 align-top">
                        {!isTermBlank ? (
                          renderBlank(it.meaning, "meaning")
                        ) : (
                          <div className="text-on-surface pt-1.5">{it.meaning}</div>
                        )}
                      </td>
                      {graded && (
                        <td className="py-2.5 px-3 text-center align-top pt-3">
                          <button
                            type="button"
                            onClick={() =>
                              setItems((prev) =>
                                prev.map((row, rIdx) =>
                                  rIdx === idx ? { ...row, isCorrect: !row.isCorrect } : row
                                )
                              )
                            }
                            className={`p-1 rounded cursor-pointer ${
                              it.isCorrect
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-red-600 dark:text-red-400"
                            }`}
                            title="클릭하여 정/오답 수동 변경"
                          >
                            {it.isCorrect ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 하단 채점 버튼 */}
          <div className="flex items-center justify-end gap-2">
            {inputType === "handwriting" ? (
              <button
                type="button"
                onClick={handleGradeHandwriting}
                disabled={isGradingOcr}
                className="ui-button inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer disabled:opacity-60"
              >
                {isGradingOcr ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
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

      <ContextMenu
        isOpen={Boolean(rowMenuState)}
        x={rowMenuState?.x ?? 0}
        y={rowMenuState?.y ?? 0}
        onClose={closeRowContextMenu}
        header={
          rowMenuState?.data
            ? ({
                title: `${rowMenuState.data.index}번 문항`,
                badge: rowMenuState.data.promptSide === "term" ? "EN → KR" : "KR → EN",
                subtitle:
                  rowMenuState.data.promptSide === "term"
                    ? rowMenuState.data.term
                    : rowMenuState.data.meaning,
              } satisfies ContextMenuHeader)
            : undefined
        }
        sections={
          (rowMenuState?.data
            ? [
                {
                  id: "worksheet-row-actions",
                  items: [
                    {
                      id: "peek-answer",
                      label: "정답 힌트 보기",
                      icon: <Lightbulb size={14} className="text-amber-500" />,
                      onClick: () => {
                        const it = rowMenuState.data;
                        const ans = it.promptSide === "term" ? it.meaning : it.term;
                        toast.info(`${it.index}번 정답: ${ans}`);
                      },
                    },
                    {
                      id: "copy-prompt",
                      label: "문제 텍스트 복사",
                      icon: <Copy size={14} />,
                      onClick: async () => {
                        const it = rowMenuState.data;
                        const prompt = it.promptSide === "term" ? it.term : it.meaning;
                        try {
                          await navigator.clipboard.writeText(prompt);
                          toast.success("문제 텍스트를 복사했습니다.");
                        } catch {
                          toast.error("복사에 실패했습니다.");
                        }
                      },
                    },
                    {
                      id: "reshuffle-sheet",
                      label: "문항 다시 섞기",
                      icon: <Shuffle size={14} className="text-primary" />,
                      onClick: () => regenerateSheet(mode),
                    },
                    {
                      id: "export-png-sheet",
                      label: "PNG 시험지 저장",
                      icon: <Download size={14} />,
                      onClick: () => handleExport("png"),
                    },
                    {
                      id: "export-pdf-sheet",
                      label: "PDF 인쇄하기",
                      icon: <Printer size={14} />,
                      onClick: () => handleExport("pdf"),
                    },
                  ],
                },
              ]
            : []) satisfies ContextMenuSection[]
        }
      />
    </div>
  );
}
