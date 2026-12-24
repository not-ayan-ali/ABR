import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { typography } from '../theme/typography';

/** Back button (pointing right, as the app is RTL), centred title, optional action. */
export function TopBar({ title, action }: { title?: string; action?: ReactNode }) {
  const { theme } = useTheme();
  const router = useRouter();

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  return (
    <View style={[styles.bar, { borderBottomColor: theme.outlineVariant }]}>
      <Pressable onPress={goBack} style={styles.side} accessibilityRole="button" accessibilityLabel="واپس">
        <ArrowRight size={24} color={theme.onSurface} />
      </Pressable>
      <Text style={[typography.urduMd, styles.title, { color: theme.onSurface }]} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.side}>{action}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: 56, borderBottomWidth: 1 },
  side: { width: 56, height: 48, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center' },
});
