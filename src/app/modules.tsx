import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertTriangle,
  Bookmark,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flag,
  FlaskConical,
  Layers,
  Play,
  Search,
  Sparkles,
  X,
} from 'lucide-react-native';
import React, { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BeforeAfterDiff } from '@/components/CodeBlock';
import { QuickNoteCard } from '@/components/QuickNoteCard';
import { ScreenErrorBoundary } from '@/components/ScreenErrorBoundary';
import {
  GlassBackdrop,
  GlassCard,
  GlassPillButton,
  GlassSegmentedControl,
  ModuleIcon,
} from '@/components/ui/FrostedPrimitives';
import { MODULE_FIELD_GUIDES } from '@/data/fieldGuides';
import { INCIDENT_LABS, LAB_COUNT_BY_MODULE } from '@/data/incidentLabs';
import {
  MODULES,
  getFlashcardsForModule,
  getMcqsForModule,
  getModuleById,
  getNotesForModule,
  isValidModuleId,
  searchFlashcards,
  searchMcqs,
  searchNotes,
} from '@/data/studyRepository';
import { triggerHaptic } from '@/services/haptics';
import { useAppStore } from '@/store/useAppStore';
import { APP_RADIUS } from '@/theme/appTheme';
import { useResponsiveLayout } from '@/theme/responsive';
import { FONTS, scaleFont, type FontTokens } from '@/theme/typography';
import type { Flashcard, McqQuestion, ModuleId, QuickNote } from '@/types/app';

type ExplorerTab = 'notes' | 'cards' | 'mcqs';

const CardPreviewRow = memo(function CardPreviewRow({ card }: { card: Flashcard }) {
  const { theme, fonts, fontScale, state, toggleCardBookmark } = useAppStore();
  const cp = state.cardProgress[card.id];
  const mod = getModuleById(card.moduleId);

  return (
    <GlassCard padding={14} style={{ marginBottom: 10 }}>
      <View style={rowStyles.previewTop}>
        <View style={rowStyles.badgeGroup}>
          <View style={[rowStyles.tagPill, { backgroundColor: `${mod.accentTint}1C` }]}>
            <Text style={[rowStyles.tagPillText, { color: mod.accentTint, fontFamily: fonts.monoBold }]}>
              {mod.shortTitle} · {card.tag}
            </Text>
          </View>
          {cp?.status === 'mastered' ? (
            <View style={[rowStyles.tagPill, { backgroundColor: theme.successSoft }]}>
              <CheckCircle2 size={10} color={theme.success} />
              <Text style={[rowStyles.tagPillText, { color: theme.success, fontFamily: fonts.monoBold }]}>
                MASTERED
              </Text>
            </View>
          ) : cp?.needsReview ? (
            <View style={[rowStyles.tagPill, { backgroundColor: theme.dangerSoft }]}>
              <Text style={[rowStyles.tagPillText, { color: theme.danger, fontFamily: fonts.monoBold }]}>
                REVIEW
              </Text>
            </View>
          ) : null}
        </View>
        <Pressable
          hitSlop={8}
          onPress={() => {
            triggerHaptic(cp?.bookmarked ? 'toggleOff' : 'toggleOn');
            toggleCardBookmark(card.id);
          }}
        >
          <Bookmark
            size={16}
            color={cp?.bookmarked ? theme.primary : theme.textMuted}
            fill={cp?.bookmarked ? theme.primary : 'none'}
          />
        </Pressable>
      </View>
      <Text style={[rowStyles.previewQ, { color: theme.textPrimary, fontFamily: fonts.semibold, fontSize: scaleFont(14.5, fontScale), lineHeight: scaleFont(20, fontScale) }]}>
        {card.front}
      </Text>
      <Text style={[rowStyles.previewA, { color: theme.textSecondary, fontFamily: fonts.regular, fontSize: scaleFont(13, fontScale), lineHeight: scaleFont(18.5, fontScale) }]}>
        {card.back}
      </Text>
    </GlassCard>
  );
});

