import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState, ErrorState, LoadingState } from '../../../src/components/States';
import { TopBar } from '../../../src/components/TopBar';
import { getDeviceId } from '../../../src/lib/deviceId';
import { progressSaved } from '../../../src/lib/progress';
import { urduAlign } from '../../../src/lib/rtl';
import { supabase } from '../../../src/lib/supabase';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { typography } from '../../../src/theme/typography';
import type { EpisodeSummary } from '../../../src/types';

const READ_THRESHOLD_PERCENT = 95;

export default function EpisodesList() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [episodes, setEpisodes] = useState<EpisodeSummary[]>([]);
  const [readEpisodeIds, setReadEpisodeIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const { theme } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const load = useCallback(async () => {
    try {
      await progressSaved();
      const [episodesResult, finished] = await Promise.all([
        supabase
          .from('episodes')
          .select('id, title, order, published_at')
          .eq('novel_id', id)
          .eq('status', 'published')
          .order('order', { ascending: true }),
        supabase
          .from('reading_progress')
          .select('episode_id, episodes!inner(novel_id)')
          .eq('device_id', await getDeviceId())
          .eq('episodes.novel_id', id)
          .gte('progress_percent', READ_THRESHOLD_PERCENT),
      ]);
      if (episodesResult.error) throw episodesResult.error;
      if (finished.error) throw finished.error;
      setEpisodes(episodesResult.data as EpisodeSummary[]);
      setReadEpisodeIds(new Set(finished.data.map((row) => row.episode_id as string)));
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Refetch on focus so an episode just finished shows as read
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const renderList = () => {
    if (loading) return <LoadingState />;
    if (error && episodes.length === 0) {
      return (
        <ErrorState
          onRetry={() => {
            setLoading(true);
            load();
          }}
        />
      );
    }
    return (
      <FlatList
        data={episodes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: 16 + insets.bottom }]}
        ListEmptyComponent={<EmptyState message="ابھی کوئی قسط شائع نہیں ہوئی ہے۔" />}
        renderItem={({ item }) => {
          const isRead = readEpisodeIds.has(item.id);
          return (
            <Pressable
              accessibilityRole="button"
              style={[styles.item, { borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainer }]}
              onPress={() => router.push(`/read/${item.id}`)}
            >
              <View style={{ flex: 1 }}>
                <Text style={[typography.urduMd, { color: theme.onSurface, textAlign: urduAlign }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[typography.labelSm, { color: theme.onSurfaceVariant, textAlign: urduAlign }]}>
                  #{item.order}
                  {item.published_at ? ` · ${new Date(item.published_at).toLocaleDateString('en-GB')}` : ''}
                </Text>
              </View>
              {isRead && (
                <View style={[styles.readBadge, { borderColor: theme.secondary }]}>
                  <Text style={[typography.urduSm, { color: theme.secondary }]}>پڑھ لیا</Text>
                </View>
              )}
            </Pressable>
          );
        }}
      />
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <TopBar title="اقساط" />
      {renderList()}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, flexGrow: 1 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    marginBottom: 12,
    borderRadius: 6,
    borderWidth: 1,
  },
  readBadge: { paddingHorizontal: 10, borderRadius: 4, borderWidth: 1 },
});
