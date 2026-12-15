import ar from '../ar.json';
import en from '../en.json';
import sv from '../sv.json';
import { translate } from '../translate';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' && !('other' in v) ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe('translations', () => {
  it('Arabic and Swedish have every English key', () => {
    expect(keys(ar).sort()).toEqual(keys(en).sort());
    expect(keys(sv).sort()).toEqual(keys(en).sort());
  });

  it('interpolates and pluralises', () => {
    expect(translate('en', 'home.preview', { count: 31 })).toBe('31 alarms scheduled');
    expect(translate('en', 'home.preview', { count: 1 })).toBe('1 alarm scheduled');
    expect(translate('ar', 'home.minutes', { count: 2 })).toBe('دقيقتين');
    expect(translate('ar', 'home.minutes', { count: 5 })).toBe('5 دقائق');
    expect(translate('ar', 'home.minutes', { count: 15 })).toBe('15 دقيقة');
    expect(translate('en', 'done.dua')).toBe('May Allah accept your Fajr.');
    expect(translate('ar', 'done.dua')).toBe('تقبّل الله فجرك.');
  });
});
