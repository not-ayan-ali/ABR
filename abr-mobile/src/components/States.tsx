import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Feather, LucideIcon } from 'lucide-react-native';
import { useLanguage } from '../i18n/LanguageProvider';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from './Button';
import { T } from './T';

export function LoadingState() {
  const { theme } = useTheme();
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={theme.secondary} style={{ alignSelf: 'center' }} />
    </View>
  );
}

export function EmptyState({ message, icon: Icon = Feather }: { message: string; icon?: LucideIcon }) {
  const { theme } = useTheme();
  return (
    <View style={styles.center}>
      <View style={[styles.badge, { backgroundColor: theme.accentSoft }]}>
        <Icon size={30} color={theme.accentText} strokeWidth={1.5} />
      </View>
      <T align="center" color="onSurfaceVariant">
        {message}
      </T>
    </View>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  const { s } = useLanguage();
  return (
    <View style={styles.center}>
      <T align="center" color="onSurfaceVariant">
        {s.common.loadFailed}
      </T>
      <Button kind="outline" label={s.common.retry} onPress={onRetry} style={styles.retry} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', padding: 32 },
  badge: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  retry: { marginTop: 24 },
});
