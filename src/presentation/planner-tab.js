// Layer: Presentation — Target CPA Planner & Optimal Retake Advisor Tab UI (UC010)

(function (root) {
  'use strict';

  function createPlannerTabView(app) {
    const { constants: C, sanitizer } = app.domain;
    const esc = sanitizer.escapeHtml;

    function buildHtml() {
      const p = app.store.getState().plannerInputs;
      const retakeOpts = ['A+', 'A', 'B+', 'B', 'C+']
        .map((l) => `<option value="${l}" ${l === p.retakeTargetLetter ? 'selected' : ''}>${l} (${C.LETTER_TO_4[l].toFixed(1)})</option>`)
        .join('');

      return `
        <div class="hgm-mi-note">
          <b>Hoạch định mục tiêu CPA (Target CPA Planner):</b> Tính điểm trung bình GPA cần đạt trong các tín chỉ còn lại và xếp hạng học phần nên học cải thiện cho hiệu quả tăng CPA cao nhất.
          Nếu đã bấm <b>Tính GPA / CPA</b>, hệ thống sẽ tự động lấy CPA hiện tại và danh sách học phần của bạn.
        </div>
        <div class="hgm-planner-presets">
          <span>Mục tiêu nhanh:</span>
          <button type="button" class="hgm-preset-btn" data-target="2.50">Khá (2.50)</button>
          <button type="button" class="hgm-preset-btn" data-target="3.20">Giỏi (3.20)</button>
          <button type="button" class="hgm-preset-btn" data-target="3.60">Xuất sắc (3.60)</button>
        </div>
        <div class="hgm-mi-grid">
          <label class="hgm-mi-field">
            <span class="hgm-mi-label">CPA mục tiêu <small>(0.00 – 4.00)</small></span>
            <input type="number" id="hgm-plan-target" min="0" max="4" step="0.05" value="${esc(p.targetCpa)}">
          </label>
          <label class="hgm-mi-field">
            <span class="hgm-mi-label">Số tín chỉ mới còn lại <small>(0 – 200)</small></span>
            <input type="number" id="hgm-plan-remaining" min="0" max="200" step="1" value="${esc(p.remainingCredits)}">
          </label>
          <label class="hgm-mi-field">
            <span class="hgm-mi-label">Mức điểm mục tiêu khi học cải thiện</span>
            <select id="hgm-plan-retake-letter">${retakeOpts}</select>
          </label>
        </div>
        <div class="hgm-mi-grid" id="hgm-plan-manual-row">
          <label class="hgm-mi-field">
            <span class="hgm-mi-label">CPA hiện tại (tùy chọn nhập tay)</span>
            <input type="number" id="hgm-plan-cur-cpa" min="0" max="4" step="0.01" placeholder="Tự động từ tab Tính GPA/CPA" value="${esc(p.manualCurrentCpa)}">
          </label>
          <label class="hgm-mi-field">
            <span class="hgm-mi-label">Tín chỉ tích lũy hiện tại (nhập tay)</span>
            <input type="number" id="hgm-plan-cur-credits" min="0" max="300" step="1" placeholder="Tự động từ tab Tính GPA/CPA" value="${esc(p.manualCurrentCredits)}">
          </label>
        </div>
        <div id="hgm-plan-result"></div>`;
    }

    function renderResult() {
      const out = document.getElementById('hgm-plan-result');
      if (!out) return;
      const { plan, syncedFromTranscript } = app.evaluateTargetCpaPlan();

      if (!plan.ok) {
        const msg =
          plan.error === 'NO_CREDITS'
            ? 'Hãy bấm <b>Tính GPA / CPA</b> ở tab đầu tiên (hoặc nhập tay CPA & số tín chỉ hiện tại) để lập kế hoạch.'
            : 'Vui lòng nhập CPA mục tiêu hợp lệ trong khoảng 0.00 đến 4.00.';
        out.innerHTML = `<div class="hgm-lookup-hint">${msg}</div>`;
        return;
      }

      const sourceNote = syncedFromTranscript
        ? `<span class="hgm-badge hgm-badge-csv">Đồng bộ từ bảng điểm (${plan.currentCredits} TC · CPA ${plan.currentCpa.toFixed(2)})</span>`
        : `<span class="hgm-badge">Dữ liệu nhập tay (${plan.currentCredits} TC · CPA ${plan.currentCpa.toFixed(2)})</span>`;

      let bannerClass = 'hgm-plan-ok';
      let headline = '';
      let subline = '';

      if (plan.status === 'ALREADY_ACHIEVED') {
        headline = `Đã đạt mục tiêu CPA ≥ ${plan.targetCpa.toFixed(2)} (${plan.targetTier.labelVi})!`;
        subline =
          plan.remainingCredits > 0
            ? `Ngay cả ở mức tối thiểu, bạn đang giữ lợi thế tốt. CPA tối đa có thể đạt: <b>${plan.maxAchievableCpaNoRetake.toFixed(2)}</b>.`
            : `CPA hiện tại của bạn là <b>${plan.currentCpa.toFixed(2)}</b>.`;
      } else if (plan.status === 'FEASIBLE') {
        headline = `Khả thi: cần đạt GPA trung bình ≥ ${plan.requiredGpa.toFixed(2)} / 4.00 trong ${plan.remainingCredits} TC còn lại`;
        subline = `Nếu đạt toàn bộ điểm A (4.0) ở các môn mới, CPA tối đa không cần học lại là <b>${plan.maxAchievableCpaNoRetake.toFixed(2)}</b> (tổng ${plan.totalFinalCredits} TC).`;
      } else {
        bannerClass = 'hgm-plan-warn';
        headline = `Không thể đạt CPA ${plan.targetCpa.toFixed(2)} nếu chỉ học môn mới (tối đa ${plan.maxAchievableCpaNoRetake.toFixed(2)})`;
        subline = `Thiếu <b>${plan.pointDeficit.toFixed(2)}</b> điểm×tín chỉ — cần kết hợp <b>học cải thiện</b> các học phần điểm thấp bên dưới.`;
      }

      let subsetHtml = '';
      if (plan.status === 'RETAKE_REQUIRED' && plan.recommendedSubset.length > 0) {
        const names = plan.recommendedSubset
          .map((c) => `<b>${esc(c.ID)}</b> (${esc(c.currentLetter)}→${esc(c.targetLetter)}, +${c.deltaCpaFinal.toFixed(3)} CPA)`)
          .join(', ');
        subsetHtml = `<div class="hgm-plan-subset">${
          plan.achievableWithRetakes
            ? `Gợi ý tối ưu ít môn nhất (đạt mục tiêu): ${names}.`
            : `Ngay cả khi cải thiện tất cả các môn gợi ý sang ${esc(plan.retakeTargetLetter)}, tổng điểm vẫn chưa đủ mốc ${plan.targetCpa.toFixed(2)}.`
        }</div>`;
      }

      let tableHtml = '';
      if (plan.retakeCandidates.length > 0) {
        const top = plan.retakeCandidates.slice(0, 10);
        const rows = top
          .map(
            (c, idx) => `<tr${c.clearsDebt ? ' class="hgm-tr-fail"' : ''}>
              <td>${idx + 1}</td>
              <td class="hgm-ID">${esc(c.ID)}</td>
              <td class="hgm-Name">${esc(c.Name)}</td>
              <td>${c.Credit}</td>
              <td><b>${esc(c.currentLetter)}</b> → <b>${esc(c.targetLetter)}</b></td>
              <td>+${c.deltaCpaFinal.toFixed(3)}</td>
              <td>${c.clearsDebt ? 'Xóa nợ tín chỉ' : 'Nâng CPA'}</td>
            </tr>`
          )
          .join('');
        tableHtml = `
          <h4 class="hgm-plan-subtitle">Top học phần nên học cải thiện (xếp theo mức tăng CPA)</h4>
          <table class="hgm-table">
            <thead><tr><th>#</th><th>Mã HP</th><th>Tên học phần</th><th>TC</th><th>Cải thiện</th><th>Δ CPA</th><th>Tác dụng</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>`;
      }

      out.innerHTML = `
        <div style="margin-bottom:8px;">${sourceNote}</div>
        <div class="hgm-plan-banner ${bannerClass}">
          <div class="hgm-plan-headline">${headline}</div>
          <div class="hgm-plan-subline">${subline}</div>
          ${subsetHtml}
        </div>
        ${tableHtml}`;
    }

    function mount() {
      const bindInput = (id, field) => {
        const el = document.getElementById(id);
        if (!el) return;
        const ev = el.tagName === 'SELECT' ? 'change' : 'input';
        el.addEventListener(ev, () => {
          app.store.setPlannerInput(field, el.value);
          renderResult();
        });
      };

      bindInput('hgm-plan-target', 'targetCpa');
      bindInput('hgm-plan-remaining', 'remainingCredits');
      bindInput('hgm-plan-retake-letter', 'retakeTargetLetter');
      bindInput('hgm-plan-cur-cpa', 'manualCurrentCpa');
      bindInput('hgm-plan-cur-credits', 'manualCurrentCredits');

      document.querySelectorAll('.hgm-preset-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.getAttribute('data-target');
          const targetEl = document.getElementById('hgm-plan-target');
          if (targetEl) targetEl.value = val;
          app.store.setPlannerInput('targetCpa', val);
          renderResult();
        });
      });

      renderResult();
    }

    return Object.freeze({ buildHtml, mount, renderResult });
  }

  root.__hustGpa.presentation = root.__hustGpa.presentation || {};
  root.__hustGpa.presentation.plannerTab = Object.freeze({ createPlannerTabView });
})(typeof globalThis !== 'undefined' ? globalThis : this);
