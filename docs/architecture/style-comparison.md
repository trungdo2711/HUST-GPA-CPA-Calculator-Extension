# Architecture Style Comparison (Section 4.1.1)

Following IT3120E architecture evaluation principles (Richards & Ford), four candidate architectures were scored (scale 1–5) against the dominant quality attributes for a student academic analytics tool operating on `qldt.hust.edu.vn`:

| Architecture Characteristic (Weight) | Cloud Web App (Client + Backend DB) | Userscript / Bookmarklet | Monolithic MV3 Extension (v2.0) | **4-Layer Clean MV3 Extension (v3.0)** |
|---|:---:|:---:|:---:|:---:|
| **Data Privacy & Zero-Server Trust (30%)** | 2 | 4 | 5 | **5** |
| **QLĐT Integration & CSP Safety (25%)** | 1 | 2 | 5 | **5** |
| **Maintainability & Testability (20%)** | 4 | 1 | 2 | **5** |
| **Offline Capability & Latency (15%)** | 2 | 3 | 5 | **5** |
| **Zero-Ops Cost & Simplicity (10%)** | 1 | 5 | 4 | **4** |
| **Weighted Score (/ 5.00)** | **2.05** | **2.85** | **4.30** | **4.90** |

### Rationale
- **Cloud Web App (2.05):** Requires students to upload or paste sensitive transcripts (or grant OAuth/session credentials) to an external server, incurs hosting cost, fails offline, and cannot overlay live `qldt.hust.edu.vn` pages seamlessly.
- **Userscript / Bookmarklet (2.85):** Blocked by QLĐT's Content Security Policy when fetching external PDF/Excel libraries and cannot bundle the 538 KB course CSV + 1.46 MB offline export libraries reliably.
- **Monolithic MV3 Extension v2.0 (4.30):** Achieves strong privacy and CSP safety, but mixes DOM rendering with domain calculation in 500+ line files and contains cyclic runtime calls (`state -> ui`, `mi -> compute`), preventing headless unit testing.
- **4-Layer Clean MV3 Extension v3.0 (4.90):** Retains 100% client-side privacy, zero hosting cost, and zero-bundler MV3 simplicity while isolating a **pure zero-DOM domain core (`I = 0.00`, 0 cycles)** testable in both Node.js and Chromium V8.
