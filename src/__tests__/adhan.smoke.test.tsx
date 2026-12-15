/**
 * Röktest för Adhan-sidan: sparad plats (Stockholm via Aladhan), fetch ersatt med riktig
 * Aladhan-data för december 2026. Klockan är låst till 14 dec 2026 kl. 12:00.
 */
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
const scheduled: { identifier: string; content: { data: unknown }; trigger: { date: Date } }[] = [];
const receivedListeners: ((n: unknown) => void)[] = [];

jest.mock('expo-notifications', () => {
  let n = 0;
  return {
    setNotificationHandler: jest.fn(),
    setNotificationCategoryAsync: jest.fn(async () => null),
    setNotificationChannelAsync: jest.fn(async () => null),
    getPermissionsAsync: jest.fn(async () => ({ status: 'granted', granted: true })),
    requestPermissionsAsync: jest.fn(async () => ({ status: 'granted', granted: true })),
    scheduleNotificationAsync: jest.fn(async (req: { content: { data: unknown }; trigger: { date: Date } }) => {
      const identifier = `n${n++}`;
      scheduled.push({ identifier, content: req.content, trigger: req.trigger });
      return identifier;
    }),
    cancelScheduledNotificationAsync: jest.fn(async (id: string) => {
      const i = scheduled.findIndex((s) => s.identifier === id);
      if (i >= 0) scheduled.splice(i, 1);
    }),
    getAllScheduledNotificationsAsync: jest.fn(async () => [...scheduled]),
    dismissAllNotificationsAsync: jest.fn(async () => undefined),
    addNotificationReceivedListener: jest.fn((cb: (n: unknown) => void) => {
      receivedListeners.push(cb);
      return { remove: jest.fn(() => receivedListeners.splice(receivedListeners.indexOf(cb), 1)) };
    }),
    addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
    useLastNotificationResponse: jest.fn(() => null),
    PermissionStatus: { GRANTED: 'granted', DENIED: 'denied', UNDETERMINED: 'undetermined' },
    SchedulableTriggerInputTypes: { DATE: 'date' },
    AndroidImportance: { MAX: 5 },
    AndroidNotificationPriority: { MAX: 'max' },
    AndroidNotificationVisibility: { PUBLIC: 1 },
  };
});

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ play: jest.fn(), pause: jest.fn(), remove: jest.fn(), loop: false, volume: 1 })),
  setAudioModeAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: jest.fn(async () => undefined),
  deactivateKeepAwake: jest.fn(async () => undefined),
}));


const routes = {
  _layout: require('@/app/_layout').default,
  index: require('@/app/index').default,
  fajr: require('@/app/fajr').default,
  adhan: require('@/app/adhan').default,
  reminders: require('@/app/reminders').default,
  location: require('@/app/location').default,
  active: require('@/app/active').default,
  ringing: require('@/app/ringing').default,
  done: require('@/app/done').default,
  sounds: require('@/app/sounds').default,
  settings: require('@/app/settings').default,
};
const AsyncStorage = require('@react-native-async-storage/async-storage');
const fixture = require('@/services/prayerTimes/__tests__/aladhan-stockholm-2026-12.json');
const { clock } = require('@/utils/clock');

const fetchMock = jest.fn(async (url: string) => {
  const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
  if (url.includes('/data/world/countries.json'))
    return ok({ countries: [{ code: 'GB', name: 'United Kingdom' }, { code: 'TR', name: 'Türkiye' }] });
  if (url.includes('/data/world/TR.json')) return ok({ cities: [['Ankara', 39.9199, 32.8543], ['Istanbul', 41.0138, 28.9497]] });
  if (url.includes('/data/se/cities.json')) return ok({ cities: [{ name: 'Stockholm', slug: 'stockholm' }] });
  if (url.includes('/2026/12')) return ok(fixture);
  return { ok: false, status: 404, json: async () => ({}) };
});

beforeEach(async () => {
  clock.now = () => new Date(2026, 11, 14, 12, 0);
  (globalThis as { fetch: unknown }).fetch = fetchMock;
  await AsyncStorage.clear();
});

it('asks for a city when none is chosen', async () => {
  renderRouter(routes, { initialUrl: '/adhan' });
  expect(await screen.findByText('Choose where you live')).toBeTruthy();
  // Första gången visas en ruta om varifrån tiderna kommer; källorna står också kvar på sidan.
  expect(await screen.findByText('Prayer times in Sweden come from Islamiska förbundet. For all other countries they come from Aladhan.')).toBeTruthy();
  expect(screen.getAllByText('Sweden: Islamiska förbundet').length).toBe(2);
  fireEvent.press(screen.getByText('OK'));
  await waitFor(() => expect(screen.getAllByText('Sweden: Islamiska förbundet').length).toBe(1));
});

it('shows today\'s five prayers and marks one as prayed', async () => {
  await AsyncStorage.setItem(
    'fajr.adhan.v1',
    JSON.stringify({ location: { kind: 'world', city: 'Stockholm', country: 'Sweden', method: 3 } }),
  );
  renderRouter(routes, { initialUrl: '/adhan' });
  expect(await screen.findByText('11:42')).toBeTruthy();
  expect(screen.getAllByText('05:57').length).toBeGreaterThan(0);
  expect(screen.getAllByText('12:41').length).toBeGreaterThan(0);
  expect(screen.getAllByText('17:19').length).toBeGreaterThan(0);
  // Nästa bön kl. 12:00 är Asr 12:41.
  expect(screen.getByText('in 41 min')).toBeTruthy();
  expect(screen.getByText('0 of 5 prayed today')).toBeTruthy();
  fireEvent.press(screen.getAllByRole('checkbox')[0]!);
  expect(await screen.findByText('1 of 5 prayed today')).toBeTruthy();
});

it('picks a country and a city from lists instead of typing', async () => {
  renderRouter(routes, { initialUrl: '/location' });
  fireEvent.press(await screen.findByText('Other country'));
  fireEvent.changeText(await screen.findByPlaceholderText('Search country'), 'tür');
  expect(screen.queryByText('United Kingdom')).toBeNull();
  fireEvent.press(await screen.findByText('Türkiye'));
  expect(await screen.findByText('Automatic for the region')).toBeTruthy();
  fireEvent.press(await screen.findByText('Istanbul'));
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.aladhan.com/v1/calendar/2026/12?latitude=41.0138&longitude=28.9497',
    ),
  );
  await waitFor(async () => {
    const saved = JSON.parse((await AsyncStorage.getItem('fajr.adhan.v1')) ?? '{}');
    expect(saved.location).toMatchObject({ kind: 'world', city: 'Istanbul', countryCode: 'TR', method: -1 });
  });
});
