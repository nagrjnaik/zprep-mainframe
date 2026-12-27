import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { FONTS } from '@/theme/typography';

export function LaunchSplash({
  accentColor,
  displayFont = FONTS.display,
  monoFont = FONTS.mono,
  onFinish,
}: {
  accentColor: string;
  displayFont?: string;
  monoFont?: string;
  onFinish: () => void;
}) {
  const curtainOpacity = useRef(new Animated.Value(1)).current;
  const curtainScale = useRef(new Animated.Value(1)).current;
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.65)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textY = useRef(new Animated.Value(12)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const seq = Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 190,
          friction: 13,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(ring1, {
          toValue: 1,
          duration: 460,
          useNativeDriver: true,
        }),
        Animated.timing(ring2, {
          toValue: 1,
          duration: 540,
          useNativeDriver: true,
        }),
        Animated.timing(textY, {
          toValue: 0,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(140),
      Animated.parallel([
        Animated.timing(curtainOpacity, {
          toValue: 0,
          duration: 230,
          useNativeDriver: true,
        }),
        Animated.timing(curtainScale, {
          toValue: 1.04,
          duration: 230,
          useNativeDriver: true,
        }),
      ]),
    ]);

    seq.start(({ finished }) => {
      if (finished) onFinish();
    });

    return () => seq.stop();
  }, [curtainOpacity, curtainScale, logoOpacity, logoScale, onFinish, ring1, ring2, textOpacity, textY]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.container,
        {
          backgroundColor: accentColor,
          opacity: curtainOpacity,
          transform: [{ scale: curtainScale }],
        },
      ]}
    >
      <LinearGradient
        colors={['rgba(255,255,255,0.24)', 'rgba(0,0,0,0.16)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <Animated.View
        style={[
          styles.ring,
          {
            opacity: ring1.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 0.45, 0] }),
            transform: [{ scale: ring1.interpolate({ inputRange: [0, 1], outputRange: [0.65, 2.35] }) }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.ring,
          {
            opacity: ring2.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 0.3, 0] }),
            transform: [{ scale: ring2.interpolate({ inputRange: [0, 1], outputRange: [0.55, 3.1] }) }],
          },
        ]}
      />

      <Animated.View
        style={[
          styles.orb,
          { opacity: logoOpacity, transform: [{ scale: logoScale }] },
        ]}
      >
        <Svg width={56} height={56} viewBox="0 0 64 64">
          <Path d="M46 16 L18 48" stroke="rgba(255,255,255,0.72)" strokeWidth="7" strokeLinecap="round" />
          <Rect x="10" y="11" width="44" height="10" rx="5" fill="#FFFFFF" />
          <Rect x="15" y="27" width="34" height="10" rx="5" fill="rgba(255,255,255,0.68)" />
          <Rect x="10" y="43" width="44" height="10" rx="5" fill="#FFFFFF" />
          <Circle cx="49" cy="16" r="2.6" fill="#4FD1A5" />
        </Svg>
      </Animated.View>

      <Animated.View
        style={[
          styles.wordWrap,
          { opacity: textOpacity, transform: [{ translateY: textY }] },
        ]}
      >
        <Text style={[styles.wordmark, { fontFamily: displayFont }]}>zPrep.</Text>
        <Text style={[styles.tagline, { fontFamily: monoFont }]}>OFFLINE Z/OS MASTERY</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  ring: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  orb: {
    width: 96,
    height: 96,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.20)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  wordWrap: {
    alignItems: 'center',
  },
  wordmark: {
    fontFamily: FONTS.display,
    fontSize: 36,
    color: '#FFFFFF',
    letterSpacing: -1.1,
  },
  tagline: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    color: 'rgba(255,255,255,0.88)',
    letterSpacing: 1.8,
    marginTop: 4,
  },
});