const McqPreviewRow = memo(function McqPreviewRow({ q }: { q: McqQuestion }) {
  const router = useRouter();
  const { theme, fonts, fontScale, state, toggleMcqBookmark } = useAppStore();
  const qp = state.mcqProgress[q.id];
  const mod = getModuleById(q.moduleId);

  return (
    <Pressable
      onPress={() => {
        triggerHaptic('tick');
        router.push({ pathname: '/quiz', params: { mode: 'single', qid: q.id, module: q.moduleId } });
      }}
    >
      <GlassCard padding={14} style={{ marginBottom: 10 }}>
        <View style={rowStyles.previewTop}>
          <View style={rowStyles.badgeGroup}>
            <View style={[rowStyles.tagPill, { backgroundColor: `${mod.accentTint}1C` }]}>
              <Text style={[rowStyles.tagPillText, { color: mod.accentTint, fontFamily: fonts.monoBold }]}>
                {mod.shortTitle} · {q.subtopic}
              </Text>
            </View>
            {qp?.flaggedForReview ? (
              <View style={[rowStyles.tagPill, { backgroundColor: theme.dangerSoft }]}>
                <Flag size={10} color={theme.danger} />
                <Text style={[rowStyles.tagPillText, { color: theme.danger, fontFamily: fonts.monoBold }]}>
                  FLAGGED
                </Text>
              </View>
            ) : qp && qp.correctCount > 0 ? (
              <View style={[rowStyles.tagPill, { backgroundColor: theme.successSoft }]}>
                <CheckCircle2 size={10} color={theme.success} />
                <Text style={[rowStyles.tagPillText, { color: theme.success, fontFamily: fonts.monoBold }]}>
                  PASSED
                </Text>
              </View>
            ) : null}
          </View>
          <Pressable
            hitSlop={8}
            onPress={() => {
              triggerHaptic(qp?.bookmarked ? 'toggleOff' : 'toggleOn');
              toggleMcqBookmark(q.id);
            }}
          >
            <Bookmark
              size={16}
              color={qp?.bookmarked ? theme.primary : theme.textMuted}
              fill={qp?.bookmarked ? theme.primary : 'none'}
            />
          </Pressable>
        </View>
        <Text style={[rowStyles.previewQ, { color: theme.textPrimary, fontFamily: fonts.semibold, fontSize: scaleFont(14.5, fontScale), lineHeight: scaleFont(20, fontScale) }]}>
          {q.question}
        </Text>
        <Text style={[rowStyles.tapPractice, { color: theme.primary, fontFamily: fonts.semibold }]}>
          Tap to practice →
        </Text>
      </GlassCard>
    </Pressable>
  );
});

type ListEntry =
  | { kind: 'note'; item: QuickNote; index: number }
  | { kind: 'card'; item: Flashcard }
  | { kind: 'mcq'; item: McqQuestion };

