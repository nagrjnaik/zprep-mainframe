import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import {
  formatDueLabel,
  getLocalDateKey,
  isDueOnOrBefore,
  shiftDateKey,
} from '../src/utils/date.ts';
import {
  applyFlashcardRating,
  applyFlashcardReview,
  applyMcqAttempt,
  getDisplayStreak,
  getRankInfo,
  previewNextInterval,
  recordDailyActivity,
  sanitizeImportedJson,
  validatePersistedState,
} from '../src/utils/spacedReview.ts';

test('local date helpers shift safely across month and year boundaries', () => {
  assert.equal(getLocalDateKey(new Date(2026, 11, 27)), '2026-12-27');
  assert.equal(shiftDateKey('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDateKey('2026-03-01', -1), '2026-02-28');
  assert.equal(isDueOnOrBefore('2026-12-27', '2026-12-27'), true);
  assert.equal(isDueOnOrBefore('2026-12-28', '2026-12-27'), false);
  assert.equal(isDueOnOrBefore(null, '2026-12-27'), false);
  assert.equal(formatDueLabel('2026-12-28', '2026-12-27'), 'Tomorrow');
  assert.equal(formatDueLabel('2026-12-26', '2026-12-27'), 'Due today');
});

test('applyFlashcardReview escalates interval on Got It and resets on Needs Review', () => {
  const r1 = applyFlashcardReview(undefined, true, '2026-12-27', 't1');
  assert.equal(r1.status, 'mastered');
  assert.equal(r1.intervalDays, 3);
  assert.equal(r1.nextDueDate, '2026-12-30');
  assert.equal(r1.needsReview, false);

  const r2 = applyFlashcardReview(r1, true, '2026-12-30', 't2');
  assert.equal(r2.intervalDays, 7);
  assert.equal(r2.nextDueDate, '2027-01-06');

  const r3 = applyFlashcardReview(r2, false, '2027-01-06', 't3');
  assert.equal(r3.status, 'learning');
  assert.equal(r3.intervalDays, 0);
  assert.equal(r3.nextDueDate, '2027-01-06');
  assert.equal(r3.needsReview, true);
  assert.equal(r3.missedCount, 1);

  const hard = applyFlashcardRating(r2, 'hard', '2027-01-06', 't4');
  assert.equal(hard.status, 'learning');
  assert.equal(hard.intervalDays, 4);
  assert.equal(hard.needsReview, true);
  assert.equal(previewNextInterval(r2, 'good'), 14);
  assert.equal(previewNextInterval(r2, 'again'), 0);

  const rank1 = getRankInfo(0);
  assert.equal(rank1.level, 1);
  assert.equal(rank1.title, 'Trainee');
  const rank2 = getRankInfo(500);
  assert.equal(rank2.level, 2);
  assert.equal(rank2.title, 'Batch Dev');
  const rank4 = getRankInfo(2400);
  assert.equal(rank4.level, 4);
  assert.equal(rank4.title, 'DB2 Tuner');
  const rank6 = getRankInfo(5800);
  assert.equal(rank6.level, 6);
  assert.equal(rank6.title, 'Principal SME');
});

test('applyMcqAttempt auto-flags incorrect answers and clears on correct retry', () => {
  const miss = applyMcqAttempt(undefined, 0, false, '2026-12-27', 't1');
  assert.equal(miss.flaggedForReview, true);
  assert.equal(miss.missedCount, 1);
  assert.equal(miss.nextDueDate, '2026-12-27');

  const pass = applyMcqAttempt(miss, 2, true, '2026-12-27', 't2');
  assert.equal(pass.flaggedForReview, false);
  assert.equal(pass.correctCount, 1);
  assert.equal(pass.attempts, 2);
  assert.equal(pass.intervalDays, 3);
});

test('recordDailyActivity manages streak transitions accurately', () => {
  let stats: {
    streakDays: number;
    bestStreakDays: number;
    lastActiveDate: string | null;
    dailyGoal: number;
    xp: number;
    activityByDate: Record<string, { cardsReviewed: number; mcqsAnswered: number; mcqsCorrect: number }>;
  } = {
    streakDays: 0,
    bestStreakDays: 0,
    lastActiveDate: null,
    dailyGoal: 15,
    xp: 0,
    activityByDate: {},
  };

  stats = recordDailyActivity(stats, 'card', true, '2026-12-25');
  assert.equal(stats.streakDays, 1);
  stats = recordDailyActivity(stats, 'mcq', false, '2026-12-25');
  assert.equal(stats.streakDays, 1);
  assert.equal(stats.activityByDate['2026-12-25'].cardsReviewed, 1);
  assert.equal(stats.activityByDate['2026-12-25'].mcqsAnswered, 1);

  stats = recordDailyActivity(stats, 'card', true, '2026-12-26');
  assert.equal(stats.streakDays, 2);
  assert.equal(getDisplayStreak(stats, '2026-12-27'), 2);
  assert.equal(getDisplayStreak(stats, '2026-12-28'), 0);

  stats = recordDailyActivity(stats, 'card', true, '2026-12-29');
  assert.equal(stats.streakDays, 1);
  assert.equal(stats.bestStreakDays, 2);
});

test('sanitizeImportedJson strips prototype-pollution keys and clamps invalid numbers', () => {
  const dirty = JSON.parse(
    '{"ok":1,"__proto__":{"polluted":true},"constructor":"bad","prototype":"bad","nested":{"ok":true,"__proto__":{"x":1}}}'
  );
  const clean = sanitizeImportedJson<Record<string, unknown>>(dirty);
  assert.equal(Object.prototype.hasOwnProperty.call(clean, '__proto__'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(clean, 'constructor'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(clean, 'prototype'), false);
  assert.equal(clean.ok, 1);

  const recovered = validatePersistedState({
    settings: { themeMode: 'invalid', themeAccent: 'neon', fontPreset: 'comic' },
    stats: { dailyGoal: 999 },
  });
  assert.equal(recovered.settings.themeMode, 'light');
  assert.equal(recovered.settings.themeAccent, 'blue');
  assert.equal(recovered.settings.oledBlack, false);
  assert.equal(recovered.settings.fontPreset, 'editorial');
  assert.equal(recovered.settings.fontScale, 1);
  assert.equal(recovered.stats.dailyGoal, 100);

  const validFont = validatePersistedState({
    profile: { displayName: 'Nagraj Naik', roleTitle: 'Senior z/OS Dev' },
    settings: { themeMode: 'dark', themeAccent: 'sage', oledBlack: true, fontPreset: 'serif', fontScale: 9.9 },
  });
  assert.equal(validFont.profile.displayName, 'Nagraj Naik');
  assert.equal(validFont.settings.fontPreset, 'serif');
  assert.equal(validFont.settings.fontScale, 1.25);
  assert.equal(validFont.settings.oledBlack, true);

  assert.equal(validatePersistedState({ settings: { themeAccent: 'slate' } }).settings.themeAccent, 'slate');
  assert.equal(validatePersistedState({ settings: { themeAccent: 'umber' } }).settings.themeAccent, 'umber');
  assert.equal(validatePersistedState({ settings: { highlightAccent: 'invalid' } }).settings.highlightAccent, 'match');
  assert.equal(validatePersistedState({ settings: { highlightAccent: 'sage' } }).settings.highlightAccent, 'sage');
  assert.equal(validatePersistedState({ settings: { highlightAccent: 'umber' } }).settings.highlightAccent, 'umber');
});

test('bundled studyContent.json covers all 8 modules with valid schema', () => {
  const bundlePath = path.resolve(process.cwd(), 'src/data/studyContent.json');
  const raw = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));
  assert.equal(raw.modules.length, 8);
  const ids = new Set(raw.modules.map((m: { id: string }) => m.id));
  const expectedCounts: Record<string, { notes: number; cards: number; mcqs: number }> = {
    jcl: { notes: 24, cards: 50, mcqs: 50 },
    cobol: { notes: 18, cards: 50, mcqs: 50 },
    db2: { notes: 18, cards: 50, mcqs: 50 },
    cics: { notes: 18, cards: 30, mcqs: 30 },
    sql: { notes: 18, cards: 30, mcqs: 30 },
    schedulers: { notes: 15, cards: 30, mcqs: 30 },
    scm: { notes: 12, cards: 30, mcqs: 30 },
    rexx: { notes: 12, cards: 30, mcqs: 30 },
  };
  for (const [required, exp] of Object.entries(expectedCounts)) {
    assert.equal(ids.has(required), true, `Missing module ${required}`);
    const modNotes = raw.quickNotes.filter((n: { moduleId: string }) => n.moduleId === required);
    const modCards = raw.flashcards.filter((c: { moduleId: string }) => c.moduleId === required);
    const modMcqs = raw.mcqs.filter((q: { moduleId: string }) => q.moduleId === required);
    assert.equal(modNotes.length, exp.notes, `Expected ${exp.notes} notes for ${required}`);
    assert.equal(modCards.length, exp.cards, `Expected ${exp.cards} flashcards for ${required}`);
    assert.equal(modMcqs.length, exp.mcqs, `Expected ${exp.mcqs} MCQs for ${required}`);
  }
  assert.equal(ids.has('mq'), false, 'mq module should be removed');
  assert.equal(ids.has('apis'), false, 'apis module should be removed');
  assert.deepEqual(
    [...raw.modules].sort((a: { order: number }, b: { order: number }) => a.order - b.order).map((m: { id: string }) => m.id),
    ['jcl', 'cobol', 'db2', 'cics', 'sql', 'schedulers', 'scm', 'rexx']
  );
  assert.equal(raw.quickNotes.length, 135);
  assert.equal(raw.flashcards.length, 300);
  assert.equal(raw.mcqs.length, 300);

  const noteIds = new Set<string>();
  for (const n of raw.quickNotes) {
    assert.equal(noteIds.has(n.id), false, `Duplicate note ID: ${n.id}`);
    noteIds.add(n.id);
    assert.ok(Array.isArray(n.bullets) && n.bullets.length >= 3, `Too few bullets in ${n.id}`);
    assert.ok(Array.isArray(n.syntax) && n.syntax.length >= 1, `Missing code example in ${n.id}`);
    assert.ok(typeof n.howItWorks === 'string' && n.howItWorks.length >= 150, `Missing/short howItWorks in ${n.id}`);
    assert.equal(n.howItWorks.includes('`'), false, `Raw backtick in howItWorks of ${n.id}`);
    assert.ok(Array.isArray(n.interviewQA) && n.interviewQA.length >= 1, `Missing interviewQA in ${n.id}`);
    for (const qa of n.interviewQA) {
      assert.ok(qa.q.length > 10 && qa.a.length > 40, `Short Q&A in ${n.id}`);
      assert.equal(qa.q.includes('`') || qa.a.includes('`'), false, `Raw backtick in interviewQA of ${n.id}`);
    }
    assert.ok(typeof n.tip === 'string' && n.tip.length > 10, `Missing tip in ${n.id}`);
  }

  // Fact-accuracy regression checks across the entire bundle
  const bundleStr = JSON.stringify(raw);
  assert.equal(/AEIN\s*=\s*NOTFND|AEIN\s*\(13/i.test(bundleStr), false, 'AEIN must never be mapped to NOTFND');
  assert.equal(/DB\.2\.4[^"\\]{0,25}Dataset Trigger/i.test(bundleStr), false, 'CA 7 DB.2.4 is Job Triggering, not Dataset Trigger');
  assert.equal(/MQRC|MQCMIT|z\/OS Connect|IBM MQ/i.test(bundleStr), false, 'No stale MQ/API references should remain in bundle');
  assert.equal(bundleStr.includes('C1G0265W'), false, 'C1G0265W is wrong — use SMGR116E/C (C1G0265I is informational)');
  assert.equal(bundleStr.includes('NDVRRC1'), false, 'Endevor batch driver is NDVRC1 (single R)');
  assert.equal(/check option!/i.test(bundleStr), false, 'No leftover draft text');
  assert.equal(bundleStr.includes('TEST(NOHOOK'), false, 'NOHOOK was removed in Enterprise COBOL v5.1');
  assert.equal(bundleStr.includes('OS400|ZOS'), false, 'Invalid Control-M Automation API job type');
  assert.equal(bundleStr.includes('CLUSTERRATIOF < 85'), false, 'CLUSTERRATIOF uses 0.0-1.0 scale (< 0.85)');
  assert.equal(bundleStr.includes('map."abc"'), false, 'Quoted literal tail map."abc" is a REXX syntax error');
  assert.equal(bundleStr.includes('CA11=YES'), false, 'CA 7 RESTART uses START=, not CA11=YES');
  const cicsJson = JSON.stringify([
    ...raw.quickNotes.filter((n: { moduleId: string }) => n.moduleId === 'cics'),
    ...raw.flashcards.filter((c: { moduleId: string }) => c.moduleId === 'cics'),
    ...raw.mcqs.filter((q: { moduleId: string }) => q.moduleId === 'cics'),
  ]);
  assert.equal(/32,767(?:-byte|\s+bytes)/i.test(cicsJson), false, 'CICS COMMAREA max is 32,763 bytes, not 32,767 bytes');
  assert.equal(/File Utility\s*\(1\.6\)|1\.6\s*\(File Utility\)|1\.6\s+opens File Utility|option 1\.6 opens File/i.test(bundleStr), false, 'Xpediter/CICS File Utility is 5.1/5.2/5.3, not 1.6');
  assert.equal(bundleStr.includes('Xpediter'), true, 'Expected Xpediter coverage across JCL/COBOL/CICS/SCM');
  assert.equal(bundleStr.includes('Site Standards') && bundleStr.includes('Neighborhood') && bundleStr.includes('Forecast'), true, 'Expected BMC Control-M GUI topics');

  const uniqueCardFronts = new Set(raw.flashcards.map((c: { front: string }) => c.front.trim().toLowerCase()));
  const uniqueMcqQs = new Set(raw.mcqs.map((q: { question: string }) => q.question.trim().toLowerCase()));
  assert.equal(uniqueCardFronts.size, 300);
  assert.equal(uniqueMcqQs.size, 300);

  const dist = [0, 0, 0, 0];
  for (const q of raw.mcqs) {
    dist[q.correctIndex]++;
  }
  for (const count of dist) {
    assert.ok(count >= 68 && count <= 82, `Unbalanced MCQ distribution: ${dist.join('/')}`);
  }

  const syllabusCards = raw.flashcards.filter((c: { source: string }) => c.source === 'syllabus');
  const syllabusMcqs = raw.mcqs.filter((q: { source: string }) => q.source === 'syllabus');
  assert.ok(syllabusCards.length >= 18);
  assert.ok(syllabusMcqs.length >= 15);

  for (const q of raw.mcqs) {
    assert.equal(q.options.length, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3);
    assert.ok(q.explanation.length > 10);
  }

  const modSubtopics = new Map<string, Set<string>>(
    raw.modules.map((m: { id: string; subtopics: string[] }) => [m.id, new Set(m.subtopics)])
  );
  for (const n of raw.quickNotes) {
    assert.equal(modSubtopics.get(n.moduleId)?.has(n.subtopic), true, `Unknown subtopic ${n.subtopic} in ${n.id}`);
  }
});

test('incidentLabs contains exactly 37 verified labs with valid suspect lines and answers', () => {
  const labPath = path.resolve(process.cwd(), 'src/data/incidentLabs.ts');
  const src = fs.readFileSync(labPath, 'utf8');
  assert.equal(/AEIN\s*=\s*NOTFND|with AEIN\b|AEIN\s*\(13/i.test(src), false, 'AEIN must never be mapped to NOTFND (AEIM is NOTFND)');
  assert.equal(/00C900A3/.test(src), false, '00C900A3 is CHECK-pending, not COPY-pending (00C90097)');
  assert.equal(src.includes('C1G0265W'), false, 'Use SMGR116E instead of C1G0265W in labs');
  assert.equal(src.includes('COALESCE(MID_NAME, "")'), false, 'SQL string literals use single quotes');
  assert.equal(/32,767(?:-byte|\s+bytes)/i.test(src), false, 'COMMAREA max in lab-cics-3 is 32,763 bytes');

  const decSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/data/errorDecoder.ts'), 'utf8');
  const fgSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/data/fieldGuides.ts'), 'utf8');
  assert.equal(decSrc.includes('C1G0265W') || fgSrc.includes('C1G0265W'), false, 'No C1G0265W in decoder or field guides');
  assert.equal(/32,767(?:-byte|\s+bytes)/i.test(decSrc), false, 'Decoder AEIV should state 32,763 bytes');

  const idMatches = [...src.matchAll(/id:\s*'(lab-[^']+)'/g)].map((m) => m[1]);
  assert.equal(idMatches.length, 37, `Expected 37 labs, got ${idMatches.length}`);
  assert.equal(new Set(idMatches).size, 37, 'Duplicate lab ID found');

  const countMod = (mod: string) => (src.match(new RegExp(`moduleId:\\s*'${mod}'`, 'g')) ?? []).length;
  assert.equal(countMod('jcl'), 8);
  assert.equal(countMod('cobol'), 7);
  assert.equal(countMod('db2'), 7);
  assert.equal(countMod('cics'), 4);
  assert.equal(countMod('sql'), 4);
  assert.equal(countMod('schedulers'), 2);
  assert.equal(countMod('scm'), 2);
  assert.equal(countMod('rexx'), 3);
  assert.equal(countMod('mq'), 0);
  assert.equal(countMod('apis'), 0);

  // Verify every suspectLine is in bounds of its code block
  const blocks = [...src.matchAll(/code:\s*`([\s\S]*?)`,\s*suspectLine:\s*(\d+)/g)];
  assert.equal(blocks.length, 37, `Expected 37 code/suspectLine pairs, got ${blocks.length}`);
  for (const [, codeText, lineStr] of blocks) {
    const lineCount = codeText.split('\n').length;
    const suspectLine = Number(lineStr);
    assert.ok(suspectLine >= 1 && suspectLine <= lineCount, `suspectLine ${suspectLine} out of bounds (1..${lineCount})`);
  }

  // Verify every lab has exactly 1 isCorrect: true option
  const trueCount = (src.match(/isCorrect:\s*true/g) ?? []).length;
  const falseCount = (src.match(/isCorrect:\s*false/g) ?? []).length;
  assert.equal(trueCount, 37);
  assert.equal(falseCount, 74);
});
