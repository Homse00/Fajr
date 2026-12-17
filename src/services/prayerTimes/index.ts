import { Platform } from 'react-native';
import { AUTO_METHOD } from '@/constants/adhans';
import { readJson, writeJson } from '@/storage/keyValue';
import type { PrayerDay, PrayerLocation } from '@/types';
import { addDays, dayKeyOf } from '@/utils/time';
import { parseAladhanCalendar, parseSwedenMonth } from './parse';
import { isDesktop } from '@/services/desktop/desktop';

/**
 * Var webbplatsen ligger. Telefonappen hämtar Islamiska förbundets tider därifrån.
 * Sätt EXPO_PUBLIC_SITE_URL (t.ex. din Netlify-adress) i .env för att byta.
 */
export const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL ?? 'https://homse00.github.io/Fajr';

function dataBase(): string {
  // På webben ligger datan på samma adress som sidan (ingen CORS).
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const base = window.location.pathname.startsWith('/Fajr') ? '/Fajr' : '';
    return `${window.location.origin}${base}`;
  }
  return SITE_URL;
}

/**
 * Hämtar en fil från FAJR:s data (public/data). I datorappen ligger datan i appen själv, men den
 * blir äldre ju längre sedan appen installerades. Saknas en månad där hämtas den från webbplatsen.
 */
async function fetchData(path: string): Promise<Response> {
  const local = fetch(`${dataBase()}${path}`);
  if (!isDesktop()) return local;
  try {
    const res = await local;
    if (res.ok) return res;
  } catch {
    // Prova webbplatsen nedan.
  }
  return fetch(`${SITE_URL}${path}`);
}

export interface SwedishCity {
  name: string;
  slug: string;
}

export async function fetchSwedishCities(): Promise<SwedishCity[]> {
  const cacheKey = 'fajr.se.cities.v1';
  try {
    const res = await fetchData('/data/se/cities.json');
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
      : location.lat !== undefined && location.lon !== undefined
        ? `g:${location.lat},${location.lon}:${location.method}`
        : `w:${location.city.toLowerCase()}:${location.country.toLowerCase()}:${location.method}`;
  return `fajr.times.v1:${id}:${year}-${String(month).padStart(2, '0')}`;
}

async function fetchMonth(location: PrayerLocation, year: number, month: number): Promise<PrayerDay[]> {
  const mm = String(month).padStart(2, '0');
  if (location.kind === 'sweden') {
    const res = await fetchData(`/data/se/${location.citySlug}/${year}-${mm}.json`);
    if (!res.ok) throw new Error(`Inga tider för ${location.cityName} ${year}-${mm} ännu`);
    return parseSwedenMonth(await res.json());
  }
  const hasCoords = location.lat !== undefined && location.lon !== undefined;
  const q = new URLSearchParams(
    hasCoords
      ? { latitude: String(location.lat), longitude: String(location.lon) }
      : { city: location.city, country: location.country },
  );
  if (location.method !== AUTO_METHOD) q.set('method', String(location.method));
  const path = hasCoords ? 'calendar' : 'calendarByCity';
  const res = await fetch(`https://api.aladhan.com/v1/${path}/${year}/${month}?${q}`);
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

/** Landets namn på användarens språk, med engelska som reserv. */
export function countryName(code: string | undefined, fallback: string, language: string): string {
  if (!code) return fallback;
  try {
    const names = new Intl.DisplayNames([language], { type: 'region' });
    return names.of(code) ?? fallback;
  } catch {
    return fallback; // Intl.DisplayNames saknas i vissa JavaScript-motorer
  }
}

export function describeLocation(location: PrayerLocation, language = 'en'): string {
  return location.kind === 'sweden'
    ? `${location.cityName}, ${countryName('SE', 'Sweden', language)}`
    : `${location.city}, ${countryName(location.countryCode, location.country, language)}`;
}

export interface WorldCountry {
  code: string;
  name: string;
}

/** Städer som [namn, latitud, longitud]. */
export type WorldCity = [string, number, number];

export async function fetchCountries(): Promise<WorldCountry[]> {
  const res = await fetch(`${dataBase()}/data/world/countries.json`);
  if (!res.ok) throw new Error(String(res.status));
  return ((await res.json()) as { countries: WorldCountry[] }).countries;
}

export async function fetchCountryCities(code: string): Promise<WorldCity[]> {
  const res = await fetch(`${dataBase()}/data/world/${code}.json`);
  if (!res.ok) throw new Error(String(res.status));
  return ((await res.json()) as { cities: WorldCity[] }).cities;
}
