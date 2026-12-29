import type {
  CardProgress,
  CardRating,
  DailyActivity,
  FontPreset,
  HighlightAccent,
  McqProgress,
  NoteProgress,
  PersistedAppState,
  StudyStats,
  ThemeAccent,
  ThemeMode,
} from '@/types/app';
import { getLocalDateKey, isDueOnOrBefore, shiftDateKey } from './date.ts';

export const STATE_VERSION = 2;
const INTERVAL_LADDER = [1, 3, 7, 14, 30];
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const XP_REWARDS = {
  cardGood: 6,
  cardHard: 2,
  cardAgain: 0,
  mcqCorrect: 10,
  mcqMiss: 0,
  noteRead: 8,
  labComplete: 35,
  labReplay: 5,
  dailyMissionBonus: 25,
} as const;

export interface RankTier {
  level: number;
  title: string;
  minXp: number;
  nextXp: number;
}

// Tuned against full single-pass content (~5,990 XP across 120 guides, 240 cards, 240 MCQs, 34 labs)
export const RANK_TIERS: RankTier[] = [
  { level: 1, title: 'Trainee', minXp: 0, nextXp: 350 },
  { level: 2, title: 'Batch Dev', minXp: 350, nextXp: 1000 },
  { level: 3, title: 'Ops Specialist', minXp: 1000, nextXp: 2100 },
  { level: 4, title: 'DB2 Tuner', minXp: 2100, nextXp: 3600 },
  { level: 5, title: 'z/OS Architect', minXp: 3600, nextXp: 5800 },
  { level: 6, title: 'Principal SME', minXp: 5800, nextXp: 8500 },
];

export function getRankInfo(xp: number): RankTier & { progressPct: number } {
  const safeXp = Math.max(0, Math.floor(xp));
  let current = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (safeXp >= tier.minXp) current = tier;
  }
  const span = Math.max(1, current.nextXp - current.minXp);
  const progressPct = current.level === RANK_TIERS.length
    ? 100
    : Math.min(100, Math.round(((safeXp - current.minXp) / span) * 100));
  return { ...current, progressPct };
}

export const DEFAULT_CARD_PROGRESS: CardProgress = {
  status: 'new',
  reviews: 0,
  correctCount: 0,
  missedCount: 0,
  intervalDays: 0,
  nextDueDate: null,
  needsReview: false,
  bookmarked: false,
  lastReviewedAt: null,
};

export const DEFAULT_MCQ_PROGRESS: McqProgress = {
  attempts: 0,
  correctCount: 0,
  missedCount: 0,
  lastSelectedIndex: null,
  intervalDays: 0,
  nextDueDate: null,
  flaggedForReview: false,
  bookmarked: false,
  lastAttemptedAt: null,
};

export const DEFAULT_NOTE_PROGRESS: NoteProgress = {
  read: false,
  markedForRevision: false,
  lastReadAt: null,
};

export function createInitialState(): PersistedAppState {
  return {
    version: STATE_VERSION,
    profile: {
      displayName: 'z/OS Engineer',
      roleTitle: 'Mainframe Dev & Ops',
    },
    settings: {
      themeMode: 'light',
      themeAccent: 'blue',
      highlightAccent: 'match',
      oledBlack: false,
      fontPreset: 'editorial',
      fontScale: 1,
      hapticsEnabled: true,
      soundsEnabled: true,
    },
    cardProgress: {},
    mcqProgress: {},
    noteProgress: {},
    completedLabIds: [],
    dailyMissionDate: null,
    stats: {
      streakDays: 0,
      bestStreakDays: 0,
      lastActiveDate: null,
      dailyGoal: 15,
      xp: 0,
      activityByDate: {},
    },
  };
}

function nextInterval(currentDays: number): number {
  if (currentDays <= 0) return 3;
  for (const step of INTERVAL_LADDER) {
    if (step > currentDays) return step;
  }
  return 30;
}

export function previewNextInterval(prev: CardProgress | undefined, rating: CardRating): number {
  const base = prev ?? DEFAULT_CARD_PROGRESS;
  if (rating === 'again') return 0;
  if (rating === 'hard') return Math.max(1, base.intervalDays <= 1 ? 1 : Math.round(base.intervalDays * 0.6));
  return nextInterval(base.intervalDays);
}

