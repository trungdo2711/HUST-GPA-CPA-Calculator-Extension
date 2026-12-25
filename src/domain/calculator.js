// Layer: Domain — Pure GPA/CPA Calculator, Academic Warning FSM & Target CPA Planner (UC010)
// Depends ONLY on domain/constants.js, domain/scoring.js, domain/course-index.js (Instability I = 0.00).

(function (root, factory) {
  let constants, scoring, courseIndex;
  if (typeof module === 'object' && module.exports) {
    constants = require('./constants');
    scoring = require('./scoring');
    courseIndex = require('./course-index');
  } else {
    constants = root.__hustGpa.domain.constants;
    scoring = root.__hustGpa.domain.scoring;
    courseIndex = root.__hustGpa.domain.courseIndex;
  }
  const api = factory(constants, scoring, courseIndex);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.__hustGpa = root.__hustGpa || {};
  root.__hustGpa.domain = root.__hustGpa.domain || {};
  root.__hustGpa.domain.calculator = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (C, scoring, courseIndex) {
  'use strict';

  /**
   * Resolve default weight source for a course using 8,174-course HUST CSV catalog first,
   * falling back to MI/SSH 5-5 rule only if missing from catalog.
   */
  function resolveDefaultWeight(course, catalog) {
    const entry = courseIndex.lookupCourseWeight(catalog, course.ID);
    if (entry && entry.weightLabel) {
      return {
        source: 'csv',
        weightLabel: entry.weightLabel,
        wQt: entry.qtWeight,
        wCk: entry.ckWeight,
        autoConfigured: true,
      };
    }
    if (scoring.checkMIorSSH(course.ID)) {
      return {
        source: 'mi-default',
        weightLabel: '5-5',
        wQt: 0.5,
        wCk: 0.5,
        autoConfigured: true,
      };
    }
    return {
      source: 'manual',
      weightLabel: '5-5',
      wQt: 0.5,
      wCk: 0.5,
      autoConfigured: false,
    };
  }

  /**
   * Determines whether a course is "auto-ready" (has both real QT & CK AND an auto weight from CSV or MI/SSH).
   */
  function isCourseAutoReady(course, catalog) {
    const def = resolveDefaultWeight(course, catalog);
    if (!def.autoConfigured) return false;
    // If weight is 0-10 (100% CK), only CK is required; otherwise both QT and CK are required.
    if (def.wQt === 0) return course.ck !== null && course.ck !== undefined;
    return course.qt !== null && course.qt !== undefined && course.ck !== null && course.ck !== undefined;
  }

  /**
   * Pure validation of all active hypothetical score inputs (zero DOM queries).
   * Returns { valid, errors: [{ name, labels }] }.
   */
  function validateCourseInputs(courses, { courseInputs = {}, excludedIds = new Set(), excludedSemesters = new Set(), catalog = null } = {}) {
    const invalidByCourse = [];
    const addError = (courseName, label) => {
      let entry = invalidByCourse.find((e) => e.name === courseName);
      if (!entry) {
        entry = { name: courseName, labels: [] };
        invalidByCourse.push(entry);
      }
      if (!entry.labels.includes(label)) entry.labels.push(label);
    };

    for (const c of courses) {
      if (!scoring.isCourseEligible(c)) continue;
      if (excludedIds.has(c.id)) continue;
      if (excludedSemesters.has(c.semesterKey)) continue;

      const saved = courseInputs[c.id] || {};
      const autoReady = isCourseAutoReady(c, catalog);
      const def = resolveDefaultWeight(c, catalog);

      if (autoReady) {
        const mode = saved.mode === 'letter' ? 'letter' : 'auto';
        if (mode === 'auto' && saved.customToggle) {
          const qtVal = saved.customQt !== undefined ? parseFloat(saved.customQt) : c.qt;
          const ckVal = saved.customCk !== undefined ? parseFloat(saved.customCk) : c.ck;
          if (def.wQt > 0 && !scoring.isValidScoreValue(qtVal)) addError(c.Name, 'QT');
          if (!scoring.isValidScoreValue(ckVal)) addError(c.Name, 'CK');
        }
      } else {
        const mode = saved.mode === 'letter' ? 'letter' : 'weight';
        if (mode === 'weight') {
          const effectiveLabel = saved.weight || def.weightLabel;
          const parsedW = scoring.parseWeightLabel(effectiveLabel) || { wQt: 0.5, wCk: 0.5 };
          if (parsedW.wQt > 0 && (c.qt === null || c.qt === undefined)) {
            const fakeQt = saved.fakeQt !== undefined ? parseFloat(saved.fakeQt) : 0;
            if (!scoring.isValidScoreValue(fakeQt)) addError(c.Name, 'QT');
          }
          if (parsedW.wCk > 0 && (c.ck === null || c.ck === undefined)) {
            const fakeCk = saved.fakeCk !== undefined ? parseFloat(saved.fakeCk) : 0;
            if (!scoring.isValidScoreValue(fakeCk)) addError(c.Name, 'CK');
          }
        }
      }
    }

    return { valid: invalidByCourse.length === 0, errors: invalidByCourse };
  }

  /**
   * Academic Warning Finite State Machine (Levels 0 -> 3) per HUST Training Regulations.
   * X: credits failed (F) in current semester; Y: cumulative unresolved failed credits.
   * Summer semesters (key ending in '3') do not change warning level.
   */
  function calculateAcademicWarnings(semesterKeysAsc, results) {
    const attemptsSoFar = {};
    const creditByID = {};
    let oldLevel = 0;
    const history = [];

    for (const key of semesterKeysAsc) {
      const itemsThisSem = results.filter((r) => r.semesterKey === key);
      if (itemsThisSem.length === 0) continue;

      let X = 0;
      for (const it of itemsThisSem) {
        if (it.score4 === 0) X += it.Credit;
        creditByID[it.ID] = it.Credit;
        if (attemptsSoFar[it.ID] === undefined || it.score4 > attemptsSoFar[it.ID]) {
          attemptsSoFar[it.ID] = it.score4;
        }
      }

      let Y = 0;
      for (const id of Object.keys(attemptsSoFar)) {
        if (attemptsSoFar[id] === 0) Y += creditByID[id];
      }

      const isKyHe = /3$/.test(String(key));
      let newLevel = oldLevel;
      if (isKyHe) {
        newLevel = oldLevel;
      } else if (oldLevel === 3) {
        newLevel = Y <= C.WARNING_DEBT_FORCE_L3 ? 2 : 3;
      } else if (X > 16) {
        newLevel = Math.min(3, oldLevel + 2);
      } else if (X > 8) {
        newLevel = Math.min(3, oldLevel + 1);
      } else if (X <= 4 && (oldLevel === 1 || oldLevel === 2)) {
        newLevel = oldLevel - 1;
      }
      if (!isKyHe && Y > C.WARNING_DEBT_FORCE_L3) {
        newLevel = 3;
      }

      history.push({
        semesterKey: key,
        semesterName: itemsThisSem[0].semesterName,
        X,
        Y,
        oldLevel,
        newLevel,
        isKyHe,
      });
      oldLevel = newLevel;
    }

    return history;
  }

  /**
   * Pure end-to-end transcript calculation:
   * evaluates every eligible non-excluded course, computes GPA by semester,
   * academic warning progression, deduplicated CPA (best attempt per course code),
   * QĐ 3320 scale-10 conversions, and cumulative chart series.
   */
  function calculateTranscript(
    courses,
    {
      courseInputs = {},
      excludedIds = new Set(),
      excludedSemesters = new Set(),
      showScore10 = false,
      catalog = null,
    } = {}
  ) {
    const results = [];

    for (const c of courses) {
      if (!scoring.isCourseEligible(c)) continue;
      if (excludedIds.has(c.id)) continue;
      if (excludedSemesters.has(c.semesterKey)) continue;

      const saved = courseInputs[c.id] || {};
      const def = resolveDefaultWeight(c, catalog);
      const autoReady = isCourseAutoReady(c, catalog);

      let scoreLetter;
      let score4;
      let appliedWeightLabel = def.weightLabel;
      let weightSource = def.source;

      if (autoReady) {
        const mode = saved.mode === 'letter' ? 'letter' : 'auto';
        if (mode === 'letter') {
          scoreLetter = saved.letter || C.LETTER_OPTIONS[0];
          score4 = C.LETTER_TO_4[scoreLetter];
          appliedWeightLabel = 'letter';
          weightSource = 'user-letter';
        } else {
          let qtVal = c.qt;
          let ckVal = c.ck;
          if (saved.customToggle) {
            const pQt = parseFloat(saved.customQt);
            const pCk = parseFloat(saved.customCk);
            if (Number.isFinite(pQt)) qtVal = pQt;
            if (Number.isFinite(pCk)) ckVal = pCk;
          }
          let wQt = def.wQt;
          let wCk = def.wCk;
          if (saved.customWeightToggle && saved.customWeight) {
            const parsed = scoring.parseWeightLabel(saved.customWeight);
            if (parsed) {
              wQt = parsed.wQt;
              wCk = parsed.wCk;
              appliedWeightLabel = saved.customWeight;
              weightSource = 'user-override';
            }
          }
          const score10 = (qtVal || 0) * wQt + (ckVal || 0) * wCk;
          const effQt = wQt === 0 ? null : qtVal;
          const effCk = wCk === 0 ? null : ckVal;
          [scoreLetter, score4] = scoring.change(score10, effQt, effCk);
        }
      } else {
        const mode = saved.mode === 'letter' ? 'letter' : 'weight';
        if (mode === 'letter') {
          scoreLetter = saved.letter || C.LETTER_OPTIONS[0];
          score4 = C.LETTER_TO_4[scoreLetter];
          appliedWeightLabel = 'letter';
          weightSource = 'user-letter';
        } else {
          const label = saved.weight || def.weightLabel;
          const parsed = scoring.parseWeightLabel(label) || { wQt: 0.5, wCk: 0.5 };
          appliedWeightLabel = label;
          weightSource = saved.weight ? 'user-weight' : def.source;

          let qtVal = c.qt;
          let ckVal = c.ck;
          if (qtVal === null || qtVal === undefined) {
            const pQt = parseFloat(saved.fakeQt);
            qtVal = Number.isFinite(pQt) ? pQt : 0;
          }
          if (ckVal === null || ckVal === undefined) {
            const pCk = parseFloat(saved.fakeCk);
            ckVal = Number.isFinite(pCk) ? pCk : 0;
          }
          const score10 = qtVal * parsed.wQt + ckVal * parsed.wCk;
          const effQt = parsed.wQt === 0 ? null : qtVal;
          const effCk = parsed.wCk === 0 ? null : ckVal;
          [scoreLetter, score4] = scoring.change(score10, effQt, effCk);
        }
      }

      results.push({
        id: c.id,
        ID: c.ID,
        Name: c.Name,
        Credit: c.Credit,
        semesterKey: c.semesterKey,
        semesterName: c.semesterName,
        scoreLetter,
        score4,
        weightLabel: appliedWeightLabel,
        weightSource,
      });
    }

    const bySemester = {};
    for (const r of results) {
      if (!bySemester[r.semesterKey]) {
        bySemester[r.semesterKey] = { key: r.semesterKey, name: r.semesterName, items: [] };
      }
      bySemester[r.semesterKey].items.push(r);
    }

    const semesterKeysDesc = Object.keys(bySemester).sort((a, b) => parseInt(b, 10) - parseInt(a, 10));
    const semesterKeysAsc = [...semesterKeysDesc].sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

    const gpaBySemester = semesterKeysDesc.map((key) => {
      const sem = bySemester[key];
      let totalScore = 0;
      let totalCredit = 0;
      for (const it of sem.items) {
        totalScore += it.score4 * it.Credit;
        totalCredit += it.Credit;
      }
      const gpa = totalCredit > 0 ? totalScore / totalCredit : 0;
      return {
        semesterKey: key,
        name: sem.name,
        gpa,
        gpa10: scoring.convertScale4To10(gpa),
        tinChi: totalCredit,
      };
    });

    const historyCanhCao = calculateAcademicWarnings(semesterKeysAsc, results);
    const canhCaoHienTai =
      historyCanhCao.length > 0 ? historyCanhCao[historyCanhCao.length - 1] : { Y: 0, newLevel: 0 };

    // Deduplicate retakes: keep highest score4 per course code
    const bestByID = {};
    for (const r of results) {
      const existing = bestByID[r.ID];
      if (!existing || r.score4 > existing.score4) {
        bestByID[r.ID] = r;
      }
    }
    const distinctCourses = Object.values(bestByID).sort((a, b) => a.ID.localeCompare(b.ID));

    let totalWeightedPoints = 0;
    let totalCreditCPA = 0;
    for (const it of distinctCourses) {
      totalWeightedPoints += it.score4 * it.Credit;
      totalCreditCPA += it.Credit;
    }
    const cpa = totalCreditCPA > 0 ? totalWeightedPoints / totalCreditCPA : 0;
    const cpa10 = scoring.convertScale4To10(cpa);

    // Chart progression series (ascending chronological order)
    const gpaValuesAsc = semesterKeysAsc.map((k) => {
      const sem = bySemester[k];
      let s = 0;
      let cr = 0;
      for (const it of sem.items) {
        s += it.score4 * it.Credit;
        cr += it.Credit;
      }
      return cr > 0 ? s / cr : 0;
    });

    const cpaValuesAsc = semesterKeysAsc.map((_, idx) => {
      const sliceKeys = new Set(semesterKeysAsc.slice(0, idx + 1));
      const bestSoFar = {};
      for (const r of results) {
        if (!sliceKeys.has(r.semesterKey)) continue;
        if (!bestSoFar[r.ID] || r.score4 > bestSoFar[r.ID].score4) {
          bestSoFar[r.ID] = r;
        }
      }
      let s = 0;
      let cr = 0;
      for (const it of Object.values(bestSoFar)) {
        s += it.score4 * it.Credit;
        cr += it.Credit;
      }
      return cr > 0 ? s / cr : 0;
    });

    return {
      results,
      showScore10: Boolean(showScore10),
      gpaBySemester,
      cpa,
      cpa10,
      totalCredit_CPA: totalCreditCPA,
      totalWeightedPoints,
      distinctCourses,
      historyCanhCao,
      canhCaoHienTai,
      chartData: {
        labels: semesterKeysAsc,
        pointLabels: semesterKeysAsc.map((k) => bySemester[k].name),
        gpaValues: gpaValuesAsc,
        cpaValues: cpaValuesAsc,
      },
    };
  }

  /**
   * UC010 — Target CPA Planner & Optimal Retake Advisor.
   * Computes required average GPA over remaining new credits, max achievable CPA,
   * and ranks retake candidates by marginal CPA gain (Delta CPA = (s_target - s_cur) * c / C_total),
   * prioritizing failing ('F') courses on ties to also reduce academic warning credit debt Y.
   */
  function planTargetCpa({
    distinctCourses = [],
    currentCpa = 0,
    currentCredits = 0,
    targetCpa = 3.2,
    remainingCredits = 30,
    retakeTargetLetter = 'A',
  }) {
    const target = Number(targetCpa);
    const rem = Math.max(0, Number(remainingCredits) || 0);
    const retakeScore4 = C.LETTER_TO_4[retakeTargetLetter] ?? 4.0;

    if (!Number.isFinite(target) || target < 0 || target > 4.0) {
      return { ok: false, error: 'INVALID_TARGET_CPA' };
    }

    let curCredits = Number(currentCredits) || 0;
    let curPoints = curCredits * (Number(currentCpa) || 0);
    if (distinctCourses.length > 0) {
      curCredits = 0;
      curPoints = 0;
      for (const c of distinctCourses) {
        curCredits += c.Credit;
        curPoints += c.score4 * c.Credit;
      }
    }

    const totalFinalCredits = curCredits + rem;
    const effectiveCurrentCpa = curCredits > 0 ? curPoints / curCredits : 0;

    if (totalFinalCredits <= 0) {
      return { ok: false, error: 'NO_CREDITS' };
    }

    const targetTotalPoints = target * totalFinalCredits;
    const maxAchievablePointsNoRetake = curPoints + 4.0 * rem;
    const maxAchievableCpaNoRetake = maxAchievablePointsNoRetake / totalFinalCredits;
    const neededPointsFromRemaining = targetTotalPoints - curPoints;

    let requiredGpa = null;
    let status;
    let pointDeficit = 0;

    if (rem === 0) {
      if (effectiveCurrentCpa + 1e-9 >= target) {
        status = 'ALREADY_ACHIEVED';
      } else {
        status = 'RETAKE_REQUIRED';
        pointDeficit = targetTotalPoints - curPoints;
      }
    } else {
      requiredGpa = neededPointsFromRemaining / rem;
      if (requiredGpa <= 0) {
        status = 'ALREADY_ACHIEVED';
        requiredGpa = 0;
      } else if (requiredGpa <= 4.0 + 1e-9) {
        status = 'FEASIBLE';
        requiredGpa = Math.min(4.0, requiredGpa);
      } else {
        status = 'RETAKE_REQUIRED';
        pointDeficit = targetTotalPoints - maxAchievablePointsNoRetake;
      }
    }

    // Rank retake candidates by descending point gain (and CPA gain), tie-break F courses first
    const retakeCandidates = distinctCourses
      .filter((c) => c.Credit > 0 && c.score4 < retakeScore4)
      .map((c) => {
        const deltaPoints = (retakeScore4 - c.score4) * c.Credit;
        const deltaCpaNow = curCredits > 0 ? deltaPoints / curCredits : 0;
        const deltaCpaFinal = deltaPoints / totalFinalCredits;
        return {
          ID: c.ID,
          Name: c.Name,
          Credit: c.Credit,
          currentLetter: c.scoreLetter,
          currentScore4: c.score4,
          targetLetter: retakeTargetLetter,
          targetScore4: retakeScore4,
          deltaPoints,
          deltaCpaNow,
          deltaCpaFinal,
          clearsDebt: c.score4 === 0,
        };
      })
      .sort((a, b) => {
        if (Math.abs(b.deltaPoints - a.deltaPoints) > 1e-9) return b.deltaPoints - a.deltaPoints;
        if (a.clearsDebt !== b.clearsDebt) return a.clearsDebt ? -1 : 1;
        return b.targetScore4 - b.currentScore4 - (a.targetScore4 - a.currentScore4);
      });

    // Greedy minimal retake subset to close pointDeficit (if retake required)
    const recommendedSubset = [];
    let coveredPoints = 0;
    if (pointDeficit > 1e-9) {
      for (const cand of retakeCandidates) {
        if (coveredPoints >= pointDeficit - 1e-9) break;
        recommendedSubset.push(cand);
        coveredPoints += cand.deltaPoints;
      }
    }

    const achievableWithRetakes = pointDeficit <= 1e-9 || coveredPoints >= pointDeficit - 1e-9;

    return {
      ok: true,
      currentCpa: effectiveCurrentCpa,
      currentCredits: curCredits,
      targetCpa: target,
      targetTier: scoring.classifyHonorTier(target),
      remainingCredits: rem,
      totalFinalCredits,
      requiredGpa,
      maxAchievableCpaNoRetake,
      status,
      pointDeficit: Math.max(0, pointDeficit),
      retakeTargetLetter,
      retakeCandidates,
      recommendedSubset,
      achievableWithRetakes,
    };
  }

  return Object.freeze({
    resolveDefaultWeight,
    isCourseAutoReady,
    validateCourseInputs,
    calculateAcademicWarnings,
    calculateTranscript,
    planTargetCpa,
  });
});
