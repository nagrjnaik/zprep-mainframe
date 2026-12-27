# Floating Droplet Dock, Launch Splash & Motion Physics

## 1. Floating Pill Tab Dock (`FloatingDockTabBar`)

Build with Expo Router `<Tabs tabBar={renderFloatingDock} screenOptions={{ headerShown: false, lazy: true, sceneStyle: { backgroundColor: theme.bg } }}>`.

### Critical Expo Router v58+ Compatibility
Handle both `emitter` and `navigateToTab` cleanly inside `onPress`:
```ts
const onPress = () => {
  const eventEmitter = emitter ?? navigation;
  const event = eventEmitter?.emit?.({
    type: 'tabPress',
    target: route.key,
    canPreventDefault: true,
  });
  if (!isFocused && !event?.defaultPrevented) {
    triggerHaptic('tick');
    if (typeof navigateToTab === 'function') {
      navigateToTab(route.key);
    } else {
      navigation?.navigate?.(route.name, route.params);
    }
  }
};
```

### Centering & Droplet Layout Spec
- **Outer container (`dockOuter`):** `position: 'absolute'`, `left: 12`, `right: 12`, `bottom: Math.max(10, insets.bottom + 8)`, `alignItems: 'center'`, `pointerEvents: 'box-none'`.
- **Pill shell (`dock`):** `width: '100%'`, `maxWidth: 444`, `borderRadius: 32`, `borderWidth: 1`, `padding: 5`, `backgroundColor: theme.tabBarBg`, `borderColor: theme.border`, `elevation: 10`.
- **Inner measurement row (`dockInnerRow`):** `flexDirection: 'row'`, `position: 'relative'`, `width: '100%'` — **no border and no padding**. Measure `slotWidth = innerWidth / visibleRoutes.length` from this row's `onLayout`.
- **Active droplet capsule (`activeCapsule`):** `position: 'absolute'`, `top: 0`, `bottom: 0`, `left: 0`, `width: slotWidth`, `borderRadius: 27`, `overflow: 'hidden'`, `backgroundColor: theme.primary`. Add a top glossy sheen (`LinearGradient` from `rgba(255,255,255,0.34)` to `transparent`, `height: 16`, `left: 6`, `right: 6`).
- **Tab item (`dockItem`):** `flex: 1`, `alignItems: 'center'`, `justifyContent: 'center'`, `paddingVertical: 8.5`, `gap: 2`, `zIndex: 1`. Active icon & label color is `#FFFFFF`; inactive is `theme.textMuted`. Label size `9.8px`, `numberOfLines={1}`. Keep **3–6 tabs** maximum for crisp proportions.

### Droplet Motion Physics (Crash-Safe)
```ts
useEffect(() => {
  const moved = prevIdxRef.current !== activeVisibleIndex;
  prevIdxRef.current = activeVisibleIndex;
  runningAnimRef.current?.stop();

  if (!moved) {
    slideAnim.setValue(activeVisibleIndex);
    dropStretch.setValue(0);
    return;
  }

  dropStretch.setValue(0);
  const anim = Animated.parallel([
    Animated.spring(slideAnim, {
      toValue: activeVisibleIndex,
      stiffness: 320,
      damping: 26,
      mass: 0.75,
      useNativeDriver: true,
    }),
    Animated.sequence([
      Animated.timing(dropStretch, {
        toValue: 1,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.spring(dropStretch, {
        toValue: 0,
        tension: 240,
        friction: 15,
        useNativeDriver: true,
      }),
    ]),
  ]);
  runningAnimRef.current = anim;
  anim.start();

  return () => anim.stop();
}, [activeVisibleIndex, dropStretch, slideAnim]);
```
- `dropletScaleX`: `dropStretch` `[0, 1]` → `[1, 1.12]`
- `dropletScaleY`: `dropStretch` `[0, 1]` → `[1, 0.91]`
- Do **not** conditionally swap animated `transform: [{ scale: isFocused ? anim : 1 }]` on individual icons — it causes flicker/freezes in Expo Go during rapid switching.

---

## 2. Launch Splash Reveal (`LaunchSplash.tsx`)

Show a snappy `~680ms` native-driver overlay right after fonts load & hydration finishes (`StatusBar` set to `'light'` while visible):
1. Full-screen `accentColor` curtain with subtle diagonal sheen (`rgba(255,255,255,0.24)` → `rgba(0,0,0,0.16)`).
2. Two concentric translucent outline rings expanding smoothly (`scale: 0.65 → 2.35`, `0.55 → 3.1`) while fading to `0`.
3. Rounded frosted icon orb (`96×96`, `borderRadius: 30`) containing a custom domain SVG emblem pops in (`spring`, `tension: 190, friction: 13`).
4. Wordmark (`Space Grotesk`, `36px`) + uppercase mono tagline (`9.5px`, `letterSpacing: 1.8`) glide up (`translateY: 12 → 0`).
5. Hold `140ms`, then fade curtain `1 → 0` with subtle `scale: 1 → 1.04` over `230ms` and unmount via `onFinish()`.

Keep `pointerEvents="none"` on the overlay and return `() => seq.stop()` from `useEffect` cleanup.

---

## 3. Safe Animation Rules Summary

| Rule | Why |
| :--- | :--- |
| Never mix `tension`/`friction` with `stiffness`/`damping`/`mass` or `bounciness`/`speed` in the same `Animated.spring()` | Triggers fatal `Invariant Violation` crash in React Native |
| Prefer `useNativeDriver: true` for `transform` and `opacity` | Smooth 60fps transitions with zero JS thread jank |
| Zero infinite `Animated.loop()`s in background/inactive screens | Prevents Expo Go UI stalls and drains battery |
| Always set `lazy: true` on `<Tabs>` | Keeps startup instant and memory light |
| Always define `renderFloatingDock` outside `ThemedNavigation` | Avoids remounting the dock on every parent state update |
| Always stop previous `Animated.CompositeAnimation` refs before starting a new one | Prevents overlapping fights during rapid taps |
