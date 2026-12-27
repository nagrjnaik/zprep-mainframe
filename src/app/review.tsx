import { useRouter } from 'expo-router';
import {
  BookmarkCheck,
  CheckCircle2,
  Flag,
  Layers,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useConfirm } from '@/components/ConfirmDialog';
import { QuickNoteCard } from '@/components/QuickNoteCard';
import { ScreenErrorBoundary } from '@/components/ScreenErrorBoundary';
import {
  GlassBackdrop,
  GlassCard,
  GlassPillButton,
  GlassSegmentedControl,
} from '@/components/ui/FrostedPrimitives';
import {
  ALL_FLASHCARDS,
  ALL_MCQS,
  ALL_NOTES,
  getModuleById,
} from '@/data/studyRepository';
import { triggerHaptic } from '@/services/haptics';
import { useAppStore } from '@/store/useAppStore';
import { APP_RADIUS } from '@/theme/appTheme';
import { useResponsiveLayout } from '@/theme/responsive';
import { FONTS, type FontTokens } from '@/theme/typography';
import type { Flashcard, McqQuestion, QuickNote } from '@/types/app';
import { formatDueLabel, isDueOnOrBefore } from '@/utils/date';
import { isCardInReviewQueue, isMcqInReviewQueue } from '@/utils/spacedReview';

type ReviewTab = 'cards' | 'mcqs' | 'notes';
type QueueFilter = 'all' | 'missed' | 'due' | 'bookmarked';
type ReviewEntry =
  | { kind: 'card'; item: Flashcard }
  | { kind: 'mcq'; item: McqQuestion }
  | { kind: 'note'; item: QuickNote };

