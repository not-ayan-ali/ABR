import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Heart } from 'lucide-react-native';
import { NovelRow } from '../../src/components/NovelRow';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/States';
import { T } from '../../src/components/T';
import { IconButton } from '../../src/components/TopBar';
import { useLanguage } from '../../src/i18n/LanguageProvider';
import { getDeviceId } from '../../src/lib/deviceId';
import { showSaveFailed } from '../../src/lib/messages';
import { supabase } from '../../src/lib/supabase';
import { SCREEN_PADDING } from '../../src/theme/layout';
import { useTheme } from '../../src/theme/ThemeProvider';
import type { Novel } from '../../src/types';

type FavoriteNovel = Novel & { favoriteId: string };

export default function FavoritesScreen() {
  const [favorites, setFavorites] = useState<FavoriteNovel[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const { theme } = useTheme();
  const { s } = useLanguage();
  const router = useRouter();

  const fetchFavorites = useCallback(async () => {
    try {
      const { data, error: fetchError } = await supabase
        .from('favorites')
        .select('id, novels(*)')
        .eq('device_id', await getDeviceId())
        .order('created_at', { ascending: false });
      if (fetchError) throw fetchError;
      // The novel is null once the writer has unpublished it
      setFavorites(
        (data as any[]).filter((row) => row.novels).map((row) => ({ ...row.novels, favoriteId: row.id }))
      );
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Refetch on focus: favorites are added from the Novel Details screen
  useFocusEffect(
    useCallback(() => {
      fetchFavorites();
    }, [fetchFavorites])
  );

  const handleUnfavorite = async (favoriteId: string) => {
    try {
      const { error: deleteError } = await supabase.from('favorites').delete().eq('id', favoriteId);
      if (deleteError) throw deleteError;
      setFavorites((prev) => prev.filter((novel) => novel.favoriteId !== favoriteId));
    } catch {
      showSaveFailed(s);
    }
  };

  if (loading) return <LoadingState />;
  if (error && favorites.length === 0) {
    return (
      <ErrorState
        onRetry={() => {
          setLoading(true);
          fetchFavorites();
        }}
      />
    );
  }

  return (
    <View style={styles.container}>
      <T variant="title" style={styles.heading}>
        {s.favorites.title}
      </T>
      <FlatList
        data={favorites}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchFavorites();
            }}
            tintColor={theme.secondary}
          />
        }
        renderItem={({ item }) => (
          <NovelRow
            title={item.title}
            subtitle={item.author}
            coverUrl={item.cover_image_url}
            onPress={() => router.push(`/novel/${item.id}`)}
            action={
              <IconButton onPress={() => handleUnfavorite(item.favoriteId)} label={s.favorites.remove}>
                <Heart size={20} color={theme.secondary} fill={theme.secondary} />
              </IconButton>
            }
          />
        )}
        ListEmptyComponent={<EmptyState message={s.favorites.empty} icon={Heart} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: SCREEN_PADDING, paddingTop: 12 },
  heading: { marginBottom: 16 },
  list: { flexGrow: 1, paddingBottom: 16 },
});
