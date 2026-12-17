/**
 * Filerna för egna ljud på webben och i datorappen. Ljudet sparas i webbläsarens IndexedDB
 * (i datorappen: i FAJR:s egen mapp på datorn), så det finns kvar efter omstart och utan nät.
 * Telefonappen använder customSoundFiles.ts i stället.
 */
export interface PickedFile {
  uri: string;
  /** Själva filen (webben ger alltid en). */
  file?: Blob;
}

const DB = 'fajr-sounds';
const STORE = 'files';
const urls = new Map<string, string>();

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function storeSoundFile(fileName: string, picked: PickedFile): Promise<void> {
  const blob = picked.file ?? (await (await fetch(picked.uri)).blob());
  await run('readwrite', (s) => s.put(blob, fileName));
}

export async function soundFileUri(fileName: string): Promise<string | null> {
  const cached = urls.get(fileName);
  if (cached) return cached;
  const blob = await run<Blob | undefined>('readonly', (s) => s.get(fileName) as IDBRequest<Blob | undefined>);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urls.set(fileName, url);
  return url;
}

export async function deleteSoundFile(fileName: string): Promise<void> {
  const url = urls.get(fileName);
  if (url) URL.revokeObjectURL(url);
  urls.delete(fileName);
  await run('readwrite', (s) => s.delete(fileName));
}
