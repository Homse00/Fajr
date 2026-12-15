import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { soundById } from '@/constants/sounds';
import type { SoundId } from '@/types';

let player: AudioPlayer | null = null;
let current: string | null = null;

/** Spelar ljud även när iPhone står på ljudlöst, så länge FAJR är öppen. */
async function prepareAudio() {
  await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'doNotMix', shouldPlayInBackground: false });
}

export async function playSound(id: SoundId, loop: boolean): Promise<void> {
  stopSound();
  await prepareAudio();
  player = createAudioPlayer(soundById(id).source);
  player.loop = loop;
  player.volume = 1;
  current = id;
  player.play();
}

export function stopSound(): void {
  if (!player) return;
  try {
    player.pause();
    player.remove();
  } catch {
    // Spelaren kan redan vara frigjord.
  }
  player = null;
  current = null;
}

export const playingSound = () => current;

/** Spelar en ljudfil från en adress (t.ex. en adhan från aladhan.com). */
export async function playUrl(url: string, loop = false): Promise<void> {
  stopSound();
  await prepareAudio();
  player = createAudioPlayer({ uri: url });
  player.loop = loop;
  player.volume = 1;
  current = url;
  player.play();
}
