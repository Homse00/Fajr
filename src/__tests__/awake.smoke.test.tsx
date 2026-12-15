import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { receivedListeners, routes, scheduled, useFrozenEvening } from '@/test-utils/appHarness';

describe('FAJR app', () => {
  useFrozenEvening();

  it("I'm awake from the alarm screen cancels the rest and shows the completion screen", async () => {
    renderRouter(routes, { initialUrl: '/' });
    fireEvent.press(await screen.findByText('Start Fajr alarms'));
    await screen.findByText('Fajr alarms active');
    // Klockan blir 04:05 och larmet för 04:05 har levererats av iOS.
    act(() => {
      jest.setSystemTime(new Date(2026, 11, 15, 4, 5, 10));
    });
    const delivered = scheduled
      .filter((s) => s.trigger.date.getTime() <= Date.now())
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
});
