# HUST Study Assistant (v3.0)
### IT3120E System Analysis & Design — Group Project Report

**Institution:** School of Information and Communication Technology (SoICT), Hanoi University of Science and Technology (HUST)  
**Course:** IT3120E — System Analysis and Design  
**Instructor:** Dr. Nguyễn Hữu Đức  
**Project Scope:** Zero-Backend 4-Layer Client-Side Academic Analytics Extension (v3.0 Re-Architecture over MIT v2.0 Baseline)  
**Submission Date:** December 2026

### Executive Summary
Hanoi University of Science and Technology (HUST) students track component grades (`QT`, `CK`, `TN/TH`) on the official Academic Management Portal (`qldt.hust.edu.vn`), yet face five recurring workflow gaps during exam periods: delayed GPA/CPA updates, lack of what-if simulation, error-prone manual tracking of HUST academic probation rules, scattered `QT–CK` weight ratios across 8,174 courses, and absence of offline PDF/Excel exports or target-CPA planning. **HUST Study Assistant (v3.0)** solves these gaps inside a **100% client-side, zero-backend Chromium Manifest V3 extension** (`permissions: []`) that keeps sensitive academic records strictly on the student's machine.

Re-architected from an open-source MIT v2.0 baseline, v3.0 eliminates two hidden cyclic runtime dependencies (`state -> ui` and `mi-calculator -> compute-and-render`) by introducing a **4-Layer Clean Acyclic Architecture** (`domain` Instability **`I = 0.00`**, **`0` cycles**), adds **automatic `O(1)` QT–CK weight resolution** across all **8,174 HUST courses** (correcting a **37.2% MI/SSH misclassification** and adding fractional weights `2.5-7.5`, `3.5-6.5`, and `0-10` for **100% catalog coverage**), introduces a **Target CPA Planner & Greedy Optimal Retake Advisor (`UC010`)**, and verifies all **10 Use Cases**, **15 Business Rules**, and **20 Edge Cases** through **17 synchronized PlantUML UML 2.5 diagrams**, **6 ADRs**, and **32/32 passing automated tests** running in Chromium V8 (`0.4 ms` p50 transcript calculation; `0.5 ms` p50 catalog search).

### Report Structure

| Chapter | Scope | Key Deliverables |
|---|---|---|
| **Chapter 1** | Problem Statement | Real HUST QLĐT pain points, 8,174-course empirical audit, 10-UC scope, Zero-Backend MV3 solution |
| **Chapter 2** | Business Modeling | Organizational roles, AS-IS vs. TO-BE Activity diagrams, HUST formulas, 12-entity Conceptual Domain Model |
| **Chapter 3** | Requirements Analysis | Functional Package Decomposition, UML Use Case diagram, UC004 & UC010 full specs, UC001–009 catalog, BR-01..15, NFR-01..10, E01..20 |
| **Chapter 4** | System Analysis & Design | Style Comparison Matrix (4.90/5.00), ADR-001..006, 4+1 Views, Layered Patterns & Coupling Metrics (`I = 0.00`), Strict ECB VOPC, Sequences, Communication & 3 State Machines |
| **Chapter 5** | Implementation & Deployment | Acyclic 4-layer `src/` module mapping, Manifest V3 zero-permission deployment, offline bundled libraries |
| **Chapter 6** | Testing & Evaluation | 32/32 automated unit & Chrome DOM integration tests, V8 benchmark (`p95 = 0.7 ms`), Traceability Matrix, Critical Evaluation |
| **Chapter 7** | Conclusion & Future Work | Engineering summary, v2.0 -> v3.0 delta, and Chrome Web Store / curriculum roadmap |

## Chapter 1. Problem Statement

### 1.1 Context, Current Workflow Gaps, and Empirical Audit
At Hanoi University of Science and Technology (HUST), students monitor their academic progress via the official Academic Management Portal (`qldt.hust.edu.vn`, under **Học tập → Xem điểm → Điểm chi tiết**). Although the portal publishes authoritative component scores (Process score `QT`, Final exam `CK`, and Lab/Practice `TN/TH`), students encounter five persistent pain points during midterms, finals, and scholarship applications:

