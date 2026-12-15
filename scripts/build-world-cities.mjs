/**
 * Bygger listorna över länder och städer som Bönetider-sidan visar för länder utanför Sverige.
 *
 * Källa: GeoNames (CC BY 4.0) via npm-paketet all-the-cities.
 * Varje land får alla städer med minst 15 000 invånare (högst 400, de största),
 * eller de 25 största om landet har färre sådana.
 *
 *   node scripts/build-world-cities.mjs
 *
 * Skriver public/data/world/countries.json och public/data/world/<landskod>.json.
 */
import { createRequire } from 'node:module';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const all = require('all-the-cities');

const OUT = join(process.cwd(), 'public/data/world');
const MIN_POP = 15000;
const MIN_COUNT = 25;
const MAX_COUNT = 400;
const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

const byCountry = new Map();
for (const c of all) {
  if (!c.country || c.country === 'SE') continue; // Sverige har egna tider från Islamiska förbundet.
  if (!byCountry.has(c.country)) byCountry.set(c.country, []);
  byCountry.get(c.country).push(c);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const countries = [];
for (const [code, list] of byCountry) {
  list.sort((a, b) => b.population - a.population);
  const big = list.filter((c) => c.population >= MIN_POP);
  const chosen = (big.length >= MIN_COUNT ? big : list.slice(0, MIN_COUNT)).slice(0, MAX_COUNT);
  const seen = new Set();
  const cities = [];
  for (const c of chosen) {
    const key = c.name.toLowerCase();
    if (seen.has(key)) continue; // samma namn två gånger: behåll den största staden
    seen.add(key);
    const [lon, lat] = c.loc.coordinates;
    cities.push([c.name, Number(lat.toFixed(4)), Number(lon.toFixed(4))]);
  }
  cities.sort((a, b) => a[0].localeCompare(b[0], 'en'));
  let name = code;
  try {
    name = regionNames.of(code) ?? code;
  } catch {}
  writeFileSync(join(OUT, `${code}.json`), JSON.stringify({ code, name, cities }));
  countries.push({ code, name });
}
countries.sort((a, b) => a.name.localeCompare(b.name, 'en'));
writeFileSync(
  join(OUT, 'countries.json'),
  JSON.stringify({ source: 'GeoNames (CC BY 4.0), geonames.org', countries }),
);
console.log(`${countries.length} länder skrivna till ${OUT}`);
