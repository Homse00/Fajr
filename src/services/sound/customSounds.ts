import * as DocumentPicker from 'expo-document-picker';
import { CUSTOM_PREFIX, CUSTOM_SOUND_MAX_BYTES } from '@/constants/sounds';
import { readJson, writeJson } from '@/storage/keyValue';
import type { CustomSound, CustomSoundId } from '@/types';
import { deleteSoundFile, soundFileUri, storeSoundFile } from './customSoundFiles';

/**
 * Egna larmljud. Samma kod används på webben, i datorappen och i telefonappen:
 * - listan (namn, id) sparas med övriga inställningar (AsyncStorage / localStorage)
 * - själva ljudfilen sparas av customSoundFiles(.web).ts för respektive plattform
 * - väljaren är expo-document-picker, som fungerar på alla tre
 */
const KEY = 'fajr.customSounds.v1';

const AUDIO_EXT = ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'oga', 'opus', 'flac', 'webm'];

export type AddSoundError = 'tooLarge' | 'notAudio' | 'failed';

export class CustomSoundError extends Error {
  constructor(readonly code: AddSoundError) {
    super(code);
  }
}

interface Stored extends CustomSound {
  /** Filnamnet där ljudet sparades (id + ändelse). */
  fileName: string;
}

export async function listCustomSounds(): Promise<CustomSound[]> {
  return ((await readJson<Stored[]>(KEY)) ?? []).map(({ fileName: _f, ...s }) => s);
}

async function listStored(): Promise<Stored[]> {
  return (await readJson<Stored[]>(KEY)) ?? [];
}

function extOf(name: string): string {
  const m = /\.([a-z0-9]+)$/i.exec(name);
  return m ? m[1]!.toLowerCase() : '';
}

function newId(): CustomSoundId {
  return `${CUSTOM_PREFIX}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Öppnar filväljaren och sparar det valda ljudet. Returnerar null om användaren avbryter.
 * Kastar CustomSoundError om filen är för stor eller inte är ett ljud.
 */
export async function pickCustomSound(): Promise<CustomSound | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true });
  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  const ext = extOf(asset.name);
  const isAudio = asset.mimeType?.startsWith('audio/') || AUDIO_EXT.includes(ext);
  if (!isAudio) throw new CustomSoundError('notAudio');
  const size = asset.size ?? asset.file?.size;
  if (size !== undefined && size > CUSTOM_SOUND_MAX_BYTES) throw new CustomSoundError('tooLarge');

  const id = newId();
  const fileName = `${id.slice(CUSTOM_PREFIX.length)}.${ext || 'mp3'}`;
  try {
    await storeSoundFile(fileName, { uri: asset.uri, file: asset.file });
  } catch {
    throw new CustomSoundError('failed');
  }
  const sound: Stored = {
    id,
    name: asset.name.replace(/\.[^.]+$/, '') || asset.name,
    mimeType: asset.mimeType,
    size,
    addedAt: Date.now(),
    fileName,
  };
  await writeJson(KEY, [...(await listStored()), sound]);
  const { fileName: _f, ...pub } = sound;
  return pub;
}

export async function removeCustomSound(id: CustomSoundId): Promise<void> {
  const all = await listStored();
  const hit = all.find((s) => s.id === id);
  await writeJson(
    KEY,
    all.filter((s) => s.id !== id),
  );
  if (hit) await deleteSoundFile(hit.fileName).catch(() => undefined);
}

/** Adressen som ljudspelaren kan spela, eller null om ljudet har tagits bort. */
export async function customSoundUri(id: CustomSoundId): Promise<string | null> {
  const hit = (await listStored()).find((s) => s.id === id);
  if (!hit) return null;
  try {
    return await soundFileUri(hit.fileName);
  } catch {
    return null;
  }
}
