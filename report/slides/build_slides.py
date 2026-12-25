#!/usr/bin/env python3
"""
Pure-Python 16:9 HUST-Blue Slide Deck Builder -> Headless Chrome PDF
Mirrors HUST_Study_Assistant_Slides.tex using official HUST 16:9 Blue theme assets,
with calibrated bottom safe-zone so content NEVER overlaps the HUST footer logo.
"""

import os
import subprocess
import tempfile
from pathlib import Path

SLIDES_DIR = Path(__file__).resolve().parent
OUT_HTML = SLIDES_DIR / "HUST_Study_Assistant_Slides.html"
OUT_PDF = SLIDES_DIR / "HUST_Study_Assistant_Slides.pdf"

CHROME_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
]


def find_browser() -> str:
    for p in CHROME_CANDIDATES:
        if os.path.exists(p):
            return p
    raise RuntimeError("No Chromium/Chrome/Edge browser found for Slides PDF compilation.")


def slide(num: int, title: str, body: str) -> str:
    return f"""
    <section class="slide content-slide">
      <div class="slide-header">{title}</div>
      <div class="slide-body">{body}</div>
      <div class="slide-num">{num}</div>
    </section>"""


SLIDES_HTML = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>HUST Study Assistant v3.0 — IT3120E Presentation Slides</title>
  <style>
    @page {{
      size: 254mm 142.875mm;
      margin: 0;
    }}
    * {{ box-sizing: border-box; }}
    html, body {{
      margin: 0;
      padding: 0;
      font-family: "Segoe UI", "DejaVu Sans", Arial, sans-serif;
      color: #222933;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}
    .slide {{
      position: relative;
      width: 254mm;
      height: 142.875mm;
      overflow: hidden;
      page-break-after: always;
      break-after: page;
      background-size: 100% 100%;
      background-repeat: no-repeat;
    }}
    .slide:last-child {{ page-break-after: auto; break-after: auto; }}
    .title-slide {{
      background-image: url("images/hust-blue-169-title.png");
      padding: 40mm 85mm 24mm 18mm;
    }}
    .title-slide h1 {{
      margin: 0 0 6mm;
      font-size: 27pt;
      line-height: 1.15;
      color: #005B96;
      letter-spacing: 0.2pt;
    }}
    .title-slide .subtitle {{
      font-size: 12.5pt;
      font-weight: 600;
      color: #1E293B;
      margin-bottom: 8mm;
    }}
    .title-slide .meta-label {{
      font-size: 12pt;
      font-weight: 700;
      color: #005B96;
      margin-bottom: 2.5mm;
    }}
    .title-slide .meta-text {{
      font-size: 11pt;
      color: #1E293B;
      margin-bottom: 2mm;
    }}
    .title-slide .inst {{
      font-size: 11pt;
      font-weight: 700;
      color: #005B96;
      margin-top: 3mm;
    }}
    .content-slide {{
      background-image: url("images/hust-blue-169-content-hust-full.png");
    }}
    .slide-header {{
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 14.5mm;
      padding: 0 12mm;
      display: flex;
      align-items: center;
      font-size: 16.5pt;
      font-weight: 700;
      color: #ffffff;
    }}
    /* Bottom padding 18mm guarantees ZERO overlap with official HUST footer logo! */
    .slide-body {{
      position: absolute;
      top: 17.5mm;
      left: 11mm;
      right: 11mm;
      bottom: 18mm;
      overflow: hidden;
      font-size: 9.5pt;
      line-height: 1.38;
    }}
    .slide-num {{
      position: absolute;
      bottom: 3.2mm;
      right: 7mm;
      font-size: 11pt;
      font-weight: 700;
      color: #005B96;
    }}
    .end-slide {{
      background-image: url("images/hust-blue-169-end-empty.png");
      padding: 20mm 16mm 18mm 102mm;
    }}
    .end-slide h1 {{
      margin: 0 0 8mm;
      font-size: 28pt;
      color: #005B96;
    }}
    .end-slide .end-title {{ font-size: 13.5pt; font-weight: 700; color: #0F172A; margin-bottom: 3mm; }}
    .end-slide .end-sub {{ font-size: 10.5pt; color: #334155; margin-bottom: 2mm; }}
    .end-slide .end-deliv {{ margin-top: 10mm; font-size: 9.5pt; color: #475569; line-height: 1.5; }}

    .grid-2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; height: 100%; }}
    .grid-45-55 {{ display: grid; grid-template-columns: 44% 54%; gap: 2%; height: 100%; }}
    .grid-48-52 {{ display: grid; grid-template-columns: 47% 51%; gap: 2%; height: 100%; }}
    .grid-52-48 {{ display: grid; grid-template-columns: 51% 47%; gap: 2%; height: 100%; }}
    .grid-3 {{ display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4mm; }}
    .box {{
      border-radius: 5pt;
      overflow: hidden;
      border: 0.6pt solid #D8DEE6;
      background: #F0F6FA;
      margin-bottom: 3.5mm;
    }}
    .box-title {{
      background: #005B96;
      color: #fff;
      font-size: 9.5pt;
      font-weight: 700;
      padding: 2.2mm 3.5mm;
    }}
    .box-body {{ padding: 2.5mm 3.5mm; font-size: 8.8pt; line-height: 1.36; }}
    ul, ol {{ margin: 1.5mm 0 2mm 4.5mm; padding: 0; }}
    li {{ margin-bottom: 1.3mm; }}
    .alert {{ color: #005B96; font-weight: 700; }}
    .pass {{ color: #166534; font-weight: 700; }}
    code {{
      font-family: Consolas, "DejaVu Sans Mono", monospace;
      font-size: 8.2pt;
      background: #E2EEF6;
      padding: 0.4pt 2.5pt;
      border-radius: 2.5pt;
      color: #003B5C;
    }}
    .kpi-row {{
      display: flex;
      justify-content: space-between;
      gap: 4mm;
      margin-top: 4mm;
    }}
    .kpi {{
      flex: 1;
      background: #F0F6FA;
      border: 0.8pt solid #CBD5E1;
      border-radius: 5pt;
      text-align: center;
      padding: 3mm 2mm;
    }}
    .kpi-val {{ font-size: 13.5pt; font-weight: 800; color: #005B96; }}
    .kpi-lbl {{ font-size: 7.8pt; color: #556070; margin-top: 1mm; }}
    table {{ width: 100%; border-collapse: collapse; font-size: 8.3pt; }}
    th, td {{ border-bottom: 0.6pt solid #CBD5E1; padding: 2mm 2.5mm; text-align: left; vertical-align: top; }}
    th {{ border-top: 1.2pt solid #003B5C; border-bottom: 1pt solid #003B5C; color: #003B5C; font-weight: 700; }}
    .hl-col {{ background: #DCECF6; font-weight: 700; color: #005B96; text-align: center; }}
    .hl-cell {{ background: #F0F6FA; font-weight: 700; text-align: center; }}
    .c {{ text-align: center; }}
    .r {{ text-align: right; }}
    .fig-wrap {{
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
    }}
    .fig-wrap img {{
      max-width: 100%;
      max-height: 95mm;
      object-fit: contain;
    }}
    .fig-wide {{
      display: block;
      margin: 0 auto;
      max-width: 100%;
      max-height: 58mm;
      object-fit: contain;
    }}
    .fig-cap {{
      font-size: 8pt;
      color: #556070;
      margin-top: 1.5mm;
      text-align: center;
    }}
  </style>
</head>
<body>

  <!-- SLIDE 1: TITLE -->
  <section class="slide title-slide">
    <h1>HUST STUDY ASSISTANT<br/>EXTENSION (v3.0)</h1>
    <div class="subtitle">IT3120E System Analysis &amp; Design &nbsp;|&nbsp; Instructor: Dr. Nguyen Huu Duc</div>
    <div class="meta-label">Architecture &amp; Deliverables:</div>
    <div class="meta-text">Zero-Backend 4-Layer Clean Architecture &bull; Manifest V3 Extension &bull; Target CPA Planner</div>
    <div class="inst">School of ICT (SoICT), HUST &nbsp;|&nbsp; December 2026</div>
  </section>

  {slide(2, "Agenda", '''
    <div class="grid-2" style="height:auto;">
      <div>
        <div class="box">
          <div class="box-title">1. Problem, Empirical Audit &amp; Scope (Slides 3–5)</div>
          <div class="box-body"><ul>
            <li>Observed HUST QLĐT pain points &amp; audit of 8,174 courses</li>
            <li>10 active Use Cases (<code>UC001</code>–<code>UC010</code>) across 3 packages</li>
            <li>12-entity Conceptual Domain Model &amp; HUST regulation rules</li>
          </ul></div>
        </div>
        <div class="box">
          <div class="box-title">2. Core Behavioral Flows (Slides 6–8)</div>
          <div class="box-body"><ul>
            <li><code>UC004</code>: Strict ECB GPA/CPA engine &amp; interactive SVG charts</li>
            <li>HUST Academic Warning Finite State Machine (Levels 0–3)</li>
            <li><code>UC010</code>: Target CPA Planner &amp; greedy optimal retake advisor</li>
          </ul></div>
        </div>
      </div>
      <div>
        <div class="box">
          <div class="box-title">3. Clean 4-Layer Architecture (Slides 9–12)</div>
          <div class="box-body"><ul>
            <li>Weighted architecture comparison (4-Layer Clean MV3: <b>4.90 / 5.00</b>)</li>
            <li>v2.0 → v3.0 refactor: <b>0 cycles</b>, <code>domain</code> <i>I = 0.00</i>, Observer store</li>
            <li>Component view, layered design patterns &amp; MV3 sandbox deployment</li>
          </ul></div>
        </div>
        <div class="box">
          <div class="box-title">4. Verification, Demo &amp; Reflection (Slides 13–15)</div>
          <div class="box-body"><ul>
            <li><b>32/32 automated Chrome V8 tests</b> &amp; sub-millisecond benchmark</li>
            <li>5-minute live demo plan, trade-offs, evolution &amp; references</li>
          </ul></div>
        </div>
      </div>
    </div>
    <div class="kpi-row">
      <div class="kpi"><div class="kpi-val">17 Diagrams</div><div class="kpi-lbl">Verified UML 2.5</div></div>
      <div class="kpi"><div class="kpi-val">I = 0.00</div><div class="kpi-lbl">0 Cyclic Deps</div></div>
      <div class="kpi"><div class="kpi-val">8,174 / 8,174</div><div class="kpi-lbl">100% CSV Auto-Fill</div></div>
      <div class="kpi"><div class="kpi-val">32 / 32</div><div class="kpi-lbl">Chrome V8 Tests</div></div>
      <div class="kpi"><div class="kpi-val">0.4 ms</div><div class="kpi-lbl">80-Course Calc</div></div>
    </div>
  ''')}

  {slide(3, "Problem Statement & Empirical Audit of 8,174 Courses", '''
    <div class="grid-52-48">
      <div>
        <div style="font-weight:700; margin-bottom:2mm;">Observed Workflow Gaps on <code>qldt.hust.edu.vn</code>:</div>
        <ul>
          <li><span class="alert">Delayed GPA/CPA Updates:</span> Component grades (<code>QT</code>, <code>CK</code>) post before official letter grades finalize.</li>
          <li><span class="alert">No What-If or Target CPA Guidance:</span> Cannot test hypothetical scores or prioritize optimal retakes.</li>
          <li><span class="alert">Complex Academic Probation Rules:</span> Term debt <i>X</i>, cumulative debt <i>Y</i>, summer skips, and <i>Y &gt; 24 → Level 3</i>.</li>
          <li><span class="alert">Empirical Audit of 8,174 HUST Courses (v2.0 Flaws):</span>
            <ul>
              <li>Hardcoding <code>MI/SSH = 5-5</code> misclassified <b>125 / 336 courses (37.2%)</b> (e.g., <code>MI1010</code> is <code>3-7</code>).</li>
              <li>Tenth-only dropdowns missed <b>439 fractional courses (5.4%)</b> (<code>25-75</code>: 430; <code>35-65</code>: 9) + <code>0-100</code> (278).</li>
            </ul>
          </li>
        </ul>
        <div class="box" style="margin-top:3mm;">
          <div class="box-title">Engineering Focus of v3.0</div>
          <div class="box-body">100% client-side privacy (<code>permissions: []</code>), <b>100% CSV auto-fill weight coverage</b>, acyclic 4-layer core (<i>I = 0.00</i>), and actionable Target CPA planning.</div>
        </div>
      </div>
      <div class="fig-wrap">
        <img src="../../diagrams/out/02a-activity-as-is.png" />
        <div class="fig-cap">AS-IS manual transcript &amp; probation tracking workflow</div>
      </div>
    </div>
  ''')}

  {slide(4, "Functional Scope: 10 Active Use Cases Across 3 Packages", '''
    <div class="grid-45-55">
      <div>
        <table>
          <thead><tr><th>Package</th><th>Use Cases &amp; Responsibilities</th></tr></thead>
          <tbody>
            <tr><td><b>Acquisition &amp; Config</b></td><td><code>UC001</code> Scrape &amp; CSV auto-fill; <code>UC002</code> What-if &amp; exclusions; <code>UC003</code> Versioned JSON v2 backup</td></tr>
            <tr><td><b>Analytics &amp; Reporting</b></td><td><code>UC004</code> GPA/CPA, warnings &amp; SVG charts; <code>UC005</code> A4 PDF; <code>UC006</code> 3-sheet Excel; <b><code>UC010</code> Target CPA Planner</b></td></tr>
            <tr><td><b>Student Utilities</b></td><td><code>UC007</code> 8,174-course search; <code>UC008</code> MI component grade; <code>UC009</code> Light/Dark theme</td></tr>
          </tbody>
        </table>
        <div class="box" style="margin-top:4mm;">
          <div class="box-title">Actors &amp; Zero-Backend Trust Boundary</div>
          <div class="box-body"><ul>
            <li><b>Primary Actor:</b> <code>Student</code> (HUST undergraduate).</li>
            <li><b>Secondary Systems:</b> <code>QldtPortal</code> (read-only DOM) and <code>BrowserRuntime</code> (MV3 Isolated World, Storage, CSV, Local FS).</li>
          </ul></div>
        </div>
      </div>
      <div class="fig-wrap">
        <img src="../../diagrams/out/01-use-case.png" />
        <div class="fig-cap">System Use Case Diagram (UML 2.5 — 10 Active Use Cases)</div>
      </div>
    </div>
  ''')}

  {slide(5, "Conceptual Domain Model & Enforced HUST Rules", '''
    <div class="grid-48-52">
      <div>
        <div style="margin-bottom:2.5mm;"><b>12 Conceptual Entities</b> (no types, methods, or FKs): <code>StudentProfile</code>, <code>Semester</code>, <code>EnrolledCourse</code>, <code>CatalogCourse</code>, <code>CourseConfig</code>, <code>CourseGradeResult</code>, <code>WarningRecord</code>, <code>TranscriptReport</code>, <code>MiCalculation</code>, <code>CpaPlan</code>, <code>RetakeRecommendation</code>, <code>InputBackup</code>.</div>
        <div class="box">
          <div class="box-title">Core HUST Business Rules Enforced</div>
          <div class="box-body"><ul>
            <li><b>BR-01:</b> Auto-filter 0-credit (<code>PE*</code>) &amp; defense (<code>MIL*</code>) courses.</li>
            <li><b>BR-02 / BR-03:</b> IEEE-754 safe half-up rounding; <i>QT &lt; 3</i> or <i>CK &lt; 3 → F</i> (exempting <code>0-10</code> final-only courses).</li>
            <li><b>BR-04 / BR-08:</b> Decision 3320 piecewise 4→10 conversion; CPA keeps max attempt per course code.</li>
            <li><b>BR-06 / BR-07:</b> 12 weight ratios (<code>0-10</code>..<code>9-1</code>, incl. <code>2.5-7.5</code>, <code>3.5-6.5</code>) auto-filled in <i>O(1)</i> from CSV.</li>
            <li><b>BR-12 / BR-13:</b> Zero network transmission + strict XSS &amp; whitelist sanitization.</li>
          </ul></div>
        </div>
      </div>
      <div class="fig-wrap">
        <img src="../../diagrams/out/03-domain-model.png" />
        <div class="fig-cap">Conceptual Domain Class Diagram (12 entities)</div>
      </div>
    </div>
  ''')}

  {slide(6, "Core Flow Deep Dive: UC004 Strict ECB Calculation", '''
    <div class="grid-45-55">
      <div>
        <div style="font-weight:700; margin-bottom:2mm;">Strict Boundary–Control–Entity Separation:</div>
        <ul>
          <li><b>Zero Boundary → Entity Leaks:</b> <code>CalcTabView</code> invokes only <code>CalculationController</code> (fixed from v2.0).</li>
          <li><b>Aggregated Pure Validation (<code>BR-05</code>):</b> Checks active hypothetical scores in <code>[0, 10]</code> step <code>0.5</code>, skipping hidden Letter-mode inputs.</li>
          <li><b>IEEE-754 Safe Grading (<code>E01</code>):</b> Pre-rounds at <code>1e-6</code> before half-up <code>0.1</code> rounding so <code>6.999999</code> never drops to <code>C+</code>.</li>
          <li><b>Reactive Observer Update:</b> <code>StateStore.setLastReport()</code> notifies views to render interactive SVG charts, unlock PDF/Excel exports, and sync <code>UC010</code>.</li>
        </ul>
      </div>
      <div class="fig-wrap">
        <img src="../../diagrams/out/07-uc004-sequence.png" />
        <div class="fig-cap">UC004 Sequence Diagram (B-C-E + Observer Notification)</div>
      </div>
    </div>
  ''')}

  {slide(7, "HUST Academic Warning Finite State Machine (BR-09)", '''
    <div class="grid-45-55">
      <div>
        <div style="font-weight:700; margin-bottom:2mm;">Deterministic Pure Reducer (<code>calculateAcademicWarnings</code>):</div>
        <ul>
          <li>Evaluates semesters in ascending chronological order starting from <b>Level 0</b>.</li>
          <li>Tracks semester failed credits (<b>X</b>) and cumulative unresolved failed credits (<b>Y</b>) across best attempts.</li>
          <li><b>Summer Term Exemption (<code>E09</code>):</b> Term codes ending in <code>3</code> update debt <i>Y</i> on passed retakes without changing warning level.</li>
          <li><b>Escalation &amp; Recovery:</b> <i>X &gt; 16 → +2</i>; <i>8 &lt; X ≤ 16 → +1</i>; <i>X ≤ 4 → -1</i> (from L1/L2); L3 drops to L2 when <i>Y ≤ 24</i>.</li>
          <li><b>Top-Priority Override (<code>E10</code>):</b> <i>Y &gt; 24</i> in any regular semester forces <b>Level 3</b> (dismissal risk warning).</li>
        </ul>
      </div>
      <div class="fig-wrap">
        <img src="../../diagrams/out/12-state-academic-warning.png" />
        <div class="fig-cap">Academic Warning Level Finite State Machine (Levels 0–3)</div>
      </div>
    </div>
  ''')}

  {slide(8, "New Decision Support: UC010 Target CPA & Retake Advisor", '''
    <div class="grid-45-55">
      <div>
        <div style="font-weight:700; margin-bottom:2mm;">Exact Credit-Point Algebra (<code>planTargetCpa</code>):</div>
        <ul>
          <li>Syncs automatically from computed transcript (or accepts manual CPA + credits) with presets: <b>Khá (2.50)</b>, <b>Giỏi (3.20)</b>, <b>Xuất sắc (3.60)</b>.</li>
          <li>Computes exact required average GPA over remaining credits <i>C<sub>rem</sub></i> and maximum achievable CPA without retakes.</li>
          <li>Classifies feasibility into <code>AlreadyAchieved</code>, <code>Feasible</code>, or <code>RetakeRequired</code> with exact <code>pointDeficit</code>.</li>
          <li><b>Greedy Optimal Retake Advisor:</b> Ranks low-grade courses by <i>ΔP<sub>m</sub> = (s<sub>target</sub> − s<sub>4,m</sub>) · c<sub>m</sub></i> (denominator fixed); ties prioritize <b><code>F</code> courses</b> to clear warning debt <i>Y</i> (<code>E13</code>).</li>
        </ul>
      </div>
      <div class="fig-wrap">
        <img src="../../diagrams/out/10-uc010-planner-sequence.png" />
        <div class="fig-cap">UC010 Target CPA Planner &amp; Retake Advisor Sequence (Strict ECB)</div>
      </div>
    </div>
  ''')}

  {slide(9, "Architecture Style Selection & Key ADRs", '''
    <table>
      <thead>
        <tr>
          <th>Architecture Characteristic (Weight)</th>
          <th class="c">Cloud Web App</th>
          <th class="c">Userscript</th>
          <th class="c">MV3 Monolith (v2.0)</th>
          <th class="hl-col">4-Layer Clean MV3 (v3.0)</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>Data Privacy &amp; Zero-Server Trust (30%)</td><td class="c">2</td><td class="c">4</td><td class="c">5</td><td class="hl-cell">5</td></tr>
        <tr><td>QLĐT Integration &amp; CSP Safety (25%)</td><td class="c">1</td><td class="c">2</td><td class="c">5</td><td class="hl-cell">5</td></tr>
        <tr><td>Maintainability &amp; Testability (20%)</td><td class="c">4</td><td class="c">1</td><td class="c">2</td><td class="hl-cell">5</td></tr>
        <tr><td>Offline Capability &amp; Latency (15%)</td><td class="c">2</td><td class="c">3</td><td class="c">5</td><td class="hl-cell">5</td></tr>
        <tr><td>Zero-Ops Cost &amp; Simplicity (10%)</td><td class="c">1</td><td class="c">5</td><td class="c">4</td><td class="hl-cell">4</td></tr>
        <tr><td><b>Weighted Score (/ 5.00)</b></td><td class="c"><b>2.05</b></td><td class="c"><b>2.85</b></td><td class="c"><b>4.30</b></td><td class="hl-col">4.90</td></tr>
      </tbody>
    </table>
    <div class="grid-2" style="margin-top:4mm; height:auto;">
      <div class="box">
        <div class="box-title">ADR-001 to ADR-003 (Privacy &amp; Acyclic Core)</div>
        <div class="box-body"><ul>
          <li><b>ADR-001:</b> Zero-backend MV3 Isolated World (<code>permissions: []</code>).</li>
          <li><b>ADR-002:</b> Bundled offline libs (~2 MB) eliminate QLĐT CSP failures.</li>
          <li><b>ADR-003:</b> 4-layer DAG + Observer <code>StateStore</code> removes all cycles.</li>
        </ul></div>
      </div>
      <div class="box">
        <div class="box-title">ADR-004 to ADR-006 (Accuracy &amp; Performance)</div>
        <div class="box-body"><ul>
          <li><b>ADR-004:</b> IEEE-754 guard, Warning FSM &amp; Greedy Retake Planner.</li>
          <li><b>ADR-005:</b> 4-tier client storage + strict whitelist XSS sanitizers.</li>
          <li><b>ADR-006:</b> Pre-normalized Unicode NFD index + <i>O(1)</i> CSV auto-fill.</li>
        </ul></div>
      </div>
    </div>
  ''')}

  {slide(10, "Logical View: Acyclic 4-Layer Refactor (v2.0 → v3.0)", '''
    <img class="fig-wide" style="max-height:53mm;" src="../../diagrams/out/04-package-overview.png" />
    <div class="grid-52-48" style="margin-top:3mm; height:auto;">
      <div>
        <table>
          <thead><tr><th>Package</th><th class="c">Ca</th><th class="c">Ce</th><th class="c">I</th><th>Role</th></tr></thead>
          <tbody>
            <tr><td><code>domain</code> (6)</td><td class="c">3</td><td class="c">0</td><td class="c"><b>0.00</b></td><td>Pure JS core; 0 DOM imports</td></tr>
            <tr><td><code>application</code> (2)</td><td class="c">2</td><td class="c">1</td><td class="c"><b>0.33</b></td><td>Controllers + Observer store</td></tr>
            <tr><td><code>infrastructure</code> (4)</td><td class="c">1</td><td class="c">1</td><td class="c"><b>0.50</b></td><td>DOM / Storage / CSV / PDF</td></tr>
            <tr><td><code>presentation</code> (6)</td><td class="c">1</td><td class="c">1</td><td class="c"><b>0.50</b></td><td>Strict ECB UI boundaries</td></tr>
            <tr><td><code>bootstrap</code> (1)</td><td class="c">0</td><td class="c">3</td><td class="c"><b>1.00</b></td><td>DI Composition Root</td></tr>
          </tbody>
        </table>
      </div>
      <div class="box">
        <div class="box-title">Cycles Eliminated in v3.0</div>
        <div class="box-body"><ul>
          <li>Replaced <code>state.js → ui.js</code> direct call with <b>Observer <code>StateStore.subscribe()</code></b>.</li>
          <li>Moved <code>isValidScoreValue()</code> into <code>domain/scoring.js</code>, breaking <code>mi → compute</code>.</li>
          <li>Result: <b>0 cyclic dependencies</b> &amp; UMD dual-mode testability (Chrome V8 + Node.js).</li>
        </ul></div>
      </div>
    </div>
  ''')}

  {slide(11, "Implementation View: Components & Layered Design Patterns", '''
    <img class="fig-wide" style="max-height:60mm;" src="../../diagrams/out/15-component-architecture.png" />
    <div class="grid-3" style="margin-top:3.5mm;">
      <div class="box">
        <div class="box-title">Presentation Patterns</div>
        <div class="box-body">Strict ECB separation, <code>MutationObserver</code>, 4-tab Composite Modal, CSS/SVG Dark Mode, <code>escapeHtml</code> &amp; <code>CSS.escape</code>.</div>
      </div>
      <div class="box">
        <div class="box-title">Integration Patterns</div>
        <div class="box-body">Ant Design DOM Adapter (<code>qldt-scraper</code>), Lazy Memoized CSV Singleton, Offline Export Facade + parallel <code>Promise.all</code> PNGs.</div>
      </div>
      <div class="box">
        <div class="box-title">Persistence Patterns</div>
        <div class="box-body">4-Tier Storage Adapter (RAM / <code>sessionStorage</code> / <code>localStorage</code> / JSON v2) + Whitelist Sanitizer + Warning FSM.</div>
      </div>
    </div>
  ''')}

  {slide(12, "Deployment View: Zero-Backend MV3 Sandbox & Privacy", '''
    <img class="fig-wide" style="max-height:62mm;" src="../../diagrams/out/16-deployment-mv3.png" />
    <div class="grid-2" style="margin-top:3.5mm; height:auto;">
      <div class="box">
        <div class="box-title">Least-Privilege Security Posture</div>
        <div class="box-body">Declares <code>"permissions": []</code>; restricts <code>host_permissions</code> strictly to <code>https://qldt.hust.edu.vn/*</code>; Isolated World blocks host-page tampering; zero telemetry or external network calls.</div>
      </div>
      <div class="box">
        <div class="box-title">Offline Export &amp; Portable Backup</div>
        <div class="box-body">Generates Vietnamese <code>NotoSansVN</code> A4 PDFs (Light-mode 2x PNG charts), 3-sheet numeric Excel workbooks, and versioned JSON v2 backups with MSSV mismatch confirmation.</div>
      </div>
    </div>
  ''')}

  {slide(13, "Verification: 32/32 Chrome V8 Tests & Real Benchmarks", '''
    <div class="grid-52-48">
      <div>
        <div style="font-weight:700; margin-bottom:2mm;">Chrome 159 V8 Benchmark (<code>python test/run_tests.py</code>)</div>
        <table>
          <thead><tr><th>Metric</th><th class="r">Observed</th><th class="r">NFR Target</th><th class="c">Status</th></tr></thead>
          <tbody>
            <tr><td>Automated Unit &amp; DOM Suite</td><td class="r"><b>32 / 32</b></td><td class="r">100%</td><td class="c pass">PASS</td></tr>
            <tr><td>Real HUST Catalog Coverage</td><td class="r"><b>8,174 / 8,174</b></td><td class="r">&ge; 99%</td><td class="c pass">PASS</td></tr>
            <tr><td>One-Time CSV Parse + NFD Index</td><td class="r"><b>20.7 ms</b></td><td class="r">&lt; 100 ms</td><td class="c pass">PASS</td></tr>
            <tr><td>Catalog Search (50 queries, p50/p95)</td><td class="r"><b>0.5 / 1.2 ms</b></td><td class="r">&lt; 20 ms</td><td class="c pass">PASS</td></tr>
            <tr><td>80-Course Calc + Chart (p50/p95)</td><td class="r"><b>0.4 / 0.7 ms</b></td><td class="r">&lt; 100 ms</td><td class="c pass">PASS</td></tr>
            <tr><td>80-Course Auto-Fill Coverage</td><td class="r"><b>80 / 80 (100%)</b></td><td class="r">&ge; 95%</td><td class="c pass">PASS</td></tr>
          </tbody>
        </table>
      </div>
      <div class="box">
        <div class="box-title">32 Automated Tests Covering UC001–UC010 &amp; E01–E20</div>
        <div class="box-body"><ul>
          <li><b>T01–T08:</b> IEEE-754 boundary (<code>6.999999 → B</code>), <code>&lt;3.0</code> fail rule, <code>0-10</code> final-only, QĐ 3320, fractional weights, <code>MIL*</code> filter.</li>
          <li><b>T09–T12:</b> RFC-4180 CSV, 100% 8,174 coverage, NFD search ranking, <code>MI1010 → 3-7</code> auto-fill override.</li>
          <li><b>T13–T22:</b> Retake dedup, 5-semester Warning FSM, MI component formula, Target CPA Planner &amp; <code>F</code> tie-break.</li>
          <li><b>T23–T32:</b> XSS sanitizer, Observer Store, real Ant Design DOM scrape, full 4-tab modal compute &amp; JSON v1/v2 restore.</li>
        </ul></div>
      </div>
    </div>
  ''')}

  {slide(14, "Live Demo Walkthrough (5 Minutes)", '''
    <table>
      <thead><tr><th class="c">Step</th><th>Use Cases</th><th>Live Demonstration Scenario &amp; Verified Capabilities</th></tr></thead>
      <tbody>
        <tr><td class="c"><b>1 (1.0m)</b></td><td><code>UC001</code>, <code>UC002</code></td><td>Open HUST QLĐT transcript → click floating FAB → inspect automatic <b>CSV Auto-Fill badges</b> (<code>MI1010 → 3-7</code>, <code>IT1010 → 4-6</code>), 0-credit/<code>MIL*</code> filtering, and semester progress counters.</td></tr>
        <tr><td class="c"><b>2 (1.0m)</b></td><td><code>UC004</code>, <code>UC009</code></td><td>Simulate hypothetical scores, exclude a course/semester, toggle Decision 3320 scale-10 → compute GPA/CPA, Academic Warning progression &amp; interactive SVG charts; switch Dark Mode.</td></tr>
        <tr><td class="c"><b>3 (1.0m)</b></td><td><code>UC010</code></td><td>Open <b>Target CPA Planner</b> tab → test <i>Very Good (3.20)</i> &amp; <i>Excellent (3.60)</i> presets → inspect required future GPA, minimal retake subset, and ranked retake table.</td></tr>
        <tr><td class="c"><b>4 (1.0m)</b></td><td><code>UC005</code>–<code>008</code>, <code>003</code></td><td>Export offline Vietnamese A4 PDF (Light-mode 2x PNG charts) &amp; 3-sheet Excel; search <code>giai tich</code> across 8,174 courses; demo MI calculator &amp; JSON v2 backup/restore.</td></tr>
        <tr><td class="c"><b>5 (1.0m)</b></td><td>Verification</td><td>Execute <code>python test/run_tests.py</code> live showing <b>32/32 PASS</b> and real Chrome V8 sub-millisecond benchmark output.</td></tr>
      </tbody>
    </table>
    <div class="box" style="margin-top:4mm;">
      <div class="box-title">Defense Contingency</div>
      <div class="box-body">Runs 100% locally in Chrome/Edge via <code>Load unpacked</code> (zero servers required); <code>test/runner.html</code> also provides an offline simulated Ant Design transcript if QLĐT login is unavailable in class.</div>
    </div>
  ''')}

  {slide(15, "v2.0 → v3.0 Evolution, Trade-Offs & References", '''
    <div class="grid-2" style="height:auto;">
      <div>
        <div class="box">
          <div class="box-title">Key Engineering Improvements (v2.0 → v3.0)</div>
          <div class="box-body"><ul>
            <li><b>Clean 4-Layer Acyclic Core:</b> Eliminated 2 cycles; <i>I = 0.00</i> pure domain runs in Chrome MV3 and Node.js zero-bundler.</li>
            <li><b>Empirical Accuracy:</b> Fixed 37.2% MI/SSH weight error &amp; 5.4% missing fractional weights via 100% CSV auto-fill.</li>
            <li><b>Decision Support &amp; QA:</b> Added <code>UC010</code> Target CPA Planner + 32 automated tests &amp; formal Vietnamese exports.</li>
          </ul></div>
        </div>
        <div class="box">
          <div class="box-title">Conscious Architectural Trade-Offs</div>
          <div class="box-body"><ul>
            <li><b>Ant Design DOM Coupling:</b> Quarantined strictly inside 1 adapter (<code>qldt-scraper.js</code>).</li>
            <li><b>~2 MB Offline Bundle:</b> Traded intentionally for zero-server privacy &amp; CSP immunity.</li>
          </ul></div>
        </div>
      </div>
      <div class="box">
        <div class="box-title">References</div>
        <div class="box-body"><ol>
          <li>HUST Academic Affairs Office, <i>Undergraduate Training Regulations &amp; Decision 3320/QĐ-ĐHBK-ĐTĐH</i>.</li>
          <li>M. Richards &amp; N. Ford, <i>Fundamentals of Software Architecture</i>, O'Reilly Media, 2020.</li>
          <li>P. Kruchten, "The 4+1 View Model of Architecture," <i>IEEE Software</i>, vol. 12, no. 6, 1995.</li>
          <li>A. Dennis, B. Wixom, D. Tegarden, <i>Systems Analysis and Design with UML</i>, 6th ed., Wiley, 2020.</li>
          <li>Chrome for Developers, <i>Manifest V3 Content Scripts &amp; Isolated Worlds</i>, Google, 2025.</li>
          <li>DucTapCodeDao, <i>HUST GPA/CPA Calculator v2.0.0 Baseline (MIT)</i>, GitHub.</li>
        </ol></div>
      </div>
    </div>
  ''')}

  <!-- SLIDE 16: THANK YOU -->
  <section class="slide end-slide">
    <h1>THANK YOU &amp; Q&amp;A</h1>
    <div class="end-title">HUST Study Assistant (v3.0)</div>
    <div class="end-sub">IT3120E System Analysis &amp; Design &nbsp;|&nbsp; School of ICT (SoICT), HUST</div>
    <div class="end-sub">Instructor: Dr. Nguyen Huu Duc</div>
    <div class="end-deliv">
      <b>Project Deliverables:</b><br/>
      &bull; English IT3120E Academic Report PDF (LaTeX + Print-Ready HTML/PDF)<br/>
      &bull; 17 Synchronized PlantUML UML 2.5 Diagrams (Strict ECB, 0 Cycles)<br/>
      &bull; Refactored 4-Layer MV3 Extension (100% CSV Auto-Fill + UC010 Planner)<br/>
      &bull; 32/32 Automated Chrome V8 Tests &amp; Sub-Millisecond Benchmarks
    </div>
  </section>

</body>
</html>
"""


def main():
    OUT_HTML.write_text(SLIDES_HTML, encoding="utf-8")
    print(f"Built {OUT_HTML} ({OUT_HTML.stat().st_size // 1024} KB)")

    browser = find_browser()
    with tempfile.TemporaryDirectory(prefix="hust_gpa_slides_") as tmp_dir:
        cmd = [
            browser,
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            "--no-pdf-header-footer",
            f"--user-data-dir={tmp_dir}",
            f"--print-to-pdf={OUT_PDF}",
            OUT_HTML.resolve().as_uri(),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
        if res.returncode != 0 or not OUT_PDF.exists():
            raise RuntimeError(f"Slides PDF compile failed: {res.stderr}")
    print(f"Compiled {OUT_PDF} ({OUT_PDF.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