export function applyFlashcardRating(
  prev: CardProgress | undefined,
  rating: CardRating,
  todayKey: string = getLocalDateKey(),
  timestamp: string = new Date().toISOString()
): CardProgress {
  const base = prev ?? DEFAULT_CARD_PROGRESS;
  if (rating === 'good') {
    const newInterval = nextInterval(base.intervalDays);
    return {
      ...base,
      status: 'mastered',
      reviews: base.reviews + 1,
      correctCount: base.correctCount + 1,
      intervalDays: newInterval,
      nextDueDate: shiftDateKey(todayKey, newInterval),
      needsReview: false,
      lastReviewedAt: timestamp,
    };
  }
  if (rating === 'hard') {
    const newInterval = Math.max(1, base.intervalDays <= 1 ? 1 : Math.round(base.intervalDays * 0.6));
    return {
      ...base,
      status: 'learning',
      reviews: base.reviews + 1,
      correctCount: base.correctCount + 1,
      intervalDays: newInterval,
      nextDueDate: shiftDateKey(todayKey, newInterval),
      needsReview: true,
      lastReviewedAt: timestamp,
    };
  }

  return {
    ...base,
    status: 'learning',
    reviews: base.reviews + 1,
    missedCount: base.missedCount + 1,
    intervalDays: 0,
    nextDueDate: todayKey,
    needsReview: true,
    lastReviewedAt: timestamp,
  };
}

export function applyFlashcardReview(
  prev: CardProgress | undefined,
  gotIt: boolean,
  todayKey: string = getLocalDateKey(),
  timestamp: string = new Date().toISOString()
): CardProgress {
  return applyFlashcardRating(prev, gotIt ? 'good' : 'again', todayKey, timestamp);
}

export function applyMcqAttempt(
  prev: McqProgress | undefined,
  selectedIndex: number,
  isCorrect: boolean,
  todayKey: string = getLocalDateKey(),
  timestamp: string = new Date().toISOString()
): McqProgress {
  const base = prev ?? DEFAULT_MCQ_PROGRESS;
  if (isCorrect) {
    const newInterval = nextInterval(base.intervalDays);
    return {
      ...base,
      attempts: base.attempts + 1,
      correctCount: base.correctCount + 1,
      lastSelectedIndex: selectedIndex,
      intervalDays: newInterval,
      nextDueDate: shiftDateKey(todayKey, newInterval),
      flaggedForReview: false,
      lastAttemptedAt: timestamp,
    };
  }

  return {
    ...base,
    attempts: base.attempts + 1,
    missedCount: base.missedCount + 1,
    lastSelectedIndex: selectedIndex,
    intervalDays: 0,
    nextDueDate: todayKey,
    flaggedForReview: true,
    lastAttemptedAt: timestamp,
  };
}

export function recordDailyActivity(
  stats: StudyStats,
  kind: 'card' | 'mcq',
  isCorrect: boolean,
  todayKey: string = getLocalDateKey()
): StudyStats {
  const existing: DailyActivity = stats.activityByDate[todayKey] ?? {
    cardsReviewed: 0,
    mcqsAnswered: 0,
    mcqsCorrect: 0,
  };

  const updatedDay: DailyActivity = {
    cardsReviewed: existing.cardsReviewed + (kind === 'card' ? 1 : 0),
    mcqsAnswered: existing.mcqsAnswered + (kind === 'mcq' ? 1 : 0),
    mcqsCorrect: existing.mcqsCorrect + (kind === 'mcq' && isCorrect ? 1 : 0),
  };

  let streakDays = stats.streakDays;
  if (stats.lastActiveDate === todayKey) {
    streakDays = Math.max(1, streakDays);
  } else if (stats.lastActiveDate === shiftDateKey(todayKey, -1)) {
    streakDays = Math.max(1, streakDays + 1);
  } else {
    streakDays = 1;
  }

  const bestStreakDays = Math.max(stats.bestStreakDays, streakDays);

  // Keep up to 120 most recent days to prevent unbounded storage growth
  const activityByDate: Record<string, DailyActivity> = {
    ...stats.activityByDate,
    [todayKey]: updatedDay,
  };
  const keys = Object.keys(activityByDate).sort();
  if (keys.length > 120) {
    for (let i = 0; i < keys.length - 120; i++) {
      delete activityByDate[keys[i]];
    }
  }

  return {
    ...stats,
    streakDays,
    bestStreakDays,
    lastActiveDate: todayKey,
    activityByDate,
  };
}

export function getDisplayStreak(stats: StudyStats, todayKey: string = getLocalDateKey()): number {
  if (!stats.lastActiveDate) return 0;
  if (stats.lastActiveDate === todayKey || stats.lastActiveDate === shiftDateKey(todayKey, -1)) {
    return stats.streakDays;
  }
  return 0;
}

export function isCardInReviewQueue(progress: CardProgress | undefined, todayKey: string): boolean {
  if (!progress) return false;
  return (
    progress.needsReview ||
    progress.bookmarked ||
    isDueOnOrBefore(progress.nextDueDate, todayKey)
  );
}

