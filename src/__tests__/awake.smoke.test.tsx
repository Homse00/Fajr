/**
 * Röktest: startar hela appen (Expo Router + FajrProvider) med expo-notifications ersatt av
 * en minnesimplementation. Klockan är låst till 14 dec 2026 kl. 22:00.
 */
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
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
it("I'm awake from the alarm screen cancels the rest and shows the completion screen", async () => {
  renderRouter(routes, { initialUrl: '/fajr' });
  fireEvent.press(await screen.findByText('Start Fajr alarms'));
  await screen.findByText('Fajr alarms active', {}, { timeout: 8000 });
  // Klockan blir 04:05 och larmet för 04:05 har levererats av iOS.
  setNow(new Date(2026, 11, 15, 4, 5, 10));
  const delivered = scheduled
    .filter((s) => s.trigger.date.getTime() <= fakeNow)
    .sort((a, b) => a.trigger.date.getTime() - b.trigger.date.getTime());
  for (const d of delivered) scheduled.splice(scheduled.indexOf(d), 1);
  // iOS levererar 04:05-notisen medan appen är öppen.
  const latest = delivered[delivered.length - 1]!;
  act(() => {
    receivedListeners.forEach((cb) => cb({ request: { identifier: latest.identifier, content: latest.content } }));
  });
  expect(await screen.findByText("It's time for Fajr")).toBeTruthy();
  expect(screen.getByText('Next alarm at 04:10')).toBeTruthy();
  fireEvent.press(await screen.findByText("I'm awake"));
  expect(await screen.findByText("You're awake.")).toBeTruthy();
  expect(screen.getByText('May Allah accept your Fajr.')).toBeTruthy();
  expect(screen.getByText('تقبّل الله فجرك.')).toBeTruthy();
  await waitFor(() => expect(scheduled).toHaveLength(0));
});
