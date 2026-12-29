"use client";

import { useState, useEffect, useCallback, type ChangeEvent } from "react";
import Link from "next/link";
import { ArrowUp, ListOrdered } from "lucide-react";
import { useTheme } from "next-themes";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useMounted } from "@/lib/hooks/useMounted";
import { getDaonqStorage } from "@/lib/storage";
import {
  getQuestions,
  updateCachedQuestionHistory,
  invalidateQuestionsCache,
  QuestionItem,
} from "@/lib/questionsClient";
import { toast } from "@/lib/toast";
import { selectExamQuestions } from "./examShuffle";
import { useExamRevisionNotice } from "./hooks/useExamRevisionNotice";
import { ExamHeader } from "./ExamHeader";
import { ExamQuestionCard } from "./ExamQuestionCard";
import { ExamSidePanel } from "./ExamSidePanel";
import { QuestionRevisionNoticeModal } from "./QuestionRevisionNoticeModal";
import { ExamQuickNavModal } from "./modals/ExamQuickNavModal";
import { ExamImageLightbox } from "./modals/ExamImageLightbox";
import { ExamErrorReportModal } from "./modals/ExamErrorReportModal";
import { ExamCountMode, ExamFilterSettings, ShuffledOptionsMap } from "./types";

const readDefaultExamSettings = (): ExamFilterSettings => {
  if (typeof window === "undefined") {
    return { countMode: "20", unsolvedOnly: false, sequential: false };
  }
  const savedCount = getDaonqStorage("daonq_default_question_count") as ExamCountMode | null;
  const countMode: ExamCountMode =
    savedCount && ["10", "20", "30", "all"].includes(savedCount) ? savedCount : "20";
  return {
    countMode,
    unsolvedOnly: getDaonqStorage("daonq_default_unsolved_only") === "true",
    sequential: getDaonqStorage("daonq_default_sequential") === "true",
  };
};

