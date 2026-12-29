import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import {
  CalendarClock,
  Code2,
  Database,
  FileCode2,
  GitBranch,
  Table2,
  Terminal,
  Zap,
} from 'lucide-react-native';
import React, { memo, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { triggerHaptic } from '@/services/haptics';
import { useAppTheme } from '@/store/useAppStore';
import { APP_RADIUS, cardElevation } from '@/theme/appTheme';

export const GlassBackdrop = memo(function GlassBackdrop({
  children,
}: {
  children: React.ReactNode;
}) {
  const { theme } = useAppTheme();

  if (theme.isOled) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000000' }}>
        {children}
      </View>
    );
  }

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
        key={`${theme.mode}-${theme.accent}-${theme.glassOrbC}`}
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

export const GlassCard = memo(function GlassCard({
  children,
  style,
  intensity = 'default',
  borderColor,
  gradientColors,
  useBlur = false,
  padding = 16,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: 'default' | 'strong' | 'hero';
  borderColor?: string;
  gradientColors?: [string, string];
  useBlur?: boolean;
  padding?: number;
}) {
  const { theme } = useAppTheme();
  const isHero = intensity === 'hero' || Boolean(gradientColors);
  const fillColors: [string, string] = gradientColors ?? theme.heroGradient;
  const solidBg = intensity === 'strong' ? theme.glassFillStrong : theme.card;
  const resolvedBorder =
    borderColor ?? (intensity === 'hero' ? theme.heroBorder : theme.border);

  return (
    <View
      style={[
        styles.cardBase,
        cardElevation(theme.mode, theme.isOled),
        {
          backgroundColor: solidBg,
          borderColor: resolvedBorder,
        },
        style,
      ]}
    >
      {useBlur && Platform.OS === 'ios' ? (
        <BlurView
          intensity={35}
          tint={theme.glassBlurTint}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {isHero ? (
        <LinearGradient
          colors={fillColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      ) : null}
      <View
        style={[
          styles.specularLine,
          { backgroundColor: theme.glassSpecular },
        ]}
        pointerEvents="none"
      />
      <View style={{ padding }}>{children}</View>
    </View>
  );
});

export function GlassIconButton({
  icon,
  onPress,
  size = 40,
  accessibilityLabel,
  active = false,
}: {
  icon: React.ReactNode;
  onPress: () => void;
  size?: number;
  accessibilityLabel: string;
  active?: boolean;
}) {
  const { theme } = useAppTheme();

  return (
    <Pressable
      onPress={() => {
        triggerHaptic('tick');
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: active ? theme.primarySoft : theme.glassFillStrong,
          borderWidth: 1,
          borderColor: active ? theme.borderAccent : theme.border,
          transform: [{ scale: pressed ? 0.92 : 1 }],
        },
        cardElevation(theme.mode, theme.isOled),
      ]}
    >
      {icon}
    </Pressable>
  );
}

export function HeaderActionCluster({
  actions,
}: {
  actions: {
    key: string;
    icon: React.ReactNode;
    onPress: () => void;
    label: string;
  }[];
}) {
  const { theme } = useAppTheme();
  return (
    <View
      style={[
        styles.clusterPill,
        cardElevation(theme.mode, theme.isOled),
        {
          backgroundColor: theme.glassFillStrong,
          borderColor: theme.border,
        },
      ]}
    >
      {actions.map((action, idx) => (
        <React.Fragment key={action.key}>
          {idx > 0 ? (
            <View
              style={[
                styles.clusterDivider,
                { backgroundColor: theme.borderSubtle },
              ]}
            />
          ) : null}
          <Pressable
            onPress={() => {
              triggerHaptic('tick');
              action.onPress();
            }}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            style={({ pressed }) => [
              styles.clusterBtn,
              { opacity: pressed ? 0.65 : 1 },
            ]}
          >
            {action.icon}
          </Pressable>
        </React.Fragment>
      ))}
    </View>
  );
}

export interface SegmentedOption<T extends string> {
  key: T;
  label: string;
  badge?: number;
}

export function GlassSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme, fonts } = useAppTheme();
  const [innerWidth, setInnerWidth] = useState(0);
  const activeIdx = Math.max(
    0,
    options.findIndex((o) => o.key === value)
  );
  const slideAnim = useRef(new Animated.Value(activeIdx)).current;
  const stretchAnim = useRef(new Animated.Value(0)).current;
  const prevIdxRef = useRef(activeIdx);
  const runningRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    const moved = prevIdxRef.current !== activeIdx;
    prevIdxRef.current = activeIdx;
    runningRef.current?.stop();

    if (!moved) {
      slideAnim.setValue(activeIdx);
      stretchAnim.setValue(0);
      return;
    }

    stretchAnim.setValue(0);
    const anim = Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: activeIdx,
        stiffness: 320,
        damping: 26,
        mass: 0.75,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(stretchAnim, {
          toValue: 1,
          duration: 80,
          useNativeDriver: true,
        }),
        Animated.spring(stretchAnim, {
          toValue: 0,
          tension: 240,
          friction: 15,
          useNativeDriver: true,
        }),
      ]),
    ]);
    runningRef.current = anim;
    anim.start();

    return () => anim.stop();
  }, [activeIdx, slideAnim, stretchAnim]);

  const count = Math.max(1, options.length);
  const slotWidth = innerWidth > 0 ? innerWidth / count : 0;
  const translateX =
    slotWidth > 0
      ? slideAnim.interpolate({
          inputRange: options.map((_, i) => i),
          outputRange: options.map((_, i) => i * slotWidth),
        })
      : 0;
  const scaleX = stretchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.09],
  });
  const scaleY = stretchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.92],
  });

  return (
    <View
      style={[
        styles.segTray,
        {
          backgroundColor: theme.glassFillInset,
          borderColor: theme.border,
        },
        style,
      ]}
    >
      <View
        style={styles.segInnerRow}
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
              styles.segThumb,
              {
                width: slotWidth,
                backgroundColor: theme.primary,
                transform: [{ translateX }, { scaleX }, { scaleY }],
              },
            ]}
          >
            <LinearGradient
              colors={['rgba(255,255,255,0.32)', 'rgba(255,255,255,0)']}
              style={styles.thumbSheen}
            />
          </Animated.View>
        ) : null}

        {options.map((opt) => {
          const active = opt.key === value;
          return (
            <Pressable
              key={opt.key}
              onPress={() => {
                if (!active) {
                  triggerHaptic('tick');
                  onChange(opt.key);
                }
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={styles.segOption}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
                style={[
                  styles.segLabel,
                  {
                    color: active ? '#FFFFFF' : theme.textSecondary,
                    fontFamily: active ? fonts.semibold : fonts.medium,
                    fontSize: options.length >= 4 ? 11.4 : 12.5,
                  },
                ]}
              >
                {opt.label}
                {typeof opt.badge === 'number' && opt.badge > 0 ? ` (${opt.badge})` : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function GlassPillButton({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled = false,
  fullWidth = false,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: React.ReactNode;
  variant?: 'primary' | 'success' | 'danger' | 'glass';
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme, fonts } = useAppTheme();

  const bg =
    variant === 'primary'
      ? theme.primary
      : variant === 'success'
        ? theme.success
        : variant === 'danger'
          ? theme.danger
          : theme.glassFillStrong;

  const fg = variant === 'glass' ? theme.textPrimary : '#FFFFFF';
  const borderColor = variant === 'glass' ? theme.border : 'transparent';

  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        triggerHaptic('tick');
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.pillBtn,
        fullWidth ? { flex: 1 } : null,
        {
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === 'glass' ? 1 : 0,
          opacity: disabled ? 0.42 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        },
        style,
      ]}
    >
      {icon}
      <Text
        numberOfLines={1}
        style={[styles.pillLabel, { color: fg, fontFamily: fonts.semibold }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const BURST_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export function CelebrationBurst({
  triggerKey,
  color,
  size = 56,
}: {
  triggerKey: number;
  color: string;
  size?: number;
}) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (triggerKey <= 0) return;
    progress.setValue(0);
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: 460,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [progress, triggerKey]);

  if (triggerKey <= 0) return null;

  const radius = size * 0.55;
  const opacity = progress.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0, 1, 0],
  });

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {BURST_ANGLES.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const tx = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, Math.cos(rad) * radius],
        });
        const ty = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, Math.sin(rad) * radius],
        });
        const scale = progress.interpolate({
          inputRange: [0, 0.4, 1],
          outputRange: [0.3, 1.1, 0.2],
        });
        return (
          <Animated.View
            key={deg}
            style={{
              position: 'absolute',
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: color,
              opacity,
              transform: [{ translateX: tx }, { translateY: ty }, { scale }],
            }}
          />
        );
      })}
    </View>
  );
}

