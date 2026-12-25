# Use Case Specifications & User Stories (UC001 to UC010)

## 1. Use Case Catalog (10 Active Use Cases)

| ID | Functional Package | Use Case | Primary Actor | Secondary Actors | Priority |
|---|---|---|---|---|---|
| **UC001** | Acquisition & Configuration | Scrape QLĐT transcript, auto-fill CSV weights & open Modal | `Student` | `QldtPortal`, `BrowserRuntime` | Critical |
| **UC002** | Acquisition & Configuration | Configure course weights, hypothetical scores & scope exclusions | `Student` | `BrowserRuntime` | High |
| **UC003** | Acquisition & Configuration | Export and import versioned JSON configuration backup | `Student` | `QldtPortal`, `BrowserRuntime` | Medium |
| **UC004** | Analytics & Reporting | **Compute GPA, CPA, academic warnings & interactive SVG charts** *(full spec)* | `Student` | `QldtPortal` | Critical |
| **UC005** | Analytics & Reporting | Export Vietnamese A4 PDF report with high-DPI chart page | `Student` | `BrowserRuntime` | High |
| **UC006** | Analytics & Reporting | Export 3-sheet numeric Excel (`.xlsx`) workbook | `Student` | `BrowserRuntime` | High |
| **UC007** | Student Utilities | Search 8,174 HUST course weights (accent-insensitive) | `Student` | `BrowserRuntime` | High |
| **UC008** | Student Utilities | Calculate MI component process & final course grade | `Student` | `BrowserRuntime` | Medium |
| **UC009** | Student Utilities | Toggle Light / Dark theme with chart synchronization | `Student` | `BrowserRuntime` | Low |
| **UC010** | Analytics & Reporting | **Plan target CPA & rank optimal retake courses** *(v3.0, full spec)* | `Student` | `BrowserRuntime` | High |

---

## 2. Full Specification — UC004: Compute GPA, CPA, Academic Warnings & SVG Charts

- **Primary Actor:** `Student` | **Secondary Actor:** `QldtPortal` | **Includes:** `UC001`
- **Preconditions:** The extension Modal is open (`UC001`) with at least one extracted transcript course; course configurations are loaded in `StateStore`.
- **Postconditions:** Semester GPAs, academic warning history (Levels 0–3), deduplicated cumulative CPA, optional Decision 3320 scale-10 grades, and two interactive SVG line charts are rendered; `StateStore.lastReport` is updated; **Export PDF** (`UC005`), **Export Excel** (`UC006`), and synced **Target CPA Planner** (`UC010`) become active.
- **Main Success Scenario:**
  1. `Student` clicks **Tính GPA / CPA** on `CalcTabView`.
  2. `CalcTabView` invokes `CalculationController.computeTranscriptReport()`.
  3. `CalculationController` reads current courses, overrides, exclusions, and cached `CourseCatalog` from `StateStore` and `CatalogLoader`.
  4. `CalculationController` calls `Calculator.validateCourseInputs()` to verify all active hypothetical `QT`/`CK` values lie in `[0, 10]` with `0.5` increments (`BR-05`).
  5. `CalculationController` calls `Calculator.calculateTranscript()`, which filters `0`-credit and `MIL*` courses (`BR-01`), applies resolved weights (user override > CSV exact weight > MI/SSH fallback, `BR-07`), runs `ScoringEngine.change()` with IEEE-754 half-up rounding and `< 3.0` fail threshold (`BR-02`, `BR-03`).
  6. `Calculator` groups attempts chronologically to evaluate `calculateAcademicWarnings()` (`BR-09`), deduplicates retakes keeping highest `scale4Score` per course code (`BR-08`), computes CPA and optional Decision 3320 scale-10 scores (`BR-04`), and builds ascending GPA/CPA chart series.
  7. `CalculationController` enriches the report with `StudentProfile` from `QldtScraperAdapter` and commits it via `StateStore.setLastReport(report)`.
  8. `StateStore` notifies subscribed presentation views (`ModalShell`, `CalcTabView`, `PlannerTabView`): `CalcTabView` renders the tables and two interactive SVG charts via `ChartRenderer`, enables PDF/Excel export buttons, and synchronizes `PlannerTabView`.
