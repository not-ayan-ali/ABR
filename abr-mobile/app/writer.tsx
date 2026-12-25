import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { T } from '../src/components/T';
import { TopBar } from '../src/components/TopBar';
import { WRITER_PHOTO } from '../src/components/WriterCard';
import { WriterLinks } from '../src/components/WriterLinks';
import { useLanguage } from '../src/i18n/LanguageProvider';
import { radius, SCREEN_PADDING } from '../src/theme/layout';
import { useTheme } from '../src/theme/ThemeProvider';

export default function WriterScreen() {
  const { theme } = useTheme();
  const { s } = useLanguage();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <TopBar title={s.writer.title} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}
      >
        <Image
          source={WRITER_PHOTO}
          accessibilityLabel={s.writer.name}
          style={[styles.photo, { borderColor: theme.secondary }]}
        />
        <T variant="display" align="center">
          {s.writer.name}
        </T>
        <T align="center" color="accentText" style={styles.role}>
          {s.writer.role}
        </T>
        <View style={[styles.rule, { backgroundColor: theme.secondary }]} />
        {s.writer.bio.map((paragraph) => (
          <T key={paragraph} style={styles.paragraph}>
            {paragraph}
          </T>
        ))}
        <T variant="heading" style={styles.contact}>
          {s.writer.contact}
        </T>
        <WriterLinks labelled />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: SCREEN_PADDING, paddingTop: 12 },
  photo: {
    width: 176,
    height: 242,
    alignSelf: 'center',
    borderRadius: radius.lg,
    borderWidth: 2,
    marginBottom: 20,
  },
  role: { marginTop: 4 },
  rule: { width: 56, height: 2, borderRadius: radius.pill, alignSelf: 'center', marginTop: 16, marginBottom: 24 },
  paragraph: { marginBottom: 14 },
  contact: { marginTop: 18, marginBottom: 12 },
});
