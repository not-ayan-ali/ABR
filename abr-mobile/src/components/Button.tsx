import { StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/layout';
import { T } from './T';
import { Tappable } from './Tappable';

interface Props {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'outline';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, kind = 'primary', disabled = false, style }: Props) {
  const { theme } = useTheme();
  const primary = kind === 'primary';
  return (
    <Tappable
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ disabled }}
      style={[
        styles.button,
        { borderColor: theme.secondary, backgroundColor: primary ? theme.secondary : 'transparent' },
        disabled && styles.disabled,
        style,
      ]}
    >
      <T variant="label" align="center" numberOfLines={1} color={primary ? 'onSecondary' : 'accentText'}>
        {label}
      </T>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  // Children stretch to the full width, so labels are never measured too narrow
  button: { minHeight: 54, justifyContent: 'center', paddingHorizontal: 20, borderRadius: radius.md, borderWidth: 1 },
  disabled: { opacity: 0.45 },
});
