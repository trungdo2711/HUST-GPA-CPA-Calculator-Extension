// Layer: Infrastructure — Browser Storage & JSON File Serialization Adapters
// Depends ONLY on domain/constants.js and domain/sanitizer.js.

(function (root) {
  'use strict';

  const C = root.__hustGpa.domain.constants;
  const sanitizer = root.__hustGpa.domain.sanitizer;

  function createSessionStorageAdapter(storageObj) {
    const store = storageObj || (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
    return {
      load() {
        try {
          if (!store) return null;
          const raw = store.getItem(C.STORAGE_KEY);
          if (!raw) return null;
          const data = JSON.parse(raw);
          return {
            IDs: sanitizer.toStringSet(data.IDs),
            excludedSemesters: sanitizer.toStringSet(data.excludedSemesters),
            collapsedSemesters: sanitizer.toStringSet(data.collapsedSemesters),
            courseInputs: sanitizer.sanitizeCourseInputs(data.courseInputs),
            showScore10: data.showScore10 === true,
            miCalcInputs: sanitizer.sanitizeMiCalcInputs(data.miCalcInputs),
            plannerInputs: sanitizer.sanitizePlannerInputs(data.plannerInputs),
          };
        } catch (e) {
          return null;
        }
      },
      save(snapshot) {
        try {
          if (!store) return;
          const payload = {
            IDs: Array.from(snapshot.IDs || []),
            excludedSemesters: Array.from(snapshot.excludedSemesters || []),
            collapsedSemesters: Array.from(snapshot.collapsedSemesters || []),
            courseInputs: snapshot.courseInputs || {},
            showScore10: Boolean(snapshot.showScore10),
            miCalcInputs: snapshot.miCalcInputs || C.DEFAULT_MI_INPUTS,
            plannerInputs: snapshot.plannerInputs || C.DEFAULT_PLANNER_INPUTS,
          };
          store.setItem(C.STORAGE_KEY, JSON.stringify(payload));
        } catch (e) {
          // Safe fallback when browser blocks storage
        }
      },
    };
  }

  function createLocalStorageAdapter(storageObj) {
    const store = storageObj || (typeof localStorage !== 'undefined' ? localStorage : null);
    return {
      getDarkMode() {
        try {
          return Boolean(store && store.getItem(C.DARK_MODE_KEY) === '1');
        } catch (e) {
          return false;
        }
      },
      setDarkMode(isDark) {
        try {
          if (store) store.setItem(C.DARK_MODE_KEY, isDark ? '1' : '0');
        } catch (e) {
          // Ignore private mode storage restriction
        }
      },
    };
  }

  function createJsonFileAdapter() {
    return {
      buildFileName(studentInfo) {
        const safeName = sanitizer.sanitizeFilenamePart(studentInfo && studentInfo.name);
        const safeId = sanitizer.sanitizeFilenamePart(studentInfo && studentInfo.studentId);
        if (safeName && safeId) return `${safeName}_${safeId}.json`;
        if (safeName) return `${safeName}.json`;
        if (safeId) return `${safeId}.json`;
        return 'hust-gpa-du-lieu-da-nhap.json';
      },
      downloadJson(data, fileName) {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      },
      readTextFile(file) {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Không thể đọc file, vui lòng thử lại.'));
          reader.readAsText(file);
        });
      },
    };
  }

  root.__hustGpa.infrastructure = root.__hustGpa.infrastructure || {};
  root.__hustGpa.infrastructure.storageAdapter = Object.freeze({
    createSessionStorageAdapter,
    createLocalStorageAdapter,
    createJsonFileAdapter,
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
