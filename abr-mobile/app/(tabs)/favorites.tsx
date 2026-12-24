import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Heart } from 'lucide-react-native';
import { NovelRow } from '../../src/components/NovelRow';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/States';
import { getDeviceId } from '../../src/lib/deviceId';
import { showSaveFailed } from '../../src/lib/messages';
import { supabase } from '../../src/lib/supabase';
import { useTheme } from '../../src/theme/ThemeProvider';
import { typography } from '../../src/theme/typography';
import type { Novel } from '../../src/types';

type FavoriteNovel = Novel & { favoriteId: string };

export default function FavoritesScreen() {
  const [favorites, setFavorites] = useState<FavoriteNovel[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const { theme } = useTheme();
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
      showSaveFailed();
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
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={[typography.headlineMd, styles.heading, { color: theme.onSurface }]}>پسندیدہ ناولز</Text>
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
              <Pressable
                onPress={() => handleUnfavorite(item.favoriteId)}
                style={styles.heartButton}
                accessibilityRole="button"
                accessibilityLabel="پسندیدہ سے ہٹائیں"
              >
                <Heart size={20} color={theme.secondary} fill={theme.secondary} />
              </Pressable>
            }
          />
        )}
        ListEmptyComponent={<EmptyState message="کوئی پسندیدہ ناول موجود نہیں ہے۔" />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  heading: { textAlign: 'center', marginBottom: 8 },
  list: { flexGrow: 1, paddingBottom: 16 },
  heartButton: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
});
