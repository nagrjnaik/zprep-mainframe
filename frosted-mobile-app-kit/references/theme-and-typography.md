# Theme, Color Presets, Typography & Responsive Tokens

## 1. Typography (`src/theme/typography.ts`)

Load these font weights in `src/app/_layout.tsx` via `useFonts` (`expo-font`):
- `@expo-google-fonts/inter`: `400Regular`, `500Medium`, `600SemiBold`, `700Bold`
- `@expo-google-fonts/space-grotesk`: `500Medium`, `700Bold`
- `@expo-google-fonts/jetbrains-mono`: `500Medium`, `700Bold`

```ts
export const FONTS = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'SpaceGrotesk_700Bold',
  display: 'SpaceGrotesk_700Bold',
  displayMedium: 'SpaceGrotesk_500Medium',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
} as const;
```

Usage rules:
- **Brand wordmark, screen hero titles, big numeric callouts:** `FONTS.display` (`Space Grotesk`, tight negative tracking `-0.8` to `-1.4`).
- **Body text, cards, buttons, labels:** `FONTS.regular` / `medium` / `semibold` / `bold` (`Inter`).
- **Dates, eyebrows, counters, currency, timers, pill badges:** `FONTS.mono` / `monoBold` (`JetBrains Mono`) with `fontVariant: ['tabular-nums']` and uppercase letter spacing `0.4`–`1.4`.

---

## 2. Theme Palette & 5 Refined Accent Presets (`src/theme/appTheme.ts`)

Design tokens use **solid opaque card/dock fills** over an ambient SVG orb canvas so Android renders crisp separation with zero bleed-through. Default mode is **`light`**, default accent is **`blue` (`Azure`)**.

```ts
export type ThemeMode = 'light' | 'dark';
export type ThemeAccent = 'blue' | 'sage' | 'lavender' | 'tangerine' | 'coral';

export interface ThemePalette {
  mode: ThemeMode;
  accent: ThemeAccent;
  bg: string;
  bgElevated: string;
  card: string;
  cardElevated: string;
  cardPressed: string;

  // Material surface tokens (solid cards + soft ambient canvas orbs)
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

  // Semantic accents (domain-agnostic)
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
```

### 5 Accent Presets

| Key | Label | Swatch | Light Primary / Soft | Light Gradient | Light Orbs (A / B) | Dark Primary / Soft | Dark Gradient | Dark Orbs (A / B) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `blue` *(default)* | Azure | `#007AFF` | `#007AFF` / `rgba(0,122,255,0.11)` | `['#3395FF','#007AFF']` | `rgba(56,148,255,0.24)` / `rgba(130,118,255,0.17)` | `#4FA3FF` / `rgba(79,163,255,0.17)` | `['#6FB6FF','#2F88F5']` | `rgba(40,128,255,0.22)` / `rgba(98,92,230,0.16)` |
| `sage` | Mint | `#1B9A72` | `#1B9A72` / `rgba(27,154,114,0.11)` | `['#30B58B','#1B9A72']` | `rgba(48,185,140,0.22)` / `rgba(62,164,224,0.16)` | `#4FD1A5` / `rgba(79,209,165,0.16)` | `['#6EE0B9','#2FB88A']` | `rgba(40,185,140,0.20)` / `rgba(48,140,210,0.15)` |
| `lavender` | Indigo | `#5856D6` | `#5856D6` / `rgba(88,86,214,0.11)` | `['#7573E8','#5856D6']` | `rgba(110,108,240,0.22)` / `rgba(86,168,255,0.16)` | `#8E8CFF` / `rgba(142,140,255,0.18)` | `['#A7A5FF','#6D6AE8']` | `rgba(110,102,245,0.22)` / `rgba(56,140,240,0.15)` |
| `tangerine` | Amber | `#D97736` | `#D97736` / `rgba(217,119,54,0.11)` | `['#EB9354','#D97736']` | `rgba(244,152,86,0.22)` / `rgba(245,196,110,0.17)` | `#F59F62` / `rgba(245,159,98,0.17)` | `['#FFB884','#E07F3E']` | `rgba(235,132,62,0.20)` / `rgba(210,92,128,0.14)` |
| `coral` | Coral | `#D9536F` | `#D9536F` / `rgba(217,83,111,0.11)` | `['#EB718B','#D9536F']` | `rgba(238,108,136,0.20)` / `rgba(164,118,245,0.15)` | `#F4849C` / `rgba(244,132,156,0.17)` | `['#FFA0B4','#D95D78']` | `rgba(224,86,122,0.20)` / `rgba(130,92,224,0.15)` |

