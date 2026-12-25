# HUST Study Assistant — Glossary (Single Source of Truth)

> Every Actor, Conceptual Entity, State, Package, Port, and Use Case name across `docs/`, `diagrams/`, `report/`, and `src/` MUST match this glossary verbatim.

## 1. Actors

| Actor | Type | Description |
|---|---|---|
| `Student` | Primary (Human) | HUST undergraduate student inspecting transcripts, simulating what-if scores, tracking academic warnings, planning target CPA, and exporting reports. |
| `QldtPortal` | Secondary (System) | Official HUST Academic Management Portal (`qldt.hust.edu.vn/students/learn/personal-transcript*`) acting as a read-only Ant Design DOM transcript source. |
| `BrowserRuntime` | Secondary (System) | Chromium Manifest V3 execution environment providing Isolated World sandboxing, `sessionStorage`, `localStorage`, Canvas 2D, Web Accessible CSV assets, and Local File System I/O. |

## 2. Conceptual Domain Entities (12 Entities)

| Entity | Description |
|---|---|
| `StudentProfile` | Student identity scraped in read-only mode from the QLĐT transcript header (`fullName`, `studentId`). |
| `Semester` | Academic term grouping enrolled courses (`semesterKey`, `semesterName`, `isSummerTerm`). |
| `EnrolledCourse` | Single course attempt extracted from QLĐT (`attemptId`, `courseCode`, `courseName`, `credits`, `qtScore`, `ckScore`, `labScore`). |
| `CatalogCourse` | Official HUST syllabus entry from the bundled 8,174-course CSV (`courseCode`, `courseName`, `credits`, `tuitionCredits`, `qtWeight`, `ckWeight`). |
| `CourseConfig` | User-specified calculation override for a course attempt (`inputMode`, `weightRatio`, `letterGrade`, `customQt`, `customCk`). |
| `CourseGradeResult` | Computed academic outcome for one eligible attempt (`courseCode`, `credits`, `letterGrade`, `scale4Score`, `scale10Score`, `weightSource`). |
| `WarningRecord` | Per-semester academic probation evaluation (`semesterKey`, `failedInTermX`, `cumulativeDebtY`, `previousLevel`, `newLevel`, `isSummerTerm`). |
| `TranscriptReport` | Aggregated evaluation output combining semester GPAs, deduplicated CPA, scale-10 conversion, warning history, and chart data. |
| `MiCalculation` | Mathematics and Informatics (`MI*`) component score calculation (`attendance`, `boardWork`, `onlineQuiz`, `midterm`, `finalExam`, `processScore`, `finalGrade`). |
| `CpaPlan` | Target CPA feasibility analysis (`currentCpa`, `currentCredits`, `targetCpa`, `remainingCredits`, `requiredGpa`, `maxAchievableCpa`, `feasibilityStatus`). |
| `RetakeRecommendation` | Ranked retake candidate showing marginal CPA gain (`courseCode`, `currentGrade`, `targetGrade`, `deltaPoints`, `deltaCpa`, `clearsDebt`). |
| `InputBackup` | Versioned portable JSON backup (`schemaType`, `schemaVersion`, `exportedAt`, `excludedCourses`, `excludedSemesters`, `courseConfigs`). |

## 3. Canonical States

- **Extension & Modal Lifecycle:** `Idle`, `ObservingDOM`, `FabReady`, `ModalOpen`, `Computed`
- **Academic Warning Level:** `Level0` (Good Standing), `Level1`, `Level2`, `Level3` (Dismissal Risk)
- **Course Calculation Scope:** `FilteredOut`, `CsvAutoMode`, `ManualWeightMode`, `LetterMode`, `ExcludedByCourse`, `ExcludedBySemester`
- **Target CPA Feasibility:** `AlreadyAchieved`, `Feasible`, `RetakeRequired`

## 4. Clean 4-Layer Architecture Packages & Adapters

| Layer / Package | Files (`src/`) | Instability (`I`) | Responsibility |
|---|---|:-:|---|
| `domain` | `constants`, `sanitizer`, `scoring`, `course-index`, `mi-engine`, `calculator` | **0.00** | Pure zero-DOM HUST regulation rules, CSV indexing, warning FSM, and CPA planner. |
| `infrastructure` | `storage-adapter`, `qldt-scraper`, `catalog-loader`, `export-adapter` | **1.00** | Concrete adapters for Ant Design DOM, Web Storage, CSV fetch, jsPDF, and SheetJS. |
| `application` | `state-store`, `controllers` | **0.50** | Observable centralized store (`subscribe()`) and UC001–UC010 use case controllers. |
| `presentation` | `charts`, `calc-tab`, `lookup-tab`, `mi-tab`, `planner-tab`, `modal-shell` | **0.50** | DOM/SVG boundary views subscribing to store updates (zero direct entity/storage calls). |
| `bootstrap` | `bootstrap` | **1.00** | Composition Root wiring concrete adapters into controllers and mounting `MutationObserver`. |
