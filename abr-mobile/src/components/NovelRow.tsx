import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { Cover } from './Cover';
import { ProgressLine } from './ProgressLine';
import { T } from './T';
import { Tappable } from './Tappable';

interface Props {
  title: string;
  subtitle: string;
  coverUrl?: string | null;
  progress?: number;
  onPress: () => void;
  action?: ReactNode;
}

/** One-line novel card used by Search, Favorites and Profile. */
export function NovelRow({ title, subtitle, coverUrl, progress, onPress, action }: Props) {
  const { theme } = useTheme();
  return (
    <Tappable
      onPress={onPress}
      style={[styles.card, { borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainer }]}
    >
      <Cover uri={coverUrl} style={styles.cover} iconSize={22} />
      <View style={styles.info}>
        <T variant="label" numberOfLines={1}>
          {title}
        </T>
        <T variant="caption" color="onSurfaceVariant" numberOfLines={1}>
          {subtitle}
        </T>
        {progress !== undefined && <ProgressLine percent={progress} style={styles.progress} />}
      </View>
      {action}
    </Tappable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 10,
    marginBottom: 12,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cover: { width: 58 },
  info: { flex: 1 },
  progress: { marginTop: 8 },
});