export function isMcqInReviewQueue(progress: McqProgress | undefined, todayKey: string): boolean {
  if (!progress) return false;
  return (
    progress.flaggedForReview ||
    progress.bookmarked ||
    isDueOnOrBefore(progress.nextDueDate, todayKey)
  );
}

export function sanitizeImportedJson<T>(raw: unknown, depth: number = 0): T {
  if (depth > 8 || raw === null || raw === undefined) return raw as T;
  if (Array.isArray(raw)) {
    return raw.slice(0, 5000).map((item) => sanitizeImportedJson(item, depth + 1)) as unknown as T;
  }
  if (typeof raw === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (FORBIDDEN_KEYS.has(k)) continue;
      clean[k] = sanitizeImportedJson(v, depth + 1);
    }
    return clean as T;
  }
  if (typeof raw === 'string') {
    return raw.slice(0, 2000) as unknown as T;
  }
  if (typeof raw === 'number' && !Number.isFinite(raw)) {
    return 0 as unknown as T;
  }
  return raw as T;
}

const VALID_MODES = new Set<ThemeMode>(['light', 'dark']);
const VALID_ACCENTS = new Set<ThemeAccent>(['blue', 'sage', 'lavender', 'tangerine', 'coral', 'slate', 'umber']);
const VALID_HIGHLIGHTS = new Set<HighlightAccent>(['match', 'blue', 'sage', 'lavender', 'tangerine', 'coral', 'slate', 'umber']);
const VALID_FONT_PRESETS = new Set<FontPreset>(['editorial', 'serif', 'geometric', 'console', 'classic', 'devcode']);

