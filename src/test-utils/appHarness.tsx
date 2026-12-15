/* Delad testmiljö för röktesterna (mockar och rutter). */
/**
 * Röktest: startar hela appen (Expo Router + FajrProvider) i en simulerad miljö,
 * med expo-notifications ersatt av en enkel minnesimplementation.
 */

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

export const routes = {
  _layout: require('@/app/_layout').default,
  index: require('@/app/index').default,
  active: require('@/app/active').default,
  ringing: require('@/app/ringing').default,
  done: require('@/app/done').default,
  sounds: require('@/app/sounds').default,
  settings: require('@/app/settings').default,
};


export { scheduled, receivedListeners };

export function useFrozenEvening() {

  beforeEach(() => {
    scheduled.length = 0;
    jest.useFakeTimers({
      now: new Date(2026, 11, 14, 22, 0),
      advanceTimers: true,
      // Bara klockan (Date) styrs; riktiga timers behövs för React och för testbibliotekets väntan.
      doNotFake: [
        'hrtime', 'nextTick', 'performance', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame',
        'requestIdleCallback', 'cancelIdleCallback', 'setImmediate', 'clearImmediate', 'setInterval',
        'clearInterval', 'setTimeout', 'clearTimeout',
      ],
    });
  });
  afterEach(() => jest.useRealTimers());
}
