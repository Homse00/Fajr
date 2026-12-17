import { Directory, File, Paths } from 'expo-file-system';

/**
 * Filerna för egna ljud i telefonappen (iPhone/Android).
 * Ljudet kopieras in i appens egen mapp, så det finns kvar även om originalet tas bort.
 * Webben och datorappen använder customSoundFiles.web.ts i stället.
 */
const dir = () => new Directory(Paths.document, 'sounds');

export interface PickedFile {
  uri: string;
  /** Finns bara på webben. */
  file?: Blob;
}

export async function storeSoundFile(fileName: string, picked: PickedFile): Promise<void> {
  const d = dir();
  if (!d.exists) d.create({ intermediates: true });
  const target = new File(d, fileName);
  if (target.exists) target.delete();
  new File(picked.uri).copy(target);
}

export async function soundFileUri(fileName: string): Promise<string | null> {
  const f = new File(dir(), fileName);
  return f.exists ? f.uri : null;
}

export async function deleteSoundFile(fileName: string): Promise<void> {
  const f = new File(dir(), fileName);
  if (f.exists) f.delete();
}
