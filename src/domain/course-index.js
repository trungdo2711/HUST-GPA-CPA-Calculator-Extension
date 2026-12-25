// Layer: Domain — HUST 8,174-Course CSV Parser, Unicode NFD Index & O(1) Weight Lookup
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
  root.__hustGpa.domain.courseIndex = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (C, scoring) {
  'use strict';

  /**
   * RFC-4180 compliant CSV parser with UTF-8 BOM stripping.
   */
  function parseCsv(text) {
    if (!text) return [];
    let src = String(text);
    if (src.charCodeAt(0) === 0xfeff) src = src.slice(1);
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (inQuotes) {
        if (ch === '"') {
          if (src[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && src[i + 1] === '\n') i++;
        row.push(field);
        field = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else {
        field += ch;
      }
    }
    if (field !== '' || row.length) {
      row.push(field);
      rows.push(row);
    }
    return rows;
  }

  /**
   * Accent-insensitive Vietnamese normalization using Unicode NFD decomposition.
   */
  function normalizeVi(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .toLowerCase();
  }

  function formatWeightPercent(w) {
    return Math.round(w * 1000) / 10;
  }

  /**
   * Build in-memory CourseCatalog containing:
   * - courses: structured array of all valid catalog items
   * - byCode: Map<UPPER_CODE, item> for O(1) auto-fill lookup
   * - index: pre-normalized entries for sub-millisecond accent-insensitive search
   */
  function buildCourseCatalog(csvText) {
    const rows = parseCsv(csvText);
    if (rows.length === 0) throw new Error('Empty CSV catalog');
    const head = rows.shift().map((h) => h.trim());
    const col = (name) => head.indexOf(name);
    const ix = ['course_code', 'course_name', 'credits', 'tuition_credits', 'QTweight', 'CKweight'].map(col);
    if (ix.some((i) => i < 0)) {
      throw new Error('Missing required columns in course CSV');
    }

    const courses = [];
    const byCode = new Map();
    const index = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const courseCode = (r[ix[0]] || '').trim();
      const courseName = (r[ix[1]] || '').trim();
      const credits = Number(r[ix[2]]);
      const tuitionCredits = Number(r[ix[3]]);
      const qtWeight = Number(r[ix[4]]);
      const ckWeight = Number(r[ix[5]]);

      if (!courseCode || Number.isNaN(qtWeight) || Number.isNaN(ckWeight)) continue;

      const weightLabel = scoring.formatWeightLabel(qtWeight, ckWeight);
      const item = Object.freeze({
        courseCode,
        courseName,
        credits,
        tuitionCredits,
        qtWeight,
        ckWeight,
        weightLabel,
      });
      courses.push(item);
      byCode.set(courseCode.toUpperCase(), item);
      index.push({
        item,
        codeNorm: normalizeVi(courseCode),
        nameNorm: normalizeVi(courseName),
      });
    }

    return { courses, byCode, index };
  }

  /**
   * O(1) course weight lookup by HUST course code (e.g., 'MI1010' -> 0.3 / 0.7 / '3-7').
   */
  function lookupCourseWeight(catalog, courseCode) {
    if (!catalog || !catalog.byCode || !courseCode) return null;
    const item = catalog.byCode.get(String(courseCode).trim().toUpperCase());
    if (!item) return null;
    if (Math.abs(item.qtWeight + item.ckWeight - 1) > 1e-4) return null;
    return item;
  }

  /**
   * Multi-token ranked search:
   * - code prefix match: +0
   * - code substring match: +1
   * - normalized name substring match: +2
   */
  function searchCourses(catalog, query, maxResults = C.MAX_LOOKUP_RESULTS) {
    if (!catalog || !Array.isArray(catalog.index)) return { total: 0, items: [] };
    const tokens = normalizeVi(query).split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return { total: 0, items: [] };

    const hits = [];
    for (let i = 0; i < catalog.index.length; i++) {
      const entry = catalog.index[i];
      let rank = 0;
      let ok = true;
      for (let j = 0; j < tokens.length; j++) {
        const t = tokens[j];
        if (entry.codeNorm.startsWith(t)) rank += 0;
        else if (entry.codeNorm.includes(t)) rank += 1;
        else if (entry.nameNorm.includes(t)) rank += 2;
        else {
          ok = false;
          break;
        }
      }
      if (ok) hits.push({ item: entry.item, rank });
    }

    hits.sort((a, b) => a.rank - b.rank || a.item.courseCode.localeCompare(b.item.courseCode));
    return {
      total: hits.length,
      items: hits.slice(0, maxResults).map((h) => h.item),
    };
  }

  return Object.freeze({
    parseCsv,
    normalizeVi,
    formatWeightPercent,
    buildCourseCatalog,
    lookupCourseWeight,
    searchCourses,
  });
});
