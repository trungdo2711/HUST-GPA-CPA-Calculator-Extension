# Non-Functional Requirements (NFR-01 to NFR-10, FURPS+)

| ID | Category | Requirement & Measurable Target | Verification Evidence (v3.0) |
|---|---|---|---|
| **NFR-01** | Security & Privacy | Zero external network transmission of student transcripts; `permissions: []`; neutralize XSS in DOM and imported JSON. | `manifest.json` inspection; Tests `T23`, `T24`, `T25`, `T32` (`PASS`). |
| **NFR-02** | CSP Compliance | Operate reliably under strict `qldt.hust.edu.vn` Content Security Policy with zero CDN script loads. | 100% bundled offline assets in `libs/` & `data/`; MV3 Isolated World. |
| **NFR-03** | Calculation Latency | Compute GPA, CPA, warnings, Target CPA plan, and SVG charts for an 80-course transcript in `< 100 ms`. | Chrome V8 benchmark: **`p50 = 0.4 ms`**, **`p95 = 0.7 ms`** (140x under target). |
| **NFR-04** | Catalog Search Speed | Parse and index 8,174 HUST courses in `< 100 ms`; return ranked accent-insensitive search results in `< 20 ms`. | Chrome V8 benchmark: parse & index **`20.7 ms`**; 50 queries **`p50 = 0.5 ms`**, **`p95 = 1.2 ms`**. |
| **NFR-05** | Numerical Accuracy | Eliminate IEEE-754 boundary drops (e.g., `6.999999` -> `7.0`) and match HUST QĐ 3320 / warning formulas to `1e-4`. | Tests `T01`–`T05`, `T13`, `T14`, `T17`, `T19` (`PASS`). |
| **NFR-06** | Auto-Fill Coverage | Automatically resolve exact official QT–CK weights for `>= 99%` of courses listed in HUST's 8,174-course catalog. | Test `T10` & benchmark: **8,174 / 8,174 (100%)** catalog coverage; **80/80 (100%)** transcript auto-fill. |
| **NFR-07** | Reliability & State Persistence | Preserve user configurations across page reloads (`sessionStorage`), preserve Dark Mode across browser restarts (`localStorage`), and degrade gracefully if storage or CSV fetch fails. | Tests `T27`, `T30`, `T32`; `try/catch` guards in `storage-adapter.js` & `controllers.js`. |
| **NFR-08** | Usability & Export Fidelity | Formal academic Vietnamese labels throughout UI/PDF/Excel; 4-tab modal (`<= 92vw`/`88vh`) with Dark Mode; diacritic-safe Vietnamese PDF (`NotoSansVN`) and numeric 3-sheet `.xlsx`. | Test `T28`, `T31`; `export-adapter.js` (`NotoSansVN` VFS, Light-mode 2x PNG charts). |
| **NFR-09** | Portability & Compatibility | Run zero-bundler on Chromium Manifest V3 browsers (Chrome, Edge, Brave) across Windows/macOS/Linux; pure domain runs identically on Node.js (`--test`) and browser V8. | Dual-mode UMD modules in `src/domain/`; verified in Chrome 159 V8 (`32/32 PASS`). |
| **NFR-10** | Maintainability & Acyclicity | Strict 4-layer architecture with **0 cyclic package dependencies** and `domain` Instability **`I = 0.00`**. | Package Diagram `04-package-overview.puml` & Coupling Metrics Table (`0` cycles). |
