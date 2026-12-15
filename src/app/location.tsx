import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Button } from '@/components/Buttons';
import { Card } from '@/components/Card';
import { ModalHeader } from '@/components/ModalHeader';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { T } from '@/components/T';
import { ALADHAN_METHODS } from '@/constants/adhans';
import { colors, fonts, radius, space } from '@/constants/theme';
import { usePrayer } from '@/features/prayer/PrayerProvider';
import { useFajr } from '@/features/session/FajrProvider';
import { fetchSwedishCities, getMonth, type SwedishCity } from '@/services/prayerTimes';
import { clock } from '@/utils/clock';

type Kind = 'sweden' | 'world';

export default function LocationScreen() {
  const { t, dir } = useFajr();
  const p = usePrayer();
  const current = p.settings.location;
  const [kind, setKind] = useState<Kind>(current?.kind ?? 'sweden');
  const [cities, setCities] = useState<SwedishCity[] | null>(null);
  const [citiesError, setCitiesError] = useState(false);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState(current?.kind === 'world' ? current.city : '');
  const [country, setCountry] = useState(current?.kind === 'world' ? current.country : '');
  const [method, setMethod] = useState(current?.kind === 'world' ? current.method : 3);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSwedishCities()
      .then(setCities)
      .catch(() => setCitiesError(true));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (cities ?? []).filter((c) => !q || c.name.toLowerCase().includes(q));
  }, [cities, query]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/adhan'));

  const saveWorld = async () => {
    setError(null);
    setChecking(true);
    const loc = { kind: 'world' as const, city: city.trim(), country: country.trim(), method };
    try {
      const now = clock.now();
      await getMonth(loc, now.getFullYear(), now.getMonth() + 1);
      p.setLocation(loc);
      close();
    } catch {
      setError(t('location.notFound'));
    } finally {
      setChecking(false);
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
                    p.setLocation({ kind: 'sweden', citySlug: c.slug, cityName: c.name });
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
        <Card>
          <T variant="small">{t('location.worldNote')}</T>
          <T variant="label">{t('location.city')}</T>
          <TextInput value={city} onChangeText={setCity} style={inputStyle} placeholder="London" placeholderTextColor={colors.faint} />
          <T variant="label">{t('location.country')}</T>
          <TextInput
            value={country}
            onChangeText={setCountry}
            style={inputStyle}
            placeholder="United Kingdom"
            placeholderTextColor={colors.faint}
          />
          <T variant="label">{t('location.method')}</T>
          <View style={styles.list}>
            {ALADHAN_METHODS.map((m) => (
              <Pressable
                key={m.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: method === m.id }}
                onPress={() => setMethod(m.id)}
                style={[styles.cityRow, method === m.id && styles.selected]}
              >
                <T variant="body" color={method === m.id ? colors.dawn : colors.ink}>
                  {m.name}
                </T>
              </Pressable>
            ))}
          </View>
          {error && (
            <T variant="body" color={colors.danger}>
              {error}
            </T>
          )}
          <Button
            title={checking ? t('location.checking') : t('location.save')}
            busy={checking}
            disabled={!city.trim() || !country.trim()}
            onPress={() => void saveWorld()}
          />
        </Card>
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
  cityRow: { paddingVertical: space.m, paddingHorizontal: space.m, borderRadius: radius.control },
  selected: { backgroundColor: colors.surfacePressed },
});
