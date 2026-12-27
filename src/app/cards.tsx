import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  Shuffle,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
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
  ProgressRing,
} from '@/components/ui/FrostedPrimitives';
import {
  ALL_FLASHCARDS,
  MODULES,
  getFlashcardsForModule,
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
import type { CardRating, Flashcard, ModuleId } from '@/types/app';
import { formatDueLabel } from '@/utils/date';
import { XP_REWARDS, isCardInReviewQueue, previewNextInterval } from '@/utils/spacedReview';

type DeckFilter = ModuleId | 'all' | 'review';

function CardsContent() {
  const router = useRouter();
  const params = useLocalSearchParams<{ module?: string; mode?: string }>();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const { theme, fonts, fontScale, state, overall, rateFlashcard, toggleCardBookmark } = useAppStore();
  const styles = useMemo(() => makeStyles(fonts, fontScale), [fonts, fontScale]);

  const [filter, setFilter] = useState<DeckFilter>(() => {
    if (params.mode === 'review') return 'review';
    if (isValidModuleId(params.module)) return params.module;
    return 'all';
  });
  const [shuffledSeed, setShuffledSeed] = useState(0);
  const [deckIds, setDeckIds] = useState<string[] | null>(null);
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionGotIt, setSessionGotIt] = useState(0);
  const [sessionMissedIds, setSessionMissedIds] = useState<string[]>([]);
  const [completed, setCompleted] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [showHint, setShowHint] = useState(false);

  const flipAnim = useRef(new Animated.Value(0)).current;
  const flipRunningRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (params.mode === 'review') {
      setFilter('review');
      setDeckIds(null);
    } else if (isValidModuleId(params.module)) {
      setFilter(params.module);
      setDeckIds(null);
    } else if (params.module === 'all') {
      setFilter('all');
      setDeckIds(null);
    }
  }, [params.mode, params.module]);

  const baseCards = useMemo<Flashcard[]>(() => {
    if (deckIds) {
      const map = new Map(ALL_FLASHCARDS.map((c) => [c.id, c]));
      return deckIds.map((id) => map.get(id)).filter((x): x is Flashcard => Boolean(x));
    }
    if (filter === 'review') {
      return ALL_FLASHCARDS.filter((c) =>
        isCardInReviewQueue(state.cardProgress[c.id], overall.todayKey)
      );
    }
    return getFlashcardsForModule(filter);
  }, [deckIds, filter, overall.todayKey, state.cardProgress]);

  const deck = useMemo<Flashcard[]>(() => {
    if (shuffledSeed > 0) return shuffleItems(baseCards);
    return baseCards;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shuffledSeed, filter, deckIds]);

  const resetFlip = useCallback(() => {
    flipRunningRef.current?.stop();
    flipAnim.setValue(0);
    setIsFlipped(false);
    setShowHint(false);
  }, [flipAnim]);

  const resetSession = useCallback(
    (nextFilter?: DeckFilter, customIds?: string[] | null, shuffle?: boolean) => {
      if (nextFilter !== undefined) setFilter(nextFilter);
      setDeckIds(customIds ?? null);
      setIndex(0);
      setSessionGotIt(0);
      setSessionMissedIds([]);
      setCompleted(false);
      resetFlip();
      setShuffledSeed((s) => (shuffle ? s + 1 : 0));
    },
    [resetFlip]
  );

  // Keep index valid if review queue shrinks live
  const safeIdx = Math.min(index, Math.max(0, deck.length - 1));
  const currentCard = deck[safeIdx];
  const currentProgress = currentCard ? state.cardProgress[currentCard.id] : undefined;
  const currentMod = currentCard ? getModuleById(currentCard.moduleId) : null;

  const flipCard = useCallback(() => {
    flipRunningRef.current?.stop();
    const toVal = isFlipped ? 0 : 1;
    setIsFlipped(!isFlipped);
    triggerHaptic('light');
    playSound('flip');
    const anim = Animated.spring(flipAnim, {
      toValue: toVal,
      stiffness: 260,
      damping: 22,
      mass: 0.8,
      useNativeDriver: true,
    });
    flipRunningRef.current = anim;
    anim.start();
  }, [flipAnim, isFlipped]);

  useEffect(() => () => flipRunningRef.current?.stop(), []);

  const handleRate = (rating: CardRating) => {
    if (!currentCard) return;
    rateFlashcard(currentCard.id, rating);

    if (rating === 'good') {
      triggerHaptic('success');
      playSound('correct');
      setBurstKey((k) => k + 1);
      setSessionGotIt((c) => c + 1);
    } else if (rating === 'hard') {
      triggerHaptic('light');
      playSound('flip');
      setSessionMissedIds((prev) =>
        prev.includes(currentCard.id) ? prev : [...prev, currentCard.id]
      );
    } else {
      triggerHaptic('warning');
      playSound('wrong');
      setSessionMissedIds((prev) =>
        prev.includes(currentCard.id) ? prev : [...prev, currentCard.id]
      );
    }

    if (safeIdx >= deck.length - 1) {
      setTimeout(() => {
        playSound('complete');
        setCompleted(true);
      }, 240);
    } else {
      resetFlip();
      setIndex((i) => i + 1);
    }
  };

  const hintText = useMemo(() => {
    if (!currentCard) return '';
    const words = currentCard.back.replace(/\n/g, ' ').split(' ');
    const lead = words.slice(0, Math.min(7, Math.max(3, Math.floor(words.length * 0.25)))).join(' ');
    return `Starts with: "${lead}..."  (${currentCard.tag} · ${currentCard.subtopic})`;
  }, [currentCard]);

  const frontRotate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });
  const backRotate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });
  const frontOpacity = flipAnim.interpolate({
    inputRange: [0, 0.49, 0.5, 1],
    outputRange: [1, 1, 0, 0],
  });
  const backOpacity = flipAnim.interpolate({
    inputRange: [0, 0.49, 0.5, 1],
    outputRange: [0, 0, 1, 1],
  });

  const dockClearance = Math.max(10, insets.bottom + 8) + 64 + 18;
  const deckProgressPct = deck.length > 0 ? Math.round(((safeIdx + (completed ? 1 : 0)) / deck.length) * 100) : 0;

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
                FLASHCARD DECK PLAYER
              </Text>
              <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
                Cards<Text style={{ color: theme.primary }}>.</Text>
              </Text>
            </View>
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                resetSession(filter, deckIds, true);
              }}
              style={[
                styles.shuffleBtn,
                {
                  backgroundColor: theme.glassFillStrong,
                  borderColor: theme.border,
                },
              ]}
              accessibilityLabel="Shuffle deck"
            >
              <Shuffle size={15} color={theme.primary} />
              <Text style={[styles.shuffleText, { color: theme.textPrimary }]}>Shuffle</Text>
            </Pressable>
          </View>

          {/* Module / Queue Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRail}
          >
            {[
              { key: 'all' as DeckFilter, label: `All (${ALL_FLASHCARDS.length})` },
              { key: 'review' as DeckFilter, label: `Review (${overall.cardsDue + overall.cardsBookmarked})` },
              ...MODULES.map((m) => ({ key: m.id as DeckFilter, label: m.shortTitle })),
            ].map((chip) => {
              const active = filter === chip.key && !deckIds;
              return (
                <Pressable
                  key={chip.key}
                  onPress={() => {
                    triggerHaptic('tick');
                    resetSession(chip.key, null, false);
                  }}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? theme.primary : theme.glassFillStrong,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: active ? '#FFFFFF' : theme.textSecondary },
                    ]}
                  >
                    {chip.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Empty Queue State */}
          {deck.length === 0 ? (
            <GlassCard padding={28} style={{ alignItems: 'center', marginTop: 12 }}>
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                Review queue is clear
              </Text>
              <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                No flashcards are currently due, missed, or bookmarked. Study all decks to keep building retention.
              </Text>
              <GlassPillButton
                label="Study All Flashcards"
                onPress={() => resetSession('all', null, false)}
                style={{ marginTop: 16 }}
              />
            </GlassCard>
          ) : completed ? (
            /* Session Completion Summary */
            <GlassCard intensity="hero" padding={24} style={{ alignItems: 'center', marginTop: 10 }}>
              <ProgressRing
                progress={deck.length > 0 ? Math.round((sessionGotIt / deck.length) * 100) : 0}
                size={104}
                strokeWidth={9}
                color={theme.success}
                trackColor={theme.glassFillInset}
              >
                <Text style={[styles.summaryPct, { color: theme.textPrimary }]}>
                  {deck.length > 0 ? Math.round((sessionGotIt / deck.length) * 100) : 0}%
                </Text>
              </ProgressRing>
              <Text style={[styles.summaryTitle, { color: theme.textPrimary }]}>
                Deck Complete
              </Text>
              <Text style={[styles.summaryDesc, { color: theme.textSecondary }]}>
                Got it: {sessionGotIt} · Needs review: {sessionMissedIds.length} · Total: {deck.length}
              </Text>

              <View style={styles.summaryBtns}>
                {sessionMissedIds.length > 0 ? (
                  <GlassPillButton
                    label={`Retry Missed (${sessionMissedIds.length})`}
                    variant="danger"
                    fullWidth
                    icon={<RotateCcw size={15} color="#FFFFFF" />}
                    onPress={() => resetSession(filter, sessionMissedIds, false)}
                  />
                ) : null}
                <GlassPillButton
                  label="Restart Deck"
                  variant={sessionMissedIds.length > 0 ? 'glass' : 'primary'}
                  fullWidth
                  icon={<RefreshCw size={15} color={sessionMissedIds.length > 0 ? theme.textPrimary : '#FFFFFF'} />}
                  onPress={() => resetSession(filter, null, false)}
                />
              </View>
              <Pressable
                onPress={() => router.push('/review')}
                style={{ marginTop: 14 }}
              >
                <Text style={[styles.linkText, { color: theme.primary }]}>
                  Open Review Hub →
                </Text>
              </Pressable>
            </GlassCard>
          ) : currentCard && currentMod ? (
            <>
              {/* Progress Bar Row */}
              <View style={styles.progressHeader}>
                <Text style={[styles.progressLabel, { color: theme.textSecondary }]}>
                  {deckIds ? 'MISSED DRILL · ' : filter === 'review' ? 'REVIEW QUEUE · ' : ''}
                  CARD {safeIdx + 1} OF {deck.length}
                </Text>
                <View style={styles.progressRight}>
                  <Text style={[styles.progressStat, { color: theme.success }]}>
                    ✓ {sessionGotIt}
                  </Text>
                  <Text style={[styles.progressStat, { color: theme.danger }]}>
                    ↺ {sessionMissedIds.length}
                  </Text>
                </View>
              </View>
              <View style={[styles.barTrack, { backgroundColor: theme.glassFillInset }]}>
                <View
                  style={[
                    styles.barFill,
                    { width: `${deckProgressPct}%`, backgroundColor: theme.primary },
                  ]}
                />
              </View>

              {/* 3D Flip Card Stage */}
              <Pressable onPress={flipCard} style={styles.cardStage}>
                {/* FRONT */}
                <Animated.View
                  style={[
                    styles.faceWrap,
                    {
                      opacity: frontOpacity,
                      transform: [{ perspective: 1000 }, { rotateY: frontRotate }],
                    },
                  ]}
                >
                  <GlassCard
                    intensity="strong"
                    borderColor={`${currentMod.accentTint}40`}
                    padding={22}
                    style={styles.cardFace}
                  >
                    <View style={styles.cardTopRow}>
                      <View style={styles.cardTags}>
                        <View style={[styles.tagBadge, { backgroundColor: `${currentMod.accentTint}1C` }]}>
                          <Text style={[styles.tagText, { color: currentMod.accentTint }]}>
                            {currentMod.shortTitle}
                          </Text>
                        </View>
                        <View style={[styles.tagBadge, { backgroundColor: theme.glassFillInset }]}>
                          <Text style={[styles.tagText, { color: theme.textSecondary }]}>
                            {currentCard.tag}
                          </Text>
                        </View>
                        {currentProgress?.needsReview ? (
                          <View style={[styles.tagBadge, { backgroundColor: theme.dangerSoft }]}>
                            <Text style={[styles.tagText, { color: theme.danger }]}>
                              REVIEW
                            </Text>
                          </View>
                        ) : currentProgress?.status === 'mastered' ? (
                          <View style={[styles.tagBadge, { backgroundColor: theme.successSoft }]}>
                            <Text style={[styles.tagText, { color: theme.success }]}>
                              MASTERED
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Pressable
                        hitSlop={10}
                        onPress={(e) => {
                          e.stopPropagation();
                          triggerHaptic(currentProgress?.bookmarked ? 'toggleOff' : 'toggleOn');
                          toggleCardBookmark(currentCard.id);
                        }}
                      >
                        <Bookmark
                          size={19}
                          color={currentProgress?.bookmarked ? theme.primary : theme.textMuted}
                          fill={currentProgress?.bookmarked ? theme.primary : 'none'}
                        />
                      </Pressable>
                    </View>

                    <View style={styles.cardCenter}>
                      <Text style={[styles.faceEyebrow, { color: theme.primary }]}>
                        PROMPT
                      </Text>
                      <Text style={[styles.promptText, { color: theme.textPrimary }]}>
                        {currentCard.front}
                      </Text>
                      {showHint ? (
                        <View
                          style={{
                            marginTop: 14,
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: theme.borderAccent,
                            backgroundColor: theme.primarySoft,
                            padding: 10,
                          }}
                        >
                          <Text style={{ color: theme.textPrimary, fontFamily: fonts.mono, fontSize: 11.2, lineHeight: 16.5 }}>
                            {hintText}
                          </Text>
                        </View>
                      ) : (
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            triggerHaptic('tick');
                            setShowHint(true);
                          }}
                          style={{
                            marginTop: 14,
                            alignSelf: 'flex-start',
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            borderRadius: 999,
                            paddingHorizontal: 11,
                            paddingVertical: 6,
                            backgroundColor: theme.glassFillInset,
                          }}
                        >
                          <Lightbulb size={13} color={theme.primary} />
                          <Text style={{ color: theme.primary, fontFamily: fonts.semibold, fontSize: 11.5 }}>
                            Peek clue
                          </Text>
                        </Pressable>
                      )}
                    </View>

                    <View style={styles.cardFooter}>
                      <Text style={[styles.metaSmall, { color: theme.textSecondary }]}>
                        {currentCard.subtopic}
                      </Text>
                      <Text style={[styles.flipHint, { color: theme.primary }]}>
                        Tap card to flip
                      </Text>
                    </View>
                  </GlassCard>
                </Animated.View>

                {/* BACK */}
                <Animated.View
                  pointerEvents={isFlipped ? 'auto' : 'none'}
                  style={[
                    styles.faceWrap,
                    StyleSheet.absoluteFill,
                    {
                      opacity: backOpacity,
                      transform: [{ perspective: 1000 }, { rotateY: backRotate }],
                    },
                  ]}
                >
                  <GlassCard
                    intensity="hero"
                    borderColor={theme.borderAccent}
                    padding={22}
                    style={styles.cardFace}
                  >
                    <View style={styles.cardTopRow}>
                      <View style={styles.cardTags}>
                        <View style={[styles.tagBadge, { backgroundColor: theme.primarySoft }]}>
                          <Text style={[styles.tagText, { color: theme.primary }]}>
                            ANSWER · {currentMod.shortTitle}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.metaSmall, { color: theme.textSecondary }]}>
                        {formatDueLabel(currentProgress?.nextDueDate ?? null, overall.todayKey)}
                      </Text>
                    </View>

                    <View style={styles.cardCenter}>
                      <Text style={[styles.answerText, { color: theme.textPrimary }]}>
                        {currentCard.back}
                      </Text>
                    </View>

                    <View style={styles.cardFooter}>
                      <Text style={[styles.metaSmall, { color: theme.textSecondary }]}>
                        {currentProgress && currentProgress.reviews > 0
                          ? `Seen ${currentProgress.reviews}x · ${Math.round((currentProgress.correctCount / currentProgress.reviews) * 100)}% acc`
                          : 'First review'}
                      </Text>
                      <Text style={[styles.flipHint, { color: theme.primary }]}>
                        Tap to see prompt
                      </Text>
                    </View>
                  </GlassCard>
                </Animated.View>
              </Pressable>

              {/* 3-Way SM-2 Confidence Controls with Subtle Tinted Surfaces */}
              <View style={styles.actionRow}>
                <Pressable
                  onPress={() => handleRate('again')}
                  style={({ pressed }) => [
                    {
                      flex: 1,
                      borderRadius: 16,
                      paddingVertical: 11,
                      alignItems: 'center',
                      backgroundColor: theme.dangerSoft,
                      borderWidth: 1,
                      borderColor: theme.borderDanger,
                      opacity: pressed ? 0.76 : 1,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  <Text style={{ color: theme.danger, fontFamily: fonts.bold, fontSize: 13 }}>Again</Text>
                  <Text style={{ color: theme.textSecondary, fontFamily: fonts.mono, fontSize: 9.5, marginTop: 1 }}>
                    Today · {XP_REWARDS.cardAgain} XP
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleRate('hard')}
                  style={({ pressed }) => [
                    {
                      flex: 1,
                      borderRadius: 16,
                      paddingVertical: 11,
                      alignItems: 'center',
                      backgroundColor: theme.warningSoft,
                      borderWidth: 1,
                      borderColor:
                        theme.mode === 'light'
                          ? 'rgba(196, 131, 36, 0.28)'
                          : 'rgba(242, 184, 94, 0.30)',
                      opacity: pressed ? 0.76 : 1,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  <Text style={{ color: theme.warning, fontFamily: fonts.bold, fontSize: 13 }}>Hard</Text>
                  <Text style={{ color: theme.textSecondary, fontFamily: fonts.mono, fontSize: 9.5, marginTop: 1 }}>
                    +{previewNextInterval(currentProgress, 'hard')}d · +{XP_REWARDS.cardHard} XP
                  </Text>
                </Pressable>

                <View style={styles.gotItWrap}>
                  <Pressable
                    onPress={() => handleRate('good')}
                    style={({ pressed }) => [
                      {
                        width: '100%',
                        borderRadius: 16,
                        paddingVertical: 11,
                        alignItems: 'center',
                        backgroundColor: theme.successSoft,
                        borderWidth: 1,
                        borderColor: theme.borderSuccess,
                        opacity: pressed ? 0.76 : 1,
                        transform: [{ scale: pressed ? 0.97 : 1 }],
                      },
                    ]}
                  >
                    <Text style={{ color: theme.success, fontFamily: fonts.bold, fontSize: 13 }}>Got It</Text>
                    <Text style={{ color: theme.textSecondary, fontFamily: fonts.mono, fontSize: 9.5, marginTop: 1 }}>
                      +{previewNextInterval(currentProgress, 'good')}d · +{XP_REWARDS.cardGood} XP
                    </Text>
                  </Pressable>
                  <CelebrationBurst triggerKey={burstKey} color={theme.success} size={84} />
                </View>
              </View>

              {/* Prev / Flip / Next bar */}
              <View style={styles.navBar}>
                <Pressable
                  disabled={safeIdx === 0}
                  onPress={() => {
                    triggerHaptic('tick');
                    resetFlip();
                    setIndex((i) => Math.max(0, i - 1));
                  }}
                  style={[
                    styles.navBtn,
                    {
                      backgroundColor: theme.glassFillStrong,
                      borderColor: theme.border,
                      opacity: safeIdx === 0 ? 0.35 : 1,
                    },
                  ]}
                >
                  <ChevronLeft size={18} color={theme.textPrimary} />
                  <Text style={[styles.navText, { color: theme.textPrimary }]}>Prev</Text>
                </Pressable>

                <Pressable
                  onPress={flipCard}
                  style={[
                    styles.flipPill,
                    {
                      backgroundColor: theme.primarySoft,
                      borderColor: theme.borderAccent,
                    },
                  ]}
                >
                  <Text style={[styles.navText, { color: theme.primary }]}>
                    {isFlipped ? 'Show Prompt' : 'Reveal Answer'}
                  </Text>
                </Pressable>

                <Pressable
                  disabled={safeIdx >= deck.length - 1}
                  onPress={() => {
                    triggerHaptic('tick');
                    resetFlip();
                    setIndex((i) => Math.min(deck.length - 1, i + 1));
                  }}
                  style={[
                    styles.navBtn,
                    {
                      backgroundColor: theme.glassFillStrong,
                      borderColor: theme.border,
                      opacity: safeIdx >= deck.length - 1 ? 0.35 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.navText, { color: theme.textPrimary }]}>Next</Text>
                  <ChevronRight size={18} color={theme.textPrimary} />
                </Pressable>
              </View>
            </>
          ) : null}
        </View>
      </ScrollView>
    </GlassBackdrop>
  );
}

export default function CardsScreen() {
  return (
    <ScreenErrorBoundary screenName="Cards">
      <CardsContent />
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
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 38,
  },
  shuffleText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
  },
  chipRail: {
    gap: 8,
    paddingBottom: 14,
  },
  filterChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  filterChipText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressLabel: {
    fontFamily: fonts.monoBold,
    fontSize: 10,
    letterSpacing: 0.7,
    fontVariant: ['tabular-nums'],
  },
  progressRight: {
    flexDirection: 'row',
    gap: 10,
  },
  progressStat: {
    fontFamily: fonts.monoBold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 16,
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  cardStage: {
    position: 'relative',
    minHeight: 310,
    marginBottom: 16,
  },
  faceWrap: {
    backfaceVisibility: 'hidden',
    minHeight: 310,
  },
  cardFace: {
    minHeight: 310,
    justifyContent: 'space-between',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  cardTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  tagBadge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
  },
  tagText: {
    fontFamily: fonts.monoBold,
    fontSize: 9.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  cardCenter: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 170,
    paddingVertical: 10,
  },
  faceEyebrow: {
    fontFamily: fonts.monoBold,
    fontSize: 10,
    letterSpacing: 1.0,
    marginBottom: 8,
  },
  promptText: {
    fontFamily: fonts.display,
    fontSize: scaleFont(21, fontScale),
    lineHeight: scaleFont(29, fontScale),
    letterSpacing: -0.4,
  },
  answerText: {
    fontFamily: fonts.medium,
    fontSize: scaleFont(16, fontScale),
    lineHeight: scaleFont(24, fontScale),
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  metaSmall: {
    fontFamily: fonts.mono,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  flipHint: {
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  gotItWrap: {
    flex: 1,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 40,
  },
  flipPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 16,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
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
  summaryPct: {
    fontFamily: fonts.display,
    fontSize: 24,
    fontVariant: ['tabular-nums'],
  },
  summaryTitle: {
    fontFamily: fonts.display,
    fontSize: 23,
    marginTop: 14,
    marginBottom: 6,
  },
  summaryDesc: {
    fontFamily: fonts.mono,
    fontSize: 12,
    marginBottom: 20,
    fontVariant: ['tabular-nums'],
  },
  summaryBtns: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  linkText: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
  },
  });
}
