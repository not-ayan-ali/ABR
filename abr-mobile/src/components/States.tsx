import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { typography } from '../theme/typography';

export function LoadingState() {
  const { theme } = useTheme();
  return (
    <View style={[styles.center, { backgroundColor: theme.background }]}>
      <ActivityIndicator size="large" color={theme.secondary} />
    </View>
  );
}

export function EmptyState({ message }: { message: string }) {
  const { theme } = useTheme();
  return (
    <View style={styles.center}>
      <Text style={[typography.bodyMd, styles.message, { color: theme.onSurfaceVariant }]}>{message}</Text>
    </View>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.center, { backgroundColor: theme.background }]}>
      <Text style={[typography.bodyMd, styles.message, { color: theme.onSurfaceVariant }]}>
        لوڈ نہیں ہو سکا۔ انٹرنیٹ کنکشن دیکھ کر دوبارہ کوشش کریں۔
      </Text>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        style={[styles.retry, { borderColor: theme.secondary }]}
      >
        <Text style={[typography.urduMd, { color: theme.secondary }]}>دوبارہ کوشش کریں</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  message: { textAlign: 'center' },
  retry: { marginTop: 16, paddingHorizontal: 24, paddingVertical: 8, borderRadius: 4, borderWidth: 1 },
});
