import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ALL_FLASHCARDS,
  ALL_MCQS,
  ALL_NOTES,
  MODULES,
  getFlashcardsForModule,
  getMcqsForModule,
  getNotesForModule,
} from '@/data/studyRepository';
import { setHapticsEnabled } from '@/services/haptics';
import { setSoundsEnabled } from '@/services/soundEffects';
import { buildThemePalette, type ThemePalette } from '@/theme/appTheme';
import { buildFontTokens, type FontTokens } from '@/theme/typography';
import type {
  AppSettings,
  CardProgress,
  FontPreset,
  McqProgress,
  ModuleId,
  NoteProgress,
  PersistedAppState,
  ThemeAccent,
  ThemeMode,
  UserProfile,
} from '@/types/app';
import { getLocalDateKey, isDueOnOrBefore } from '@/utils/date';
import {
  XP_REWARDS,
  applyFlashcardRating,
  applyFlashcardReview,
  applyMcqAttempt,
  createInitialState,
  getDisplayStreak,
  getRankInfo,
  isCardInReviewQueue,
  isMcqInReviewQueue,
  recordDailyActivity,
  validatePersistedState,
  type RankTier,
} from '@/utils/spacedReview';
import { shiftDateKey } from '@/utils/date';
import type { CardRating } from '@/types/app';

const STORAGE_KEY = '@zprep_mainframe:state_v1';

export interface ModuleSummaryMetrics {
  moduleId: ModuleId;
  notesTotal: number;
  notesRead: number;
  notesRevision: number;
  cardsTotal: number;
  cardsMastered: number;
  cardsLearning: number;
  cardsDue: number;
  cardsMissed: number;
  mcqsTotal: number;
  mcqsAttempted: number;
  mcqsCorrect: number;
  mcqsFlagged: number;
  accuracyPct: number | null;
  masteryPct: number;
  dueTotal: number;
}

export interface DayHeatPoint {
  dateKey: string;
  label: string;
  total: number;
  metGoal: boolean;
  isToday: boolean;
}

export interface OverallMetrics {
  notesTotal: number;
  notesRead: number;
  notesRevision: number;
  cardsTotal: number;
  cardsMastered: number;
  cardsDue: number;
  cardsMissed: number;
  cardsBookmarked: number;
  mcqsTotal: number;
  mcqsAttempted: number;
  mcqsCorrect: number;
  mcqsFlagged: number;
  mcqsBookmarked: number;
  accuracyPct: number | null;
  masteryPct: number;
  streakDays: number;
  bestStreakDays: number;
  todayTotal: number;
  dailyGoal: number;
  xp: number;
  rank: RankTier & { progressPct: number };
  labsCompleted: number;
  dailyMissionDoneToday: boolean;
  last7Days: DayHeatPoint[];
  reviewQueueTotal: number;
  todayKey: string;
}

interface AppStoreValue {
  hydrated: boolean;
  state: PersistedAppState;
  theme: ThemePalette;
  fonts: FontTokens;
  overall: OverallMetrics;
  moduleMetrics: Record<ModuleId, ModuleSummaryMetrics>;
  setThemeMode: (mode: ThemeMode) => void;
  setThemeAccent: (accent: ThemeAccent) => void;
  toggleOledBlack: (enabled: boolean) => void;
  setFontPreset: (preset: FontPreset) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  setHaptics: (enabled: boolean) => void;
  setSounds: (enabled: boolean) => void;
  setDailyGoal: (goal: number) => void;
  reviewFlashcard: (cardId: string, gotIt: boolean) => CardProgress;
  rateFlashcard: (cardId: string, rating: CardRating) => CardProgress;
  toggleCardBookmark: (cardId: string) => void;
  clearCardReviewFlag: (cardId: string) => void;
  submitMcqAnswer: (mcqId: string, selectedIndex: number, isCorrect: boolean) => McqProgress;
  toggleMcqBookmark: (mcqId: string) => void;
  clearMcqFlag: (mcqId: string) => void;
  toggleNoteRead: (noteId: string) => void;
  toggleNoteRevision: (noteId: string) => void;
  completeLab: (labId: string) => boolean;
  completeDailyMission: () => boolean;
  resetAllProgress: () => void;
  exportProgressJson: () => string;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<PersistedAppState>(() => createInitialState());
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef<PersistedAppState>(state);
  stateRef.current = state;

