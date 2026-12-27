import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  TriangleAlert,
} from 'lucide-react-native';
import React, { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CodeBlock } from '@/components/CodeBlock';
import { CelebrationBurst, GlassCard } from '@/components/ui/FrostedPrimitives';
import { inferNoteLevel } from '@/data/fieldGuides';
import { getModuleById } from '@/data/studyRepository';
import { triggerHaptic } from '@/services/haptics';
import { useAppStore } from '@/store/useAppStore';
import { APP_RADIUS } from '@/theme/appTheme';
import type { QuickNote } from '@/types/app';

export const QuickNoteCard = memo(function QuickNoteCard({
  note,
  defaultExpanded = false,
  showModuleBadge = false,
}: {
  note: QuickNote;
  defaultExpanded?: boolean;
  showModuleBadge?: boolean;
}) {
  const { theme, fonts, state, toggleNoteRead, toggleNoteRevision } = useAppStore();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [burstKey, setBurstKey] = useState(0);

  const progress = state.noteProgress[note.id];
  const isRead = Boolean(progress?.read);
  const isRevision = Boolean(progress?.markedForRevision);
  const mod = getModuleById(note.moduleId);
  const level = inferNoteLevel(note.id, note.subtopic);

  const levelColor =
    level === 'senior' ? theme.warning : level === 'mid' ? theme.primary : theme.success;
  const levelBg =
    level === 'senior' ? theme.warningSoft : level === 'mid' ? theme.primarySoft : theme.successSoft;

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
            <View style={[styles.chip, { backgroundColor: levelBg }]}>
              <Text style={[styles.chipText, { color: levelColor, fontFamily: fonts.monoBold }]}>
                {level === 'senior' ? '4–6 YR' : level === 'mid' ? '1–3 YR' : 'STARTER'}
              </Text>
            </View>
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
                accessibilityLabel={isRead ? 'Mark unread' : 'Mark note read (+12 XP)'}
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

        <Text style={[styles.title, { color: theme.textPrimary, fontFamily: fonts.display }]}>
          {note.title}
        </Text>
        <Text style={[styles.summary, { color: theme.textSecondary, fontFamily: fonts.regular }]}>
          {note.summary}
        </Text>

        <View style={styles.expandHint}>
          <Text style={[styles.expandHintText, { color: theme.primary, fontFamily: fonts.semibold }]}>
            {expanded
              ? 'Hide details'
              : `Open guide · ${note.bullets.length} pts${note.syntax?.length ? ` · ${note.syntax.length} code` : ''}`}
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
          <View style={styles.bulletList}>
            {note.bullets.map((bullet, idx) => (
              <View key={`${note.id}-b-${idx}`} style={styles.bulletRow}>
                <View style={[styles.bulletDot, { backgroundColor: mod.accentTint }]} />
                <Text style={[styles.bulletText, { color: theme.textPrimary, fontFamily: fonts.regular }]}>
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
                      <Text style={[styles.pitfallName, { color: theme.textPrimary, fontFamily: fonts.semibold }]}>
                        {item.name}
                      </Text>
                      <Text style={[styles.pitfallDetail, { color: theme.textSecondary, fontFamily: fonts.regular }]}>
                        {item.detail}
                      </Text>
                    </View>
                  </View>
                );
              })}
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
              <Text style={[styles.tipText, { color: theme.textPrimary, fontFamily: fonts.medium }]}>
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
