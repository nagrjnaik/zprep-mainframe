import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Flame,
  FlaskConical,
  Layers,
  Lock,
  Pencil,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenErrorBoundary } from '@/components/ScreenErrorBoundary';
import {
  GlassBackdrop,
  GlassCard,
  GlassIconButton,
  ModuleIcon,
  ProgressRing,
} from '@/components/ui/FrostedPrimitives';
import { INCIDENT_LABS } from '@/data/incidentLabs';
import { MODULES } from '@/data/studyRepository';
import { triggerHaptic } from '@/services/haptics';
import { useAppStore } from '@/store/useAppStore';
import { APP_RADIUS } from '@/theme/appTheme';
import { useResponsiveLayout } from '@/theme/responsive';
import { RANK_TIERS, XP_REWARDS } from '@/utils/spacedReview';

interface BadgeDef {
  id: string;
  title: string;
  desc: string;
  unlocked: boolean;
  progress: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Z';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function ProfileContent() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const { theme, fonts, state, overall, moduleMetrics, updateProfile } = useAppStore();

  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(state.profile.displayName);
  const [roleDraft, setRoleDraft] = useState(state.profile.roleTitle);

  const { activeDays, totalCardReviews, totalMcqAttempts } = useMemo(() => {
    const entries = Object.values(state.stats.activityByDate);
    let days = 0;
    let cards = 0;
    let mcqs = 0;
    for (const d of entries) {
      if (d.cardsReviewed + d.mcqsAnswered > 0) days++;
      cards += d.cardsReviewed;
      mcqs += d.mcqsAnswered;
    }
    return { activeDays: days, totalCardReviews: cards, totalMcqAttempts: mcqs };
  }, [state.stats.activityByDate]);

  const badges = useMemo<BadgeDef[]>(() => {
    const labsDone = overall.labsCompleted;
    const totalAttempts = totalCardReviews + totalMcqAttempts;
    return [
      {
        id: 'lab-1',
        title: 'First Triage',
        desc: 'Resolve 1 incident lab',
        unlocked: labsDone >= 1,
        progress: `${Math.min(1, labsDone)}/1`,
      },
      {
        id: 'lab-10',
        title: 'On-Call Hero',
        desc: 'Resolve 10 incident labs',
        unlocked: labsDone >= 10,
        progress: `${Math.min(10, labsDone)}/10`,
      },
      {
        id: 'lab-30',
        title: 'SEV-1 Legend',
        desc: `Resolve all ${INCIDENT_LABS.length} labs`,
        unlocked: labsDone >= INCIDENT_LABS.length,
        progress: `${labsDone}/${INCIDENT_LABS.length}`,
      },
      {
        id: 'cards-10',
        title: 'Deck Starter',
        desc: 'Review 10 flashcards',
        unlocked: totalCardReviews >= 10,
        progress: `${Math.min(10, totalCardReviews)}/10`,
      },
      {
        id: 'cards-50',
        title: 'Memory Lock',
        desc: 'Master 50 flashcards',
        unlocked: overall.cardsMastered >= 50,
        progress: `${Math.min(50, overall.cardsMastered)}/50`,
      },
      {
        id: 'mcq-25',
        title: 'Quiz Grinder',
        desc: 'Answer 25 MCQs',
        unlocked: totalMcqAttempts >= 25,
        progress: `${Math.min(25, totalMcqAttempts)}/25`,
      },
      {
        id: 'acc-80',
        title: 'Sharp Eye',
        desc: '80%+ acc (10+ tries)',
        unlocked: (overall.accuracyPct ?? 0) >= 80 && totalAttempts >= 10,
        progress: `${overall.accuracyPct ?? 0}%`,
      },
      {
        id: 'guides-15',
        title: 'Field Scholar',
        desc: 'Complete 15 guides',
        unlocked: overall.notesRead >= 15,
        progress: `${Math.min(15, overall.notesRead)}/15`,
      },
      {
        id: 'streak-7',
        title: '7-Day Habit',
        desc: 'Reach a 7-day streak',
        unlocked: overall.bestStreakDays >= 7,
        progress: `${Math.min(7, overall.bestStreakDays)}/7`,
      },
      {
        id: 'sprint-1',
        title: 'Daily Sprinter',
        desc: 'Finish a 5-Q Sprint',
        unlocked: Boolean(state.dailyMissionDate),
        progress: state.dailyMissionDate ? '1/1' : '0/1',
      },
    ];
  }, [overall, state.dailyMissionDate, totalCardReviews, totalMcqAttempts]);

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const handleSaveProfile = () => {
    triggerHaptic('success');
    updateProfile({ displayName: nameDraft, roleTitle: roleDraft });
    setEditing(false);
  };

