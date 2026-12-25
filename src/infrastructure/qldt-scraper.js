// Layer: Infrastructure — HUST QLĐT Ant Design DOM Scraper Adapter
// Isolates all page-specific selectors; depends ONLY on domain/scoring.js.

(function (root) {
  'use strict';

  const scoring = root.__hustGpa.domain.scoring;

  function createQldtScraperAdapter(doc) {
    const getDoc = () => doc || document;

    function findTranscriptTable() {
      const tables = getDoc().querySelectorAll('table');
      for (const t of tables) {
        if (t.querySelector('tbody.ant-table-tbody tr[data-row-key]')) return t;
      }
      return null;
    }

    function scrapeStudentInfo() {
      const body = getDoc().body;
      const text = (body && body.innerText) || '';
      const match = text.match(/Bảng điểm chi tiết:\s*([^\n\r-]+?)\s*-\s*(\d+)/);
      if (match) {
        return { name: match[1].trim(), studentId: match[2].trim() };
      }
      return { name: '', studentId: '' };
    }

    function scrapeData() {
      const table = findTranscriptTable();
      if (!table) return null;

      const rows = table.querySelectorAll('tbody.ant-table-tbody > tr');
      let currentSemesterKey = null;
      let currentSemesterName = null;
      const courses = [];

      rows.forEach((row) => {
        if (row.classList.contains('ant-table-measure-row')) return;
        const key = row.getAttribute('data-row-key');
        if (!key) return;

        // Level 0: Semester header row
        if (row.classList.contains('ant-table-row-level-0')) {
          currentSemesterKey = key;
          const titleEl = row.querySelector('.title-semester');
          const titleNode = titleEl && titleEl.childNodes[0];
          currentSemesterName = titleNode ? titleNode.textContent.trim() : key;
          return;
        }

        // Level 1: Course detail row
        if (row.classList.contains('ant-table-row-level-1')) {
          const tds = row.querySelectorAll('td');
          if (tds.length < 5) return;

          const ID = tds[1].textContent.trim();
          const Name = tds[2].textContent.trim();
          const Credit = parseFloat(tds[3].textContent.trim()) || 0;

          let qt = null;
          let ck = null;
          let tnth = null;
          tds[4].querySelectorAll('.score-map-item').forEach((item) => {
            const keyEl = item.querySelector('.score-map-item-key');
            const valEl = item.querySelector('.score-map-item-value');
            if (!keyEl || !valEl) return;
            const keyText = keyEl.textContent.trim();
            const val = scoring.parseScoreValue(valEl.textContent.trim());
            if (keyText.startsWith('QT')) qt = val;
            else if (keyText.startsWith('CK')) ck = val;
            else if (keyText.startsWith('TN')) tnth = val;
          });

          courses.push({
            id: `${key}__${ID}`,
            ID,
            Name,
            Credit,
            qt,
            ck,
            tnth,
            semesterKey: currentSemesterKey,
            semesterName: currentSemesterName,
          });
        }
      });

      return courses;
    }

    return Object.freeze({
      findTranscriptTable,
      scrapeStudentInfo,
      scrapeData,
    });
  }

  root.__hustGpa.infrastructure = root.__hustGpa.infrastructure || {};
  root.__hustGpa.infrastructure.qldtScraper = Object.freeze({
    createQldtScraperAdapter,
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
