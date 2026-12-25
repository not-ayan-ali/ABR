import { StyleSheet, View } from 'react-native';
import { useLanguage } from '../i18n/LanguageProvider';
import { categoryLabel } from '../lib/categories';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { T } from './T';
import { Tappable } from './Tappable';

interface Props {
  categories: string[];
  selected: string | null;
  onSelect: (category: string | null) => void;
  showAll?: boolean;
}

export function CategoryChips({ categories, selected, onSelect, showAll = true }: Props) {
  const { theme } = useTheme();
  const { s } = useLanguage();
  const options = showAll ? [null, ...categories] : categories;
  return (
    <View style={styles.row}>
      {options.map((category) => {
        const active = category === selected;
        return (
          <Tappable
            key={category ?? 'all'}
            onPress={() => onSelect(category)}
            accessibilityState={{ selected: active }}
            style={[
              styles.chip,
              {
                backgroundColor: active ? theme.secondary : theme.surfaceContainer,
                borderColor: active ? theme.secondary : theme.outlineVariant,
              },
            ]}
          >
            <T variant="caption" align="center" numberOfLines={1} color={active ? 'onSecondary' : 'onSurfaceVariant'}>
              {category ? categoryLabel(category, s) : s.common.all}
            </T>
          </Tappable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 42,
    minWidth: 64,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
