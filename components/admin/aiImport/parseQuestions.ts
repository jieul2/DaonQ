import type { AIParsedQuestion } from "./types";

export const OPTION_CIRCLE_SYMBOLS = ["①", "②", "③", "④"] as const;

export const SAMPLE_EXAM_TEXT = `1. 소프트웨어 아키텍처 설계에서 시스템 품질 속성 중 가용성(Availability)을 향상시키기 위한 아키텍처 접근법으로 가장 적절하지 않은 것은?
① 결함 탐지(Ping/Echo, Heartbeat) 기법을 적용한다.
② 결함 복구를 위해 능동적 여분(Active Redundancy)을 구성한다.
③ 시스템 부하 방지를 위해 예외 처리 루틴을 최소화한다.
④ 결함 예방을 위해 트랜잭션 롤백 메커니즘을 사용한다.
[정답] 3
[해설] 예외 처리 루틴을 최소화하면 오류 발생 시 시스템 중단(다운타임)으로 이어져 가용성이 저하됩니다. 가용성을 높이려면 철저한 예외 처리 및 장애 격리가 필요합니다.

2. 디자인 패턴 중 생성 패턴(Creational Pattern)에 속하지 않는 것은?
① 추상 팩토리(Abstract Factory)
② 빌더(Builder)
③ 싱글톤(Singleton)
④ 어댑터(Adapter)
[정답] 4
[해설] 어댑터(Adapter) 패턴은 클래스나 객체를 조합하여 더 큰 구조를 만드는 구조 패턴(Structural Pattern)에 해당합니다.

3. 데이터베이스 정규화 과정에서 제2정규형(2NF)에서 제3정규형(3NF)으로 진행하기 위해 제거해야 하는 종속성은?
① 부분 함수 종속성
② 이행적 함수 종속성
③ 다치 종속성
④ 조인 종속성
[정답] 2
[해설] 제3정규형은 제2정규형을 만족하고, 기본키에 대한 이행적 함수 종속성(A → B, B → C)을 제거한 정규형입니다.`;

function parseCorrectAnswerSymbol(val: string): number {
  if (val === "1" || val === "①") return 1;
  if (val === "2" || val === "②") return 2;
  if (val === "3" || val === "③") return 3;
  if (val === "4" || val === "④") return 4;
  return 1;
}

export function parseExamQuestions(
  rawText: string,
  subject: string,
  examType: string,
  defaultSubject: string,
  defaultExamType: string
): AIParsedQuestion[] {
  const blocks = rawText
    .split(/\n(?=\d+[\.\s])/g)
    .map((b) => b.trim())
    .filter(Boolean);

  const results: AIParsedQuestion[] = [];
  const resolvedSubject = subject.trim() || defaultSubject;
  const resolvedExamType = examType.trim() || defaultExamType;

  blocks.forEach((block, idx) => {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const firstLine = lines[0];
    const numMatch = firstLine.match(/^(\d+)[\.\s]\s*(.*)$/);
    const questionNumber = numMatch ? parseInt(numMatch[1], 10) : idx + 1;
    let questionText = numMatch ? numMatch[2] : firstLine;

    const options: string[] = [];
    let correctAnswer = 1;
    let explanation = "";

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];

      const ansMatch = line.match(/(?:\[정답\]|정답\s*[:：]|답\s*[:：])\s*([1-4①-④])/);
      if (ansMatch) {
        correctAnswer = parseCorrectAnswerSymbol(ansMatch[1]);
        continue;
      }

      const expMatch = line.match(/(?:\[해설\]|해설\s*[:：])\s*(.*)/);
      if (expMatch) {
        explanation = expMatch[1];
        for (let j = i + 1; j < lines.length; j++) {
          explanation += " " + lines[j];
        }
        break;
      }

      const optMatch = line.match(/^[①②③④\d][\.\)]?\s*(.*)$/);
      if (optMatch && options.length < 4) {
        options.push(optMatch[1]);
      } else if (options.length === 0) {
        questionText += " " + line;
      }
    }

    while (options.length < 4) {
      options.push(`보기 ${options.length + 1}`);
    }

    results.push({
      questionNumber,
      questionText,
      options,
      correctAnswer,
      explanation: explanation || "등록된 해설이 없습니다.",
      subject: resolvedSubject,
      examType: resolvedExamType,
      isValid: options.length === 4 && Boolean(questionText),
    });
  });

  return results;
}
