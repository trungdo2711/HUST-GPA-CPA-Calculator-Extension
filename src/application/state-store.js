// Layer: Application — Observable Centralized State Store
// Uses Observer subscribe/notify to eliminate the v2.0 cyclic dependency (state -> ui).
// Depends ONLY on domain/constants.js and domain/sanitizer.js (plus injected storage adapters).

(function (root, factory) {
  let constants, sanitizer;
  if (typeof module === 'object' && module.exports) {
    constants = require('../domain/constants');
    sanitizer = require('../domain/sanitizer');
  } else {
    constants = root.__hustGpa.domain.constants;
    sanitizer = root.__hustGpa.domain.sanitizer;
  }
  const api = factory(constants, sanitizer);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.__hustGpa = root.__hustGpa || {};
  root.__hustGpa.application = root.__hustGpa.application || {};
  root.__hustGpa.application.stateStore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (C, sanitizer) {
  'use strict';

  function createStateStore({ sessionStorageAdapter, localStorageAdapter } = {}) {
    const state = {
      IDs: new Set(),
      excludedSemesters: new Set(),
      collapsedSemesters: new Set(),
      courseInputs: {},
      showScore10: false,
      miCalcInputs: Object.assign({}, C.DEFAULT_MI_INPUTS),
      plannerInputs: Object.assign({}, C.DEFAULT_PLANNER_INPUTS),
      currentCourses: [],
      lastReport: null,
      darkMode: false,
    };

    const listeners = new Set();

    function notify(eventType) {
      listeners.forEach((fn) => {
        try {
          fn(eventType, state);
        } catch (e) {
          console.error('[HUST GPA Store listener error]', e);
        }
      });
    }

    function persistSession() {
      if (sessionStorageAdapter) sessionStorageAdapter.save(state);
    }

    function loadPersisted() {
      if (sessionStorageAdapter) {
        const loaded = sessionStorageAdapter.load();
        if (loaded) {
          state.IDs = loaded.IDs;
          state.excludedSemesters = loaded.excludedSemesters;
          state.collapsedSemesters = loaded.collapsedSemesters;
          state.courseInputs = loaded.courseInputs;
          state.showScore10 = loaded.showScore10;
          state.miCalcInputs = loaded.miCalcInputs;
          state.plannerInputs = loaded.plannerInputs;
        }
      }
      if (localStorageAdapter) {
        state.darkMode = localStorageAdapter.getDarkMode();
      }
    }

    loadPersisted();

    return {
      getState() {
        return state;
      },
      subscribe(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      setCurrentCourses(courses) {
        state.currentCourses = Array.isArray(courses) ? courses : [];
        state.lastReport = null;
        notify('courses:loaded');
      },
      setCourseInputValue(courseId, field, value) {
        if (!state.courseInputs[courseId]) state.courseInputs[courseId] = {};
        state.courseInputs[courseId][field] = value;
        persistSession();
        notify('courseInput:changed');
      },
      toggleCourseExcluded(courseId) {
        const excluded = !state.IDs.has(courseId);
        if (excluded) state.IDs.add(courseId);
        else state.IDs.delete(courseId);
        persistSession();
        notify('courseExclusion:changed');
        return excluded;
      },
      toggleSemesterExcluded(semKey) {
        const excluded = !state.excludedSemesters.has(semKey);
        if (excluded) state.excludedSemesters.add(semKey);
        else state.excludedSemesters.delete(semKey);
        persistSession();
        notify('semesterExclusion:changed');
        return excluded;
      },
      toggleSemesterCollapsed(semKey) {
        const collapsed = !state.collapsedSemesters.has(semKey);
        if (collapsed) state.collapsedSemesters.add(semKey);
        else state.collapsedSemesters.delete(semKey);
        persistSession();
        notify('semesterCollapse:changed');
        return collapsed;
      },
      setShowScore10(flag) {
        state.showScore10 = Boolean(flag);
        persistSession();
        notify('showScore10:changed');
      },
      setMiInput(field, value) {
        state.miCalcInputs[field] = String(value);
        persistSession();
        notify('miInput:changed');
      },
      setPlannerInput(field, value) {
        state.plannerInputs[field] = String(value);
        persistSession();
        notify('plannerInput:changed');
      },
      setDarkMode(isDark) {
        state.darkMode = Boolean(isDark);
        if (localStorageAdapter) localStorageAdapter.setDarkMode(state.darkMode);
        notify('theme:changed');
      },
      setLastReport(report) {
        state.lastReport = report;
        notify('report:computed');
      },
      replaceFromBackup(payload) {
        state.IDs = sanitizer.toStringSet(payload.IDs);
        state.excludedSemesters = sanitizer.toStringSet(payload.excludedSemesters);
        if (Array.isArray(payload.collapsedSemesters)) {
          state.collapsedSemesters = sanitizer.toStringSet(payload.collapsedSemesters);
        }
        state.courseInputs = sanitizer.sanitizeCourseInputs(payload.courseInputs);
        if (typeof payload.showScore10 === 'boolean') {
          state.showScore10 = payload.showScore10;
        }
        if (payload.miCalcInputs) {
          state.miCalcInputs = sanitizer.sanitizeMiCalcInputs(payload.miCalcInputs);
        }
        if (payload.plannerInputs) {
          state.plannerInputs = sanitizer.sanitizePlannerInputs(payload.plannerInputs);
        }
        state.lastReport = null;
        persistSession();
        notify('backup:restored');
      },
    };
  }

  return Object.freeze({ createStateStore });
});
