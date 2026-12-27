import type { FontPreset } from '@/types/app';

export const MIN_FONT_SCALE = 0.85;
export const MAX_FONT_SCALE = 1.25;
export const FONT_SCALE_STEP = 0.05;

export function clampFontScale(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.round(Math.max(MIN_FONT_SCALE, Math.min(MAX_FONT_SCALE, value)) * 20) / 20;
}

export function scaleFont(base: number, scale: number = 1): number {
  return Math.round(base * scale * 2) / 2;
}

export interface FontTokens {
  regular: string;
  medium: string;
  semibold: string;
  bold: string;
  extrabold: string;
  display: string;
  displayMedium: string;
  mono: string;
  monoBold: string;
}

export interface FontPresetMeta {
  key: FontPreset;
  label: string;
  subtitle: string;
  shortSpec: string;
  sample: string;
  tokens: FontTokens;
}

export const FONT_PRESETS: FontPresetMeta[] = [
  {
    key: 'editorial',
    label: 'Editorial',
    subtitle: 'Space Grotesk · Inter · JetBrains Mono',
    shortSpec: 'Grotesk + Inter',
    sample: 'Aa',
    tokens: {
      regular: 'Inter_400Regular',
      medium: 'Inter_500Medium',
      semibold: 'Inter_600SemiBold',
      bold: 'Inter_700Bold',
      extrabold: 'SpaceGrotesk_700Bold',
      display: 'SpaceGrotesk_700Bold',
      displayMedium: 'SpaceGrotesk_500Medium',
      mono: 'JetBrainsMono_500Medium',
      monoBold: 'JetBrainsMono_700Bold',
    },
  },
  {
    key: 'console',
    label: 'IBM Docs',
    subtitle: 'IBM Plex Sans · IBM Plex Mono',
    shortSpec: 'Plex Sans + Mono',
    sample: 'Aa',
    tokens: {
      regular: 'IBMPlexSans_400Regular',
      medium: 'IBMPlexSans_500Medium',
      semibold: 'IBMPlexSans_600SemiBold',
      bold: 'IBMPlexSans_700Bold',
      extrabold: 'IBMPlexSans_700Bold',
      display: 'IBMPlexSans_700Bold',
      displayMedium: 'IBMPlexSans_600SemiBold',
      mono: 'IBMPlexMono_500Medium',
      monoBold: 'IBMPlexMono_700Bold',
    },
  },
  {
    key: 'serif',
    label: 'Reader',
    subtitle: 'Literata · Inter · IBM Plex Mono',
    shortSpec: 'Literata + Inter',
    sample: 'Aa',
    tokens: {
      regular: 'Inter_400Regular',
      medium: 'Inter_500Medium',
      semibold: 'Inter_600SemiBold',
      bold: 'Inter_700Bold',
      extrabold: 'Literata_700Bold',
      display: 'Literata_700Bold',
      displayMedium: 'Literata_600SemiBold',
      mono: 'IBMPlexMono_500Medium',
      monoBold: 'IBMPlexMono_700Bold',
    },
  },
  {
    key: 'classic',
    label: 'Clarity',
    subtitle: 'Atkinson Hyperlegible · JetBrains Mono',
    shortSpec: 'Atkinson + Mono',
    sample: 'Il1',
    tokens: {
      regular: 'AtkinsonHyperlegible_400Regular',
      medium: 'AtkinsonHyperlegible_400Regular',
      semibold: 'AtkinsonHyperlegible_700Bold',
      bold: 'AtkinsonHyperlegible_700Bold',
      extrabold: 'AtkinsonHyperlegible_700Bold',
      display: 'AtkinsonHyperlegible_700Bold',
      displayMedium: 'AtkinsonHyperlegible_400Regular',
      mono: 'JetBrainsMono_500Medium',
      monoBold: 'JetBrainsMono_700Bold',
    },
  },
  {
    key: 'geometric',
    label: 'Clean Sans',
    subtitle: 'Plus Jakarta Sans · DM Sans · JetBrains Mono',
    shortSpec: 'Jakarta + DM',
    sample: 'Aa',
    tokens: {
      regular: 'DMSans_400Regular',
      medium: 'DMSans_500Medium',
      semibold: 'DMSans_600SemiBold',
      bold: 'DMSans_700Bold',
      extrabold: 'PlusJakartaSans_700Bold',
      display: 'PlusJakartaSans_700Bold',
      displayMedium: 'PlusJakartaSans_600SemiBold',
      mono: 'JetBrainsMono_500Medium',
      monoBold: 'JetBrainsMono_700Bold',
    },
  },
  {
    key: 'devcode',
    label: 'Soft Study',
    subtitle: 'Manrope · Source Sans 3 · Fira Code',
    shortSpec: 'Manrope + Src',
    sample: '{}',
    tokens: {
      regular: 'SourceSans3_400Regular',
      medium: 'SourceSans3_500Medium',
      semibold: 'SourceSans3_600SemiBold',
      bold: 'SourceSans3_700Bold',
      extrabold: 'Manrope_700Bold',
      display: 'Manrope_700Bold',
      displayMedium: 'Manrope_600SemiBold',
      mono: 'FiraCode_500Medium',
      monoBold: 'FiraCode_700Bold',
    },
  },
];

export const FONTS: FontTokens = FONT_PRESETS[0].tokens;

export function getFontPresetMeta(preset: FontPreset): FontPresetMeta {
  return FONT_PRESETS.find((p) => p.key === preset) ?? FONT_PRESETS[0];
}

export function buildFontTokens(preset: FontPreset): FontTokens {
  return getFontPresetMeta(preset).tokens;
}
