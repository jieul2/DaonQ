<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./public/icon-192x192-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="./public/icon-192x192.png" />
  <img src="./public/icon-192x192.png" alt="다온큐 (DaonQ) 로고" width="76" />
</picture>

# 다온큐 (DaonQ)

**공부하고, 일정 챙기고, 기록하고, 만들고, 함께 나누는 — 한곳에 모은 개인·협업 웹 워크스페이스**

<br />

<p>
  <a href="https://github.com/jieul2/DaonQ/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/jieul2/DaonQ/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI&color=2568c7" alt="CI Status" />
  </a>
  <img src="https://img.shields.io/github/last-commit/jieul2/DaonQ?style=for-the-badge&logo=git&logoColor=white&label=Last%20Commit&color=1e293b" alt="Last Commit" />
  <a href="https://github.com/jieul2/DaonQ/issues">
    <img src="https://img.shields.io/github/issues/jieul2/DaonQ?style=for-the-badge&logo=github&logoColor=white&label=Issues&color=0f766e" alt="Open Issues" />
  </a>
  <a href="https://github.com/jieul2/DaonQ/pulls">
    <img src="https://img.shields.io/github/issues-pr/jieul2/DaonQ?style=for-the-badge&logo=github&logoColor=white&label=PRs&color=b45309" alt="Open PRs" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-16.4.6-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js 16.4.6" />
  <img src="https://img.shields.io/badge/React-19.3.1-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19.3.1" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS 4.3" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose_9.11-166534?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB Mongoose 9.11" />
  <img src="https://img.shields.io/badge/NextAuth-4.24-334155?style=for-the-badge&logo=auth0&logoColor=white" alt="NextAuth 4.24" />
  <img src="https://img.shields.io/badge/Cloudinary-Media-2568c7?style=for-the-badge&logo=cloudinary&logoColor=white" alt="Cloudinary" />
</p>

<br />

<img src="./public/OpenGraph.png" alt="다온큐 (DaonQ) - 나만의 올인원 워크스페이스" width="100%" />

<br />

