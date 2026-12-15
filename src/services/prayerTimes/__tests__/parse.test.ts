import aladhan from './aladhan-stockholm-2026-12.json';
import sweden from './se-stockholm-2026-12.json';
import { cleanTime, parseAladhanCalendar, parseSwedenMonth } from '../parse';

describe('prayer time parsing', () => {
  it('strips the time zone suffix from Aladhan times', () => {
    expect(cleanTime('05:58 (CET)')).toBe('05:58');
    expect(cleanTime('5:07')).toBe('05:07');
    expect(() => cleanTime('nonsense')).toThrow();
  });

  it('parses a real Aladhan month for Stockholm', () => {
    const days = parseAladhanCalendar(aladhan);
    expect(days).toHaveLength(31);
    expect(days[14]!.date).toBe('2026-12-15');
    for (const d of days) {
      for (const k of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) expect(d[k]).toMatch(/^\d{2}:\d{2}$/);
      expect(d.fajr < d.sunrise && d.sunrise < d.dhuhr && d.dhuhr < d.asr && d.asr < d.maghrib && d.maghrib < d.isha).toBe(true);
    }
  });

  it('parses a real Islamiska förbundet month for Stockholm', () => {
    const days = parseSwedenMonth(sweden);
    expect(days).toHaveLength(31);
    expect(days[0]).toEqual({
      date: '2026-12-01', fajr: '05:42', sunrise: '08:10', dhuhr: '11:42', asr: '12:48', maghrib: '15:04', isha: '17:16',
    });
  });

  it('rejects malformed responses', () => {
    expect(() => parseAladhanCalendar({ code: 400, data: 'bad' })).toThrow();
    expect(() => parseSwedenMonth({ days: [] })).toThrow();
  });
});
