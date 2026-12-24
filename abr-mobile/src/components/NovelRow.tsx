import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { typography } from '../theme/typography';
import { urduAlign } from '../lib/rtl';
import { Cover } from './Cover';

interface Props {
  title: string;
  subtitle: string;
  coverUrl?: string | null;
  progress?: number;
  onPress: () => void;
  action?: ReactNode;
}

/** One-line novel card used by Search, Favorites and My Activity. */
export function NovelRow({ title, subtitle, coverUrl, progress, onPress, action }: Props) {
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.card, { borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainer }]}
    >
      <Cover uri={coverUrl} style={styles.cover} iconSize={24} />
      <View style={styles.info}>
        <Text style={[typography.urduMd, { color: theme.onSurface, textAlign: urduAlign }]} numberOfLines={1}>
          {title}
        </Text>
        <Text style={[typography.urduSm, { color: theme.onSurfaceVariant, textAlign: urduAlign }]} numberOfLines={1}>
          {subtitle}
        </Text>
        {progress !== undefined && (
          <View style={[styles.track, { backgroundColor: theme.surfaceBright }]}>
            <View style={{ width: `${progress}%`, height: '100%', backgroundColor: theme.secondary }} />
          </View>
        )}
      </View>
      {action}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    borderRadius: 6,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cover: { width: 64, height: 90 },
  info: { flex: 1, paddingHorizontal: 12, paddingVertical: 4 },
  track: { height: 3, marginTop: 4, overflow: 'hidden' },
});
