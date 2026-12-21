import { QuestionItem } from "@/lib/questionsClient";
import { ExamCountMode, ShuffledOptionItem, ShuffledOptionsMap } from "./types";

/**
 * crypto.getRandomValues 기반 편향 없는 안전한 난수 생성기 (0 <= n < maxExclusive)
 */
export const getSecureRandomInt = (maxExclusive: number): number => {
  if (maxExclusive <= 1) return 0;
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    const buf = new Uint32Array(1);
    let rand = 0;
    do {
      window.crypto.getRandomValues(buf);
      rand = buf[0];
    } while (rand >= limit);
    return rand % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
};

/**
 * Fisher-Yates 기반 배열 무작위 셔플
 */
export const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = getSecureRandomInt(i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

/**
 * 보기 선지가 원문 순서 그대로 남거나 직전 풀이와 동일한 순서로 반복되지 않도록 충분히 셔플
 * - 4개 이상 선지에서는 최대 1개 위치만 기존 슬롯에 남도록(완전 동일/단순 2개 맞바꿈 배제) 보장하면서 슬롯 대칭성 유지
 */
export const shuffleOptionsThoroughly = (
  items: ShuffledOptionItem[],
  lastOrderSignature?: string,
): ShuffledOptionItem[] => {
  if (items.length <= 1) return [...items];

  let candidate = shuffleArray(items);
  for (let attempt = 0; attempt < 16; attempt++) {
    candidate = shuffleArray(items);
    const signature = candidate.map((item) => item.originalIndex).join(",");
    const fixedCount = candidate.filter((item, idx) => item.originalIndex === idx + 1).length;
    const isIdentity = fixedCount === items.length;
    const isWeakMix = items.length >= 4 && fixedCount >= items.length - 1;
    const isRepeatedFromLast =
      Boolean(lastOrderSignature) && items.length >= 3 && signature === lastOrderSignature;

    if (!isIdentity && !isWeakMix && !isRepeatedFromLast) {
      return candidate;
    }
  }

  // 최후 수단: 원문과 동일한 순서라면 1칸 회전
  if (candidate.every((item, idx) => item.originalIndex === idx + 1)) {
    return [...candidate.slice(1), candidate[0]];
  }
  return candidate;
};

interface SelectExamQuestionsParams {
  sourceQuestions: QuestionItem[];
  paramSubject: string;
  paramExamType: string;
  countMode: ExamCountMode;
  unsolvedOnly: boolean;
  sequential: boolean;
}

interface SelectExamQuestionsResult {
  displayQuestions: QuestionItem[];
  shuffledOptionsMap: ShuffledOptionsMap;
}

/**
 * 필터 조건 적용, 세션 중복 방지 문항 추출 및 보기 셔플 매핑 생성
 */
export function selectExamQuestions({
  sourceQuestions,
  paramSubject,
  paramExamType,
  countMode,
  unsolvedOnly,
  sequential,
}: SelectExamQuestionsParams): SelectExamQuestionsResult {
  let filtered = sourceQuestions.filter((q) => q.isActive !== false);

  // 과목 필터링
  if (paramSubject !== "All") {
    const subjects = paramSubject.split(",").map((s) => decodeURIComponent(s));
    filtered = filtered.filter((q) => subjects.includes(q.subject));
  }

  // 회차 필터링
  if (paramExamType !== "All") {
    const examTypes = paramExamType.split(",").map((t) => decodeURIComponent(t));
    filtered = filtered.filter((q) => examTypes.includes(q.examType));
  }

  // 안 푼 문제만 보기 (풀이 이력이 전혀 없는 문항만 필터링)
  if (unsolvedOnly) {
    filtered = filtered.filter((q) => !q.history || q.history.length === 0);
  }

  // 순서 정렬 및 세션 중복 방지 문제 뽑기
  if (sequential) {
    filtered.sort((a, b) => (a.questionNumber || 0) - (b.questionNumber || 0));
    if (countMode !== "all") {
      const limit = parseInt(countMode, 10);
      filtered = filtered.slice(0, limit);
    }
  } else if (countMode !== "all") {
    const limit = parseInt(countMode, 10);
    const recentStorageKey = `daonq_exam_recent_${encodeURIComponent(paramSubject)}_${encodeURIComponent(paramExamType)}`;
    let recentIds: string[] = [];
    try {
      const rawRecent = sessionStorage.getItem(recentStorageKey);
      const parsedRecent = rawRecent ? JSON.parse(rawRecent) : [];
      if (Array.isArray(parsedRecent)) recentIds = parsedRecent;
    } catch {
      recentIds = [];
    }

    const recentSet = new Set(recentIds);
    const freshPool = shuffleArray(filtered.filter((q) => !recentSet.has(q._id)));
    const seenPool = shuffleArray(filtered.filter((q) => recentSet.has(q._id)));

    const picked = [...freshPool, ...seenPool].slice(0, limit);
    const pickedIds = picked.map((q) => q._id);

    try {
      // 아직 안 뽑힌 문항 풀을 소진했으면 새 사이클로 회전, 아니면 누적
      const nextRecent =
        freshPool.length <= limit
          ? pickedIds
          : Array.from(new Set([...recentIds, ...pickedIds]));
      sessionStorage.setItem(recentStorageKey, JSON.stringify(nextRecent));
    } catch {
      // ignore sessionStorage error
    }

    filtered = picked;
  } else {
    filtered = shuffleArray(filtered);
  }

  // 보기 무작위 셔플 생성 (직전 보기 순서 기억 및 완전 셔플 보장)
  const optOrdersKey = "daonq_exam_opt_orders";
  let savedOptOrders: Record<string, string> = {};
  try {
    const rawOrders = sessionStorage.getItem(optOrdersKey);
    const parsedOrders = rawOrders ? JSON.parse(rawOrders) : {};
    if (parsedOrders && typeof parsedOrders === "object") {
      savedOptOrders = parsedOrders;
    }
  } catch {
    savedOptOrders = {};
  }
  const nextOptOrders: Record<string, string> = { ...savedOptOrders };

  const shuffledOptionsMap: ShuffledOptionsMap = {};

  filtered.forEach((q) => {
    if (q.options && q.options.length > 0 && q.options[0] !== "") {
      const originalWithIndex: ShuffledOptionItem[] = q.options.map((opt, idx) => ({
        text: opt,
        originalIndex: idx + 1,
      }));

      const shuffled = sequential
        ? [...originalWithIndex]
        : shuffleOptionsThoroughly(originalWithIndex, savedOptOrders[q._id]);

      if (!sequential) {
        nextOptOrders[q._id] = shuffled.map((item) => item.originalIndex).join(",");
      }

      const newOptions = shuffled.map((item) => item.text);

      let newCorrect: string[] | string;
      if (Array.isArray(q.correctAnswer)) {
        newCorrect = q.correctAnswer.map((ans) => {
          const numAns = parseInt(ans, 10);
          const foundIdx = shuffled.findIndex((item) => item.originalIndex === numAns);
          return foundIdx !== -1 ? String(foundIdx + 1) : ans;
        });
      } else {
        const numAns = parseInt(q.correctAnswer, 10);
        const foundIdx = shuffled.findIndex((item) => item.originalIndex === numAns);
        newCorrect = foundIdx !== -1 ? String(foundIdx + 1) : q.correctAnswer;
      }

      shuffledOptionsMap[q._id] = {
        options: newOptions,
        newCorrectAnswer: newCorrect,
      };
    }
  });

  if (!sequential) {
    try {
      sessionStorage.setItem(optOrdersKey, JSON.stringify(nextOptOrders));
    } catch {
      // ignore
    }
  }

  return { displayQuestions: filtered, shuffledOptionsMap };
}
