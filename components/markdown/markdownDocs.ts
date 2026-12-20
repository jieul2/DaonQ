export interface MarkdownDocItem {
  id: string;
  category: "제목 · 텍스트" | "목록 · 체크" | "코드 · 인용" | "표 · 링크 · 구조";
  title: string;
  description: string;
  syntax: string;
  shortcut?: string;
}

export interface MarkdownTemplate {
  id: string;
  name: string;
  description: string;
  content: string;
}

export const MARKDOWN_DOC_CATEGORIES = [
  "전체",
  "제목 · 텍스트",
  "목록 · 체크",
  "코드 · 인용",
  "표 · 링크 · 구조",
] as const;

export const MARKDOWN_DOCS: MarkdownDocItem[] = [
  {
    id: "h1",
    category: "제목 · 텍스트",
    title: "대제목 (H1)",
    description: "문서의 가장 큰 제목을 표시합니다.",
    syntax: "# 대제목",
  },
  {
    id: "h2",
    category: "제목 · 텍스트",
    title: "소제목 (H2)",
    description: "주요 섹션을 나눌 때 사용합니다.",
    syntax: "## 소제목",
  },
  {
    id: "h3",
    category: "제목 · 텍스트",
    title: "하위 제목 (H3)",
    description: "세부 항목 제목입니다.",
    syntax: "### 하위 제목",
  },
  {
    id: "bold",
    category: "제목 · 텍스트",
    title: "굵게",
    description: "중요한 단어를 강조합니다.",
    syntax: "**굵은 텍스트**",
    shortcut: "Ctrl+B",
  },
  {
    id: "italic",
    category: "제목 · 텍스트",
    title: "기울임",
    description: "부드러운 강조 또는 용어 표기입니다.",
    syntax: "*기울임 텍스트*",
    shortcut: "Ctrl+I",
  },
  {
    id: "strike",
    category: "제목 · 텍스트",
    title: "취소선",
    description: "수정 전 문구나 완료 항목 표시입니다.",
    syntax: "~~취소선 텍스트~~",
  },
  {
    id: "ul",
    category: "목록 · 체크",
    title: "글머리 목록",
    description: "순서 없는 항목 나열입니다. Tab으로 들여쓰기합니다.",
    syntax: "- 첫 번째 항목\n- 두 번째 항목\n  - 하위 항목",
  },
  {
    id: "ol",
    category: "목록 · 체크",
    title: "번호 목록",
    description: "단계나 순서를 나타낼 때 사용합니다.",
    syntax: "1. 첫 번째 단계\n2. 두 번째 단계\n3. 세 번째 단계",
  },
  {
    id: "checklist",
    category: "목록 · 체크",
    title: "체크리스트",
    description: "할 일과 완료 여부를 표현합니다.",
    syntax: "- [x] 완료한 항목\n- [ ] 진행할 항목",
  },
  {
    id: "inline-code",
    category: "코드 · 인용",
    title: "인라인 코드",
    description: "문장 안의 변수명이나 명령어를 강조합니다.",
    syntax: "`const x = 1;`",
  },
  {
    id: "code-block-ts",
    category: "코드 · 인용",
    title: "코드 블록 (TS/JS)",
    description: "언어를 지정해 문법 강조를 적용합니다.",
    syntax: "```typescript\nfunction greet(name: string) {\n  return `안녕하세요, ${name}님`;\n}\n```",
    shortcut: "Ctrl+Shift+C",
  },
  {
    id: "code-block-sql",
    category: "코드 · 인용",
    title: "코드 블록 (SQL)",
    description: "쿼리문을 깔끔하게 정리합니다.",
    syntax: "```sql\nSELECT id, title, created_at\nFROM posts\nORDER BY created_at DESC;\n```",
  },
  {
    id: "quote",
    category: "코드 · 인용",
    title: "인용문",
    description: "핵심 문장이나 참고 설명을 구분합니다.",
    syntax: "> 중요한 안내나 핵심 요약을 여기에 적습니다.",
  },
  {
    id: "table",
    category: "표 · 링크 · 구조",
    title: "정렬 포함 표",
    description: "왼쪽(:---), 가운데(:---:), 오른쪽(---:) 정렬을 지원합니다.",
    syntax:
      "| 항목 | 상태 | 담당 |\n| :--- | :---: | ---: |\n| 설계 | 완료 | 다온 |\n| 구현 | 진행중 | 팀 |",
  },
  {
    id: "link",
    category: "표 · 링크 · 구조",
    title: "링크",
    description: "클릭 시 새 탭으로 열리는 하이퍼링크입니다.",
    syntax: "[다온큐 공식 링크](https://example.com)",
    shortcut: "Ctrl+K",
  },
  {
    id: "image",
    category: "표 · 링크 · 구조",
    title: "이미지",
    description: "이미지 URL을 본문에 삽입합니다.",
    syntax: "![이미지 설명](https://placehold.co/600x280)",
  },
  {
    id: "hr",
    category: "표 · 링크 · 구조",
    title: "구분선",
    description: "섹션 사이를 시각적으로 분리합니다.",
    syntax: "---",
  },
];

