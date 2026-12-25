// Layer: Presentation — MI Component Grade Calculator Tab UI (UC008)

(function (root) {
  'use strict';

  function createMiTabView(app) {
    const { constants: C, sanitizer } = app.domain;
    const esc = sanitizer.escapeHtml;
    const fmt = (x) => (Math.round(x * 100) / 100).toString();

    function buildHtml() {
      const saved = app.store.getState().miCalcInputs;
      const selects = Object.keys(C.MI_FIELDS)
        .map((k) => {
          const f = C.MI_FIELDS[k];
          const opts = f.values
            .map((v) => `<option value="${v}" ${String(v) === String(saved[k]) ? 'selected' : ''}>${v}</option>`)
            .join('');
          return `<label class="hgm-mi-field"><span class="hgm-mi-label">${esc(f.label)} <small>(${esc(f.hint)})</small></span>
            <select id="hgm-mi-${k}">${opts}</select></label>`;
        })
        .join('');

      return `
        <div class="hgm-mi-note">
          Dành cho học phần khối <b>MI</b>. Điểm quá trình (QT) = <b>Chuyên cần + Lên bảng + 0.2 × Số hóa + 0.6 × Giữa kỳ ÷ 3</b>, làm tròn đến 0.5.
          Điểm học phần = <b>0.5 × QT + 0.5 × CK</b>, làm tròn đến 0.1. QT hoặc CK dưới 3 thì học phần bị F.
        </div>
        <div class="hgm-mi-grid">
          ${selects}
          <label class="hgm-mi-field"><span class="hgm-mi-label">Cuối kỳ (CK) <small>0|0.5|1|...|9.5|10</small></span>
            <input type="number" id="hgm-mi-ck" min="0" max="10" step="0.5" placeholder="Nhập điểm CK" value="${esc(saved.ck)}"></label>
        </div>
        <div id="hgm-mi-result"></div>`;
    }

    function renderResult() {
      const out = document.getElementById('hgm-mi-result');
      if (!out) return;
      const ckEl = document.getElementById('hgm-mi-ck');
      const { result: r, ckError } = app.evaluateMiGrade();
      if (ckEl) ckEl.classList.toggle('hgm-mi-invalid', ckError !== '');

      const rows = [];
      rows.push(`<tr><td>Điểm quá trình (QT)</td><td class="hgm-mi-val${r.qtFail ? ' hgm-mi-bad' : ''}">${fmt(r.qt)}</td>
        <td class="hgm-mi-sub">trước khi làm tròn: ${fmt(r.qtRaw)}${r.qtFail ? ' — <b>liệt QT (&lt; 3)</b>' : ''}</td></tr>`);
      if (r.score !== null) {
        rows.push(`<tr><td>Điểm cuối kỳ (CK)</td><td class="hgm-mi-val${r.ckFail ? ' hgm-mi-bad' : ''}">${fmt(r.ck)}</td>
          <td class="hgm-mi-sub">${r.ckFail ? '<b>liệt CK (&lt; 3)</b>' : ''}</td></tr>`);
        rows.push(`<tr><td>Điểm học phần</td><td class="hgm-mi-val${r.letter === 'F' ? ' hgm-mi-bad' : ''}">${fmt(r.score)}</td><td class="hgm-mi-sub"></td></tr>`);
        rows.push(`<tr><td>Điểm chữ</td><td class="hgm-mi-val${r.letter === 'F' ? ' hgm-mi-bad' : ''}">${esc(r.letter)}</td><td class="hgm-mi-sub">${r.letter === 'F' && (r.qtFail || r.ckFail) ? 'học phần bị F do liệt QT/CK' : ''}</td></tr>`);
        rows.push(`<tr><td>Điểm thang 4</td><td class="hgm-mi-val${r.letter === 'F' ? ' hgm-mi-bad' : ''}">${r.score4.toFixed(1)}</td><td class="hgm-mi-sub"></td></tr>`);
      }

      const hint = ckError
        ? `<div class="hgm-mi-error">${esc(ckError)}</div>`
        : r.score === null
          ? '<div class="hgm-lookup-hint">Nhập điểm cuối kỳ (CK) để tính điểm học phần.</div>'
          : '';
      out.innerHTML = `<table class="hgm-mi-table"><tbody>${rows.join('')}</tbody></table>${hint}`;
    }

    function mount() {
      Object.keys(C.MI_FIELDS).forEach((k) => {
        const el = document.getElementById(`hgm-mi-${k}`);
        if (!el) return;
        el.addEventListener('change', () => {
          app.store.setMiInput(k, el.value);
          renderResult();
        });
      });
      const ck = document.getElementById('hgm-mi-ck');
      if (ck) {
        ck.addEventListener('input', () => {
          app.store.setMiInput('ck', ck.value);
          renderResult();
        });
      }
      renderResult();
    }

    return Object.freeze({ buildHtml, mount, renderResult });
  }

  root.__hustGpa.presentation = root.__hustGpa.presentation || {};
  root.__hustGpa.presentation.miTab = Object.freeze({ createMiTabView });
})(typeof globalThis !== 'undefined' ? globalThis : this);
