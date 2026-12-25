#!/usr/bin/env python3
"""
Pure-Python Markdown -> Print-Grade A4 HTML + Headless Chrome PDF Builder
for HUST Study Assistant v3.0 (IT3120E System Analysis & Design Report).
Zero external pip dependencies!
"""

import html
import os
import re
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPORT_MD = ROOT / "report" / "report.md"
OUT_DIR = ROOT / "report" / "build"
OUT_HTML = OUT_DIR / "HUST_Study_Assistant_Report.html"
OUT_PDF = OUT_DIR / "HUST_Study_Assistant_Report.pdf"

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
    raise RuntimeError("No Chromium/Chrome/Edge browser found for PDF compilation.")


def expand_includes(text: str, base_dir: Path) -> str:
    out_lines = []
    for line in text.splitlines():
        m = re.match(r"^@include\s+(.+)$", line.strip())
        if m:
            inc_path = (base_dir / m.group(1).strip()).resolve()
            content = inc_path.read_text(encoding="utf-8")
            lines = content.splitlines()
            if lines and lines[0].startswith("# "):
                lines = lines[1:]
            demoted = []
            for ln in lines:
                if re.match(r"^#{1,5}\s", ln):
                    demoted.append("##" + ln)
                else:
                    demoted.append(ln)
            out_lines.append("\n".join(demoted))
        else:
            out_lines.append(line)
    return "\n".join(out_lines)


def inline_md(s: str) -> str:
    s = html.escape(s)
    code_spans = []

    def _save_code(m):
        idx = len(code_spans)
        code_spans.append(f"<code>{m.group(1)}</code>")
        return f"\x00CODE{idx}\x00"

    s = re.sub(r"`([^`]+)`", _save_code, s)
    s = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2">\1</a>', s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"\*([^*]+)\*", r"<em>\1</em>", s)
    for idx, span in enumerate(code_spans):
        s = s.replace(f"\x00CODE{idx}\x00", span)
    return s


def md_to_html(md_text: str) -> str:
    lines = md_text.splitlines()
    html_parts = []
    i = 0
    in_ul = False
    in_ol = False

    def close_lists():
        nonlocal in_ul, in_ol
        if in_ul:
            html_parts.append("</ul>")
            in_ul = False
        if in_ol:
            html_parts.append("</ol>")
            in_ol = False

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        if not stripped:
            close_lists()
            i += 1
            continue

        if stripped == "---":
            close_lists()
            html_parts.append("<hr />")
            i += 1
            continue

        m_fig = re.match(r"^@fig\s+([^|]+)\|\s*(.+)$", stripped)
        if m_fig:
            close_lists()
            img_rel = m_fig.group(1).strip()
            caption = m_fig.group(2).strip()
            abs_img = (ROOT / img_rel).resolve()
            rel_from_build = os.path.relpath(abs_img, OUT_DIR).replace("\\", "/")
            html_parts.append(
                f'<figure><img src="{html.escape(rel_from_build)}" alt="{html.escape(caption)}" />'
                f"<figcaption>{inline_md(caption)}</figcaption></figure>"
            )
            i += 1
            continue

        if stripped.startswith("```"):
            close_lists()
            code_lines = []
            i += 1
            while i < len(lines) and not lines[i].strip().startswith("```"):
                code_lines.append(lines[i])
                i += 1
            i += 1
            html_parts.append("<pre><code>" + html.escape("\n".join(code_lines)) + "</code></pre>")
            continue

        m_h = re.match(r"^(#{1,6})\s+(.+)$", stripped)
        if m_h:
            close_lists()
            lvl = len(m_h.group(1))
            title = m_h.group(2)
            cls = ' class="chapter-break"' if lvl == 2 and title.startswith("Chapter ") else ""
            html_parts.append(f"<h{lvl}{cls}>{inline_md(title)}</h{lvl}>")
            i += 1
            continue

        if stripped.startswith("|") and i + 1 < len(lines) and re.match(r"^\|[\s:\-|]+\|$", lines[i + 1].strip()):
            close_lists()

            def split_row(row_str):
                return [c.replace("\\|", "|").strip() for c in re.split(r"(?<!\\)\|", row_str.strip().strip("|"))]

            header_cells = split_row(stripped)
            i += 2
            rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                rows.append(split_row(lines[i]))
                i += 1
            t_html = ["<table><thead><tr>"]
            for h in header_cells:
                t_html.append(f"<th>{inline_md(h)}</th>")
            t_html.append("</tr></thead><tbody>")
            for row in rows:
                t_html.append("<tr>")
                for c in row:
                    t_html.append(f"<td>{inline_md(c)}</td>")
                t_html.append("</tr>")
            t_html.append("</tbody></table>")
            html_parts.append("".join(t_html))
            continue

        m_ul = re.match(r"^(\s*)[-*]\s+(.+)$", line)
        if m_ul:
            indent = len(m_ul.group(1))
            if in_ol:
                html_parts.append("</ol>")
                in_ol = False
            if not in_ul:
                html_parts.append("<ul>")
                in_ul = True
            cls = ' class="sub-li"' if indent >= 2 else ""
            html_parts.append(f"<li{cls}>{inline_md(m_ul.group(2).strip())}</li>")
            i += 1
            continue

        m_ol = re.match(r"^\d+\.\s+(.+)$", stripped)
        if m_ol:
            if in_ul:
                html_parts.append("</ul>")
                in_ul = False
            if not in_ol:
                html_parts.append("<ol>")
                in_ol = True
            html_parts.append(f"<li>{inline_md(m_ol.group(1))}</li>")
            i += 1
            continue

        close_lists()
        para = [(line.rstrip(), line.endswith("  "))]
        i += 1
        while (
            i < len(lines)
            and lines[i].strip()
            and not re.match(r"^(#{1,6}\s|[-*]\s|\d+\.\s|\||```|@fig|---)", lines[i].strip())
        ):
            para.append((lines[i].rstrip(), lines[i].endswith("  ")))
            i += 1
        chunks = []
        for idx, (chunk, hard_br) in enumerate(para):
            chunks.append(inline_md(chunk.strip()))
            if idx < len(para) - 1:
                chunks.append("<br />" if hard_br else " ")
        html_parts.append(f"<p>{''.join(chunks)}</p>")

    close_lists()
    return "\n".join(html_parts)


