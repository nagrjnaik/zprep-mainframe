import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Minus,
  Moon,
  Plus,
  ShieldCheck,
  Trash2,
  Type,
  Vibrate,
  Volume2,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useConfirm } from '@/components/ConfirmDialog';
import { ScreenErrorBoundary } from '@/components/ScreenErrorBoundary';
import {
  GlassBackdrop,
  GlassCard,
  GlassIconButton,
  GlassSegmentedControl,
} from '@/components/ui/FrostedPrimitives';
import { INCIDENT_LABS } from '@/data/incidentLabs';
import { ALL_FLASHCARDS, ALL_MCQS, ALL_NOTES, MODULES } from '@/data/studyRepository';
import { triggerHaptic } from '@/services/haptics';
import { playSound } from '@/services/soundEffects';
import { useAppStore } from '@/store/useAppStore';
import { ACCENT_PRESETS, APP_RADIUS, getAccentPreset } from '@/theme/appTheme';
import { useResponsiveLayout } from '@/theme/responsive';
import { FONT_PRESETS, FONT_SCALE_STEP, MAX_FONT_SCALE, MIN_FONT_SCALE, getFontPresetMeta } from '@/theme/typography';
import type { ThemeMode } from '@/types/app';

const DAILY_GOALS = [10, 15, 20, 30];

