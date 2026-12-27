# Hardware Feedback, Persistence, Native Guards & Release Checklist

## 1. Crisp Cross-Platform Haptics (`src/services/haptics.ts`)

On Android, prefer `Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.*)` (real hardware actuator rather than legacy vibrator), falling back to `selectionAsync` / `impactAsync` / `notificationAsync` on iOS or devices missing a specific constant.

Mapping:
| `HapticKind` | Android (`AndroidHaptics.*`) | iOS Fallback |
| :--- | :--- | :--- |
| `tick` | `Segment_Tick` | `selectionAsync()` |
| `light` | `Keyboard_Tap` | `impactAsync(Soft)` |
| `toggleOn` | `Toggle_On` | `impactAsync(Rigid)` |
| `toggleOff` | `Toggle_Off` | `impactAsync(Light)` |
| `medium` | `Context_Click` | `impactAsync(Medium)` |
| `success` / `celebrate` | `Confirm` (`celebrate` adds `+120ms` light follow-up) | `notificationAsync(Success)` |
| `warning` | `Reject` | `notificationAsync(Warning)` |
| `error` | `Reject` | `notificationAsync(Error)` |

Best practices:
- Keep a module-level `hapticsEnabledGlobal` boolean synced from your store for zero-lag checks.
- Throttle rapid non-celebration pulses (`< 28ms`) so quick scrolling or double taps feel crisp.
- Wrap everything in `try / catch` and no-op on `web`.

---

## 2. Lazy, Serialized Audio Chimes (`src/services/soundEffects.ts`)

Use `expo-audio` with tiny synthesized 44.1kHz mono `.wav` assets under `assets/sounds/` (e.g., soft `complete`, `timer`, `alert`, `tick` chimes).

Critical Android / Expo Go rules:
1. **Configure audio mode once:**
   ```ts
   setAudioModeAsync({
     playsInSilentMode: true,
     shouldPlayInBackground: false,
     interruptionMode: 'mixWithOthers',
     allowsRecording: false,
     shouldRouteThroughEarpiece: false,
   });
   ```
2. **Never eagerly create all `AudioPlayer`s on app launch:** Create each player lazily on first use and cache it in a map (`playerCache[name]`). Creating 5+ players at startup stalls Android ExoPlayer / Expo Go.
3. **Wait for `player.isLoaded`** (poll every `25ms`, timeout `250ms`) before calling `seekTo(0)` + `play()`.
4. **Serialize playback per sound key** using a promise queue so rapid taps never collide on async `seekTo(0)`.
5. **Auto-recover on stale players:** In `catch`, call `old.remove()`, recreate the player, wait up to `350ms` for `isLoaded`, and retry once.

---

## 3. Expo Go–Safe Native Module Loading

Whenever an app integrates optional native modules (health SDKs, native OAuth, Bluetooth, biometrics, etc.):

```ts
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform, TurboModuleRegistry } from 'react-native';

function isRunningInExpoGo(): boolean {
  try {
    return (
      Constants?.executionEnvironment === ExecutionEnvironment?.StoreClient ||
      Constants?.appOwnership === 'expo'
    );
  } catch {
    return true;
  }
}

export function loadOptionalTurboModule<T>(turboName: string, loader: () => T): {
  mod: T | null;
  error?: string;
} {
  if (Platform.OS !== 'android' || isRunningInExpoGo()) {
    return { mod: null };
  }
  try {
    // `.get()` returns null safely instead of throwing an invariant crash.
    if (TurboModuleRegistry.get(turboName) == null) {
      return { mod: null, error: `TurboModule "${turboName}" is not registered in this build.` };
    }
    return { mod: loader() };
  } catch (err) {
    return {
      mod: null,
      error: err instanceof Error ? err.message.slice(0, 140) : String(err),
    };
  }
}
```
Always surface the exact diagnostic `error` message rather than swallowing exceptions inside an empty `catch {}`. Also lazy-`require()` native file/picker modules (`expo-document-picker`, `expo-file-system`, `expo-sharing`) inside action handlers instead of top-level imports when targeting Expo Go compatibility.

---

## 4. Offline Persistence & Security Hygiene

- Store app state in `AsyncStorage` under a versioned key (e.g., `@<app_slug>:state_v1`) with debounced writes and graceful JSON fallback on corruption.
- Default settings: `themeMode: 'light'`, `themeAccent: 'blue'`, `hapticsEnabled: true`, `soundsEnabled: true`.
- On any JSON restore / import:
  - Strip `__proto__`, `constructor`, and `prototype` keys recursively.
  - Validate primitive types, finite non-negative numbers, and cap array/object/string sizes.
  - Cap remote HTTP error messages (e.g., `.slice(0, 120)`) before showing them in UI.
- Set `"android": { "allowBackup": false }` in `app.json` for sensitive local data apps.
- Never persist raw pasted OAuth tokens in `AsyncStorage` (keep in React memory only), and never commit `.env*`, keystores (`*.jks`), `google-services.json`, `GoogleService-Info.plist`, or `*backup.json`.

---

## 5. EAS Android APK Release Workflow

- Pin `"appVersionSource": "local"` in `eas.json` and increment `expo.android.versionCode` in `app.json` before every new APK build.
- Use `"buildType": "apk"` under `build.preview` for direct internal phone testing.
- Always run before submitting to EAS:
  1. `npx tsc --noEmit`
  2. `npm ci --dry-run` (catches `package-lock.json` drift before waiting in the EAS queue)
  3. `npx expo export --platform android --output-dir .expo-check` (then remove `.expo-check`)
  4. Secret scan across `src/` and `tests/`
- Submit non-interactively:
  `npx eas-cli build --platform android --profile preview --non-interactive --no-wait`
