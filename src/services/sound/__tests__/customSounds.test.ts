import * as DocumentPicker from 'expo-document-picker';
import { CUSTOM_SOUND_MAX_BYTES } from '@/constants/sounds';
import { CustomSoundError, customSoundUri, listCustomSounds, pickCustomSound, removeCustomSound } from '../customSounds';

const mockFiles = new Map<string, string>();
jest.mock('../customSoundFiles', () => ({
  storeSoundFile: jest.fn(async (name: string, p: { uri: string }) => void mockFiles.set(name, p.uri)),
  soundFileUri: jest.fn(async (name: string) => (mockFiles.has(name) ? `file:///sounds/${name}` : null)),
  deleteSoundFile: jest.fn(async (name: string) => void mockFiles.delete(name)),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));

const pick = DocumentPicker.getDocumentAsync as jest.Mock;
const asset = (over: Partial<DocumentPicker.DocumentPickerAsset> = {}) => ({
  canceled: false,
  assets: [{ name: 'Min adhan.mp3', uri: 'file:///cache/a.mp3', mimeType: 'audio/mpeg', size: 1000, lastModified: 0, ...over }],
});

beforeEach(async () => {
  for (const s of await listCustomSounds()) await removeCustomSound(s.id);
  mockFiles.clear();
});

test('ett valt ljud sparas, går att spela och att ta bort', async () => {
  pick.mockResolvedValueOnce(asset());
  const sound = await pickCustomSound();
  expect(sound?.name).toBe('Min adhan');
  expect(sound?.id.startsWith('custom:')).toBe(true);
  expect(await listCustomSounds()).toHaveLength(1);
  expect(await customSoundUri(sound!.id)).toMatch(/^file:\/\/\/sounds\/.+\.mp3$/);

  await removeCustomSound(sound!.id);
  expect(await listCustomSounds()).toHaveLength(0);
  expect(await customSoundUri(sound!.id)).toBeNull();
});

test('avbrutet val ger null', async () => {
  pick.mockResolvedValueOnce({ canceled: true, assets: null });
  expect(await pickCustomSound()).toBeNull();
});

test('för stora filer och filer som inte är ljud nekas', async () => {
  pick.mockResolvedValueOnce(asset({ size: CUSTOM_SOUND_MAX_BYTES + 1 }));
  await expect(pickCustomSound()).rejects.toEqual(new CustomSoundError('tooLarge'));
  pick.mockResolvedValueOnce(asset({ name: 'bild.png', mimeType: 'image/png' }));
  await expect(pickCustomSound()).rejects.toEqual(new CustomSoundError('notAudio'));
  expect(await listCustomSounds()).toHaveLength(0);
});
