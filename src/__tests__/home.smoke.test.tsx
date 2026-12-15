import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { receivedListeners, routes, scheduled, useFrozenEvening } from '@/test-utils/appHarness';

describe('FAJR app', () => {
  useFrozenEvening();

  it('renders the home screen with the default Fajr window and 31 alarms', async () => {
    renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText('Wake up for your prayer.')).toBeTruthy();
    expect(screen.getAllByText('03:15').length).toBeGreaterThan(0);
    expect(screen.getAllByText('05:45').length).toBeGreaterThan(0);
    expect(screen.getByText('5 minutes')).toBeTruthy();
    expect(screen.getByText('Deep Wake')).toBeTruthy();
    expect(screen.getByText('31 alarms scheduled')).toBeTruthy();
    expect(screen.getByText('Start Fajr alarms')).toBeTruthy();
  });
});
