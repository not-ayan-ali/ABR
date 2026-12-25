import { Image, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useLanguage } from '../i18n/LanguageProvider';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { T } from './T';
import { Tappable } from './Tappable';
import { WriterLinks } from './WriterLinks';

export const WRITER_PHOTO = require('../../assets/images/writer.jpg');

/** Introduces the writer on Home; opens the full page. */
export function WriterCard() {
  const { theme } = useTheme();
  const { s } = useLanguage();
  const router = useRouter();

  return (
    <Tappable
      onPress={() => router.push('/writer')}
      accessibilityLabel={s.writer.title}
      style={[styles.card, { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant }]}
    >
      <Image source={WRITER_PHOTO} style={[styles.photo, { borderColor: theme.secondary }]} />
      <View style={styles.info}>
        <T variant="caption" color="accentText" numberOfLines={1}>
          {s.writer.title}
        </T>
        <T variant="heading" numberOfLines={1}>
          {s.writer.name}
        </T>
        <T variant="caption" color="onSurfaceVariant" numberOfLines={1} style={styles.role}>
          {s.writer.role}
        </T>
        <WriterLinks />
      </View>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  photo: { width: 96, height: 132, borderRadius: radius.md, borderWidth: 1.5 },
  info: { flex: 1 },
  role: { marginBottom: 12 },
});
