"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Shuffle, RotateCcw, Check, HelpCircle } from "lucide-react";
import { shuffleArray } from "@/lib/vocab/grader";
import {
  getVocabEntryKey,
  type VocabEntry,
  type VocabProgressMap,
} from "./types";

interface VocabFlashcardTabProps {
  entries: VocabEntry[];
  progressMap: VocabProgressMap;
  onToggleMastered: (entryKey: string, nextMastered: boolean) => void;
}

export function VocabFlashcardTab({
  entries,
  progressMap,
  onToggleMastered,
}: VocabFlashcardTabProps) {
  const [deck, setDeck] = useState<VocabEntry[]>(entries);
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [frontSide, setFrontSide] = useState<"term" | "meaning">("term");

  const current = deck[index];
  const currentKey = current ? getVocabEntryKey(current) : "";
  const knownCount = entries.filter((e) => Boolean(progressMap[getVocabEntryKey(e)]?.mastered)).length;
  const isCurrentMastered = Boolean(currentKey && progressMap[currentKey]?.mastered);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Space") {
        e.preventDefault();
        setIsFlipped((v) => !v);
      } else if (e.key === "ArrowRight") {
        setIsFlipped(false);
        setIndex((i) => Math.min(deck.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        setIsFlipped(false);
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deck.length]);

  if (!current) {
    return (
      <div className="p-12 text-center bg-surface-container-lowest border border-outline-variant rounded-xl ui-caption text-on-surface-variant">
        학습할 단어가 없습니다.
      </div>
    );
  }

  const showTermOnFace = frontSide === "term" ? !isFlipped : isFlipped;

  const goNext = () => {
    setIsFlipped(false);
    setIndex((i) => (i + 1 < deck.length ? i + 1 : 0));
  };

  const goPrev = () => {
    setIsFlipped(false);
    setIndex((i) => (i - 1 >= 0 ? i - 1 : deck.length - 1));
  };

  const markStatus = (known: boolean) => {
    onToggleMastered(currentKey, known);
    goNext();
  };

  const retryUnknowns = () => {
    const unknown = entries.filter((e) => !progressMap[getVocabEntryKey(e)]?.mastered);
    if (unknown.length === 0) return;
    setDeck(shuffleArray(unknown));
    setIndex(0);
    setIsFlipped(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-on-surface-variant">
          <span className="font-mono font-semibold text-on-surface">
            {index + 1} / {deck.length}
          </span>
          <span>외웠음 {knownCount}개</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setFrontSide((s) => (s === "term" ? "meaning" : "term"));
              setIsFlipped(false);
            }}
            className="ui-button px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface text-xs cursor-pointer"
          >
            앞면: {frontSide === "term" ? "영어" : "뜻"}
          </button>
          <button
            type="button"
            onClick={() => {
              setDeck(shuffleArray(deck));
              setIndex(0);
              setIsFlipped(false);
            }}
            className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface text-xs cursor-pointer"
          >
            <Shuffle size={13} />
            <span>섞기</span>
          </button>
          <button
            type="button"
            onClick={retryUnknowns}
            className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface text-xs cursor-pointer"
          >
            <RotateCcw size={13} />
            <span>모르는 것만</span>
          </button>
        </div>
      </div>

      {/* 진행 바 */}
      <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
        <div
          className="h-full bg-primary transition-[color,background-color,border-color,opacity,transform]"
          style={{ width: `${Math.round(((index + 1) / deck.length) * 100)}%` }}
        />
      </div>

      {/* 플래시카드 */}
      <button
        type="button"
        onClick={() => setIsFlipped((v) => !v)}
        className="w-full min-h-[280px] p-8 rounded-xl border border-outline-variant bg-surface-container-lowest hover:border-primary/50 flex flex-col items-center justify-center gap-3 text-center transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <span className="ui-badge px-2.5 py-0.5 rounded bg-surface-container text-on-surface-variant">
            {showTermOnFace ? "영어 단어 / 숙어" : "뜻"}
          </span>
          {isCurrentMastered && (
            <span className="ui-badge inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 font-semibold">
              <Check size={10} />
              <span>암기완료</span>
            </span>
          )}
        </div>
        <div className="text-2xl sm:text-3xl font-bold text-on-surface break-words leading-snug">
          {showTermOnFace ? current.term : current.meaning}
        </div>
        {!showTermOnFace && current.example && (
          <p className="text-xs sm:text-sm text-on-surface-variant max-w-md pt-2">
            {current.example}
          </p>
        )}
        <span className="ui-caption text-on-surface-variant/70 pt-3">
          클릭 또는 Space 키로 뒤집기
        </span>
      </button>

      {/* 하단 제어 버튼 */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={goPrev}
          className="p-2.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
          aria-label="이전 카드"
        >
          <ChevronLeft size={18} />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => markStatus(false)}
            className="ui-button inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/15 cursor-pointer"
          >
            <HelpCircle size={15} />
            <span>다시 보기</span>
          </button>
          <button
            type="button"
            onClick={() => markStatus(true)}
            className="ui-button inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15 cursor-pointer"
          >
            <Check size={15} />
            <span>외웠음</span>
          </button>
        </div>

        <button
          type="button"
          onClick={goNext}
          className="p-2.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
          aria-label="다음 카드"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
