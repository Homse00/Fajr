import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { receivedListeners, routes, scheduled, useFrozenEvening } from '@/test-utils/appHarness';

describe('FAJR app', () => {
  useFrozenEvening();

  it('starts the session: 31 notifications from exactly 03:15, then shows the active screen', async () => {
    renderRouter(routes, { initialUrl: '/' });
    const btn = await screen.findByText('Start Fajr alarms');
    fireEvent.press(btn);
    await waitFor(() => expect(scheduled.length).toBe(31));
    expect(await screen.findByText('Fajr alarms active')).toBeTruthy();
    expect(scheduled).toHaveLength(31);
    const first = scheduled.map((s) => s.trigger.date.getTime()).sort((a, b) => a - b)[0]!;
    expect(new Date(first).getHours()).toBe(3);
    expect(new Date(first).getMinutes()).toBe(15);
    expect(screen.getByText('31 alarms left this morning')).toBeTruthy();
  });
});
