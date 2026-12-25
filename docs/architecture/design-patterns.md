# Design Techniques, Layered Patterns & Package Coupling Metrics (Section 4.2)

## 1. Layered Design Patterns Applied

Following the IT3120E design specification, patterns are organized cleanly across all three technical tiers:

### A. Interface & Presentation Layer Patterns
- **Strict ECB (Entity–Control–Boundary) Separation:** Presentation views (`calc-tab.js`, `lookup-tab.js`, `mi-tab.js`, `planner-tab.js`, `modal-shell.js`) communicate exclusively with Application Controllers and subscribe to `StateStore`; views never query `sessionStorage`, `localStorage`, or raw `QldtScraperAdapter` directly.
- **Observer Pattern (DOM & Reactive State):** `bootstrap.js` uses `MutationObserver` to detect asynchronous React/Ant Design table rendering on `qldt.hust.edu.vn` and immediately disconnects once mounted; `StateStore.subscribe()` notifies subscribed UI views on input, report, backup, or theme changes, eliminating the v2.0 `state -> ui` cycle.
- **Multi-Tab Modal Composite & CSS Theme Switching:** Consolidates 4 tools (`calc`, `lookup`, `mi`, `planner`) inside a single overlay modal (`#hust-gpa-modal`) toggled via `data-tab`, with root class `.hgm-dark` switching both CSS rules and dynamic SVG chart palettes.
- **Security-by-Design Boundary Encoding:** Every string originating from the host DOM or imported files passes through `sanitizer.escapeHtml()`, and every dynamic attribute selector uses `CSS.escape()`.

### B. Integration & Local Service Layer Patterns
- **DOM Adapter Pattern (`qldt-scraper.js`):** Encapsulates all Ant Design selectors (`tbody.ant-table-tbody`, `ant-table-row-level-0/1`, `.score-map-item-key`) behind a stable adapter interface so future QLĐT layout updates require editing only one file.
- **Lazy-Loading Singleton & Promise Memoization (`catalog-loader.js`):** Fetches `data/hust_courses_final.csv` once on demand, deduplicating concurrent calls via cached `loadPromise` and resetting on error for safe retry.
- **Offline Facade & Async Pipeline Pattern (`export-adapter.js`):** Hides `jsPDF`, `AutoTable`, `NotoSansVN` VFS font loading, and `SheetJS` workbook construction behind `exportToPDF()` and `exportToExcel()`, converting both Light-mode SVG charts to `2x` PNGs in parallel via `Promise.all()`.

### C. Persistence & Domain State Patterns
- **Four-Tier Client Storage Adapter (`storage-adapter.js`):** Unifies In-Memory Store, `sessionStorage`, `localStorage`, and versioned JSON File I/O (`version: 2`, backward-compatible with v1) behind injectable storage adapters for deterministic testing.
- **Whitelist Sanitizer Pattern (`domain/sanitizer.js`):** Validates every loaded field against frozen allow-lists (`WEIGHT_OPTIONS`, `LETTER_OPTIONS`, finite numeric bounds) before hydrating application state.
- **Finite State Machine Pattern (`domain/calculator.js`):** Enforces legal HUST Academic Warning transitions (`Level0`–`Level3`, summer term exemptions, `Y > 24` priority override) as a pure deterministic reducer.

---

## 2. Logical Package Coupling Metrics (Robert C. Martin)

Verified 1-to-1 against the Acyclic Package Diagram (`diagrams/04-package-overview.puml`):

| Package | Ca (Afferent) | Ce (Efferent) | Instability `I = Ce/(Ca+Ce)` | Assessment |
|---|:---:|:---:|:---:|---|
| `domain.constants` | 5 | 0 | **0.00** | Maximally stable immutable HUST policy constants; 0 outward dependencies. |
| `domain` (core package) | 3 | 0 | **0.00** | Used by `application`, `infrastructure`, and `test`; 0 browser/DOM imports. |
| `infrastructure` (4 adapters) | 1 | 1 | **0.50** | Wired by `bootstrap`; depends solely on `domain` (+ browser APIs). |
| `application` (`store`, `controllers`) | 2 | 1 | **0.33** | Used by `presentation` and `bootstrap`; depends only on `domain` (adapters injected via DI). |
| `presentation` (6 UI modules) | 1 | 1 | **0.50** | Mounted by `bootstrap`; depends strictly on `application` (Strict ECB). |
| `bootstrap` (Composition Root) | 0 | 3 | **1.00** | Top-level entry wiring `infrastructure`, `application`, and `presentation`. |

**Cyclic Dependencies:** **0** (reduced from 2 hidden runtime cycles in v2.0 to a strictly acyclic DAG in v3.0).
