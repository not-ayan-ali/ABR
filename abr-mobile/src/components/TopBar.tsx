import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight } from 'lucide-react-native';
import { useLanguage } from '../i18n/LanguageProvider';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { T } from './T';
import { Tappable } from './Tappable';

export function IconButton({
  children,
  label,
  onPress,
  disabled,
  selected,
}: {
  children: ReactNode;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
}) {
  const { theme } = useTheme();
  return (
    <Tappable
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      style={[styles.icon, { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant }]}
    >
      {children}
    </Tappable>
  );
}

/** Back button, centred title, optional action. */
export function TopBar({ title = '', action }: { title?: string; action?: ReactNode }) {
  const { theme } = useTheme();
  const { isRTL, s } = useLanguage();
  const router = useRouter();
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  return (
    <View style={styles.bar}>
      <IconButton onPress={goBack} label={s.common.back}>
        <BackIcon size={20} color={theme.onSurface} />
      </IconButton>
      <T variant="heading" align="center" numberOfLines={1} style={styles.title}>
        {title}
      </T>
      <View style={styles.side}>{action}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 12 },
  side: { width: 44 },
  title: { flex: 1 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
