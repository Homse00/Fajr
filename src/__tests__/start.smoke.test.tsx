/**
 * Röktest: startar hela appen (Expo Router + FajrProvider) med expo-notifications ersatt av
 * en minnesimplementation. Klockan är låst till 14 dec 2026 kl. 22:00.
 */
import { fireEvent, screen } from '@testing-library/react-native';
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
// Appens klocka styrs via src/utils/clock: 14 dec 2026 kl. 22:00 (Stockholm).
const { clock } = require('@/utils/clock');
let fakeNow = new Date(2026, 11, 14, 22, 0).getTime();
const setNow = (d: Date) => {
  fakeNow = d.getTime();
};
beforeEach(() => {
  scheduled.length = 0;
  setNow(new Date(2026, 11, 14, 22, 0));
  clock.now = () => new Date(fakeNow);
});
it('starts the session: 31 notifications from exactly 03:15, then shows the active screen', async () => {
  renderRouter(routes, { initialUrl: '/fajr' });
  const btn = await screen.findByText('Start Fajr alarms');
  fireEvent.press(btn);
  expect(await screen.findByText('Fajr alarms active', {}, { timeout: 8000 })).toBeTruthy();
  expect(scheduled).toHaveLength(31);
  const first = scheduled.map((s) => s.trigger.date.getTime()).sort((a, b) => a - b)[0]!;
  expect(new Date(first).getHours()).toBe(3);
  expect(new Date(first).getMinutes()).toBe(15);
  expect(screen.getByText('31 alarms left this morning')).toBeTruthy();
});
