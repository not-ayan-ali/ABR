import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import { Button } from '../src/components/Button';
import { T } from '../src/components/T';
import { TopBar } from '../src/components/TopBar';
import { PRIVACY_POLICY_EN } from '../src/content/privacyPolicyEn';
import { PRIVACY_POLICY_UR } from '../src/content/privacyPolicyUr';
import { useLanguage } from '../src/i18n/LanguageProvider';
import { SCREEN_PADDING } from '../src/theme/layout';
import { useTheme } from '../src/theme/ThemeProvider';
import { protectSwings, rightToLeft } from '../src/theme/typography';

// Public address of the policy (abr-admin's /privacy.html). The button that opens
// it is hidden until the address is configured.
const HOSTED_POLICY_URL = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL;

/** Renders the policy's small Markdown subset: headings, bullets and **bold**. */
function PolicyLine({ line }: { line: string }) {
  const { isRTL } = useLanguage();
  const text = line.trim();
  if (!text || text === '---') return null;

  const heading = text.match(/^(#+)\s+(.*)$/);
  if (heading) {
    return (
      <T variant={heading[1].length === 1 ? 'title' : 'heading'} color="accentText" style={styles.heading}>
        {heading[2]}
      </T>
    );
  }

  const bold = { fontFamily: isRTL ? 'NotoNastaliqUrdu_700Bold' : 'Inter_600SemiBold' };
  const plain = text.replace(/^- /, '• ').replace(/^\*\((.*)\)\*$/, '($1)');
  const content = isRTL ? rightToLeft(protectSwings(plain)) : plain;
  return (
    <T style={styles.line}>
      {content.split('**').map((part, index) => (
        <Text key={index} allowFontScaling={false} style={index % 2 === 1 ? bold : undefined}>
          {part}
        </Text>
      ))}
    </T>
  );
}

export default function PrivacyScreen() {
  const { theme } = useTheme();
  const { language, s } = useLanguage();
  const insets = useSafeAreaInsets();
  const policy = language === 'ur' ? PRIVACY_POLICY_UR : PRIVACY_POLICY_EN;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <TopBar title={s.settings.privacy} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 40 + insets.bottom }]}>
        {policy.split('\n').map((line, index) => (
          <PolicyLine key={index} line={line} />
        ))}
        {HOSTED_POLICY_URL ? (
          <Button
            kind="outline"
            label={s.settings.onlinePolicy}
            onPress={() => WebBrowser.openBrowserAsync(HOSTED_POLICY_URL)}
            style={styles.button}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: SCREEN_PADDING, paddingTop: 12 },
  heading: { marginBottom: 8, marginTop: 12 },
  line: { marginBottom: 8 },
  button: { marginTop: 20 },
});
