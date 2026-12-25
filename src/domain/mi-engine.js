// Layer: Domain — MI Mathematics & Informatics Component Grade Engine
// Depends ONLY on domain/constants.js and domain/scoring.js (Instability I = 0.00).

(function (root, factory) {
  let constants, scoring;
  if (typeof module === 'object' && module.exports) {
    constants = require('./constants');
    scoring = require('./scoring');
  } else {
    constants = root.__hustGpa.domain.constants;
    scoring = root.__hustGpa.domain.scoring;
  }
  const api = factory(constants, scoring);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.__hustGpa = root.__hustGpa || {};
  root.__hustGpa.domain = root.__hustGpa.domain || {};
  root.__hustGpa.domain.miEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (C, scoring) {
  'use strict';

  function computeMiProcess(cc, lb, sh, gk) {
    const raw = cc + lb + 0.2 * sh + (0.6 * gk) / 3;
    const qt = Math.max(0, scoring.roundHalfStep(raw));
    return { raw, qt };
  }

  /**
   * Computes MI final grade using QT (50%) + CK (50%) and HUST fail threshold (< 3.0).
   */
  function computeMiGrade(cc, lb, sh, gk, ck) {
    const p = computeMiProcess(cc, lb, sh, gk);
    const out = {
      qtRaw: p.raw,
      qt: p.qt,
      ck: ck === undefined ? null : ck,
      qtFail: p.qt < C.MI_THRESHOLD,
      ckFail: false,
      score: null,
      letter: null,
      score4: null,
    };
    if (ck === null || ck === undefined) return out;
    out.ckFail = ck < C.MI_THRESHOLD;
    const combined = 0.5 * p.qt + 0.5 * ck;
    out.score = scoring.roundHalfUp(combined, 1);
    const grade = scoring.change(combined, p.qt, ck);
    out.letter = grade[0];
    out.score4 = grade[1];
    return out;
  }

  return Object.freeze({
    computeMiProcess,
    computeMiGrade,
  });
});