export function ProgressRing({
  progress,
  size = 86,
  strokeWidth = 8,
  color,
  trackColor,
  children,
}: {
  progress: number; // 0..100
  size?: number;
  strokeWidth?: number;
  color: string;
  trackColor: string;
  children?: React.ReactNode;
}) {
  const clamped = Math.max(0, Math.min(100, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.ringCenter}>{children}</View>
    </View>
  );
}

export function ModuleIcon({
  name,
  color,
  size = 18,
}: {
  name: string;
  color: string;
  size?: number;
}) {
  switch (name) {
    case 'terminal':
      return <Terminal size={size} color={color} strokeWidth={2.1} />;
    case 'code-2':
      return <Code2 size={size} color={color} strokeWidth={2.1} />;
    case 'database':
      return <Database size={size} color={color} strokeWidth={2.1} />;
    case 'zap':
      return <Zap size={size} color={color} strokeWidth={2.1} />;
    case 'table-2':
      return <Table2 size={size} color={color} strokeWidth={2.1} />;
    case 'calendar-clock':
      return <CalendarClock size={size} color={color} strokeWidth={2.1} />;
    case 'file-code-2':
      return <FileCode2 size={size} color={color} strokeWidth={2.1} />;
    case 'git-branch':
    default:
      return <GitBranch size={size} color={color} strokeWidth={2.1} />;
  }
}

const styles = StyleSheet.create({
  cardBase: {
    borderRadius: APP_RADIUS.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  specularLine: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
  },
  clusterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    height: 40,
    paddingHorizontal: 4,
  },
  clusterDivider: {
    width: 1,
    height: 18,
  },
  clusterBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segTray: {
    borderRadius: 999,
    borderWidth: 1,
    padding: 4,
  },
  segInnerRow: {
    flexDirection: 'row',
    position: 'relative',
    width: '100%',
  },
  segThumb: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 999,
    overflow: 'hidden',
  },
  thumbSheen: {
    position: 'absolute',
    top: 0,
    left: 8,
    right: 8,
    height: 14,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  segOption: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  segLabel: {
    fontSize: 12.5,
    letterSpacing: 0.1,
  },
  pillBtn: {
    height: 44,
    borderRadius: 999,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pillLabel: {
    fontSize: 13.5,
  },
  ringCenter: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