export function ExamWorkspace() {
  const searchParams = useSearchParams();
  const paramSubject = searchParams.get("subject") || "All";
  const paramExamType = searchParams.get("examType") || "All";
  const paramSource = searchParams.get("source") === "personal" ? "personal" : "official";
  const paramOwner = searchParams.get("owner") || "";
  const { data: session, status: sessionStatus } = useSession();
  const userEmail = session?.user?.email;

  const [rawQuestions, setRawQuestions] = useState<QuestionItem[]>([]);
  const [displayQuestions, setDisplayQuestions] = useState<QuestionItem[]>([]);

  // 사용자 답안 및 채점 결과
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [showExplanation, setShowExplanation] = useState<Record<string, boolean>>({});

  // 셔플된 보기 및 변환된 정답을 저장하는 매핑 상태
  const [shuffledOptionsMap, setShuffledOptionsMap] = useState<ShuffledOptionsMap>({});

  // 문제별 풀이 기록 툴팁 열림 상태
  const [openHistoryId, setOpenHistoryId] = useState<string | null>(null);

  // 상단 컨트롤 바 설정 상태 (개인설정 연동 초기값)
  const [pendingSettings, setPendingSettings] = useState<ExamFilterSettings>(
    readDefaultExamSettings,
  );
  const [appliedSettings, setAppliedSettings] = useState<ExamFilterSettings>(
    readDefaultExamSettings,
  );

  const [isSettingOpen, setIsSettingOpen] = useState(false);
  const [isSidePanelOpen, setIsSidePanelOpen] = useState(true);
  const [isQuickNavModalOpen, setIsQuickNavModalOpen] = useState(false);
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);
  const [reportTargetQuestion, setReportTargetQuestion] = useState<QuestionItem | null>(null);

  const { theme } = useTheme();
  const mounted = useMounted();

  const { revisionNoticeQuestions, isRevisionNoticeOpen, handleConfirmRevisionNotice } =
    useExamRevisionNotice({
      displayQuestions,
      sessionStatus,
      userEmail,
    });

  // 불필요한 마킹 localStorage 키 정리
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const uEmail = userEmail || "guest";
      localStorage.removeItem(`onequiz_exam_marked_${uEmail}`);
      localStorage.removeItem(`daonq_exam_marked_${uEmail}`);
    } catch {
      // ignore
    }
  }, [userEmail]);

  const applySelection = useCallback(
    (sourceQuestions: QuestionItem[], settings: ExamFilterSettings) => {
      const { displayQuestions: nextDisplay, shuffledOptionsMap: nextShuffleMap } =
        selectExamQuestions({
          sourceQuestions,
          paramSubject,
          paramExamType,
          countMode: settings.countMode,
          unsolvedOnly: settings.unsolvedOnly,
          sequential: settings.sequential,
        });

      setDisplayQuestions(nextDisplay);
      setShuffledOptionsMap(nextShuffleMap);
      setUserAnswers({});
      setResults({});
      setShowExplanation({});
    },
    [paramSubject, paramExamType],
  );

  // 문제 리스트 로드 (사용자 계정 상태에 따라 캐시 무효화 및 유저별 독립 풀이 이력 로드)
  useEffect(() => {
    let ignore = false;
    async function loadData() {
      try {
        invalidateQuestionsCache();
        const data = await getQuestions(
          true,
          paramSource === "personal"
            ? {
                source: "personal",
                subject: paramSubject,
                examType: paramExamType,
                owner: paramOwner || undefined,
              }
            : undefined
        );
        if (!ignore) {
          setRawQuestions(data);
          applySelection(data, appliedSettings);
        }
      } catch (e) {
        console.error(e);
      }
    }
    loadData();
    return () => {
      ignore = true;
    };
  }, [applySelection, appliedSettings, paramExamType, paramOwner, paramSource, paramSubject, userEmail]);

  const hasSettingsChanged =
    pendingSettings.countMode !== appliedSettings.countMode ||
    pendingSettings.unsolvedOnly !== appliedSettings.unsolvedOnly ||
    pendingSettings.sequential !== appliedSettings.sequential;

  const handleApplyNewSet = () => {
    setAppliedSettings(pendingSettings);
    applySelection(rawQuestions, pendingSettings);
    setIsSettingOpen(false);
  };

  const handleOptionSelect = (qId: string, optionNumber: string) => {
    setUserAnswers((prev) => ({ ...prev, [qId]: optionNumber }));
  };

  const handleTextChange = (qId: string, e: ChangeEvent<HTMLInputElement>) => {
    setUserAnswers((prev) => ({ ...prev, [qId]: e.target.value }));
  };

  const handleSubmit = async (
    qId: string,
    question: QuestionItem,
    explicitAnswer?: string,
  ) => {
    const targetAnswer = explicitAnswer !== undefined ? explicitAnswer : userAnswers[qId];
    const rawAnswer = targetAnswer?.trim() || "";
    const normalizedAnswer = rawAnswer.toLowerCase();
    if (!normalizedAnswer) return;

    if (explicitAnswer !== undefined) {
      setUserAnswers((prev) => ({ ...prev, [qId]: explicitAnswer }));
    }

    const activeCorrectAnswer =
      shuffledOptionsMap[qId]?.newCorrectAnswer ?? question.correctAnswer;

    const isCorrect = Array.isArray(activeCorrectAnswer)
      ? activeCorrectAnswer.some((ans) => ans.trim().toLowerCase() === normalizedAnswer)
      : String(activeCorrectAnswer).trim().toLowerCase() === normalizedAnswer;

    setResults((prev) => ({ ...prev, [qId]: isCorrect }));
    setShowExplanation((prev) => ({ ...prev, [qId]: true }));

    // 캐시, 현재 화면 상태 및 DB 업데이트 (유저별 독립 이력 즉시 반영)
    const newAttempt = { isCorrect, timestamp: new Date().toISOString() };
    const updatedHistory = [...(question.history || []), newAttempt];
    updateCachedQuestionHistory(qId, updatedHistory);
    setRawQuestions((prev) =>
      prev.map((qItem) => (qItem._id === qId ? { ...qItem, history: updatedHistory } : qItem)),
    );
    setDisplayQuestions((prev) =>
      prev.map((qItem) => (qItem._id === qId ? { ...qItem, history: updatedHistory } : qItem)),
    );

    try {
      const res = await fetch(`/api/questions/${qId}/history`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isCorrect, userAnswer: rawAnswer }),
      });
      if (res.status === 401) {
        toast.info("로그인하면 문제 풀이 기록과 정답률이 나만의 계정에 안전하게 저장됩니다.");
      } else if (res.ok) {
        const resData = await res.json();
        if (Array.isArray(resData.history)) {
          updateCachedQuestionHistory(qId, resData.history);
          setRawQuestions((prev) =>
            prev.map((qItem) =>
              qItem._id === qId ? { ...qItem, history: resData.history } : qItem,
            ),
          );
          setDisplayQuestions((prev) =>
            prev.map((qItem) =>
              qItem._id === qId ? { ...qItem, history: resData.history } : qItem,
            ),
          );
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // 보기 번호(또는 옵션) 더블클릭 시: 해당 번호 선택과 동시에 즉시 정답 확인
  const handleOptionDoubleClick = async (
    qId: string,
    question: QuestionItem,
    optionNumber: string,
  ) => {
    if (results[qId] !== undefined) return;
    await handleSubmit(qId, question, optionNumber);
  };

  const scrollToQuestion = (qId: string) => {
    const el = document.getElementById(`question-${qId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const correctCount = displayQuestions.filter((q) => results[q._id]).length;
  const answeredCount = displayQuestions.filter((q) => results[q._id] !== undefined).length;
  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  if (!mounted) return null;

  return (
    <div className="w-full flex flex-col xl:flex-row gap-5 text-on-surface items-start relative">
      {/* 메인 문제 풀이 영역 */}
      <main className="flex-1 min-w-0 space-y-5 w-full">
        <ExamHeader
          paramSubject={paramSubject}
          paramExamType={paramExamType}
          accuracy={accuracy}
          isSidePanelOpen={isSidePanelOpen}
          onToggleSidePanel={() => setIsSidePanelOpen((prev) => !prev)}
          onOpenQuickNav={() => setIsQuickNavModalOpen(true)}
          isSettingOpen={isSettingOpen}
          onToggleSetting={() => setIsSettingOpen((prev) => !prev)}
          pendingCountMode={pendingSettings.countMode}
          onChangeCountMode={(countMode) =>
            setPendingSettings((prev) => ({ ...prev, countMode }))
          }
          pendingUnsolved={pendingSettings.unsolvedOnly}
          onChangeUnsolved={(unsolvedOnly) =>
            setPendingSettings((prev) => ({ ...prev, unsolvedOnly }))
          }
          pendingSequential={pendingSettings.sequential}
          onChangeSequential={(sequential) =>
            setPendingSettings((prev) => ({ ...prev, sequential }))
          }
          onApplyNewSet={handleApplyNewSet}
          hasSettingsChanged={hasSettingsChanged}
        />

        {/* 문제 카드 목록 */}
        <div className="space-y-6 pb-20">
          {displayQuestions.length === 0 ? (
            <div className="text-center py-16 bg-surface-container-lowest border border-outline-variant rounded-xl p-8 space-y-3">
              <p className="ui-body text-on-surface-variant">
                접근 권한이 있는 문제가 없거나 선택한 조건에 해당하는 문제가 없습니다.
              </p>
              <Link
                href="/exam/subject"
                className="ui-button inline-flex items-center justify-center px-4 py-2 rounded-lg bg-primary text-on-primary hover:opacity-90 transition-opacity"
              >
                과목 선택 · 접근 권한 요청으로 이동
              </Link>
            </div>
          ) : (
            displayQuestions.map((q, idx) => (
              <ExamQuestionCard
                key={q._id}
                question={q}
                index={idx}
                totalCount={displayQuestions.length}
                currentTheme={theme}
                userAnswer={userAnswers[q._id] || ""}
                isSubmitted={results[q._id] !== undefined}
                isCorrect={results[q._id]}
                isExplanationShown={Boolean(showExplanation[q._id])}
                isHistoryOpen={openHistoryId === q._id}
                shuffledEntry={shuffledOptionsMap[q._id]}
                onToggleHistory={(qId) =>
                  setOpenHistoryId((prev) => (prev === qId ? null : qId))
                }
                onOptionSelect={handleOptionSelect}
                onOptionDoubleClick={handleOptionDoubleClick}
                onTextChange={handleTextChange}
                onSubmit={handleSubmit}
                onZoomImage={(url) => setZoomedImageUrl(url || null)}
                onOpenReport={(question) => setReportTargetQuestion(question)}
              />
            ))
          )}
        </div>
      </main>

      {/* 우측 사이드 패널 (xl 이상 대화면 전용) */}
      {isSidePanelOpen && (
        <ExamSidePanel
          displayQuestions={displayQuestions}
          results={results}
          accuracy={accuracy}
          answeredCount={answeredCount}
          correctCount={correctCount}
          onClose={() => setIsSidePanelOpen(false)}
          onJumpToQuestion={scrollToQuestion}
        />
      )}

      {/* 화면이 줄어들었을 때(xl 미만) 문제 번호 바로가기 플로팅 버튼 */}
      <button
        type="button"
        onClick={() => setIsQuickNavModalOpen(true)}
        className="fixed bottom-20 right-6 z-30 xl:hidden px-3.5 py-2.5 bg-primary text-on-primary rounded-full shadow-lg hover:opacity-90 active:scale-95 transition-[color,background-color,border-color,opacity,transform] cursor-pointer flex items-center gap-2 text-xs font-bold"
        title="문제 번호 바로가기 및 정답률 확인"
      >
        <ListOrdered size={16} />
        <span>문제 번호</span>
        <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] tabular-nums font-semibold">
          {answeredCount}/{displayQuestions.length}
        </span>
      </button>

      {/* 모바일/태블릿 문제 번호 바로가기 팝업 모달 */}
      <ExamQuickNavModal
        isOpen={isQuickNavModalOpen}
        displayQuestions={displayQuestions}
        results={results}
        accuracy={accuracy}
        answeredCount={answeredCount}
        correctCount={correctCount}
        onClose={() => setIsQuickNavModalOpen(false)}
        onJumpToQuestion={scrollToQuestion}
      />

      {/* 출제 문항 수정 내역 1회성 안내 모달 */}
      <QuestionRevisionNoticeModal
        isOpen={isRevisionNoticeOpen}
        questions={revisionNoticeQuestions}
        onConfirm={handleConfirmRevisionNotice}
      />

      {/* 문제 첨부 이미지 확대 라이트박스 */}
      <ExamImageLightbox
        imageUrl={zoomedImageUrl}
        onClose={() => setZoomedImageUrl(null)}
      />

      {/* 문제 오류 신고 모달 */}
      <ExamErrorReportModal
        key={reportTargetQuestion?._id ?? "none"}
        question={reportTargetQuestion}
        userEmail={userEmail}
        onClose={() => setReportTargetQuestion(null)}
      />

      {/* 최상단으로 이동 플로팅 버튼 */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className="fixed bottom-6 right-6 z-30 p-3 bg-surface-container-lowest/90 backdrop-blur-md border border-outline-variant hover:border-primary text-on-surface hover:text-primary rounded-full shadow-lg transition-[color,background-color,border-color,opacity,transform] cursor-pointer flex items-center gap-1.5 text-xs font-bold group"
        title="최상단으로 이동"
      >
        <ArrowUp size={16} className="group-hover:-translate-y-0.5 transition-transform" />
        <span className="hidden sm:inline">TOP</span>
      </button>
    </div>
  );
}
