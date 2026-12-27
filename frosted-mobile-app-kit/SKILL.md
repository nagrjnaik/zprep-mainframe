---
name: frosted-mobile-app-kit
description: >-
  Reusable master design system and Expo React Native architecture kit for building
  polished, offline-first mobile apps (any domain—not limited to trackers) featuring
  solid frosted cards over ambient SVG radial orbs, Light/Dark modes, 5 refined accent
  presets, Space Grotesk/Inter/JetBrains Mono typography, a centered floating droplet
  tab dock, sliding segmented controls, custom confirm dialogs, launch splash reveal,
  hardware haptics, lazy serialized audio chimes, error boundaries, and Expo Go–safe
  Android/iOS reliability guardrails. Use this skill whenever scaffolding or restyling
  a new Expo Router TypeScript mobile app with this design language.
---

# Frosted Mobile App Kit

Use this skill to scaffold or restyle **any** Expo Router + TypeScript mobile app (utilities, planners, journals, commerce, travel, media, finance, booking, productivity, etc.) with a cohesive, modern frosted-editorial design system and battle-tested Android/iOS reliability patterns.

Do **not** carry over any domain-specific tracker logic, RPG terminology, streaks, or sample data models from other projects—only apply the visual system, navigation shell, interaction primitives, motion physics, feedback engine, and engineering guardrails below.

---

## Core Design Principles

1. **Crisp Solid Surfaces Over Luminous Canvas:** Put soft ambient color orbs (`Svg` `RadialGradient`) on the page background, and keep cards, docks, headers, and modal sheets **100% solid opaque** (`#FFFFFF` in Light mode, `#141925–#161C2A` in Dark mode) with crisp 1px hairlines and soft shadows. This creates a frosted-depth aesthetic with **zero text bleed-through** on Android.
2. **Light Mode Default + Compact Accent Picker:** Ship **Light** mode as the default with a clean `Light / Dark` toggle and **one** compact dropdown offering 5 refined accent presets (`Azure #007AFF` default, `Mint`, `Indigo`, `Amber`, `Coral`).
3. **Architectural Editorial Typography:** Pair `Space Grotesk` (display/brand/hero numbers), `Inter` (UI copy & buttons), and `JetBrains Mono` (tabular numerals, timers, currency, dates, micro-eyebrows).
4. **No Native System Dialogs:** Replace every `Alert.alert()` with the themed `useConfirm()` modal dialog (`ConfirmProvider`).
5. **Restrained Tactile Motion:** Use snappy spring transitions on user interaction (mount reveal, segmented thumb, droplet tab capsule, tap feedback). Avoid infinite idle background animation loops.
6. **Zero Clutter & Generous Rhythm:** Large-title header with date/context eyebrow + crisp icon cluster on the right, generous vertical gaps, consistent corner radii (`12 / 16 / 22 / 26 / 999`), single `maxWidth: 560` centered layout column.

---

## Step-by-Step Build Procedure

### 1. Project & Dependency Check
Ensure the project uses Expo Router (`src/app/`) + TypeScript with these Expo Go–compatible packages (install missing ones via `npx expo install`):
- `expo-linear-gradient`
- `expo-blur`
- `expo-haptics`
- `expo-audio`
- `expo-font`
- `expo-splash-screen`
- `expo-status-bar`
- `react-native-svg`
- `react-native-safe-area-context`
- `lucide-react-native`
- `@react-native-async-storage/async-storage`
- `@expo-google-fonts/inter`, `@expo-google-fonts/space-grotesk`, `@expo-google-fonts/jetbrains-mono`

### 2. Recommended Modular Folder Layout
```text
src/
├── app/
│   ├── _layout.tsx                  # Font loader, SafeAreaProvider, Theme/Store, ConfirmProvider, FloatingDockTabBar, LaunchSplash
│   ├── index.tsx                    # Primary screen
│   ├── <feature-a>.tsx              # Domain tabs (3–6 total fits the floating dock cleanly)
│   └── settings.tsx                 # Light/Dark toggle, compact accent dropdown, haptics/sounds, About
├── components/
│   ├── ui/
│   │   └── FrostedPrimitives.tsx    # GlassBackdrop, GlassCard, GlassIconButton, GlassSegmentedControl, GlassPillButton, CelebrationBurst
│   ├── ConfirmDialog.tsx            # ConfirmProvider + useConfirm() (replaces Alert.alert)
│   ├── LaunchSplash.tsx             # ~680ms native-driver reveal
│   ├── ScreenErrorBoundary.tsx      # Per-tab error isolation with retry
│   └── <domain components>
├── services/
│   ├── haptics.ts                   # Hardware Android/iOS haptics with throttle & global toggle
│   └── soundEffects.ts              # Lazy, serialized expo-audio chime playback
├── store/
│   └── useAppStore.tsx              # AsyncStorage persistence + theme mode/accent + prefs
├── theme/
│   ├── appTheme.ts                  # ThemePalette, 5 accent presets, spacing, radius, cardElevation()
│   ├── typography.ts                # FONTS constants
│   └── responsive.ts                # useResponsiveLayout()
└── types/
    └── app.ts                       # ThemeMode, ThemeAccent, domain interfaces
```