function SettingsContent() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const { confirm, notify } = useConfirm();
  const {
    theme,
    fonts,
    state,
    setThemeMode,
    setThemeAccent,
    toggleOledBlack,
    setFontPreset,
    setFontScale,
    fontScale,
    setHaptics,
    setSounds,
    setDailyGoal,
    resetAllProgress,
    resetReviewCards,
    resetReviewMcqs,
    resetReviewNotes,
    overall,
    exportProgressJson,
  } = useAppStore();

  const [accentOpen, setAccentOpen] = useState(false);
  const [fontOpen, setFontOpen] = useState(false);
  const currentPreset = getAccentPreset(state.settings.themeAccent);
  const currentFont = getFontPresetMeta(state.settings.fontPreset);

  const handleExport = async () => {
    try {
      const clipboard = require('expo-clipboard') as { setStringAsync?: (s: string) => Promise<boolean> };
      const json = exportProgressJson();
      if (typeof clipboard.setStringAsync === 'function') {
        await clipboard.setStringAsync(json);
        triggerHaptic('success');
        notify('Progress Copied', `Copied ${json.length} bytes of local study progress JSON to your clipboard.`);
      } else {
        notify('Export Ready', 'Clipboard API is unavailable in this runtime.');
      }
    } catch {
      triggerHaptic('warning');
      notify('Export Failed', 'Unable to copy progress JSON on this device.');
    }
  };

  const handleReset = () => {
    confirm({
      title: 'Reset all progress?',
      message:
        'This clears your streak, flashcard review schedule, MCQ scores, and revision bookmarks. Your theme and font preferences remain intact.',
      confirmText: 'Reset',
      cancelText: 'Cancel',
      tone: 'destructive',
      onConfirm: () => {
        resetAllProgress();
        triggerHaptic('success');
        notify('Progress Reset', 'All study metrics have been cleared cleanly.');
      },
    });
  };

  const handleResetReview = (kind: 'cards' | 'mcqs' | 'notes') => {
    const meta = {
      cards: {
        title: 'Clear review cards?',
        msg: 'Removes missed, due, and bookmarked flashcards from the Review Hub. Keeps XP, streak, and mastered totals intact.',
        done: 'Flashcard review queue cleared.',
        run: resetReviewCards,
      },
      mcqs: {
        title: 'Clear flagged MCQs?',
        msg: 'Removes flagged, due, and bookmarked MCQs from the Review Hub. Keeps quiz scores, XP, and streak intact.',
        done: 'MCQ review queue cleared.',
        run: resetReviewMcqs,
      },
      notes: {
        title: 'Clear revision notes?',
        msg: 'Removes all revision bookmarks from the Review Hub. Keeps read guides and XP intact.',
        done: 'Revision notes queue cleared.',
        run: resetReviewNotes,
      },
    }[kind];
    confirm({
      title: meta.title,
      message: meta.msg,
      confirmText: 'Clear',
      cancelText: 'Cancel',
      tone: 'destructive',
      onConfirm: () => {
        meta.run();
        triggerHaptic('success');
        notify('Review Hub Updated', meta.done);
      },
    });
  };

  return (
    <GlassBackdrop>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: Math.max(14, insets.top + 10),
          paddingBottom: Math.max(30, insets.bottom + 24),
          paddingHorizontal: horizontalPadding,
          alignItems: 'center',
        }}
      >
        <View style={{ width: '100%', maxWidth: contentMaxWidth }}>
          {/* Header with back button */}
          <View style={styles.headerRow}>
            <GlassIconButton
              icon={<ArrowLeft size={19} color={theme.textPrimary} />}
              accessibilityLabel="Back to home"
              onPress={() => router.replace('/')}
            />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.eyebrow, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
                PREFERENCES & ABOUT
              </Text>
              <Text style={[styles.screenTitle, { color: theme.textPrimary, fontFamily: fonts.display }]}>
                Settings<Text style={{ color: theme.primary }}>.</Text>
              </Text>
            </View>
          </View>

          {/* 1. Appearance */}
          <Text style={[styles.groupLabel, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
            APPEARANCE
          </Text>
          <GlassCard padding={16} style={styles.groupCard}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary, fontFamily: fonts.semibold, marginBottom: 10 }]}>
              Theme Mode
            </Text>
            <GlassSegmentedControl<ThemeMode>
              value={state.settings.themeMode}
              onChange={setThemeMode}
              options={[
                { key: 'light', label: 'Light' },
                { key: 'dark', label: 'Dark' },
              ]}
              style={{ marginBottom: 14 }}
            />

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            {/* OLED True Black Dark Mode (matching Thrive theme tokens) */}
            <View style={[styles.switchRow, { marginBottom: 14 }]}>
              <View style={styles.switchLeft}>
                <View style={[styles.iconPill, { backgroundColor: state.settings.oledBlack && state.settings.themeMode === 'dark' ? theme.primarySoft : theme.glassFillInset }]}>
                  <Moon size={16} color={state.settings.oledBlack && state.settings.themeMode === 'dark' ? theme.primary : theme.textSecondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: theme.textPrimary, fontFamily: fonts.semibold }]}>
                    Complete black
                  </Text>
                </View>
              </View>
              <Switch
                value={Boolean(state.settings.oledBlack && state.settings.themeMode === 'dark')}
                onValueChange={(next) => {
                  triggerHaptic(next ? 'toggleOn' : 'toggleOff');
                  toggleOledBlack(next);
                }}
                trackColor={{ false: theme.glassFillInset, true: theme.primary }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            {/* Compact Accent Color Dropdown */}
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                setAccentOpen((v) => !v);
                setFontOpen(false);
              }}
              style={styles.dropdownHeader}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary, fontFamily: fonts.semibold }]}>
                  Accent Color
                </Text>
                <Text style={[styles.rowSub, { color: theme.textSecondary, fontFamily: fonts.regular }]}>
                  Propagates across cards, pills & dock
                </Text>
              </View>
              <View
                style={[
                  styles.selectedPresetPill,
                  { backgroundColor: theme.glassFillInset, borderColor: theme.border },
                ]}
              >
                <View style={[styles.swatchDot, { backgroundColor: currentPreset.swatch }]} />
                <Text style={[styles.presetLabel, { color: theme.textPrimary, fontFamily: fonts.semibold }]}>
                  {currentPreset.label}
                </Text>
                {accentOpen ? (
                  <ChevronUp size={14} color={theme.textSecondary} />
                ) : (
                  <ChevronDown size={14} color={theme.textSecondary} />
                )}
              </View>
            </Pressable>

            {accentOpen ? (
              <View style={styles.compactGrid}>
                {ACCENT_PRESETS.map((preset) => {
                  const active = preset.key === state.settings.themeAccent;
                  return (
                    <Pressable
                      key={preset.key}
                      onPress={() => {
                        triggerHaptic('tick');
                        setThemeAccent(preset.key);
                        setAccentOpen(false);
                      }}
                      style={[
                        styles.accentChip,
                        {
                          backgroundColor: active ? theme.primarySoft : theme.glassFillInset,
                          borderColor: active ? theme.borderAccent : theme.borderSubtle,
                        },
                      ]}
                    >
                      <View style={[styles.swatchDot, { backgroundColor: preset.swatch }]} />
                      <Text style={[styles.accentChipText, { color: theme.textPrimary, fontFamily: active ? fonts.semibold : fonts.medium }]}>
                        {preset.label}
                      </Text>
                      {active ? <Check size={12} color={theme.primary} /> : null}
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle, marginTop: 14 }]} />

            {/* Compact Font Pairing Dropdown */}
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                setFontOpen((v) => !v);
                setAccentOpen(false);
              }}
              style={styles.dropdownHeader}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary, fontFamily: fonts.semibold }]}>
                  Typography
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.rowSub, { color: theme.textSecondary, fontFamily: fonts.regular }]}
                >
                  {currentFont.subtitle}
                </Text>
              </View>
              <View
                style={[
                  styles.selectedPresetPill,
                  { backgroundColor: theme.glassFillInset, borderColor: theme.border },
                ]}
              >
                <Type size={13} color={theme.primary} />
                <Text style={[styles.presetLabel, { color: theme.textPrimary, fontFamily: currentFont.tokens.display }]}>
                  {currentFont.label}
                </Text>
                {fontOpen ? (
                  <ChevronUp size={14} color={theme.textSecondary} />
                ) : (
                  <ChevronDown size={14} color={theme.textSecondary} />
                )}
              </View>
            </Pressable>

            {fontOpen ? (
              <View style={styles.fontGrid}>
                {FONT_PRESETS.map((fp) => {
                  const active = fp.key === state.settings.fontPreset;
                  return (
                    <Pressable
                      key={fp.key}
                      onPress={() => {
                        triggerHaptic('tick');
                        setFontPreset(fp.key);
                        setFontOpen(false);
                      }}
                      style={[
                        styles.fontTile,
                        {
                          backgroundColor: active ? theme.primarySoft : theme.glassFillInset,
                          borderColor: active ? theme.borderAccent : theme.borderSubtle,
                        },
                      ]}
                    >
                      <View style={styles.fontTileTop}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.fontTileSample,
                            { color: active ? theme.primary : theme.textPrimary, fontFamily: fp.tokens.display },
                          ]}
                        >
                          {fp.sample}
                        </Text>
                        {active ? <Check size={13} color={theme.primary} /> : null}
                      </View>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.fontTileName,
                          { color: theme.textPrimary, fontFamily: fp.tokens.display },
                        ]}
                      >
                        {fp.label}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.fontTileSpec,
                          { color: theme.textSecondary, fontFamily: fp.tokens.mono },
                        ]}
                      >
                        {fp.shortSpec}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle, marginTop: 14, marginBottom: 14 }]} />

            {/* Compact Text Size Stepper */}
            <View style={styles.switchRow}>
              <View style={{ flex: 1, marginRight: 10 }}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary, fontFamily: fonts.semibold }]}>
                  Text Size
                </Text>
                <Text style={[styles.rowSub, { color: theme.textSecondary, fontFamily: fonts.regular }]}>
                  {fontScale === 1 ? 'Default reading scale' : 'Tap % to reset to 100%'}
                </Text>
              </View>
              <View style={styles.stepperRow}>
                <Pressable
                  disabled={fontScale <= MIN_FONT_SCALE}
                  onPress={() => {
                    triggerHaptic('tick');
                    setFontScale(fontScale - FONT_SCALE_STEP);
                  }}
                  accessibilityLabel="Decrease text size"
                  style={[
                    styles.stepBtn,
                    {
                      backgroundColor: theme.glassFillInset,
                      borderColor: theme.border,
                      opacity: fontScale <= MIN_FONT_SCALE ? 0.35 : 1,
                    },
                  ]}
                >
                  <Minus size={15} color={theme.textPrimary} />
                </Pressable>
                <Pressable
                  onPress={() => {
                    triggerHaptic('tick');
                    setFontScale(1);
                  }}
                  accessibilityLabel="Reset text size to 100%"
                  style={[
                    styles.stepValuePill,
                    {
                      backgroundColor: fontScale === 1 ? theme.glassFillInset : theme.primarySoft,
                      borderColor: fontScale === 1 ? theme.border : theme.borderAccent,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: fontScale === 1 ? theme.textPrimary : theme.primary,
                      fontFamily: fonts.monoBold,
                      fontSize: 11.5,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {Math.round(fontScale * 100)}%
                  </Text>
                </Pressable>
                <Pressable
                  disabled={fontScale >= MAX_FONT_SCALE}
                  onPress={() => {
                    triggerHaptic('tick');
                    setFontScale(fontScale + FONT_SCALE_STEP);
                  }}
                  accessibilityLabel="Increase text size"
                  style={[
                    styles.stepBtn,
                    {
                      backgroundColor: theme.glassFillInset,
                      borderColor: theme.border,
                      opacity: fontScale >= MAX_FONT_SCALE ? 0.35 : 1,
                    },
                  ]}
                >
                  <Plus size={15} color={theme.textPrimary} />
                </Pressable>
              </View>
            </View>
          </GlassCard>

          {/* 2. Feedback */}
          <Text style={[styles.groupLabel, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
            FEEDBACK
          </Text>
          <GlassCard padding={16} style={styles.groupCard}>
            <View style={styles.switchRow}>
              <View style={styles.switchLeft}>
                <View style={[styles.iconPill, { backgroundColor: theme.primarySoft }]}>
                  <Vibrate size={16} color={theme.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: theme.textPrimary, fontFamily: fonts.semibold }]}>
                    Haptics
                  </Text>
                  <Text style={[styles.rowSub, { color: theme.textSecondary, fontFamily: fonts.regular }]}>
                    Hardware tactile feedback on taps
                  </Text>
                </View>
              </View>
              <Switch
                value={state.settings.hapticsEnabled}
                onValueChange={(next) => {
                  setHaptics(next);
                  if (next) triggerHaptic('toggleOn');
                }}
                trackColor={{ false: theme.glassFillInset, true: theme.primary }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle, marginVertical: 14 }]} />

            <View style={styles.switchRow}>
              <View style={styles.switchLeft}>
                <View style={[styles.iconPill, { backgroundColor: theme.successSoft }]}>
                  <Volume2 size={16} color={theme.success} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: theme.textPrimary, fontFamily: fonts.semibold }]}>
                    Sound Effects
                  </Text>
                  <Text style={[styles.rowSub, { color: theme.textSecondary, fontFamily: fonts.regular }]}>
                    Subtle chimes on flip, correct & finish
                  </Text>
                </View>
              </View>
              <Switch
                value={state.settings.soundsEnabled}
                onValueChange={(next) => {
                  setSounds(next);
                  if (next) playSound('correct');
                }}
                trackColor={{ false: theme.glassFillInset, true: theme.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </GlassCard>

          {/* 3. Study & Data */}
          <Text style={[styles.groupLabel, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
            STUDY & LOCAL DATA
          </Text>
          <GlassCard padding={16} style={styles.groupCard}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary, fontFamily: fonts.semibold, marginBottom: 4 }]}>
              Daily Study Goal
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary, fontFamily: fonts.regular, marginBottom: 12 }]}>
              Combined flashcards and MCQs per day
            </Text>
            <View style={styles.goalRow}>
              {DAILY_GOALS.map((g) => {
                const active = state.stats.dailyGoal === g;
                return (
                  <Pressable
                    key={g}
                    onPress={() => {
                      triggerHaptic('tick');
                      setDailyGoal(g);
                    }}
                    style={[
                      styles.goalChip,
                      {
                        backgroundColor: active ? theme.primary : theme.glassFillInset,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.goalChipText,
                        { color: active ? '#FFFFFF' : theme.textPrimary, fontFamily: fonts.monoBold },
                      ]}
                    >
                      {g}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle, marginVertical: 14 }]} />

            <Pressable onPress={() => void handleExport()} style={styles.actionItem}>
              <View style={[styles.iconPill, { backgroundColor: theme.primarySoft }]}>
                <Copy size={16} color={theme.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary, fontFamily: fonts.semibold }]}>
                  Copy Progress Backup (JSON)
                </Text>
                <Text style={[styles.rowSub, { color: theme.textSecondary, fontFamily: fonts.regular }]}>
                  Export local review history to clipboard
                </Text>
              </View>
            </Pressable>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle, marginVertical: 14 }]} />

            <Text style={[styles.rowTitle, { color: theme.textPrimary, fontFamily: fonts.semibold, marginBottom: 2 }]}>
              Clear Review Hub Queues
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary, fontFamily: fonts.regular, marginBottom: 10 }]}>
              Reset individually without losing XP or streak
            </Text>
            <View style={styles.goalRow}>
              <Pressable
                disabled={overall.cardsQueued === 0}
                onPress={() => {
                  triggerHaptic('tick');
                  handleResetReview('cards');
                }}
                style={[
                  styles.goalChip,
                  {
                    backgroundColor: theme.glassFillInset,
                    borderColor: overall.cardsQueued > 0 ? theme.border : theme.borderSubtle,
                    opacity: overall.cardsQueued > 0 ? 1 : 0.45,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.goalChipText,
                    {
                      color: overall.cardsQueued > 0 ? theme.danger : theme.textMuted,
                      fontFamily: fonts.semibold,
                      fontSize: 11.5,
                    },
                  ]}
                >
                  Cards ({overall.cardsQueued})
                </Text>
              </Pressable>
              <Pressable
                disabled={overall.mcqsQueued === 0}
                onPress={() => {
                  triggerHaptic('tick');
                  handleResetReview('mcqs');
                }}
                style={[
                  styles.goalChip,
                  {
                    backgroundColor: theme.glassFillInset,
                    borderColor: overall.mcqsQueued > 0 ? theme.border : theme.borderSubtle,
                    opacity: overall.mcqsQueued > 0 ? 1 : 0.45,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.goalChipText,
                    {
                      color: overall.mcqsQueued > 0 ? theme.danger : theme.textMuted,
                      fontFamily: fonts.semibold,
                      fontSize: 11.5,
                    },
                  ]}
                >
                  MCQs ({overall.mcqsQueued})
                </Text>
              </Pressable>
              <Pressable
                disabled={overall.notesRevision === 0}
                onPress={() => {
                  triggerHaptic('tick');
                  handleResetReview('notes');
                }}
                style={[
                  styles.goalChip,
                  {
                    backgroundColor: theme.glassFillInset,
                    borderColor: overall.notesRevision > 0 ? theme.border : theme.borderSubtle,
                    opacity: overall.notesRevision > 0 ? 1 : 0.45,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.goalChipText,
                    {
                      color: overall.notesRevision > 0 ? theme.danger : theme.textMuted,
                      fontFamily: fonts.semibold,
                      fontSize: 11.5,
                    },
                  ]}
                >
                  Notes ({overall.notesRevision})
                </Text>
              </Pressable>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle, marginVertical: 14 }]} />

            <Pressable onPress={handleReset} style={styles.actionItem}>
              <View style={[styles.iconPill, { backgroundColor: theme.dangerSoft }]}>
                <Trash2 size={16} color={theme.danger} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.danger, fontFamily: fonts.semibold }]}>
                  Reset Study Progress
                </Text>
                <Text style={[styles.rowSub, { color: theme.textSecondary, fontFamily: fonts.regular }]}>
                  Clears scores, streak, spaced queue & bookmarks
                </Text>
              </View>
            </Pressable>
          </GlassCard>

          {/* 4. About */}
          <Text style={[styles.groupLabel, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
            ABOUT
          </Text>
          <GlassCard padding={16}>
            <View style={styles.aboutRow}>
              <Database size={17} color={theme.primary} />
              <Text style={[styles.aboutTitle, { color: theme.textPrimary, fontFamily: fonts.display }]}>
                zPrep · Offline z/OS Study Companion
              </Text>
            </View>
            <Text style={[styles.aboutMeta, { color: theme.textSecondary, fontFamily: fonts.mono }]}>
              v1.6.0 · {MODULES.length} tracks · {ALL_NOTES.length} guides · {ALL_FLASHCARDS.length} cards · {ALL_MCQS.length} MCQs · {INCIDENT_LABS.length} labs
            </Text>

            <View style={[styles.privacyBanner, { backgroundColor: theme.successSoft, borderColor: theme.borderSuccess }]}>
              <ShieldCheck size={16} color={theme.success} />
              <Text style={[styles.privacyText, { color: theme.textPrimary, fontFamily: fonts.regular }]}>
                100% offline-first. Comprehensive 8-track curriculum with 6 curated font pairings, {INCIDENT_LABS.length} verified incident labs, and no external backend (allowBackup disabled).
              </Text>
            </View>

            <View style={[styles.creditsBox, { backgroundColor: theme.glassFillInset, borderColor: theme.borderSubtle }]}>
              <Text style={[styles.creditsText, { color: theme.textSecondary, fontFamily: fonts.regular }]}>
                Developed by <Text style={{ color: theme.textPrimary, fontFamily: fonts.semibold }}>Nagraj Naik</Text>
              </Text>
            </View>
          </GlassCard>
        </View>
      </ScrollView>
    </GlassBackdrop>
  );
}

