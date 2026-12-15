/**
 * Adhan-inspelningar från AlAdhan (aladhan.com/play). Filerna spelas direkt från deras CDN.
 * AlAdhan har skrivit att ljuden får användas fritt; själva inspelningarna kan dock ha egna
 * rättigheter (t.ex. Karl Jenkins). Se README innan appen säljs eller publiceras.
 */
export interface Adhan {
  id: string;
  name: string;
  url: string;
}

const CDN = 'https://cdn.aladhan.com/audio/adhans';

export const ADHANS: readonly Adhan[] = [
  { id: 'alafasy-yet-another', name: 'Yet Another Adhan by Mishary Rashid Alafasy', url: `${CDN}/a9.mp3` },
  { id: 'al-nafees', name: 'Adhan by Ahmad al-Nafees', url: `${CDN}/a1.mp3` },
  { id: 'ozcan', name: 'Adhan by Hafiz Mustafa Özcan from Turkey', url: `${CDN}/a2.mp3` },
  { id: 'jenkins', name: "Adhan from Karl Jenkins' Mass for Peace", url: `${CDN}/a3.mp3` },
  { id: 'alafasy-dubai', name: "Adhan from Dubai's One TV by Mishary Rashid Alafasy", url: `${CDN}/a4.mp3` },
  { id: 'alafasy-another', name: 'Another Adhan by Mishary Rashid Alafasy', url: `${CDN}/a7.mp3` },
  { id: 'al-zahrani', name: 'Adhan by Mansour Al-Zahrani', url: `${CDN}/a11-mansour-al-zahrani.mp3` },
];

export function adhanById(id: string): Adhan {
  return ADHANS.find((a) => a.id === id) ?? ADHANS[0]!;
}

/** Aladhans beräkningsmetoder som passar de flesta (id enligt API:et). */
/** Låt Aladhan välja metod efter platsen (t.ex. Diyanet i Turkiet, Umm Al-Qura i Saudiarabien). */
export const AUTO_METHOD = -1;

export const ALADHAN_METHODS: readonly { id: number; name: string }[] = [
  { id: 3, name: 'Muslim World League' },
  { id: 2, name: 'ISNA (North America)' },
  { id: 5, name: 'Egyptian General Authority' },
  { id: 4, name: 'Umm Al-Qura, Makkah' },
  { id: 1, name: 'University of Islamic Sciences, Karachi' },
  { id: 13, name: 'Diyanet, Turkey' },
  { id: 12, name: 'UOIF, France' },
  { id: 15, name: 'Moonsighting Committee' },
];

export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
