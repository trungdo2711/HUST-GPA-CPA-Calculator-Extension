# HUST Study Assistant (v3.0) — Defense Rehearsal & Anticipated Instructor Q&A

Prepare clear, evidence-backed answers to key architectural and grading questions during defense.

## 1. Architecture, Scope & Trade-Offs
1. **"Why build a Zero-Backend Browser Extension instead of a Web App with a database?"**
   - *Answer:* Our weighted Architecture Style Matrix (Section 4.1.1, **4.90 vs. 2.05**) shows that a Cloud Web App requires students to send sensitive grade transcripts or QLĐT credentials to a third-party server, incurs hosting/maintenance costs, and cannot overlay `qldt.hust.edu.vn` natively. Our Manifest V3 extension declares `"permissions": []`, runs 100% locally in Chrome's Isolated World, works offline after page load, and supports portable versioned JSON backup (`UC003`) for cross-device use.
2. **"This builds on an open-source v2.0 MIT repository — what is your team's concrete engineering contribution?"**
   - *Answer:* We conducted a systematic architectural and empirical audit of v2.0 and engineered **v3.0** across four concrete pillars:
     1. **4-Layer Clean Architecture Refactor (`ADR-003`):** Eliminated mixed-layer 580-line files and **2 hidden cyclic dependencies** (`state -> ui`, `mi -> compute`), achieving **`domain` Instability `I = 0.00`** and **`0` cyclic dependencies**.
     2. **Empirical 8,174-Course CSV Audit & 100% Auto-Fill (`ADR-006`):** Proved v2.0 misclassified **37.2% of `MI`/`SSH` courses (125/336)** and lacked fractional weights (`25-75`: 430; `35-65`: 9; `0-100`: 278). v3.0 resolves exact weights in `O(1)` across **8,174/8,174 (100%)** courses.
     3. **New Decision-Support Feature (`UC010`):** Added a **Target CPA Planner & Greedy Optimal Retake Advisor** computing exact required future GPA and ranking retakes by marginal CPA gain (`Delta CPA`) with `F` debt-clearing tie-breaking.
     4. **Full Verification Suite & UML 2.5 Artifacts:** Built **32/32 automated unit & Chrome DOM integration tests**, real V8 latency benchmarks (`0.4 ms` p50), and **17 PlantUML UML 2.5 diagrams** adhering strictly to ECB and IT3120E conceptual modeling rules.
3. **"Why not use Webpack/Vite/TypeScript instead of zero-bundler scripts?"**
   - *Answer:* Zero-bundler MV3 scripts load directly via `Load unpacked` with zero build toolchain, simplify peer inspection, and still support dual-mode automated testing (`node --test` and Chromium V8) via clean 8-line UMD shims on all 6 `src/domain/` modules.

## 2. Domain Accuracy, Algorithms & Security
4. **"How do you prevent floating-point rounding bugs at HUST grade boundaries?"**
   - *Answer:* In binary IEEE-754, `0.3 * 7.0 + 0.7 * 7.0` can drift to `6.999999999999999`, falsely dropping a `B (3.0)` to `C+ (2.5)`. `scoring.roundHalfUp()` pre-rounds to `1e-6` (`Math.round(v * 1e6) / 1e6`) before applying half-up `0.1` rounding (`Math.floor(v * 10 + 0.5 + 1e-9) / 10`), verified by Test `T01`.
5. **"How does the Target CPA Retake Advisor guarantee optimal retake recommendations?"**
   - *Answer:* Because HUST CPA deduplicates retakes (keeping only the highest attempt without adding denominator credits), retaking course `m` increases the numerator by `DeltaP_m = (s_target - s_cur) * c_m` with a fixed denominator `C_cur + C_rem`. Sorting descending by `DeltaP_m` is mathematically optimal for minimizing the number of retaken courses needed to close `pointDeficit`, and tie-breaking by `clearsDebt` (`F` first) simultaneously reduces Academic Warning debt `Y` (`Tests T19–T22`).
6. **"What if `qldt.hust.edu.vn` changes its HTML layout?"**
   - *Answer:* Every Ant Design selector (`tbody.ant-table-tbody`, `ant-table-row-level-0/1`, `.score-map-item-key`) is isolated inside a single 87-line adapter (`src/infrastructure/qldt-scraper.js`). Domain logic, controllers, and UI tabs require zero changes.
7. **"How do you defend against XSS from DOM text or tampered JSON backup files?"**
   - *Answer:* Every DOM-interpolated string passes through `sanitizer.escapeHtml()`, every dynamic CSS selector uses `CSS.escape()`, and imported JSON files pass through strict allow-list sanitizers (`sanitizeCourseInputs`, `sanitizeMiCalcInputs`, `sanitizePlannerInputs`) verified by Tests `T23–T25` and `T32`.