export function validatePersistedState(raw: unknown): PersistedAppState {
  const fallback = createInitialState();
  if (!raw || typeof raw !== 'object') return fallback;

  const data = sanitizeImportedJson<Record<string, unknown>>(raw);
  const rawSettings = (data.settings as Record<string, unknown> | undefined) ?? {};
  const themeMode = VALID_MODES.has(rawSettings.themeMode as ThemeMode)
    ? (rawSettings.themeMode as ThemeMode)
    : fallback.settings.themeMode;
  const themeAccent = VALID_ACCENTS.has(rawSettings.themeAccent as ThemeAccent)
    ? (rawSettings.themeAccent as ThemeAccent)
    : fallback.settings.themeAccent;
  const highlightAccent = VALID_HIGHLIGHTS.has(rawSettings.highlightAccent as HighlightAccent)
    ? (rawSettings.highlightAccent as HighlightAccent)
    : fallback.settings.highlightAccent;
  const fontPreset = VALID_FONT_PRESETS.has(rawSettings.fontPreset as FontPreset)
    ? (rawSettings.fontPreset as FontPreset)
    : fallback.settings.fontPreset;

  const rawStats = (data.stats as Record<string, unknown> | undefined) ?? {};
  const dailyGoalRaw = typeof rawStats.dailyGoal === 'number' ? Math.round(rawStats.dailyGoal) : 15;
  const dailyGoal = Math.min(100, Math.max(5, dailyGoalRaw));

  const activityByDate: Record<string, DailyActivity> = {};
  if (rawStats.activityByDate && typeof rawStats.activityByDate === 'object') {
    for (const [dateKey, val] of Object.entries(rawStats.activityByDate as Record<string, unknown>)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !val || typeof val !== 'object') continue;
      const d = val as Record<string, unknown>;
      activityByDate[dateKey] = {
        cardsReviewed: typeof d.cardsReviewed === 'number' && d.cardsReviewed >= 0 ? Math.floor(d.cardsReviewed) : 0,
        mcqsAnswered: typeof d.mcqsAnswered === 'number' && d.mcqsAnswered >= 0 ? Math.floor(d.mcqsAnswered) : 0,
        mcqsCorrect: typeof d.mcqsCorrect === 'number' && d.mcqsCorrect >= 0 ? Math.floor(d.mcqsCorrect) : 0,
      };
    }
  }

  const cardProgress: Record<string, CardProgress> = {};
  if (data.cardProgress && typeof data.cardProgress === 'object') {
    for (const [id, val] of Object.entries(data.cardProgress as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const c = val as Record<string, unknown>;
      const status = c.status === 'mastered' || c.status === 'learning' ? c.status : 'new';
      cardProgress[id] = {
        status,
        reviews: typeof c.reviews === 'number' && c.reviews >= 0 ? Math.floor(c.reviews) : 0,
        correctCount: typeof c.correctCount === 'number' && c.correctCount >= 0 ? Math.floor(c.correctCount) : 0,
        missedCount: typeof c.missedCount === 'number' && c.missedCount >= 0 ? Math.floor(c.missedCount) : 0,
        intervalDays: typeof c.intervalDays === 'number' && c.intervalDays >= 0 ? Math.floor(c.intervalDays) : 0,
        nextDueDate: typeof c.nextDueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.nextDueDate) ? c.nextDueDate : null,
        needsReview: Boolean(c.needsReview),
        bookmarked: Boolean(c.bookmarked),
        lastReviewedAt: typeof c.lastReviewedAt === 'string' ? c.lastReviewedAt : null,
      };
    }
  }

  const mcqProgress: Record<string, McqProgress> = {};
  if (data.mcqProgress && typeof data.mcqProgress === 'object') {
    for (const [id, val] of Object.entries(data.mcqProgress as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const q = val as Record<string, unknown>;
      mcqProgress[id] = {
        attempts: typeof q.attempts === 'number' && q.attempts >= 0 ? Math.floor(q.attempts) : 0,
        correctCount: typeof q.correctCount === 'number' && q.correctCount >= 0 ? Math.floor(q.correctCount) : 0,
        missedCount: typeof q.missedCount === 'number' && q.missedCount >= 0 ? Math.floor(q.missedCount) : 0,
        lastSelectedIndex:
          typeof q.lastSelectedIndex === 'number' && q.lastSelectedIndex >= 0 && q.lastSelectedIndex <= 3
            ? Math.floor(q.lastSelectedIndex)
            : null,
        intervalDays: typeof q.intervalDays === 'number' && q.intervalDays >= 0 ? Math.floor(q.intervalDays) : 0,
        nextDueDate: typeof q.nextDueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(q.nextDueDate) ? q.nextDueDate : null,
        flaggedForReview: Boolean(q.flaggedForReview),
        bookmarked: Boolean(q.bookmarked),
        lastAttemptedAt: typeof q.lastAttemptedAt === 'string' ? q.lastAttemptedAt : null,
      };
    }
  }

  const noteProgress: Record<string, NoteProgress> = {};
  if (data.noteProgress && typeof data.noteProgress === 'object') {
    for (const [id, val] of Object.entries(data.noteProgress as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const n = val as Record<string, unknown>;
      noteProgress[id] = {
        read: Boolean(n.read),
        markedForRevision: Boolean(n.markedForRevision),
        lastReadAt: typeof n.lastReadAt === 'string' ? n.lastReadAt : null,
      };
    }
  }

  const completedLabIds = Array.isArray(data.completedLabIds)
    ? Array.from(new Set(data.completedLabIds.filter((id): id is string => typeof id === 'string').slice(0, 100)))
    : [];

  const rawProfile = (data.profile as Record<string, unknown> | undefined) ?? {};
  const displayName =
    typeof rawProfile.displayName === 'string' && rawProfile.displayName.trim().length > 0
      ? rawProfile.displayName.trim().slice(0, 40)
      : fallback.profile.displayName;
  const roleTitle =
    typeof rawProfile.roleTitle === 'string' && rawProfile.roleTitle.trim().length > 0
      ? rawProfile.roleTitle.trim().slice(0, 48)
      : fallback.profile.roleTitle;

  return {
    version: STATE_VERSION,
    profile: {
      displayName,
      roleTitle,
    },
    settings: {
      themeMode,
      themeAccent,
      highlightAccent,
      oledBlack: Boolean(rawSettings.oledBlack),
      fontPreset,
      fontScale:
        typeof rawSettings.fontScale === 'number' && Number.isFinite(rawSettings.fontScale)
          ? Math.round(Math.max(0.85, Math.min(1.25, rawSettings.fontScale)) * 20) / 20
          : 1,
      hapticsEnabled: rawSettings.hapticsEnabled !== false,
      soundsEnabled: rawSettings.soundsEnabled !== false,
    },
    cardProgress,
    mcqProgress,
    noteProgress,
    completedLabIds,
    dailyMissionDate:
      typeof data.dailyMissionDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.dailyMissionDate)
        ? data.dailyMissionDate
        : null,
    stats: {
      streakDays: typeof rawStats.streakDays === 'number' && rawStats.streakDays >= 0 ? Math.floor(rawStats.streakDays) : 0,
      bestStreakDays:
        typeof rawStats.bestStreakDays === 'number' && rawStats.bestStreakDays >= 0 ? Math.floor(rawStats.bestStreakDays) : 0,
      lastActiveDate:
        typeof rawStats.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawStats.lastActiveDate)
          ? rawStats.lastActiveDate
          : null,
      dailyGoal,
      xp: typeof rawStats.xp === 'number' && rawStats.xp >= 0 ? Math.floor(rawStats.xp) : 0,
      activityByDate,
    },
  };
}
