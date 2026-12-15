import type { Language } from '@/types';
import ar from './ar.json';
import en from './en.json';
import sv from './sv.json';

type Dict = { [key: string]: string | Dict };
const dictionaries: Record<Language, Dict> = { en, ar, sv };

export type Params = Record<string, string | number>;

/** Pluralkategori. Arabiska har egna former för 1, 2 och 3–10. */
export function pluralCategory(lang: Language, count: number): 'one' | 'two' | 'few' | 'other' {
  if (lang === 'ar') {
    if (count === 1) return 'one';
    if (count === 2) return 'two';
    const mod = count % 100;
    if (mod >= 3 && mod <= 10) return 'few';
    return 'other';
  }
  return count === 1 ? 'one' : 'other';
}

function lookup(dict: Dict, key: string): string | Dict | undefined {
  return key.split('.').reduce<string | Dict | undefined>(
    (node, part) => (node && typeof node === 'object' ? node[part] : undefined),
    dict,
  );
}

export function translate(lang: Language, key: string, params: Params = {}): string {
  let value = lookup(dictionaries[lang], key) ?? lookup(dictionaries.en, key);
  if (value && typeof value === 'object') {
    const count = Number(params.count ?? 0);
    value = value[pluralCategory(lang, count)] ?? value.other;
  }
  if (typeof value !== 'string') return key;
  return value.replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? `{${name}}`));
}

export const isRTL = (lang: Language) => lang === 'ar';
