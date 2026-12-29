# 다온큐 (DaonQ)

학습·일정·기록·협업·창작 도구를 하나의 웹 워크스페이스에 모은 **Next.js 16 (App Router) + MongoDB** 통합 플랫폼입니다.

<p>
  <img src="https://img.shields.io/badge/Next.js-16.4.6_(App_Router)-000000?style=flat-square&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19.3.1-20232A?style=flat-square&logo=react" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5_(Strict)-3178C6?style=flat-square&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose_9.11-47A248?style=flat-square&logo=mongodb" alt="MongoDB" />
  <img src="https://img.shields.io/badge/NextAuth-4.24_(Google_·_Kakao)-4B5563?style=flat-square" alt="NextAuth" />
</p>

- **라이트 / 다크 2종 시맨틱 테마**: 원클릭 전환, `Pretendard Variable` + `D2Coding` 로컬 WOFF2 폰트 서빙
- **일관된 플랫 워크스페이스 UI**: 얇은 구분선(`divide-y`) 기반 표·단일 목록·언더라인 탭·페이지네이션(`10건` 기본)
- **권한 분리 & 감사 로그**: 일반 사용자(`user`)와 관리자(`admin`) 분리, API 감사 로그(`withAudit`) 및 기출·AI 채점 승인 흐름
- **관련 문서**: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) · [USER_CHANGELOG.md](USER_CHANGELOG.md) · [AGENTS.md](AGENTS.md) · [design-system/daonq/MASTER.md](design-system/daonq/MASTER.md)

---

## 목차

