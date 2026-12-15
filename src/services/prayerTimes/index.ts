import { Platform } from 'react-native';
import { readJson, writeJson } from '@/storage/keyValue';
import type { PrayerDay, PrayerLocation } from '@/types';
import { addDays, dayKeyOf } from '@/utils/time';
import { parseAladhanCalendar, parseSwedenMonth } from './parse';

/** Var webbplatsen ligger. Appen hämtar Islamiska förbundets tider därifrån. */
export const SITE_URL = 'https://homse00.github.io/Fajr';

function dataBase(): string {
  // På webben ligger datan på samma adress som sidan (ingen CORS).
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const base = window.location.pathname.startsWith('/Fajr') ? '/Fajr' : '';
    return `${window.location.origin}${base}`;
  }
  return SITE_URL;
}

export interface SwedishCity {
  name: string;
  slug: string;
}

export async function fetchSwedishCities(): Promise<SwedishCity[]> {
  const cacheKey = 'fajr.se.cities.v1';
  try {
    const res = await fetch(`${dataBase()}/data/se/cities.json`);
    if (!res.ok) throw new Error(String(res.status));
    const cities = ((await res.json()) as { cities: SwedishCity[] }).cities;
    await writeJson(cacheKey, cities);
    return cities;
  } catch (e) {
    const cached = await readJson<SwedishCity[]>(cacheKey);
    if (cached) return cached;
    throw e;
  }
}

function monthKey(location: PrayerLocation, year: number, month: number): string {
  const id =
    location.kind === 'sweden'
      ? `se:${location.citySlug}`
      : `w:${location.city.toLowerCase()}:${location.country.toLowerCase()}:${location.method}`;
  return `fajr.times.v1:${id}:${year}-${String(month).padStart(2, '0')}`;
}

async function fetchMonth(location: PrayerLocation, year: number, month: number): Promise<PrayerDay[]> {
  const mm = String(month).padStart(2, '0');
  if (location.kind === 'sweden') {
    const res = await fetch(`${dataBase()}/data/se/${location.citySlug}/${year}-${mm}.json`);
    if (!res.ok) throw new Error(`Inga tider för ${location.cityName} ${year}-${mm} ännu`);
    return parseSwedenMonth(await res.json());
  }
  const q = new URLSearchParams({ city: location.city, country: location.country, method: String(location.method) });
  const res = await fetch(`https://api.aladhan.com/v1/calendarByCity/${year}/${month}?${q}`);
  if (!res.ok) throw new Error(`Aladhan svarade ${res.status}`);
  return parseAladhanCalendar(await res.json());
}

/** En månads tider. Sparas lokalt så att sidan fungerar offline när den väl har hämtats. */
export async function getMonth(location: PrayerLocation, year: number, month: number): Promise<PrayerDay[]> {
  const key = monthKey(location, year, month);
  const cached = await readJson<PrayerDay[]>(key);
  if (cached?.length) return cached;
  const days = await fetchMonth(location, year, month);
  await writeJson(key, days);
  return days;
}

/** Tider för ett visst datum (hämtar månaden vid behov). */
export async function getDay(location: PrayerLocation, date: Date): Promise<PrayerDay | null> {
  const days = await getMonth(location, date.getFullYear(), date.getMonth() + 1);
  return days.find((d) => d.date === dayKeyOf(date)) ?? null;
}

/** Tider för flera dagar i följd från och med `from`. Dagar som saknas hoppas över. */
export async function getDays(location: PrayerLocation, from: Date, count: number): Promise<PrayerDay[]> {
  const out: PrayerDay[] = [];
  for (let i = 0; i < count; i += 1) {
    try {
      const d = await getDay(location, addDays(from, i));
      if (d) out.push(d);
    } catch (e) {
      if (i === 0) throw e;
    }
  }
  return out;
}

export function describeLocation(location: PrayerLocation): string {
  return location.kind === 'sweden' ? `${location.cityName}, Sverige` : `${location.city}, ${location.country}`;
}
