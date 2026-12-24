import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import { TopBar } from '../src/components/TopBar';
import { PRIVACY_POLICY_UR } from '../src/content/privacyPolicyUr';
import { urduAlign } from '../src/lib/rtl';
import { useTheme } from '../src/theme/ThemeProvider';
import { typography } from '../src/theme/typography';

// Public address of the policy (abr-admin's /privacy.html). The button that opens
// it is hidden until the address is configured.
const HOSTED_POLICY_URL = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL;

/** Renders the policy's small Markdown subset: headings, bullets and **bold**. */
function PolicyLine({ line }: { line: string }) {
  const { theme } = useTheme();
  const text = line.trim();
  if (!text || text === '---') return null;

  const heading = text.match(/^(#+)\s+(.*)$/);
  if (heading) {
    const style = heading[1].length === 1 ? typography.headlineMd : typography.bodyLg;
    return <Text style={[style, styles.line, { color: theme.secondary }]}>{heading[2]}</Text>;
  }

  const content = text.replace(/^- /, '• ').replace(/^\*\((.*)\)\*$/, '($1)');
  return (
    <Text style={[styles.body, styles.line, { color: theme.onSurface }]}>
      {content.split('**').map((part, index) => (
        <Text key={index} style={index % 2 === 1 ? styles.bold : undefined}>
          {part}
        </Text>
      ))}
    </Text>
  );
}

export default function PrivacyScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <TopBar title="پرائیویسی پالیسی" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 40 + insets.bottom }]}>
        {PRIVACY_POLICY_UR.split('\n').map((line, index) => (
          <PolicyLine key={index} line={line} />
        ))}
        {HOSTED_POLICY_URL ? (
          <Pressable
            accessibilityRole="link"
            style={[styles.button, { borderColor: theme.secondary }]}
            onPress={() => WebBrowser.openBrowserAsync(HOSTED_POLICY_URL)}
          >
            <Text style={[typography.urduMd, { color: theme.secondary }]}>آن لائن مکمل پالیسی کھولیں</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20 },
  line: { textAlign: urduAlign, writingDirection: 'rtl', marginBottom: 8 },
  body: { fontFamily: 'NotoNastaliqUrdu_400Regular', fontSize: 16, lineHeight: 34 },
  bold: { fontFamily: 'NotoNastaliqUrdu_700Bold' },
  button: { minHeight: 48, borderRadius: 4, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
});
