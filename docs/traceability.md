# End-to-End Traceability Matrix

Traces real-world HUST student pain points and v2.0 architectural limitations through Requirements, ADRs, UML Diagrams, Clean 4-Layer Code Modules, and Automated Verification.

| Observed Problem / Requirement | UC & BR / NFR | ADR | UML Diagrams | Code Modules (`src/`) | Automated Proof |
|---|---|---|---|---|---|
| Delayed official GPA/CPA & manual weight entry across 50+ courses (37.2% MI/SSH error & 5.4% missing fractional weights in v2.0) | UC001, UC002, UC007; BR-01, BR-06, BR-07; NFR-04, NFR-06 | ADR-006 | `01`, `02b`, `09`, `13` | `domain/course-index.js`, `infrastructure/catalog-loader.js`, `infrastructure/qldt-scraper.js`, `presentation/calc-tab.js` | Tests `T07`–`T12`, `T29`, `T31` (8,174/8,174 mapped) |
| Floating-point grade drops, retake CPA double-counting & confusing probation rules | UC004, UC008; BR-02..05, BR-08..10; NFR-03, NFR-05 | ADR-004 | `05`–`08`, `12` | `domain/scoring.js`, `domain/calculator.js`, `domain/mi-engine.js`, `application/controllers.js` | Tests `T01`–`T06`, `T13`–`T18`, `T27` (`p95 = 0.7 ms`) |
| No guidance on achieving target honor tier (`3.20` / `3.60`) or selecting best courses to retake | UC010; BR-11; NFR-03 | ADR-003, ADR-004 | `01`, `10` | `domain/calculator.js` (`planTargetCpa`), `presentation/planner-tab.js` | Tests `T19`–`T22`, `T31` |
| Student transcript privacy risk & QLĐT CSP blocking external CDN libraries | UC001, UC005, UC006; BR-12, BR-15; NFR-01, NFR-02, NFR-08 | ADR-001, ADR-002 | `15`, `16` | `manifest.json` (`permissions: []`), `infrastructure/export-adapter.js`, `libs/*` | Manifest audit, Test `T28`, `T31` |
| Data loss on SPA reload, cross-device planning & XSS risk from imported JSON | UC003, UC009; BR-13, BR-14; NFR-01, NFR-07 | ADR-005 | `09`, `11` | `domain/sanitizer.js`, `infrastructure/storage-adapter.js`, `application/state-store.js` | Tests `T23`–`T26`, `T30`, `T32` |
| v2.0 mixed-layer files & hidden cyclic dependencies (`state -> ui`, `mi -> compute`) blocking unit tests | All UCs; NFR-09, NFR-10 | ADR-003 | `04`, `14`, `15` | Clean 4-layer `src/{domain,infrastructure,application,presentation}` + `test/` | `32/32 PASS` in Chrome V8 (`0` cyclic deps, `domain I = 0.00`) |
