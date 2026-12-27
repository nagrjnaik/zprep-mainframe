import { LinearGradient } from 'expo-linear-gradient';
import {
  BookOpen,
  ClipboardCheck,
  FlaskConical,
  Home,
  Layers,
  RotateCcw,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { triggerHaptic } from '@/services/haptics';
import { useAppStore } from '@/store/useAppStore';
import { cardElevation } from '@/theme/appTheme';

interface DockRoute {
  key: string;
  name: string;
  params?: object;
}

export interface FloatingDockProps {
  state: {
    index: number;
    routes: DockRoute[];
  };
  navigation?: {
    emit?: (event: { type: string; target: string; canPreventDefault: boolean }) => { defaultPrevented?: boolean } | undefined;
    navigate?: (name: string, params?: object) => void;
  };
  emitter?: {
    emit?: (event: { type: string; target: string; canPreventDefault: boolean }) => { defaultPrevented?: boolean } | undefined;
  };
  navigateToTab?: (routeKey: string) => void;
}

const TAB_CONFIG: Record<string, { label: string; icon: (color: string, active: boolean) => React.ReactNode }> = {
  index: {
    label: 'Home',
    icon: (color, active) => <Home size={18} color={color} strokeWidth={active ? 2.4 : 2} />,
  },
  modules: {
    label: 'Learn',
    icon: (color, active) => <BookOpen size={18} color={color} strokeWidth={active ? 2.4 : 2} />,
  },
  labs: {
    label: 'Labs',
    icon: (color, active) => <FlaskConical size={18} color={color} strokeWidth={active ? 2.4 : 2} />,
  },
  cards: {
    label: 'Cards',
    icon: (color, active) => <Layers size={18} color={color} strokeWidth={active ? 2.4 : 2} />,
  },
  quiz: {
    label: 'Quiz',
    icon: (color, active) => <ClipboardCheck size={18} color={color} strokeWidth={active ? 2.4 : 2} />,
  },
  review: {
    label: 'Review',
    icon: (color, active) => <RotateCcw size={18} color={color} strokeWidth={active ? 2.4 : 2} />,
  },
};

export function FloatingDockTabBar({
  state,
  navigation,
  emitter,
  navigateToTab,
}: FloatingDockProps) {
  const { theme, fonts, overall } = useAppStore();
  const insets = useSafeAreaInsets();
  const [innerWidth, setInnerWidth] = useState(0);

  const visibleRoutes = useMemo(
    () => state.routes.filter((r) => Boolean(TAB_CONFIG[r.name])),
    [state.routes]
  );

  const activeRoute = state.routes[state.index];
  // When on a hidden route like `settings`, keep dock hidden cleanly
  const activeVisibleIndex = visibleRoutes.findIndex((r) => r.key === activeRoute?.key);
  const isHiddenRoute = activeVisibleIndex < 0;
  const safeIndex = Math.max(0, activeVisibleIndex);

  const slideAnim = useRef(new Animated.Value(safeIndex)).current;
  const dropStretch = useRef(new Animated.Value(0)).current;
  const prevIdxRef = useRef(safeIndex);
  const runningAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    const moved = prevIdxRef.current !== safeIndex;
    prevIdxRef.current = safeIndex;
    runningAnimRef.current?.stop();

    if (!moved) {
      slideAnim.setValue(safeIndex);
      dropStretch.setValue(0);
      return;
    }

    dropStretch.setValue(0);
    const anim = Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: safeIndex,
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
  }, [dropStretch, safeIndex, slideAnim]);

  if (isHiddenRoute || visibleRoutes.length === 0) {
    return null;
  }

  const slotWidth = innerWidth > 0 ? innerWidth / visibleRoutes.length : 0;
  const translateX =
    slotWidth > 0
      ? slideAnim.interpolate({
          inputRange: visibleRoutes.map((_, i) => i),
          outputRange: visibleRoutes.map((_, i) => i * slotWidth),
        })
      : 0;
  const dropletScaleX = dropStretch.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.12],
  });
  const dropletScaleY = dropStretch.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.91],
  });

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.dockOuter,
        { bottom: Math.max(10, insets.bottom + 8) },
      ]}
    >
      <View
        style={[
          styles.dock,
          cardElevation(theme.mode, theme.isOled),
          {
            backgroundColor: theme.tabBarBg,
            borderColor: theme.border,
            elevation: theme.isOled ? 0 : 10,
          },
        ]}
      >
        <View
          style={styles.dockInnerRow}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0 && Math.abs(w - innerWidth) > 0.5) {
              setInnerWidth(w);
            }
          }}
        >
          {slotWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.activeCapsule,
                {
                  width: slotWidth,
                  backgroundColor: theme.primary,
                  transform: [
                    { translateX },
                    { scaleX: dropletScaleX },
                    { scaleY: dropletScaleY },
                  ],
                },
              ]}
            >
              <LinearGradient
                colors={['rgba(255,255,255,0.34)', 'rgba(255,255,255,0)']}
                style={styles.capsuleSheen}
              />
            </Animated.View>
          ) : null}

          {visibleRoutes.map((route, idx) => {
            const isFocused = idx === safeIndex;
            const cfg = TAB_CONFIG[route.name];
            const color = isFocused ? '#FFFFFF' : theme.textMuted;
            const showBadge = route.name === 'review' && overall.reviewQueueTotal > 0 && !isFocused;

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

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                accessibilityRole="tab"
                accessibilityState={{ selected: isFocused }}
                accessibilityLabel={cfg.label}
                style={styles.dockItem}
              >
                <View style={styles.iconWrap}>
                  {cfg.icon(color, isFocused)}
                  {showBadge ? (
                    <View
                      style={[
                        styles.badgeDot,
                        {
                          backgroundColor: theme.danger,
                          borderColor: theme.tabBarBg,
                        },
                      ]}
                    />
                  ) : null}
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    {
                      color,
                      fontFamily: isFocused ? fonts.semibold : fonts.medium,
                    },
                  ]}
                >
                  {cfg.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockOuter: {
    position: 'absolute',
    left: 12,
    right: 12,
    alignItems: 'center',
  },
  dock: {
    width: '100%',
    maxWidth: 444,
    borderRadius: 32,
    borderWidth: 1,
    padding: 5,
  },
  dockInnerRow: {
    flexDirection: 'row',
    position: 'relative',
    width: '100%',
  },
  activeCapsule: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 27,
    overflow: 'hidden',
  },
  capsuleSheen: {
    position: 'absolute',
    top: 0,
    left: 6,
    right: 6,
    height: 16,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
  },
  dockItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8.5,
    gap: 2,
    zIndex: 1,
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDot: {
    position: 'absolute',
    top: -2,
    right: -5,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  label: {
    fontSize: 9.2,
    letterSpacing: 0.05,
  },
});