export const MARKDOWN_TEMPLATES: MarkdownTemplate[] = [
  {
    id: "guide",
    name: "기본 가이드",
    description: "주요 문법을 한눈에 테스트",
    content: `# 마크다운 스튜디오

다온큐(DaonQ)에서 게시글, 블로그, 메모, 아키텍처 문서를 작성하기 전에 **마크다운 구조를 미리 설계**해 볼 수 있습니다.

## 주요 기능

- **실시간 미리보기**: 작성과 동시에 결과를 확인합니다.
- **클릭 삽입**: 오른쪽 문서(Docs)의 \`삽입\` 버튼을 누르면 커서 위치에 문법이 바로 들어갑니다.
- **키보드 단축키**: \`Ctrl+B\` 굵게, \`Ctrl+I\` 기울임, \`Ctrl+K\` 링크, \`Tab\` / \`Shift+Tab\` 들여쓰기.

### 진행 체크리스트

- [x] 문서 구조 구상
- [ ] 본문 초안 작성
- [ ] 복사 또는 \`.md\` 파일로 저장

### 코드 예시

\`\`\`typescript
const workspace = "다온큐 (DaonQ)";
console.log(\`\${workspace} 마크다운 설계 시작\`);
\`\`\`

### 요약 표

| 영역 | 마크다운 지원 | 비고 |
| :--- | :---: | ---: |
| 커뮤니티 | 본문 · 댓글 | 실시간 |
| 블로그 | 본문 | 분할 편집 |
| 할일 메모 | 상세 보기 | 접기/펼치기 |
`,
  },
  {
    id: "meeting",
    name: "회의록",
    description: "안건·결정사항·액션아이템",
    content: `# 주간 회의록

- **일시**: 2026-12-20
- **참석자**: 홍길동, 김철수

## 1. 논의 안건

1. 지난주 진행 현황 공유
2. 이번 주 우선순위 확정

## 2. 결정 사항

> 핵심 결정 내용을 한 줄로 명확하게 기록합니다.

## 3. 액션 아이템

| 담당 | 작업 내용 | 마감일 | 상태 |
| :--- | :--- | :---: | ---: |
| 홍길동 | API 명세 정리 | 12-22 | 진행중 |
| 김철수 | 화면 QA 점검 | 12-24 | 예정 |

- [ ] 다음 회의 일정 캘린더 등록
`,
  },
  {
    id: "tech-note",
    name: "기술 정리",
    description: "개념·코드·트러블슈팅",
    content: `# 기술 정리: 주제명

## 개요

이 문서는 핵심 개념과 실무 적용 방법을 간단히 요약합니다.

## 핵심 포인트

- 포인트 1
- 포인트 2

## 구현 예시

\`\`\`javascript
function hello(name) {
  return \`Hello, \${name}\`;
}
\`\`\`

## 트러블슈팅

> **문제**: 발생한 오류 메시지를 기록합니다.  
> **원인 & 해결**: 원인과 수정 내용을 정리합니다.
`,
  },
  {
    id: "empty",
    name: "빈 문서",
    description: "처음부터 작성",
    content: "",
  },
];

export const MARKDOWN_SHORTCUTS = [
  { keys: "Ctrl + B", action: "굵게 (**텍스트**)" },
  { keys: "Ctrl + I", action: "기울임 (*텍스트*)" },
  { keys: "Ctrl + K", action: "링크 삽입 ([텍스트](URL))" },
  { keys: "Ctrl + Shift + C", action: "코드 블록 삽입" },
  { keys: "Tab / Shift + Tab", action: "선택 줄 들여쓰기 / 내어쓰기" },
];
