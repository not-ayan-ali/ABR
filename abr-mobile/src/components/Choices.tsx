import { StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { T } from './T';
import { Tappable } from './Tappable';

interface Props<Value extends string> {
  options: { value: Value; label: string }[];
  selected: Value;
  onSelect: (value: Value) => void;
}

/** A list of options where exactly one is chosen. */
export function Choices<Value extends string>({ options, selected, onSelect }: Props<Value>) {
  const { theme } = useTheme();
  return (
    <View style={styles.list}>
      {options.map(({ value, label }) => {
        const active = value === selected;
        return (
          <Tappable
            key={value}
            onPress={() => onSelect(value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={label}
            style={[
              styles.option,
              {
                borderColor: active ? theme.secondary : theme.outlineVariant,
                backgroundColor: active ? theme.accentSoft : theme.surfaceContainer,
              },
            ]}
          >
            <T variant="label" numberOfLines={1} style={styles.label}>
              {label}
            </T>
            <View
              style={[
                styles.check,
                { borderColor: active ? theme.secondary : theme.outline },
                active && { backgroundColor: theme.secondary },
              ]}
            >
              {active && <Check size={14} color={theme.onSecondary} strokeWidth={3} />}
            </View>
          </Tappable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 58,
    paddingHorizontal: 18,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  label: { flex: 1 },
  check: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
