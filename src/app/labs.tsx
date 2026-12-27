import { useLocalSearchParams } from 'expo-router';
import {
  AlertOctagon,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  ShieldAlert,
  Sparkles,
  Wrench,
  XCircle,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { CodeBlock } from '@/components/CodeBlock';
import { ScreenErrorBoundary } from '@/components/ScreenErrorBoundary';
import {
  CelebrationBurst,
  GlassBackdrop,
  GlassCard,
  GlassIconButton,
  GlassPillButton,
  GlassSegmentedControl,
  ModuleIcon,
} from '@/components/ui/FrostedPrimitives';
import { Comp3Calculator, ErrorCodeDecoder, JclCondSimulator } from '@/components/WorkbenchTools';
import { INCIDENT_LABS, type IncidentLab } from '@/data/incidentLabs';
import { getModuleById, MODULES, isValidModuleId } from '@/data/studyRepository';
import { triggerHaptic } from '@/services/haptics';
import { playSound } from '@/services/soundEffects';
import { useAppStore } from '@/store/useAppStore';
import { APP_RADIUS } from '@/theme/appTheme';
import { useResponsiveLayout } from '@/theme/responsive';
import { scaleFont } from '@/theme/typography';
import type { ModuleId } from '@/types/app';
import { XP_REWARDS } from '@/utils/spacedReview';

type LabsTab = 'incidents' | 'workbench' | 'decoder';

function LabsContent() {
  const params = useLocalSearchParams<{ tab?: string; lab?: string; module?: string; tool?: string; q?: string }>();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const { theme, fonts, state, completeLab } = useAppStore();

  const [tab, setTab] = useState<LabsTab>(() =>
    params.tab === 'workbench' || params.tab === 'decoder' ? params.tab : 'incidents'
  );
  const [modFilter, setModFilter] = useState<ModuleId | 'all'>(() =>
    isValidModuleId(params.module) ? params.module : 'all'
  );
  const [activeLabId, setActiveLabId] = useState<string | null>(params.lab ?? null);
  const [focusTool, setFocusTool] = useState<'comp3' | 'cond'>(
    params.tool === 'cond' ? 'cond' : 'comp3'
  );

  useEffect(() => {
    if (params.tab === 'incidents' || params.tab === 'workbench' || params.tab === 'decoder') {
      setTab(params.tab);
    }
    if (params.tool === 'cond' || params.tool === 'comp3') {
      setFocusTool(params.tool);
    }
    if (params.lab) {
      setTab('incidents');
      setActiveLabId(params.lab);
    }
    if (isValidModuleId(params.module)) {
      setModFilter(params.module);
    }
  }, [params.lab, params.module, params.tab, params.tool]);

  const activeLab = useMemo(
    () => INCIDENT_LABS.find((l) => l.id === activeLabId) ?? null,
    [activeLabId]
  );

  const filteredLabs = useMemo(
    () => (modFilter === 'all' ? INCIDENT_LABS : INCIDENT_LABS.filter((l) => l.moduleId === modFilter)),
    [modFilter]
  );

  const dockClearance = Math.max(10, insets.bottom + 8) + 64 + 18;

  const renderLabRow = useCallback(
    ({ item: lab }: { item: IncidentLab }) => {
      const mod = getModuleById(lab.moduleId);
      const solved = state.completedLabIds.includes(lab.id);
      return (
        <Pressable
          onPress={() => {
            triggerHaptic('tick');
            setActiveLabId(lab.id);
          }}
        >
          <GlassCard
            padding={15}
            borderColor={solved ? theme.borderSuccess : theme.border}
            style={{ marginBottom: 10 }}
          >
            <View style={styles.labTop}>
              <View style={[styles.labIconBox, { backgroundColor: `${mod.accentTint}1C` }]}>
                <ModuleIcon name={mod.iconName} color={mod.accentTint} size={18} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.badgeLine}>
                  <View style={[styles.pill, { backgroundColor: lab.severity === 'SEV-1' ? theme.dangerSoft : theme.warningSoft }]}>
                    <Text style={[styles.pillTxt, { color: lab.severity === 'SEV-1' ? theme.danger : theme.warning, fontFamily: fonts.monoBold }]}>
                      {lab.severity}
                    </Text>
                  </View>
                  <View style={[styles.pill, { backgroundColor: theme.glassFillInset }]}>
                    <Text style={[styles.pillTxt, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
                      {lab.level === 'senior' ? '4–6 YR' : lab.level === 'mid' ? '1–3 YR' : 'STARTER'}
                    </Text>
                  </View>
                  <View style={styles.timeInline}>
                    <Clock size={10} color={theme.textMuted} />
                    <Text style={{ color: theme.textSecondary, fontFamily: fonts.mono, fontSize: 10 }}>
                      {lab.timeStamp}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.labTitle, { color: theme.textPrimary, fontFamily: fonts.display }]}>
                  {lab.title}
                </Text>
              </View>
              {solved ? (
                <CheckCircle2 size={20} color={theme.success} />
              ) : (
                <ChevronRight size={18} color={theme.textMuted} />
              )}
            </View>
            <Text style={[styles.labBrief, { color: theme.textSecondary, fontFamily: fonts.regular }]}>
              {lab.brief}
            </Text>
          </GlassCard>
        </Pressable>
      );
    },
    [fonts.display, fonts.mono, fonts.monoBold, fonts.regular, state.completedLabIds, theme]
  );

  if (activeLab) {
    return (
      <IncidentPlayer
        key={activeLab.id}
        lab={activeLab}
        onBack={() => setActiveLabId(null)}
        onSolved={() => completeLab(activeLab.id)}
      />
    );
  }

  const labsHeader = (
    <View>
      <Text style={[styles.eyebrow, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
        HANDS-ON STUDIO · {state.completedLabIds.length}/{INCIDENT_LABS.length} CASES SOLVED
      </Text>
      <Text style={[styles.screenTitle, { color: theme.textPrimary, fontFamily: fonts.display }]}>
        Labs<Text style={{ color: theme.primary }}>.</Text>
      </Text>

      <GlassSegmentedControl<LabsTab>
        value={tab}
        onChange={setTab}
        options={[
          { key: 'incidents', label: 'Incidents', badge: INCIDENT_LABS.length - state.completedLabIds.length },
          { key: 'workbench', label: 'Workbench' },
          { key: 'decoder', label: 'Decoder' },
        ]}
        style={{ marginBottom: 14 }}
      />

      {tab === 'incidents' ? (
        <>
          <GlassCard intensity="hero" padding={14} style={{ marginBottom: 12 }}>
            <View style={styles.introRow}>
              <View style={[styles.introIcon, { backgroundColor: theme.dangerSoft }]}>
                <ShieldAlert size={19} color={theme.danger} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.introTitle, { color: theme.textPrimary, fontFamily: fonts.display }]}>
                  2 AM On-Call Incident Simulator
                </Text>
                <Text style={[styles.introSub, { color: theme.textSecondary, fontFamily: fonts.regular }]}>
                  Tap the failing line inside real JCL, COBOL, Db2, SQL, MQ, API, CA 7/Control-M & SCM logs, then pick the safe prod fix (+{XP_REWARDS.labComplete} XP).
                </Text>
              </View>
            </View>
          </GlassCard>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRail}>
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                setModFilter('all');
              }}
              style={[
                styles.modChip,
                {
                  backgroundColor: modFilter === 'all' ? theme.primary : theme.glassFillStrong,
                  borderColor: modFilter === 'all' ? theme.primary : theme.border,
                },
              ]}
            >
              <Text style={{ color: modFilter === 'all' ? '#FFFFFF' : theme.textSecondary, fontFamily: fonts.semibold, fontSize: 12 }}>
                All ({INCIDENT_LABS.length})
              </Text>
            </Pressable>
            {MODULES.map((m) => {
              const active = modFilter === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => {
                    triggerHaptic('tick');
                    setModFilter(m.id);
                  }}
                  style={[
                    styles.modChip,
                    {
                      backgroundColor: active ? theme.primary : theme.glassFillStrong,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : theme.textPrimary, fontFamily: fonts.semibold, fontSize: 12 }}>
                    {m.shortTitle}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </>
      ) : null}

      {tab === 'workbench' ? (
        focusTool === 'cond' ? (
          <>
            <JclCondSimulator />
            <Comp3Calculator />
          </>
        ) : (
          <>
            <Comp3Calculator />
            <JclCondSimulator />
          </>
        )
      ) : null}

      {tab === 'decoder' ? (
        <ErrorCodeDecoder initialQuery={params.q ?? ''} />
      ) : null}
    </View>
  );

  return (
    <GlassBackdrop>
      <View style={{ flex: 1, alignItems: 'center' }}>
        <FlatList
          data={tab === 'incidents' ? filteredLabs : []}
          renderItem={renderLabRow}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={labsHeader}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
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

function IncidentPlayer({
  lab,
  onBack,
  onSolved,
}: {
  lab: IncidentLab;
  onBack: () => void;
  onSolved: () => boolean;
}) {
  const insets = useSafeAreaInsets();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const { theme, fonts, fontScale } = useAppStore();
  const s = (n: number) => scaleFont(n, fontScale);
  const mod = getModuleById(lab.moduleId);

  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [lineFound, setLineFound] = useState(false);
  const [wrongLineTries, setWrongLineTries] = useState(0);
  const [chosenFixIdx, setChosenFixIdx] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  const [xpAwarded, setXpAwarded] = useState<number | null>(null);
  const [burstKey, setBurstKey] = useState(0);

  const handleTapLine = (ln: number) => {
    if (lineFound) return;
    setSelectedLine(ln);
    if (ln === lab.suspectLine) {
      triggerHaptic('success');
      playSound('correct');
      setLineFound(true);
    } else {
      triggerHaptic('warning');
      playSound('wrong');
      setWrongLineTries((c) => c + 1);
    }
  };

  const handleChooseFix = (idx: number) => {
    setChosenFixIdx(idx);
    const opt = lab.options[idx];
    if (opt.isCorrect) {
      const isFirst = onSolved();
      setXpAwarded(isFirst ? XP_REWARDS.labComplete : XP_REWARDS.labReplay);
      setSolved(true);
      setBurstKey((k) => k + 1);
      triggerHaptic('celebrate');
      playSound('complete');
    } else {
      triggerHaptic('warning');
      playSound('wrong');
    }
  };

  const dockClearance = Math.max(10, insets.bottom + 8) + 64 + 34;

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
          <View style={styles.playerHeader}>
            <GlassIconButton
              icon={<ArrowLeft size={19} color={theme.textPrimary} />}
              accessibilityLabel="Back to incidents"
              onPress={onBack}
            />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.eyebrow, { color: theme.danger, fontFamily: fonts.monoBold }]}>
                {lab.severity} · {lab.timeStamp} · {mod.shortTitle}
              </Text>
              <Text style={[styles.playerTitle, { color: theme.textPrimary, fontFamily: fonts.display }]}>
                {lab.title}
              </Text>
            </View>
          </View>

          <GlassCard padding={15} style={{ marginBottom: 14 }}>
            <Text style={[styles.labBrief, { color: theme.textPrimary, fontFamily: fonts.regular, fontSize: s(13), lineHeight: s(19) }]}>
              {lab.brief}
            </Text>
          </GlassCard>

          {/* Step 1: Tap Suspect Line */}
          <View style={styles.stepHeader}>
            <AlertOctagon size={15} color={lineFound ? theme.success : theme.primary} />
            <Text style={[styles.stepHeading, { color: theme.textPrimary, fontFamily: fonts.semibold }]}>
              Step 1 · {lab.suspectPrompt}
            </Text>
          </View>

          <CodeBlock
            label={lab.artifactLabel}
            code={lab.code}
            lang={lab.lang}
            interactiveLines={!lineFound}
            selectedLine={selectedLine}
            highlightLine={lineFound ? lab.suspectLine : undefined}
            tone={lineFound ? 'good' : 'default'}
            onSelectLine={handleTapLine}
          />

          {!lineFound && wrongLineTries > 0 ? (
            <View style={[styles.hintCard, { backgroundColor: theme.warningSoft, borderColor: theme.border }]}>
              <Text style={{ color: theme.warning, fontFamily: fonts.monoBold, fontSize: 10, marginBottom: 2 }}>
                NOT LINE {selectedLine} · HINT
              </Text>
              <Text style={{ color: theme.textPrimary, fontFamily: fonts.regular, fontSize: s(12.5), lineHeight: s(18) }}>
                {lab.suspectHint}
              </Text>
            </View>
          ) : null}

          {lineFound ? (
            <View style={[styles.hintCard, { backgroundColor: theme.successSoft, borderColor: theme.borderSuccess }]}>
              <Text style={{ color: theme.success, fontFamily: fonts.bold, fontSize: 13, marginBottom: 2 }}>
                Bullseye — Line {lab.suspectLine} spotted!
              </Text>
              <Text style={{ color: theme.textPrimary, fontFamily: fonts.regular, fontSize: s(12.8), lineHeight: s(18.5) }}>
                {lab.suspectExplain}
              </Text>
            </View>
          ) : null}

          {/* Step 2: Pick Production Fix */}
          {lineFound ? (
            <View style={{ marginTop: 18 }}>
              <View style={styles.stepHeader}>
                <Wrench size={15} color={solved ? theme.success : theme.primary} />
                <Text style={[styles.stepHeading, { color: theme.textPrimary, fontFamily: fonts.semibold }]}>
                  Step 2 · {lab.fixPrompt}
                </Text>
              </View>

              <View style={{ gap: 10 }}>
                {lab.options.map((opt, idx) => {
                  const isPicked = chosenFixIdx === idx;
                  const tintBg = isPicked
                    ? opt.isCorrect
                      ? theme.successSoft
                      : theme.dangerSoft
                    : 'transparent';
                  const borderColor = isPicked
                    ? opt.isCorrect
                      ? theme.borderSuccess
                      : theme.borderDanger
                    : theme.border;
                  return (
                    <Pressable
                      key={idx}
                      disabled={solved}
                      onPress={() => handleChooseFix(idx)}
                      style={[
                        styles.optCard,
                        {
                          backgroundColor: theme.card,
                          borderColor,
                        },
                      ]}
                    >
                      {isPicked ? (
                        <View
                          pointerEvents="none"
                          style={[StyleSheet.absoluteFill, { backgroundColor: tintBg }]}
                        />
                      ) : null}
                      <View style={styles.optRow}>
                        {isPicked ? (
                          opt.isCorrect ? (
                            <CheckCircle2 size={18} color={theme.success} />
                          ) : (
                            <XCircle size={18} color={theme.danger} />
                          )
                        ) : null}
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: theme.textPrimary, fontFamily: fonts.semibold, fontSize: s(14) }}>
                            {opt.label}
                          </Text>
                          <Text style={{ color: theme.textSecondary, fontFamily: fonts.regular, fontSize: s(12.2), marginTop: 2 }}>
                            {opt.detail}
                          </Text>
                          {isPicked ? (
                            <Text
                              style={{
                                color: opt.isCorrect ? theme.success : theme.danger,
                                fontFamily: fonts.medium,
                                fontSize: s(12.2),
                                lineHeight: s(17.5),
                                marginTop: 6,
                              }}
                            >
                              {opt.feedback}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Post-Mortem Reward Card */}
          {solved ? (
            <GlassCard intensity="hero" borderColor={theme.borderSuccess} padding={16} style={{ marginTop: 18 }}>
              <View style={styles.rewardTop}>
                <Sparkles size={18} color={theme.success} />
                <Text style={{ color: theme.success, fontFamily: fonts.display, fontSize: 19, flex: 1 }}>
                  Incident Resolved · +{xpAwarded} XP
                </Text>
                <View style={styles.burstAnchor}>
                  <CelebrationBurst triggerKey={burstKey} color={theme.success} size={52} />
                </View>
              </View>
              <View style={{ marginVertical: 10 }}>
                <CodeBlock
                  label={lab.fixSnippetLabel}
                  code={lab.fixSnippet}
                  lang={lab.lang}
                  tone="good"
                  compact
                  showLineNumbers={false}
                />
              </View>
              <Text style={{ color: theme.textPrimary, fontFamily: fonts.medium, fontSize: s(12.8), lineHeight: s(18.5), marginBottom: 14 }}>
                Post-Mortem: {lab.postMortem}
              </Text>
              <GlassPillButton label="Back to All Incidents" onPress={onBack} />
            </GlassCard>
          ) : null}
        </View>
      </ScrollView>
    </GlassBackdrop>
  );
}

export default function LabsScreen() {
  return (
    <ScreenErrorBoundary screenName="Labs">
      <LabsContent />
    </ScreenErrorBoundary>
  );
}

const styles = StyleSheet.create({
  eyebrow: { fontSize: 10.2, letterSpacing: 1.0, marginBottom: 2 },
  screenTitle: { fontSize: 32, letterSpacing: -1.1, lineHeight: 36, marginBottom: 14 },
  introRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  introIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  introTitle: { fontSize: 16.5, marginBottom: 2 },
  introSub: { fontSize: 12.3, lineHeight: 17.5 },
  chipRail: { gap: 7, paddingBottom: 12 },
  modChip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 7 },
  labTop: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 8 },
  labIconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  badgeLine: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  pill: { borderRadius: 999, paddingHorizontal: 7.5, paddingVertical: 2 },
  pillTxt: { fontSize: 8.8, letterSpacing: 0.4 },
  timeInline: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  labTitle: { fontSize: 16.5, letterSpacing: -0.3 },
  labBrief: { fontSize: 13, lineHeight: 19 },
  playerHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  playerTitle: { fontSize: 22, letterSpacing: -0.5, lineHeight: 26 },
  stepHeader: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 9 },
  stepHeading: { fontSize: 14, flex: 1 },
  hintCard: {
    marginTop: 10,
    borderRadius: APP_RADIUS.md,
    borderWidth: 1,
    padding: 12,
  },
  optCard: {
    borderRadius: APP_RADIUS.lg,
    borderWidth: 1,
    padding: 14,
    overflow: 'hidden',
  },
  optRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  rewardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  burstAnchor: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', position: 'relative' },
});