### Core Base Surfaces

| Token | Light Mode | Dark Mode |
| :--- | :--- | :--- |
| `bg` | `#EEF3FA` | `#080B12` |
| `bgElevated` | `#ECEFF5` | `#1F2636` |
| `card` / `glassFill` | `#FFFFFF` | `#141925` |
| `glassFillStrong` | `#FFFFFF` | `#161C2A` |
| `glassFillInset` | `#EEF1F6` | `#1E2535` |
| `cardElevated` | `#F5F7FC` | `#1C2333` |
| `cardPressed` | `#E8EEF6` | `#252E42` |
| `tabBarBg` | `#FFFFFF` | `#141925` |
| `border` | `rgba(15, 23, 42, 0.09)` | `rgba(255, 255, 255, 0.10)` |
| `borderStrong` | `rgba(15, 23, 42, 0.16)` | `rgba(255, 255, 255, 0.19)` |
| `borderSubtle` | `rgba(15, 23, 42, 0.065)` | `rgba(255, 255, 255, 0.07)` |
| `glassBorder` | `rgba(255, 255, 255, 0.96)` | `rgba(255, 255, 255, 0.14)` |
| `glassSpecular` → `Fade` | `rgba(255,255,255,0.92)` → `0` | `rgba(255,255,255,0.11)` → `0` |
| `glassOrbC` | `rgba(52, 199, 139, 0.14)` | `rgba(42, 185, 138, 0.12)` |
| `secondary` / soft | `#5856D6` / `0.11` | `#9B99FF` / `0.16` |
| `success` / soft | `#1B9A72` / `0.11` | `#4FD1A5` / `0.15` |
| `danger` / soft | `#D9434F` / `0.10` | `#FF707A` / `0.15` |
| `warning` / soft | `#C48324` / `0.12` | `#F2B85E` / `0.16` |
| `textPrimary` | `#101622` | `#F5F7FC` |
| `textSecondary` | `#4E5B6E` | `#A2AEC0` |
| `textMuted` | `#7B8798` | `#6D7A8E` |
| `onPrimary` | `#FFFFFF` | `#08101C` |
| `overlay` | `rgba(10, 15, 28, 0.54)` | `rgba(2, 4, 10, 0.78)` |
| `pageGradient` | `['#EBF1FA', '#F6F8FC']` | `['#080B12', '#0D1220']` |
| `heroGradient` | `['#FFFFFF', '#F3F7FE']` | `['#1B2234', '#131826']` |
| `cardGradient` | `['#FFFFFF', '#FAFCFF']` | `['#171D2B', '#131825']` |

> **Accessibility tip:** Keep date eyebrows and secondary metadata at `theme.textSecondary` (not `theme.textMuted`) on the luminous canvas so they stay crisp and legible outdoors.

---

## 3. Spacing, Radii & Elevation

```ts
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

export function cardElevation(mode: ThemeMode) {
  return mode === 'light'
    ? {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.065,
        shadowRadius: 20,
        elevation: 3,
      }
    : {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.36,
        shadowRadius: 18,
        elevation: 4,
      };
}
```

Use `elevation: 16–18` on floating modal sheets and dialogs so Android cleanly layers them above everything.

---

## 4. Responsive Layout Hook (`src/theme/responsive.ts`)

Tuned for modern 20:9 Android phones (`412–416dp`) while scaling smoothly from compact (`360dp`) phones to tablets.

```ts
import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const isCompact = width < 380;
    const isWide = width >= 540;
    const horizontalPadding = isCompact ? 14 : isWide ? 24 : 16;
    const contentMaxWidth = 560;
    const usableWidth = Math.min(width, contentMaxWidth) - horizontalPadding * 2;

    return {
      width,
      height,
      isCompact,
      isWide,
      horizontalPadding,
      contentMaxWidth,
      usableWidth,
    };
  }, [height, width]);
}
```

Scroll view bottom padding rule: compute `dockClearance = Math.max(10, insets.bottom + 8) + 64 + 14` so the last card always scrolls comfortably above the floating pill dock.

---

## 5. Local Date Utilities

Always format/shift dates in **local time** (never `toISOString().slice(0, 10)` which shifts dates near midnight in non-UTC timezones):

```ts
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return getLocalDateKey(dt);
}
```