- **Alternative Flows:**
  - **A1 (Decision 3320 Scale-10 Enabled):** Adds scale-10 columns to semester GPA, CPA summary, and detailed course tables.
  - **A2 (Interactive Chart Hover):** Moving the pointer over any SVG data point displays the exact 2-decimal score tooltip and vertical drop-line.
- **Exception Flows:**
  - **E1 (Invalid Hypothetical Scores — E05):** `validateCourseInputs()` returns grouped errors by course name and component (`QT`/`CK`); `CalcTabView` displays a single aggregated alert and aborts calculation.
  - **E2 (All Courses Excluded — E14):** Returns a clean zero-credit report (`CPA = 0.00`, `Level 0`) without `NaN`.

---

## 3. Full Specification — UC010: Plan Target CPA & Rank Optimal Retake Courses (v3.0)

- **Primary Actor:** `Student` | **Secondary Actor:** `BrowserRuntime`
- **Preconditions:** Extension Modal is open (`UC001`). Optionally, `UC004` has already computed `lastReport` (otherwise `Student` may enter current CPA and completed credits manually).
- **Postconditions:** Exact required average GPA over remaining credits, maximum achievable CPA without retakes, feasibility classification (`AlreadyAchieved`, `Feasible`, or `RetakeRequired`), and a ranked retake advisor table (plus minimal greedy retake subset when needed) are rendered and persisted in `StateStore.plannerInputs`.
- **Main Success Scenario:**
  1. `Student` selects the **🎯 Hoạch định CPA** tab (`PlannerTabView`).
  2. `Student` selects a quick honor preset (`Khá 2.50`, `Giỏi 3.20`, `Xuất sắc 3.60`) or enters custom `targetCpa`, `remainingCredits`, and `retakeTargetLetter` (default `A / 4.0`).
  3. `PlannerTabView` updates `StateStore.setPlannerInput()` (persisted to `sessionStorage`) and calls `PlannerController.evaluateTargetCpaPlan()`.
  4. `PlannerController` pulls `distinctCourses`, `currentCpa`, and `currentCredits` from `StateStore.lastReport` (or manual inputs if specified) and delegates to `Calculator.planTargetCpa()`.
  5. `Calculator` computes `requiredGpa = (targetCpa * (C_cur + C_rem) - P_cur) / C_rem`, `maxAchievableCpaNoRetake`, and classifies feasibility (`BR-11`).
  6. For every completed course with `score4 < retakeScore4`, `Calculator` computes `deltaPoints = (retakeScore4 - score4) * credits` and `deltaCpa = deltaPoints / (C_cur + C_rem)`, sorting descending by `deltaPoints` with `F` debt-clearing courses prioritized on ties (`E13`).
  7. When `status === 'RETAKE_REQUIRED'`, `Calculator` selects the greedy minimal subset of retakes needed to close `pointDeficit`.
  8. `PlannerTabView` displays the color-coded feasibility banner, minimal retake subset advice, and top-10 ranked retake table.
- **Exception Flows:**
  - **E1 (No Computed Report and Empty Manual Credits):** Prompts `Student` to run `UC004` or enter manual credits/CPA.
  - **E2 (Target CPA Outside `[0, 4]`):** Rejects invalid input with guidance message.

---

## 4. Concise Specifications for UC001–UC003 and UC005–UC009

