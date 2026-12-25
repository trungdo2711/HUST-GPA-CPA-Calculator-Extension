// Layer: Presentation — Course Weight Lookup Tab UI (UC007)

(function (root) {
  'use strict';

  function createLookupTabView(app) {
    const { sanitizer, courseIndex } = app.domain;
    const esc = sanitizer.escapeHtml;

    function renderRows(container, query, searchResult) {
      if (!query.trim()) {
        container.innerHTML =
          '<div class="hgm-lookup-hint">Nhập mã học phần (VD: <b>MI1010</b>) hoặc tên học phần (VD: <b>giải tích</b>) để tra cứu trọng số QT-CK (8.174 học phần HUST). Có thể gõ không dấu.</div>';
        return;
      }
      if (!searchResult || searchResult.total === 0) {
        container.innerHTML = '<div class="hgm-lookup-hint">Không tìm thấy học phần phù hợp.</div>';
        return;
      }
      const rows = searchResult.items
        .map((c) => {
          const qtPct = courseIndex.formatWeightPercent(c.qtWeight);
          const ckPct = courseIndex.formatWeightPercent(c.ckWeight);
          return `<tr>
            <td class="hgm-ID">${esc(c.courseCode)}</td>
            <td class="hgm-Name">${esc(c.courseName)}</td>
            <td>${c.credits}</td>
            <td>${c.tuitionCredits}</td>
            <td class="hgm-lookup-weight">${qtPct}% - ${ckPct}%</td>
            <td>${c.weightLabel ? esc(c.weightLabel) : '<span class="hgm-lookup-na">Không có sẵn</span>'}</td>
          </tr>`;
        })
        .join('');
      const more =
        searchResult.total > searchResult.items.length
          ? ` (hiển thị ${searchResult.items.length} kết quả đầu, hãy gõ cụ thể hơn)`
          : '';
      container.innerHTML = `
        <div class="hgm-lookup-count">Tìm thấy <b>${searchResult.total}</b> học phần${more}</div>
        <div class="hgm-lookup-scroll">
          <table class="hgm-lookup-table">
            <thead><tr>
              <th>Mã HP</th><th>Tên học phần</th><th>TC</th><th>TCHP</th>
              <th>Trọng số QT - CK</th><th>Tự động ở tab Tính điểm</th>
            </tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;
    }

    function mount() {
      const input = document.getElementById('hgm-lookup-input');
      const out = document.getElementById('hgm-lookup-results');
      if (!input || !out) return;
      out.innerHTML = '<div class="hgm-lookup-hint">Đang tải danh mục học phần...</div>';

      app.catalogLoader
        .loadCatalog()
        .then(() => {
          const runSearch = async () => {
            const res = await app.searchCatalog(input.value);
            renderRows(out, input.value, res);
          };
          input.addEventListener('input', runSearch);
          runSearch();
        })
        .catch((e) => {
          out.innerHTML = `<div class="hgm-lookup-hint">Không tải được dữ liệu tra cứu (${esc(e.message)}).</div>`;
        });
    }

    return Object.freeze({ mount });
  }

  root.__hustGpa.presentation = root.__hustGpa.presentation || {};
  root.__hustGpa.presentation.lookupTab = Object.freeze({ createLookupTabView });
})(typeof globalThis !== 'undefined' ? globalThis : this);
