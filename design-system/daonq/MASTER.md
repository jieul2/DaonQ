# DaonQ (다온큐) Design System — Master Specification

> Single Source of Truth for `redesign/v2` frontend architecture.  
> Combines `frontend-design` (subject-grounded layout archetypes), `ui-ux-pro-max` (App Shell + Flat Design + density 7/10 baseline), and `design-system` (3-layer tokens: Primitive → Semantic → Component).  
> Palette note: user explicitly confirmed **Light (`#2568c7`) / Dark (`#6ea8e0`)** 2-theme system over generated teal/orange defaults.

---

## 1. Three-Layer Token Architecture

### Layer 1 — Primitive
```css
--blue-600: #2568c7;      /* Light primary (5.41:1 on white) */
--blue-100: #e6effc;
--blue-800: #1a498f;
--blue-300: #6ea8e0;      /* Dark primary */
--blue-950: #1c3147;
--blue-200: #c8e0f7;
--neutral-50: #f5f6f8;
--neutral-100: #eef0f3;
--neutral-200: #dfe3e8;
--neutral-500: #5a6270;
--neutral-900: #171a1f;
--dark-bg: #111317;
--dark-surface: #171a20;
--dark-low: #1d2128;
--dark-border: #2a303a;
--dark-text: #e7eaef;
--dark-muted: #949da9;
--red-600: #c93b3b;
--red-300: #e06c6c;
```

### Layer 2 — Semantic (mapped in `app/themes.css` + `app/globals.css`)
- **Canvas**: `--background` (`#f5f6f8` / `#111317`)
- **Elevated Surface**: `--surface-container-lowest` (`#ffffff` / `#171a20`)
- **Subtle Fill / Hover**: `--surface-container-low` (`#eef0f3` / `#1d2128`)
- **Hairline Divider**: `--outline-variant` (`#dfe3e8` / `#2a303a`)
- **Primary Ink / Muted Ink**: `--on-surface` / `--on-surface-variant`
- **Primary Action**: `--primary` (`#2568c7` / `#6ea8e0`)
- **Destructive**: `--error` / `--destructive`

### Layer 3 — Component Rules
| Component | Surface / Border | Radius | Shadow | Transition |
| :--- | :--- | :--- | :--- | :--- |
| Page Canvas | `--background` (no outer border) | none | none | none |
| Section Container | Open whitespace + `border-b` hairline (avoid card-in-card!) | none / `rounded-lg` | none | none |
| Summary Strip | Single frame `divide-x`/`divide-y` | `rounded-lg` | none | none |
| Table / Directory Row | Transparent → hover `--surface-container-low` | `rounded-md` (hover) | none | `transition-colors 150ms` |
| Button (Primary) | `--primary` / `--on-primary` | `rounded-md` | none | `transition-opacity 150ms` |
| Button (Secondary) | `--surface-container-lowest` + 1px `--outline-variant` | `rounded-md` | none | `transition-colors 150ms` |
| Input / Select | `--surface-container-lowest` + 1px `--outline-variant` | `rounded-md` | none | `focus-visible:ring-2 ring-primary/40` |
| Modal / Popover / Toast | `--surface-container-lowest` + 1px `--outline-variant` | `rounded-xl` | `shadow-md` only | `150ms ease-out` |
| Badge / Status Chip | Subtle tint or 1px hairline, `11px` min | `rounded-sm` / `rounded-full` (dots only) | none | none |

---

## 2. Typography & Korean Readability
- **Primary Face**: `Pretendard Variable` (local WOFF2, weights 45–920)
- **Code/Key Face**: `D2Coding` (code blocks, SQL/JSON, exam/worksheet codes ONLY — NOT Korean dates or amounts!)
- **Numeric Alignment**: `tabular-nums` for dates, scores, times, won amounts, D-day, counters
- **Line Measure**: prose/reading content capped around `65ch–72ch` (`max-w-3xl`)
- **Weight Ceiling**: `font-bold` (700) max; avoid `font-light` on Korean UI nav/labels (use `font-normal`/`font-medium`)
- **Minimum Size**: `11px` for badges/meta only; `12px+` for body/captions (eliminate `9px`/`10px` unreadable text)

---

## 3. Anti-Template Layout Archetypes (Stop Using One Card Grid!)
Each page MUST adopt the archetype that fits its subject:
1. **Standalone Focus**: Centered single-purpose sheet, no sidebar noise (`/auth/signin`, `/auth/input-email`, `/privacy`, `/terms`).
2. **Configurable Overview**: Compact hairline header + asymmetric/scannable widget workbench (`/`).
3. **Time & Board**: Full-width grid/lanes, ultra-clean flat event strips (`/calendar`, `/tasks`, `/projects`).
4. **Study & Reading**: Clean split-pane or `max-w-3xl` reading column, distraction-free question/card focus (`/exam`, `/vocab`, `/diary`, `/notes`, `/markdown`, `/learning`).
5. **Ledger & Directory**: Single summary strip + flat filterable table/list rows (NO nested KPI icon boxes!) (`/finance`, `/running`, `/bookmarks`, `/drive`).
6. **Community Feed**: Editorial list/article rows with clear metadata hierarchy (`/board`, `/blog`, `/groups`, `/chat`).
7. **Full-Bleed Studio**: Maximum canvas viewport, compact floating single-line toolbar (`/drawing`, `/canvas`, `/mindmap`, `/erd`).
8. **Console & Settings**: Left borderless nav rail + right clean 2-column form / table (`/settings/*`, `/admin/questions`).

---

## 4. Korean UX Writing & Anti-AI Copy Rules
1. **Ban buzzwords**: `올인원`, `스마트`, `혁신`, `강력한`, `완벽`, `마스터`, `챔피언`, `전설의`, `진화`, `세이빙`, `인사이트`, `트래커`, `시너지`, `플랫폼`, `최적화`.
2. **Ban salesy CTAs & exclamation spam**: `~해보세요!`, `시작하세요!`, `완료!`, `되었습니다!`, `자동으로`, `실시간으로`, `한눈에`, `자유롭게`, `손쉽게`, `간편하게`.
3. **Ban redundant English parentheticals**: `(No-Spend Challenge)`, `(All-in-One Workspace)`, `(Category Manager)`, `(Excerpt)`, `(Cardinality)`, `(Beautify)` — keep English ONLY where users actually need technical standards (`PDF`, `PNG`, `JSON`, `SQL`, `API`, `D-day`, `ERD`, `O/X`, `PK/FK`).
4. **Match action verbs end-to-end**: button `저장` → toast `저장했습니다.` (not `성공적으로 저장되었습니다!`).
5. **Errors direct, never apologetic or vague**: state what failed + next step (`파일은 15MB 이하만 올릴 수 있습니다.`).
6. **Empty states invite one action**: `등록된 내역이 없습니다.` + `[+ 내역 추가]`.
