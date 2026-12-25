import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';

export function ProgressLine({ percent, style }: { percent: number; style?: StyleProp<ViewStyle> }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.track, { backgroundColor: theme.surfaceBright }, style]}>
      <View style={[styles.fill, { width: `${percent}%`, backgroundColor: theme.secondary }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 4, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
});
