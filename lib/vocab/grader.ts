export interface ParsedVocabLine {
  term: string;
  meaning: string;
  example?: string;
}

/**
 * "a=b" 형식(또는 :, 탭 구분)의 여러 줄 텍스트를 단어/숙어 목록으로 파싱합니다.
 * 예: "take off = 이륙하다, 벗다 | The plane took off."
 */
export function parseVocabLines(raw: string): ParsedVocabLine[] {
  if (!raw || !raw.trim()) return [];
  const results: ParsedVocabLine[] = [];
  const lines = raw.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    let mainPart = line;
    let example: string | undefined;
    if (line.includes("|")) {
      const pipeIdx = line.indexOf("|");
      mainPart = line.slice(0, pipeIdx).trim();
      const ex = line.slice(pipeIdx + 1).trim();
      if (ex) example = ex;
    }

    let term = "";
    let meaning = "";

    if (mainPart.includes("=")) {
      const idx = mainPart.indexOf("=");
      term = mainPart.slice(0, idx).trim();
      meaning = mainPart.slice(idx + 1).trim();
    } else if (mainPart.includes("\t")) {
      const idx = mainPart.indexOf("\t");
      term = mainPart.slice(0, idx).trim();
      meaning = mainPart.slice(idx + 1).trim();
    } else if (mainPart.includes(":")) {
      const idx = mainPart.indexOf(":");
      term = mainPart.slice(0, idx).trim();
      meaning = mainPart.slice(idx + 1).trim();
    }

    if (term && meaning) {
      results.push({ term, meaning, ...(example ? { example } : {}) });
    }
  }

  return results;
}

function normalizeBasic(input: string): string {
  return input
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/[.!?,;:~"'`’‘”“]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function compactKorean(input: string): string {
  return normalizeBasic(input).replace(/\s+/g, "");
}

/**
 * 사용자의 입력(또는 OCR 판독 텍스트)을 정답과 유연하게 비교 채점합니다.
 */
export function gradeVocabAnswer(
  userInput: string,
  expected: string,
  answerSide: "term" | "meaning"
): boolean {
  const cleanedUser = normalizeBasic(userInput || "");
  if (!cleanedUser) return false;

  const candidates = expected
    .split(/[,/;·\n]+/)
    .map((s) => normalizeBasic(s))
    .filter(Boolean);

  if (candidates.length === 0) {
    candidates.push(normalizeBasic(expected));
  }

  if (answerSide === "term") {
    const fullNormalized = normalizeBasic(expected);
    if (cleanedUser === fullNormalized) return true;
    return candidates.some((cand) => cand === cleanedUser);
  }

  // 뜻(한국어) 채점: 쉼표/슬래시로 나뉜 복수 뜻 중 하나 이상 일치하거나 공백 무시 일치 시 정답
  const userCompact = compactKorean(userInput);
  const fullCompact = compactKorean(expected);
  if (userCompact === fullCompact) return true;

  const userParts = userInput
    .split(/[,/;·\n]+/)
    .map((s) => compactKorean(s))
    .filter(Boolean);

  const candCompacts = candidates.map((c) => c.replace(/\s+/g, "")).filter(Boolean);

  return candCompacts.some(
    (cand) => cand === userCompact || userParts.includes(cand)
  );
}

/**
 * Fisher-Yates 기반 배열 셔플
 */
export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 워크시트 식별 코드 생성 (예: DQ-A7K2M9)
 */
export function generateSheetCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `DQ-${code}`;
}
