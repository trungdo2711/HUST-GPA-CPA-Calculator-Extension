// Layer: Domain — XSS Output Encoding & Whitelist Input Sanitization
// Depends ONLY on domain/constants.js (Instability I = 0.00).

(function (root, factory) {
  const constants =
    typeof module === 'object' && module.exports
      ? require('./constants')
      : root.__hustGpa.domain.constants;
  const api = factory(constants);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.__hustGpa = root.__hustGpa || {};
  root.__hustGpa.domain = root.__hustGpa.domain || {};
  root.__hustGpa.domain.sanitizer = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (C) {
  'use strict';

  function escapeHtml(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toStringSet(arr) {
    return new Set(Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []);
  }

  function sanitizeCourseInputs(raw) {
    const clean = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
    const numText = (v) =>
      v !== undefined && v !== null && String(v).trim() !== '' && Number.isFinite(parseFloat(v))
        ? String(v).trim()
        : undefined;

    Object.keys(raw).forEach((courseId) => {
      if (typeof courseId !== 'string' || courseId.length > 120) return;
      const r = raw[courseId];
      if (!r || typeof r !== 'object' || Array.isArray(r)) return;
      const out = {};
      if (['auto', 'weight', 'letter'].includes(r.mode)) out.mode = r.mode;
      if (C.WEIGHT_OPTIONS.includes(r.weight)) out.weight = r.weight;
      if (C.LETTER_OPTIONS.includes(r.letter)) out.letter = r.letter;
      if (typeof r.customToggle === 'boolean') out.customToggle = r.customToggle;
      if (typeof r.customWeightToggle === 'boolean') out.customWeightToggle = r.customWeightToggle;
      if (C.WEIGHT_OPTIONS.includes(r.customWeight)) out.customWeight = r.customWeight;
      ['customQt', 'customCk', 'fakeQt', 'fakeCk'].forEach((k) => {
        const t = numText(r[k]);
        if (t !== undefined) out[k] = t;
      });
      clean[courseId] = out;
    });
    return clean;
  }

  function sanitizeMiCalcInputs(raw) {
    const allowed = {
      cc: ['-2', '-1', '0', '1'],
      lb: ['0', '0.5', '1'],
      sh: Array.from({ length: 11 }, (_, i) => String(i)),
      gk: Array.from({ length: 31 }, (_, i) => String(i)),
    };
    const clean = Object.assign({}, C.DEFAULT_MI_INPUTS);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
    Object.keys(allowed).forEach((k) => {
      const val = raw[k] !== undefined && raw[k] !== null ? String(raw[k]) : '';
      if (allowed[k].includes(val)) clean[k] = val;
    });
    if (typeof raw.ck === 'string' && raw.ck.length <= 6 && (raw.ck.trim() === '' || Number.isFinite(parseFloat(raw.ck)))) {
      clean.ck = raw.ck.trim();
    }
    return clean;
  }

  function sanitizePlannerInputs(raw) {
    const clean = Object.assign({}, C.DEFAULT_PLANNER_INPUTS);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
    const target = parseFloat(raw.targetCpa);
    if (Number.isFinite(target) && target >= 0 && target <= 4) {
      clean.targetCpa = String(raw.targetCpa).trim();
    }
    const rem = parseInt(raw.remainingCredits, 10);
    if (Number.isFinite(rem) && rem >= 0 && rem <= 300) {
      clean.remainingCredits = String(rem);
    }
    if (C.LETTER_OPTIONS.includes(raw.retakeTargetLetter) && raw.retakeTargetLetter !== 'F') {
      clean.retakeTargetLetter = raw.retakeTargetLetter;
    }
    if (raw.manualCurrentCpa !== undefined && raw.manualCurrentCpa !== '') {
      const mc = parseFloat(raw.manualCurrentCpa);
      if (Number.isFinite(mc) && mc >= 0 && mc <= 4) clean.manualCurrentCpa = String(raw.manualCurrentCpa).trim();
    }
    if (raw.manualCurrentCredits !== undefined && raw.manualCurrentCredits !== '') {
      const mcred = parseFloat(raw.manualCurrentCredits);
      if (Number.isFinite(mcred) && mcred >= 0 && mcred <= 400) {
        clean.manualCurrentCredits = String(raw.manualCurrentCredits).trim();
      }
    }
    return clean;
  }

  function sanitizeFilenamePart(str) {
    return String(str || '')
      .trim()
      .replace(/[\\/:*?"<>|]/g, '')
      .replace(/\s+/g, '_');
  }

  return Object.freeze({
    escapeHtml,
    toStringSet,
    sanitizeCourseInputs,
    sanitizeMiCalcInputs,
    sanitizePlannerInputs,
    sanitizeFilenamePart,
  });
});