1. **Delayed Official GPA/CPA Aggregation:** When component scores are posted before official letter grades finalize, QLĐT does not immediately recompute semester GPA or cumulative CPA, forcing students into error-prone manual spreadsheet calculations.
2. **No What-If Simulation or Target CPA Guidance:** Students planning for scholarships, Very Good (`>= 3.20`) or Excellent (`>= 3.60`) honors, or strategic course retakes cannot simulate hypothetical scores, exclude planned retakes, or rank which low-grade courses maximize CPA recovery.
3. **Complex Academic Probation Rules:** HUST's four-level Academic Warning system (`Level 0` to `Level 3`) simultaneously depends on current-term failed credits (`X`), cumulative unresolved failed credits (`Y`), prior warning level, summer semester exemptions (term codes ending in `3`), and the mandatory `Y > 24 -> Level 3` override.
4. **Fragmented Course Weights & MI Sub-Score Formulas:** Our empirical audit of all **8,174 official HUST courses** (`data/hust_courses_final.csv`, `0` duplicates) revealed 8 distinct `QT–CK` weight splits: `30-70` (4,864 courses, 59.5%), `50-50` (1,583, 19.4%), `40-60` (849, 10.4%), **`25-75` (430, 5.3%)**, `0-100` (278, 3.4%), `20-80` (160, 2.0%), **`35-65` (9, 0.1%)**, and `10-90` (1). Furthermore, **125 out of 336 `MI`/`SSH` courses (37.2%)** do not use `50-50` (e.g., `MI1010` Calculus I and `SSH1010` Philosophy use `30-70`), exposing a major inaccuracy in the earlier v2.0 baseline that hardcoded all `MI`/`SSH` courses to `5-5` and omitted fractional weights (`2.5-7.5`, `3.5-6.5`).
5. **Privacy Risks & Missing Offline Reports:** Uploading transcripts to third-party web calculators exposes sensitive student PII (`fullName`, `studentId`, full grade history), while QLĐT offers no Decision 3320 scale-10 conversion or visual GPA/CPA progression exports.

### 1.2 Functional Scope Overview
**HUST Study Assistant (v3.0)** addresses all five gaps across **10 Active Use Cases (`UC001`–`UC010`)** organized into three functional packages:
- **Acquisition & Configuration (`UC001`–`UC003`):** Asynchronous Ant Design DOM scraping, automatic `O(1)` CSV weight pre-filling across all 8,174 courses, what-if score overrides, course/semester exclusion, `sessionStorage` auto-save, and versioned JSON backup/restore (`version: 2`, v1 compatible).
- **Analytics & Reporting (`UC004`–`UC006`, `UC010`):** IEEE-754 safe GPA/CPA computation, retake deduplication, Decision 3320 scale-10 conversion, Academic Warning Finite State Machine, interactive SVG progression charts, offline Vietnamese A4 PDF & 3-sheet Excel exports, and **Target CPA Planner & Greedy Optimal Retake Advisor (`UC010`)**.
- **Student Utilities (`UC007`–`UC009`):** Accent-insensitive real-time search over 8,174 courses, specialized Mathematics & Informatics (`MI*`) component calculator, and persistent Light/Dark theme switching.

