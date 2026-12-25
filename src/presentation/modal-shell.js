// Layer: Presentation — Modal Shell, 4-Tab Navigation, FAB & Dark Mode Switch

(function (root) {
  'use strict';

  function createModalShell(app, { charts, calcTab, lookupTab, miTab, plannerTab }) {
    let unsubscribeStore = null;

    function switchTab(name) {
      document.querySelectorAll('#hust-gpa-modal .hgm-tab-btn').forEach((b) => {
        b.classList.toggle('hgm-tab-active', b.dataset.tab === name);
      });
      document.querySelectorAll('#hust-gpa-modal .hgm-tab-panel').forEach((p) => {
        p.style.display = p.dataset.tab === name ? '' : 'none';
      });
      if (name === 'lookup') {
        const input = document.getElementById('hgm-lookup-input');
        if (input) input.focus();
      } else if (name === 'planner') {
        plannerTab.renderResult();
      }
    }

    function setExportButtonsEnabled(enabled) {
      const pdfBtn = document.getElementById('hgm-export-pdf');
      const excelBtn = document.getElementById('hgm-export-excel');
      if (pdfBtn) pdfBtn.disabled = !enabled;
      if (excelBtn) excelBtn.disabled = !enabled;
    }

    function closeModal() {
      if (unsubscribeStore) {
        unsubscribeStore();
        unsubscribeStore = null;
      }
      const existing = document.getElementById('hust-gpa-overlay');
      if (existing) existing.remove();
    }

    async function openModal() {
      const loaded = await app.loadTranscriptAndCatalog();
      if (!loaded.ok) {
        alert('Không tìm thấy bảng điểm trên trang. Hãy đảm bảo bạn đang ở trang "Xem điểm" và bảng đã load xong.');
        return;
      }

      closeModal();

      const overlay = document.createElement('div');
      overlay.id = 'hust-gpa-overlay';

      const modal = document.createElement('div');
      modal.id = 'hust-gpa-modal';

      modal.innerHTML = `
        <div class="hgm-header">
          <h2>HUST Study Assistant <span class="hgm-ver">v3.0</span></h2>
          <div class="hgm-header-actions">
            <label class="hgm-theme-switch" title="Chuyển giao diện sáng/tối">
              <input type="checkbox" id="hgm-dark-toggle">
              <span class="hgm-theme-switch-track">
                <span class="hgm-theme-switch-thumb" id="hgm-dark-toggle-thumb">☀️</span>
              </span>
            </label>
            <button type="button" id="hgm-close">✕</button>
          </div>
        </div>
        <div class="hgm-tabs">
          <button type="button" class="hgm-tab-btn hgm-tab-active" data-tab="calc">🧮 Tính GPA / CPA</button>
          <button type="button" class="hgm-tab-btn" data-tab="lookup">🔎 Tra cứu trọng số</button>
          <button type="button" class="hgm-tab-btn" data-tab="mi">📐 Tính điểm MI</button>
          <button type="button" class="hgm-tab-btn" data-tab="planner">🎯 Hoạch định CPA</button>
        </div>
        <div class="hgm-tab-panel" data-tab="mi" style="display:none;">
          ${miTab.buildHtml()}
        </div>
        <div class="hgm-tab-panel" data-tab="lookup" style="display:none;">
          <div class="hgm-lookup-bar">
            <input type="text" id="hgm-lookup-input" placeholder="Nhập mã học phần hoặc tên học phần..." autocomplete="off">
          </div>
          <div id="hgm-lookup-results"></div>
        </div>
        <div class="hgm-tab-panel" data-tab="planner" style="display:none;">
          ${plannerTab.buildHtml()}
        </div>
        <div class="hgm-tab-panel" data-tab="calc">
          <div class="hgm-note">
            <b>Tự động áp dụng trọng số QT-CK</b> từ danh mục 8.174 học phần HUST (hỗ trợ cả tỷ lệ 25-75, 35-65, 0-100).
            Bạn vẫn có thể tự nhập điểm giả định, đổi trọng số hoặc chuyển sang nhập điểm chữ bất cứ lúc nào.
          </div>
          <div class="hgm-upload-bar">
            <button type="button" id="hgm-load-data" class="hgm-export-btn">📂 Upload dữ liệu điểm đã lưu</button>
            <input type="file" id="hgm-load-data-input" accept="application/json,.json" style="display:none;">
          </div>
          <div id="hgm-body"></div>
          <div class="hgm-option-row hgm-option-row-center">
            <label><input type="checkbox" id="hgm-show-score10"> <b>Quy đổi cả điểm hệ 10</b> (theo QĐ 3320/QĐ-ĐHBK-ĐTĐH, áp dụng cho GPA/CPA)</label>
          </div>
          <div class="hgm-footer">
            <div class="hgm-footer-row">
              <button type="button" id="hgm-save-data" class="hgm-export-btn">💾 Lưu dữ liệu điểm đã nhập</button>
            </div>
            <div class="hgm-footer-row">
              <button type="button" id="hgm-calc">Tính GPA / CPA</button>
              <button type="button" id="hgm-export-pdf" class="hgm-export-btn" disabled>📄 Xuất PDF</button>
              <button type="button" id="hgm-export-excel" class="hgm-export-btn" disabled>📊 Xuất Excel</button>
            </div>
          </div>
          <div id="hgm-result"></div>
        </div>
        <div class="hgm-credit">HUST Study Assistant v3.0 — Client-Side 4-Layer Architecture (MIT License)</div>`;

      overlay.appendChild(modal);
      document.body.appendChild(overlay);

      const st = app.store.getState();
      const darkToggleInput = document.getElementById('hgm-dark-toggle');
      const darkToggleThumb = document.getElementById('hgm-dark-toggle-thumb');
      const applyDarkMode = (isDark) => {
        modal.classList.toggle('hgm-dark', isDark);
        darkToggleInput.checked = isDark;
        darkToggleThumb.textContent = isDark ? '🌙' : '☀️';
      };
      applyDarkMode(st.darkMode);

      const score10Checkbox = document.getElementById('hgm-show-score10');
      score10Checkbox.checked = Boolean(st.showScore10);
      score10Checkbox.addEventListener('change', () => app.store.setShowScore10(score10Checkbox.checked));

      darkToggleInput.addEventListener('change', () => {
        const isDark = darkToggleInput.checked;
        applyDarkMode(isDark);
        app.store.setDarkMode(isDark);
      });

      // Observer subscription: eliminates v2.0 cyclic dependency state -> ui
      unsubscribeStore = app.store.subscribe((eventType, nextState) => {
        if (eventType === 'courseInput:changed' || eventType === 'courseExclusion:changed') {
          calcTab.refreshSemesterSummaries();
        } else if (eventType === 'theme:changed' && nextState.lastReport) {
          calcTab.renderReport(nextState.lastReport);
        } else if (eventType === 'report:computed') {
          calcTab.renderReport(nextState.lastReport);
          setExportButtonsEnabled(Boolean(nextState.lastReport));
          plannerTab.renderResult();
        } else if (eventType === 'backup:restored') {
          score10Checkbox.checked = Boolean(nextState.showScore10);
          calcTab.renderCourseInputs();
          calcTab.renderReport(null);
          setExportButtonsEnabled(false);
          plannerTab.renderResult();
        }
      });

      modal.querySelectorAll('.hgm-tab-btn').forEach((b) => {
        b.addEventListener('click', () => switchTab(b.dataset.tab));
      });

      lookupTab.mount();
      miTab.mount();
      plannerTab.mount();
      calcTab.renderCourseInputs();

      document.getElementById('hgm-close').addEventListener('click', closeModal);
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal();
      });

      document.getElementById('hgm-calc').addEventListener('click', () => {
        const res = app.computeTranscriptReport();
        if (!res.ok) alert(res.message);
      });

      document.getElementById('hgm-export-pdf').addEventListener('click', async () => {
        try {
          await app.exportPdf(charts.buildLineChartSvg);
        } catch (err) {
          alert(err.message);
        }
      });

      document.getElementById('hgm-export-excel').addEventListener('click', () => {
        try {
          app.exportExcel();
        } catch (err) {
          alert(err.message);
        }
      });

      document.getElementById('hgm-save-data').addEventListener('click', () => {
        app.exportBackup();
      });

      const loadDataInput = document.getElementById('hgm-load-data-input');
      document.getElementById('hgm-load-data').addEventListener('click', () => loadDataInput.click());
      loadDataInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) {
          try {
            const res = await app.importBackup(file, (savedId, currentId) =>
              confirm(`File này được lưu cho MSSV ${savedId}, nhưng bạn đang đăng nhập MSSV ${currentId}. Vẫn nạp dữ liệu?`)
            );
            if (res.ok) {
              alert('Đã nạp dữ liệu điểm đã lưu thành công! Bấm "Tính GPA / CPA" để xem kết quả.');
            } else if (res.error !== 'CANCELLED_BY_USER') {
              alert(res.message);
            }
          } catch (err) {
            alert(err.message);
          }
        }
        e.target.value = '';
      });
    }

    function buildFloatingButton() {
      if (document.getElementById('hust-gpa-fab')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'hust-gpa-fab';
      btn.textContent = '🎓 HUST Study Assistant';
      btn.addEventListener('click', openModal);
      document.body.appendChild(btn);
    }

    return Object.freeze({
      buildFloatingButton,
      openModal,
      closeModal,
      switchTab,
    });
  }

  root.__hustGpa.presentation = root.__hustGpa.presentation || {};
  root.__hustGpa.presentation.modalShell = Object.freeze({ createModalShell });
})(typeof globalThis !== 'undefined' ? globalThis : this);