function ReviewContent() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const { confirm, notify } = useConfirm();
  const {
    theme,
    fonts,
    state,
    overall,
    clearCardReviewFlag,
    clearMcqFlag,
    resetReviewCards,
    resetReviewMcqs,
    resetReviewNotes,
    toggleNoteRevision,
  } = useAppStore();
  const styles = useMemo(() => makeStyles(fonts), [fonts]);

  const [tab, setTab] = useState<ReviewTab>('cards');
  const [filter, setFilter] = useState<QueueFilter>('all');

  const queuedCards = useMemo(() => {
    return ALL_FLASHCARDS.filter((c) => {
      const cp = state.cardProgress[c.id];
      if (!isCardInReviewQueue(cp, overall.todayKey)) return false;
      if (filter === 'missed') return Boolean(cp?.needsReview);
      if (filter === 'due') return isDueOnOrBefore(cp?.nextDueDate ?? null, overall.todayKey);
      if (filter === 'bookmarked') return Boolean(cp?.bookmarked);
      return true;
    });
  }, [filter, overall.todayKey, state.cardProgress]);

  const queuedMcqs = useMemo(() => {
    return ALL_MCQS.filter((q) => {
      const qp = state.mcqProgress[q.id];
      if (!isMcqInReviewQueue(qp, overall.todayKey)) return false;
      if (filter === 'missed') return Boolean(qp?.flaggedForReview);
      if (filter === 'due') return isDueOnOrBefore(qp?.nextDueDate ?? null, overall.todayKey);
      if (filter === 'bookmarked') return Boolean(qp?.bookmarked);
      return true;
    });
  }, [filter, overall.todayKey, state.mcqProgress]);

  const revisionNotes = useMemo(() => {
    return ALL_NOTES.filter((n) => Boolean(state.noteProgress[n.id]?.markedForRevision));
  }, [state.noteProgress]);

  const allQueuedCardsCount = useMemo(
    () => ALL_FLASHCARDS.filter((c) => isCardInReviewQueue(state.cardProgress[c.id], overall.todayKey)).length,
    [overall.todayKey, state.cardProgress]
  );
  const allQueuedMcqsCount = useMemo(
    () => ALL_MCQS.filter((q) => isMcqInReviewQueue(state.mcqProgress[q.id], overall.todayKey)).length,
    [overall.todayKey, state.mcqProgress]
  );

  const activeTabCount =
    tab === 'cards' ? allQueuedCardsCount : tab === 'mcqs' ? allQueuedMcqsCount : revisionNotes.length;

  const handleClearActiveTab = useCallback(() => {
    const meta = {
      cards: {
        title: 'Reset review cards?',
        msg: `Clears all ${allQueuedCardsCount} queued flashcards (missed, due, and bookmarked) from the Review Hub. Your XP, streak, and mastered totals stay intact.`,
        done: 'Flashcard review queue cleared.',
        run: resetReviewCards,
      },
      mcqs: {
        title: 'Reset flagged MCQs?',
        msg: `Clears all ${allQueuedMcqsCount} queued MCQs (flagged, due, and bookmarked) from the Review Hub. Your quiz scores, XP, and streak stay intact.`,
        done: 'MCQ review queue cleared.',
        run: resetReviewMcqs,
      },
      notes: {
        title: 'Reset revision notes?',
        msg: `Removes all ${revisionNotes.length} revision bookmarks from the Review Hub. Your read guides and XP stay intact.`,
        done: 'Revision notes queue cleared.',
        run: resetReviewNotes,
      },
    }[tab];

    triggerHaptic('tick');
    confirm({
      title: meta.title,
      message: meta.msg,
      confirmText: 'Clear',
      cancelText: 'Cancel',
      tone: 'destructive',
      onConfirm: () => {
        meta.run();
        setFilter('all');
        triggerHaptic('success');
        notify('Review Hub Updated', meta.done);
      },
    });
  }, [
    allQueuedCardsCount,
    allQueuedMcqsCount,
    confirm,
    notify,
    resetReviewCards,
    resetReviewMcqs,
    resetReviewNotes,
    revisionNotes.length,
    tab,
  ]);

  const dockClearance = Math.max(10, insets.bottom + 8) + 64 + 18;

  const listData = useMemo<ReviewEntry[]>(() => {
    if (tab === 'cards') return queuedCards.map((item) => ({ kind: 'card', item }));
    if (tab === 'mcqs') return queuedMcqs.map((item) => ({ kind: 'mcq', item }));
    return revisionNotes.map((item) => ({ kind: 'note', item }));
  }, [queuedCards, queuedMcqs, revisionNotes, tab]);

  const renderEntry = useCallback(
    ({ item: entry }: { item: ReviewEntry }) => {
      if (entry.kind === 'card') {
        const card = entry.item;
        const cp = state.cardProgress[card.id];
        const mod = getModuleById(card.moduleId);
        return (
          <GlassCard padding={14} style={styles.itemCard}>
            <View style={styles.itemTop}>
              <View style={styles.badges}>
                <View style={[styles.badge, { backgroundColor: `${mod.accentTint}1C` }]}>
                  <Text style={[styles.badgeText, { color: mod.accentTint }]}>
                    {mod.shortTitle} · {card.tag}
                  </Text>
                </View>
                {cp?.needsReview ? (
                  <View style={[styles.badge, { backgroundColor: theme.dangerSoft }]}>
                    <Text style={[styles.badgeText, { color: theme.danger }]}>MISSED</Text>
                  </View>
                ) : null}
                {cp?.bookmarked ? (
                  <View style={[styles.badge, { backgroundColor: theme.primarySoft }]}>
                    <BookmarkCheck size={10} color={theme.primary} />
                    <Text style={[styles.badgeText, { color: theme.primary }]}>SAVED</Text>
                  </View>
                ) : null}
              </View>
              <Pressable
                hitSlop={8}
                onPress={() => {
                  triggerHaptic('toggleOff');
                  clearCardReviewFlag(card.id);
                }}
                accessibilityLabel="Clear card from review"
              >
                <Trash2 size={15} color={theme.textMuted} />
              </Pressable>
            </View>
            <Text style={[styles.itemQ, { color: theme.textPrimary }]}>{card.front}</Text>
            <Text style={[styles.itemA, { color: theme.textSecondary }]}>{card.back}</Text>
            <View style={styles.itemFooter}>
              <Text style={[styles.dueLabel, { color: theme.textSecondary }]}>
                {formatDueLabel(cp?.nextDueDate ?? null, overall.todayKey)}
              </Text>
              <Pressable
                onPress={() => {
                  triggerHaptic('tick');
                  router.push({ pathname: '/cards', params: { module: card.moduleId } });
                }}
              >
                <Text style={[styles.openLink, { color: theme.primary }]}>
                  Open {mod.shortTitle} Deck →
                </Text>
              </Pressable>
            </View>
          </GlassCard>
        );
      }

      if (entry.kind === 'mcq') {
        const q = entry.item;
        const qp = state.mcqProgress[q.id];
        const mod = getModuleById(q.moduleId);
        return (
          <GlassCard padding={14} style={styles.itemCard}>
            <View style={styles.itemTop}>
              <View style={styles.badges}>
                <View style={[styles.badge, { backgroundColor: `${mod.accentTint}1C` }]}>
                  <Text style={[styles.badgeText, { color: mod.accentTint }]}>{mod.shortTitle}</Text>
                </View>
                {qp?.flaggedForReview ? (
                  <View style={[styles.badge, { backgroundColor: theme.dangerSoft }]}>
                    <Flag size={10} color={theme.danger} />
                    <Text style={[styles.badgeText, { color: theme.danger }]}>FLAGGED</Text>
                  </View>
                ) : null}
              </View>
              <Pressable
                hitSlop={8}
                onPress={() => {
                  triggerHaptic('toggleOff');
                  clearMcqFlag(q.id);
                }}
                accessibilityLabel="Clear MCQ flag"
              >
                <Trash2 size={15} color={theme.textMuted} />
              </Pressable>
            </View>
            <Text style={[styles.itemQ, { color: theme.textPrimary }]}>{q.question}</Text>
            <Text style={[styles.itemA, { color: theme.textSecondary }]}>{q.explanation}</Text>
            <View style={styles.itemFooter}>
              <Text style={[styles.dueLabel, { color: theme.textSecondary }]}>
                {qp ? `${qp.correctCount}/${qp.attempts} correct` : 'Saved'}
              </Text>
              <Pressable
                onPress={() => {
                  triggerHaptic('tick');
                  router.push({ pathname: '/quiz', params: { mode: 'single', qid: q.id, module: q.moduleId } });
                }}
              >
                <Text style={[styles.openLink, { color: theme.primary }]}>Re-test Now →</Text>
              </Pressable>
            </View>
          </GlassCard>
        );
      }

      const note = entry.item;
      return (
        <View>
          <QuickNoteCard note={note} showModuleBadge />
          <Pressable
            onPress={() => {
              triggerHaptic('toggleOff');
              toggleNoteRevision(note.id);
            }}
            style={styles.removeRevRow}
          >
            <RotateCcw size={12} color={theme.textSecondary} />
            <Text style={[styles.removeRevText, { color: theme.textSecondary }]}>
              Remove from revision list
            </Text>
          </Pressable>
        </View>
      );
    },
    [
      clearCardReviewFlag,
      clearMcqFlag,
      overall.todayKey,
      router,
      state.cardProgress,
      state.mcqProgress,
      styles,
      theme,
      toggleNoteRevision,
    ]
  );

  const headerEl = (
    <View>
      <Text style={[styles.eyebrow, { color: theme.textSecondary }]}>
        SPACED REVIEW & REVISION QUEUE
      </Text>
      <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
        Review Hub<Text style={{ color: theme.primary }}>.</Text>
      </Text>

      <GlassCard intensity="hero" padding={16} style={styles.summaryCard}>
        <View style={styles.metricsRow}>
          <View style={[styles.metricBox, { backgroundColor: theme.glassFillInset, borderColor: theme.borderSubtle }]}>
            <Text style={[styles.metricNum, { color: theme.danger }]}>{allQueuedCardsCount}</Text>
            <Text style={[styles.metricLbl, { color: theme.textSecondary }]}>Cards</Text>
          </View>
          <View style={[styles.metricBox, { backgroundColor: theme.glassFillInset, borderColor: theme.borderSubtle }]}>
            <Text style={[styles.metricNum, { color: theme.warning }]}>{allQueuedMcqsCount}</Text>
            <Text style={[styles.metricLbl, { color: theme.textSecondary }]}>MCQs</Text>
          </View>
          <View style={[styles.metricBox, { backgroundColor: theme.glassFillInset, borderColor: theme.borderSubtle }]}>
            <Text style={[styles.metricNum, { color: theme.primary }]}>{revisionNotes.length}</Text>
            <Text style={[styles.metricLbl, { color: theme.textSecondary }]}>Notes</Text>
          </View>
        </View>

        <View style={styles.quickCtas}>
          <GlassPillButton
            label="Drill Cards"
            fullWidth
            disabled={allQueuedCardsCount === 0}
            icon={<Layers size={15} color="#FFFFFF" />}
            onPress={() => router.push({ pathname: '/cards', params: { mode: 'review' } })}
          />
          <GlassPillButton
            label="Quiz Flagged"
            variant="glass"
            fullWidth
            disabled={allQueuedMcqsCount === 0}
            icon={<Play size={15} color={theme.textPrimary} />}
            onPress={() => router.push({ pathname: '/quiz', params: { mode: 'review' } })}
          />
        </View>
      </GlassCard>

      <GlassSegmentedControl<ReviewTab>
        value={tab}
        onChange={setTab}
        options={[
          { key: 'cards', label: 'Cards', badge: allQueuedCardsCount },
          { key: 'mcqs', label: 'MCQs', badge: allQueuedMcqsCount },
          { key: 'notes', label: 'Notes', badge: revisionNotes.length },
        ]}
        style={{ marginBottom: 12 }}
      />

      {activeTabCount > 0 ? (
        <View style={styles.queueActionRow}>
          <Text style={[styles.queueCountLabel, { color: theme.textSecondary }]}>
            {tab === 'cards'
              ? `${allQueuedCardsCount} ${allQueuedCardsCount === 1 ? 'card' : 'cards'} queued`
              : tab === 'mcqs'
                ? `${allQueuedMcqsCount} ${allQueuedMcqsCount === 1 ? 'MCQ' : 'MCQs'} queued`
                : `${revisionNotes.length} ${revisionNotes.length === 1 ? 'note' : 'notes'} saved`}
          </Text>
          <Pressable
            hitSlop={6}
            onPress={handleClearActiveTab}
            accessibilityLabel={
              tab === 'cards'
                ? 'Reset review cards queue'
                : tab === 'mcqs'
                  ? 'Reset flagged MCQs queue'
                  : 'Reset revision notes queue'
            }
            style={[
              styles.clearQueueBtn,
              {
                backgroundColor: theme.dangerSoft,
                borderColor: `${theme.danger}33`,
              },
            ]}
          >
            <RotateCcw size={12} color={theme.danger} />
            <Text style={[styles.clearQueueText, { color: theme.danger }]}>
              {tab === 'cards' ? 'Reset Cards' : tab === 'mcqs' ? 'Reset MCQs' : 'Reset Notes'}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {tab !== 'notes' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRail}>
          {(
            [
              { key: 'all', label: 'All Queued' },
              { key: 'missed', label: 'Missed' },
              { key: 'due', label: 'Due Today' },
              { key: 'bookmarked', label: 'Bookmarked' },
            ] as { key: QueueFilter; label: string }[]
          ).map((chip) => {
            const active = filter === chip.key;
            return (
              <Pressable
                key={chip.key}
                onPress={() => {
                  triggerHaptic('tick');
                  setFilter(chip.key);
                }}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? theme.primary : theme.glassFillStrong,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text style={[styles.filterText, { color: active ? '#FFFFFF' : theme.textSecondary }]}>
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );

  return (
    <GlassBackdrop>
      <View style={{ flex: 1, alignItems: 'center' }}>
        <FlatList
          data={listData}
          renderItem={renderEntry}
          keyExtractor={(entry) => `${entry.kind}-${entry.item.id}`}
          ListHeaderComponent={headerEl}
          ListEmptyComponent={
            tab === 'cards' ? (
              <EmptyReview
                icon={<CheckCircle2 size={28} color={theme.success} />}
                title="No flashcards queued"
                subtitle="Mark any card as Again/Hard or bookmark it to see it here."
              />
            ) : tab === 'mcqs' ? (
              <EmptyReview
                icon={<CheckCircle2 size={28} color={theme.success} />}
                title="No MCQs flagged"
                subtitle="Missed quiz questions are automatically flagged here until you answer them correctly."
              />
            ) : (
              <EmptyReview
                icon={<BookmarkCheck size={28} color={theme.primary} />}
                title="No notes marked for revision"
                subtitle="Tap the bookmark icon on any guide in Learn to collect key topics here."
              />
            )
          }
          showsVerticalScrollIndicator={false}
          initialNumToRender={7}
          maxToRenderPerBatch={6}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'}
          style={{ width: '100%', maxWidth: contentMaxWidth }}
          contentContainerStyle={{
            paddingTop: Math.max(14, insets.top + 10),
            paddingBottom: dockClearance,
            paddingHorizontal: horizontalPadding,
          }}
        />
      </View>
    </GlassBackdrop>
  );
}

function EmptyReview({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  const { theme, fonts } = useAppStore();
  const styles = useMemo(() => makeStyles(fonts), [fonts]);
  return (
    <GlassCard padding={28} style={{ alignItems: 'center', gap: 8 }}>
      {icon}
      <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>{title}</Text>
      <Text style={[styles.emptySub, { color: theme.textSecondary }]}>{subtitle}</Text>
    </GlassCard>
  );
}

export default function ReviewScreen() {
  return (
    <ScreenErrorBoundary screenName="Review">
      <ReviewContent />
    </ScreenErrorBoundary>
  );
}

function makeStyles(fonts: FontTokens = FONTS) {
  return StyleSheet.create({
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
    marginBottom: 14,
  },
  summaryCard: {
    marginBottom: 14,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  metricBox: {
    flex: 1,
    borderRadius: APP_RADIUS.md,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  metricNum: {
    fontFamily: fonts.display,
    fontSize: 22,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
  },
  metricLbl: {
    fontFamily: fonts.monoBold,
    fontSize: 9.5,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  quickCtas: {
    flexDirection: 'row',
    gap: 10,
  },
  queueActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  queueCountLabel: {
    fontFamily: fonts.monoBold,
    fontSize: 10.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    fontVariant: ['tabular-nums'],
  },
  clearQueueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  clearQueueText: {
    fontFamily: fonts.semibold,
    fontSize: 11.5,
  },
  filterRail: {
    gap: 8,
    paddingBottom: 12,
  },
  filterChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  filterText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
  itemCard: {
    marginBottom: 10,
  },
  itemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 8.5,
    paddingVertical: 3,
  },
  badgeText: {
    fontFamily: fonts.monoBold,
    fontSize: 9.2,
    letterSpacing: 0.35,
    textTransform: 'uppercase',
  },
  itemQ: {
    fontFamily: fonts.semibold,
    fontSize: 14.5,
    lineHeight: 20,
    marginBottom: 5,
  },
  itemA: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18.5,
    marginBottom: 10,
  },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dueLabel: {
    fontFamily: fonts.mono,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  openLink: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
  },
  removeRevRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    marginTop: -6,
    marginBottom: 12,
    paddingRight: 4,
  },
  removeRevText: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
  },
  emptyTitle: {
    fontFamily: fonts.display,
    fontSize: 19,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  });
}
