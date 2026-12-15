// Hämtar Islamiska förbundets bönetider för alla svenska städer och sparar dem som JSON
// under public/data/se/ så att webbplatsen (och senare appen) kan läsa dem utan CORS-problem.
// Körs av GitHub Actions varje månad. Kräver Node 20+ (inbyggd fetch). Inga beroenden.
//
// Användning: node scripts/fetch-se-times.mjs [antal månader framåt, standard 2]
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = 'https://www.islamiskaforbundet.se';
const PAGE = `${BASE}/bonetider/`;
const ENDPOINT = `${BASE}/wp-content/plugins/bonetider/Bonetider_Widget.php`;
const OUT = path.resolve('public/data/se');
const MONTHS_AHEAD = Number(process.argv[2] ?? 2);
const MONTH_NAMES = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function slugify(name) {
  return name
    .toLowerCase()
    .replace(/å/g, 'a').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/é/g, 'e')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function decode(s) {
  return s.replace(/&amp;/g, '&').replace(/&#x27;|&#039;/g, "'").trim();
}

/** Läser städer och månadsval (värdet i rullistan) från sidan. */
export function parseOptions(html) {
  const select = (id) => {
    const start = html.indexOf(`id="${id}"`);
    const end = html.indexOf('</select>', start);
    return [...html.slice(start, end).matchAll(/<option value="([^"]*)"[^>]*>([^<]*)/g)].map((m) => [m[1], decode(m[2])]);
  };
  const cities = select('ifis_bonetider_page_cities')
    .filter(([value, label]) => value && label)
    .map(([value, label]) => ({ value, name: label, slug: slugify(label) }));
  const months = [];
  let year = null;
  for (const [value, label] of select('ifis_bonetider_page_months')) {
    const y = /(\d{4})/.exec(label);
    if (y && label.includes('---')) {
      year = Number(y[1]);
      continue;
    }
    const month = MONTH_NAMES.indexOf(label.toLowerCase()) + 1;
    if (year && month > 0) months.push({ value, year, month });
  }
  return { cities, months };
}

/** Tolkar månadstabellen: Dat, Fajr, Shuruk, Dhohr, Asr, Magrib, Isha. */
export function parseTable(html, year, month) {
  const rows = html.split(/<tr[^>]*>/).slice(1);
  const days = [];
  for (const row of rows) {
    const cells = [...row.matchAll(/<td[^>]*>([^<]*)<\/td>/g)].map((m) => m[1].trim());
    if (cells.length < 7 || !/^\d+$/.test(cells[0])) continue;
    const t = cells.slice(1, 7);
    if (!t.every((x) => /^\d{1,2}:\d{2}$/.test(x))) continue;
    const pad = (x) => x.padStart(5, '0');
    const d = Number(cells[0]);
    days.push({
      date: `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      fajr: pad(t[0]),
      sunrise: pad(t[1]),
      dhuhr: pad(t[2]),
      asr: pad(t[3]),
      maghrib: pad(t[4]),
      isha: pad(t[5]),
    });
  }
  return days;
}

async function post(city, month) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
        body: new URLSearchParams({ ifis_bonetider_page_city: city, ifis_bonetider_page_month: month }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      if (attempt === 3) throw e;
      await sleep(2000 * attempt);
    }
  }
  return '';
}

async function main() {
  const html = await (await fetch(PAGE)).text();
  const { cities, months } = parseOptions(html);
  if (!cities.length || !months.length) throw new Error('Kunde inte läsa städer eller månader från sidan.');

  const now = new Date();
  const wanted = [];
  for (let i = 0; i < MONTHS_AHEAD; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const m = months.find((x) => x.year === d.getFullYear() && x.month === d.getMonth() + 1);
    if (m) wanted.push(m);
  }
  console.log(`${cities.length} städer, månader: ${wanted.map((m) => `${m.year}-${m.month}`).join(', ')}`);

  await mkdir(OUT, { recursive: true });
  await writeFile(
    path.join(OUT, 'cities.json'),
    JSON.stringify({ source: PAGE, updated: now.toISOString(), cities: cities.map(({ name, slug }) => ({ name, slug })) }, null, 1),
  );

  let failures = 0;
  for (const city of cities) {
    for (const m of wanted) {
      try {
        const days = parseTable(await post(city.value, m.value), m.year, m.month);
        if (days.length < 28) throw new Error(`bara ${days.length} dagar`);
        const dir = path.join(OUT, city.slug);
        await mkdir(dir, { recursive: true });
        const file = `${m.year}-${String(m.month).padStart(2, '0')}.json`;
        await writeFile(path.join(dir, file), JSON.stringify({ city: city.name, source: 'Islamiska förbundet', days }));
      } catch (e) {
        failures += 1;
        console.warn(`Misslyckades: ${city.name} ${m.year}-${m.month}: ${e.message}`);
      }
      await sleep(250); // Var snäll mot deras server.
    }
  }
  console.log(`Klart. Fel: ${failures}`);
  if (failures > cities.length) process.exit(1);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
