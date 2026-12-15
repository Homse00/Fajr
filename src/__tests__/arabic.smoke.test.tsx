import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { receivedListeners, routes, scheduled, useFrozenEvening } from '@/test-utils/appHarness';

describe('FAJR app', () => {
  useFrozenEvening();

  it('switches to Arabic with right-to-left text', async () => {
    renderRouter(routes, { initialUrl: '/settings' });
    fireEvent.press(await screen.findByText('العربية'));
    const title = await screen.findByText('الإعدادات');
    const style = Array.isArray(title.props.style) ? Object.assign({}, ...title.props.style.flat()) : title.props.style;
    expect(style.writingDirection).toBe('rtl');
    expect(style.textAlign).toBe('right');
  });
});