### 3. Implement Each Layer Using the References
Read only the reference file needed for the step you are working on:
- **Colors, accents, fonts, spacing, radius, elevation, responsive layout:** [theme-and-typography.md](./references/theme-and-typography.md)
- **Frosted cards, backdrop, icon button, segmented control, pill button, confirm dialog, error boundary:** [ui-components.md](./references/ui-components.md)
- **Floating droplet pill tab dock, splash reveal, animation physics:** [navigation-and-motion.md](./references/navigation-and-motion.md)
- **Hardware haptics, lazy audio chimes, native module guards, persistence, security & EAS build checklist:** [platform-and-polish.md](./references/platform-and-polish.md)

### 4. Hard-Won Gotchas (Never Violate)
- **Never mix `Animated.spring` parameter families:** Use *either* `{ stiffness, damping, mass }` *or* `{ tension, friction }` *or* `{ bounciness, speed }` in a single spring config—mixing crashes React Native with an `Invariant Violation`.
- **Measure inner borderless flex rows for sliding thumbs:** Compute dock capsule and segmented thumb width via `onLayout` on a borderless inner wrapper (`dockInnerRow` / `segInnerRow`), never on the outer padded/bordered container, or the active pill will drift off-center.
- **No infinite `Animated.loop`s in background tabs:** Use one-shot mount springs and tap pulses instead; set `lazy: true` on `<Tabs>` and stop running animations inside `useEffect` cleanup.
- **Never eagerly preload many `expo-audio` players on launch:** Create players lazily on first play to avoid stalling Android ExoPlayer / Expo Go.
- **Do not play sound effects on every tab/segment tap:** Use crisp haptics (`tick`) on navigation; reserve chimes for meaningful actions (complete, save, timer finish, error).
- **Guard optional native modules before `require()`:** Always check `TurboModuleRegistry.get('ModuleName') != null` on Android and lazy-`require()` native-only packages so Expo Go never crashes on import.
- **No translucent cards/sheets on Android:** Use solid `#FFFFFF` (Light) / `#141925–#161C2A` (Dark) fills and high-opacity modal scrims (`rgba(10, 15, 28, 0.54)` / `rgba(2, 4, 10, 0.78)`) with `elevation: 16–18` on sheets.
- **Never leak secrets or tokens into `AsyncStorage` or git:** Keep manual OAuth tokens in memory only, set `android.allowBackup: false`, and sanitize imported JSON against prototype-pollution keys (`__proto__`, `constructor`, `prototype`).

### 5. Domain Customization Checklist
When adapting this kit for a new app:
1. Ask/confirm the app **name**, **default accent** (default `Azure #007AFF`), **tab structure** (3–6 tabs), and **About credit**.
2. Update `app.json` (`name`, `slug`, `scheme`, `android.package`, `icon`, `splash`) and `LaunchSplash.tsx` wordmark/tagline/SVG mark.
3. Replace domain types/store while keeping `ThemeMode`, `ThemeAccent`, `hapticsEnabled`, `soundsEnabled`, and the `useConfirm()` / `ScreenErrorBoundary` wrappers intact.
4. Design unique geometric SVG emblems or header artwork tailored to the new app's domain (using the active `theme.primary` palette).

### 6. Verification Checklist (Always Run Before Finishing)
1. **Type check:** `npx tsc --noEmit` exits with `0` errors.
2. **Android bundle export:** `npx expo export --platform android --output-dir .expo-check` exits with `0` (delete `.expo-check` afterward).
3. **Lockfile integrity (before EAS builds):** `npm ci --dry-run` exits with `0`.
4. **Unit tests:** Run tests for any pure helpers, date math, calculations, or JSON validation logic.
5. **Visual & UX audit:** Verify Light mode (default), Dark mode, all 5 accents propagate to *every* screen/modal/dock, zero bleed-through behind cards/modals, floating dock capsule stays centered across screen widths (`360dp`–`560dp`), and zero native `Alert.alert` calls exist.