function ModulesContent() {
  const router = useRouter();
  const params = useLocalSearchParams<{ module?: string; tab?: string; focusSearch?: string }>();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const { theme, fonts } = useAppStore();
  const styles = useMemo(() => makeStyles(fonts), [fonts]);

  const [selectedModule, setSelectedModule] = useState<ModuleId | 'all'>(() =>
    isValidModuleId(params.module) ? params.module : 'jcl'
  );
  const [selectedSubtopic, setSelectedSubtopic] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<ExplorerTab>(() =>
    params.tab === 'cards' || params.tab === 'mcqs' ? params.tab : 'notes'
  );
  const [query, setQuery] = useState('');
  const [guideExpanded, setGuideExpanded] = useState(false);
  const searchRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (isValidModuleId(params.module)) {
      setSelectedModule(params.module);
      setSelectedSubtopic('all');
    } else if (params.module === 'all') {
      setSelectedModule('all');
      setSelectedSubtopic('all');
    }
    if (params.tab === 'notes' || params.tab === 'cards' || params.tab === 'mcqs') {
      setActiveTab(params.tab);
    }
    if (params.focusSearch === '1') {
      setTimeout(() => searchRef.current?.focus(), 200);
    }
  }, [params.focusSearch, params.module, params.tab]);

  const activeModMeta = selectedModule !== 'all' ? getModuleById(selectedModule) : null;
  const fieldGuide = selectedModule !== 'all' ? MODULE_FIELD_GUIDES[selectedModule] : null;
  const activeModLabCount =
    selectedModule !== 'all' ? LAB_COUNT_BY_MODULE[selectedModule] : INCIDENT_LABS.length;

  const filteredNotes = useMemo(() => {
    const base = getNotesForModule(selectedModule);
    const sub = selectedSubtopic !== 'all' ? base.filter((n) => n.subtopic === selectedSubtopic) : base;
    return searchNotes(sub, query);
  }, [query, selectedModule, selectedSubtopic]);

  const filteredCards = useMemo(() => {
    const base = getFlashcardsForModule(selectedModule);
    const sub = selectedSubtopic !== 'all' ? base.filter((c) => c.subtopic === selectedSubtopic) : base;
    return searchFlashcards(sub, query);
  }, [query, selectedModule, selectedSubtopic]);

  const filteredMcqs = useMemo(() => {
    const base = getMcqsForModule(selectedModule);
    const sub = selectedSubtopic !== 'all' ? base.filter((q) => q.subtopic === selectedSubtopic) : base;
    return searchMcqs(sub, query);
  }, [query, selectedModule, selectedSubtopic]);

  const listData = useMemo<ListEntry[]>(() => {
    if (activeTab === 'notes') {
      return filteredNotes.map((item, index) => ({ kind: 'note', item, index }));
    }
    if (activeTab === 'cards') {
      return filteredCards.map((item) => ({ kind: 'card', item }));
    }
    return filteredMcqs.map((item) => ({ kind: 'mcq', item }));
  }, [activeTab, filteredCards, filteredMcqs, filteredNotes]);

  const renderItem = useCallback(
    ({ item }: { item: ListEntry }) => {
      if (item.kind === 'note') {
        return (
          <QuickNoteCard
            note={item.item}
            defaultExpanded={item.index === 0 && selectedModule !== 'all'}
            showModuleBadge={selectedModule === 'all'}
          />
        );
      }
      if (item.kind === 'card') {
        return <CardPreviewRow card={item.item} />;
      }
      return <McqPreviewRow q={item.item} />;
    },
    [selectedModule]
  );

  const keyExtractor = useCallback((entry: ListEntry) => `${entry.kind}-${entry.item.id}`, []);

  const dockClearance = Math.max(10, insets.bottom + 8) + 64 + 18;

  const headerElement = (
    <View>
      <Text style={[styles.eyebrow, { color: theme.textSecondary }]}>
        INTERACTIVE FIELD GUIDES · OFFLINE
      </Text>
      <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
        Learn<Text style={{ color: theme.primary }}>.</Text>
      </Text>

      {/* Search */}
      <View style={[styles.searchBox, { backgroundColor: theme.glassFillStrong, borderColor: theme.border }]}>
        <Search size={17} color={theme.textMuted} />
        <TextInput
          ref={searchRef}
          value={query}
          onChangeText={setQuery}
          placeholder="Search JCL, COBOL, DB2, SQL, ABENDs, CA 7..."
          placeholderTextColor={theme.textMuted}
          style={[styles.searchInput, { color: theme.textPrimary }]}
          autoCorrect={false}
          autoCapitalize="none"
        />
        {query.length > 0 ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10}>
            <X size={16} color={theme.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {/* Module Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRail}>
        <Pressable
          onPress={() => {
            triggerHaptic('tick');
            setSelectedModule('all');
            setSelectedSubtopic('all');
          }}
          style={[
            styles.modChip,
            {
              backgroundColor: selectedModule === 'all' ? theme.primary : theme.glassFillStrong,
              borderColor: selectedModule === 'all' ? theme.primary : theme.border,
            },
          ]}
        >
          <Text style={[styles.modChipText, { color: selectedModule === 'all' ? '#FFFFFF' : theme.textSecondary }]}>
            All ({MODULES.length})
          </Text>
        </Pressable>

        {MODULES.map((m) => {
          const active = selectedModule === m.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => {
                triggerHaptic('tick');
                setSelectedModule(m.id);
                setSelectedSubtopic('all');
                setGuideExpanded(false);
              }}
              style={[
                styles.modChip,
                {
                  backgroundColor: active ? theme.primary : theme.glassFillStrong,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}
            >
              <ModuleIcon name={m.iconName} size={13} color={active ? '#FFFFFF' : m.accentTint} />
              <Text style={[styles.modChipText, { color: active ? '#FFFFFF' : theme.textPrimary }]}>
                {m.shortTitle}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Compact Module Field Guide Hero (heavy extras collapsed for faster scanning) */}
      {activeModMeta && fieldGuide && query.trim() === '' ? (
        <GlassCard intensity="hero" padding={14} borderColor={`${activeModMeta.accentTint}44`} style={styles.guideCard}>
          <View style={styles.modBannerTop}>
            <View style={[styles.modIconWrap, { backgroundColor: `${activeModMeta.accentTint}1C` }]}>
              <ModuleIcon name={activeModMeta.iconName} color={activeModMeta.accentTint} size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.modBannerTitle, { color: theme.textPrimary }]}>
                {activeModMeta.title}
              </Text>
              <Text style={[styles.modTagline, { color: activeModMeta.accentTint }]}>
                {fieldGuide.tagline}
              </Text>
            </View>
          </View>

          <View style={[styles.calloutBox, { backgroundColor: theme.primarySoft, borderColor: theme.borderAccent, marginBottom: 10 }]}>
            <Brain size={14} color={theme.primary} style={{ marginTop: 1 }} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.calloutLbl, { color: theme.primary }]}>MENTAL MODEL</Text>
              <Text style={[styles.calloutTxt, { color: theme.textPrimary }]}>
                {fieldGuide.mentalModel}
              </Text>
            </View>
          </View>

          <View style={styles.guideActionRow}>
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                setGuideExpanded((v) => !v);
              }}
              style={[
                styles.guideToggleBtn,
                { backgroundColor: theme.glassFillInset, borderColor: theme.borderSubtle },
              ]}
            >
              <Text style={[styles.guideToggleText, { color: theme.textPrimary }]}>
                {guideExpanded ? 'Hide deep dive' : 'Diff · War story · Trap'}
              </Text>
              {guideExpanded ? (
                <ChevronUp size={14} color={theme.textSecondary} />
              ) : (
                <ChevronDown size={14} color={theme.textSecondary} />
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                router.push({ pathname: '/labs', params: { tab: 'incidents', module: activeModMeta.id } });
              }}
              style={[
                styles.guideToggleBtn,
                { backgroundColor: theme.primarySoft, borderColor: theme.borderAccent },
              ]}
            >
              <FlaskConical size={13} color={theme.primary} />
              <Text style={[styles.guideToggleText, { color: theme.primary }]}>
                Labs ({activeModLabCount})
              </Text>
            </Pressable>
          </View>

          {guideExpanded ? (
            <View style={{ marginTop: 12 }}>
              <BeforeAfterDiff
                title={fieldGuide.diff.title}
                badLabel={fieldGuide.diff.badLabel}
                badCode={fieldGuide.diff.badCode}
                goodLabel={fieldGuide.diff.goodLabel}
                goodCode={fieldGuide.diff.goodCode}
                why={fieldGuide.diff.why}
                lang={fieldGuide.diff.lang}
              />

              <View style={[styles.calloutBox, { backgroundColor: theme.dangerSoft, borderColor: theme.borderDanger, marginTop: 12, marginBottom: 0 }]}>
                <AlertTriangle size={14} color={theme.danger} style={{ marginTop: 1 }} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.calloutLbl, { color: theme.danger }]}>{fieldGuide.warStoryTitle.toUpperCase()}</Text>
                  <Text style={[styles.calloutTxt, { color: theme.textPrimary }]}>
                    {fieldGuide.warStory}
                  </Text>
                </View>
              </View>

              <View style={[styles.calloutBox, { backgroundColor: theme.warningSoft, borderColor: theme.border, marginTop: 8, marginBottom: 0 }]}>
                <Sparkles size={14} color={theme.warning} style={{ marginTop: 1 }} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.calloutLbl, { color: theme.warning }]}>INTERVIEW TRAP</Text>
                  <Text style={[styles.calloutTxt, { color: theme.textPrimary }]}>
                    {fieldGuide.interviewTrap}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}
        </GlassCard>
      ) : null}

      <GlassSegmentedControl<ExplorerTab>
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { key: 'notes', label: 'Guides', badge: filteredNotes.length },
          { key: 'cards', label: 'Cards', badge: filteredCards.length },
          { key: 'mcqs', label: 'MCQs', badge: filteredMcqs.length },
        ]}
        style={{ marginBottom: 12 }}
      />

      {/* Subtopic Filter Chips (no level filters) */}
      {activeModMeta ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subChipRow}>
          <Pressable
            onPress={() => {
              triggerHaptic('tick');
              setSelectedSubtopic('all');
            }}
            style={[
              styles.subChip,
              {
                backgroundColor: selectedSubtopic === 'all' ? theme.primarySoft : theme.glassFillInset,
                borderColor: selectedSubtopic === 'all' ? theme.borderAccent : theme.borderSubtle,
              },
            ]}
          >
            <Text style={[styles.subChipText, { color: selectedSubtopic === 'all' ? theme.primary : theme.textSecondary }]}>
              All Topics
            </Text>
          </Pressable>
          {activeModMeta.subtopics.map((st) => {
            const active = selectedSubtopic === st;
            return (
              <Pressable
                key={st}
                onPress={() => {
                  triggerHaptic('tick');
                  setSelectedSubtopic(st);
                }}
                style={[
                  styles.subChip,
                  {
                    backgroundColor: active ? theme.primarySoft : theme.glassFillInset,
                    borderColor: active ? theme.borderAccent : theme.borderSubtle,
                  },
                ]}
              >
                <Text style={[styles.subChipText, { color: active ? theme.primary : theme.textSecondary }]}>
                  {st}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {activeTab === 'cards' ? (
        <GlassPillButton
          label={`Study ${selectedModule === 'all' ? 'All Decks' : `${activeModMeta?.shortTitle} Deck`} (${filteredCards.length})`}
          icon={<Layers size={16} color="#FFFFFF" />}
          onPress={() => router.push({ pathname: '/cards', params: { module: selectedModule } })}
          disabled={filteredCards.length === 0}
          style={{ marginBottom: 12 }}
        />
      ) : null}

      {activeTab === 'mcqs' ? (
        <GlassPillButton
          label={`Start ${selectedModule === 'all' ? 'Full Quiz' : `${activeModMeta?.shortTitle} Quiz`} (${filteredMcqs.length})`}
          icon={<Play size={16} color="#FFFFFF" />}
          onPress={() => router.push({ pathname: '/quiz', params: { module: selectedModule, mode: 'module' } })}
          disabled={filteredMcqs.length === 0}
          style={{ marginBottom: 12 }}
        />
      ) : null}
    </View>
  );

  return (
    <GlassBackdrop>
      <View style={{ flex: 1, alignItems: 'center' }}>
        <FlatList
          data={listData}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          ListHeaderComponent={headerElement}
          ListEmptyComponent={
            <GlassCard padding={24} style={{ alignItems: 'center' }}>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                No items match your current filter or search.
              </Text>
            </GlassCard>
          }
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={6}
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

export default function ModulesScreen() {
  return (
    <ScreenErrorBoundary screenName="Learn">
      <ModulesContent />
    </ScreenErrorBoundary>
  );
}

const rowStyles = StyleSheet.create({
  previewTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8 },
  badgeGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1 },
  tagPill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  tagPillText: { fontSize: 9.2, letterSpacing: 0.35, textTransform: 'uppercase' },
  previewQ: { fontSize: 14.5, lineHeight: 20, marginBottom: 6 },
  previewA: { fontSize: 13, lineHeight: 18.5 },
  tapPractice: { fontSize: 12 },
});

function makeStyles(fonts: FontTokens = FONTS) {
  return StyleSheet.create({
    eyebrow: { fontFamily: fonts.monoBold, fontSize: 10, letterSpacing: 1.05, marginBottom: 2 },
    screenTitle: { fontFamily: fonts.display, fontSize: 32, letterSpacing: -1.1, lineHeight: 36, marginBottom: 12 },
    searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: APP_RADIUS.pill, borderWidth: 1, paddingHorizontal: 14, height: 46, marginBottom: 11 },
    searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 14, paddingVertical: 0 },
    chipRail: { gap: 8, paddingBottom: 12 },
    modChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 8 },
    modChipText: { fontFamily: fonts.semibold, fontSize: 12.5 },
    guideCard: { marginBottom: 14 },
    modBannerTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
    modIconWrap: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    modBannerTitle: { fontFamily: fonts.display, fontSize: 19, letterSpacing: -0.4 },
    modTagline: { fontFamily: fonts.semibold, fontSize: 12.5, marginTop: 1 },
    calloutBox: { flexDirection: 'row', gap: 9, borderRadius: APP_RADIUS.md, borderWidth: 1, padding: 11, marginBottom: 12, alignItems: 'flex-start' },
    calloutLbl: { fontFamily: fonts.monoBold, fontSize: 9, letterSpacing: 0.7, marginBottom: 2 },
    calloutTxt: { fontFamily: fonts.regular, fontSize: 12.6, lineHeight: 18 },
    guideActionRow: { flexDirection: 'row', gap: 8 },
    guideToggleBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7 },
    guideToggleText: { fontFamily: fonts.semibold, fontSize: 11.8 },
    subChipRow: { gap: 6, paddingBottom: 10 },
    subChip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 10.5, paddingVertical: 5.5 },
    subChipText: { fontFamily: fonts.monoBold, fontSize: 10, letterSpacing: 0.3 },
    emptyText: { fontFamily: fonts.medium, fontSize: 14, textAlign: 'center' },
  });
}
