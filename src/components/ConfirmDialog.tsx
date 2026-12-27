import { BlurView } from 'expo-blur';
import { AlertTriangle, Info, Trash2 } from 'lucide-react-native';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { triggerHaptic } from '@/services/haptics';
import { useAppTheme } from '@/store/useAppStore';
import { APP_RADIUS } from '@/theme/appTheme';
import { FONTS } from '@/theme/typography';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  tone?: 'destructive' | 'warning' | 'info';
  singleButton?: boolean;
  onConfirm?: () => void;
}

interface ConfirmContextValue {
  confirm: (options: ConfirmOptions) => void;
  notify: (title: string, message: string, buttonText?: string) => void;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const { theme, fonts } = useAppTheme();
  const [visible, setVisible] = useState(false);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const closingRef = useRef(false);

  const openModal = useCallback((next: ConfirmOptions) => {
    closingRef.current = false;
    setOptions(next);
    setVisible(true);
  }, []);

  useEffect(() => {
    if (!visible) return;
    fadeAnim.setValue(0);
    scaleAnim.setValue(0.92);
    const anim = Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 150,
        friction: 14,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [fadeAnim, scaleAnim, visible]);

  const closeModal = useCallback(
    (after?: () => void) => {
      if (closingRef.current) return;
      closingRef.current = true;
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 130,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.94,
          duration: 130,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setVisible(false);
        setOptions(null);
        closingRef.current = false;
        after?.();
      });
    },
    [fadeAnim, scaleAnim]
  );

  const confirm = useCallback(
    (opts: ConfirmOptions) => {
      triggerHaptic(opts.tone === 'destructive' ? 'warning' : 'light');
      openModal(opts);
    },
    [openModal]
  );

  const notify = useCallback(
    (title: string, message: string, buttonText = 'Done') => {
      triggerHaptic('light');
      openModal({
        title,
        message,
        confirmText: buttonText,
        tone: 'info',
        singleButton: true,
      });
    },
    [openModal]
  );

  const tone = options?.tone ?? 'info';
  const badgeBg =
    tone === 'destructive'
      ? theme.dangerSoft
      : tone === 'warning'
        ? theme.warningSoft
        : theme.primarySoft;
  const badgeColor =
    tone === 'destructive'
      ? theme.danger
      : tone === 'warning'
        ? theme.warning
        : theme.primary;

  return (
    <ConfirmContext.Provider value={{ confirm, notify }}>
      {children}
      <Modal
        visible={visible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => closeModal()}
      >
        <Animated.View
          style={[
            styles.backdrop,
            { backgroundColor: theme.overlay, opacity: fadeAnim },
          ]}
        >
          {Platform.OS === 'ios' ? (
            <BlurView
              intensity={22}
              tint={theme.glassBlurTint}
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          <Pressable style={StyleSheet.absoluteFill} onPress={() => closeModal()} />
          <Animated.View
            style={[
              styles.card,
              {
                backgroundColor: theme.glassFillStrong,
                borderColor: theme.border,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <View style={[styles.iconBadge, { backgroundColor: badgeBg }]}>
              {tone === 'destructive' ? (
                <Trash2 size={22} color={badgeColor} />
              ) : tone === 'warning' ? (
                <AlertTriangle size={22} color={badgeColor} />
              ) : (
                <Info size={22} color={badgeColor} />
              )}
            </View>
            <Text style={[styles.title, { color: theme.textPrimary, fontFamily: fonts.display }]}>
              {options?.title}
            </Text>
            <Text style={[styles.message, { color: theme.textSecondary, fontFamily: fonts.regular }]}>
              {options?.message}
            </Text>

            <View style={styles.actions}>
              {!options?.singleButton ? (
                <Pressable
                  onPress={() => {
                    triggerHaptic('tick');
                    closeModal();
                  }}
                  style={({ pressed }) => [
                    styles.btn,
                    {
                      backgroundColor: theme.glassFillInset,
                      borderWidth: 1,
                      borderColor: theme.border,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.btnText, { color: theme.textPrimary, fontFamily: fonts.semibold }]}>
                    {options?.cancelText ?? 'Cancel'}
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => {
                  triggerHaptic(tone === 'destructive' ? 'medium' : 'tick');
                  const fn = options?.onConfirm;
                  closeModal(fn);
                }}
                style={({ pressed }) => [
                  styles.btn,
                  {
                    backgroundColor: badgeColor,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={[styles.btnText, { color: '#FFFFFF', fontFamily: fonts.semibold }]}>
                  {options?.confirmText ?? 'Confirm'}
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmContextValue {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error('useConfirm must be used inside ConfirmProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: APP_RADIUS.xl,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
    elevation: 18,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 20,
    textAlign: 'center',
    letterSpacing: -0.4,
    marginBottom: 8,
  },
  message: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 22,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  btn: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontFamily: FONTS.semibold,
    fontSize: 14,
  },
});
