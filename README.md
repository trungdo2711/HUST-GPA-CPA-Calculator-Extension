# HUST Study Assistant (v3.0.0)

**Course:** IT3120E — System Analysis & Design (School of ICT, Hanoi University of Science and Technology)  
**Architecture:** Zero-Backend 4-Layer Clean Architecture (Chrome / Edge Manifest V3)  
**License:** MIT (built upon the open-source MIT v2.0.0 baseline by `DucTapCodeDao`, re-architected and extended to v3.0.0)

---

## Key Capabilities & v3.0 Architectural Upgrades

- **Clean 4-Layer Acyclic Architecture (`src/`):** Refactored from v2.0's tightly coupled global namespace (`content-src/`) into **4 strictly acyclic layers** (`domain/`, `infrastructure/`, `application/`, `presentation/`) with **0 cyclic dependencies** and pure-JS domain Instability **`I = 0.00`**.
- **Automatic QT–CK Weight Lookup Across All 8,174 HUST Courses (`BR-07`):** Resolves official HUST course weights in `O(1)` from `data/hust_courses_final.csv` — eliminating the **37.2% MI/SSH weight misclassification** (125/336 courses) and adding full support for fractional weights (`2.5-7.5`, `3.5-6.5`, `0-10`) covering **100% of all 8,174 cataloged courses**.
- **Target CPA Planner & Optimal Retake Advisor (`UC010`):** Computes exact required GPA across remaining credits, maximum achievable CPA, and ranks retake candidates by marginal CPA gain (`Delta CPA`), prioritizing failing (`F`) courses on ties to also clear academic warning debt (`Y`).
- **Academic Regulation Accuracy:** IEEE-754 safe half-up rounding, HUST failing threshold (`QT < 3` or `CK < 3 => F`), retake deduplication (best scale-4 attempt), Decision 3320 piecewise scale-4 → scale-10 conversion, and full Academic Warning Finite State Machine (Levels 0–3, summer semester exemption, `Y > 24` override).
- **100% Privacy-Preserving & Offline Capable:** `permissions: []`, zero external servers, bundled offline `jsPDF v4.2.1` + `AutoTable v5.0.8` + `NotoSansVN` + `SheetJS`, XSS output encoding (`escapeHtml`) and whitelist JSON sanitization (`sanitizeCourseInputs`).
- **Automated Verification (`32/32 PASS`):** Dual-mode unit & Chrome DOM integration suite runnable via `python test/run_tests.py` (Chromium V8) or `node --test test/domain.test.js`.

---

## Repository Structure

| Path | Description |
|---|---|
| `manifest.json`, `style.css`, `src/` | Manifest V3 extension (4-layer `domain/`, `infrastructure/`, `application/`, `presentation/`) |
| `data/hust_courses_final.csv` | Official 8,174-course HUST catalog (`course_code`, `credits`, `QTweight`, `CKweight`) |
| `libs/` | Bundled offline libraries (`jsPDF`, `AutoTable`, `NotoSansVN`, `SheetJS`) |
| `test/` | 32 automated unit & DOM integration tests + V8 performance benchmark (`test/run_tests.py`) |
| `docs/` | English IT3120E specifications: [Glossary](docs/glossary.md), [Use Cases](docs/use-cases.md), [Business Rules](docs/business-rules.md), [NFRs](docs/nfr.md), [Edge Cases](docs/edge-cases.md), [Traceability](docs/traceability.md), and [Architecture / ADRs](docs/architecture/adrs.md) |
| `diagrams/` | 16 synchronized PlantUML UML 2.5 diagrams (`*.puml` + rendered `out/*.png` + `review.html`) |
| `report/` | English IT3120E Academic Report ([HUST_Study_Assistant_Report.tex](report/HUST_Study_Assistant_Report.tex) → [HUST_Study_Assistant_Report.pdf](report/build/HUST_Study_Assistant_Report.pdf)) & 16-slide HUST Presentation Deck ([HUST_Study_Assistant_Slides.tex](report/slides/HUST_Study_Assistant_Slides.tex) → [HUST_Study_Assistant_Slides.pdf](report/slides/HUST_Study_Assistant_Slides.pdf)) |

---

## Quick Start

### 1. Load Extension in Chrome / Edge (Manifest V3)
1. Open `chrome://extensions` (or `edge://extensions`) and enable **Developer mode**.
2. Click **Load unpacked** and select this repository root (`HUST-GPA-CPA-Calculator-Extension/`).
3. Visit `https://qldt.hust.edu.vn/students/learn/personal-transcript*` (**Học tập → Xem điểm → Điểm chi tiết**) and click **🎓 HUST Study Assistant**.

### 2. Run All 32 Automated Tests & Benchmark
```bash
# Run in Chromium V8 (unit tests + Ant Design DOM integration + 8,174-course benchmark)
python test/run_tests.py

# Or run pure domain unit tests in Node.js (v18+)
node --test test/domain.test.js
```

### 3. Rebuild Diagrams, Report PDF & Slides PDF
```bash
python report/build_report.py
python report/slides/build_slides.py
```
