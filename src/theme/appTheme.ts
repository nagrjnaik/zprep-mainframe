import type { HighlightAccent, ThemeAccent, ThemeMode } from '@/types/app';

export interface ThemePalette {
  mode: ThemeMode;
  accent: ThemeAccent;
  isOled: boolean;
  bg: string;
  bgElevated: string;
  card: string;
  cardElevated: string;
  cardPressed: string;

  // Material surface tokens (solid opaque cards + soft ambient canvas orbs)
  glassFill: string;
  glassFillStrong: string;
  glassFillInset: string;
  glassBorder: string;
  glassSpecular: string;
  glassSpecularFade: string;
  glassOrbA: string;
  glassOrbB: string;
  glassOrbC: string;
  glassBlurTint: 'light' | 'dark';

  border: string;
  borderStrong: string;
  borderSubtle: string;
  borderAccent: string;
  borderSuccess: string;
  borderDanger: string;

  // Semantic accents
  primary: string;
  primarySoft: string;
  secondary: string;
  secondarySoft: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  onPrimary: string;
  overlay: string;
  tabBarBg: string;

  primaryGradient: [string, string];
  heroGradient: [string, string];
  cardGradient: [string, string];
  fabGradient: [string, string];
  pageGradient: [string, string];
  heroBorder: string;
}

export interface AccentPreset {
  key: ThemeAccent;
  label: string;
  swatch: string;
  light: {
    primary: string;
    primarySoft: string;
    primaryGradient: [string, string];
    orbA: string;
    orbB: string;
    orbC: string;
    borderAccent: string;
    heroBorder: string;
  };
  dark: {
    primary: string;
    primarySoft: string;
    primaryGradient: [string, string];
    orbA: string;
    orbB: string;
    orbC: string;
    borderAccent: string;
    heroBorder: string;
  };
}

