import { ReactNode, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AArrowDown, AArrowUp, Compass, Shield, Trash2, UserRound } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { Logo } from '../src/brand/Logo';
import { Choices } from '../src/components/Choices';
import { LinkRow } from '../src/components/LinkRow';
import { T } from '../src/components/T';
import { IconButton, TopBar } from '../src/components/TopBar';
import { useLanguage } from '../src/i18n/LanguageProvider';
import { deleteReaderData } from '../src/lib/profile';
import { useReadingFontSize } from '../src/lib/readingFontSize';
import { useRewards } from '../src/rewards/RewardsProvider';
import { radius, SCREEN_PADDING } from '../src/theme/layout';
import { useTheme } from '../src/theme/ThemeProvider';
import { urduTextStyle } from '../src/theme/typography';
import { resetTour } from '../src/tour/TourProvider';

// Always Urdu, because the novels are
const SAMPLE_TEXT = 'رات گہری ہو چکی تھی اور شہر کی گلیاں خاموش تھیں۔';

export default function SettingsScreen() {
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();
  const { themeMode, setThemeMode, theme } = useTheme();
  const { language, setLanguage, s } = useLanguage();
  const { fontSize, increase, decrease } = useReadingFontSize();
  const { resetRewards } = useRewards();
  const insets = useSafeAreaInsets();

  const startOver = (href: '/(tabs)' | '/onboarding') => {
    if (router.canDismiss()) router.dismissAll();
    router.replace(href);
  };

  const replayTour = async () => {
    await resetTour();
    startOver('/(tabs)');
  };

  const deleteData = async () => {
    setDeleting(true);
    try {
      await deleteReaderData();
      await resetRewards();
      startOver('/onboarding');
    } catch {
      setDeleting(false);
      Alert.alert(s.common.error, s.settings.deleteFailed);
    }
  };

  const confirmDelete = () =>
    Alert.alert(s.settings.deleteData, s.settings.deleteConfirm, [
      { text: s.common.cancel, style: 'cancel' },
      { text: s.settings.delete, style: 'destructive', onPress: deleteData },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <TopBar title={s.settings.title} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}>
        <Section title={s.settings.language}>
          <Choices
            options={[
              { value: 'ur', label: 'اردو' },
              { value: 'en', label: 'English' },
            ]}
            selected={language}
            onSelect={setLanguage}
          />
        </Section>

        <Section title={s.settings.theme}>
          <Choices
            options={[
              { value: 'system', label: s.common.systemTheme },
              { value: 'dark', label: s.common.dark },
              { value: 'light', label: s.common.light },
            ]}
            selected={themeMode}
            onSelect={setThemeMode}
          />
        </Section>

        <Section title={s.settings.textSize}>
          <View style={[styles.sample, { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant }]}>
            <T align="center" style={urduTextStyle(fontSize, 'NotoNastaliqUrdu_400Regular')}>
              {SAMPLE_TEXT}
            </T>
            <View style={styles.sizeRow}>
              <IconButton onPress={decrease} label={s.reader.smaller}>
                <AArrowDown size={20} color={theme.accentText} />
              </IconButton>
              <T variant="label" align="center" style={styles.size}>
                {fontSize}
              </T>
              <IconButton onPress={increase} label={s.reader.larger}>
                <AArrowUp size={20} color={theme.accentText} />
              </IconButton>
            </View>
          </View>
        </Section>

        <Section title={s.settings.help}>
          <LinkRow icon={UserRound} label={s.writer.title} onPress={() => router.push('/writer')} />
          <LinkRow icon={Compass} label={s.settings.tour} onPress={replayTour} />
          <LinkRow icon={Shield} label={s.settings.privacy} onPress={() => router.push('/privacy')} />
        </Section>

        <Section title={s.settings.data}>
          <LinkRow
            icon={Trash2}
            label={s.settings.deleteData}
            color="error"
            onPress={confirmDelete}
            disabled={deleting}
          />
        </Section>

        <View style={styles.logo}>
          <Logo width={110} />
        </View>
        <T variant="caption" align="center" color="onSurfaceVariant">
          {`ABR ${Constants.expoConfig?.version}`}
        </T>
      </ScrollView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <T variant="heading" style={styles.sectionTitle}>
        {title}
      </T>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: SCREEN_PADDING, paddingTop: 12 },
  section: { marginBottom: 32 },
  sectionTitle: { marginBottom: 12 },
  sectionContent: { gap: 10 },
  sample: { padding: 20, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth },
  sizeRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 20, marginTop: 20 },
  logo: { alignItems: 'center', marginBottom: 10 },
  size: { minWidth: 32 },
});
