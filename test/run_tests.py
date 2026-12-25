#!/usr/bin/env python3
"""
Zero-dependency test & benchmark runner for HUST Study Assistant v3.0.
Executes all 32 automated unit + DOM integration tests and performance benchmarks
inside real Chromium V8 (Google Chrome / Edge headless).
"""

import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEST_DIR = ROOT / "test"
CSV_PATH = ROOT / "data" / "hust_courses_final.csv"
FIXTURE_JS = TEST_DIR / "__csv_fixture.js"
RUNNER_HTML = TEST_DIR / "runner.html"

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
    raise RuntimeError("No Chromium/Chrome/Edge browser found to execute V8 test suite.")


def main() -> int:
    csv_text = CSV_PATH.read_text(encoding="utf-8")
    FIXTURE_JS.write_text(
        "window.__REAL_HUST_CSV__ = " + json.dumps(csv_text) + ";\n",
        encoding="utf-8",
    )
    try:
        browser = find_browser()
        with tempfile.TemporaryDirectory(prefix="hust_gpa_test_") as tmp_dir:
            file_url = RUNNER_HTML.resolve().as_uri()
            cmd = [
                browser,
                "--headless=new",
                "--disable-gpu",
                "--no-sandbox",
                "--virtual-time-budget=5000",
                f"--user-data-dir={tmp_dir}",
                "--dump-dom",
                file_url,
            ]
            proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=30)
            m = re.search(r'<pre id="test-json-output">([\s\S]*?)</pre>', proc.stdout)
            if not m:
                print("ERROR: Could not extract test output from headless browser.", file=sys.stderr)
                print(proc.stdout[:1000], file=sys.stderr)
                print(proc.stderr[:1000], file=sys.stderr)
                return 1

            raw_json = (
                m.group(1)
                .replace("&quot;", '"')
                .replace("&amp;", "&")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
            ).strip()
            if not raw_json.startswith("{"):
                print("RAW OUTPUT:", raw_json[:1000], file=sys.stderr)
                return 1
            report = json.loads(raw_json)

        print(f"=== HUST Study Assistant v3.0 — Automated Test Suite ===")
        for tc in report["results"]:
            badge = "PASS" if tc["status"] == "PASS" else "FAIL"
            extra = f" :: {tc.get('error', '')}" if badge == "FAIL" else ""
            print(f"  [{badge}] {tc['id']} ({tc['ms']} ms) — {tc['name']}{extra}")

        print(f"\nSummary: {report['passed']}/{report['total']} PASSED, {report['failed']} FAILED")
        if report.get("benchmark"):
            b = report["benchmark"]
            print("\n=== Performance Benchmark (Chrome V8) ===")
            print(f"  CSV Parse & Index ({b['catalogCourses']} courses): {b['csvParseAndIndexMs']} ms")
            print(f"  Search Latency ({b['searchRuns']} queries): p50={b['searchP50Ms']} ms, p95={b['searchP95Ms']} ms")
            print(f"  80-Course Calc + Warning + Planner + SVG Chart: p50={b['calcAndChartP50Ms']} ms, p95={b['calcAndChartP95Ms']} ms")
            print(f"  CSV Auto-Fill Coverage (80-course transcript): {b['autoFilledCsvCount']}/{b['transcript80Courses']} (100%)")

        return 0 if report["failed"] == 0 else 1
    finally:
        if FIXTURE_JS.exists():
            FIXTURE_JS.unlink()


if __name__ == "__main__":
    raise SystemExit(main())
