import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Award,
  Binary,
  ChevronRight,
  Flame,
  GitCompare,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Target,
  TerminalSquare,
  User,
  Zap,
} from 'lucide-react-native';
import React, { useMemo } from 'react';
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
  GlassBackdrop,
  GlassCard,
  GlassPillButton,
  HeaderActionCluster,
  ModuleIcon,
  ProgressRing,
} from '@/components/ui/FrostedPrimitives';
import { INCIDENT_LABS, LAB_COUNT_BY_MODULE } from '@/data/incidentLabs';
import { getModuleById, MODULES } from '@/data/studyRepository';
import { triggerHaptic } from '@/services/haptics';
import { useAppStore } from '@/store/useAppStore';
import { APP_RADIUS } from '@/theme/appTheme';
import { useResponsiveLayout } from '@/theme/responsive';
import { FONTS, type FontTokens } from '@/theme/typography';
import { formatReadableDate } from '@/utils/date';

function pickDailyIncident(todayKey: string, completedIds: string[]) {
  const unsolved = INCIDENT_LABS.filter((l) => !completedIds.includes(l.id));
  const pool = unsolved.length > 0 ? unsolved : INCIDENT_LABS;
  const hash = todayKey.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return pool[hash % pool.length];
}

function DashboardContent() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const { theme, fonts, state, overall, moduleMetrics } = useAppStore();
  const styles = useMemo(() => makeStyles(fonts), [fonts]);

  const dockClearance = Math.max(10, insets.bottom + 8) + 64 + 18;
  const dailyPct = Math.min(100, Math.round((overall.todayTotal / Math.max(1, overall.dailyGoal)) * 100));
  const hasWeakItems = overall.cardsMissed > 0 || overall.mcqsFlagged > 0 || overall.reviewQueueTotal > 0;

  const dailyLab = useMemo(
    () => pickDailyIncident(overall.todayKey, state.completedLabIds),
    [overall.todayKey, state.completedLabIds]
  );
  const dailyLabMod = getModuleById(dailyLab.moduleId);
  const dailyLabSolved = state.completedLabIds.includes(dailyLab.id);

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
          {/* Large-Title Header */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.eyebrow, { color: theme.textSecondary }]}>
                {formatReadableDate()} · Z/OS STUDIO
              </Text>
              <Text style={[styles.heroTitle, { color: theme.textPrimary }]}>
                zPrep<Text style={{ color: theme.primary }}>.</Text>
              </Text>
            </View>
            <HeaderActionCluster
              actions={[
                {
                  key: 'search',
                  label: 'Search syllabus',
                  icon: <Search size={18} color={theme.textPrimary} />,
                  onPress: () => router.push({ pathname: '/modules', params: { focusSearch: '1' } }),
                },
                {
                  key: 'profile',
                  label: 'Profile and ranks',
                  icon: <User size={18} color={theme.textPrimary} />,
                  onPress: () => router.push('/profile'),
                },
                {
                  key: 'settings',
                  label: 'Settings',
                  icon: <Settings size={18} color={theme.textPrimary} />,
                  onPress: () => router.push('/settings'),
                },
              ]}
            />
          </View>

          {/* Rank / XP + 7-Day Heatmap Hero */}
          <GlassCard intensity="hero" padding={16} style={styles.heroCard}>
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                router.push('/profile');
              }}
              style={styles.rankRow}
            >
              <View style={[styles.rankBadge, { backgroundColor: theme.primarySoft }]}>
                <Award size={14} color={theme.primary} />
                <Text style={[styles.rankText, { color: theme.primary }]}>
                  LVL {overall.rank.level} · {overall.rank.title.toUpperCase()}
                </Text>
              </View>
              <Text style={[styles.xpText, { color: theme.textPrimary }]}>
                {overall.xp} <Text style={{ color: theme.textSecondary }}>/ {overall.rank.nextXp} XP ›</Text>
              </Text>
            </Pressable>

            <View style={[styles.barTrack, { backgroundColor: theme.glassFillInset, marginBottom: 14 }]}>
              <View style={[styles.barFill, { width: `${overall.rank.progressPct}%`, backgroundColor: theme.primary }]} />
            </View>

            <View style={styles.heroTop}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={[styles.heroHeadline, { color: theme.textPrimary }]}>
                  {overall.masteryPct >= 80
                    ? 'On-call architect pace'
                    : overall.todayTotal > 0
                      ? 'Momentum locked in'
                      : 'Ready for a 2-minute drill?'}
                </Text>
                <Text style={[styles.heroSub, { color: theme.textSecondary }]}>
                  {overall.labsCompleted}/{INCIDENT_LABS.length} incidents · {overall.cardsMastered}/{overall.cardsTotal} cards · {overall.notesRead}/{overall.notesTotal} guides
                </Text>

                {/* 7-Day Activity Dots */}
                <View style={styles.heatmapRow}>
                  {overall.last7Days.map((day) => {
                    const bg = day.metGoal
                      ? theme.success
                      : day.total > 0
                        ? theme.primary
                        : theme.glassFillInset;
                    return (
                      <View key={day.dateKey} style={styles.heatCol}>
                        <View
                          style={[
                            styles.heatDot,
                            {
                              backgroundColor: bg,
                              borderColor: day.isToday ? theme.textPrimary : 'transparent',
                              borderWidth: day.isToday ? 1.5 : 0,
                            },
                          ]}
                        >
                          {day.total > 0 ? (
                            <Text style={styles.heatNum}>{day.total > 99 ? '9+' : day.total}</Text>
                          ) : null}
                        </View>
                        <Text
                          style={[
                            styles.heatLbl,
                            { color: day.isToday ? theme.textPrimary : theme.textSecondary },
                          ]}
                        >
                          {day.label}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>

              <ProgressRing
                progress={overall.masteryPct}
                size={84}
                strokeWidth={8}
                color={theme.primary}
                trackColor={theme.glassFillInset}
              >
                <Text style={[styles.ringValue, { color: theme.textPrimary }]}>
                  {overall.masteryPct}%
                </Text>
                <Text style={[styles.ringCaption, { color: theme.textSecondary }]}>
                  DONE
                </Text>
              </ProgressRing>
            </View>

            {/* Quick Stats */}
            <View style={styles.statsStrip}>
              <View style={[styles.statTile, { backgroundColor: theme.glassFillInset, borderColor: theme.borderSubtle }]}>
                <Flame size={15} color={overall.streakDays > 0 ? theme.warning : theme.textMuted} />
                <Text style={[styles.statNum, { color: theme.textPrimary }]}>{overall.streakDays}d</Text>
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Streak</Text>
              </View>
              <View style={[styles.statTile, { backgroundColor: theme.glassFillInset, borderColor: theme.borderSubtle }]}>
                <Target size={15} color={theme.success} />
                <Text style={[styles.statNum, { color: theme.textPrimary }]}>
                  {overall.accuracyPct !== null ? `${overall.accuracyPct}%` : '—'}
                </Text>
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Accuracy</Text>
              </View>
              <View style={[styles.statTile, { backgroundColor: theme.glassFillInset, borderColor: theme.borderSubtle }]}>
                <Sparkles size={15} color={theme.primary} />
                <Text style={[styles.statNum, { color: theme.textPrimary }]}>
                  {overall.todayTotal}/{overall.dailyGoal}
                </Text>
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Goal ({dailyPct}%)</Text>
              </View>
            </View>

            <View style={styles.ctaRow}>
              <GlassPillButton
                label={overall.dailyMissionDoneToday ? 'Daily Sprint Done' : '5-Q Daily Sprint (+30)'}
                variant={overall.dailyMissionDoneToday ? 'success' : 'primary'}
                fullWidth
                icon={<Zap size={15} color="#FFFFFF" />}
                onPress={() => router.push({ pathname: '/quiz', params: { mode: 'sprint' } })}
              />
              <GlassPillButton
                label={hasWeakItems ? `Review (${overall.reviewQueueTotal})` : 'Cards'}
                variant="glass"
                onPress={() => router.push(hasWeakItems ? '/review' : '/cards')}
              />
            </View>
          </GlassCard>

          {/* Today's 2 AM On-Call Spotlight */}
          <Pressable
            onPress={() => {
              triggerHaptic('tick');
              router.push({ pathname: '/labs', params: { tab: 'incidents', lab: dailyLab.id } });
            }}
            style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.985 : 1 }], marginBottom: 14 })}
          >
            <GlassCard borderColor={dailyLabSolved ? theme.borderSuccess : theme.borderDanger} padding={15}>
              <View style={styles.caseTop}>
                <View style={[styles.caseIcon, { backgroundColor: dailyLabSolved ? theme.successSoft : theme.dangerSoft }]}>
                  <ShieldAlert size={19} color={dailyLabSolved ? theme.success : theme.danger} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.caseEyebrow, { color: dailyLabSolved ? theme.success : theme.danger }]}>
                    {dailyLabSolved ? 'CASE CLEARED · REPLAY' : `TODAY'S ${dailyLab.severity} · ${dailyLab.timeStamp}`} · {dailyLabMod.shortTitle}
                  </Text>
                  <Text style={[styles.caseTitle, { color: theme.textPrimary }]}>
                    {dailyLab.title}
                  </Text>
                </View>
                <View style={[styles.goBtn, { backgroundColor: dailyLabSolved ? theme.success : theme.danger }]}>
                  <ArrowRight size={15} color="#FFFFFF" />
                </View>
              </View>
              <Text style={[styles.caseDesc, { color: theme.textSecondary }]}>
                {dailyLab.brief}
              </Text>
            </GlassCard>
          </Pressable>

          {/* Interactive Workbench Shortcut Strip */}
          <View style={styles.toolStrip}>
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                router.push({ pathname: '/labs', params: { tab: 'workbench', tool: 'comp3' } });
              }}
              style={[styles.toolTile, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <Binary size={17} color={theme.primary} />
              <Text style={[styles.toolName, { color: theme.textPrimary }]}>COMP-3 Lab</Text>
              <Text style={[styles.toolSub, { color: theme.textSecondary }]}>Hex & bytes</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                router.push({ pathname: '/labs', params: { tab: 'workbench', tool: 'cond' } });
              }}
              style={[styles.toolTile, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <GitCompare size={17} color="#5856D6" />
              <Text style={[styles.toolName, { color: theme.textPrimary }]}>COND= Sim</Text>
              <Text style={[styles.toolSub, { color: theme.textSecondary }]}>Skip tester</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                router.push({ pathname: '/labs', params: { tab: 'decoder' } });
              }}
              style={[styles.toolTile, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <TerminalSquare size={17} color="#1B9A72" />
              <Text style={[styles.toolName, { color: theme.textPrimary }]}>Decoder</Text>
              <Text style={[styles.toolSub, { color: theme.textSecondary }]}>ABEND / SQL</Text>
            </Pressable>
          </View>

          {/* Weak / Missed Alert */}
          {overall.cardsMissed > 0 || overall.mcqsFlagged > 0 ? (
            <GlassCard borderColor={theme.borderDanger} padding={13} style={styles.weakCard}>
              <View style={styles.weakRow}>
                <View style={[styles.weakIconWrap, { backgroundColor: theme.dangerSoft }]}>
                  <RotateCcw size={16} color={theme.danger} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.weakTitle, { color: theme.textPrimary }]}>
                    {overall.cardsMissed + overall.mcqsFlagged} weak items queued
                  </Text>
                  <Text style={[styles.weakDesc, { color: theme.textSecondary }]}>
                    {overall.cardsMissed} cards · {overall.mcqsFlagged} flagged MCQs
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    triggerHaptic('tick');
                    router.push(
                      overall.cardsMissed >= overall.mcqsFlagged && overall.cardsMissed > 0
                        ? { pathname: '/cards', params: { mode: 'review' } }
                        : { pathname: '/quiz', params: { mode: 'review' } }
                    );
                  }}
                  style={[styles.weakBtn, { backgroundColor: theme.danger }]}
                >
                  <Text style={styles.weakBtnText}>Drill</Text>
                </Pressable>
              </View>
            </GlassCard>
          ) : null}

          {/* Modules Section */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
              7 Mastery Tracks
            </Text>
            <Text style={[styles.sectionMeta, { color: theme.textSecondary }]}>
              {overall.notesTotal + overall.cardsTotal + overall.mcqsTotal} ITEMS · {INCIDENT_LABS.length} LABS
            </Text>
          </View>

          <View style={styles.moduleList}>
            {MODULES.map((mod) => {
              const m = moduleMetrics[mod.id];
              const isGrouped = mod.id === 'schedulers' || mod.id === 'scm';
              const modLabCount = LAB_COUNT_BY_MODULE[mod.id] ?? 0;
              return (
                <Pressable
                  key={mod.id}
                  onPress={() => {
                    triggerHaptic('tick');
                    router.push({ pathname: '/modules', params: { module: mod.id } });
                  }}
                  style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.985 : 1 }] })}
                >
                  <GlassCard padding={15}>
                    <View style={styles.modTopRow}>
                      <View style={[styles.modIconBox, { backgroundColor: `${mod.accentTint}1A` }]}>
                        <ModuleIcon name={mod.iconName} color={mod.accentTint} size={20} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.modTitleLine}>
                          <Text style={[styles.modTitle, { color: theme.textPrimary }]}>
                            {mod.shortTitle}
                          </Text>
                          {m.dueTotal > 0 ? (
                            <View style={[styles.dueBadge, { backgroundColor: theme.dangerSoft }]}>
                              <Text style={[styles.dueBadgeText, { color: theme.danger }]}>
                                {m.dueTotal} DUE
                              </Text>
                            </View>
                          ) : m.masteryPct === 100 ? (
                            <View style={[styles.dueBadge, { backgroundColor: theme.successSoft }]}>
                              <Text style={[styles.dueBadgeText, { color: theme.success }]}>
                                MASTERED
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        <Text numberOfLines={1} style={[styles.modSubtitle, { color: theme.textSecondary }]}>
                          {mod.subtitle}
                        </Text>
                      </View>
                      <View style={styles.modPctCol}>
                        <Text style={[styles.modPct, { color: theme.textPrimary }]}>{m.masteryPct}%</Text>
                        <ChevronRight size={16} color={theme.textMuted} />
                      </View>
                    </View>

                    {isGrouped ? (
                      <View style={styles.subtopicPills}>
                        {mod.subtopics.map((st) => (
                          <View key={st} style={[styles.subtopicPill, { backgroundColor: theme.glassFillInset }]}>
                            <Text style={[styles.subtopicPillText, { color: theme.textSecondary }]}>{st}</Text>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    <View style={[styles.barTrack, { backgroundColor: theme.glassFillInset, marginTop: 11 }]}>
                      <View
                        style={[
                          styles.barFill,
                          { width: `${m.masteryPct}%`, backgroundColor: m.masteryPct === 100 ? theme.success : mod.accentTint },
                        ]}
                      />
                    </View>

                    <View style={styles.modMetaRow}>
                      <Text style={[styles.modMetaText, { color: theme.textSecondary }]}>
                        {m.notesTotal} guides · {m.cardsTotal} cards · {m.mcqsTotal} MCQs
                      </Text>
                      <Text style={[styles.modAccText, { color: m.accuracyPct !== null ? theme.primary : theme.textMuted }]}>
                        {m.accuracyPct !== null ? `${m.accuracyPct}% acc` : `${modLabCount} labs`}
                      </Text>
                    </View>
                  </GlassCard>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </GlassBackdrop>
  );
}

export default function HomeScreen() {
  return (
    <ScreenErrorBoundary screenName="Home">
      <DashboardContent />
    </ScreenErrorBoundary>
  );
}

function makeStyles(fonts: FontTokens = FONTS) {
  return StyleSheet.create({
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
    eyebrow: { fontFamily: fonts.monoBold, fontSize: 10, letterSpacing: 1.1, marginBottom: 2 },
    heroTitle: { fontFamily: fonts.display, fontSize: 34, letterSpacing: -1.2, lineHeight: 38 },
    heroCard: { marginBottom: 13 },
    rankRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    rankBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
    rankText: { fontFamily: fonts.monoBold, fontSize: 9.5, letterSpacing: 0.6 },
    xpText: { fontFamily: fonts.monoBold, fontSize: 11, fontVariant: ['tabular-nums'] },
    heroTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
    heroHeadline: { fontFamily: fonts.display, fontSize: 19.5, letterSpacing: -0.45, marginBottom: 3 },
    heroSub: { fontFamily: fonts.mono, fontSize: 10.5, fontVariant: ['tabular-nums'], marginBottom: 10 },
    heatmapRow: { flexDirection: 'row', gap: 6 },
    heatCol: { alignItems: 'center', gap: 3 },
    heatDot: { width: 22, height: 22, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
    heatNum: { fontFamily: fonts.monoBold, fontSize: 9, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
    heatLbl: { fontFamily: fonts.monoBold, fontSize: 8.5 },
    ringValue: { fontFamily: fonts.display, fontSize: 19, letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
    ringCaption: { fontFamily: fonts.monoBold, fontSize: 8.5, letterSpacing: 0.6 },
    statsStrip: { flexDirection: 'row', gap: 8, marginBottom: 13 },
    statTile: { flex: 1, borderRadius: APP_RADIUS.md, borderWidth: 1, paddingVertical: 9, paddingHorizontal: 6, alignItems: 'center', gap: 2 },
    statNum: { fontFamily: fonts.display, fontSize: 16.5, fontVariant: ['tabular-nums'], letterSpacing: -0.3 },
    statLabel: { fontFamily: fonts.mono, fontSize: 9, letterSpacing: 0.3, textTransform: 'uppercase' },
    barTrack: { height: 6, borderRadius: 999, overflow: 'hidden' },
    barFill: { height: '100%', borderRadius: 999 },
    ctaRow: { flexDirection: 'row', gap: 9 },
    caseTop: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 6 },
    caseIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    caseEyebrow: { fontFamily: fonts.monoBold, fontSize: 9, letterSpacing: 0.6, marginBottom: 1 },
    caseTitle: { fontFamily: fonts.display, fontSize: 16.5, letterSpacing: -0.3 },
    caseDesc: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18 },
    goBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    toolStrip: { flexDirection: 'row', gap: 9, marginBottom: 14 },
    toolTile: { flex: 1, borderRadius: APP_RADIUS.lg, borderWidth: 1, paddingVertical: 12, paddingHorizontal: 10, gap: 4, elevation: 2 },
    toolName: { fontFamily: fonts.semibold, fontSize: 12.5 },
    toolSub: { fontFamily: fonts.mono, fontSize: 9.5 },
    weakCard: { marginBottom: 16 },
    weakRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
    weakIconWrap: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
    weakTitle: { fontFamily: fonts.semibold, fontSize: 13.5 },
    weakDesc: { fontFamily: fonts.regular, fontSize: 12 },
    weakBtn: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
    weakBtnText: { fontFamily: fonts.semibold, fontSize: 12, color: '#FFFFFF' },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10, paddingHorizontal: 2 },
    sectionTitle: { fontFamily: fonts.display, fontSize: 21, letterSpacing: -0.5 },
    sectionMeta: { fontFamily: fonts.monoBold, fontSize: 9.5, letterSpacing: 0.6, fontVariant: ['tabular-nums'] },
    moduleList: { gap: 10 },
    modTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    modIconBox: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
    modTitleLine: { flexDirection: 'row', alignItems: 'center', gap: 7 },
    modTitle: { fontFamily: fonts.display, fontSize: 17, letterSpacing: -0.35 },
    dueBadge: { borderRadius: 999, paddingHorizontal: 7.5, paddingVertical: 2 },
    dueBadgeText: { fontFamily: fonts.monoBold, fontSize: 8.8, letterSpacing: 0.4 },
    modSubtitle: { fontFamily: fonts.regular, fontSize: 12.2, marginTop: 1 },
    modPctCol: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    modPct: { fontFamily: fonts.monoBold, fontSize: 12, fontVariant: ['tabular-nums'] },
    subtopicPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 9 },
    subtopicPill: { borderRadius: 999, paddingHorizontal: 8.5, paddingVertical: 3 },
    subtopicPillText: { fontFamily: fonts.mono, fontSize: 9.8 },
    modMetaRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 7 },
    modMetaText: { fontFamily: fonts.mono, fontSize: 10.2, fontVariant: ['tabular-nums'] },
    modAccText: { fontFamily: fonts.monoBold, fontSize: 10.2, fontVariant: ['tabular-nums'] },
  });
}
