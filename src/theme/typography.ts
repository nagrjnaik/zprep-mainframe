import type { FontPreset } from '@/types/app';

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
    key: 'serif',
    label: 'Scholar',
    subtitle: 'Lora · DM Sans · IBM Plex Mono',
    shortSpec: 'Lora + DM Sans',
    sample: 'Aa',
    tokens: {
      regular: 'DMSans_400Regular',
      medium: 'DMSans_500Medium',
      semibold: 'DMSans_600SemiBold',
      bold: 'DMSans_700Bold',
      extrabold: 'Lora_700Bold',
      display: 'Lora_700Bold',
      displayMedium: 'Lora_600SemiBold',
      mono: 'IBMPlexMono_500Medium',
      monoBold: 'IBMPlexMono_700Bold',
    },
  },
  {
    key: 'geometric',
    label: 'Crisp Tech',
    subtitle: 'Sora · Plus Jakarta Sans · JetBrains Mono',
    shortSpec: 'Sora + Jakarta',
    sample: 'Aa',
    tokens: {
      regular: 'PlusJakartaSans_400Regular',
      medium: 'PlusJakartaSans_500Medium',
      semibold: 'PlusJakartaSans_600SemiBold',
      bold: 'PlusJakartaSans_700Bold',
      extrabold: 'Sora_700Bold',
      display: 'Sora_700Bold',
      displayMedium: 'Sora_600SemiBold',
      mono: 'JetBrainsMono_500Medium',
      monoBold: 'JetBrainsMono_700Bold',
    },
  },
  {
    key: 'console',
    label: 'z/OS Term',
    subtitle: 'IBM Plex Mono · Manrope',
    shortSpec: 'Plex + Manrope',
    sample: '>_',
    tokens: {
      regular: 'Manrope_400Regular',
      medium: 'Manrope_500Medium',
      semibold: 'Manrope_600SemiBold',
      bold: 'Manrope_700Bold',
      extrabold: 'IBMPlexMono_700Bold',
      display: 'IBMPlexMono_700Bold',
      displayMedium: 'IBMPlexMono_500Medium',
      mono: 'IBMPlexMono_500Medium',
      monoBold: 'IBMPlexMono_700Bold',
    },
  },
  {
    key: 'classic',
    label: 'Classic',
    subtitle: 'Playfair Display · Source Sans 3 · JetBrains Mono',
    shortSpec: 'Playfair + Src',
    sample: 'Aa',
    tokens: {
      regular: 'SourceSans3_400Regular',
      medium: 'SourceSans3_500Medium',
      semibold: 'SourceSans3_600SemiBold',
      bold: 'SourceSans3_700Bold',
      extrabold: 'PlayfairDisplay_700Bold',
      display: 'PlayfairDisplay_700Bold',
      displayMedium: 'PlayfairDisplay_600SemiBold',
      mono: 'JetBrainsMono_500Medium',
      monoBold: 'JetBrainsMono_700Bold',
    },
  },
  {
    key: 'devcode',
    label: 'Fira Dev',
    subtitle: 'Outfit · Source Sans 3 · Fira Code',
    shortSpec: 'Outfit + Fira',
    sample: '{}',
    tokens: {
      regular: 'SourceSans3_400Regular',
      medium: 'SourceSans3_500Medium',
      semibold: 'SourceSans3_600SemiBold',
      bold: 'SourceSans3_700Bold',
      extrabold: 'Outfit_700Bold',
      display: 'Outfit_700Bold',
      displayMedium: 'Outfit_600SemiBold',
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
