import React, { useEffect, useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, space } from '@/constants/theme';
import { useFajr } from '@/features/session/FajrProvider';
import { readJson, writeJson } from '@/storage/keyValue';
import { Button } from './Buttons';
import { Card } from './Card';
import { T } from './T';

export const SOURCES = {
  sweden: 'https://www.islamiskaforbundet.se/bonetider/',
  world: 'https://aladhan.com/',
} as const;

function SourceLinks() {
  const { t } = useFajr();
  return (
    <View style={styles.links}>
      {(['sweden', 'world'] as const).map((k) => (
        <Pressable key={k} accessibilityRole="link" onPress={() => void Linking.openURL(SOURCES[k])} hitSlop={6}>
          <T variant="small" color={colors.dawn} style={styles.link}>
            {t(`sources.${k}`)}
          </T>
        </Pressable>
      ))}
    </View>
  );
}

/** Alltid synlig rad om varifrån tiderna kommer, med länkar. */
export function SourcesCard() {
  const { t } = useFajr();
  return (
    <Card>
      <T variant="label">{t('sources.title')}</T>
      <SourceLinks />
    </Card>
  );
}

const SEEN_KEY = 'fajr.sourcesSeen.v1';

/** Visas en gång, första gången man öppnar Bönetider. */
export function SourcesPopup() {
  const { t } = useFajr();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    void readJson<boolean>(SEEN_KEY).then((seen) => !seen && setOpen(true));
  }, []);
  const close = () => {
    setOpen(false);
    void writeJson(SEEN_KEY, true);
  };
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.scrim} onPress={close} accessibilityLabel={t('sources.ok')} />
      <View style={styles.center} pointerEvents="box-none">
        <View style={styles.dialog} accessibilityRole="alert">
          <T variant="body" style={styles.strong}>
            {t('sources.title')}
          </T>
          <T variant="small">{t('sources.body')}</T>
          <SourceLinks />
          <Button title={t('sources.ok')} onPress={close} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  links: { gap: space.s },
  link: { textDecorationLine: 'underline' },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(3,6,20,0.7)' },
  center: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', padding: space.xl },
  dialog: {
    width: '100%',
    maxWidth: 420,
    gap: space.m,
    padding: space.xl,
    borderRadius: radius.card,
    backgroundColor: colors.nightHigh,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  strong: { fontWeight: '600' },
});
