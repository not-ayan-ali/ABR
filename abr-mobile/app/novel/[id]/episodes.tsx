import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState, ErrorState, LoadingState } from '../../../src/components/States';
import { T } from '../../../src/components/T';
import { Tappable } from '../../../src/components/Tappable';
import { TopBar } from '../../../src/components/TopBar';
import { useLanguage } from '../../../src/i18n/LanguageProvider';
import { getDeviceId } from '../../../src/lib/deviceId';
import { FINISHED_PERCENT, progressSaved } from '../../../src/lib/progress';
import { supabase } from '../../../src/lib/supabase';
import { radius, SCREEN_PADDING } from '../../../src/theme/layout';
import { useTheme } from '../../../src/theme/ThemeProvider';
import type { EpisodeSummary } from '../../../src/types';

export default function EpisodesList() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [episodes, setEpisodes] = useState<EpisodeSummary[]>([]);
  const [readEpisodeIds, setReadEpisodeIds] = useState<Set<string>>(new Set());
  const [isBook, setIsBook] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const { theme } = useTheme();
  const { s } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const load = useCallback(async () => {
    try {
      await progressSaved();
      const [novelResult, episodesResult, finished] = await Promise.all([
        supabase.from('novels').select('format').eq('id', id).single(),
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
          .gte('progress_percent', FINISHED_PERCENT),
      ]);
      if (novelResult.error) throw novelResult.error;
      if (episodesResult.error) throw episodesResult.error;
      if (finished.error) throw finished.error;
      setIsBook(novelResult.data.format === 'book');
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
        ListEmptyComponent={<EmptyState message={s.novel.noEpisodes} />}
        renderItem={({ item }) => {
          const isRead = readEpisodeIds.has(item.id);
          return (
            <Tappable
              style={[styles.item, { borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainer }]}
              onPress={() => router.push(isBook ? `/read/${item.id}?from=start` : `/read/${item.id}`)}
            >
              <View style={[styles.number, { backgroundColor: isRead ? theme.secondary : theme.accentSoft }]}>
                {isRead ? (
                  <Check size={18} color={theme.onSecondary} strokeWidth={2.5} accessibilityLabel={s.novel.finished} />
                ) : (
                  <T variant="label" align="center" color="accentText">
                    {item.order}
                  </T>
                )}
              </View>
              <View style={styles.info}>
                <T variant="label" numberOfLines={1}>
                  {item.title}
                </T>
                {item.published_at ? (
                  <T variant="caption" color="onSurfaceVariant" numberOfLines={1}>
                    {new Date(item.published_at).toLocaleDateString('en-GB')}
                  </T>
                ) : null}
              </View>
            </Tappable>
          );
        }}
      />
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <TopBar title={isBook ? s.novel.allChapters : s.novel.allEpisodes} />
      {renderList()}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: SCREEN_PADDING, paddingTop: 12, flexGrow: 1 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 76,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  number: { width: 42, height: 42, borderRadius: radius.pill, justifyContent: 'center', alignItems: 'center' },
  info: { flex: 1 },
});
