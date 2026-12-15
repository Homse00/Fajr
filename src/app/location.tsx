import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { ModalHeader } from '@/components/ModalHeader';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { T } from '@/components/T';
import { ALADHAN_METHODS, AUTO_METHOD } from '@/constants/adhans';
import { colors, fonts, radius, space } from '@/constants/theme';
import { usePrayer } from '@/features/prayer/PrayerProvider';
import { useFajr } from '@/features/session/FajrProvider';
import {
  countryName,
  fetchCountries,
  fetchCountryCities,
  fetchSwedishCities,
  getMonth,
  type SwedishCity,
  type WorldCity,
  type WorldCountry,
} from '@/services/prayerTimes';
import { clock } from '@/utils/clock';

type Kind = 'sweden' | 'world';

export default function LocationScreen() {
  const { t, dir, settings } = useFajr();
  const p = usePrayer();
  const current = p.settings.location;
  const [kind, setKind] = useState<Kind>(current?.kind ?? 'sweden');
  const [cities, setCities] = useState<SwedishCity[] | null>(null);
  const [citiesError, setCitiesError] = useState(false);
  const [query, setQuery] = useState('');
  const [countries, setCountries] = useState<WorldCountry[] | null>(null);
  const [countriesError, setCountriesError] = useState(false);
  const [countryQuery, setCountryQuery] = useState('');
  const [country, setCountry] = useState<WorldCountry | null>(null);
  const [worldCities, setWorldCities] = useState<WorldCity[] | null>(null);
  const [cityQuery, setCityQuery] = useState('');
  const [method, setMethod] = useState(current?.kind === 'world' ? current.method : AUTO_METHOD);
  const [showMethods, setShowMethods] = useState(false);
  const [checking, setChecking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSwedishCities()
      .then(setCities)
      .catch(() => setCitiesError(true));
    fetchCountries()
      .then((list) => {
        setCountries(list);
        // Öppna landet man redan har valt.
        const code = current?.kind === 'world' ? current.countryCode : undefined;
        const mine = code ? list.find((c) => c.code === code) : undefined;
        if (mine) setCountry(mine);
      })
      .catch(() => setCountriesError(true));
    // Bara vid start.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!country) return;
    let alive = true;
    setWorldCities(null);
    setCityQuery('');
    fetchCountryCities(country.code)
      .then((list) => alive && setWorldCities(list))
      .catch(() => alive && setError(t('location.noCountries')));
    return () => {
      alive = false;
    };
  }, [country, t]);

  const shownCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    const lang = settings.language;
    return (countries ?? [])
      .map((c) => ({ ...c, label: countryName(c.code, c.name, lang) }))
      .filter((c) => !q || c.label.toLowerCase().includes(q) || c.name.toLowerCase().includes(q))
      .sort((a, b) => a.label.localeCompare(b.label, lang));
  }, [countries, countryQuery, settings.language]);

  const shownCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    return (worldCities ?? []).filter(([name]) => !q || name.toLowerCase().includes(q));
  }, [worldCities, cityQuery]);

  const methodLabel =
    method === AUTO_METHOD ? t('location.methodAuto') : (ALADHAN_METHODS.find((m) => m.id === method)?.name ?? '');

  const openCountry = (c: WorldCountry) => {
    setError(null);
    setCountry(c);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (cities ?? []).filter((c) => !q || c.name.toLowerCase().includes(q));
  }, [cities, query]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/adhan'));

  const chooseCity = async (name: string, lat: number, lon: number) => {
    if (!country) return;
    setError(null);
    setChecking(name);
    const loc = {
      kind: 'world' as const,
      city: name,
      country: country.name,
      countryCode: country.code,
      lat,
      lon,
      method,
    };
    try {
      // Hämta månaden direkt, så att vi vet att Aladhan svarar innan platsen sparas.
      const now = clock.now();
      await getMonth(loc, now.getFullYear(), now.getMonth() + 1);
      p.setLocation(loc);
      close();
    } catch {
      setError(t('location.notFound', { city: name }));
    } finally {
      setChecking(null);
    }
  };

  const inputStyle = [styles.input, { textAlign: dir.textAlign, writingDirection: dir.writingDirection }];

  return (
    <Screen>
      <ModalHeader title={t('location.title')} />
      <Segmented<Kind>
        value={kind}
        onChange={setKind}
        options={[
          { value: 'sweden', label: t('location.sweden') },
          { value: 'world', label: t('location.world') },
        ]}
      />

      {kind === 'sweden' ? (
        <>
          <T variant="small">{t('location.swedenNote')}</T>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('location.search')}
            placeholderTextColor={colors.faint}
            style={inputStyle}
            autoCorrect={false}
            accessibilityLabel={t('location.search')}
          />
          {citiesError && (
            <T variant="body" color={colors.danger}>
              {t('location.noCities')}
            </T>
          )}
          <View style={styles.list}>
            {filtered.map((c) => {
              const selected = current?.kind === 'sweden' && current.citySlug === c.slug;
              return (
                <Pressable
                  key={c.slug}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    p.setLocation({
                      kind: 'sweden',
                      citySlug: c.slug,
                      cityName: c.name,
                    });
                    close();
                  }}
                  style={({ pressed }) => [styles.cityRow, selected && styles.selected, pressed && styles.selected]}
                >
                  <T variant="body" color={selected ? colors.dawn : colors.ink}>
                    {c.name}
                  </T>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : (
        <>
          <T variant="small">{t('location.worldNote')}</T>
          {!country ? (
            <>
              <TextInput
                value={countryQuery}
                onChangeText={setCountryQuery}
                placeholder={t('location.searchCountry')}
                placeholderTextColor={colors.faint}
                style={inputStyle}
                autoCorrect={false}
                accessibilityLabel={t('location.searchCountry')}
              />
              {countriesError && (
                <T variant="body" color={colors.danger}>
                  {t('location.noCountries')}
                </T>
              )}
              <View style={styles.list}>
                {shownCountries.map((c) => {
                  const selected = current?.kind === 'world' && current.countryCode === c.code;
                  return (
                    <Pressable
                      key={c.code}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => openCountry(c)}
                      style={({ pressed }) => [
                        styles.cityRow,
                        styles.rowBetween,
                        { flexDirection: dir.row },
                        (selected || pressed) && styles.selected,
                      ]}
                    >
                      <T variant="body" color={selected ? colors.dawn : colors.ink}>
                        {c.label}
                      </T>
                      <T variant="body" color={colors.faint}>
                        {dir.row === 'row' ? '›' : '‹'}
                      </T>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : (
            <>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setCountry(null);
                  setError(null);
                }}
                hitSlop={8}
              >
                <T variant="body" color={colors.dawn}>
                  {dir.row === 'row' ? '‹ ' : '› '}
                  {t('location.allCountries')}
                </T>
              </Pressable>
              <T variant="title" accessibilityRole="header">
                {countryName(country.code, country.name, settings.language)}
              </T>

              <Pressable
                accessibilityRole="button"
                onPress={() => setShowMethods((v) => !v)}
                style={[styles.methodRow, { flexDirection: dir.row }]}
              >
                <View style={styles.flex}>
                  <T variant="label">{t('location.method')}</T>
                  <T variant="body">{methodLabel}</T>
                </View>
                <T variant="body" color={colors.dawn}>
                  {t('location.methodChange')}
                </T>
              </Pressable>
              {showMethods && (
                <View style={styles.list}>
                  {[{ id: AUTO_METHOD, name: t('location.methodAuto') }, ...ALADHAN_METHODS].map((m) => (
                    <Pressable
                      key={m.id}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: method === m.id }}
                      onPress={() => {
                        setMethod(m.id);
                        setShowMethods(false);
                      }}
                      style={[styles.cityRow, method === m.id && styles.selected]}
                    >
                      <T variant="body" color={method === m.id ? colors.dawn : colors.ink}>
                        {m.name}
                      </T>
                    </Pressable>
                  ))}
                </View>
              )}

              <TextInput
                value={cityQuery}
                onChangeText={setCityQuery}
                placeholder={t('location.search')}
                placeholderTextColor={colors.faint}
                style={inputStyle}
                autoCorrect={false}
                accessibilityLabel={t('location.search')}
              />
              {error && (
                <T variant="body" color={colors.danger}>
                  {error}
                </T>
              )}
              {!worldCities && !error && <ActivityIndicator color={colors.dawn} />}
              <View style={styles.list}>
                {shownCities.map(([name, lat, lon]) => {
                  const selected =
                    current?.kind === 'world' && current.countryCode === country.code && current.city === name;
                  const busy = checking === name;
                  return (
                    <Pressable
                      key={`${name}:${lat}`}
                      accessibilityRole="button"
                      accessibilityState={{ selected, busy }}
                      disabled={checking !== null}
                      onPress={() => void chooseCity(name, lat, lon)}
                      style={({ pressed }) => [
                        styles.cityRow,
                        styles.rowBetween,
                        { flexDirection: dir.row },
                        (selected || pressed || busy) && styles.selected,
                      ]}
                    >
                      <T variant="body" color={selected ? colors.dawn : colors.ink}>
                        {name}
                      </T>
                      {busy && <ActivityIndicator color={colors.dawn} />}
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 48,
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    backgroundColor: 'rgba(0,0,0,0.2)',
    color: colors.ink,
    paddingHorizontal: space.l,
    fontSize: 17,
    fontFamily: fonts.text,
  },
  list: { gap: 2 },
  cityRow: {
    paddingVertical: space.m,
    paddingHorizontal: space.m,
    borderRadius: radius.control,
  },
  selected: { backgroundColor: colors.surfacePressed },
  rowBetween: { justifyContent: 'space-between', alignItems: 'center' },
  methodRow: {
    alignItems: 'center',
    gap: space.m,
    padding: space.l,
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  flex: { flex: 1, gap: 2 },
});