TEMPLATE = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>HUST Study Assistant v3.0 — IT3120E System Analysis & Design Report</title>
  <style>
    @page {
      size: A4;
      margin: 15mm 14mm 16mm 14mm;
      @bottom-left { content: "HUST Study Assistant v3.0 — IT3120E System Analysis & Design"; font-size: 8.5pt; color: #475569; }
      @bottom-right { content: "Page " counter(page) " / " counter(pages); font-size: 8.5pt; color: #475569; }
    }
    body {
      font-family: "Segoe UI", "DejaVu Sans", Arial, sans-serif;
      font-size: 9.2pt;
      line-height: 1.44;
      color: #0f172a;
      margin: 0;
    }
    .cover-banner {
      border-top: 3pt solid #003B5C;
      border-bottom: 1.5pt solid #003B5C;
      padding: 10pt 0 8pt;
      margin-bottom: 10pt;
      text-align: center;
    }
    .cover-uni { font-size: 11pt; font-weight: 700; color: #003B5C; letter-spacing: 0.4pt; }
    .cover-school { font-size: 9.5pt; color: #475569; margin-top: 2pt; }
    h1 { font-size: 19pt; color: #003B5C; margin: 10pt 0 4pt; text-align: center; }
    h3:first-of-type { text-align: center; color: #334155; font-weight: 600; margin-top: 0; }
    h2 {
      font-size: 13.5pt;
      color: #003B5C;
      margin: 14pt 0 6pt;
      border-bottom: 1.2pt solid #cbd5e1;
      padding-bottom: 3pt;
      break-after: avoid;
      page-break-after: avoid;
    }
    h2.chapter-break { page-break-before: always; break-before: page; }
    h3 { font-size: 10.8pt; color: #0f172a; margin: 10pt 0 4pt; break-after: avoid; page-break-after: avoid; }
    h4 { font-size: 9.8pt; color: #1e40af; margin: 8pt 0 3pt; break-after: avoid; page-break-after: avoid; }
    h5 { font-size: 9.3pt; color: #003B5C; margin: 6pt 0 2pt; break-after: avoid; }
    p { margin: 0 0 6pt; text-align: justify; }
    ul, ol { margin: 0 0 7pt 16pt; padding: 0; }
    li { margin-bottom: 2.5pt; }
    li.sub-li { margin-left: 14pt; list-style-type: circle; }
    code {
      font-family: Consolas, "DejaVu Sans Mono", monospace;
      font-size: 8.2pt;
      background: #f1f5f9;
      padding: 1pt 3pt;
      border-radius: 3pt;
      color: #0f172a;
    }
    pre {
      background: #f8fafc;
      border: 0.8pt solid #cbd5e1;
      padding: 7pt;
      border-radius: 4pt;
      font-size: 7.9pt;
      break-inside: avoid;
    }
    table { width: 100%; border-collapse: collapse; margin: 4.5pt 0 8pt; font-size: 7.8pt; }
    th, td { border: 0.6pt solid #cbd5e1; padding: 3pt 4.5pt; text-align: left; vertical-align: top; }
    th { background: #eff6ff; color: #003B5C; font-weight: 700; }
    tr { break-inside: avoid; }
    figure { margin: 7pt 0 11pt; text-align: center; break-inside: avoid; page-break-inside: avoid; }
    figure img {
      max-width: 100%;
      max-height: 148mm;
      object-fit: contain;
      border: 0.6pt solid #e2e8f0;
      border-radius: 4pt;
      padding: 3pt;
      background: #fff;
    }
    figcaption { font-size: 8.4pt; color: #475569; margin-top: 4pt; font-style: italic; }
    hr { border: none; border-top: 0.8pt solid #cbd5e1; margin: 10pt 0; }
    a { color: #1d4ed8; text-decoration: none; }
  </style>
</head>
<body>
  <div class="cover-banner">
    <div class="cover-uni">HANOI UNIVERSITY OF SCIENCE AND TECHNOLOGY (HUST)</div>
    <div class="cover-school">School of Information and Communication Technology (SoICT) — IT3120E System Analysis &amp; Design</div>
  </div>
  __BODY__
</body>
</html>
"""


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    raw = REPORT_MD.read_text(encoding="utf-8")
    expanded = expand_includes(raw, ROOT)
    body = md_to_html(expanded)
    OUT_HTML.write_text(TEMPLATE.replace("__BODY__", body), encoding="utf-8")
    print(f"Built {OUT_HTML} ({OUT_HTML.stat().st_size // 1024} KB)")

    browser = find_browser()
    with tempfile.TemporaryDirectory(prefix="hust_gpa_pdf_") as tmp_dir:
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
            raise RuntimeError(f"PDF compile failed: {res.stderr}")
    print(f"Compiled {OUT_PDF} ({OUT_PDF.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