[개발 방식](#-개발-방식) &nbsp;·&nbsp;
[기능 한눈에 보기](#-기능-한눈에-보기) &nbsp;·&nbsp;
[디자인 & 컬러](#-디자인--컬러) &nbsp;·&nbsp;
[구조](#-시스템-구조) &nbsp;·&nbsp;
[실행 방법](#-실행-방법) &nbsp;·&nbsp;
[업데이트 노트](./USER_CHANGELOG.md)

</div>

---

## 👋 이 프로젝트는

자격증 기출을 풀다가 캘린더에 시험일을 표시하고, 오늘 할 일을 체크하고, 떠오른 아이디어를 마인드맵이나 ERD로 정리하고, 러닝 기록이나 가계부까지 한 탭에서 끝내고 싶어서 직접 만들기 시작한 프로젝트입니다.

앱을 여기저기 오가며 쌓이는 피로를 줄이고, **자주 쓰는 도구를 내 손에 맞는 화면과 규칙으로 차곡차곡 다듬는 것**이 목표입니다.

---

## 🤝 개발 방식

이 저장소의 코드는 **Antigravity**와 함께 작성하지만, 작업의 중심은 언제나 개발자 본인에 둡니다.

```mermaid
flowchart LR
    A["💡 문제 정의 · 설계<br/>(개발자)"] --> B["📝 GitHub 이슈 등록<br/>체크리스트 정리"]
    B --> C["⚙️ 초안 구현 · 반복 수정<br/>(Antigravity 협업)"]
    C --> D["✅ 타입 · 린트 CI 검사<br/>(GitHub Actions)"]
    D --> E["👀 코드 diff · 실제 동작 확인<br/>(개발자 직접 검증)"]
    E --> F["🔀 PR 머지 · 배포<br/>(개발자 최종 결정)"]

    style A fill:#2568c7,color:#ffffff,stroke:#1a498f,stroke-width:2px
    style B fill:#0f766e,color:#ffffff,stroke:#115e59
    style C fill:#475569,color:#ffffff,stroke:#334155
    style D fill:#b45309,color:#ffffff,stroke:#92400e
    style E fill:#2568c7,color:#ffffff,stroke:#1a498f,stroke-width:2px
    style F fill:#166534,color:#ffffff,stroke:#14532d,stroke-width:2px
```

- **AI는 빠른 동료입니다.** 반복되는 보일러플레이트 작성, 컴포넌트 분리, 꼼꼼히 놓치기 쉬운 엣지 케이스 점검처럼 속도가 필요한 부분에서 Antigravity와 호흡을 맞춥니다.
- **결정은 개발자가 직접 합니다.** 어떤 기능이 정말 필요한지 고르고, 화면을 단순하게 덜어내고, 올라온 변경 사항을 한 줄씩 확인해 브라우저에서 직접 써 본 뒤 마지막 머지 버튼을 누릅니다.
- **이슈 → `develop` → `main` 흐름을 지킵니다.** 작은 단위라도 GitHub 이슈를 먼저 남기고, `develop`에서 작업 브랜치를 따서 PR 체크리스트와 CI(`Typecheck & Lint`)를 통과시킨 뒤 검토를 거쳐 병합합니다.

> [!TIP]
> 배포된 화면의 변경 소식은 코드 용어 없이 쉬운 문장으로 정리해 [USER_CHANGELOG.md](./USER_CHANGELOG.md)와 사이트 내 `설정 → 업데이트 노트`에서 확인할 수 있습니다.

---

## ✨ 기능 한눈에 보기

### 1. 일상 · 생산성

| 모듈 | 경로 | 핵심 기능 |
| :--- | :--- | :--- |
| **대시보드** | `/` | 실시간 DB 연동 위젯(날씨·채팅·알림·프로젝트·즐겨찾기 노트·북마크·D-day·오늘/다가오는 일정·오늘 할일·미니 캘린더), 드래그 순서 변경(바깥 해제·`Escape` 시 원위치 복귀), 우클릭 메뉴 |
| **캘린더** | `/calendar` | 월·주·일·목록 보기, 연도·월 빠른 이동(`-1년`/`-4년`·직접 입력), 종일/시간 분리, 다중일 막대 드래그·리사이즈, **`D-Day` 표시 토글**, **Google 캘린더 양방향 동기화** |
| **할일** | `/tasks` | `리스트`(기본) · 컴팩트 `칸반` · `스윔레인`, 카테고리·우선순위·마감일, 상세 모달, 사이드바 미완료 배지 |
| **일기 & 지식노트** | `/diary` | KST 1일 1회 일기 작성, 제목만 접어 보기/펼치기, 연·월 필터·검색·`과거 오늘`·페이지네이션, 일기 ↔ 지식노트 1클릭 복사, Cloudinary 이미지 업로드 |
| **스마트 가계부** | `/finance` | 개인/그룹 가계부, 영수증 OCR, 고정/변동 지출 분류, 달력형 기록, 예산 경고, 순자산·대출 시뮬레이터, 그룹 정산, 거래 내역표 페이지네이션 |
| **러닝 기록** | `/running` | 거리·시간·페이스·심박수·칼로리·인증 사진, 시간순 기록 리스트, 페이지네이션 |
| **드라이브 · 북마크** | `/drive` · `/bookmarks` | 탐색기형 파일·문서 표(전용 생성 모달), 언더라인 탭 기반 북마크 디렉터리 표 |

### 2. 학습 · 스터디

| 모듈 | 경로 | 핵심 기능 |
| :--- | :--- | :--- |
| **기출문제 학습** | `/exam/subject` · `/exam` | 과목·회차 동적 연동, 사용자별 독립 풀이 이력(`QuestionAttempt`), 마크다운·코드 하이라이팅 해설, 오류 신고, **과목·회차별 접근 권한 제어 및 요청** |
| **내 문제 · 공유** | `/questions` | 나만의 과목·회차 문제 직접 생성/관리, 이메일 또는 스터디 그룹 단위 공유 |
| **암기장** | `/vocab` | `단어장 리스트` → `단어 카드` → `시험(빈칸 워크시트 / 4지선다)`, `암기완료` 배지·최근 5회 `O`/`X`, PNG/PDF 내보내기·재채점, **관리자 승인 기반 AI 손글씨 OCR 채점 큐** |
| **학습 성장 리포트** | `/learning` | 기출 + 암기장 통합 180일 잔디 히트맵, 과목별 정답률 및 취약 영역 분석 |
| **스터디 그룹** | `/groups` · `/groups/[id]` | `참여 중` / `공개 그룹` 탭 분리, 초대코드 즉시 가입 / 가입 신청 승인·거부, 멤버 내보내기, 기출·단어장·노트·문서 공유 |

### 3. 창작 · 설계 · 협업

| 모듈 | 경로 | 핵심 기능 |
| :--- | :--- | :--- |
| **프로젝트 로드맵** | `/projects` | 프로젝트별 일정 완전 격리, 실제 오늘/ISO 주차 기준, `진행 중` / `완료됨` 탭 분리, 간트 타임라인·시간순 리스트 보기, 단건 완료/복원·기간 수정 |
| **백로그** | `/ideas` | `리스트`(기본) · 컴팩트 `칸반`, 상세 모달, 보관함, 프로젝트 전환 시 **독립된 빈 로드맵 생성** |
| **마크다운 스튜디오** | `/markdown` | 계정별 DB 저장 다중 문서 보관함, 실시간 분할 미리보기, 문법 Docs 클릭 삽입 및 단축키 |
| **스케치 그림판** | `/drawing` | HTML5 Canvas 벡터 캔버스, 계정별 보관함, Cloudinary 업로드, 오늘 일기 원클릭 연동 |
| **아이디어 캔버스** | `/canvas` | 포스트잇 메모, 회의 타이머, 안건 카드, 스티커 도장, 다중 회의실 |
| **2D 마인드맵** | `/mindmap` | 점선 격자 캔버스, S자 베지어 곡선 커넥터, 우클릭 메뉴(가지 추가/수정/삭제/테마) |
| **ERD & 명세서** | `/erd` | 인터랙티브 외래키 관계선, 아키텍처 마크다운, 기능/API 명세서, 버전 스냅샷 커밋·롤백 |

### 4. 커뮤니티 · 설정 · 운영

| 모듈 | 경로 | 핵심 기능 |
| :--- | :--- | :--- |
| **커뮤니티** | `/board` | 공지 고정 정렬 테이블, 전체화면 읽기·작성·수정(`?id=`, `?write=1`, `?edit=...`, 뒤로가기 지원), 마크다운 본문, 캘린더 일정 연계 |
| **테크 블로그** | `/blog` | 아티클 피드, 전체화면 본문 읽기·쓰기·수정(뒤로가기 지원), 썸네일 및 10건 페이지네이션 |
| **실시간 채팅** | `/chat` | 단일 구분선 스레드 레이아웃, 날짜 구분선·연속 메시지 묶음, 채널별 독립 대화, 호버/우클릭 반응·복사·삭제 |
| **설정 & 관리자** | `/settings/[module]` · `/admin/questions` | 일반 설정 11개 탭(`w-full` 열린 행 레이아웃, 업데이트 노트 기본 접힘) + 관리자 8개 탭(카테고리·문항/접근 권한·단어/AI 채점 승인·DB 탐색/JSON 편집·계정·감사로그·운영설정·피드백접수함) |

> [!NOTE]
> 대시보드 `채팅` 카드에서 공용 채널 4개와 가입한 스터디 그룹을 바로 바꿀 수 있고, `알림` 카드에서 읽지 않은 알림 확인과 `모두 읽음` 처리를 바로 할 수 있습니다.

---

## 🎨 디자인 & 컬러

과한 그림자, 중첩 카드, 장식용 애니메이션을 덜어내고 오래 봐도 눈이 편한 **라이트 / 다크 2종 시맨틱 테마**로 통일했습니다.

| 모드 | Primary | Background | Surface | Text |
| :--- | :---: | :---: | :---: | :---: |
| **Light** | ![#2568c7](https://img.shields.io/badge/%20%232568c7%20-2568c7?style=flat-square) | ![#f5f6f8](https://img.shields.io/badge/%20%23f5f6f8%20-f5f6f8?style=flat-square) | ![#ffffff](https://img.shields.io/badge/%20%23ffffff%20-ffffff?style=flat-square) | ![#171a1f](https://img.shields.io/badge/%20%23171a1f%20-171a1f?style=flat-square) |
| **Dark** | ![#6ea8e0](https://img.shields.io/badge/%20%236ea8e0%20-6ea8e0?style=flat-square) | ![#111317](https://img.shields.io/badge/%20%23111317%20-111317?style=flat-square) | ![#171a20](https://img.shields.io/badge/%20%23171a20%20-171a20?style=flat-square) | ![#e7eaef](https://img.shields.io/badge/%20%23e7eaef%20-e7eaef?style=flat-square) |

- **타이포그래피**: 로컬 WOFF2 `Pretendard Variable` + `D2Coding`(`--font-mono`)
- **로고·파비콘**: 투명 배경 멀티사이즈 ICO(`16/32/48px`)와 PNG(`48/96/180/192/512px`), 라이트·다크 전용 아이콘 자동 전환(`prefers-color-scheme` 및 `[data-theme="dark"]`)
- **레이아웃 원칙**: 얇은 구분선(`divide-y`) 표·단일 목록, 언더라인 탭, 전체 너비(`w-full`), 공통 `Pagination`(10건 기본)
- **상세 기준**: [design-system/daonq/MASTER.md](./design-system/daonq/MASTER.md)

---

## 🧩 시스템 구조

```mermaid
flowchart LR
    User(["👤 사용자 / 관리자"]) --> UI["Next.js 16 App Router<br/>React 19 · Tailwind v4"]
    UI --> API["Route Handlers (35개 도메인)<br/>NextAuth · withAudit"]
    API --> DB[("MongoDB<br/>Mongoose 40개 모델")]
    API --> EXT["외부 연동 (선택)<br/>Google Calendar · Cloudinary<br/>SMTP · Gemini/OpenAI OCR · 기상청"]

    style User fill:#475569,color:#ffffff,stroke:#334155
    style UI fill:#2568c7,color:#ffffff,stroke:#1a498f
    style API fill:#0f766e,color:#ffffff,stroke:#115e59
    style DB fill:#166534,color:#ffffff,stroke:#14532d
    style EXT fill:#b45309,color:#ffffff,stroke:#92400e
```

<details>
<summary><b>📁 디렉터리 구조 펼쳐 보기</b></summary>

```text
DaonQ/
├── .github/workflows/ci.yml      # PR·푸시 자동 타입체크 & ESLint
├── app/
│   ├── layout.tsx, globals.css, themes.css, providers.tsx, error.tsx
│   ├── page.tsx                  # 대시보드
│   ├── calendar/, tasks/, diary/, finance/, running/, drive/, bookmarks/
│   ├── exam/, vocab/, learning/, questions/, groups/
│   ├── drawing/, canvas/, mindmap/, erd/, markdown/, projects/, ideas/
│   ├── board/, blog/, chat/
│   ├── settings/[module]/        # 일반 · 관리자 통합 설정
│   ├── admin/questions/          # 관리자 문항 관리
│   ├── auth/signin/, auth/input-email/, privacy/, terms/
│   └── api/                      # 35개 도메인 RESTful Route Handlers
│
├── components/
│   ├── layout/                   # AppShell, Sidebar, NotificationCenterWidget
│   ├── common/                   # PageHeader, Pagination, MarkdownEditor/Renderer, MarkdownCodeBlock, ContextMenu, SaveStatusIndicator
│   ├── ui/                       # AlertDialogContainer, ToastContainer
│   ├── dashboard/                # 대시보드 11개 위젯 및 드래그·알림·채팅 훅
│   ├── calendar/                 # core/{DayNumber,WeekdayRow,EventChip}, workspace/, 모달
│   ├── tasks/, diary/, finance/, running/, drive/, bookmarks/
│   ├── exam/, vocab/, learning/, groups/, collaboration/
│   ├── drawing/, canvas/, mindmap/, erd/, markdown/, projects/
│   ├── board/, blog/, chat/
│   ├── settings/                 # SettingsLayout, modules/(일반·관리자)
│   └── admin/                    # 문항 관리 및 access/(접근 권한 패널)
│
├── models/                       # 40개 Mongoose 스키마
├── lib/                          # mongodb, auth, alert, toast, storage, changelog, withAudit, googleCalendar/, vocab/, questions/
├── public/                       # OpenGraph.png, 멀티사이즈 투명 파비콘/로고, 로컬 WOFF2 폰트
├── design-system/daonq/MASTER.md # 디자인 토큰 · UI 원칙
└── USER_CHANGELOG.md             # 사용자용 업데이트 노트 (/settings/changelog 연동)
```

</details>

<details>
<summary><b>🗄️ Mongoose 모델 (40개) · API 도메인 (35개) 펼쳐 보기</b></summary>

- **`models/` (40개)**: `AuditLog`, `BacklogItem`, `BlogPost`, `Bookmark`, `CalendarEvent`, `CanvasItem`, `CanvasRoom`, `Category`, `ChatMessage`, `CollaborationGroup`, `CollaborationInvite`, `CommunityPost`, `Diary`, `Drawing`, `DriveDoc`, `Feedback`, `Finance`, `Group`, `Idea`, `LearningLog`, `MarkdownDoc`, `Mindmap`, `Note`, `Notification`, `ProjectRoadmap`, `ProjectSpec`, `Question`, `QuestionAccessGrant`, `QuestionAccessRequest`, `QuestionAttempt`, `Report`, `RunningLog`, `SharedResource`, `SiteSetting`, `Task`, `TaskCategory`, `VocabOcrRequest`, `VocabProgress`, `VocabSet`, `VocabWorksheet`
- **`app/api/` (35개)**: `admin`, `auth`, `backlog`, `blog`, `board`, `bookmarks`, `calendar`, `canvas`, `categories`, `changelog`, `chat`, `collaboration`, `diary`, `drawing`, `drive`, `erd`, `feedback`, `finance`, `groups`, `ideas`, `learning-log`, `logs`, `markdown`, `mindmap`, `notes`, `notifications`, `questions`, `roadmap`, `running`, `settings`, `shares`, `tasks`, `users`, `vocab`, `weather`

</details>

---

## 🚀 실행 방법

### 준비 사항
- **Node.js** `20+` (CI 환경은 `22`)
- **MongoDB** Atlas 또는 로컬 인스턴스

### 설치 · 개발 서버

```bash
git clone https://github.com/jieul2/DaonQ.git
cd DaonQ
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`으로 접속하면 됩니다.

### 검증 · 빌드

```bash
npx tsc --noEmit          # 타입 검사
npx eslint app components lib models   # 소스 ESLint (CI는 npm run lint)
npm run build             # 프로덕션 빌드 (next build --webpack)
npm run start             # 프로덕션 실행
```

<details>
<summary><b>🔐 환경 변수 템플릿 (<code>.env.local</code>) 펼쳐 보기</b></summary>

실제 키 값은 저장소에 올리지 않고 루트 `.env.local`에만 작성합니다.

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

# Email (SMTP 또는 Gmail 중 사용 환경에 맞게 설정)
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

# Optional: OCR / AI / 날씨
GEMINI_API_KEY=<gemini-api-key>
GEMINI_OCR_MODEL=<model-name>
OPENAI_API_KEY=<openai-api-key>
OPENAI_OCR_MODEL=<model-name>
KMA_SERVICE_KEY=<kma-service-key>

# Optional: 초기 관리자 설정
ADMIN_EMAIL=<admin-email>
ADMIN_PASS=<admin-password>
```

</details>

---

## 🛠 기술적 기준

- **도메인 모듈화**: 단일 파일 500라인 이하를 지향하고 `types.ts`, `*Header.tsx`, `*Gallery.tsx`, `modals/` 등으로 분리합니다.
- **Next.js 16 규격 준수**: `useSearchParams()` / `usePathname()` 사용 뷰는 `<Suspense>`로 감싸고, API 라우트에 `export const dynamic = "force-dynamic"`을 선언하지 않습니다.
- **저장 호환성**: `localStorage` 키는 `daonq_*`를 기본으로 하고, 조회 시 `getDaonqStorage`로 기존 `onequiz_*` 키를 호환합니다.
- **일관된 피드백 UI**: 브라우저 기본 `alert`/`confirm` 대신 `alertModal`과 `toast`, 공통 우클릭 메뉴(`ContextMenu`)를 사용합니다.

---

<div align="center">

<br />

<img src="https://img.shields.io/badge/Built_with-Developer_First_%2B_Antigravity-2568c7?style=for-the-badge" alt="Built with Developer First + Antigravity" />

<sub>© DaonQ · 설계·검토·최종 결정은 개발자가, 빠른 초안과 협업은 Antigravity가 함께합니다.</sub>

</div>
