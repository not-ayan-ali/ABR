import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { typography } from '../theme/typography';
import { categoryLabel } from '../lib/categories';

interface Props {
  categories: string[];
  selected: string | null;
  onSelect: (category: string | null) => void;
  showAll?: boolean;
}

export function CategoryChips({ categories, selected, onSelect, showAll = true }: Props) {
  const { theme } = useTheme();
  const options = showAll ? [null, ...categories] : categories;
  return (
    <View style={styles.row}>
      {options.map((category) => {
        const active = category === selected;
        return (
          <Pressable
            key={category ?? 'all'}
            onPress={() => onSelect(category)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.chip, { borderColor: active ? theme.secondary : theme.outlineVariant }]}
          >
            <Text style={[typography.urduSm, { color: active ? theme.secondary : theme.onSurfaceVariant }]}>
              {category ? categoryLabel(category) : 'تمام'}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 4, borderWidth: 1 },
});
