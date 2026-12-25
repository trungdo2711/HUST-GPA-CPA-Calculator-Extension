// Layer: Domain — HUST Grade Conversion, Validation & QĐ 3320 Policy Engine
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
  root.__hustGpa.domain.scoring = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (C) {
  'use strict';

  /**
   * IEEE-754 safe half-up rounding to `decimals` places.
   * Prevents floating-point boundary drops such as 6.999999999999 -> 6.9 instead of 7.0.
   */
  function roundHalfUp(val, decimals = 1) {
    const cleaned = Math.round(val * 1e6) / 1e6;
    const factor = Math.pow(10, decimals);
    return Math.floor(cleaned * factor + 0.5 + 1e-9) / factor;
  }

  function roundHalfStep(x) {
    const cleaned = Math.round(x * 1e6) / 1e6;
    return Math.floor(cleaned * 2 + 0.5 + 1e-9) / 2;
  }

  /**
   * Valid HUST component score: finite number in [0, 10] divisible by 0.5.
   * Relocated from presentation/compute layer into Domain to eliminate cyclic dependency.
   */
  function isValidScoreValue(val) {
    if (typeof val !== 'number' || Number.isNaN(val) || !Number.isFinite(val)) return false;
    if (val < 0 || val > 10) return false;
    const scaled = val * 2;
    return Math.abs(Math.round(scaled) - scaled) < 1e-9;
  }

  function parseScoreValue(text) {
    if (!text) return null;
    const m = String(text).trim().match(/^([\d.]+)/);
    if (!m) return null;
    const num = parseFloat(m[1]);
    return Number.isFinite(num) ? num : null;
  }

  /**
   * Parse canonical weight label (e.g. '3-7', '2.5-7.5', '0-10') into decimal fractions { wQt, wCk }.
   */
  function parseWeightLabel(label) {
    if (typeof label !== 'string' || !label.includes('-')) return null;
    const parts = label.split('-');
    if (parts.length !== 2) return null;
    const qtPart = parseFloat(parts[0]);
    const ckPart = parseFloat(parts[1]);
    if (!Number.isFinite(qtPart) || !Number.isFinite(ckPart)) return null;
    if (Math.abs(qtPart + ckPart - 10) > 1e-6) return null;
    return { wQt: Math.round(qtPart * 100) / 1000, wCk: Math.round(ckPart * 100) / 1000 };
  }

  /**
   * Format decimal CSV weights (e.g. 0.25, 0.75) into canonical label ('2.5-7.5') if supported.
   */
  function formatWeightLabel(qtWeight, ckWeight) {
    if (!Number.isFinite(qtWeight) || !Number.isFinite(ckWeight)) return null;
    if (Math.abs(qtWeight + ckWeight - 1) > 1e-4) return null;
    const qt10 = Math.round(qtWeight * 100) / 10;
    const ck10 = Math.round(ckWeight * 100) / 10;
    const label = `${qt10}-${ck10}`;
    return C.WEIGHT_OPTIONS.includes(label) ? label : null;
  }

  function describeWeightLabel(label) {
    const parsed = parseWeightLabel(label);
    if (!parsed) return String(label || '');
    const qtPct = Math.round(parsed.wQt * 1000) / 10;
    const ckPct = Math.round(parsed.wCk * 1000) / 10;
    return `${label} (QT ${qtPct}% - CK ${ckPct}%)`;
  }

  /**
   * Convert 10-point score to HUST [letter, scale4] applying IEEE-754 safe rounding
   * and HUST failing threshold rule (QT < 3.0 or CK < 3.0 => F).
   */
  function change(score10, qt, ck) {
    const rounded = roundHalfUp(score10, 1);
    if (
      (qt !== undefined && qt !== null && qt < C.FAIL_THRESHOLD) ||
      (ck !== undefined && ck !== null && ck < C.FAIL_THRESHOLD)
    ) {
      return ['F', 0.0];
    }
    if (rounded >= 9.5) return ['A+', 4.0];
    if (rounded >= 8.5) return ['A', 4.0];
    if (rounded >= 8.0) return ['B+', 3.5];
    if (rounded >= 7.0) return ['B', 3.0];
    if (rounded >= 6.5) return ['C+', 2.5];
    if (rounded >= 5.5) return ['C', 2.0];
    if (rounded >= 5.0) return ['D+', 1.5];
    if (rounded >= 4.0) return ['D', 1.0];
    return ['F', 0.0];
  }

  function classifyHonorTier(score4) {
    for (const tier of C.HONOR_TIERS) {
      if (score4 >= tier.min) return tier;
    }
    return C.HONOR_TIERS[C.HONOR_TIERS.length - 1];
  }

  /**
   * Professional academic classification note (suitable for official PDF/Excel exports).
   */
  function note(score4) {
    if (score4 >= 3.6) return 'Xếp loại Xuất sắc — duy trì phong độ học tập rất tốt.';
    if (score4 >= 3.2) return 'Xếp loại Giỏi — kết quả học tập tốt, đủ chuẩn bằng Giỏi.';
    if (score4 >= 2.5) return 'Xếp loại Khá — có thể cải thiện một số học phần để lên Giỏi.';
    if (score4 >= 2.0) return 'Xếp loại Trung bình — cần tập trung nâng điểm các học phần tới.';
    return 'Dưới mức Trung bình — cần lưu ý tiến độ học tập và nguy cơ cảnh cáo.';
  }

  function checkMIorSSH(courseCode) {
    return /^(MI|SSH)/i.test(String(courseCode || '').trim()) && !checkMIL(courseCode);
  }

  function checkMIL(courseCode) {
    return /^MIL/i.test(String(courseCode || '').trim());
  }

  function isCourseEligible(course) {
    return Boolean(course && Number(course.Credit) > 0 && !checkMIL(course.ID));
  }

  /**
   * Piecewise linear conversion from 4.0 scale to 10.0 scale per Decision 3320/QD-DHBK-DTDH.
   */
  function convertScale4To10(score4) {
    let a, b;
    if (score4 < 2.5) {
      a = 3.0;
      b = -0.5;
    } else if (score4 < 3.2) {
      a = 1.42;
      b = 3.45;
    } else {
      a = 2.5;
      b = 0.0;
    }
    return Math.max(0, score4 * a + b);
  }

  return Object.freeze({
    roundHalfUp,
    roundHalfStep,
    isValidScoreValue,
    parseScoreValue,
    parseWeightLabel,
    formatWeightLabel,
    describeWeightLabel,
    change,
    classifyHonorTier,
    note,
    checkMIorSSH,
    checkMIL,
    isCourseEligible,
    convertScale4To10,
  });
});
