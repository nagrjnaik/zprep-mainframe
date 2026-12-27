import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowRight,
  Bookmark,
  Check,
  Flag,
  RefreshCw,
  RotateCcw,
  Shuffle,
  X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenErrorBoundary } from '@/components/ScreenErrorBoundary';
import {
  CelebrationBurst,
  GlassBackdrop,
  GlassCard,
  GlassPillButton,
  GlassSegmentedControl,
  ProgressRing,
} from '@/components/ui/FrostedPrimitives';
import {
  ALL_MCQS,
  MODULES,
  getMcqsForModule,
  getModuleById,
  isValidModuleId,
  shuffleItems,
} from '@/data/studyRepository';
import { triggerHaptic } from '@/services/haptics';
import { playSound } from '@/services/soundEffects';
import { useAppStore } from '@/store/useAppStore';
import { APP_RADIUS } from '@/theme/appTheme';
import { useResponsiveLayout } from '@/theme/responsive';
import { FONTS, scaleFont, type FontTokens } from '@/theme/typography';
import type { McqQuestion, ModuleId } from '@/types/app';
import { XP_REWARDS, isMcqInReviewQueue } from '@/utils/spacedReview';

type QuizMode = 'module' | 'single' | 'review' | 'sprint';
const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function QuizContent() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string; module?: string; qid?: string }>();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const { theme, fonts, fontScale, state, overall, submitMcqAnswer, toggleMcqBookmark, completeDailyMission } = useAppStore();
  const styles = useMemo(() => makeStyles(fonts, fontScale), [fonts, fontScale]);

  const [mode, setMode] = useState<QuizMode>(() => {
    if (params.mode === 'single' || params.mode === 'review' || params.mode === 'sprint') return params.mode;
    return 'module';
  });
  const [selectedModule, setSelectedModule] = useState<ModuleId | 'all'>(() =>
    isValidModuleId(params.module) ? params.module : 'all'
  );
  const [customIds, setCustomIds] = useState<string[] | null>(null);
  const [singleTargetId, setSingleTargetId] = useState<string | null>(params.qid ?? null);
  const [seed, setSeed] = useState(0);

  const [idx, setIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [sprintBonusAwarded, setSprintBonusAwarded] = useState(false);

  useEffect(() => {
    if (params.mode === 'single' || params.mode === 'review' || params.mode === 'module' || params.mode === 'sprint') {
      setMode(params.mode);
      setCustomIds(null);
      setIdx(0);
      setSelectedOption(null);
      setCorrectCount(0);
      setMissedIds([]);
      setFinished(false);
      setSprintBonusAwarded(false);
    }
    if (isValidModuleId(params.module)) {
      setSelectedModule(params.module);
    } else if (params.module === 'all') {
      setSelectedModule('all');
    }
    if (params.qid) {
      setSingleTargetId(params.qid);
      setSelectedOption(null);
    }
  }, [params.mode, params.module, params.qid]);

  const pool = useMemo<McqQuestion[]>(() => {
    if (customIds) {
      const map = new Map(ALL_MCQS.map((q) => [q.id, q]));
      return customIds.map((id) => map.get(id)).filter((x): x is McqQuestion => Boolean(x));
    }
    if (mode === 'review') {
      return ALL_MCQS.filter((q) =>
        isMcqInReviewQueue(state.mcqProgress[q.id], overall.todayKey)
      );
    }
    if (mode === 'sprint') {
      const flagged = ALL_MCQS.filter((q) => state.mcqProgress[q.id]?.flaggedForReview);
      const fresh = ALL_MCQS.filter((q) => !state.mcqProgress[q.id]?.flaggedForReview);
      return [...shuffleItems(flagged), ...shuffleItems(fresh)].slice(0, 5);
    }
    return getMcqsForModule(selectedModule);
  }, [customIds, mode, overall.todayKey, selectedModule, state.mcqProgress]);

  const questions = useMemo<McqQuestion[]>(() => {
    if (mode === 'single') {
      const base = getMcqsForModule(selectedModule);
      if (singleTargetId) {
        const found = ALL_MCQS.find((q) => q.id === singleTargetId);
        if (found) return [found];
      }
      if (base.length === 0) return [];
      const pick = seed % base.length;
      return [base[pick]];
    }
    return seed > 0 ? shuffleItems(pool) : pool;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, selectedModule, singleTargetId, seed, customIds]);

  const restart = useCallback(
    (opts?: { nextMode?: QuizMode; nextModule?: ModuleId | 'all'; ids?: string[] | null; shuffle?: boolean }) => {
      if (opts?.nextMode !== undefined) setMode(opts.nextMode);
      if (opts?.nextModule !== undefined) setSelectedModule(opts.nextModule);
      setCustomIds(opts?.ids ?? null);
      setSingleTargetId(null);
      setIdx(0);
      setSelectedOption(null);
      setCorrectCount(0);
      setMissedIds([]);
      setFinished(false);
      setSeed((s) => (opts?.shuffle ? s + 1 : 0));
    },
    []
  );

  const nextRandomSingle = () => {
    const base = getMcqsForModule(selectedModule);
    if (base.length === 0) return;
    const currentId = questions[0]?.id;
    const candidates = base.length > 1 ? base.filter((q) => q.id !== currentId) : base;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    triggerHaptic('tick');
    setSingleTargetId(chosen.id);
    setSelectedOption(null);
  };

  const safeIdx = Math.min(idx, Math.max(0, questions.length - 1));
  const currentQ = questions[safeIdx];
  const currentMod = currentQ ? getModuleById(currentQ.moduleId) : null;
  const currentProgress = currentQ ? state.mcqProgress[currentQ.id] : undefined;

  const handleSelectOption = (optionIdx: number) => {
    if (!currentQ || selectedOption !== null) return;
    const isCorrect = optionIdx === currentQ.correctIndex;
    setSelectedOption(optionIdx);
    submitMcqAnswer(currentQ.id, optionIdx, isCorrect);

    if (isCorrect) {
      triggerHaptic('success');
      playSound('correct');
      setBurstKey((k) => k + 1);
      setCorrectCount((c) => c + 1);
    } else {
      triggerHaptic('warning');
      playSound('wrong');
      setMissedIds((prev) =>
        prev.includes(currentQ.id) ? prev : [...prev, currentQ.id]
      );
    }
  };

  const handleAdvance = () => {
    if (mode === 'single') {
      nextRandomSingle();
      return;
    }
    if (safeIdx >= questions.length - 1) {
      if (mode === 'sprint') {
        const awarded = completeDailyMission();
        setSprintBonusAwarded(awarded);
      }
      playSound('complete');
      setFinished(true);
    } else {
      triggerHaptic('tick');
      setSelectedOption(null);
      setIdx((i) => i + 1);
    }
  };

  const dockClearance = Math.max(10, insets.bottom + 8) + 64 + 18;
  const scorePct = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
  const answeredPct =
    questions.length > 0
      ? Math.round(((safeIdx + (selectedOption !== null ? 1 : 0)) / questions.length) * 100)
      : 0;

  return (
    <GlassBackdrop>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: Math.max(14, insets.top + 10),
          paddingBottom: dockClearance,
          paddingHorizontal: horizontalPadding,
          alignItems: 'center',
        }}
      >
        <View style={{ width: '100%', maxWidth: contentMaxWidth }}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.eyebrow, { color: theme.textSecondary }]}>
                MCQ QUIZ MODE · AUTO-FLAGGING
              </Text>
              <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
                Quiz<Text style={{ color: theme.primary }}>.</Text>
              </Text>
            </View>
            {mode !== 'single' && questions.length > 1 ? (
              <Pressable
                onPress={() => {
                  triggerHaptic('tick');
                  restart({ shuffle: true, ids: customIds });
                }}
                style={[
                  styles.shuffleBtn,
                  { backgroundColor: theme.glassFillStrong, borderColor: theme.border },
                ]}
              >
                <Shuffle size={14} color={theme.primary} />
                <Text style={[styles.shuffleText, { color: theme.textPrimary }]}>Shuffle</Text>
              </Pressable>
            ) : null}
          </View>

          {/* Mode Segmented Control */}
          <GlassSegmentedControl<QuizMode>
            value={mode}
            onChange={(nextMode) => restart({ nextMode, ids: null })}
            options={[
              { key: 'sprint', label: 'Sprint' },
              { key: 'module', label: 'Module' },
              { key: 'single', label: 'Single Q' },
              { key: 'review', label: 'Review', badge: overall.mcqsFlagged },
            ]}
            style={{ marginBottom: 12 }}
          />

          {/* Module Selector Chips */}
          {mode !== 'review' && mode !== 'sprint' ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRail}
            >
              <Pressable
                onPress={() => {
                  triggerHaptic('tick');
                  restart({ nextModule: 'all', ids: null });
                }}
                style={[
                  styles.modChip,
                  {
                    backgroundColor: selectedModule === 'all' ? theme.primary : theme.glassFillStrong,
                    borderColor: selectedModule === 'all' ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.modChipText,
                    { color: selectedModule === 'all' ? '#FFFFFF' : theme.textSecondary },
                  ]}
                >
                  All ({ALL_MCQS.length})
                </Text>
              </Pressable>
              {MODULES.map((m) => {
                const active = selectedModule === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => {
                      triggerHaptic('tick');
                      restart({ nextModule: m.id, ids: null });
                    }}
                    style={[
                      styles.modChip,
                      {
                        backgroundColor: active ? theme.primary : theme.glassFillStrong,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.modChipText,
                        { color: active ? '#FFFFFF' : theme.textSecondary },
                      ]}
                    >
                      {m.shortTitle}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          {/* Empty State */}
          {questions.length === 0 ? (
            <GlassCard padding={28} style={{ alignItems: 'center', marginTop: 8 }}>
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                No flagged MCQs queued
              </Text>
              <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                Wrong answers are automatically added here for focused re-testing. Take a module quiz to test yourself.
              </Text>
              <GlassPillButton
                label="Start Full Quiz"
                onPress={() => restart({ nextMode: 'module', nextModule: 'all', ids: null })}
                style={{ marginTop: 16 }}
              />
            </GlassCard>
          ) : finished ? (
            /* Score Summary */
            <GlassCard intensity="hero" padding={22} style={{ alignItems: 'center', marginTop: 6 }}>
              <ProgressRing
                progress={scorePct}
                size={108}
                strokeWidth={9}
                color={scorePct >= 75 ? theme.success : scorePct >= 50 ? theme.warning : theme.danger}
                trackColor={theme.glassFillInset}
              >
                <Text style={[styles.ringPct, { color: theme.textPrimary }]}>{scorePct}%</Text>
                <Text style={[styles.ringCap, { color: theme.textSecondary }]}>SCORE</Text>
              </ProgressRing>

              <Text style={[styles.sumTitle, { color: theme.textPrimary }]}>
                {scorePct >= 85 ? 'Strong pass!' : scorePct >= 60 ? 'Solid progress' : 'Review recommended'}
              </Text>
              <Text style={[styles.sumMeta, { color: theme.textSecondary }]}>
                {correctCount} correct · {missedIds.length} missed · {questions.length} total
                {sprintBonusAwarded ? ` · +${XP_REWARDS.dailyMissionBonus} XP DAILY BONUS!` : ''}
              </Text>

              {missedIds.length > 0 ? (
                <View style={styles.missedBox}>
                  <Text style={[styles.missedHeading, { color: theme.danger }]}>
                    Auto-flagged to Review Hub ({missedIds.length})
                  </Text>
                  {missedIds.map((mid) => {
                    const mq = ALL_MCQS.find((q) => q.id === mid);
                    if (!mq) return null;
                    return (
                      <View
                        key={mid}
                        style={[
                          styles.missedItem,
                          { backgroundColor: theme.dangerSoft, borderColor: theme.borderDanger },
                        ]}
                      >
                        <Text style={[styles.missedQ, { color: theme.textPrimary }]}>
                          {mq.question}
                        </Text>
                        <Text style={[styles.missedAns, { color: theme.success }]}>
                          Correct: {OPTION_LETTERS[mq.correctIndex]}) {mq.options[mq.correctIndex]}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              ) : null}

              <View style={styles.sumActions}>
                {missedIds.length > 0 ? (
                  <GlassPillButton
                    label={`Retry Missed (${missedIds.length})`}
                    variant="danger"
                    fullWidth
                    icon={<RotateCcw size={15} color="#FFFFFF" />}
                    onPress={() => restart({ ids: missedIds })}
                  />
                ) : null}
                <GlassPillButton
                  label="Retake Quiz"
                  variant={missedIds.length > 0 ? 'glass' : 'primary'}
                  fullWidth
                  icon={<RefreshCw size={15} color={missedIds.length > 0 ? theme.textPrimary : '#FFFFFF'} />}
                  onPress={() => restart({ ids: null })}
                />
              </View>
              <Pressable onPress={() => router.push('/review')} style={{ marginTop: 14 }}>
                <Text style={[styles.reviewLink, { color: theme.primary }]}>
                  Open Review Hub →
                </Text>
              </Pressable>
            </GlassCard>
          ) : currentQ && currentMod ? (
            <>
              {/* Progress Strip */}
              {mode !== 'single' ? (
                <>
                  <View style={styles.progressRow}>
                    <Text style={[styles.progressLabel, { color: theme.textSecondary }]}>
                      {customIds ? 'RETRY MISSED · ' : mode === 'review' ? 'REVIEW QUEUE · ' : ''}
                      Q{safeIdx + 1} OF {questions.length}
                    </Text>
                    <Text style={[styles.scoreBadge, { color: theme.primary }]}>
                      SCORE {correctCount}/{safeIdx + (selectedOption !== null ? 1 : 0)}
                    </Text>
                  </View>
                  <View style={[styles.barTrack, { backgroundColor: theme.glassFillInset }]}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${answeredPct}%`, backgroundColor: theme.primary },
                      ]}
                    />
                  </View>
                </>
              ) : null}

              {/* Question Card */}
              <GlassCard intensity="strong" padding={18} style={styles.qCard}>
                <View style={styles.qTopRow}>
                  <View style={styles.qBadges}>
                    <View style={[styles.tagPill, { backgroundColor: `${currentMod.accentTint}1C` }]}>
                      <Text style={[styles.tagText, { color: currentMod.accentTint }]}>
                        {currentMod.shortTitle}
                      </Text>
                    </View>
                    <View style={[styles.tagPill, { backgroundColor: theme.glassFillInset }]}>
                      <Text style={[styles.tagText, { color: theme.textSecondary }]}>
                        {currentQ.subtopic}
                      </Text>
                    </View>
                    {currentProgress?.flaggedForReview ? (
                      <View style={[styles.tagPill, { backgroundColor: theme.dangerSoft }]}>
                        <Flag size={10} color={theme.danger} />
                        <Text style={[styles.tagText, { color: theme.danger }]}>FLAGGED</Text>
                      </View>
                    ) : null}
                  </View>

                  <Pressable
                    hitSlop={10}
                    onPress={() => {
                      triggerHaptic(currentProgress?.bookmarked ? 'toggleOff' : 'toggleOn');
                      toggleMcqBookmark(currentQ.id);
                    }}
                  >
                    <Bookmark
                      size={18}
                      color={currentProgress?.bookmarked ? theme.primary : theme.textMuted}
                      fill={currentProgress?.bookmarked ? theme.primary : 'none'}
                    />
                  </Pressable>
                </View>

                <Text style={[styles.questionText, { color: theme.textPrimary }]}>
                  {currentQ.question}
                </Text>

                {/* Options */}
                <View style={styles.optionsList}>
                  {currentQ.options.map((opt, oIdx) => {
                    const isAnswered = selectedOption !== null;
                    const isSelected = selectedOption === oIdx;
                    const isRight = oIdx === currentQ.correctIndex;

                    let bg = theme.glassFillInset;
                    let borderColor = theme.borderSubtle;
                    let badgeBg = theme.card;
                    let badgeFg = theme.textPrimary;

                    if (isAnswered) {
                      if (isRight) {
                        bg = theme.successSoft;
                        borderColor = theme.borderSuccess;
                        badgeBg = theme.success;
                        badgeFg = '#FFFFFF';
                      } else if (isSelected && !isRight) {
                        bg = theme.dangerSoft;
                        borderColor = theme.borderDanger;
                        badgeBg = theme.danger;
                        badgeFg = '#FFFFFF';
                      }
                    }

                    return (
                      <Pressable
                        key={`${currentQ.id}-opt-${oIdx}`}
                        disabled={isAnswered}
                        onPress={() => handleSelectOption(oIdx)}
                        style={({ pressed }) => [
                          styles.optionBtn,
                          {
                            backgroundColor: bg,
                            borderColor,
                            transform: [{ scale: !isAnswered && pressed ? 0.985 : 1 }],
                          },
                        ]}
                      >
                        <View style={[styles.letterBadge, { backgroundColor: badgeBg }]}>
                          {isAnswered && isRight ? (
                            <Check size={14} color="#FFFFFF" strokeWidth={3} />
                          ) : isAnswered && isSelected && !isRight ? (
                            <X size={14} color="#FFFFFF" strokeWidth={3} />
                          ) : (
                            <Text style={[styles.letterText, { color: badgeFg }]}>
                              {OPTION_LETTERS[oIdx]}
                            </Text>
                          )}
                        </View>
                        <Text style={[styles.optionLabel, { color: theme.textPrimary }]}>
                          {opt}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Immediate Feedback & Explanation */}
                {selectedOption !== null ? (
                  <View
                    style={[
                      styles.feedbackBox,
                      {
                        backgroundColor:
                          selectedOption === currentQ.correctIndex
                            ? theme.successSoft
                            : theme.dangerSoft,
                        borderColor:
                          selectedOption === currentQ.correctIndex
                            ? theme.borderSuccess
                            : theme.borderDanger,
                      },
                    ]}
                  >
                    <View style={styles.burstAnchor}>
                      <CelebrationBurst triggerKey={burstKey} color={theme.success} size={58} />
                    </View>
                    <Text
                      style={[
                        styles.feedbackTitle,
                        {
                          color:
                            selectedOption === currentQ.correctIndex
                              ? theme.success
                              : theme.danger,
                        },
                      ]}
                    >
                      {selectedOption === currentQ.correctIndex
                        ? `Correct! · +${XP_REWARDS.mcqCorrect} XP`
                        : 'Incorrect · Added to Review Queue'}
                    </Text>
                    <Text style={[styles.feedbackBody, { color: theme.textPrimary }]}>
                      {currentQ.explanation}
                    </Text>
                  </View>
                ) : null}
              </GlassCard>

              {/* Bottom CTA */}
              {selectedOption !== null ? (
                <GlassPillButton
                  label={
                    mode === 'single'
                      ? 'Next Random Question'
                      : safeIdx >= questions.length - 1
                        ? 'View Score Summary'
                        : 'Next Question'
                  }
                  icon={<ArrowRight size={17} color="#FFFFFF" />}
                  onPress={handleAdvance}
                />
              ) : mode === 'single' ? (
                <GlassPillButton
                  label="Skip to Another Question"
                  variant="glass"
                  icon={<Shuffle size={15} color={theme.textPrimary} />}
                  onPress={nextRandomSingle}
                />
              ) : null}
            </>
          ) : null}
        </View>
      </ScrollView>
    </GlassBackdrop>
  );
}

export default function QuizScreen() {
  return (
    <ScreenErrorBoundary screenName="Quiz">
      <QuizContent />
    </ScreenErrorBoundary>
  );
}

function makeStyles(fonts: FontTokens = FONTS, fontScale: number = 1) {
  return StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  eyebrow: {
    fontFamily: fonts.monoBold,
    fontSize: 10.5,
    letterSpacing: 1.1,
    marginBottom: 2,
  },
  screenTitle: {
    fontFamily: fonts.display,
    fontSize: 32,
    letterSpacing: -1.1,
    lineHeight: 36,
  },
  shuffleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 13,
    height: 36,
  },
  shuffleText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
  chipRail: {
    gap: 8,
    paddingBottom: 12,
  },
  modChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  modChipText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressLabel: {
    fontFamily: fonts.monoBold,
    fontSize: 10,
    letterSpacing: 0.7,
    fontVariant: ['tabular-nums'],
  },
  scoreBadge: {
    fontFamily: fonts.monoBold,
    fontSize: 10.5,
    letterSpacing: 0.5,
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 14,
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  qCard: {
    marginBottom: 14,
  },
  qTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  qBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 8.5,
    paddingVertical: 3,
  },
  tagText: {
    fontFamily: fonts.monoBold,
    fontSize: 9.2,
    letterSpacing: 0.35,
    textTransform: 'uppercase',
  },
  questionText: {
    fontFamily: fonts.display,
    fontSize: scaleFont(18.5, fontScale),
    lineHeight: scaleFont(26, fontScale),
    letterSpacing: -0.35,
    marginBottom: 16,
  },
  optionsList: {
    gap: 10,
  },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: APP_RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  letterBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: {
    fontFamily: fonts.monoBold,
    fontSize: 12,
  },
  optionLabel: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: scaleFont(14, fontScale),
    lineHeight: scaleFont(20, fontScale),
  },
  feedbackBox: {
    marginTop: 14,
    borderRadius: APP_RADIUS.md,
    borderWidth: 1,
    padding: 13,
    position: 'relative',
  },
  burstAnchor: {
    position: 'absolute',
    right: 12,
    top: -10,
  },
  feedbackTitle: {
    fontFamily: fonts.bold,
    fontSize: 13.5,
    marginBottom: 4,
  },
  feedbackBody: {
    fontFamily: fonts.regular,
    fontSize: scaleFont(13, fontScale),
    lineHeight: scaleFont(19, fontScale),
  },
  emptyTitle: {
    fontFamily: fonts.display,
    fontSize: 20,
    marginBottom: 6,
  },
  emptySub: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
  },
  ringPct: {
    fontFamily: fonts.display,
    fontSize: 24,
    fontVariant: ['tabular-nums'],
  },
  ringCap: {
    fontFamily: fonts.monoBold,
    fontSize: 8.5,
    letterSpacing: 0.7,
  },
  sumTitle: {
    fontFamily: fonts.display,
    fontSize: 22,
    marginTop: 12,
    marginBottom: 4,
  },
  sumMeta: {
    fontFamily: fonts.mono,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
    marginBottom: 16,
  },
  missedBox: {
    width: '100%',
    gap: 8,
    marginBottom: 18,
  },
  missedHeading: {
    fontFamily: fonts.monoBold,
    fontSize: 10.5,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  missedItem: {
    borderRadius: APP_RADIUS.md,
    borderWidth: 1,
    padding: 11,
    gap: 4,
  },
  missedQ: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 18,
  },
  missedAns: {
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  sumActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  reviewLink: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
  },
  });
}
