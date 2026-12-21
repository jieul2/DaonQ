"use client";

import React, { useMemo, useState } from "react";
import { Shuffle, RotateCcw, CheckCircle2, XCircle } from "lucide-react";
import { shuffleArray } from "@/lib/vocab/grader";
import { getVocabEntryKey, type VocabBlankMode, type VocabEntry } from "./types";

interface VocabQuizTabProps {
  entries: VocabEntry[];
  onRecordResults: (results: Array<{ entryKey: string; isCorrect: boolean }>) => void;
}

interface QuizQuestion {
  entry: VocabEntry;
  promptSide: "term" | "meaning";
  options: string[];
  correctAnswer: string;
}

function buildQuizQuestions(entries: VocabEntry[], mode: VocabBlankMode): QuizQuestion[] {
  const shuffled = shuffleArray(entries);
  return shuffled.map((entry) => {
    const promptSide: "term" | "meaning" =
      mode === "en_to_ko"
        ? "term"
        : mode === "ko_to_en"
        ? "meaning"
        : Math.random() < 0.5
        ? "term"
        : "meaning";
    const answerSide = promptSide === "term" ? "meaning" : "term";
    const correctAnswer = answerSide === "term" ? entry.term : entry.meaning;

    const pool = shuffleArray(
      entries
        .map((e) => (answerSide === "term" ? e.term : e.meaning))
        .filter((val) => val !== correctAnswer)
    );
    const distractors = Array.from(new Set(pool)).slice(0, 3);
    const options = shuffleArray([correctAnswer, ...distractors]);

    return { entry, promptSide, options, correctAnswer };
  });
}

export function VocabQuizTab({ entries, onRecordResults }: VocabQuizTabProps) {
  const [mode, setMode] = useState<VocabBlankMode>("en_to_ko");
  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    buildQuizQuestions(entries, "en_to_ko")
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, { chosen: string; isCorrect: boolean }>>({});
  const [finished, setFinished] = useState(false);

  const wrongEntries = useMemo(
    () =>
      questions
        .filter((_, idx) => answers[idx] && !answers[idx].isCorrect)
        .map((q) => q.entry),
    [questions, answers]
  );

  const restartQuiz = (sourceEntries: VocabEntry[], nextMode: VocabBlankMode = mode) => {
    setMode(nextMode);
    setQuestions(buildQuizQuestions(sourceEntries, nextMode));
    setCurrentIdx(0);
    setSelected(null);
    setAnswers({});
    setFinished(false);
  };

  if (entries.length < 2) {
    return (
      <div className="p-12 text-center bg-surface-container-lowest border border-outline-variant rounded-xl ui-caption text-on-surface-variant">
        4지선다 시험은 최소 2개 이상의 단어가 필요합니다.
      </div>
    );
  }

  const correctCount = Object.values(answers).filter((a) => a.isCorrect).length;

  if (finished) {
    const accuracy = Math.round((correctCount / questions.length) * 100);
    return (
      <div className="max-w-xl mx-auto p-6 bg-surface-container-lowest border border-outline-variant rounded-xl space-y-5 text-center">
        <div className="space-y-1">
          <h2 className="ui-section-title text-on-surface">시험 결과</h2>
          <p className="text-3xl font-bold text-primary tabular-nums">{accuracy}점</p>
          <p className="ui-caption text-on-surface-variant">
            총 {questions.length}문제 중 {correctCount}문제 정답 · {wrongEntries.length}문제 오답
          </p>
        </div>

        {wrongEntries.length > 0 && (
          <div className="text-left space-y-1.5 max-h-60 overflow-y-auto p-3 rounded-lg bg-surface-container-low border border-outline-variant">
            <div className="text-xs font-semibold text-red-600 dark:text-red-400">
              오답 목록 ({wrongEntries.length}개)
            </div>
            {wrongEntries.map((e, i) => (
              <div key={`${e.term}-${i}`} className="flex justify-between gap-2 text-xs py-1 border-b last:border-b-0 border-outline-variant">
                <span className="font-semibold text-on-surface">{e.term}</span>
                <span className="text-on-surface-variant">{e.meaning}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-center gap-2 flex-wrap">
          {wrongEntries.length > 1 && (
            <button
              type="button"
              onClick={() => restartQuiz(wrongEntries, mode)}
              className="ui-button inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 cursor-pointer"
            >
              <RotateCcw size={14} />
              <span>오답만 다시 풀기</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => restartQuiz(entries, mode)}
            className="ui-button inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary cursor-pointer"
          >
            <Shuffle size={14} />
            <span>전체 다시 풀기</span>
          </button>
        </div>
      </div>
    );
  }

  const current = questions[currentIdx];
  const handleSelectOption = (option: string) => {
    if (selected !== null) return;
    const isCorrect = option === current.correctAnswer;
    setSelected(option);
    setAnswers((prev) => ({ ...prev, [currentIdx]: { chosen: option, isCorrect } }));
    onRecordResults([{ entryKey: getVocabEntryKey(current.entry), isCorrect }]);
  };

  const handleNext = () => {
    if (currentIdx + 1 >= questions.length) {
      setFinished(true);
    } else {
      setCurrentIdx((i) => i + 1);
      setSelected(null);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {[
            { id: "en_to_ko", label: "영 → 한" },
            { id: "ko_to_en", label: "한 → 영" },
            { id: "mixed", label: "혼합" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => restartQuiz(entries, m.id as VocabBlankMode)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                mode === m.id
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <span className="text-xs font-mono text-on-surface-variant">
          {currentIdx + 1} / {questions.length} · 정답 {correctCount}
        </span>
      </div>

      <div className="p-6 bg-surface-container-lowest border border-outline-variant rounded-xl space-y-5">
        <div className="text-center space-y-1.5 py-4 border-b border-outline-variant">
          <span className="ui-badge px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">
            {current.promptSide === "term" ? "알맞은 뜻을 고르세요" : "알맞은 영어 표현을 고르세요"}
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-on-surface break-words">
            {current.promptSide === "term" ? current.entry.term : current.entry.meaning}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {current.options.map((opt, idx) => {
            const isCorrectOpt = opt === current.correctAnswer;
            const isChosen = selected === opt;
            let cls =
              "border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface";
            if (selected !== null) {
              if (isCorrectOpt) {
                cls =
                  "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold";
              } else if (isChosen && !isCorrectOpt) {
                cls =
                  "border-red-500/40 bg-red-500/15 text-red-600 dark:text-red-400 font-semibold";
              } else {
                cls = "border-outline-variant bg-surface-container-low text-on-surface-variant opacity-70";
              }
            }

            return (
              <button
                key={`${opt}-${idx}`}
                type="button"
                disabled={selected !== null}
                onClick={() => handleSelectOption(opt)}
                className={`w-full px-4 py-3 rounded-lg border text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-full border border-current/30 text-xs font-mono flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="break-words">{opt}</span>
                </div>
                {selected !== null && isCorrectOpt && <CheckCircle2 size={16} className="shrink-0" />}
                {selected !== null && isChosen && !isCorrectOpt && <XCircle size={16} className="shrink-0" />}
              </button>
            );
          })}
        </div>

        {selected !== null && (
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleNext}
              className="ui-button px-5 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
            >
              {currentIdx + 1 >= questions.length ? "결과 보기" : "다음 문제"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
