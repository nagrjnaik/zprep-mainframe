import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  MessageSquareText,
  TriangleAlert,
} from 'lucide-react-native';
import React, { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CodeBlock } from '@/components/CodeBlock';
import { CelebrationBurst, GlassCard } from '@/components/ui/FrostedPrimitives';
import { getModuleById } from '@/data/studyRepository';
import { triggerHaptic } from '@/services/haptics';
import { useAppStore } from '@/store/useAppStore';
import { APP_RADIUS } from '@/theme/appTheme';
import { scaleFont } from '@/theme/typography';
import type { QuickNote } from '@/types/app';
import { XP_REWARDS } from '@/utils/spacedReview';

export const QuickNoteCard = memo(function QuickNoteCard({
  note,
  defaultExpanded = false,
  showModuleBadge = false,
}: {
  note: QuickNote;
  defaultExpanded?: boolean;
  showModuleBadge?: boolean;
}) {
  const { theme, fonts, fontScale, state, toggleNoteRead, toggleNoteRevision } = useAppStore();
  const s = (n: number) => scaleFont(n, fontScale);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [burstKey, setBurstKey] = useState(0);

  const progress = state.noteProgress[note.id];
  const isRead = Boolean(progress?.read);
  const isRevision = Boolean(progress?.markedForRevision);
  const mod = getModuleById(note.moduleId);

  return (
    <GlassCard
      padding={0}
      borderColor={isRevision ? theme.borderAccent : isRead ? theme.borderSuccess : theme.border}
      style={styles.card}
    >
      <Pressable
        onPress={() => {
          triggerHaptic('tick');
          setExpanded((v) => !v);
        }}
        style={styles.headerPress}
      >
        <View style={styles.headerTopRow}>
          <View style={styles.tagRow}>
            {showModuleBadge ? (
              <View style={[styles.chip, { backgroundColor: `${mod.accentTint}1C` }]}>
                <Text style={[styles.chipText, { color: mod.accentTint, fontFamily: fonts.monoBold }]}>
                  {mod.shortTitle}
                </Text>
              </View>
            ) : null}
            <View style={[styles.chip, { backgroundColor: theme.glassFillInset }]}>
              <Text style={[styles.chipText, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
                {note.subtopic}
              </Text>
            </View>
            {note.pitfalls && note.pitfalls.length > 0 ? (
              <View style={[styles.chip, { backgroundColor: theme.dangerSoft }]}>
                <Text style={[styles.chipText, { color: theme.danger, fontFamily: fonts.monoBold }]}>
                  {note.pitfalls.length} CODES
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.headerActions}>
            <Pressable
              hitSlop={8}
              onPress={() => {
                triggerHaptic(isRevision ? 'toggleOff' : 'toggleOn');
                toggleNoteRevision(note.id);
              }}
              accessibilityRole="button"
              accessibilityLabel={isRevision ? 'Remove revision mark' : 'Mark for revision'}
              style={[
                styles.miniIconBtn,
                { backgroundColor: isRevision ? theme.primarySoft : theme.glassFillInset },
              ]}
            >
              <Bookmark
                size={15}
                color={isRevision ? theme.primary : theme.textMuted}
                fill={isRevision ? theme.primary : 'none'}
              />
            </Pressable>

            <View style={styles.burstWrap}>
              <Pressable
                hitSlop={8}
                onPress={() => {
                  const nextRead = !isRead;
                  toggleNoteRead(note.id);
                  if (nextRead) {
                    triggerHaptic('success');
                    setBurstKey((k) => k + 1);
                  } else {
                    triggerHaptic('toggleOff');
                  }
                }}
                accessibilityRole="button"
                accessibilityLabel={isRead ? 'Mark unread' : `Mark note read (+${XP_REWARDS.noteRead} XP)`}
                style={[
                  styles.miniIconBtn,
                  { backgroundColor: isRead ? theme.successSoft : theme.glassFillInset },
                ]}
              >
                <CheckCircle2
                  size={15}
                  color={isRead ? theme.success : theme.textMuted}
                />
              </Pressable>
              <CelebrationBurst triggerKey={burstKey} color={theme.success} size={42} />
            </View>
          </View>
        </View>

        <Text style={[styles.title, { color: theme.textPrimary, fontFamily: fonts.display, fontSize: s(17), lineHeight: s(22) }]}>
          {note.title}
        </Text>
        <Text style={[styles.summary, { color: theme.textSecondary, fontFamily: fonts.regular, fontSize: s(13.5), lineHeight: s(19) }]}>
          {note.summary}
        </Text>

        <View style={styles.expandHint}>
          <Text style={[styles.expandHintText, { color: theme.primary, fontFamily: fonts.semibold }]}>
            {expanded
              ? 'Hide details'
              : `Open guide · ${note.bullets.length} pts${note.syntax?.length ? ` · ${note.syntax.length} code` : ''}${note.interviewQA?.length ? ` · ${note.interviewQA.length} Q&A` : ''}`}
          </Text>
          {expanded ? (
            <ChevronUp size={15} color={theme.primary} />
          ) : (
            <ChevronDown size={15} color={theme.primary} />
          )}
        </View>
      </Pressable>

      {expanded ? (
        <View style={[styles.body, { borderTopColor: theme.borderSubtle }]}>
          {note.howItWorks ? (
            <View
              style={[
                styles.howBox,
                { backgroundColor: theme.glassFillInset, borderColor: theme.borderSubtle },
              ]}
            >
              <View style={styles.howHeader}>
                <BookOpen size={13} color={mod.accentTint} />
                <Text style={[styles.howLabel, { color: mod.accentTint, fontFamily: fonts.monoBold }]}>
                  HOW IT ACTUALLY WORKS
                </Text>
              </View>
              <Text style={[styles.howText, { color: theme.textPrimary, fontFamily: fonts.regular, fontSize: s(13.2), lineHeight: s(20) }]}>
                {note.howItWorks}
              </Text>
            </View>
          ) : null}

          <View style={styles.bulletList}>
            {note.bullets.map((bullet, idx) => (
              <View key={`${note.id}-b-${idx}`} style={styles.bulletRow}>
                <View style={[styles.bulletDot, { backgroundColor: mod.accentTint }]} />
                <Text style={[styles.bulletText, { color: theme.textPrimary, fontFamily: fonts.regular, fontSize: s(13.5), lineHeight: s(19.5) }]}>
                  {bullet}
                </Text>
              </View>
            ))}
          </View>

          {note.syntax && note.syntax.length > 0 ? (
            <View style={styles.syntaxWrap}>
              {note.syntax.map((snip, idx) => (
                <CodeBlock
                  key={`${note.id}-s-${idx}`}
                  label={snip.label}
                  code={snip.code}
                />
              ))}
            </View>
          ) : null}

          {note.pitfalls && note.pitfalls.length > 0 ? (
            <View style={styles.pitfallsWrap}>
              <View style={styles.pitfallHeader}>
                <TriangleAlert size={14} color={theme.warning} />
                <Text style={[styles.pitfallHeading, { color: theme.textPrimary, fontFamily: fonts.semibold }]}>
                  Reference Codes & Common Pitfalls
                </Text>
              </View>
              {note.pitfalls.map((item, idx) => {
                const sevBg =
                  item.severity === 'error'
                    ? theme.dangerSoft
                    : item.severity === 'warning'
                      ? theme.warningSoft
                      : theme.primarySoft;
                const sevFg =
                  item.severity === 'error'
                    ? theme.danger
                    : item.severity === 'warning'
                      ? theme.warning
                      : theme.primary;
                return (
                  <View
                    key={`${note.id}-p-${idx}`}
                    style={[
                      styles.pitfallRow,
                      {
                        backgroundColor: theme.glassFillInset,
                        borderColor: theme.borderSubtle,
                      },
                    ]}
                  >
                    <View style={[styles.codeBadge, { backgroundColor: sevBg }]}>
                      <Text style={[styles.codeBadgeText, { color: sevFg, fontFamily: fonts.monoBold }]}>
                        {item.code}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.pitfallName, { color: theme.textPrimary, fontFamily: fonts.semibold, fontSize: s(12.5) }]}>
                        {item.name}
                      </Text>
                      <Text style={[styles.pitfallDetail, { color: theme.textSecondary, fontFamily: fonts.regular, fontSize: s(12), lineHeight: s(17) }]}>
                        {item.detail}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : null}

          {note.interviewQA && note.interviewQA.length > 0 ? (
            <View style={styles.qaWrap}>
              <View style={styles.pitfallHeader}>
                <MessageSquareText size={14} color={theme.primary} />
                <Text style={[styles.pitfallHeading, { color: theme.textPrimary, fontFamily: fonts.semibold }]}>
                  How to Explain in an Interview
                </Text>
              </View>
              {note.interviewQA.map((qa, idx) => (
                <View
                  key={`${note.id}-qa-${idx}`}
                  style={[
                    styles.qaCard,
                    { backgroundColor: theme.glassFillInset, borderColor: theme.borderSubtle },
                  ]}
                >
                  <Text style={[styles.qaQ, { color: theme.primary, fontFamily: fonts.semibold, fontSize: s(12.8), lineHeight: s(18) }]}>
                    Q{idx + 1}. {qa.q}
                  </Text>
                  <Text style={[styles.qaA, { color: theme.textPrimary, fontFamily: fonts.regular, fontSize: s(12.8), lineHeight: s(19) }]}>
                    {qa.a}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          {note.tip ? (
            <View
              style={[
                styles.tipBox,
                { backgroundColor: theme.primarySoft, borderColor: theme.borderAccent },
              ]}
            >
              <Lightbulb size={15} color={theme.primary} style={{ marginTop: 1 }} />
              <Text style={[styles.tipText, { color: theme.textPrimary, fontFamily: fonts.medium, fontSize: s(12.5), lineHeight: s(18) }]}>
                {note.tip}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </GlassCard>
  );
});

const styles = StyleSheet.create({
  card: { marginBottom: 12 },
  headerPress: { padding: 16 },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 10,
  },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1 },
  chip: { borderRadius: 999, paddingHorizontal: 8.5, paddingVertical: 3.5 },
  chipText: { fontSize: 9, letterSpacing: 0.4, textTransform: 'uppercase' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  burstWrap: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  miniIconBtn: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, letterSpacing: -0.35, lineHeight: 22, marginBottom: 4 },
  summary: { fontSize: 13.5, lineHeight: 19 },
  expandHint: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 10 },
  expandHintText: { fontSize: 12.5 },
  body: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    gap: 14,
  },
  bulletList: { gap: 8 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  bulletDot: { width: 5, height: 5, borderRadius: 2.5, marginTop: 7 },
  bulletText: { flex: 1, fontSize: 13.5, lineHeight: 19.5 },
  howBox: {
    borderRadius: APP_RADIUS.md,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  howHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  howLabel: { fontSize: 9.2, letterSpacing: 0.7 },
  howText: { fontSize: 13.2, lineHeight: 20 },
  qaWrap: { gap: 8 },
  qaCard: {
    borderRadius: APP_RADIUS.sm,
    borderWidth: 1,
    padding: 11,
    gap: 5,
  },
  qaQ: { fontSize: 12.8, lineHeight: 18 },
  qaA: { fontSize: 12.8, lineHeight: 19 },
  syntaxWrap: { gap: 10 },
  pitfallsWrap: { gap: 7 },
  pitfallHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  pitfallHeading: { fontSize: 13 },
  pitfallRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 10,
    borderRadius: APP_RADIUS.sm,
    borderWidth: 1,
  },
  codeBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, minWidth: 64, alignItems: 'center' },
  codeBadgeText: { fontSize: 10.5, fontVariant: ['tabular-nums'] },
  pitfallName: { fontSize: 12.5, marginBottom: 2 },
  pitfallDetail: { fontSize: 12, lineHeight: 17 },
  tipBox: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderRadius: APP_RADIUS.md,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  tipText: { flex: 1, fontSize: 12.5, lineHeight: 18 },
});
