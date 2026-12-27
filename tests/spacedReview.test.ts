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
  const rank3 = getRankInfo(500);
  assert.equal(rank3.level, 3);
  assert.equal(rank3.title, 'Ops Specialist');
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
  assert.equal(recovered.stats.dailyGoal, 100);

  const validFont = validatePersistedState({
    profile: { displayName: 'Nagraj Naik', roleTitle: 'Senior z/OS Dev' },
    settings: { themeMode: 'dark', themeAccent: 'sage', oledBlack: true, fontPreset: 'serif' },
  });
  assert.equal(validFont.profile.displayName, 'Nagraj Naik');
  assert.equal(validFont.settings.fontPreset, 'serif');
  assert.equal(validFont.settings.oledBlack, true);
});

test('bundled studyContent.json covers all 7 modules with valid schema', () => {
  const bundlePath = path.resolve(process.cwd(), 'src/data/studyContent.json');
  const raw = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));
  assert.equal(raw.modules.length, 7);
  const ids = new Set(raw.modules.map((m: { id: string }) => m.id));
  for (const required of ['jcl', 'cobol', 'db2', 'mq', 'apis', 'schedulers', 'scm']) {
    assert.equal(ids.has(required), true, `Missing module ${required}`);
    const modCards = raw.flashcards.filter((c: { moduleId: string }) => c.moduleId === required);
    const modMcqs = raw.mcqs.filter((q: { moduleId: string }) => q.moduleId === required);
    assert.equal(modCards.length, 30, `Expected 30 flashcards for ${required}`);
    assert.equal(modMcqs.length, 30, `Expected 30 MCQs for ${required}`);
  }
  assert.equal(raw.quickNotes.length, 72);
  assert.equal(raw.flashcards.length, 210);
  assert.equal(raw.mcqs.length, 210);

  const uniqueCardFronts = new Set(raw.flashcards.map((c: { front: string }) => c.front.trim().toLowerCase()));
  const uniqueMcqQs = new Set(raw.mcqs.map((q: { question: string }) => q.question.trim().toLowerCase()));
  assert.equal(uniqueCardFronts.size, 210);
  assert.equal(uniqueMcqQs.size, 210);

  const dist = [0, 0, 0, 0];
  for (const q of raw.mcqs) {
    dist[q.correctIndex]++;
  }
  for (const count of dist) {
    assert.ok(count >= 45 && count <= 60, `Unbalanced MCQ distribution: ${dist.join('/')}`);
  }

  const syllabusCards = raw.flashcards.filter((c: { source: string }) => c.source === 'syllabus');
  const syllabusMcqs = raw.mcqs.filter((q: { source: string }) => q.source === 'syllabus');
  assert.equal(syllabusCards.length, 24);
  assert.equal(syllabusMcqs.length, 21);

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

test('incidentLabs contains exactly 30 verified labs with valid suspect lines and answers', () => {
  const labPath = path.resolve(process.cwd(), 'src/data/incidentLabs.ts');
  const src = fs.readFileSync(labPath, 'utf8');
  assert.equal(/AEIN\s*=\s*NOTFND|with AEIN\b|AEIN\s*\(13/i.test(src), false, 'AEIN must never be mapped to NOTFND (AEIM is NOTFND)');
  assert.equal(/00C900A3/.test(src), false, '00C900A3 is CHECK-pending, not COPY-pending (00C90097)');

  const idMatches = [...src.matchAll(/id:\s*'(lab-[^']+)'/g)].map((m) => m[1]);
  assert.equal(idMatches.length, 30, `Expected 30 labs, got ${idMatches.length}`);
  assert.equal(new Set(idMatches).size, 30, 'Duplicate lab ID found');

  const countMod = (mod: string) => (src.match(new RegExp(`moduleId:\\s*'${mod}'`, 'g')) ?? []).length;
  assert.equal(countMod('jcl'), 8);
  assert.equal(countMod('cobol'), 7);
  assert.equal(countMod('db2'), 7);
  assert.equal(countMod('mq'), 2);
  assert.equal(countMod('apis'), 2);
  assert.equal(countMod('schedulers'), 2);
  assert.equal(countMod('scm'), 2);

  // Verify every suspectLine is in bounds of its code block
  const blocks = [...src.matchAll(/code:\s*`([\s\S]*?)`,\s*suspectLine:\s*(\d+)/g)];
  assert.equal(blocks.length, 30, `Expected 30 code/suspectLine pairs, got ${blocks.length}`);
  for (const [, codeText, lineStr] of blocks) {
    const lineCount = codeText.split('\n').length;
    const suspectLine = Number(lineStr);
    assert.ok(suspectLine >= 1 && suspectLine <= lineCount, `suspectLine ${suspectLine} out of bounds (1..${lineCount})`);
  }

  // Verify every lab has exactly 1 isCorrect: true option
  const trueCount = (src.match(/isCorrect:\s*true/g) ?? []).length;
  const falseCount = (src.match(/isCorrect:\s*false/g) ?? []).length;
  assert.equal(trueCount, 30);
  assert.equal(falseCount, 60);
});
