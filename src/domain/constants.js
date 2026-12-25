// Layer: Domain — Immutable Constants & HUST Academic Policy Rules
// Zero DOM / Browser API dependencies (Instability I = 0.00).

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.__hustGpa = root.__hustGpa || {};
  root.__hustGpa.domain = root.__hustGpa.domain || {};
  root.__hustGpa.domain.constants = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const LETTER_OPTIONS = Object.freeze(['A+', 'A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F']);

  const LETTER_TO_4 = Object.freeze({
    'A+': 4.0,
    'A': 4.0,
    'B+': 3.5,
    'B': 3.0,
    'C+': 2.5,
    'C': 2.0,
    'D+': 1.5,
    'D': 1.0,
    'F': 0.0,
  });

  // Covers 100% of all 8,174 HUST catalog courses (including 25-75, 35-65, and 0-100)
  // while remaining backward-compatible with v2.0 weight keys ('1-9'..'9-1').
  const WEIGHT_OPTIONS = Object.freeze([
    '0-10',
    '1-9',
    '2-8',
    '2.5-7.5',
    '3-7',
    '3.5-6.5',
    '4-6',
    '5-5',
    '6-4',
    '7-3',
    '8-2',
    '9-1',
  ]);

  const MI_WEIGHT_OPTIONS = Object.freeze(['2-8', '2.5-7.5', '3-7', '4-6', '5-5']);

  const MI_FIELDS = Object.freeze({
    cc: Object.freeze({ label: 'Chuyên cần', hint: '-2|-1|0|1', values: Object.freeze([-2, -1, 0, 1]), def: '1' }),
    lb: Object.freeze({ label: 'Lên bảng', hint: '0|0.5|1', values: Object.freeze([0, 0.5, 1]), def: '0' }),
    sh: Object.freeze({
      label: 'Bài Số hóa',
      hint: '0|1|2|...|9|10',
      values: Object.freeze(Array.from({ length: 11 }, (_, i) => i)),
      def: '0',
    }),
    gk: Object.freeze({
      label: 'Giữa kỳ',
      hint: '0|1|2|...|28|29|30',
      values: Object.freeze(Array.from({ length: 31 }, (_, i) => i)),
      def: '0',
    }),
  });

  const FAIL_THRESHOLD = 3.0;
  const MI_THRESHOLD = 3.0;
  const WARNING_DEBT_FORCE_L3 = 24;

  const STORAGE_KEY = 'hustGpaState_v1';
  const DARK_MODE_KEY = 'hustGpaDarkMode';
  const BACKUP_TYPE = 'hust-gpa-input-data';
  const BACKUP_VERSION = 2;
  const CSV_PATH = 'data/hust_courses_final.csv';
  const MAX_LOOKUP_RESULTS = 100;

  const DEFAULT_MI_INPUTS = Object.freeze({ cc: '1', lb: '0', sh: '0', gk: '0', ck: '' });
  const DEFAULT_PLANNER_INPUTS = Object.freeze({
    targetCpa: '3.20',
    remainingCredits: '30',
    retakeTargetLetter: 'A',
    manualCurrentCpa: '',
    manualCurrentCredits: '',
  });

  const HONOR_TIERS = Object.freeze([
    Object.freeze({ min: 3.6, labelVi: 'Xuất sắc', labelEn: 'Excellent' }),
    Object.freeze({ min: 3.2, labelVi: 'Giỏi', labelEn: 'Very Good' }),
    Object.freeze({ min: 2.5, labelVi: 'Khá', labelEn: 'Good' }),
    Object.freeze({ min: 2.0, labelVi: 'Trung bình', labelEn: 'Average' }),
    Object.freeze({ min: 0.0, labelVi: 'Yếu / Cảnh cáo', labelEn: 'Weak / Probation' }),
  ]);

  return Object.freeze({
    LETTER_OPTIONS,
    LETTER_TO_4,
    WEIGHT_OPTIONS,
    MI_WEIGHT_OPTIONS,
    MI_FIELDS,
    FAIL_THRESHOLD,
    MI_THRESHOLD,
    WARNING_DEBT_FORCE_L3,
    STORAGE_KEY,
    DARK_MODE_KEY,
    BACKUP_TYPE,
    BACKUP_VERSION,
    CSV_PATH,
    MAX_LOOKUP_RESULTS,
    DEFAULT_MI_INPUTS,
    DEFAULT_PLANNER_INPUTS,
    HONOR_TIERS,
  });
});