  return (
    <GlassBackdrop>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: Math.max(14, insets.top + 10),
          paddingBottom: Math.max(32, insets.bottom + 24),
          paddingHorizontal: horizontalPadding,
          alignItems: 'center',
        }}
      >
        <View style={{ width: '100%', maxWidth: contentMaxWidth }}>
          {/* Header */}
          <View style={styles.headerRow}>
            <GlassIconButton
              icon={<ArrowLeft size={19} color={theme.textPrimary} />}
              accessibilityLabel="Back to home"
              onPress={() => router.replace('/')}
            />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.eyebrow, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
                LEARNER PROFILE & RANKS
              </Text>
              <Text style={[styles.screenTitle, { color: theme.textPrimary, fontFamily: fonts.display }]}>
                Profile<Text style={{ color: theme.primary }}>.</Text>
              </Text>
            </View>
            <GlassIconButton
              icon={
                editing ? (
                  <Check size={18} color={theme.success} />
                ) : (
                  <Pencil size={17} color={theme.textPrimary} />
                )
              }
              accessibilityLabel={editing ? 'Save profile' : 'Edit profile'}
              onPress={() => {
                if (editing) {
                  handleSaveProfile();
                } else {
                  setNameDraft(state.profile.displayName);
                  setRoleDraft(state.profile.roleTitle);
                  setEditing(true);
                }
              }}
            />
          </View>

          {/* Identity + Rank Hero */}
          <GlassCard intensity="hero" padding={18} style={styles.sectionCard}>
            <View style={styles.identityRow}>
              <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
                <Text style={[styles.avatarTxt, { fontFamily: fonts.display }]}>
                  {getInitials(state.profile.displayName)}
                </Text>
              </View>

              <View style={{ flex: 1 }}>
                {editing ? (
                  <View style={{ gap: 6 }}>
                    <TextInput
                      value={nameDraft}
                      onChangeText={setNameDraft}
                      placeholder="Your name"
                      placeholderTextColor={theme.textMuted}
                      maxLength={40}
                      style={[
                        styles.input,
                        {
                          backgroundColor: theme.glassFillInset,
                          borderColor: theme.borderAccent,
                          color: theme.textPrimary,
                          fontFamily: fonts.semibold,
                        },
                      ]}
                    />
                    <TextInput
                      value={roleDraft}
                      onChangeText={setRoleDraft}
                      placeholder="Role / track"
                      placeholderTextColor={theme.textMuted}
                      maxLength={48}
                      style={[
                        styles.input,
                        {
                          backgroundColor: theme.glassFillInset,
                          borderColor: theme.border,
                          color: theme.textSecondary,
                          fontFamily: fonts.regular,
                          fontSize: 12.5,
                        },
                      ]}
                    />
                  </View>
                ) : (
                  <>
                    <Text numberOfLines={1} style={[styles.userName, { color: theme.textPrimary, fontFamily: fonts.display }]}>
                      {state.profile.displayName}
                    </Text>
                    <Text numberOfLines={1} style={[styles.userRole, { color: theme.textSecondary, fontFamily: fonts.regular }]}>
                      {state.profile.roleTitle}
                    </Text>
                    <View style={[styles.rankPill, { backgroundColor: theme.primarySoft }]}>
                      <Award size={12} color={theme.primary} />
                      <Text style={[styles.rankPillTxt, { color: theme.primary, fontFamily: fonts.monoBold }]}>
                        LVL {overall.rank.level} · {overall.rank.title.toUpperCase()}
                      </Text>
                    </View>
                  </>
                )}
              </View>

              {!editing ? (
                <ProgressRing
                  progress={overall.rank.progressPct}
                  size={66}
                  strokeWidth={6}
                  color={theme.primary}
                  trackColor={theme.glassFillInset}
                >
                  <Text style={[styles.ringPct, { color: theme.textPrimary, fontFamily: fonts.display }]}>
                    {overall.rank.progressPct}%
                  </Text>
                </ProgressRing>
              ) : null}
            </View>

            <View style={[styles.xpHeader, { marginTop: 14 }]}>
              <Text style={[styles.xpLabel, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
                EXPERIENCE POINTS
              </Text>
              <Text style={[styles.xpVal, { color: theme.textPrimary, fontFamily: fonts.monoBold }]}>
                {overall.xp} / {overall.rank.nextXp} XP
              </Text>
            </View>
            <View style={[styles.barTrack, { backgroundColor: theme.glassFillInset }]}>
              <View style={[styles.barFill, { width: `${overall.rank.progressPct}%`, backgroundColor: theme.primary }]} />
            </View>
            <Text style={[styles.xpSub, { color: theme.textSecondary, fontFamily: fonts.regular }]}>
              {overall.rank.level === RANK_TIERS.length
                ? 'Top rank unlocked! Keep solving incidents and reviewing due cards.'
                : `${Math.max(0, overall.rank.nextXp - overall.xp)} XP needed to unlock ${RANK_TIERS[overall.rank.level].title}.`}
            </Text>
          </GlassCard>

          {/* Lifetime Stats Grid */}
          <Text style={[styles.groupLabel, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
            LIFETIME STATS
          </Text>
          <View style={styles.statsGrid}>
            <StatTile icon={<Flame size={15} color={theme.warning} />} val={`${overall.streakDays}d`} label="Current Streak" />
            <StatTile icon={<Trophy size={15} color={theme.warning} />} val={`${overall.bestStreakDays}d`} label="Best Streak" />
            <StatTile icon={<Target size={15} color={theme.success} />} val={overall.accuracyPct !== null ? `${overall.accuracyPct}%` : '—'} label="Accuracy" />
            <StatTile icon={<Zap size={15} color={theme.primary} />} val={`${activeDays}`} label="Active Days" />
            <StatTile icon={<FlaskConical size={15} color={theme.danger} />} val={`${overall.labsCompleted}/${INCIDENT_LABS.length}`} label="Labs Solved" />
            <StatTile icon={<BookOpen size={15} color={theme.primary} />} val={`${overall.notesRead}/${overall.notesTotal}`} label="Guides Read" />
            <StatTile icon={<Layers size={15} color="#5856D6" />} val={`${overall.cardsMastered}/${overall.cardsTotal}`} label="Cards Mastered" />
            <StatTile icon={<Sparkles size={15} color={theme.success} />} val={`${totalMcqAttempts}`} label="MCQs Tried" />
          </View>

          {/* All 6 Rank Tiers Ladder */}
          <Text style={[styles.groupLabel, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
            RANK LADDER ({overall.rank.level}/{RANK_TIERS.length})
          </Text>
          <GlassCard padding={14} style={styles.sectionCard}>
            {RANK_TIERS.map((tier, idx) => {
              const unlocked = overall.xp >= tier.minXp;
              const isCurrent = tier.level === overall.rank.level;
              return (
                <View
                  key={tier.level}
                  style={[
                    styles.tierRow,
                    idx > 0 ? { borderTopWidth: 1, borderTopColor: theme.borderSubtle } : null,
                  ]}
                >
                  <View
                    style={[
                      styles.tierBadge,
                      {
                        backgroundColor: isCurrent
                          ? theme.primary
                          : unlocked
                            ? theme.successSoft
                            : theme.glassFillInset,
                      },
                    ]}
                  >
                    {unlocked ? (
                      isCurrent ? (
                        <Award size={14} color="#FFFFFF" />
                      ) : (
                        <CheckCircle2 size={14} color={theme.success} />
                      )
                    ) : (
                      <Lock size={13} color={theme.textMuted} />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.tierTitle,
                        {
                          color: unlocked ? theme.textPrimary : theme.textSecondary,
                          fontFamily: isCurrent ? fonts.display : fonts.semibold,
                        },
                      ]}
                    >
                      LVL {tier.level} · {tier.title}
                    </Text>
                    <Text style={[styles.tierSub, { color: theme.textSecondary, fontFamily: fonts.mono }]}>
                      {isCurrent
                        ? `Current rank (${overall.xp} XP)`
                        : unlocked
                          ? `Unlocked at ${tier.minXp} XP`
                          : `Unlocks at ${tier.minXp} XP (${tier.minXp - overall.xp} left)`}
                    </Text>
                  </View>
                </View>
              );
            })}
          </GlassCard>

          {/* How to Earn XP */}
          <Text style={[styles.groupLabel, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
            HOW TO EARN XP
          </Text>
          <GlassCard padding={14} style={styles.sectionCard}>
            <View style={styles.xpRuleGrid}>
              {[
                ['Incident Lab', `+${XP_REWARDS.labComplete}`],
                ['Daily 5-Q Sprint', `+${XP_REWARDS.dailyMissionBonus}`],
                ['MCQ Correct', `+${XP_REWARDS.mcqCorrect}`],
                ['Guide Read', `+${XP_REWARDS.noteRead}`],
                ['Card Got It', `+${XP_REWARDS.cardGood}`],
                ['Card Hard', `+${XP_REWARDS.cardHard}`],
              ].map(([lbl, amt]) => (
                <View
                  key={lbl}
                  style={[styles.xpRuleChip, { backgroundColor: theme.glassFillInset, borderColor: theme.borderSubtle }]}
                >
                  <Text style={{ color: theme.textSecondary, fontFamily: fonts.regular, fontSize: 11.5 }}>
                    {lbl}
                  </Text>
                  <Text style={{ color: theme.primary, fontFamily: fonts.monoBold, fontSize: 11.5 }}>
                    {amt}
                  </Text>
                </View>
              ))}
            </View>
          </GlassCard>

          {/* Achievements / Badges */}
          <Text style={[styles.groupLabel, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
            BADGES ({unlockedCount}/{badges.length})
          </Text>
          <View style={styles.badgeGrid}>
            {badges.map((b) => (
              <View
                key={b.id}
                style={[
                  styles.badgeTile,
                  {
                    backgroundColor: b.unlocked ? theme.card : theme.glassFillInset,
                    borderColor: b.unlocked ? theme.borderSuccess : theme.borderSubtle,
                  },
                ]}
              >
                <View style={styles.badgeTop}>
                  <ShieldCheck size={15} color={b.unlocked ? theme.success : theme.textMuted} />
                  <Text
                    style={{
                      color: b.unlocked ? theme.success : theme.textMuted,
                      fontFamily: fonts.monoBold,
                      fontSize: 9.5,
                    }}
                  >
                    {b.progress}
                  </Text>
                </View>
                <Text
                  numberOfLines={1}
                  style={{
                    color: b.unlocked ? theme.textPrimary : theme.textSecondary,
                    fontFamily: fonts.semibold,
                    fontSize: 12.5,
                  }}
                >
                  {b.title}
                </Text>
                <Text
                  numberOfLines={1}
                  style={{
                    color: theme.textSecondary,
                    fontFamily: fonts.regular,
                    fontSize: 10.5,
                    marginTop: 1,
                  }}
                >
                  {b.desc}
                </Text>
              </View>
            ))}
          </View>

          {/* Track Mastery Breakdown */}
          <Text style={[styles.groupLabel, { color: theme.textSecondary, fontFamily: fonts.monoBold, marginTop: 16 }]}>
            TRACK MASTERY
          </Text>
          <GlassCard padding={14}>
            {MODULES.map((mod, idx) => {
              const m = moduleMetrics[mod.id];
              return (
                <Pressable
                  key={mod.id}
                  onPress={() => {
                    triggerHaptic('tick');
                    router.push({ pathname: '/modules', params: { module: mod.id } });
                  }}
                  style={[
                    styles.trackRow,
                    idx > 0 ? { borderTopWidth: 1, borderTopColor: theme.borderSubtle } : null,
                  ]}
                >
                  <View style={[styles.trackIcon, { backgroundColor: `${mod.accentTint}1C` }]}>
                    <ModuleIcon name={mod.iconName} size={15} color={mod.accentTint} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.trackTop}>
                      <Text style={{ color: theme.textPrimary, fontFamily: fonts.semibold, fontSize: 13 }}>
                        {mod.shortTitle}
                      </Text>
                      <Text style={{ color: theme.textSecondary, fontFamily: fonts.monoBold, fontSize: 11 }}>
                        {m.masteryPct}%
                      </Text>
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: theme.glassFillInset, height: 5, marginTop: 5 }]}>
                      <View
                        style={[
                          styles.barFill,
                          { width: `${m.masteryPct}%`, backgroundColor: m.masteryPct === 100 ? theme.success : mod.accentTint },
                        ]}
                      />
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </GlassCard>
        </View>
      </ScrollView>
    </GlassBackdrop>
  );
}

function StatTile({ icon, val, label }: { icon: React.ReactNode; val: string; label: string }) {
  const { theme, fonts } = useAppStore();
  return (
    <View
      style={[
        styles.statTile,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      {icon}
      <Text style={[styles.statVal, { color: theme.textPrimary, fontFamily: fonts.display }]}>
        {val}
      </Text>
      <Text numberOfLines={1} style={[styles.statLbl, { color: theme.textSecondary, fontFamily: fonts.mono }]}>
        {label}
      </Text>
    </View>
  );
}

export default function ProfileScreen() {
  return (
    <ScreenErrorBoundary screenName="Profile">
      <ProfileContent />
    </ScreenErrorBoundary>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  eyebrow: { fontSize: 10, letterSpacing: 1.0, marginBottom: 1 },
  screenTitle: { fontSize: 30, letterSpacing: -1.0, lineHeight: 34 },
  groupLabel: { fontSize: 10.2, letterSpacing: 1.0, marginBottom: 8, marginLeft: 4 },
  sectionCard: { marginBottom: 16 },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  avatar: { width: 56, height: 56, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { fontSize: 21, color: '#FFFFFF', letterSpacing: -0.5 },
  userName: { fontSize: 19, letterSpacing: -0.4 },
  userRole: { fontSize: 12.5, marginTop: 1 },
  rankPill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, marginTop: 6 },
  rankPillTxt: { fontSize: 9, letterSpacing: 0.5 },
  input: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6, fontSize: 14 },
  ringPct: { fontSize: 14.5, fontVariant: ['tabular-nums'] },
  xpHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  xpLabel: { fontSize: 9.5, letterSpacing: 0.6 },
  xpVal: { fontSize: 10.5, fontVariant: ['tabular-nums'] },
  barTrack: { height: 6, borderRadius: 999, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
  xpSub: { fontSize: 12, marginTop: 7 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  statTile: { flexBasis: '47%', flexGrow: 1, borderRadius: APP_RADIUS.md, borderWidth: 1, paddingVertical: 11, paddingHorizontal: 10, gap: 2, alignItems: 'flex-start' },
  statVal: { fontSize: 19, fontVariant: ['tabular-nums'], letterSpacing: -0.4, marginTop: 2 },
  statLbl: { fontSize: 9.5, letterSpacing: 0.3, textTransform: 'uppercase' },
  tierRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 9 },
  tierBadge: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tierTitle: { fontSize: 13.8 },
  tierSub: { fontSize: 10.2, marginTop: 1, fontVariant: ['tabular-nums'] },
  xpRuleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  xpRuleChip: { flexBasis: '47%', flexGrow: 1, flexDirection: 'row', justifyContent: 'space-between', borderRadius: APP_RADIUS.sm, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 8 },
  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  badgeTile: { flexBasis: '47%', flexGrow: 1, borderRadius: APP_RADIUS.md, borderWidth: 1, padding: 11 },
  badgeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  trackRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 10 },
  trackIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  trackTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