### 1.3 Proposed Solution Summary
The system is engineered as a **Zero-Backend, 4-Layer Clean Architecture Chromium Manifest V3 Extension** (`permissions: []`, `host_permissions` restricted exclusively to `https://qldt.hust.edu.vn/*`):
- **Strict Acyclic Layering (`src/`):** Separates 6 pure zero-DOM `domain/` modules (`I = 0.00`), 4 swappable `infrastructure/` adapters, 2 `application/` orchestration modules (including an **Observer `StateStore`** eliminating v2.0's cyclic calls), and 7 `presentation/` boundary views wired by `bootstrap.js`.
- **100% Offline CSP-Safe Assets:** Bundles `jsPDF v4.2.1`, `jsPDF-AutoTable v5.0.8`, Base64 `NotoSansVN` Vietnamese font, `SheetJS`, and `data/hust_courses_final.csv` directly in the extension package.
- **Dual-Mode Automated Testability:** Pure domain modules expose lightweight UMD shims so the exact same code runs zero-bundler in Chrome MV3 and under automated Chromium V8 / Node.js tests (`32/32 PASS`).

## Chapter 2. Business Modeling

### 2.1 Organizational Context & Domain Stakeholders

| Stakeholder / Unit | Business Role | Interaction with Extension |
|---|---|---|
| **HUST Student (`Student`)** | Tracks semester/cumulative performance, plans scholarships/honors, avoids academic probation, and prepares internship/scholarship transcripts. | Primary human actor operating the 4-tab overlay modal (`Calc`, `Lookup`, `MI`, `Target CPA Planner`). |
| **Academic Affairs Office & HUST Regulations** | Publishes official 10 -> Letter -> 4.0 grading thresholds, `< 3.0` failing component rule, 4-level Academic Warning rules, and Decision 3320/QĐ-ĐHBK-ĐTĐH scale-10 conversion. | Codified as pure deterministic domain rules in `src/domain/scoring.js` and `src/domain/calculator.js`. |
| **Schools / Faculties (incl. Faculty of Mathematics & Informatics)** | Defines per-course `QT–CK` weight distributions across 8,174 courses and specialized `MI*` process score weights. | Bundled offline in `data/hust_courses_final.csv` and encoded in `src/domain/mi-engine.js`. |
| **HUST QLĐT Portal (`QldtPortal`)** | Official React + Ant Design web portal displaying verified component scores per semester. | Secondary read-only DOM data source isolated behind `src/infrastructure/qldt-scraper.js`. |

### 2.2 Business Processes (AS-IS vs. TO-BE) & Formal HUST Formulas

Figure 2.1 contrasts the manual, error-prone AS-IS student workflow against the automated, privacy-preserving TO-BE v3.0 workflow shown in Figure 2.2.

@fig diagrams/out/02a-activity-as-is.png | Figure 2.1: AS-IS manual GPA/CPA and academic probation calculation workflow showing key failure points.

@fig diagrams/out/02b-activity-to-be.png | Figure 2.2: TO-BE automated HUST Study Assistant v3.0 workflow with CSV auto-fill, warning FSM, and Target CPA Planner.

**Normalized HUST Domain Formulas Implemented in `src/domain/`:**
1. **Weighted Course Score & Failing Threshold (`BR-02`, `BR-03`):** Given `wQT + wCK = 1`, raw score `S10 = round_0.1(QT * wQT + CK * wCK)` uses pre-rounding `Math.round(v * 1e6) / 1e6` before half-up `0.1` rounding to eliminate IEEE-754 boundary drops. If active `QT < 3.0` (when `wQT > 0`) or `CK < 3.0`, the grade becomes `F (0.0)`.
2. **Semester GPA & Deduplicated Cumulative CPA (`BR-08`):** `GPA_k = sum(s4_i * c_i) / sum(c_i)` over eligible courses in term `k`; `CPA = sum(max_attempt(s4_m) * c_m) / sum(c_m)` over distinct course codes `m`.
3. **Decision 3320 Scale-4 to Scale-10 Conversion (`BR-04`):** `max(0, 3.00*s4 - 0.50)` for `s4 < 2.5`; `1.42*s4 + 3.45` for `2.5 <= s4 < 3.2`; `2.50*s4` for `s4 >= 3.2`.
4. **MI Component Process Score (`BR-10`):** `QT_raw = CC + LB + 0.2*SH + (0.6*GK)/3`, `QT = max(0, round_0.5(QT_raw))`, `S_MI = round_0.1(0.5*QT + 0.5*CK)`.
5. **Target CPA & Marginal Retake Gain (`BR-11`, v3.0):** Required average GPA over `C_rem` remaining credits is `GPA_req = (CPA_target * (C_cur + C_rem) - P_cur) / C_rem`. Retaking course `m` to grade `s_target` yields `DeltaP_m = (s_target - s_cur) * c_m` and `DeltaCPA_m = DeltaP_m / (C_cur + C_rem)` without increasing denominator credits.

### 2.3 Conceptual Domain Class Model
Adhering strictly to IT3120E conceptual modeling conventions, Figure 2.3 omits primitive data types, methods, foreign keys, and UI state flags, depicting only the **12 conceptual business entities**, their domain attributes, multiplicities, and associations.

@fig diagrams/out/03-domain-model.png | Figure 2.3: Conceptual Domain Class Diagram (12 business entities, zero types/methods/FKs).

## Chapter 3. Requirements Analysis

### 3.1 Functional Requirements

#### 3.1.1 Functional Decomposition (Package Overview) & System Use Case Diagram
All 10 Active Use Cases are decomposed into three cohesive functional packages supported by the pure Domain Core (Table 3.1). Figure 3.1 maps all Use Cases to `Student` (left) and external systems `QldtPortal` and `BrowserRuntime` (right).

| Functional Package | Use Cases | Core Responsibility |
|---|---|---|
| **Acquisition & Configuration** | `UC001`, `UC002`, `UC003` | Ant Design DOM scraping, `O(1)` CSV weight auto-fill, what-if input overrides, scope exclusion, and versioned JSON backup/restore. |
| **Analytics & Reporting** | `UC004`, `UC005`, `UC006`, `UC010` | GPA/CPA calculation, academic warning FSM, SVG progression charts, offline PDF/Excel exports, and Target CPA & retake planning. |
| **Student Utilities** | `UC007`, `UC008`, `UC009` | Accent-insensitive 8,174-course catalog search, MI component calculator, and persistent Light/Dark theme switching. |

@fig diagrams/out/01-use-case.png | Figure 3.1: System Use Case Diagram (10 Active Use Cases across 3 functional packages).

#### 3.1.2 Use Case Specifications & User Stories

@include docs/use-cases.md

#### 3.1.3 Business Rules (BR-01 to BR-15)

@include docs/business-rules.md

### 3.2 Non-Functional Requirements & Edge Case Analysis

@include docs/nfr.md

@include docs/edge-cases.md

## Chapter 4. System Analysis and Design

### 4.1 System Architecture (4+1 Views & ADRs)

#### 4.1.1 Architecture Style Comparison

@include docs/architecture/style-comparison.md

#### 4.1.2 Architecture Decision Records (ADR-001 to ADR-006)

@include docs/architecture/adrs.md

#### 4.1.3 Logical, Implementation & Deployment Views

@fig diagrams/out/04-package-overview.png | Figure 4.1: Logical View — Acyclic 4-Layer Package Diagram (`domain` Instability `I = 0.00`, `0` cyclic dependencies).

@fig diagrams/out/15-component-architecture.png | Figure 4.2: Implementation View — Component Diagram showing 4 layers, adapters, and bundled offline assets.

@fig diagrams/out/16-deployment-mv3.png | Figure 4.3: Deployment View — Zero-Backend Chromium Manifest V3 Isolated World, 4-Tier Storage, and Local FS.

### 4.2 Design Techniques, Layered Patterns & Package Coupling Metrics

@include docs/architecture/design-patterns.md

@fig diagrams/out/14-design-class-architecture.png | Figure 4.4: Portable Design Class Diagram illustrating Pure Domain Core, Swappable Adapters, Observable StateStore, and Presentation Boundaries.

### 4.3 Use Case Analysis and Behavioral Design

#### 4.3.1 Deep Dive: UC004 Compute GPA, CPA, Academic Warnings & SVG Charts
Figures 4.5 through 4.8 present the complete analysis and design suite for core `UC004`: Activity, Strict ECB VOPC (zero `Boundary -> Entity` links), numbered B-C-E Sequence, and Communication diagrams.

@fig diagrams/out/05-uc004-activity.png | Figure 4.5: UC004 Activity Diagram (input validation, filtering, weight resolution, fail threshold, retake dedup, warning FSM, and chart rendering).

@fig diagrams/out/06-uc004-ecb-vopc.png | Figure 4.6: UC004 Analysis Class (Strict ECB VOPC) enforcing strict Boundary-Control-Entity separation.

@fig diagrams/out/07-uc004-sequence.png | Figure 4.7: UC004 Sequence Diagram with numbered B-C-E interactions, Observer notification, and alt/loop fragments.

@fig diagrams/out/08-uc004-communication.png | Figure 4.8: UC004 Communication Diagram mirroring the sequence numbering.

#### 4.3.2 Acquisition/Backup (UC001 & UC003) and Target CPA Planner (UC010)

@fig diagrams/out/09-uc001-uc003-sequence.png | Figure 4.9: UC001 & UC003 Sequence Diagram — SPA extraction, lazy CSV catalog auto-fill, and XSS-sanitized JSON backup restore.

@fig diagrams/out/10-uc010-planner-sequence.png | Figure 4.10: UC010 Sequence Diagram — Target CPA feasibility calculation and greedy optimal retake ranking.

#### 4.3.3 Entity & Lifecycle State Machines

@fig diagrams/out/11-state-extension-lifecycle.png | Figure 4.11: Extension & Modal Lifecycle State Machine (handling asynchronous SPA DOM observation).

@fig diagrams/out/12-state-academic-warning.png | Figure 4.12: Academic Warning Finite State Machine (Levels 0–3, summer semester exemption, and `Y > 24` override).

@fig diagrams/out/13-state-course-scope.png | Figure 4.13: Course Calculation Scope State Machine (v3.0 CSV Auto-Fill, overrides, and course/semester exclusions).

## Chapter 5. Implementation and Deployment

### 5.1 Source Code Organization & Acyclic Load Order
The extension runs **zero-bundler** on Chromium Manifest V3 while enforcing a strict 4-layer acyclic dependency DAG (`manifest.json` `content_scripts[0].js`, Table 5.1). Every module in `src/domain/` exports via a lightweight UMD wrapper so identical code executes inside Chrome's Isolated World and inside automated tests.

| Load Order | Layer | Source Files (`src/`) | Responsibility & Dependency Rule |
| :---: | :--- | :--- | :--- |
| 1–4 | Bundled Libs | `libs/xlsx.full.min.js`, `jspdf.umd.min.js`, `jspdf.plugin.autotable.min.js`, `notosans-vn-font.js` | Offline PDF, table, Vietnamese font, and Excel engines (~1.46 MB). |
| 5–10 | **Domain (`I = 0.00`)** | `domain/constants.js`, `sanitizer.js`, `scoring.js`, `course-index.js`, `mi-engine.js`, `calculator.js` | Pure HUST regulations, RFC-4180 CSV + NFD index, warning FSM, Target CPA planner. **0 DOM/browser imports.** |
| 11–14 | **Infrastructure** | `infrastructure/storage-adapter.js`, `qldt-scraper.js`, `catalog-loader.js`, `export-adapter.js` | Ant Design DOM scraper, 4-tier storage adapters, lazy CSV loader, offline PDF/Excel facade. Depends **only on `domain/`**. |
| 15–16 | **Application** | `application/state-store.js`, `controllers.js` | Observable `StateStore.subscribe()` (eliminates v2.0 cycles) and UC001–UC010 use case controllers via DI. |
| 17–23 | **Presentation & Root** | `presentation/charts.js`, `calc-tab.js`, `lookup-tab.js`, `mi-tab.js`, `planner-tab.js`, `modal-shell.js`, `bootstrap.js` | Pure DOM/SVG views (`CSS.escape` safe, formal academic Vietnamese UI) and Composition Root (`MutationObserver`). |

### 5.2 Deployment Environment & Security Posture
- **Runtime Platform:** Any Chromium Manifest V3 desktop browser (Google Chrome, Microsoft Edge, Brave) across Windows, macOS, and Linux.
- **Least-Privilege Manifest (`manifest.json` v3.0.0):** Declares `"permissions": []`, restricts `"host_permissions"` exclusively to `https://qldt.hust.edu.vn/*`, injects scripts only at `https://qldt.hust.edu.vn/students/learn/personal-transcript*` on `document_idle`, and exposes only `data/hust_courses_final.csv` via `web_accessible_resources`.
- **Installation:** Load unpacked directly from the repository root (`HUST-GPA-CPA-Calculator-Extension/`) in `chrome://extensions` with Developer Mode enabled — zero build tools, zero servers, zero API keys.

## Chapter 6. Testing and Evaluation

### 6.1 Automated Test Suite Verification (32 / 32 PASS)
Unlike v2.0 (which had zero automated tests), v3.0 ships a dual-mode automated test harness (`test/domain.test.js`, `test/runner.html`, `test/run_tests.py`) runnable directly in **real Chromium V8 (`python test/run_tests.py`)** and in **Node.js (`node --test test/domain.test.js`)**. All **32 / 32 unit and Chrome DOM integration tests pass (`0` failures)**:
- **Numerical & HUST Policy Core (`T01`–`T08`):** IEEE-754 boundary rounding (`6.999999 -> 7.0 -> B`), full 9-band grade table, `< 3.0` failing component rule, `0-10` 100%-final exam exemption, Decision 3320 piecewise conversion, `[0..10]` step `0.5` validation, fractional weight parsing (`2.5-7.5`, `3.5-6.5`, `0-10`), and `0`-credit/`MIL*` filtering.
- **8,174-Course CSV Catalog & Auto-Fill (`T09`–`T12`):** RFC-4180 BOM/quoted CSV parsing, **100% weight mapping across all 8,174 real HUST courses (`unmapped = 0`)**, accent-insensitive Vietnamese search ranking, and proof that `MI1010` resolves to its true `3-7` CSV weight instead of v2.0's hardcoded `5-5`.
- **GPA/CPA, Academic Warning FSM & MI Engine (`T13`–`T18`, `T27`–`T28`):** Retake deduplication keeping max scale-4 attempt, 5-semester Academic Warning progression (`Level 0 -> 1 -> 3 -> Summer skip -> 2 -> 3 via Y > 24`), course/semester exclusion, grouped validation skipping hidden Letter-mode fields, MI component formula + negative `QT` clamp + `< 3` failure, zero-course empty scope safety, and formal academic notes.
- **Target CPA Planner (`T19`–`T22`):** Exact required GPA (`FEASIBLE`), unreachable-without-retake deficit & greedy minimal retake subset (`RETAKE_REQUIRED`), `F` debt-clearing tie-breaker, and `ALREADY_ACHIEVED`.
- **Security, Observable Store & End-to-End Chrome DOM Integration (`T23`–`T26`, `T29`–`T32`):** XSS neutralization (`escapeHtml`), whitelist sanitization stripping `<script>` while keeping valid fractional weights, filename sanitization, Ant Design DOM scraping (`QldtScraperAdapter`), Observable `StateStore` notifications with zero UI coupling, full 4-tab modal open -> CSV Auto-Fill -> Compute (`CPA = 3.375`) -> 2 SVG charts -> synced Planner -> Dark Mode toggle, and JSON v1/v2 roundtrip restore.

### 6.2 Chrome V8 Performance Benchmark Results
Executed directly inside Google Chrome 159 V8 (`python test/run_tests.py`) against the full real 8,174-course catalog and a synthetic 80-course / 8-semester graduation transcript (50 measured iterations):

| Benchmark Metric | Observed Result (Chrome V8) | NFR Target | Status |
|---|---:|---:|:---:|
| Automated Unit & DOM Integration Suite (`test/run_tests.py`) | **32 / 32 PASS** (`0` fail) | 100% PASS | **PASS** |
| Real HUST CSV Catalog Coverage (`data/hust_courses_final.csv`) | **8,174 / 8,174 (100%)** | `>= 99%` (NFR-06) | **PASS** |
| One-Time CSV Parse + `O(1)` Map + NFD Index Build | **20.7 ms** | `< 100 ms` (NFR-04) | **PASS** |
| Accent-Insensitive Catalog Search (50 queries, `p50 / p95`) | **0.5 ms / 1.2 ms** | `< 20 ms` (NFR-04) | **PASS** |
| 80-Course Calc + Warning FSM + Planner + SVG Chart (`p50 / p95`) | **0.4 ms / 0.7 ms** | `< 100 ms` (NFR-03) | **PASS** |
| Automatic CSV Weight Pre-Fill on 80-Course Transcript | **80 / 80 (100%)** | `>= 95%` (NFR-06) | **PASS** |

### 6.3 End-to-End Traceability Matrix

@include docs/traceability.md

### 6.4 Critical Evaluation, v2.0 -> v3.0 Evolution & Trade-Offs

| Dimension | v2.0.0 Baseline (Audit Findings) | v3.0.0 Re-Architecture (This Project) |
|---|---|---|
| **Architecture & Coupling** | 8 mixed-concern files in `content-src/`; **2 cyclic runtime dependencies** (`state -> ui`, `mi -> compute`). | **4-Layer Clean Acyclic Architecture** (`src/`); **`0` cycles**, `domain` Instability **`I = 0.00`**, Observer `StateStore`. |
| **Course Weight Accuracy** | Hardcoded `MI/SSH = 5-5` (**37.2% error** on 125/336 courses); missing `25-75`/`35-65`/`0-100` (**5.4%** of catalog). | Automatic `O(1)` CSV resolution + 12 weight options covering **100% (8,174/8,174)** of HUST courses. |
| **Academic Planning** | Descriptive GPA/CPA calculation only. | Added **UC010 Target CPA Planner & Greedy Optimal Retake Advisor** with `F` debt-clearing priority. |
| **Verification & Polish** | 0 automated tests; English/Vietnamese mixed table headers; informal slang notes in PDF; incomplete JSON backup. | **32/32 automated tests** + Chrome V8 benchmark; 100% formal Vietnamese UI/PDF/Excel; complete v2 JSON backup; `CSS.escape()` selector safety. |

- **Known Trade-Offs:** (1) Tight coupling to QLĐT's Ant Design DOM markup remains unavoidable for client-side scraping, but is strictly quarantined inside one 87-line adapter (`src/infrastructure/qldt-scraper.js`). (2) Bundling offline libraries increases package size to ~2 MB, which is a deliberate trade-off to guarantee zero-server privacy (`ADR-001`) and CSP resilience (`ADR-002`). (3) SheetJS Community Edition omits cell background fills in `.xlsx`, mitigated by explicit `"TRƯỢT"` status flags while PDF provides full red row highlighting.

## Chapter 7. Conclusion and Future Work

**HUST Study Assistant (v3.0)** demonstrates how disciplined System Analysis and Design transforms a practical student utility into a rigorously engineered, verifiable software system. By combining empirical data analysis of 8,174 official HUST courses, a **zero-cycle 4-layer Clean Architecture (`I = 0.00`)**, **17 synchronized PlantUML UML 2.5 diagrams**, **6 documented ADRs**, an actionable **Target CPA & Retake Advisor (`UC010`)**, and **32/32 passing automated tests** running in under `1 ms` on Chrome V8, the system delivers high academic accuracy while preserving 100% client-side student privacy.

Planned future enhancements include:
1. **Official Chrome Web Store & Edge Add-ons Publication:** One-click student installation with automatic updates whenever `qldt.hust.edu.vn` updates its DOM selectors or HUST revises curriculum catalogs.
2. **Graduation Curriculum & Elective Audit:** Cross-referencing completed course codes against SoICT/HUST major curriculum blueprints (core, elective, English, and capstone credit tracks).
3. **Resilient Multi-Strategy DOM Scraper:** Supporting fallback column-header matching alongside Ant Design CSS classes to withstand future QLĐT frontend migrations.

### References
1. Hanoi University of Science and Technology (HUST), *Undergraduate Training Regulations & Decision 3320/QĐ-ĐHBK-ĐTĐH on 4.0-to-10.0 Grade Scale Conversion*, Academic Affairs Office.
2. M. Richards and N. Ford, *Fundamentals of Software Architecture: An Engineering Approach*, O'Reilly Media, 2020 (Layered & Modular Architecture, Package Coupling Metrics).
3. P. Kruchten, "The 4+1 View Model of Architecture," *IEEE Software*, vol. 12, no. 6, pp. 42–50, Nov. 1995.
4. A. Dennis, B. Wixom, and D. Tegarden, *Systems Analysis and Design: An Object-Oriented Approach with UML*, 6th ed., Wiley, 2020.
5. Chrome for Developers, *Chrome Extensions Manifest V3 Documentation — Content Scripts, Isolated Worlds & CSP*, Google, 2025.
6. DucTapCodeDao, *HUST GPA/CPA Calculator Extension (v2.0.0 Baseline, MIT License)*, GitHub open-source reference repository.
