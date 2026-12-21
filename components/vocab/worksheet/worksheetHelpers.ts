import { shuffleArray } from "@/lib/vocab/grader";
import type { VocabBlankMode, VocabSetItem, VocabWorksheetItem } from "../types";

export function buildWorksheetItems(
  vocabSet: VocabSetItem,
  mode: VocabBlankMode
): VocabWorksheetItem[] {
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
