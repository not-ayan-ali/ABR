import { StyleSheet } from 'react-native';
import { ChevronLeft, ChevronRight, LucideIcon } from 'lucide-react-native';
import { useLanguage } from '../i18n/LanguageProvider';
import type { Theme } from '../theme/colors';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { T } from './T';
import { Tappable } from './Tappable';

interface Props {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  color?: keyof Theme;
  disabled?: boolean;
}

/** A row that leads to another screen or action. */
export function LinkRow({ icon: Icon, label, onPress, color = 'onSurface', disabled }: Props) {
  const { theme } = useTheme();
  const { isRTL } = useLanguage();
  const Chevron = isRTL ? ChevronLeft : ChevronRight;
  return (
    <Tappable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.link,
        { borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainer, opacity: disabled ? 0.5 : 1 },
      ]}
    >
      <Icon size={20} color={color === 'onSurface' ? theme.accentText : theme[color]} />
      <T variant="label" color={color} numberOfLines={1} style={styles.linkLabel}>
        {label}
      </T>
      <Chevron size={18} color={theme.onSurfaceVariant} />
    </Tappable>
  );
}

const styles = StyleSheet.create({
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 58,
    paddingHorizontal: 18,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  linkLabel: { flex: 1 },
});