export const ACCENT_PRESETS: AccentPreset[] = [
  {
    key: 'blue',
    label: 'Azure',
    swatch: '#007AFF',
    light: {
      primary: '#007AFF',
      primarySoft: 'rgba(0,122,255,0.11)',
      primaryGradient: ['#3395FF', '#007AFF'],
      orbA: 'rgba(56,148,255,0.24)',
      orbB: 'rgba(130,118,255,0.17)',
      orbC: 'rgba(88,136,245,0.12)',
      borderAccent: 'rgba(0,122,255,0.28)',
      heroBorder: 'rgba(0,122,255,0.18)',
    },
    dark: {
      primary: '#4FA3FF',
      primarySoft: 'rgba(79,163,255,0.17)',
      primaryGradient: ['#6FB6FF', '#2F88F5'],
      orbA: 'rgba(40,128,255,0.22)',
      orbB: 'rgba(98,92,230,0.16)',
      orbC: 'rgba(60,112,235,0.11)',
      borderAccent: 'rgba(79,163,255,0.34)',
      heroBorder: 'rgba(79,163,255,0.24)',
    },
  },
  {
    key: 'sage',
    label: 'Mint',
    swatch: '#1B9A72',
    light: {
      primary: '#1B9A72',
      primarySoft: 'rgba(27,154,114,0.11)',
      primaryGradient: ['#30B58B', '#1B9A72'],
      orbA: 'rgba(48,185,140,0.22)',
      orbB: 'rgba(62,164,224,0.16)',
      orbC: 'rgba(52,199,139,0.14)',
      borderAccent: 'rgba(27,154,114,0.28)',
      heroBorder: 'rgba(27,154,114,0.18)',
    },
    dark: {
      primary: '#4FD1A5',
      primarySoft: 'rgba(79,209,165,0.16)',
      primaryGradient: ['#6EE0B9', '#2FB88A'],
      orbA: 'rgba(40,185,140,0.20)',
      orbB: 'rgba(48,140,210,0.15)',
      orbC: 'rgba(42,185,138,0.12)',
      borderAccent: 'rgba(79,209,165,0.34)',
      heroBorder: 'rgba(79,209,165,0.24)',
    },
  },
  {
    key: 'lavender',
    label: 'Indigo',
    swatch: '#5856D6',
    light: {
      primary: '#5856D6',
      primarySoft: 'rgba(88,86,214,0.11)',
      primaryGradient: ['#7573E8', '#5856D6'],
      orbA: 'rgba(110,108,240,0.22)',
      orbB: 'rgba(86,168,255,0.16)',
      orbC: 'rgba(130,108,245,0.13)',
      borderAccent: 'rgba(88,86,214,0.28)',
      heroBorder: 'rgba(88,86,214,0.18)',
    },
    dark: {
      primary: '#8E8CFF',
      primarySoft: 'rgba(142,140,255,0.18)',
      primaryGradient: ['#A7A5FF', '#6D6AE8'],
      orbA: 'rgba(110,102,245,0.22)',
      orbB: 'rgba(56,140,240,0.15)',
      orbC: 'rgba(110,92,235,0.12)',
      borderAccent: 'rgba(142,140,255,0.34)',
      heroBorder: 'rgba(142,140,255,0.24)',
    },
  },
  {
    key: 'tangerine',
    label: 'Amber',
    swatch: '#D97736',
    light: {
      primary: '#D97736',
      primarySoft: 'rgba(217,119,54,0.11)',
      primaryGradient: ['#EB9354', '#D97736'],
      orbA: 'rgba(244,152,86,0.22)',
      orbB: 'rgba(245,196,110,0.17)',
      orbC: 'rgba(232,164,96,0.14)',
      borderAccent: 'rgba(217,119,54,0.30)',
      heroBorder: 'rgba(217,119,54,0.20)',
    },
    dark: {
      primary: '#F59F62',
      primarySoft: 'rgba(245,159,98,0.17)',
      primaryGradient: ['#FFB884', '#E07F3E'],
      orbA: 'rgba(235,132,62,0.20)',
      orbB: 'rgba(210,92,128,0.14)',
      orbC: 'rgba(205,120,66,0.11)',
      borderAccent: 'rgba(245,159,98,0.34)',
      heroBorder: 'rgba(245,159,98,0.24)',
    },
  },
  {
    key: 'coral',
    label: 'Coral',
    swatch: '#D9536F',
    light: {
      primary: '#D9536F',
      primarySoft: 'rgba(217,83,111,0.11)',
      primaryGradient: ['#EB718B', '#D9536F'],
      orbA: 'rgba(238,108,136,0.20)',
      orbB: 'rgba(164,118,245,0.15)',
      orbC: 'rgba(225,108,148,0.13)',
      borderAccent: 'rgba(217,83,111,0.28)',
      heroBorder: 'rgba(217,83,111,0.18)',
    },
    dark: {
      primary: '#F4849C',
      primarySoft: 'rgba(244,132,156,0.17)',
      primaryGradient: ['#FFA0B4', '#D95D78'],
      orbA: 'rgba(224,86,122,0.20)',
      orbB: 'rgba(130,92,224,0.15)',
      orbC: 'rgba(195,82,126,0.11)',
      borderAccent: 'rgba(244,132,156,0.34)',
      heroBorder: 'rgba(244,132,156,0.24)',
    },
  },
  {
    key: 'slate',
    label: 'Grey',
    swatch: '#64748B',
    light: {
      primary: '#556275',
      primarySoft: 'rgba(85,98,117,0.11)',
      primaryGradient: ['#738297', '#4B5768'],
      orbA: 'rgba(100,116,139,0.20)',
      orbB: 'rgba(148,163,184,0.16)',
      orbC: 'rgba(120,134,154,0.13)',
      borderAccent: 'rgba(85,98,117,0.28)',
      heroBorder: 'rgba(85,98,117,0.18)',
    },
    dark: {
      primary: '#A3B1C6',
      primarySoft: 'rgba(163,177,198,0.17)',
      primaryGradient: ['#8E9BB0', '#5B677A'],
      orbA: 'rgba(100,116,139,0.19)',
      orbB: 'rgba(71,85,105,0.16)',
      orbC: 'rgba(88,102,124,0.12)',
      borderAccent: 'rgba(163,177,198,0.34)',
      heroBorder: 'rgba(163,177,198,0.24)',
    },
  },
  {
    key: 'umber',
    label: 'Dusky Brown',
    swatch: '#8C6A56',
    light: {
      primary: '#7D5C49',
      primarySoft: 'rgba(125,92,73,0.12)',
      primaryGradient: ['#9C7964', '#6E503F'],
      orbA: 'rgba(140,106,86,0.22)',
      orbB: 'rgba(168,142,126,0.16)',
      orbC: 'rgba(156,124,104,0.14)',
      borderAccent: 'rgba(125,92,73,0.30)',
      heroBorder: 'rgba(125,92,73,0.20)',
    },
    dark: {
      primary: '#C49F8A',
      primarySoft: 'rgba(196,159,138,0.17)',
      primaryGradient: ['#B08973', '#7A5B49'],
      orbA: 'rgba(156,118,96,0.20)',
      orbB: 'rgba(122,94,82,0.15)',
      orbC: 'rgba(130,98,80,0.12)',
      borderAccent: 'rgba(196,159,138,0.34)',
      heroBorder: 'rgba(196,159,138,0.24)',
    },
  },
];