- [1. 주요 기능](#1-주요-기능)
- [2. 디자인 시스템 및 UI 표준](#2-디자인-시스템-및-ui-표준)
- [3. 기술 스택](#3-기술-스택)
- [4. 디렉터리 구조](#4-디렉터리-구조)
- [5. 시작하기](#5-시작하기)
- [6. 환경 변수 (.env.local)](#6-환경-변수-envlocal)
- [7. 데이터 모델 및 API 도메인](#7-데이터-모델-및-api-도메인)
- [8. 개발 및 운영 원칙](#8-개발-및-운영-원칙)

---

## 1. 주요 기능

### 대시보드 & 개인 생산성
- **대시보드 (`/`)**: 실시간 DB 연동 12개 위젯(오늘·다가오는 일정, 고대비 미니 캘린더, D-Day, 오늘 할일, 날씨, 북마크, 즐겨찾기 노트, 최근 파일, 프로젝트, 실시간 채팅, 빠른 기출). 드래그 순서 변경(창 바깥·네브바·헤더 해제 및 `Escape` 취소 시 원위치 복귀), 우클릭 메뉴, 위젯 숨김/표시 토글 지원.
- **캘린더 (`/calendar`)**: 월·주·일·목록 보기, 상단 연월 클릭 시 연도 직접 입력·`-1년`/`-4년`·월 그리드 빠른 이동 피커, 종일/시간 지정 분리, 다중일 막대 드래그 및 기간 리사이즈, **Google 캘린더 양방향 동기화**, 재사용 코어(`components/calendar/core/`).
- **할일 (`/tasks`)**: `리스트` 기본 보기 + 컴팩트 `칸반` + `스윔레인`, 카테고리·마감일·우선순위, 상세 모달, 사이드바 미완료 배지 동기화.
- **일기장 & 지식노트 (`/diary`)**: KST 기준 1일 1회 일기 작성 제한, 접힌 상태 제목 표시 및 행 클릭 펼치기/접기, 연도·월 필터·검색·`과거 오늘`·페이지네이션, 일기 ↔ 지식노트 1클릭 복사, Cloudinary 이미지 업로드.
- **스마트 가계부 (`/finance`)**: 개인/그룹 가계부, 전체 너비 레이아웃, 영수증 OCR, 고정/변동 지출 분류, 달력형 기록, 예산 소진율 경고, 순자산·대출 시뮬레이터, 그룹 정산, 정렬형 거래 내역표(페이지네이션).
- **러닝 기록 (`/running`)**: 거리·시간·페이스·심박수·칼로리·인증 사진, 시간순 기록 리스트 및 페이지네이션, 코치 피드백 기록.
- **드라이브 (`/drive`) & 북마크 (`/bookmarks`)**: 탐색기형 파일·문서 표(전용 생성 모달) 및 언더라인 탭 기반 북마크 디렉터리 표(페이지네이션).

### 학습 & 자격증
- **기출문제 학습 (`/exam/subject`, `/exam`, `/questions`)**:
  - 과목·회차 동적 연동 선택, `QuestionAttempt` 기반 사용자별 독립 풀이 이력 격리, 마크다운·코드 구문 강조 해설, 문제 오류 신고.
  - **과목·회차별 접근 권한 제어**: 일반 사용자는 허용된 과목·회차만 열람하며, 권한 요청 모달로 관리자에게 신청.
  - **내 문제 · 공유 문제 (`/questions`)**: 개인 과목·회차 문제 직접 생성/관리, 이메일 또는 스터디 그룹 단위 공유.
- **암기장 (`/vocab`)**: `단어장 리스트` → `단어 카드` → `시험(빈칸 워크시트 / 4지선다)` 흐름, `암기완료` 배지 및 최근 5회 시험 정오답(`O`/`X`) 표시, PNG/PDF 시험지 내보내기·재채점, **관리자 승인 기반 AI 손글씨 OCR 채점 큐**, 썸네일 단일 리스트 + 10건 페이지네이션.
- **학습 성장 리포트 (`/learning`)**: 기출 + 암기장 통합 180일 잔디 히트맵, 과목별 정답률 및 취약 영역 분석.
- **스터디 그룹 (`/groups`, `/groups/[id]`)**: `참여 중` / `공개 그룹` 탭 분리, 초대코드 즉시 가입 또는 가입 신청(스터디장 승인·거부), 멤버 내보내기, 기출·단어장·노트·문서·일정 공유 및 그룹 채널 채팅.

### 창작 · 설계 · 프로젝트 협업
- **프로젝트 로드맵 (`/projects`)**: 프로젝트별 일정 완전 격리, 실제 오늘 날짜 및 ISO 주차 기준, `진행 중` / `완료됨` 탭 분리, `간트` 타임라인·`리스트`(시간순) 보기, 단건 완료/복원·기간 수정.
- **백로그 (`/ideas`)**: `리스트` 기본 보기 + 컴팩트 `칸반`, 상세 모달, 끝난 보관함. **프로젝트 전환 시 이전 일정 혼입 없이 독립된 새 로드맵을 생성**.
- **마크다운 스튜디오 (`/markdown`)**: 계정별 DB 저장 다중 문서 보관함, 실시간 분할 미리보기, 문법 Docs 클릭 삽입 및 단축키, 단일 리스트 + 10건 페이지네이션.
- **스케치 그림판 (`/drawing`)**: HTML5 Canvas 벡터 캔버스, 계정별 보관함, Cloudinary 업로드, 오늘 일기 원클릭 연동, 썸네일 단일 리스트 + 10건 페이지네이션.
- **아이디어 캔버스 & 회의실 (`/canvas`)**: 포스트잇 메모, 회의 타이머, 안건 카드, 스티커 도장, 다중 회의실, 썸네일 단일 리스트 + 10건 페이지네이션.
- **2D 마인드맵 (`/mindmap`)**: 점선 격자 캔버스, S자 베지어 곡선 커넥터, 우클릭 메뉴(가지 추가/수정/삭제/테마), 썸네일 단일 리스트 + 10건 페이지네이션.
- **ERD & 프로젝트/API 명세서 (`/erd`)**: 인터랙티브 외래키 관계선, 시스템 아키텍처 마크다운, 기능/API 명세서, 버전 스냅샷 커밋/롤백, 썸네일 단일 리스트 + 10건 페이지네이션.

### 커뮤니티 · 소통 · 설정/관리
- **커뮤니티 (`/board`) & 테크 블로그 (`/blog`)**: 공지 고정 정렬 테이블(게시판) / 피드(블로그), 전체화면 읽기·작성·수정(`?id=`, `?write=1`, `?edit=...`, 브라우저 뒤로가기 지원), 마크다운 본문, 캘린더 일정 연계, 10건 페이지네이션.
- **실시간 채팅 (`/chat`)**: 단일 구분선 스레드 레이아웃, 날짜 구분선 및 연속 메시지 묶음, 채널별 독립 대화, 호버/우클릭 반응·복사·삭제.
- **일반 설정 (`/settings/[module]`)**: `개요`, `업데이트 노트`(기본 접힘, `USER_CHANGELOG.md` 연동), `캘린더`(Google 연동), `노트`, `할일`, `드라이브`, `북마크`, `연락처`, `마인드맵`, `프로젝트`, `채팅` (전 탭 `w-full` 열린 행 레이아웃).
- **관리자 설정 (`/settings/*`, `/admin/questions`)**:
  - `카테고리관리`, `문항관리`(AI 파싱 등록·출제 토글·기출 접근 권한 승인 및 이메일 직접 부여), `단어관리`(공용 단어장·AI 손글씨 OCR 채점 승인 큐), `DB관리`(동적 컬렉션 분할 탐색기·테이블/JSON 보기·실시간 JSON 검증·CRUD), `계정관리`(Google/Kakao 식별·권한 관리), `감사로그`, `운영설정`, `피드백접수함`(행 펼침형 답변·상태 관리, 완료 보관함 분리).

---

## 2. 디자인 시스템 및 UI 표준

| 항목 | 기준 |
| :--- | :--- |
| **테마** | `next-themes` 기반 **라이트 / 다크 2종** (`light`: `#2568c7` / `#f5f6f8` / `#ffffff`, `dark`: `#6ea8e0` / `#111317` / `#171a20`). raw hex 하드코딩 대신 시맨틱 토큰(`bg-surface-container-lowest`, `text-on-surface`, `border-outline-variant`, `text-primary` 등) 사용 |
| **타이포그래피** | 로컬 WOFF2 `Pretendard Variable` + `D2Coding`(`--font-mono`), `lib/styles/typography.ts` 전역 클래스(`.ui-page-title`, `.ui-section-title`, `.ui-card-title`, `.ui-body`, `.ui-caption`, `.ui-badge`, `.ui-button`) |
| **레이아웃** | 중첩 카드 대신 플랫 구분선 표·단일 목록·언더라인 탭, 전 페이지 전체 너비(`w-full`), 공통 `Pagination`(기본 10건) |
| **피드백 & 메뉴** | 브라우저 기본 `alert`/`confirm` 대신 `alertModal`(`lib/alert.ts`) 및 `toast`(`lib/toast.ts`), 공통 우클릭 메뉴(`components/common/ContextMenu.tsx`) |
| **접근성 & 모션** | 키보드 조작(`Escape` 모달 닫기, 포커스 링), `tabular-nums` 숫자 정렬, 불필요한 블러·과한 그림자·깜빡임 애니메이션 배제 |

---

## 3. 기술 스택

| 영역 | 기술 | 버전 (`package.json`) |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router) | `^16.4.6` |
| **UI** | React / React DOM | `^19.3.1` |
| **Language** | TypeScript (Strict) | `^5` |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/postcss`, `@tailwindcss/turbopack`) | `^4.3.3` |
| **Theme** | `next-themes` | `^0.4.6` |
| **Database** | MongoDB / Mongoose | `^9.11.1` |
| **Auth** | NextAuth.js (Google · Kakao OAuth, 이메일 인증) | `^4.24.15` |
| **Email** | Nodemailer (SMTP) | `^7.0.13` |
| **Markdown** | `react-markdown`, `remark-gfm`, `remark-breaks`, `react-syntax-highlighter` | `^10.1.0` |
| **Icons** | `lucide-react` | `^1.55.0` |
| **Media / AI** | Cloudinary, Gemini / OpenAI OCR 연동(선택) | - |

---

## 4. 디렉터리 구조

```text
DaonQ/
├── app/
│   ├── layout.tsx, globals.css, themes.css, providers.tsx, error.tsx
│   ├── page.tsx                  # 대시보드
│   ├── calendar/, tasks/, diary/, finance/, running/, drive/, bookmarks/
│   ├── exam/, vocab/, learning/, questions/, groups/
│   ├── drawing/, canvas/, mindmap/, erd/, markdown/, projects/, ideas/
│   ├── board/, blog/, chat/
│   ├── settings/[module]/        # 일반·관리자 통합 설정
│   ├── admin/questions/          # 관리자 문항 관리
│   ├── auth/signin/, auth/input-email/, privacy/, terms/
│   └── api/                      # 35개 도메인 RESTful Route Handlers
│
├── components/
│   ├── layout/                   # AppShell, Sidebar, NotificationCenterWidget
│   ├── common/                   # PageHeader, Pagination, MarkdownEditor/Renderer, MarkdownCodeBlock, ContextMenu, SaveStatusIndicator
│   ├── ui/                       # AlertDialogContainer, ToastContainer
│   ├── dashboard/                # 대시보드 12개 위젯 및 드래그/작업 훅
│   ├── calendar/                 # core/{DayNumber,WeekdayRow,EventChip}, workspace/, 모달
│   ├── tasks/, diary/, finance/, running/, drive/, bookmarks/
│   ├── exam/, vocab/, learning/, groups/, collaboration/
│   ├── drawing/, canvas/, mindmap/, erd/, markdown/, projects/
│   ├── board/, blog/, chat/
│   ├── settings/                 # SettingsLayout, modules/(일반·관리자)
│   └── admin/                    # 문항 관리 및 access/(접근 권한 패널)
│
├── models/                       # 40개 Mongoose 스키마
├── lib/                          # mongodb, auth, alert, toast, storage, changelog, withAudit, googleCalendar/, vocab/, questions/ 등
├── public/                       # OpenGraph.png, favicon.ico, fonts/{PretendardVariable,D2Coding-Ver1.4.0-20261003}.woff2
├── design-system/daonq/MASTER.md # 디자인 시스템 토큰·원칙 문서
├── AGENTS.md                     # AI 개발 에이전트 행동 수칙
├── PROJECT_CONTEXT.md            # 현재 구조·규칙 단일 진실 공급원(SSOT)
└── USER_CHANGELOG.md             # 사용자용 업데이트 노트 (/settings/changelog 연동)
```

---

## 5. 시작하기

### 요구 사양
- Node.js `v20+` 권장
- MongoDB Atlas 또는 로컬 MongoDB

### 설치 및 실행

```bash
# 1. 저장소 클론
git clone https://github.com/jieul2/DaonQ.git
cd DaonQ

# 2. 패키지 설치
npm install

# 3. 환경 변수 설정 (.env.local 작성 — 6장 참고)

# 4. 개발 서버 실행 (http://localhost:3000)
npm run dev
```

### 검증 및 프로덕션 빌드

```bash
npx tsc --noEmit
npm run lint
npm run build    # next build --webpack
npm run start
```

---

## 6. 환경 변수 (`.env.local`)

실제 키 값은 저장소에 커밋하지 않고 루트 `.env.local`에만 정의합니다.

```env
# Database
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/<db>?retryWrites=true&w=majority

# NextAuth / Site
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=<random-secret>
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# OAuth (Google / Kakao)
GOOGLE_CLIENT_ID=<google-client-id>
GOOGLE_CLIENT_SECRET=<google-client-secret>
KAKAO_CLIENT_ID=<kakao-client-id>
KAKAO_CLIENT_SECRET=<kakao-client-secret>

# Email (SMTP / Gmail 중 사용 환경에 맞게 설정)
EMAIL_SERVER_USER=<email-user>
EMAIL_SERVER_PASSWORD=<email-password>
SMTP_HOST=<smtp-host>
SMTP_PORT=465
SMTP_USER=<smtp-user>
SMTP_PASS=<smtp-pass>
GMAIL_USER=<gmail-user>
GMAIL_APP_PASSWORD=<gmail-app-password>

# Cloudinary (이미지 업로드)
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=<cloud-name>
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=<upload-preset>

# Optional: OCR / AI / 날씨 연동
GEMINI_API_KEY=<gemini-api-key>
GEMINI_OCR_MODEL=<model-name>
OPENAI_API_KEY=<openai-api-key>
OPENAI_OCR_MODEL=<model-name>
KMA_SERVICE_KEY=<kma-service-key>

# Optional: 초기 관리자 계정 시드/설정
ADMIN_EMAIL=<admin-email>
ADMIN_PASS=<admin-password>
```

---

## 7. 데이터 모델 및 API 도메인

- **`models/` (40개)**: `AuditLog`, `BacklogItem`, `BlogPost`, `Bookmark`, `CalendarEvent`, `CanvasItem`, `CanvasRoom`, `Category`, `ChatMessage`, `CollaborationGroup`, `CollaborationInvite`, `CommunityPost`, `Diary`, `Drawing`, `DriveDoc`, `Feedback`, `Finance`, `Group`, `Idea`, `LearningLog`, `MarkdownDoc`, `Mindmap`, `Note`, `Notification`, `ProjectRoadmap`, `ProjectSpec`, `Question`, `QuestionAccessGrant`, `QuestionAccessRequest`, `QuestionAttempt`, `Report`, `RunningLog`, `SharedResource`, `SiteSetting`, `Task`, `TaskCategory`, `VocabOcrRequest`, `VocabProgress`, `VocabSet`, `VocabWorksheet`
- **`app/api/` (35개 도메인)**: `admin`, `auth`, `backlog`, `blog`, `board`, `bookmarks`, `calendar`, `canvas`, `categories`, `changelog`, `chat`, `collaboration`, `diary`, `drawing`, `drive`, `erd`, `feedback`, `finance`, `groups`, `ideas`, `learning-log`, `logs`, `markdown`, `mindmap`, `notes`, `notifications`, `questions`, `roadmap`, `running`, `settings`, `shares`, `tasks`, `users`, `vocab`, `weather`

---

## 8. 개발 및 운영 원칙

1. **도메인 모듈화**: 단일 파일 500라인 이하를 지향하고 `types.ts`, `*Header.tsx`, `*Gallery.tsx`, `modals/` 등으로 분리합니다.
2. **Next.js 16 규격 준수**: `useSearchParams()` / `usePathname()` 사용 뷰는 `<Suspense>`로 감싸고, API 라우트에 `export const dynamic = "force-dynamic"`을 선언하지 않습니다.
3. **레거시 스토리지 호환**: `localStorage` 키는 `daonq_*`를 사용하며 조회 시 `lib/storage.ts`의 `getDaonqStorage`로 기존 `onequiz_*` 키를 호환합니다.
4. **보안 및 문서 동기화**: 비밀값·API 키를 코드나 예시에 하드코딩하지 않고, 구조 변경 시 `PROJECT_CONTEXT.md`와 사용자용 변경 노트 `USER_CHANGELOG.md`를 함께 갱신합니다.