  // Hydrate persisted state on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw);
          const valid = validatePersistedState(parsed);
          setState(valid);
          setHapticsEnabled(valid.settings.hapticsEnabled);
          setSoundsEnabled(valid.settings.soundsEnabled);
        }
      } catch {
        // Fallback to clean initial state on storage read or parse error
      } finally {
        if (active) setHydrated(true);
      }
    })();

    return () => {
      active = false;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  // Keep native feedback service toggles synced immediately
  useEffect(() => {
    setHapticsEnabled(state.settings.hapticsEnabled);
    setSoundsEnabled(state.settings.soundsEnabled);
  }, [state.settings.hapticsEnabled, state.settings.soundsEnabled]);

  const scheduleSave = useCallback((next: PersistedAppState) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
    }, 180);
  }, []);

  const mutateState = useCallback(
    (updater: (prev: PersistedAppState) => PersistedAppState) => {
      setState((prev) => {
        const next = updater(prev);
        scheduleSave(next);
        return next;
      });
    },
    [scheduleSave]
  );

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      mutateState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [mutateState]
  );

  const setThemeMode = useCallback((themeMode: ThemeMode) => updateSettings({ themeMode }), [updateSettings]);
  const setThemeAccent = useCallback((themeAccent: ThemeAccent) => updateSettings({ themeAccent }), [updateSettings]);
  const toggleOledBlack = useCallback(
    (enabled: boolean) =>
      mutateState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          oledBlack: enabled,
          themeMode: enabled ? 'dark' : prev.settings.themeMode,
        },
      })),
    [mutateState]
  );
  const setFontPreset = useCallback((fontPreset: FontPreset) => updateSettings({ fontPreset }), [updateSettings]);
  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) =>
      mutateState((prev) => ({
        ...prev,
        profile: {
          displayName:
            patch.displayName !== undefined
              ? patch.displayName.trim().slice(0, 40) || 'z/OS Engineer'
              : prev.profile.displayName,
          roleTitle:
            patch.roleTitle !== undefined
              ? patch.roleTitle.trim().slice(0, 48) || 'Mainframe Dev & Ops'
              : prev.profile.roleTitle,
        },
      })),
    [mutateState]
  );
  const setHaptics = useCallback((hapticsEnabled: boolean) => {
    setHapticsEnabled(hapticsEnabled);
    updateSettings({ hapticsEnabled });
  }, [updateSettings]);
  const setSounds = useCallback((soundsEnabled: boolean) => {
    setSoundsEnabled(soundsEnabled);
    updateSettings({ soundsEnabled });
  }, [updateSettings]);

  const setDailyGoal = useCallback(
    (goal: number) => {
      const clamped = Math.min(100, Math.max(5, Math.round(goal)));
      mutateState((prev) => ({
        ...prev,
        stats: { ...prev.stats, dailyGoal: clamped },
      }));
    },
    [mutateState]
  );

  const rateFlashcard = useCallback(
    (cardId: string, rating: CardRating): CardProgress => {
      const todayKey = getLocalDateKey();
      const updated = applyFlashcardRating(stateRef.current.cardProgress[cardId], rating, todayKey);
      const xpGain =
        rating === 'good'
          ? XP_REWARDS.cardGood
          : rating === 'hard'
            ? XP_REWARDS.cardHard
            : XP_REWARDS.cardAgain;
      mutateState((prev) => {
        const nextStats = recordDailyActivity(prev.stats, 'card', rating !== 'again', todayKey);
        return {
          ...prev,
          cardProgress: {
            ...prev.cardProgress,
            [cardId]: applyFlashcardRating(prev.cardProgress[cardId], rating, todayKey),
          },
          stats: { ...nextStats, xp: nextStats.xp + xpGain },
        };
      });
      return updated;
    },
    [mutateState]
  );

  const reviewFlashcard = useCallback(
    (cardId: string, gotIt: boolean): CardProgress => {
      const todayKey = getLocalDateKey();
      const updated = applyFlashcardReview(stateRef.current.cardProgress[cardId], gotIt, todayKey);
      const xpGain = gotIt ? XP_REWARDS.cardGood : XP_REWARDS.cardAgain;
      mutateState((prev) => {
        const nextStats = recordDailyActivity(prev.stats, 'card', gotIt, todayKey);
        return {
          ...prev,
          cardProgress: {
            ...prev.cardProgress,
            [cardId]: applyFlashcardReview(prev.cardProgress[cardId], gotIt, todayKey),
          },
          stats: { ...nextStats, xp: nextStats.xp + xpGain },
        };
      });
      return updated;
    },
    [mutateState]
  );

  const toggleCardBookmark = useCallback(
    (cardId: string) => {
      mutateState((prev) => {
        const cur = prev.cardProgress[cardId] ?? {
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
        return {
          ...prev,
          cardProgress: {
            ...prev.cardProgress,
            [cardId]: { ...cur, bookmarked: !cur.bookmarked },
          },
        };
      });
    },
    [mutateState]
  );

  const clearCardReviewFlag = useCallback(
    (cardId: string) => {
      mutateState((prev) => {
        const cur = prev.cardProgress[cardId];
        if (!cur) return prev;
        return {
          ...prev,
          cardProgress: {
            ...prev.cardProgress,
            [cardId]: { ...cur, needsReview: false, bookmarked: false },
          },
        };
      });
    },
    [mutateState]
  );

  const submitMcqAnswer = useCallback(
    (mcqId: string, selectedIndex: number, isCorrect: boolean): McqProgress => {
      const todayKey = getLocalDateKey();
      const updated = applyMcqAttempt(stateRef.current.mcqProgress[mcqId], selectedIndex, isCorrect, todayKey);
      const xpGain = isCorrect ? XP_REWARDS.mcqCorrect : XP_REWARDS.mcqMiss;
      mutateState((prev) => {
        const nextStats = recordDailyActivity(prev.stats, 'mcq', isCorrect, todayKey);
        return {
          ...prev,
          mcqProgress: {
            ...prev.mcqProgress,
            [mcqId]: applyMcqAttempt(prev.mcqProgress[mcqId], selectedIndex, isCorrect, todayKey),
          },
          stats: { ...nextStats, xp: nextStats.xp + xpGain },
        };
      });
      return updated;
    },
    [mutateState]
  );

  const toggleMcqBookmark = useCallback(
    (mcqId: string) => {
      mutateState((prev) => {
        const cur = prev.mcqProgress[mcqId] ?? {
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
        return {
          ...prev,
          mcqProgress: {
            ...prev.mcqProgress,
            [mcqId]: { ...cur, bookmarked: !cur.bookmarked },
          },
        };
      });
    },
    [mutateState]
  );

  const clearMcqFlag = useCallback(
    (mcqId: string) => {
      mutateState((prev) => {
        const cur = prev.mcqProgress[mcqId];
        if (!cur) return prev;
        return {
          ...prev,
          mcqProgress: {
            ...prev.mcqProgress,
            [mcqId]: { ...cur, flaggedForReview: false, bookmarked: false },
          },
        };
      });
    },
    [mutateState]
  );

  const toggleNoteRead = useCallback(
    (noteId: string) => {
      const nowIso = new Date().toISOString();
      mutateState((prev) => {
        const cur = prev.noteProgress[noteId] ?? {
          read: false,
          markedForRevision: false,
          lastReadAt: null,
        };
        const markingRead = !cur.read;
        return {
          ...prev,
          noteProgress: {
            ...prev.noteProgress,
            [noteId]: {
              ...cur,
              read: markingRead,
              lastReadAt: markingRead ? nowIso : cur.lastReadAt,
            },
          },
          stats: {
            ...prev.stats,
            xp: prev.stats.xp + (markingRead ? XP_REWARDS.noteRead : 0),
          },
        };
      });
    },
    [mutateState]
  );

  const completeLab = useCallback(
    (labId: string): boolean => {
      const alreadyDone = stateRef.current.completedLabIds.includes(labId);
      const todayKey = getLocalDateKey();
      mutateState((prev) => {
        const exists = prev.completedLabIds.includes(labId);
        const nextStats = recordDailyActivity(prev.stats, 'mcq', true, todayKey);
        return {
          ...prev,
          completedLabIds: exists ? prev.completedLabIds : [...prev.completedLabIds, labId],
          stats: {
            ...nextStats,
            xp: nextStats.xp + (exists ? 10 : XP_REWARDS.labComplete),
          },
        };
      });
      return !alreadyDone;
    },
    [mutateState]
  );

  const completeDailyMission = useCallback((): boolean => {
    const todayKey = getLocalDateKey();
    if (stateRef.current.dailyMissionDate === todayKey) return false;
    mutateState((prev) => {
      if (prev.dailyMissionDate === todayKey) return prev;
      return {
        ...prev,
        dailyMissionDate: todayKey,
        stats: {
          ...prev.stats,
          xp: prev.stats.xp + XP_REWARDS.dailyMissionBonus,
        },
      };
    });
    return true;
  }, [mutateState]);

  const toggleNoteRevision = useCallback(
    (noteId: string) => {
      mutateState((prev) => {
        const cur = prev.noteProgress[noteId] ?? {
          read: false,
          markedForRevision: false,
          lastReadAt: null,
        };
        return {
          ...prev,
          noteProgress: {
            ...prev.noteProgress,
            [noteId]: { ...cur, markedForRevision: !cur.markedForRevision },
          },
        };
      });
    },
    [mutateState]
  );

  const resetAllProgress = useCallback(() => {
    mutateState((prev) => ({
      ...createInitialState(),
      settings: prev.settings,
    }));
  }, [mutateState]);

  const exportProgressJson = useCallback(() => {
    return JSON.stringify(stateRef.current, null, 2);
  }, []);

  const theme = useMemo(
    () => buildThemePalette(state.settings.themeMode, state.settings.themeAccent, state.settings.oledBlack),
    [state.settings.oledBlack, state.settings.themeAccent, state.settings.themeMode]
  );

  const fonts = useMemo(
    () => buildFontTokens(state.settings.fontPreset),
    [state.settings.fontPreset]
  );

  const { overall, moduleMetrics } = useMemo(() => {
    const todayKey = getLocalDateKey();
    const map = {} as Record<ModuleId, ModuleSummaryMetrics>;

    let notesRead = 0;
    let notesRevision = 0;
    let cardsMastered = 0;
    let cardsDue = 0;
    let cardsMissed = 0;
    let cardsBookmarked = 0;
    let mcqsAttempted = 0;
    let mcqsCorrect = 0;
    let mcqsFlagged = 0;
    let mcqsBookmarked = 0;
    let totalAttempts = 0;
    let totalCorrect = 0;
    let reviewQueueTotal = 0;

    for (const mod of MODULES) {
      const notes = getNotesForModule(mod.id);
      const cards = getFlashcardsForModule(mod.id);
      const mcqs = getMcqsForModule(mod.id);

      let mNotesRead = 0;
      let mNotesRev = 0;
      for (const n of notes) {
        const np = state.noteProgress[n.id];
        if (np?.read) mNotesRead++;
        if (np?.markedForRevision) mNotesRev++;
      }

      let mCardsMastered = 0;
      let mCardsLearning = 0;
      let mCardsDue = 0;
      let mCardsMissed = 0;
      let mCardsAttempts = 0;
      let mCardsCorrect = 0;
      for (const c of cards) {
        const cp = state.cardProgress[c.id];
        if (cp) {
          if (cp.status === 'mastered') mCardsMastered++;
          if (cp.status === 'learning') mCardsLearning++;
          if (cp.needsReview) mCardsMissed++;
          if (cp.bookmarked) cardsBookmarked++;
          if (isDueOnOrBefore(cp.nextDueDate, todayKey) || cp.needsReview) mCardsDue++;
          mCardsAttempts += cp.reviews;
          mCardsCorrect += cp.correctCount;
          if (isCardInReviewQueue(cp, todayKey)) reviewQueueTotal++;
        }
      }

      let mMcqsAttempted = 0;
      let mMcqsCorrectTotal = 0;
      let mMcqsFlagged = 0;
      let mMcqsTotalAttempts = 0;
      for (const q of mcqs) {
        const qp = state.mcqProgress[q.id];
        if (qp) {
          if (qp.attempts > 0) mMcqsAttempted++;
          if (qp.flaggedForReview) mMcqsFlagged++;
          if (qp.bookmarked) mcqsBookmarked++;
          mMcqsTotalAttempts += qp.attempts;
          mMcqsCorrectTotal += qp.correctCount;
          if (isMcqInReviewQueue(qp, todayKey)) reviewQueueTotal++;
        }
      }

      notesRead += mNotesRead;
      notesRevision += mNotesRev;
      cardsMastered += mCardsMastered;
      cardsDue += mCardsDue;
      cardsMissed += mCardsMissed;
      mcqsAttempted += mMcqsAttempted;
      mcqsCorrect += mMcqsCorrectTotal;
      mcqsFlagged += mMcqsFlagged;
      totalAttempts += mCardsAttempts + mMcqsTotalAttempts;
      totalCorrect += mCardsCorrect + mMcqsCorrectTotal;
      reviewQueueTotal += mNotesRev;

      const modDenom = notes.length + cards.length + mcqs.length;
      const modMcqsMastered = mcqs.filter((q) => {
        const qp = state.mcqProgress[q.id];
        return qp && qp.correctCount > 0 && !qp.flaggedForReview;
      }).length;
      const modDone = mNotesRead + mCardsMastered + modMcqsMastered;
      const masteryPct = modDenom > 0 ? Math.round((modDone / modDenom) * 100) : 0;
      const modAttempts = mCardsAttempts + mMcqsTotalAttempts;
      const modCorrect = mCardsCorrect + mMcqsCorrectTotal;

      map[mod.id] = {
        moduleId: mod.id,
        notesTotal: notes.length,
        notesRead: mNotesRead,
        notesRevision: mNotesRev,
        cardsTotal: cards.length,
        cardsMastered: mCardsMastered,
        cardsLearning: mCardsLearning,
        cardsDue: mCardsDue,
        cardsMissed: mCardsMissed,
        mcqsTotal: mcqs.length,
        mcqsAttempted: mMcqsAttempted,
        mcqsCorrect: mMcqsCorrectTotal,
        mcqsFlagged: mMcqsFlagged,
        accuracyPct: modAttempts > 0 ? Math.round((modCorrect / modAttempts) * 100) : null,
        masteryPct,
        dueTotal: mCardsDue + mMcqsFlagged + mNotesRev,
      };
    }

    const totalItems = ALL_NOTES.length + ALL_FLASHCARDS.length + ALL_MCQS.length;
    const totalMcqsMastered = ALL_MCQS.filter((q) => {
      const qp = state.mcqProgress[q.id];
      return qp && qp.correctCount > 0 && !qp.flaggedForReview;
    }).length;
    const todayAct = state.stats.activityByDate[todayKey];
    const todayTotal = (todayAct?.cardsReviewed ?? 0) + (todayAct?.mcqsAnswered ?? 0);

    const dayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const last7Days: DayHeatPoint[] = [];
    for (let offset = -6; offset <= 0; offset++) {
      const dk = shiftDateKey(todayKey, offset);
      const [yy, mm, dd] = dk.split('-').map(Number);
      const dow = new Date(yy, (mm || 1) - 1, dd || 1).getDay();
      const act = state.stats.activityByDate[dk];
      const total = (act?.cardsReviewed ?? 0) + (act?.mcqsAnswered ?? 0);
      last7Days.push({
        dateKey: dk,
        label: dayLetters[dow],
        total,
        metGoal: total >= state.stats.dailyGoal,
        isToday: offset === 0,
      });
    }

    return {
      moduleMetrics: map,
      overall: {
        notesTotal: ALL_NOTES.length,
        notesRead,
        notesRevision,
        cardsTotal: ALL_FLASHCARDS.length,
        cardsMastered,
        cardsDue,
        cardsMissed,
        cardsBookmarked,
        mcqsTotal: ALL_MCQS.length,
        mcqsAttempted,
        mcqsCorrect,
        mcqsFlagged,
        mcqsBookmarked,
        accuracyPct: totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null,
        masteryPct: totalItems > 0 ? Math.round(((notesRead + cardsMastered + totalMcqsMastered) / totalItems) * 100) : 0,
        streakDays: getDisplayStreak(state.stats, todayKey),
        bestStreakDays: state.stats.bestStreakDays,
        todayTotal,
        dailyGoal: state.stats.dailyGoal,
        xp: state.stats.xp,
        rank: getRankInfo(state.stats.xp),
        labsCompleted: state.completedLabIds.length,
        dailyMissionDoneToday: state.dailyMissionDate === todayKey,
        last7Days,
        reviewQueueTotal,
        todayKey,
      },
    };
  }, [state.cardProgress, state.completedLabIds.length, state.dailyMissionDate, state.mcqProgress, state.noteProgress, state.stats]);

  const value = useMemo<AppStoreValue>(
    () => ({
      hydrated,
      state,
      theme,
      fonts,
      overall,
      moduleMetrics,
      setThemeMode,
      setThemeAccent,
      toggleOledBlack,
      setFontPreset,
      updateProfile,
      setHaptics,
      setSounds,
      setDailyGoal,
      reviewFlashcard,
      rateFlashcard,
      toggleCardBookmark,
      clearCardReviewFlag,
      submitMcqAnswer,
      toggleMcqBookmark,
      clearMcqFlag,
      toggleNoteRead,
      toggleNoteRevision,
      completeLab,
      completeDailyMission,
      resetAllProgress,
      exportProgressJson,
    }),
    [
      clearCardReviewFlag,
      clearMcqFlag,
      completeDailyMission,
      completeLab,
      exportProgressJson,
      fonts,
      hydrated,
      moduleMetrics,
      overall,
      rateFlashcard,
      resetAllProgress,
      reviewFlashcard,
      setDailyGoal,
      setFontPreset,
      setHaptics,
      setSounds,
      setThemeAccent,
      setThemeMode,
      state,
      submitMcqAnswer,
      theme,
      toggleCardBookmark,
      toggleMcqBookmark,
      toggleNoteRead,
      toggleNoteRevision,
      toggleOledBlack,
      updateProfile,
    ]
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppStoreProvider');
  }
  return ctx;
}

export function useAppTheme(): { theme: ThemePalette; fonts: FontTokens } {
  const { theme, fonts } = useAppStore();
  return { theme, fonts };
}