export default function SettingsScreen() {
  return (
    <ScreenErrorBoundary screenName="Settings">
      <SettingsContent />
    </ScreenErrorBoundary>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  eyebrow: {
    fontSize: 10,
    letterSpacing: 1.0,
    marginBottom: 1,
  },
  screenTitle: {
    fontSize: 30,
    letterSpacing: -1.0,
    lineHeight: 34,
  },
  groupLabel: {
    fontSize: 10.5,
    letterSpacing: 1.0,
    marginBottom: 8,
    marginLeft: 4,
  },
  groupCard: {
    marginBottom: 18,
  },
  rowTitle: {
    fontSize: 14.5,
  },
  rowSub: {
    fontSize: 12,
    marginTop: 1,
  },
  divider: {
    height: 1,
    marginBottom: 14,
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  selectedPresetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  swatchDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  presetLabel: {
    fontSize: 12.2,
  },
  compactGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 10,
  },
  accentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  accentChipText: {
    fontSize: 12,
  },
  fontGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  fontTile: {
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: APP_RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  fontTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 1,
  },
  fontTileSample: {
    fontSize: 18,
    lineHeight: 22,
  },
  fontTileName: {
    fontSize: 12.8,
  },
  fontTileSpec: {
    fontSize: 9.2,
    marginTop: 1,
  },
  creditsBox: {
    marginTop: 10,
    borderRadius: APP_RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  creditsText: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconPill: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalRow: {
    flexDirection: 'row',
    gap: 8,
  },
  goalChip: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalChipText: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  aboutTitle: {
    fontSize: 16,
    flex: 1,
  },
  aboutMeta: {
    fontSize: 10.8,
    marginBottom: 12,
    fontVariant: ['tabular-nums'],
  },
  privacyBanner: {
    flexDirection: 'row',
    gap: 9,
    alignItems: 'flex-start',
    borderRadius: APP_RADIUS.md,
    borderWidth: 1,
    padding: 12,
  },
  privacyText: {
    flex: 1,
    fontSize: 12.2,
    lineHeight: 17.5,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValuePill: {
    minWidth: 52,
    height: 34,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
