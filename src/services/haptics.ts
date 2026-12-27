import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export type HapticKind =
  | 'tick'
  | 'light'
  | 'toggleOn'
  | 'toggleOff'
  | 'medium'
  | 'success'
  | 'celebrate'
  | 'warning'
  | 'error';

let hapticsEnabledGlobal = true;
let lastPulseMs = 0;

export function setHapticsEnabled(enabled: boolean): void {
  hapticsEnabledGlobal = enabled;
}

export function triggerHaptic(kind: HapticKind): void {
  if (!hapticsEnabledGlobal || Platform.OS === 'web') return;

  const now = Date.now();
  if (kind !== 'celebrate' && now - lastPulseMs < 28) {
    return;
  }
  lastPulseMs = now;

  void (async () => {
    try {
      if (Platform.OS === 'android' && typeof Haptics.performAndroidHapticsAsync === 'function') {
        const map: Record<HapticKind, Haptics.AndroidHaptics> = {
          tick: Haptics.AndroidHaptics.Segment_Tick,
          light: Haptics.AndroidHaptics.Keyboard_Tap,
          toggleOn: Haptics.AndroidHaptics.Toggle_On,
          toggleOff: Haptics.AndroidHaptics.Toggle_Off,
          medium: Haptics.AndroidHaptics.Context_Click,
          success: Haptics.AndroidHaptics.Confirm,
          celebrate: Haptics.AndroidHaptics.Confirm,
          warning: Haptics.AndroidHaptics.Reject,
          error: Haptics.AndroidHaptics.Reject,
        };
        const type = map[kind];
        if (type) {
          await Haptics.performAndroidHapticsAsync(type);
          if (kind === 'celebrate') {
            setTimeout(() => {
              void Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Keyboard_Tap).catch(() => {});
            }, 120);
          }
          return;
        }
      }

      switch (kind) {
        case 'tick':
          await Haptics.selectionAsync();
          break;
        case 'light':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
          break;
        case 'toggleOn':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
          break;
        case 'toggleOff':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
        case 'medium':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          break;
        case 'success':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          break;
        case 'celebrate':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setTimeout(() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          }, 120);
          break;
        case 'warning':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          break;
        case 'error':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          break;
      }
    } catch {
      // Ignore haptics errors on unsupported devices/emulators
    }
  })();
}