| ID | Preconditions | Main Flow Summary | Postconditions |
|---|---|---|---|
| **UC001** | Signed in on `qldt.hust.edu.vn/students/learn/personal-transcript*`. | `Bootstrap` detects Ant Design table (immediately or via `MutationObserver`), mounts FAB; on click, `TranscriptController` scrapes courses (`QldtScraperAdapter`), lazy-loads 8,174-course CSV (`CatalogLoader`), auto-fills exact course weights (`BR-07`), and opens 4-tab Modal. | Modal displayed with CSV auto-fill badges, restored session state, and progress counters. |
| **UC002** | Modal open on Calc tab. | `Student` changes weight ratio (12 options), enters hypothetical `QT`/`CK`, switches to letter grade, excludes/restores courses or semesters, collapses terms, or toggles Decision 3320. `StateStore` persists to `sessionStorage` and notifies progress counter via Observer. | State saved; semester progress updated immediately. |
| **UC003** | Modal open on Calc tab. | Export serializes v2 JSON (`HoTen_MSSV.json`) including `showScore10`, `miCalcInputs`, `plannerInputs`. Import parses JSON, checks `BACKUP_TYPE` & `studentId` mismatch, runs whitelist sanitizers (`BR-13`), restores `StateStore`, and resets stale results. | Portable backup saved or sanitized state restored safely. |
| **UC005** | `UC004` completed (`lastReport != null`). | `ExportController` invokes `ExportAdapter.exportToPDF()`: embeds `NotoSansVN` VFS font, renders 3 `autoTable` tables (highlighting `F` in red), generates 2 Light-mode static-label SVG charts -> 2x PNG via `Promise.all`, appends chart page, and saves `bang-diem-gpa-cpa.pdf`. | Print-ready Vietnamese A4 PDF downloaded locally. |
| **UC006** | `UC004` completed (`lastReport != null`). | `ExportController` invokes `ExportAdapter.exportToExcel()`: builds 3 SheetJS worksheets (`GPA-CPA`, `Chi tiet mon` with `"TRƯỢT"` status, `Canh cao hoc tap`) using numeric cell types and downloads `bang-diem-gpa-cpa.xlsx`. | 3-sheet `.xlsx` workbook downloaded locally. |
| **UC007** | Modal open (`CatalogLoader` ready). | `Student` types code or accent-free Vietnamese keywords (`giai tich`, `MI1010`). `CourseIndex` tokenizes normalized NFD query, ranks matches (prefix > code > name), and displays up to 100 rows with exact weights. | Ranked course weights displayed in `< 2 ms`. |
| **UC008** | Modal open on MI tab. | `Student` selects `CC`, `LB`, `SH`, `GK` and enters `CK`. `MiController` persists inputs and invokes `MiEngine.computeMiGrade()` (`BR-10`), displaying rounded `QT`, final score, letter, scale-4, and `< 3.0` fail alerts in real time. | Instant MI grade breakdown rendered & persisted. |
| **UC009** | Modal open. | `Student` toggles Light/Dark switch. `StateStore.setDarkMode()` saves `'1'`/`'0'` to `localStorage` and emits `theme:changed`; `ModalShell` toggles `.hgm-dark` and `CalcTabView` re-renders SVG charts with matching color bands. | Theme applied immediately and persisted across restarts. |

---

## 5. Agile User Stories

- **US-01 (`UC001`, `UC007`):** *As a HUST Student*, I want official QT–CK weights for all 8,174 courses auto-filled from the bundled catalog so I do not manually configure 50+ dropdowns or miscalculate `3-7` MI courses as `5-5`.
- **US-02 (`UC002`, `UC004`):** *As a HUST Student*, I want to simulate hypothetical scores and exclude courses/semesters so I can test what-if scenarios before finals without leaving `qldt.hust.edu.vn`.
- **US-03 (`UC004`):** *As a HUST Student*, I want accurate academic warning tracking (handling summer semesters and the 24-credit debt rule) so I never risk unexpected academic probation.
- **US-04 (`UC010`):** *As a HUST Student*, I want a Target CPA Planner that calculates my required future GPA and ranks which low-grade courses give the highest CPA boost when retaken.
- **US-05 (`UC005`, `UC006`):** *As a HUST Student*, I want one-click Vietnamese PDF and multi-sheet Excel exports generated 100% offline so my transcript remains completely private.
- **US-06 (`UC003`, `UC009`):** *As a HUST Student*, I want versioned JSON configuration backup and persistent Dark Mode so my planning work survives browser refreshes and machine switches.
