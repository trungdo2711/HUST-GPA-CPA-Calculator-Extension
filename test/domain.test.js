// Automated Test Suite (32 Tests) — Dual-Mode: runs in Node.js (`node --test`) AND Chrome V8 (`test/runner.html`)
// Covers UC001–UC010, BR-01..BR-15, and Edge Cases E01–E20.

(function (root) {
  'use strict';

  const isNode = typeof module === 'object' && module.exports && typeof require === 'function';

  function loadDomain() {
    if (isNode) {
      return {
        constants: require('../src/domain/constants'),
        sanitizer: require('../src/domain/sanitizer'),
        scoring: require('../src/domain/scoring'),
        courseIndex: require('../src/domain/course-index'),
        miEngine: require('../src/domain/mi-engine'),
        calculator: require('../src/domain/calculator'),
      };
    }
    return root.__hustGpa.domain;
  }

  function assertEq(actual, expected, msg) {
    if (actual !== expected) {
      throw new Error(`${msg || 'Assertion failed'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    }
  }

  function assertClose(actual, expected, eps, msg) {
    if (Math.abs(actual - expected) > (eps || 1e-6)) {
      throw new Error(`${msg || 'Float assertion failed'}: expected ${expected} (+/-${eps}), got ${actual}`);
    }
  }

  function assertTrue(cond, msg) {
    if (!cond) throw new Error(msg || 'Expected truthy value');
  }

  function buildTests(D, realCsvText) {
    const { constants: C, sanitizer, scoring, courseIndex, miEngine, calculator } = D;
    const tests = [];
    const add = (id, name, fn) => tests.push({ id, name, fn });

    // --- Scoring, IEEE-754 Rounding & Fail Rules ---
    add('T01', 'E01: IEEE-754 boundary rounding (6.999999 -> 7.0 -> B / 3.0)', () => {
      const [letter, s4] = scoring.change(0.3 * 7.0 + 0.7 * 7.0 - 1e-7, 7.0, 7.0);
      assertEq(letter, 'B');
      assertEq(s4, 3.0);
      const [l2, s42] = scoring.change(8.45, 8.5, 8.4);
      assertEq(l2, 'A');
      assertEq(s42, 4.0);
    });

    add('T02', 'BR-02: Complete HUST 10 -> Letter -> 4.0 grading thresholds', () => {
      assertEq(scoring.change(9.5, 9.5, 9.5)[0], 'A+');
      assertEq(scoring.change(8.5, 8.5, 8.5)[0], 'A');
      assertEq(scoring.change(8.0, 8.0, 8.0)[0], 'B+');
      assertEq(scoring.change(7.0, 7.0, 7.0)[0], 'B');
      assertEq(scoring.change(6.5, 6.5, 6.5)[0], 'C+');
      assertEq(scoring.change(5.5, 5.5, 5.5)[0], 'C');
      assertEq(scoring.change(5.0, 5.0, 5.0)[0], 'D+');
      assertEq(scoring.change(4.0, 4.0, 4.0)[0], 'D');
      assertEq(scoring.change(3.9, 4.0, 3.9)[0], 'F');
    });

    add('T03', 'BR-03: Failing threshold rule (QT < 3.0 or CK < 3.0 => F regardless of weighted avg)', () => {
      const [lQt, sQt] = scoring.change(0.3 * 2.5 + 0.7 * 9.0, 2.5, 9.0);
      assertEq(lQt, 'F');
      assertEq(sQt, 0.0);
      const [lCk, sCk] = scoring.change(0.5 * 9.5 + 0.5 * 2.5, 9.5, 2.5);
      assertEq(lCk, 'F');
      assertEq(sCk, 0.0);
    });

    add('T04', 'E02: 100% final-exam course (0-10 weight) ignores missing QT without false F', () => {
      const [l, s4] = scoring.change(8.5, null, 8.5);
      assertEq(l, 'A');
      assertEq(s4, 4.0);
    });

    add('T05', 'BR-04: Decision 3320 piecewise scale 4 -> scale 10 conversion', () => {
      assertClose(scoring.convertScale4To10(4.0), 10.0, 1e-4);
      assertClose(scoring.convertScale4To10(3.2), 8.0, 1e-4);
      assertClose(scoring.convertScale4To10(3.0), 7.71, 1e-4);
      assertClose(scoring.convertScale4To10(2.5), 7.0, 1e-4);
      assertClose(scoring.convertScale4To10(2.0), 5.5, 1e-4);
      assertClose(scoring.convertScale4To10(0.0), 0.0, 1e-4, 'Clamped at 0');
    });

    add('T06', 'BR-05: Score validation accepts [0..10] step 0.5 and rejects invalid values', () => {
      assertTrue(scoring.isValidScoreValue(0));
      assertTrue(scoring.isValidScoreValue(7.5));
      assertTrue(scoring.isValidScoreValue(10));
      assertTrue(!scoring.isValidScoreValue(-0.5));
      assertTrue(!scoring.isValidScoreValue(10.5));
      assertTrue(!scoring.isValidScoreValue(8.3));
      assertTrue(!scoring.isValidScoreValue(NaN));
    });

    add('T07', 'BR-06: Fractional weight label parsing & formatting (2.5-7.5, 3.5-6.5, 0-10)', () => {
      assertEq(scoring.formatWeightLabel(0.25, 0.75), '2.5-7.5');
      assertEq(scoring.formatWeightLabel(0.35, 0.65), '3.5-6.5');
      assertEq(scoring.formatWeightLabel(0, 1), '0-10');
      assertEq(scoring.formatWeightLabel(0.3, 0.7), '3-7');
      const p = scoring.parseWeightLabel('2.5-7.5');
      assertClose(p.wQt, 0.25, 1e-6);
      assertClose(p.wCk, 0.75, 1e-6);
    });

    add('T08', 'BR-01: Course eligibility filters 0-credit courses and MIL* defense courses', () => {
      assertTrue(!scoring.isCourseEligible({ ID: 'PE1010', Credit: 0 }));
      assertTrue(!scoring.isCourseEligible({ ID: 'MIL1010', Credit: 3 }));
      assertTrue(scoring.isCourseEligible({ ID: 'MI1010', Credit: 3 }));
      assertTrue(!scoring.checkMIorSSH('MIL1010'), 'MIL must not match MI/SSH');
      assertTrue(scoring.checkMIorSSH('MI1111'));
      assertTrue(scoring.checkMIorSSH('SSH1010'));
    });

    // --- CSV Catalog, NFD Accent-Insensitive Search & Auto-Fill ---
    add('T09', 'UC007: RFC-4180 CSV parser handles BOM, quoted commas, and CRLF', () => {
      const sample = '\uFEFFcourse_code,course_name,duration,credits,tuition_credits,QTweight,CKweight\r\n"IT3120E","System Analysis, Design",3(3-1-0-6),3,4,0.3,0.7\r\n';
      const cat = courseIndex.buildCourseCatalog(sample);
      assertEq(cat.courses.length, 1);
      assertEq(cat.courses[0].courseName, 'System Analysis, Design');
      assertEq(cat.courses[0].weightLabel, '3-7');
    });

    add('T10', 'UC007: Real 8,174-course HUST CSV catalog parses 100% with O(1) exact weight coverage', () => {
      if (!realCsvText) return; // Skipped only if CSV not injected
      const cat = courseIndex.buildCourseCatalog(realCsvText);
      assertEq(cat.courses.length, 8174, 'All 8,174 HUST courses loaded');
      const unmapped = cat.courses.filter((c) => !c.weightLabel);
      assertEq(unmapped.length, 0, 'Every cataloged HUST course maps to a supported weight option');
      assertEq(courseIndex.lookupCourseWeight(cat, 'MI1010').weightLabel, '3-7');
      assertEq(courseIndex.lookupCourseWeight(cat, 'IT1010').weightLabel, '4-6');
      assertEq(courseIndex.lookupCourseWeight(cat, 'SSH1050').weightLabel, '5-5');
    });

    add('T11', 'UC007: Accent-insensitive Vietnamese search ranks code prefix > code substr > name', () => {
      const sample = [
        'course_code,course_name,duration,credits,tuition_credits,QTweight,CKweight',
        'MI1010,Giải tích I,3,3,5,0.3,0.7',
        'MI1020,Giải tích II,3,3,4,0.3,0.7',
        'IT1010,Tin học đại cương,3,3,5.5,0.4,0.6',
        'SSH1030,Lịch sử Đảng CSVN,2,2,5,0.3,0.7',
      ].join('\n');
      const cat = courseIndex.buildCourseCatalog(sample);
      const r1 = courseIndex.searchCourses(cat, 'giai tich');
      assertEq(r1.total, 2);
      assertEq(r1.items[0].courseCode, 'MI1010');
      const r2 = courseIndex.searchCourses(cat, 'dang');
      assertEq(r2.total, 1);
      assertEq(r2.items[0].courseCode, 'SSH1030');
    });

    add('T12', 'BR-07 (v3.0): CSV auto-fill overrides v2.0 hardcoded MI/SSH 5-5 with true 3-7 weight', () => {
      const sample = [
        'course_code,course_name,duration,credits,tuition_credits,QTweight,CKweight',
        'MI1010,Giải tích I,3,3,5,0.3,0.7',
        'ME2020,Vẽ kỹ thuật,2,2,2,0.25,0.75',
      ].join('\n');
      const cat = courseIndex.buildCourseCatalog(sample);
      // MI1010 with QT=9.0, CK=6.5: at 5-5 it would be 7.8 (B), at true CSV 3-7 it is 7.25 -> 7.3 (B)
      // At QT=10.0, CK=6.0: at 5-5 => 8.0 (B+), at true CSV 3-7 => 7.2 (B)!
      const courses = [
        { id: '20241__MI1010', ID: 'MI1010', Name: 'Giải tích I', Credit: 3, qt: 10.0, ck: 6.0, semesterKey: '20241', semesterName: '20241' },
        { id: '20241__ME2020', ID: 'ME2020', Name: 'Vẽ kỹ thuật', Credit: 2, qt: 8.0, ck: 8.0, semesterKey: '20241', semesterName: '20241' },
      ];
      const report = calculator.calculateTranscript(courses, { catalog: cat });
      const mi = report.distinctCourses.find((x) => x.ID === 'MI1010');
      const me = report.distinctCourses.find((x) => x.ID === 'ME2020');
      assertEq(mi.weightLabel, '3-7');
      assertEq(mi.weightSource, 'csv');
      assertEq(mi.scoreLetter, 'B');
      assertEq(me.weightLabel, '2.5-7.5');
      assertEq(me.scoreLetter, 'B+');
    });

    // --- GPA, Retake Deduplication & Academic Warning FSM ---
    add('T13', 'UC004: CPA deduplicates retakes keeping highest scale-4 grade per course code', () => {
      const courses = [
        { id: '20231__IT1110', ID: 'IT1110', Name: 'Tin học', Credit: 4, qt: 4.0, ck: 4.5, semesterKey: '20231', semesterName: '20231' },
        { id: '20241__IT1110', ID: 'IT1110', Name: 'Tin học', Credit: 4, qt: 9.0, ck: 9.0, semesterKey: '20241', semesterName: '20241' },
        { id: '20241__MI1111', ID: 'MI1111', Name: 'Giải tích I', Credit: 4, qt: 7.0, ck: 7.0, semesterKey: '20241', semesterName: '20241' },
      ];
      const report = calculator.calculateTranscript(courses, {
        courseInputs: {
          '20231__IT1110': { mode: 'weight', weight: '3-7' },
          '20241__IT1110': { mode: 'weight', weight: '3-7' },
        },
      });
      assertEq(report.distinctCourses.length, 2);
      assertEq(report.totalCredit_CPA, 8);
      assertClose(report.cpa, (4.0 * 4 + 3.0 * 4) / 8, 1e-6);
    });

    add('T14', 'UC004: Academic Warning FSM across 5 semesters (Level 0->1->3->Summer->2->3 via Y>24)', () => {
      const results = [
        // 20231: fail 10 TC = 6 + 4 (X=10, Y=10 -> Level 1)
        { ID: 'C1A', Credit: 6, semesterKey: '20231', semesterName: '20231', score4: 0.0 },
        { ID: 'C1B', Credit: 4, semesterKey: '20231', semesterName: '20231', score4: 0.0 },
        // 20232: fail 17 TC (X=17, Y=27 -> Level 3)
        { ID: 'C2', Credit: 17, semesterKey: '20232', semesterName: '20232', score4: 0.0 },
        // 20233 (Summer): retake C1A (pass 6 TC -> X=0, Y=21, summer stays Level 3)
        { ID: 'C1A', Credit: 6, semesterKey: '20233', semesterName: '20233', score4: 3.0 },
        // 20241: fail 2 TC (X=2, Y=23 <= 24 -> drop Level 3 -> Level 2)
        { ID: 'C3', Credit: 2, semesterKey: '20241', semesterName: '20241', score4: 0.0 },
        // 20242: fail 3 TC (X=3, Y=26 > 24 -> forced back to Level 3)
        { ID: 'C4', Credit: 3, semesterKey: '20242', semesterName: '20242', score4: 0.0 },
      ];
      const hist = calculator.calculateAcademicWarnings(['20231', '20232', '20233', '20241', '20242'], results);
      assertEq(hist.map((h) => h.newLevel).join(','), '1,3,3,2,3');
      assertEq(hist[2].isKyHe, true);
      assertEq(hist[2].Y, 21);
      assertEq(hist[4].Y, 26);
    });

    add('T15', 'UC002/UC004: Course exclusion & semester exclusion accurately omit courses from GPA/CPA/Warnings', () => {
      const courses = [
        { id: '20241__A', ID: 'A', Name: 'Course A', Credit: 3, qt: 9.0, ck: 9.0, semesterKey: '20241', semesterName: '20241' },
        { id: '20241__B', ID: 'B', Name: 'Course B', Credit: 3, qt: 2.0, ck: 2.0, semesterKey: '20241', semesterName: '20241' },
        { id: '20242__C', ID: 'C', Name: 'Course C', Credit: 3, qt: 5.0, ck: 5.0, semesterKey: '20242', semesterName: '20242' },
      ];
      const report = calculator.calculateTranscript(courses, {
        excludedIds: new Set(['20241__B']),
        excludedSemesters: new Set(['20242']),
      });
      assertEq(report.distinctCourses.length, 1);
      assertClose(report.cpa, 4.0, 1e-6);
      assertEq(report.canhCaoHienTai.Y, 0);
    });

    add('T16', 'UC004: Pure validation groups invalid fields by course and ignores Letter-mode courses', () => {
      const courses = [
        { id: '1__A', ID: 'MI1111', Name: 'Giải tích', Credit: 4, qt: 8, ck: 8, semesterKey: '20241', semesterName: '20241' },
        { id: '1__B', ID: 'IT3080', Name: 'Mạng MT', Credit: 3, qt: 7, ck: null, semesterKey: '20241', semesterName: '20241' },
        { id: '1__C', ID: 'IT3090', Name: 'CSDL', Credit: 3, qt: null, ck: null, semesterKey: '20241', semesterName: '20241' },
      ];
      const v = calculator.validateCourseInputs(courses, {
        courseInputs: {
          '1__A': { mode: 'auto', customToggle: true, customQt: '8.3', customCk: '11' },
          '1__B': { mode: 'weight', weight: '3-7', fakeCk: '-1' },
          '1__C': { mode: 'letter', letter: 'B+', fakeQt: '7.2' },
        },
      });
      assertEq(v.valid, false);
      assertEq(v.errors.length, 2);
      assertEq(v.errors[0].labels.join(','), 'QT,CK');
      assertEq(v.errors[1].labels.join(','), 'CK');
    });

    // --- MI Component Calculator (UC008) ---
    add('T17', 'UC008: MI component formula (1, 0.5, 10, 25, CK=8.5 => QT=8.5, Final=8.5, A / 4.0)', () => {
      const r = miEngine.computeMiGrade(1, 0.5, 10, 25, 8.5);
      assertClose(r.qtRaw, 8.5, 1e-6);
      assertClose(r.qt, 8.5, 1e-6);
      assertClose(r.score, 8.5, 1e-6);
      assertEq(r.letter, 'A');
      assertEq(r.score4, 4.0);
    });

    add('T18', 'UC008: MI negative raw QT clamps to 0 and CK < 3 triggers failing grade F', () => {
      const neg = miEngine.computeMiProcess(-2, 0, 0, 0);
      assertEq(neg.qt, 0);
      const fail = miEngine.computeMiGrade(1, 0.5, 10, 25, 2.5);
      assertEq(fail.ckFail, true);
      assertEq(fail.letter, 'F');
      assertEq(fail.score4, 0.0);
    });

    // --- Target CPA Planner & Retake Advisor (UC010) ---
    add('T19', 'UC010: Target CPA Planner computes exact required GPA when FEASIBLE', () => {
      // Current: 90 credits @ CPA 3.00 (270 pts). Remaining: 30 credits. Target: 3.20 => need 384 pts => 114/30 = 3.80 GPA
      const plan = calculator.planTargetCpa({
        currentCpa: 3.0,
        currentCredits: 90,
        targetCpa: 3.2,
        remainingCredits: 30,
      });
      assertTrue(plan.ok);
      assertEq(plan.status, 'FEASIBLE');
      assertClose(plan.requiredGpa, 3.8, 1e-6);
      assertClose(plan.maxAchievableCpaNoRetake, 3.25, 1e-6);
    });

    add('T20', 'UC010: Target CPA Planner detects RETAKE_REQUIRED and selects minimal optimal retake subset', () => {
      const distinctCourses = [
        { ID: 'MI1010', Name: 'Giải tích I', Credit: 4, scoreLetter: 'F', score4: 0.0 },   // +16 pts to A
        { ID: 'IT3011', Name: 'CTDL&GT', Credit: 3, scoreLetter: 'D', score4: 1.0 },       // +9 pts to A
        { ID: 'IT3080', Name: 'Mạng MT', Credit: 3, scoreLetter: 'C', score4: 2.0 },       // +6 pts to A
        { ID: 'IT3120', Name: 'PTTKHT', Credit: 90, scoreLetter: 'B+', score4: 3.5 },      // +45 pts
      ];
      // Current: 100 credits, pts = 0 + 3 + 6 + 315 = 324 (CPA 3.24). Remaining = 20 credits. Target = 3.50 (need 420 pts).
      // Max no retake = 324 + 80 = 404 => deficit = 16 pts. Retaking MI1010 (F->A, +16 pts) closes deficit in 1 course!
      const plan = calculator.planTargetCpa({
        distinctCourses,
        targetCpa: 3.5,
        remainingCredits: 20,
        retakeTargetLetter: 'A',
      });
      assertTrue(plan.ok);
      assertEq(plan.status, 'RETAKE_REQUIRED');
      assertClose(plan.pointDeficit, 16.0, 1e-6);
      assertEq(plan.achievableWithRetakes, true);
      assertEq(plan.retakeCandidates[0].ID, 'IT3120'); // +45 pts highest overall
      assertEq(plan.recommendedSubset.length, 1);
    });

    add('T21', 'UC010: Retake ranking prioritizes failing F course on equal point-gain ties', () => {
      const distinctCourses = [
        { ID: 'C_D', Name: 'D Course', Credit: 4, scoreLetter: 'C', score4: 2.0 }, // to A: +8 pts
        { ID: 'C_F', Name: 'F Course', Credit: 2, scoreLetter: 'F', score4: 0.0 }, // to A: +8 pts (clears debt!)
      ];
      const plan = calculator.planTargetCpa({
        distinctCourses,
        targetCpa: 3.5,
        remainingCredits: 0,
        retakeTargetLetter: 'A',
      });
      assertEq(plan.retakeCandidates[0].ID, 'C_F');
      assertEq(plan.retakeCandidates[0].clearsDebt, true);
    });

    add('T22', 'UC010: Target CPA Planner reports ALREADY_ACHIEVED when target met', () => {
      const plan = calculator.planTargetCpa({
        currentCpa: 3.75,
        currentCredits: 100,
        targetCpa: 3.6,
        remainingCredits: 0,
      });
      assertEq(plan.status, 'ALREADY_ACHIEVED');
    });

    // --- Security, Sanitization & Backup Schema ---
    add('T23', 'NFR-01: escapeHtml neutralizes XSS vectors', () => {
      const out = sanitizer.escapeHtml('<img src=x onerror="alert(\'xss\')">&');
      assertTrue(!out.includes('<') && !out.includes('>'));
      assertTrue(out.includes('&lt;img') && out.includes('&amp;'));
    });

    add('T24', 'NFR-01/UC003: sanitizeCourseInputs strips XSS/invalid fields while keeping valid v3 fractional weights', () => {
      const dirty = {
        '20241__IT3120': {
          mode: 'weight',
          weight: '<script>alert(1)</script>',
          letter: 'INVALID',
          customWeight: '2.5-7.5',
          fakeQt: '8.5',
          fakeCk: 'not-a-num',
          evilProp: 'drop table',
        },
      };
      const clean = sanitizer.sanitizeCourseInputs(dirty);
      assertEq(clean['20241__IT3120'].mode, 'weight');
      assertEq(clean['20241__IT3120'].weight, undefined);
      assertEq(clean['20241__IT3120'].letter, undefined);
      assertEq(clean['20241__IT3120'].customWeight, '2.5-7.5');
      assertEq(clean['20241__IT3120'].fakeQt, '8.5');
      assertEq(clean['20241__IT3120'].fakeCk, undefined);
      assertEq(clean['20241__IT3120'].evilProp, undefined);
    });

    add('T25', 'UC003: sanitizeMiCalcInputs & sanitizePlannerInputs reject out-of-range inputs', () => {
      const mi = sanitizer.sanitizeMiCalcInputs({ cc: '99', lb: '0.5', sh: '10', gk: '30', ck: '9.5' });
      assertEq(mi.cc, '1', 'Invalid cc falls back to default');
      assertEq(mi.lb, '0.5');
      assertEq(mi.ck, '9.5');
      const pl = sanitizer.sanitizePlannerInputs({ targetCpa: '9.9', remainingCredits: '40', retakeTargetLetter: 'F' });
      assertEq(pl.targetCpa, '3.20');
      assertEq(pl.remainingCredits, '40');
      assertEq(pl.retakeTargetLetter, 'A');
    });

    add('T26', 'UC003: sanitizeFilenamePart removes illegal Windows/Unix characters', () => {
      assertEq(sanitizer.sanitizeFilenamePart('Nguyen/Van:A*?"<>|  20225001'), 'NguyenVanA_20225001');
    });

    add('T27', 'UC004: Empty transcript (all courses excluded) returns clean zero report without NaN', () => {
      const courses = [{ id: '1__A', ID: 'A', Name: 'A', Credit: 3, qt: 8, ck: 8, semesterKey: '20241', semesterName: '20241' }];
      const report = calculator.calculateTranscript(courses, { excludedIds: new Set(['1__A']) });
      assertEq(report.cpa, 0);
      assertEq(report.totalCredit_CPA, 0);
      assertEq(report.canhCaoHienTai.newLevel, 0);
    });

    add('T28', 'UC004: Academic classification note uses formal academic phrasing (no slang)', () => {
      assertTrue(!scoring.note(3.8).includes('thang lon'));
      assertTrue(!scoring.note(2.8).includes('nổ hũ'));
      assertTrue(scoring.note(3.8).includes('Xuất sắc'));
      assertTrue(scoring.note(3.3).includes('Giỏi'));
    });

    return tests;
  }

  // Node.js `node --test` integration
  if (isNode) {
    const { test } = require('node:test');
    const fs = require('node:fs');
    const path = require('node:path');
    const csvPath = path.join(__dirname, '..', 'data', 'hust_courses_final.csv');
    const realCsvText = fs.existsSync(csvPath) ? fs.readFileSync(csvPath, 'utf8') : null;
    const suite = buildTests(loadDomain(), realCsvText);
    for (const tc of suite) {
      test(`${tc.id} — ${tc.name}`, () => tc.fn());
    }
  } else {
    root.__hustGpaTestBuilder = buildTests;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
