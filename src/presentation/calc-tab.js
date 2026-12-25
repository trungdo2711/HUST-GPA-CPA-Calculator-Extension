// Layer: Presentation — Calculator Tab UI (CSV Auto-Fill Weights, Scope Controls & Results)

(function (root) {
  'use strict';

  function cssEscape(val) {
    if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
      return CSS.escape(String(val));
    }
    return String(val).replace(/([^\w-])/g, '\\$1');
  }

  function createCalcTabView(app, charts) {
    const { constants: C, sanitizer, scoring, calculator } = app.domain;
    const esc = sanitizer.escapeHtml;

    function buildWeightOptionsHtml(selectedVal) {
      return C.WEIGHT_OPTIONS.map(
        (w) => `<option value="${esc(w)}" ${w === selectedVal ? 'selected' : ''}>${esc(scoring.describeWeightLabel(w))}</option>`
      ).join('');
    }

    function buildLetterOptionsHtml(selectedVal) {
      return C.LETTER_OPTIONS.map(
        (l) => `<option value="${esc(l)}" ${l === selectedVal ? 'selected' : ''}>${esc(l)}</option>`
      ).join('');
    }

    function renderCourseRow(c, catalog) {
      const st = app.store.getState();
      const qtText = c.qt !== null && c.qt !== undefined ? c.qt : '-';
      const ckText = c.ck !== null && c.ck !== undefined ? c.ck : '-';
      const tnthText = c.tnth !== null && c.tnth !== undefined ? ` | <b>TN/TH:</b> <span class="hgm-score">${c.tnth}</span>` : '';
      const rowExcluded = st.IDs.has(c.id);
      const removeBtn = `<button type="button" class="hgm-remove-btn" data-remove-id="${esc(c.id)}" title="${rowExcluded ? 'Đưa học phần này trở lại tính toán' : 'Loại học phần này khỏi tính toán'}">${rowExcluded ? '+' : '−'}</button>`;
      const rowExcludedClass = rowExcluded ? ' hgm-row-excluded' : '';
      const saved = st.courseInputs[c.id] || {};

      const def = calculator.resolveDefaultWeight(c, catalog);
      const autoReady = calculator.isCourseAutoReady(c, catalog);

      if (autoReady) {
        const modeVal = saved.mode === 'letter' ? 'letter' : 'auto';
        const customToggleChecked = Boolean(saved.customToggle);
        const customQtVal = saved.customQt !== undefined ? saved.customQt : c.qt !== null ? c.qt : 0;
        const customCkVal = saved.customCk !== undefined ? saved.customCk : c.ck !== null ? c.ck : 0;
        const letterVal = saved.letter || C.LETTER_OPTIONS[0];
        const customWeightChecked = Boolean(saved.customWeightToggle);
        const customWeightVal = C.WEIGHT_OPTIONS.includes(saved.customWeight) ? saved.customWeight : def.weightLabel;

        const badgeClass = def.source === 'csv' ? 'hgm-badge hgm-badge-csv' : 'hgm-badge';
        const badgeText =
          def.source === 'csv'
            ? `Tự động CSV (${def.weightLabel})`
            : `Mặc định MI/SSH (${def.weightLabel})`;

        return `
          <div class="hgm-row hgm-row-auto${rowExcludedClass}" data-id="${esc(c.id)}">
            ${removeBtn}
            <div class="hgm-row-main">
              <span class="hgm-ID">${esc(c.ID)}</span> - <span class="hgm-Name">${esc(c.Name)}</span> (${c.Credit} TC)
              <span class="${badgeClass}">${esc(badgeText)}</span>
            </div>
            <div class="hgm-row-sub"><b>QT:</b> <span class="hgm-score">${qtText}</span> | <b>CK:</b> <span class="hgm-score">${ckText}</span>${tnthText}</div>
            <div class="hgm-row-mode">
              <label><input type="radio" name="mode-${esc(c.id)}" value="auto" ${modeVal === 'auto' ? 'checked' : ''}> <b>Sử dụng điểm QT-CK</b></label>
              <label><input type="radio" name="mode-${esc(c.id)}" value="letter" ${modeVal === 'letter' ? 'checked' : ''}> <b>Nhập điểm chữ</b></label><br>
              <span id="auto-opts-${esc(c.id)}" style="display:${modeVal === 'auto' ? '' : 'none'};">
                <label><input type="checkbox" id="custom-toggle-${esc(c.id)}" ${customToggleChecked ? 'checked' : ''}> <b>Tự nhập điểm QT-CK</b></label>
                <label><input type="checkbox" id="custom-weight-toggle-${esc(c.id)}" ${customWeightChecked ? 'checked' : ''}> <b>Đổi trọng số QT-CK</b></label>
              </span>
            </div>
            <div id="custom-weight-box-${esc(c.id)}" class="hgm-row-input" style="display:${modeVal === 'auto' && customWeightChecked ? '' : 'none'};">
              <b>Trọng số (QT-CK):</b> <select id="custom-weight-input-${esc(c.id)}">${buildWeightOptionsHtml(customWeightVal)}</select>
            </div>
            <div id="custom-box-${esc(c.id)}" class="hgm-row-input" style="display:${modeVal === 'auto' && customToggleChecked ? '' : 'none'};">
              <b>QT giả định:</b> <input type="number" step="0.5" min="0" max="10" id="custom-qt-${esc(c.id)}" value="${esc(customQtVal)}" style="width:64px;">
              <b>CK giả định:</b> <input type="number" step="0.5" min="0" max="10" id="custom-ck-${esc(c.id)}" value="${esc(customCkVal)}" style="width:64px;">
            </div>
            <div id="letter-box-${esc(c.id)}" class="hgm-row-input" style="display:${modeVal === 'letter' ? '' : 'none'};">
              <b>Điểm chữ:</b> <select id="letter-input-${esc(c.id)}">${buildLetterOptionsHtml(letterVal)}</select>
            </div>
          </div>`;
      }

      const canWeight = c.qt !== null && c.qt !== undefined && c.ck !== null && c.ck !== undefined;
      const modeVal = saved.mode === 'letter' ? 'letter' : 'weight';
      const weightVal = saved.weight || def.weightLabel;
      const letterVal = saved.letter || C.LETTER_OPTIONS[0];
      const fakeQtVal = saved.fakeQt !== undefined ? saved.fakeQt : 0;
      const fakeCkVal = saved.fakeCk !== undefined ? saved.fakeCk : 0;

      const csvHintBadge =
        def.source === 'csv'
          ? `<span class="hgm-badge hgm-badge-csv">Gợi ý CSV (${esc(def.weightLabel)})</span>`
          : '';

      const fakeScoreRow = canWeight
        ? ''
        : `<br>${c.qt === null || c.qt === undefined ? `<b>QT giả định:</b> <input type="number" step="0.5" min="0" max="10" id="fake-qt-${esc(c.id)}" value="${esc(fakeQtVal)}" style="width:64px;"> &nbsp;` : ''}${c.ck === null || c.ck === undefined ? `<b>CK giả định:</b> <input type="number" step="0.5" min="0" max="10" id="fake-ck-${esc(c.id)}" value="${esc(fakeCkVal)}" style="width:64px;">` : ''}`;

      return `
        <div class="hgm-row${rowExcludedClass}" data-id="${esc(c.id)}">
          ${removeBtn}
          <div class="hgm-row-main">
            <span class="hgm-ID">${esc(c.ID)}</span> - <span class="hgm-Name">${esc(c.Name)}</span> (${c.Credit} TC)
            ${csvHintBadge}
          </div>
          <div class="hgm-row-sub"><b>QT:</b> <span class="hgm-score">${qtText}</span> | <b>CK:</b> <span class="hgm-score">${ckText}</span>${tnthText}</div>
          <div class="hgm-row-mode">
            <label><input type="radio" name="mode-${esc(c.id)}" value="weight" ${modeVal === 'weight' ? 'checked' : ''}> <b>Chọn trọng số QT-CK</b>${canWeight ? '' : ' (điểm giả định)'}</label>
            <label><input type="radio" name="mode-${esc(c.id)}" value="letter" ${modeVal === 'letter' ? 'checked' : ''}> <b>Nhập điểm chữ</b></label>
          </div>
          <div id="weight-box-${esc(c.id)}" class="hgm-row-input" style="display:${modeVal === 'weight' ? '' : 'none'};">
            <b>Trọng số (QT-CK):</b> <select id="weight-input-${esc(c.id)}">${buildWeightOptionsHtml(weightVal)}</select>${fakeScoreRow}
          </div>
          <div id="letter-box-${esc(c.id)}" class="hgm-row-input" style="display:${modeVal === 'letter' ? '' : 'none'};">
            <b>Điểm chữ:</b> <select id="letter-input-${esc(c.id)}">${buildLetterOptionsHtml(letterVal)}</select>
          </div>
        </div>`;
    }

    function refreshSemesterSummaries() {
      document.querySelectorAll('.hgm-semester').forEach((semEl) => {
        const semKey = semEl.getAttribute('data-sem-key');
        const { done, total } = app.getSemesterProgress(semKey);
        const el = semEl.querySelector('.hgm-semester-summary');
        if (!el) return;
        el.textContent = total ? `${done}/${total} học phần đã cấu hình` : '';
        el.classList.toggle('hgm-summary-done', total > 0 && done === total);
      });
    }

    function renderCourseInputs() {
      const body = document.getElementById('hgm-body');
      if (!body) return;
      const st = app.store.getState();
      const catalog = app.catalogLoader.getCachedCatalog();
      const courses = st.currentCourses;
      const grouped = {};

      courses.forEach((c) => {
        if (!scoring.isCourseEligible(c)) return;
        const groupKey = 's_' + c.semesterKey;
        if (!grouped[groupKey]) grouped[groupKey] = { semesterKey: c.semesterKey, name: c.semesterName, items: [] };
        grouped[groupKey].items.push(c);
      });

      let html = '';
      for (const groupKey of Object.keys(grouped)) {
        const semKey = grouped[groupKey].semesterKey;
        const semExcluded = st.excludedSemesters.has(semKey);
        const semCollapsed = st.collapsedSemesters.has(semKey);
        html += `<div class="hgm-semester${semExcluded ? ' hgm-semester-excluded' : ''}${semCollapsed ? ' hgm-semester-collapsed' : ''}" data-sem-key="${esc(semKey)}">
          <div class="hgm-semester-title" title="Bấm để thu gọn / mở rộng học kỳ này">
            <span class="hgm-chevron">›</span>
            <span class="hgm-semester-name">${esc(grouped[groupKey].name)}</span>
            <span class="hgm-semester-summary"></span>
            <button type="button" class="hgm-remove-btn hgm-remove-semester-btn" data-remove-semester="${esc(semKey)}" title="Loại cả học kỳ này khỏi tính toán">${semExcluded ? '+' : '−'}</button>
          </div>`;
        grouped[groupKey].items.forEach((c) => {
          html += renderCourseRow(c, catalog);
        });
        html += '</div>';
      }
      body.innerHTML = html;

      body.querySelectorAll('.hgm-semester-title').forEach((title) => {
        title.addEventListener('click', () => {
          const semEl = title.parentNode;
          const semKey = semEl.getAttribute('data-sem-key');
          const collapsed = app.store.toggleSemesterCollapsed(semKey);
          semEl.classList.toggle('hgm-semester-collapsed', collapsed);
        });
      });

      body.querySelectorAll('.hgm-remove-semester-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const semKey = btn.getAttribute('data-remove-semester');
          const semEl = body.querySelector(`.hgm-semester[data-sem-key="${cssEscape(semKey)}"]`);
          const excluded = app.store.toggleSemesterExcluded(semKey);
          if (semEl) semEl.classList.toggle('hgm-semester-excluded', excluded);
          btn.textContent = excluded ? '+' : '−';
          btn.title = excluded ? 'Đưa học kỳ này trở lại tính toán' : 'Loại cả học kỳ này khỏi tính toán';
        });
      });

      body.querySelectorAll('.hgm-remove-btn[data-remove-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-remove-id');
          const rowEl = body.querySelector(`.hgm-row[data-id="${cssEscape(id)}"]`);
          const excluded = app.store.toggleCourseExcluded(id);
          if (rowEl) rowEl.classList.toggle('hgm-row-excluded', excluded);
          btn.textContent = excluded ? '+' : '−';
          btn.title = excluded ? 'Đưa học phần này trở lại tính toán' : 'Loại học phần này khỏi tính toán';
        });
      });

      courses.forEach((c) => {
        if (!scoring.isCourseEligible(c)) return;
        const autoReady = calculator.isCourseAutoReady(c, catalog);
        const radios = body.querySelectorAll(`input[name="mode-${cssEscape(c.id)}"]`);

        if (autoReady) {
          radios.forEach((r) => {
            r.addEventListener('change', () => {
              const letterBox = document.getElementById(`letter-box-${c.id}`);
              const customBox = document.getElementById(`custom-box-${c.id}`);
              const toggle = document.getElementById(`custom-toggle-${c.id}`);
              const weightToggle = document.getElementById(`custom-weight-toggle-${c.id}`);
              const weightBox = document.getElementById(`custom-weight-box-${c.id}`);
              const optsWrap = document.getElementById(`auto-opts-${c.id}`);
              if (r.value === 'auto') {
                if (letterBox) letterBox.style.display = 'none';
                if (optsWrap) optsWrap.style.display = '';
                if (customBox) customBox.style.display = toggle && toggle.checked ? '' : 'none';
                if (weightBox) weightBox.style.display = weightToggle && weightToggle.checked ? '' : 'none';
              } else {
                if (letterBox) letterBox.style.display = '';
                if (optsWrap) optsWrap.style.display = 'none';
                if (customBox) customBox.style.display = 'none';
                if (weightBox) weightBox.style.display = 'none';
              }
              app.store.setCourseInputValue(c.id, 'mode', r.value);
            });
          });

          const toggle = document.getElementById(`custom-toggle-${c.id}`);
          if (toggle) {
            toggle.addEventListener('change', () => {
              const box = document.getElementById(`custom-box-${c.id}`);
              if (box) box.style.display = toggle.checked ? '' : 'none';
              app.store.setCourseInputValue(c.id, 'customToggle', toggle.checked);
            });
          }
          const weightToggle = document.getElementById(`custom-weight-toggle-${c.id}`);
          if (weightToggle) {
            weightToggle.addEventListener('change', () => {
              const box = document.getElementById(`custom-weight-box-${c.id}`);
              if (box) box.style.display = weightToggle.checked ? '' : 'none';
              app.store.setCourseInputValue(c.id, 'customWeightToggle', weightToggle.checked);
            });
          }
          const cwInput = document.getElementById(`custom-weight-input-${c.id}`);
          if (cwInput) cwInput.addEventListener('change', () => app.store.setCourseInputValue(c.id, 'customWeight', cwInput.value));
          const cQt = document.getElementById(`custom-qt-${c.id}`);
          if (cQt) cQt.addEventListener('input', () => app.store.setCourseInputValue(c.id, 'customQt', cQt.value));
          const cCk = document.getElementById(`custom-ck-${c.id}`);
          if (cCk) cCk.addEventListener('input', () => app.store.setCourseInputValue(c.id, 'customCk', cCk.value));
          const lIn = document.getElementById(`letter-input-${c.id}`);
          if (lIn) lIn.addEventListener('change', () => app.store.setCourseInputValue(c.id, 'letter', lIn.value));
        } else {
          radios.forEach((r) => {
            r.addEventListener('change', () => {
              const weightBox = document.getElementById(`weight-box-${c.id}`);
              const letterBox = document.getElementById(`letter-box-${c.id}`);
              if (r.value === 'weight') {
                if (weightBox) weightBox.style.display = '';
                if (letterBox) letterBox.style.display = 'none';
              } else {
                if (weightBox) weightBox.style.display = 'none';
                if (letterBox) letterBox.style.display = '';
              }
              app.store.setCourseInputValue(c.id, 'mode', r.value);
            });
          });

          const wIn = document.getElementById(`weight-input-${c.id}`);
          if (wIn) wIn.addEventListener('change', () => app.store.setCourseInputValue(c.id, 'weight', wIn.value));
          const lIn = document.getElementById(`letter-input-${c.id}`);
          if (lIn) lIn.addEventListener('change', () => app.store.setCourseInputValue(c.id, 'letter', lIn.value));
          const fQt = document.getElementById(`fake-qt-${c.id}`);
          if (fQt) fQt.addEventListener('input', () => app.store.setCourseInputValue(c.id, 'fakeQt', fQt.value));
          const fCk = document.getElementById(`fake-ck-${c.id}`);
          if (fCk) fCk.addEventListener('input', () => app.store.setCourseInputValue(c.id, 'fakeCk', fCk.value));
        }
      });

      refreshSemesterSummaries();
    }

    function renderReport(report) {
      const container = document.getElementById('hgm-result');
      if (!container) return;
      if (!report) {
        container.innerHTML = '';
        return;
      }

      const showScore10 = report.showScore10;
      const colorLevel = ['#2e7d32', '#f9a825', '#ef6c00', '#c0272d'];

      // 100% consistent Vietnamese GPA table
      let gpaHtml =
        '<h3>GPA theo học kỳ</h3><table class="hgm-table"><tr><th>Học kỳ</th><th>GPA (hệ 4)</th>' +
        (showScore10 ? '<th>GPA (hệ 10)</th>' : '') +
        '<th>Số TC</th><th>Nhận xét</th></tr>';
      report.gpaBySemester.forEach((s) => {
        const s10Cell = showScore10 ? `<td>${s.gpa10.toFixed(2)}</td>` : '';
        gpaHtml += `<tr><td>${esc(s.name)}</td><td>${s.gpa.toFixed(2)}</td>${s10Cell}<td>${s.tinChi}</td><td>${esc(scoring.note(s.gpa))}</td></tr>`;
      });
      gpaHtml += '</table>';

      let warningHtml = `
        <h3>Cảnh cáo học tập</h3>
        <div class="hgm-warning-summary" style="border-left-color:${colorLevel[report.canhCaoHienTai.newLevel]}">
          <div>Tổng số tín chỉ đang nợ: <b>${report.canhCaoHienTai.Y}</b> tín chỉ</div>
          <div>Mức cảnh cáo hiện tại: <b style="color:${colorLevel[report.canhCaoHienTai.newLevel]}">Mức ${report.canhCaoHienTai.newLevel}</b>${report.canhCaoHienTai.newLevel === 3 ? ' — nguy cơ buộc thôi học nếu tiếp tục bị mức 3 kỳ tiếp theo' : ''}</div>
        </div>
        <table class="hgm-table"><tr><th>Học kỳ</th><th>Số TC nợ trong kỳ (X)</th><th>Tổng TC đang nợ (Y)</th><th>Mức cảnh cáo</th></tr>`;
      report.historyCanhCao.forEach((it) => {
        const semName =
          esc(it.semesterName) +
          (it.isKyHe ? ' <span style="color:#999;font-weight:400;font-style:italic;">(không xét cảnh cáo)</span>' : '');
        warningHtml += `<tr><td>${semName}</td><td>${it.X}</td><td>${it.Y}</td><td style="color:${colorLevel[it.newLevel]};font-weight:700;">Mức ${it.newLevel}</td></tr>`;
      });
      warningHtml += '</table>';

      const cpa10Text = showScore10 ? ` | CPA hệ 10: <b>${report.cpa10.toFixed(2)}</b>` : '';
      let cpaHtml = `<h3>CPA toàn khóa</h3>
        <div class="hgm-cpa-value">CPA hệ 4: <b>${report.cpa.toFixed(2)}</b>${cpa10Text} (tổng ${report.totalCredit_CPA} tín chỉ, ${report.distinctCourses.length} học phần)</div>
        <div class="hgm-cpa-message">${esc(scoring.note(report.cpa))}</div>
        <table class="hgm-table"><tr><th>Mã HP</th><th>Tên học phần</th><th>TC</th><th>Trọng số</th><th>Điểm chữ</th><th>Hệ 4</th>${showScore10 ? '<th>Hệ 10</th>' : ''}</tr>`;
      report.distinctCourses.forEach((it) => {
        const failClass = it.scoreLetter === 'F' ? ' class="hgm-tr-fail"' : '';
        const s10Cell = showScore10 ? `<td class="hgm-score">${scoring.convertScale4To10(it.score4).toFixed(2)}</td>` : '';
        cpaHtml += `<tr${failClass}><td class="hgm-ID">${esc(it.ID)}</td><td class="hgm-Name">${esc(it.Name)}</td><td>${it.Credit}</td><td>${esc(it.weightLabel || '-')}</td><td class="hgm-score">${esc(it.scoreLetter)}</td><td class="hgm-score">${it.score4.toFixed(2)}</td>${s10Cell}</tr>`;
      });
      cpaHtml += '</table>';

      const isDark = app.store.getState().darkMode;
      const { labels, pointLabels, gpaValues, cpaValues } = report.chartData;
      const chartHtml =
        '<h3>Biểu đồ GPA / CPA theo học kỳ</h3>' +
        charts.renderChartCard('GPA - Điểm trung bình học kỳ', labels, gpaValues, '#c0272d', 'gpa-chart', pointLabels, isDark, false) +
        charts.renderChartCard('CPA - Điểm trung bình tích lũy', labels, cpaValues, '#c0272d', 'cpa-chart', pointLabels, isDark, false);

      container.innerHTML = gpaHtml + warningHtml + cpaHtml + chartHtml;
      charts.attachChartTooltips(container);
    }

    return Object.freeze({
      renderCourseInputs,
      refreshSemesterSummaries,
      renderReport,
    });
  }

  root.__hustGpa.presentation = root.__hustGpa.presentation || {};
  root.__hustGpa.presentation.calcTab = Object.freeze({ createCalcTabView });
})(typeof globalThis !== 'undefined' ? globalThis : this);
