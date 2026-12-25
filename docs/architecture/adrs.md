# Architecture Decision Records (ADR-001 to ADR-006)

## ADR-001 — Zero-Backend Client-Side Manifest V3 Architecture
- **Context:** Student transcripts contain personally identifiable academic records (`fullName`, `studentId`, course grades, probation status). Running a backend server introduces privacy liability, hosting costs, and deployment friction.
- **Decision:** Execute 100% of scraping, calculation, catalog lookup, CPA planning, and PDF/Excel generation inside the Chrome/Edge Manifest V3 Isolated World with `permissions: []` and `host_permissions` restricted solely to `https://qldt.hust.edu.vn/*`.
- **Trade-offs:** No cross-device cloud sync (mitigated by versioned portable JSON backup/restore in `UC003`).

## ADR-002 — Bundled Offline Libraries & Assets for CSP Resilience
- **Context:** `qldt.hust.edu.vn` enforces Content Security Policy headers that block injecting external CDN scripts or loading remote fonts into the page context.
- **Decision:** Bundle `jsPDF v4.2.1` (411 KB), `jsPDF-AutoTable v5.0.8` (32 KB), Base64 Vietnamese `NotoSansVN` (153 KB), `SheetJS` (861 KB), and `data/hust_courses_final.csv` (538 KB) locally inside the extension package (~2.0 MB total).
- **Trade-offs:** Slightly larger extension package size (~2 MB), rewarded by zero network latency, full offline operation once the transcript loads, and zero third-party availability risk.

## ADR-003 — Clean 4-Layer Acyclic Architecture with Observable State Store (v3.0 Refactor)
- **Context:** Auditing v2.0 revealed mixed-concern files (`compute-and-render.js` combined DOM queries, validation, math, warning FSM, and SVG charts) and two hidden cyclic dependencies (`state.js -> ui.js` via `refreshSemesterSummaries`, and `mi-calculator.js -> compute-and-render.js` via `isValidScoreValue`), blocking automated testing.
- **Decision:**
  1. Partition all source code into **4 strictly acyclic layers** (`domain` → `infrastructure` → `application` → `presentation`, wired by `bootstrap.js`) loaded in exact DAG order via `manifest.json`.
  2. Export all 6 `domain/` modules via lightweight UMD shims so the exact same code runs zero-bundler in Chrome MV3 and directly under `node --test` / Chromium V8 tests (`I = 0.00`, `0` DOM imports).
  3. Replace direct `state -> ui` calls with an **Observer `StateStore.subscribe()`** mechanism, and move `isValidScoreValue()` into `domain/scoring.js`.
- **Trade-offs:** Increases file count from 8 to 19 focused modules, dramatically improving testability (`32/32` automated tests), readability, and maintainability.

## ADR-004 — IEEE-754 Safe Rounding, Academic Warning FSM & Greedy CPA Retake Advisor
- **Context:** Binary floating-point arithmetic (`0.3 * 7.0 + 0.7 * 7.0`) can drift below exact grade thresholds (`6.999999`), causing false letter downgrades. HUST probation rules combine per-term debt `X`, cumulative debt `Y`, prior level, summer term exemptions, and `Y > 24` overrides.
- **Decision:** Pre-round raw weighted averages via `Math.round(v * 1e6) / 1e6` before half-up `0.1` rounding; formalize probation transitions as a pure deterministic Finite State Machine (`calculateAcademicWarnings`); and implement `UC010` (`planTargetCpa`) using exact credit-point algebra plus greedy retake ranking by marginal CPA gain (`Delta CPA`) with `F` debt-clearing tie-breaking.
- **Trade-offs:** Pure deterministic domain logic yields `0.4 ms` p50 execution across 80-course transcripts with 100% unit test verifiability.

## ADR-005 — Four-Tier Client Persistence & Whitelist Input Sanitization
- **Context:** Different pieces of user data have distinct lifetimes: DOM transcripts live per modal open, planning inputs must survive F5 reloads, theme preference must survive browser restarts, and long-term configurations must be portable across devices.
- **Decision:** Separate persistence into 4 explicit tiers behind `storage-adapter.js`: (1) In-memory `StateStore` (`lastReport`, cached `CourseCatalog`), (2) `sessionStorage` (`hustGpaState_v1`), (3) `localStorage` (`hustGpaDarkMode`), and (4) versioned JSON files (`version: 2`, backward-compatible with v1). Guard all deserialized inputs through strict whitelist sanitizers (`domain/sanitizer.js`) and HTML-escape all DOM output (`escapeHtml`).
- **Trade-offs:** Relies on browser Web Storage availability; all storage operations wrap in `try/catch` to degrade safely in private browsing modes.

## ADR-006 — Pre-Normalized Unicode NFD Catalog Index & Automatic CSV Weight Resolution
- **Context:** Quantitative audit of `data/hust_courses_final.csv` (8,174 courses, 0 duplicate codes) showed that v2.0's hardcoded `MI/SSH = 5-5` rule misclassified **125 of 336 MI/SSH courses (37.2%)** (e.g., `MI1010`, `MI1030`, `SSH1010` are actually `3-7`), and v2.0's `1-9..9-1` dropdown omitted **439 fractional-weight courses (5.4%)** (`25-75`: 430; `35-65`: 9) plus `0-100` (278).
- **Decision:** Lazy-load the CSV once via Promise memoization (`catalog-loader.js`), build both an `O(1)` `Map<courseCode, CatalogCourse>` for instant automatic weight pre-filling and a pre-normalized Unicode NFD array for accent-insensitive search (`course-index.js`), and extend `WEIGHT_OPTIONS` to include `0-10`, `2.5-7.5`, and `3.5-6.5` (reaching **100% coverage of all 8,174 courses**).
- **Trade-offs:** One-time `~20 ms` parse/index cost on first modal open; subsequent lookups take `< 0.01 ms` (`O(1)`) and full-catalog searches complete in `0.5 ms` p50.
