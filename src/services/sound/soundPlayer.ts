import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioSource } from 'expo-audio';
import { isCustomSound, soundById } from '@/constants/sounds';
import type { SoundId } from '@/types';
import { customSoundUri } from './customSounds';

let player: AudioPlayer | null = null;
let current: string | null = null;
/** Ökar vid varje start/stopp så att ett långsamt laddat ljud inte startar efter att det stoppats. */
let generation = 0;

/** Spelar ljud även när iPhone står på ljudlöst, så länge FAJR är öppen. */
async function prepareAudio() {
  await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'doNotMix', shouldPlayInBackground: false });
}

/** Var ljudet finns. Ett eget ljud som har tagits bort ersätts med standardljudet. */
export async function resolveSoundSource(id: SoundId): Promise<AudioSource> {
  if (isCustomSound(id)) {
    const uri = await customSoundUri(id).catch(() => null);
    if (uri) return { uri };
  }
  return soundById(id).source;
}

async function start(key: string, source: () => Promise<AudioSource>, loop: boolean): Promise<void> {
  stopSound();
  const gen = generation;
  await prepareAudio();
  const src = await source();
  if (gen !== generation) return;
  player = createAudioPlayer(src);
  player.loop = loop;
  player.volume = 1;
  current = key;
  player.play();
}

export async function playSound(id: SoundId, loop: boolean): Promise<void> {
  await start(id, () => resolveSoundSource(id), loop);
}

export function stopSound(): void {
  generation += 1;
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
  await start(url, async () => ({ uri: url }), loop);
}