export interface HighlightOption {
  key: HighlightAccent;
  label: string;
  swatch: string | null; // null = match current accent
}

export const HIGHLIGHT_PRESETS: HighlightOption[] = [
  { key: 'match', label: 'Match Accent', swatch: null },
  ...ACCENT_PRESETS.map((p) => ({ key: p.key, label: p.label, swatch: p.swatch })),
];

export const APP_SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const APP_RADIUS = {
  sm: 12,
  md: 16,
  lg: 22,
  xl: 26,
  pill: 999,
} as const;

export function getAccentPreset(accent: ThemeAccent): AccentPreset {
  return ACCENT_PRESETS.find((p) => p.key === accent) ?? ACCENT_PRESETS[0];
}

export function buildThemePalette(
  mode: ThemeMode,
  accent: ThemeAccent,
  oledBlack: boolean = false,
  highlightAccent: HighlightAccent = 'match'
): ThemePalette {
  const preset = getAccentPreset(accent);
  const acc = mode === 'light' ? preset.light : preset.dark;
  const hlPreset = getAccentPreset(highlightAccent === 'match' ? accent : highlightAccent);
  const hl = mode === 'light' ? hlPreset.light : hlPreset.dark;
  const isOled = mode === 'dark' && oledBlack;

  if (mode === 'light') {
    return {
      mode,
      accent,
      isOled: false,
      bg: '#EEF3FA',
      bgElevated: '#ECEFF5',
      card: '#FFFFFF',
      cardElevated: '#F5F7FC',
      cardPressed: '#E8EEF6',

      glassFill: '#FFFFFF',
      glassFillStrong: '#FFFFFF',
      glassFillInset: '#EEF1F6',
      glassBorder: 'rgba(255, 255, 255, 0.96)',
      glassSpecular: 'rgba(255, 255, 255, 0.92)',
      glassSpecularFade: 'rgba(255, 255, 255, 0)',
      glassOrbA: acc.orbA,
      glassOrbB: acc.orbB,
      glassOrbC: hl.orbC,
      glassBlurTint: 'light',

      border: 'rgba(15, 23, 42, 0.09)',
      borderStrong: 'rgba(15, 23, 42, 0.16)',
      borderSubtle: 'rgba(15, 23, 42, 0.065)',
      borderAccent: acc.borderAccent,
      borderSuccess: hl.borderAccent,
      borderDanger: 'rgba(217, 67, 79, 0.28)',

      primary: acc.primary,
      primarySoft: acc.primarySoft,
      secondary: '#5856D6',
      secondarySoft: 'rgba(88, 86, 214, 0.11)',
      success: hl.primary,
      successSoft: hl.primarySoft,
      danger: '#D9434F',
      dangerSoft: 'rgba(217, 67, 79, 0.10)',
      warning: '#C48324',
      warningSoft: 'rgba(196, 131, 36, 0.12)',

      textPrimary: '#101622',
      textSecondary: '#4E5B6E',
      textMuted: '#7B8798',
      onPrimary: '#FFFFFF',
      overlay: 'rgba(10, 15, 28, 0.54)',
      tabBarBg: '#FFFFFF',

      primaryGradient: acc.primaryGradient,
      heroGradient: ['#FFFFFF', '#F3F7FE'],
      cardGradient: ['#FFFFFF', '#FAFCFF'],
      fabGradient: acc.primaryGradient,
      pageGradient: ['#EBF1FA', '#F6F8FC'],
      heroBorder: acc.heroBorder,
    };
  }

  // Exact Thrive AMOLED True Black tokens when oledBlack is enabled
  return {
    mode,
    accent,
    isOled,
    bg: isOled ? '#000000' : '#080B12',
    bgElevated: isOled ? '#151922' : '#1F2636',
    card: isOled ? '#0C0F16' : '#141925',
    cardElevated: isOled ? '#141822' : '#1C2333',
    cardPressed: isOled ? '#1C2230' : '#252E42',

    glassFill: isOled ? '#0C0F16' : '#141925',
    glassFillStrong: isOled ? '#10141D' : '#161C2A',
    glassFillInset: isOled ? '#151A24' : '#1E2535',
    glassBorder: isOled ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.14)',
    glassSpecular: isOled ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.11)',
    glassSpecularFade: 'rgba(255, 255, 255, 0)',
    glassOrbA: isOled ? 'rgba(0, 0, 0, 0)' : acc.orbA,
    glassOrbB: isOled ? 'rgba(0, 0, 0, 0)' : acc.orbB,
    glassOrbC: isOled ? 'rgba(0, 0, 0, 0)' : hl.orbC,
    glassBlurTint: 'dark',

    border: 'rgba(255, 255, 255, 0.10)',
    borderStrong: 'rgba(255, 255, 255, 0.19)',
    borderSubtle: 'rgba(255, 255, 255, 0.07)',
    borderAccent: acc.borderAccent,
    borderSuccess: hl.borderAccent,
    borderDanger: 'rgba(255, 108, 118, 0.28)',

    primary: acc.primary,
    primarySoft: acc.primarySoft,
    secondary: '#9B99FF',
    secondarySoft: 'rgba(155, 153, 255, 0.16)',
    success: hl.primary,
    successSoft: hl.primarySoft,
    danger: '#FF707A',
    dangerSoft: 'rgba(255, 112, 122, 0.15)',
    warning: '#F2B85E',
    warningSoft: 'rgba(242, 184, 94, 0.16)',

    textPrimary: '#F5F7FC',
    textSecondary: '#A2AEC0',
    textMuted: '#6D7A8E',
    onPrimary: '#08101C',
    overlay: isOled ? 'rgba(0, 0, 0, 0.86)' : 'rgba(2, 4, 10, 0.78)',
    tabBarBg: isOled ? '#0C0F16' : '#141925',

    primaryGradient: acc.primaryGradient,
    heroGradient: isOled ? ['#111622', '#0B0E16'] : ['#1B2234', '#131826'],
    cardGradient: isOled ? ['#0E121A', '#0A0D14'] : ['#171D2B', '#131825'],
    fabGradient: acc.primaryGradient,
    pageGradient: isOled ? ['#000000', '#04060A'] : ['#080B12', '#0D1220'],
    heroBorder: acc.heroBorder,
  };
}

export function cardElevation(mode: ThemeMode, isOled: boolean = false) {
  if (isOled) {
    return {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    };
  }
  return mode === 'light'
    ? {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.055,
        shadowRadius: 16,
        elevation: 2,
      }
    : {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.30,
        shadowRadius: 14,
        elevation: 3,
      };
}
