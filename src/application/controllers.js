// Layer: Application — Use Case Controllers (UC001–UC010)
// Mediates strictly between Presentation Boundaries and Domain/Infrastructure (Strict ECB).

(function (root, factory) {
  let constants, sanitizer, scoring, courseIndex, miEngine, calculator;
  if (typeof module === 'object' && module.exports) {
    constants = require('../domain/constants');
    sanitizer = require('../domain/sanitizer');
    scoring = require('../domain/scoring');
    courseIndex = require('../domain/course-index');
    miEngine = require('../domain/mi-engine');
    calculator = require('../domain/calculator');
  } else {
    const d = root.__hustGpa.domain;
    constants = d.constants;
    sanitizer = d.sanitizer;
    scoring = d.scoring;
    courseIndex = d.courseIndex;
    miEngine = d.miEngine;
    calculator = d.calculator;
  }
  const api = factory({ constants, sanitizer, scoring, courseIndex, miEngine, calculator });
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.__hustGpa = root.__hustGpa || {};
  root.__hustGpa.application = root.__hustGpa.application || {};
  root.__hustGpa.application.controllers = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (D) {
  'use strict';

  function createAppControllers({ store, scraper, catalogLoader, jsonFileAdapter, exportAdapter }) {
    /**
     * UC001: Extract transcript courses and ensure catalog is loaded for CSV auto-fill.
     */
    async function loadTranscriptAndCatalog() {
      const courses = scraper.scrapeData();
      if (!courses || courses.length === 0) {
        return { ok: false, error: 'NO_TRANSCRIPT_FOUND' };
      }
      let catalog = catalogLoader.getCachedCatalog();
      if (!catalog) {
        try {
          catalog = await catalogLoader.loadCatalog();
        } catch (e) {
          catalog = null; // Graceful degradation: fall back to MI/SSH + manual weights
        }
      }
      store.setCurrentCourses(courses);
      return { ok: true, courses, catalog };
    }

    /**
     * UC002: Compute semester configuration summary progress (including CSV auto-filled courses).
     */
    function getSemesterProgress(semKey) {
      const st = store.getState();
      const catalog = catalogLoader.getCachedCatalog();
      let total = 0;
      let done = 0;
      for (const c of st.currentCourses) {
        if (c.semesterKey !== semKey || !D.scoring.isCourseEligible(c)) continue;
        total++;
        const saved = st.courseInputs[c.id] || {};
        const autoReady = D.calculator.isCourseAutoReady(c, catalog);
        const def = D.calculator.resolveDefaultWeight(c, catalog);
        if (autoReady || def.source === 'csv' || saved.mode === 'letter' || saved.weight !== undefined) {
          done++;
        }
      }
      return { done, total };
    }

    /**
     * UC003 (Export): Serialize full state (v2 schema including showScore10, miCalcInputs, plannerInputs).
     */
    function exportBackup() {
      const st = store.getState();
      const studentInfo = scraper.scrapeStudentInfo();
      const payload = {
        type: D.constants.BACKUP_TYPE,
        version: D.constants.BACKUP_VERSION,
        exportedAt: new Date().toISOString(),
        studentInfo,
        IDs: Array.from(st.IDs),
        excludedSemesters: Array.from(st.excludedSemesters),
        collapsedSemesters: Array.from(st.collapsedSemesters),
        courseInputs: st.courseInputs,
        showScore10: st.showScore10,
        miCalcInputs: st.miCalcInputs,
        plannerInputs: st.plannerInputs,
      };
      const fileName = jsonFileAdapter.buildFileName(studentInfo);
      jsonFileAdapter.downloadJson(payload, fileName);
      return { ok: true, fileName, payload };
    }

    /**
     * UC003 (Import): Parse, verify schema, check studentId mismatch, sanitize and restore.
     */
    async function importBackup(file, confirmMismatch) {
      const text = await jsonFileAdapter.readTextFile(file);
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        return { ok: false, error: 'INVALID_JSON', message: 'Không đọc được file. Hãy chắc chắn đây là file JSON hợp lệ do extension tạo ra.' };
      }
      if (
        !data ||
        data.type !== D.constants.BACKUP_TYPE ||
        !data.courseInputs ||
        typeof data.courseInputs !== 'object' ||
        Array.isArray(data.courseInputs)
      ) {
        return {
          ok: false,
          error: 'INVALID_SCHEMA',
          message: 'File không đúng định dạng dữ liệu của HUST Study Assistant.',
        };
      }

      const savedId = data.studentInfo && data.studentInfo.studentId;
      const currentId = scraper.scrapeStudentInfo().studentId;
      if (savedId && currentId && savedId !== currentId && typeof confirmMismatch === 'function') {
        const proceed = confirmMismatch(savedId, currentId);
        if (!proceed) return { ok: false, error: 'CANCELLED_BY_USER' };
      }

      store.replaceFromBackup(data);
      return { ok: true };
    }

    /**
     * UC004: Validate inputs and compute GPA, CPA, Academic Warnings, and Chart Series.
     */
    function computeTranscriptReport() {
      const st = store.getState();
      const catalog = catalogLoader.getCachedCatalog();
      const validation = D.calculator.validateCourseInputs(st.currentCourses, {
        courseInputs: st.courseInputs,
        excludedIds: st.IDs,
        excludedSemesters: st.excludedSemesters,
        catalog,
      });

      if (!validation.valid) {
        const parts = validation.errors.map((e) => `điểm ${e.labels.join(' và ')} của học phần ${e.name}`);
        return {
          ok: false,
          error: 'VALIDATION_FAILED',
          errors: validation.errors,
          message: `Không thể tính toán do: ${parts.join(', ')} không hợp lệ. Vui lòng chọn 1 số từ 0 đến 10 và chia hết cho 0.5`,
        };
      }

      const report = D.calculator.calculateTranscript(st.currentCourses, {
        courseInputs: st.courseInputs,
        excludedIds: st.IDs,
        excludedSemesters: st.excludedSemesters,
        showScore10: st.showScore10,
        catalog,
      });
      report.studentInfo = scraper.scrapeStudentInfo();
      store.setLastReport(report);
      return { ok: true, report };
    }

    /**
     * UC005 & UC006: Export computed report to PDF or Excel.
     */
    function exportPdf(renderChartSvg) {
      return exportAdapter.exportToPDF(store.getState().lastReport, renderChartSvg);
    }

    function exportExcel() {
      return exportAdapter.exportToExcel(store.getState().lastReport);
    }

    /**
     * UC007: Search 8,174-course HUST catalog.
     */
    async function searchCatalog(query) {
      const catalog = await catalogLoader.loadCatalog();
      return D.courseIndex.searchCourses(catalog, query, D.constants.MAX_LOOKUP_RESULTS);
    }

    /**
     * UC008: Evaluate MI component grade from current store state.
     */
    function evaluateMiGrade() {
      const v = store.getState().miCalcInputs;
      const ckText = String(v.ck || '').trim();
      let ck = null;
      let ckError = '';
      if (ckText !== '') {
        const n = parseFloat(ckText);
        if (D.scoring.isValidScoreValue(n)) ck = n;
        else ckError = 'Điểm CK không hợp lệ. Vui lòng nhập 1 số từ 0 đến 10 và chia hết cho 0.5.';
      }
      const result = D.miEngine.computeMiGrade(Number(v.cc), Number(v.lb), Number(v.sh), Number(v.gk), ck);
      return { result, ckError };
    }

    /**
     * UC010: Target CPA Planner & Optimal Retake Advisor.
     */
    function evaluateTargetCpaPlan() {
      const st = store.getState();
      const p = st.plannerInputs;
      const report = st.lastReport;
      const hasReport = Boolean(report && report.distinctCourses && report.distinctCourses.length > 0);

      const useManual = !hasReport || (p.manualCurrentCpa !== '' && p.manualCurrentCredits !== '');
      const plan = D.calculator.planTargetCpa({
        distinctCourses: useManual ? [] : report.distinctCourses,
        currentCpa: useManual ? parseFloat(p.manualCurrentCpa) || 0 : report.cpa,
        currentCredits: useManual ? parseFloat(p.manualCurrentCredits) || 0 : report.totalCredit_CPA,
        targetCpa: parseFloat(p.targetCpa),
        remainingCredits: parseInt(p.remainingCredits, 10) || 0,
        retakeTargetLetter: p.retakeTargetLetter || 'A',
      });
      return { plan, syncedFromTranscript: !useManual };
    }

    return Object.freeze({
      domain: D,
      store,
      catalogLoader,
      loadTranscriptAndCatalog,
      getSemesterProgress,
      exportBackup,
      importBackup,
      computeTranscriptReport,
      exportPdf,
      exportExcel,
      searchCatalog,
      evaluateMiGrade,
      evaluateTargetCpaPlan,
    });
  }

  return Object.freeze({ createAppControllers });
});
