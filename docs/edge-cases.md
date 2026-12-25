# Edge Case Catalog (E01 to E20)

Every edge case is traced to its Use Case, Business Rule / ADR, implementation module, and automated verification test.

| ID | Category | Edge Scenario | Handling Mechanism | Proof |
|---|---|---|---|---|
| **E01** | Numerical | IEEE-754 float drift at grade boundary (`0.3*7 + 0.7*7 = 6.999999...`) | Pre-round `Math.round(v*1e6)/1e6` before half-up `0.1` rounding | Test `T01` |
| **E02** | Grading | `QT < 3` or `CK < 3` with high average vs. `0-10` (100% final) course with no `QT` | Fail threshold `< 3.0` applies only to active weighted components (`wQt > 0`) | Tests `T03`, `T04` |
| **E03** | Filtering | 0-credit courses (`PE*`) and `MIL*` courses (even if non-zero credits) | `isCourseEligible()` filters `Credit <= 0` and `/^MIL/i`; `checkMIorSSH` excludes `MIL` | Tests `T08`, `T31` |
| **E04** | SPA Lifecycle | React/Ant Design transcript loads asynchronously after `document_idle` | `MutationObserver` watches `document.body`, mounts FAB once found, disconnects | `bootstrap.js`, Test `T31` |
| **E05** | Validation | Invalid hypothetical scores (`8.3`, `-1`, `11`) vs. hidden invalid input in Letter mode | `validateCourseInputs()` checks only active inputs and aggregates one clear alert | Test `T16` |
| **E06** | Catalog Weights | Non-tenth official HUST weights (`0.25-0.75`: 430 courses; `0.35-6.5`: 9; `0-1`: 278) | Extended `WEIGHT_OPTIONS` (`2.5-7.5`, `3.5-6.5`, `0-10`) covers 100% of 8,174 courses | Tests `T07`, `T10` |
| **E07** | MI/SSH Accuracy | 125 of 336 `MI`/`SSH` courses (37.2%) are actually `3-7` (`MI1010`), not `5-5` | CSV `O(1)` lookup takes precedence over `MI/SSH 5-5` fallback | Test `T12` |
| **E08** | Retakes | Same course taken in 2+ semesters (e.g., `D` in `20231`, `A` in `20241`) | Attempt ID `${rowKey}__${courseCode}` separates term GPA; CPA keeps max `score4` | Test `T13` |
| **E09** | Academic Warning | Summer semester (`20233`) passing retakes reduces debt `Y` without changing level | `/3$/` detects summer term; updates `Y` while holding `newLevel = oldLevel` | Test `T14` |
| **E10** | Academic Warning | Student at Level 3 drops to Level 2 when `Y <= 24`, then forced to Level 3 if `Y > 24` | `Y > 24` high-priority override checked last for every regular semester | Test `T14` |
| **E11** | MI Engine | Negative raw process score (`CC = -2`, rest `0`) or invalid CK (`8.3`) | `QT` clamped via `Math.max(0, roundHalfStep(raw))`; invalid CK highlights red border | Tests `T17`, `T18` |
| **E12** | CPA Planner | Target CPA mathematically unreachable via remaining new credits alone (`reqGPA > 4.0`) | Reports `RETAKE_REQUIRED`, exact `pointDeficit`, and minimal greedy retake subset | Test `T20` |
| **E13** | CPA Planner | Two retake candidates offer equal CPA point gain, one is failing `F` | Tie-breaker ranks `clearsDebt === true` (`F`) first to reduce warning debt `Y` | Test `T21` |
| **E14** | Empty Scope | Student excludes all courses or all semesters | Returns clean `cpa = 0.00`, `totalCredit_CPA = 0`, `Level 0` with zero `NaN` | Test `T27` |
| **E15** | Security / XSS | Malicious `<script>` or HTML tags inside DOM course titles or imported JSON | `escapeHtml()` on all interpolated output; `sanitizeCourseInputs()` whitelist filter | Tests `T23`, `T24`, `T32` |
| **E16** | Backup Import | Importing v1 backup file or importing backup belonging to a different `studentId` | Accepts v1 and v2 schemas seamlessly; displays `confirm()` dialog on MSSV mismatch | Test `T32` |
| **E17** | Selector Safety | Special characters in `data-row-key` or course codes during DOM query | `CSS.escape()` applied to all dynamic attribute selectors in `calc-tab.js` | `calc-tab.js` |
| **E18** | Dark Mode PDF | Exporting PDF while Dark Mode is enabled | `exportAdapter` explicitly forces `darkMode = false`, `staticLabels = true` for PDF charts | `export-adapter.js` |
| **E19** | CSV Fault | CSV fetch fails temporarily or contains UTF-8 BOM / quoted commas | RFC-4180 parser strips BOM; failed promise resets `loadPromise = null` for retry; Calc tab degrades gracefully | Test `T09`, `catalog-loader.js` |
| **E20** | Storage Quota | Browser private mode blocks `sessionStorage` or `localStorage` | All Web Storage reads/writes wrapped in `try/catch` with safe in-memory fallback | `storage-adapter.js` |
