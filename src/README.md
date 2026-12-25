# `src/` — Clean 4-Layer Acyclic Architecture (v3.0.0)

Zero-bundler Manifest V3 content script suite organized into **4 strictly acyclic layers** (`0` cyclic dependencies, `domain` Instability `I = 0.00`).

## Layer & Load Order (Matches `manifest.json`)

| Order | Layer | Files | Dependencies | Instability (`I`) |
| :---: | :--- | :--- | :--- | :---: |
| 1 | `domain/` | `constants.js`, `sanitizer.js`, `scoring.js`, `course-index.js`, `mi-engine.js`, `calculator.js` | **None** (100% pure JS; UMD-exportable for Node.js & Chrome tests) | **0.00** |
| 2 | `infrastructure/` | `storage-adapter.js`, `qldt-scraper.js`, `catalog-loader.js`, `export-adapter.js` | `domain/` + Browser/MV3/Bundled Libs | 1.00 |
| 3 | `application/` | `state-store.js`, `controllers.js` | `domain/` + injected adapter interfaces (Observer pattern breaks `state -> ui` cycle) | 0.50 |
| 4 | `presentation/` | `charts.js`, `calc-tab.js`, `lookup-tab.js`, `mi-tab.js`, `planner-tab.js`, `modal-shell.js`, `bootstrap.js` | `application/` (Strict ECB: Boundary -> Control) | 1.00 |

## Key v3.0 Architectural Improvements over v2.0

1. **Eliminated Cyclic Dependencies:** Replaced `state.js -> ui.js` direct call with `StateStore.subscribe()` Observer notifications, and relocated `isValidScoreValue` into `domain/scoring.js` so `mi-engine.js` never calls upward into `compute-and-render.js`.
2. **CSV Auto-Fill Across All 8,174 HUST Courses:** `domain/course-index.js` builds an `O(1)` lookup `Map` and supports exact fractional weights (`2.5-7.5`, `3.5-6.5`, `0-10`), correcting the 37.2% MI/SSH misclassification and 5.4% missing fractional weight ratios of v2.0.
3. **Target CPA Planner & Retake Advisor (`UC010`):** Pure domain planner computes required average GPA over remaining credits and ranks retake courses by marginal CPA gain (`Delta CPA`), prioritizing `F` debt clearance on ties.
4. **Automated Verification:** Every pure domain module runs deterministically in both Node.js (`node --test test/domain.test.js`) and headless Chrome V8 (`python test/run_tests.py`).
