# Core UI Components & Visual Patterns

Copy and adapt these domain-agnostic primitives into `src/components/ui/FrostedPrimitives.tsx`, `src/components/ConfirmDialog.tsx`, and `src/components/ScreenErrorBoundary.tsx`.

---

## 1. `GlassBackdrop` (Ambient Luminous Canvas)

Fast SVG radial gradients (`zero flicker`, `zero banding`, `60fps` on Android) behind every screen:

```tsx
export const GlassBackdrop = memo(function GlassBackdrop({
  children,
}: {
  children: React.ReactNode;
}) {
  const { theme } = useAppTheme();

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <LinearGradient
        colors={theme.pageGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <Svg
        style={StyleSheet.absoluteFill}
        viewBox="0 0 400 840"
        preserveAspectRatio="xMidYMid slice"
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id="orbA" cx="14%" cy="8%" r="55%">
            <Stop offset="0%" stopColor={theme.glassOrbA} stopOpacity="1" />
            <Stop offset="100%" stopColor={theme.glassOrbA} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="orbB" cx="92%" cy="22%" r="48%">
            <Stop offset="0%" stopColor={theme.glassOrbB} stopOpacity="1" />
            <Stop offset="100%" stopColor={theme.glassOrbB} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="orbC" cx="50%" cy="92%" r="52%">
            <Stop offset="0%" stopColor={theme.glassOrbC} stopOpacity="1" />
            <Stop offset="100%" stopColor={theme.glassOrbC} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="400" height="840" fill="url(#orbA)" />
        <Rect x="0" y="0" width="400" height="840" fill="url(#orbB)" />
        <Rect x="0" y="0" width="400" height="840" fill="url(#orbC)" />
      </Svg>
      {children}
    </View>
  );
});
```

---

## 2. `GlassCard` (Solid Frosted Card with Top Specular Rim)

Uses solid opaque fills on Android (`BlurView` gated to `Platform.OS === 'ios'` only when `useBlur` is explicitly enabled) + a `22px` top specular highlight rim + `1px` crisp border + `cardElevation()`.

Key styles:
- `borderRadius: APP_RADIUS.xl` (`26`), `borderWidth: 1`, `overflow: 'hidden'`
- `specularRim`: `position: 'absolute', top: 0, left: 0, right: 0, height: 22`
- Default `tintColors`: `intensity === 'strong' ? [theme.glassFillStrong, theme.glassFill] : theme.cardGradient`

---

## 3. `GlassIconButton` & Header Action Pill Cluster

Two header control styles that pair nicely with large-title screens (`eyebrow` in `FONTS.monoBold` + `30–34px` `FONTS.display` title + accent dot):
- **Circular `GlassIconButton` (`size = 40`):** `borderRadius: size / 2`, `scale: pressed ? 0.92 : 1`, `triggerHaptic('tick')`.
- **Unified Action Pill Cluster:** Horizontal pill (`borderRadius: 999`, `borderWidth: 1`, `backgroundColor: theme.glassFillStrong`) holding 2–3 icon actions separated by `1px` vertical dividers (`theme.borderSubtle`, height `18–20`).

---

## 4. `GlassSegmentedControl` (Liquid Droplet Sliding Thumb)

CRITICAL centering rule: measure width via `onLayout` on the **borderless inner flex row** (`segInnerRow`), *not* the outer tray (`segTray`) that has `padding` and `borderWidth`.

Animation physics:
- Active thumb `translateX`: `Animated.spring(slideAnim, { toValue: activeIdx, stiffness: 320, damping: 26, mass: 0.75, useNativeDriver: true })`
- Squash-and-stretch (`scaleX: [1, 1.09]`, `scaleY: [1, 0.92]`): `Animated.sequence` of `timing(1, 80ms)` + `Animated.spring(0, { tension: 240, friction: 15, useNativeDriver: true })`
- Always call `runningAnimRef.current?.stop()` before starting a new transition and inside `useEffect` cleanup.
- Fire `triggerHaptic('tick')` on switch — do **not** play sound effects on segment taps.

---

## 5. `GlassPillButton`

- Height `44`, `borderRadius: 999`, horizontal padding `18`, icon + `FONTS.semibold` `13.5px` label.
- Variants: `primary` (`theme.primary`), `success` (`theme.success`), `danger` (`theme.danger`), `glass` (`theme.glassFillStrong` + `1px` `theme.border` + `theme.textPrimary`).
- Press feedback: `scale: pressed ? 0.96 : 1`, `opacity: disabled ? 0.42 : pressed ? 0.88 : 1`.

---

## 6. `CelebrationBurst` (Micro-Reward on Key Completions)

Lightweight 8-dot radial burst (`460ms`, `useNativeDriver: true`) anchored around a checkmark/toggle button when a primary action succeeds. Renders `null` when `triggerKey <= 0` so idle items have zero animation overhead.

---

## 7. `ConfirmProvider` + `useConfirm()` (Zero Native `Alert.alert`)

Wrap the app root inside `<ConfirmProvider>` and expose:
- `confirm({ title, message, confirmText?, cancelText?, tone?: 'destructive' | 'warning' | 'info', singleButton?, onConfirm? })`
- `notify(title, message, buttonText = 'Done')`

Visual spec:
- `<Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={closeModal}>`
- Dim scrim: `backgroundColor: theme.overlay` (optional `BlurView` on iOS only)
- Centered solid card: `borderRadius: 26`, `backgroundColor: theme.glassFillStrong`, `borderColor: theme.border`, `elevation: 18`
- Spring enter (`tension: 150, friction: 14`), `130ms` cubic fade-out exit
- Semantic circular icon badge (`Trash2`, `AlertTriangle`, or `Info`) tinted with `roseSoft` / `amberSoft` / `primarySoft`
- Side-by-side equal pill buttons (`Cancel` + action)

---

## 8. `ScreenErrorBoundary`

Wrap complex tabs (especially Settings or native-integration screens) in a class-based React Error Boundary displaying:
- Solid rounded card (`borderRadius: 24`), exact error message, and one-tap **Try again** button that clears `hasError`.

---

## 9. Settings Screen Blueprint

Keep Settings clean, grouped, and uncluttered:
1. **Appearance:** `Light / Dark` segmented toggle + **one compact dropdown** for the 5 accent presets (swatch dot + label, closed by default, opens inline list or modal).
2. **Feedback:** `Haptics` toggle + `Sound effects` toggle (with subtle live preview tick on enable).
3. **Data / Integrations:** Optional cloud sync / permissions (each guarded safely for Expo Go).
4. **About:** App name + version, storage privacy note (e.g., on-device only), developer attribution, license, and tappable repository/site link (`Linking.openURL`).
