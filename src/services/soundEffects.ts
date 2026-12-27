import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Platform } from 'react-native';

export type SoundName = 'complete' | 'correct' | 'wrong' | 'flip';

const SOUND_SOURCES: Record<SoundName, number> = {
  complete: require('../../assets/sounds/complete.wav'),
  correct: require('../../assets/sounds/correct.wav'),
  wrong: require('../../assets/sounds/wrong.wav'),
  flip: require('../../assets/sounds/flip.wav'),
};

let soundsEnabledGlobal = true;
let audioModeConfigured = false;
const playerCache: Partial<Record<SoundName, AudioPlayer>> = {};
const playQueues: Partial<Record<SoundName, Promise<void>>> = {};

export function setSoundsEnabled(enabled: boolean): void {
  soundsEnabledGlobal = enabled;
}

async function ensureAudioMode(): Promise<void> {
  if (audioModeConfigured || Platform.OS === 'web') return;
  audioModeConfigured = true;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'mixWithOthers',
      allowsRecording: false,
      shouldRouteThroughEarpiece: false,
    });
  } catch {
    audioModeConfigured = false;
  }
}

function getOrCreatePlayer(name: SoundName): AudioPlayer {
  const existing = playerCache[name];
  if (existing) return existing;
  const player = createAudioPlayer(SOUND_SOURCES[name]);
  playerCache[name] = player;
  return player;
}

async function waitUntilLoaded(player: AudioPlayer, timeoutMs: number): Promise<boolean> {
  const start = Date.now();
  while (!player.isLoaded) {
    if (Date.now() - start >= timeoutMs) return false;
    await new Promise((res) => setTimeout(res, 25));
  }
  return true;
}

async function playInternal(name: SoundName): Promise<void> {
  if (!soundsEnabledGlobal || Platform.OS === 'web') return;
  await ensureAudioMode();

  try {
    const player = getOrCreatePlayer(name);
    await waitUntilLoaded(player, 250);
    await player.seekTo(0);
    player.play();
  } catch {
    try {
      const stale = playerCache[name];
      if (stale) {
        stale.remove();
        delete playerCache[name];
      }
      const fresh = getOrCreatePlayer(name);
      await waitUntilLoaded(fresh, 350);
      await fresh.seekTo(0);
      fresh.play();
    } catch {
      // Silently ignore audio recovery failure on restricted environments
    }
  }
}

export function playSound(name: SoundName): void {
  if (!soundsEnabledGlobal || Platform.OS === 'web') return;
  const prev = playQueues[name] ?? Promise.resolve();
  const next = prev
    .catch(() => {})
    .then(() => playInternal(name));
  playQueues[name] = next;
}
