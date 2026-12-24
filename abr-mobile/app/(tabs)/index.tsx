import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { CategoryChips } from '../../src/components/CategoryChips';
import { Cover } from '../../src/components/Cover';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/States';
import { fetchReadingHistory, HistoryItem } from '../../src/lib/history';
import { urduAlign } from '../../src/lib/rtl';
import { supabase } from '../../src/lib/supabase';
import { useTheme } from '../../src/theme/ThemeProvider';
import { typography } from '../../src/theme/typography';
import type { Novel } from '../../src/types';

export default function Home() {
  const [novels, setNovels] = useState<Novel[]>([]);
  const [continueReading, setContinueReading] = useState<HistoryItem[]>([]);
  const [category, setCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const { theme } = useTheme();
  const router = useRouter();

  const fetchData = useCallback(async () => {
    try {
      const [novelsResult, history] = await Promise.all([
        supabase
          .from('novels')
          .select('*')
          .eq('status', 'published')
          .order('created_at', { ascending: false }),
        fetchReadingHistory(),
      ]);
      if (novelsResult.error) throw novelsResult.error;
      setNovels(novelsResult.data as Novel[]);
      setContinueReading(history);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Refetch on focus: reading an episode changes the Continue Reading shelf
  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  if (loading) return <LoadingState />;
  if (error && novels.length === 0) {
    return (
      <ErrorState
        onRetry={() => {
          setLoading(true);
          fetchData();
        }}
      />
    );
  }

  const featured = novels[0];
  const categories = [...new Set(novels.map((novel) => novel.category))];
  const visibleNovels = category ? novels.filter((novel) => novel.category === category) : novels;

  const header = (
    <>
      <Text style={[typography.headlineMd, styles.brand, { color: theme.secondary }]}>ABR</Text>

      {featured && (
        <Pressable
          accessibilityRole="button"
          style={[styles.hero, { borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainerHigh }]}
          onPress={() => router.push(`/novel/${featured.id}`)}
        >
          <Cover uri={featured.cover_image_url} style={styles.heroCover} iconSize={48} />
          <View style={styles.heroContent}>
            <Text style={[typography.headlineMd, { color: theme.onSurface, textAlign: urduAlign }]}>
              {featured.title}
            </Text>
            {featured.synopsis ? (
              <Text
                style={[typography.bodyMd, { color: theme.onSurfaceVariant, textAlign: urduAlign }]}
                numberOfLines={2}
              >
                {featured.synopsis}
              </Text>
            ) : null}
            <ArrowLeft size={22} color={theme.secondary} style={styles.heroArrow} />
          </View>
        </Pressable>
      )}

      {continueReading.length > 0 && (
        <View style={styles.section}>
          <Text style={[typography.headlineMd, styles.heading, { color: theme.onSurface }]}>جاری رکھیں</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shelf}>
            {continueReading.map((item) => (
              <Pressable
                key={item.novelId}
                accessibilityRole="button"
                style={[
                  styles.continueCard,
                  { borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainer },
                ]}
                onPress={() => router.push(`/read/${item.episodeId}`)}
              >
                <Cover uri={item.coverUrl} style={styles.continueCover} />
                <View style={styles.cardInfo}>
                  <Text
                    style={[typography.urduMd, { color: theme.onSurface, textAlign: urduAlign }]}
                    numberOfLines={1}
                  >
                    {item.novelTitle}
                  </Text>
                  <View style={[styles.miniProgressBar, { backgroundColor: theme.surfaceBright }]}>
                    <View
                      style={{ width: `${item.progress}%`, height: '100%', backgroundColor: theme.secondary }}
                    />
                  </View>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      <Text style={[typography.headlineMd, styles.heading, { color: theme.onSurface }]}>تمام ناول</Text>
      {categories.length > 1 && (
        <View style={styles.chips}>
          <CategoryChips categories={categories} selected={category} onSelect={setCategory} />
        </View>
      )}
    </>
  );

  return (
    <FlatList
      style={[styles.container, { backgroundColor: theme.background }]}
      data={visibleNovels}
      keyExtractor={(item) => item.id}
      numColumns={2}
      columnWrapperStyle={styles.gridRow}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.secondary} />}
      ListHeaderComponent={header}
      ListEmptyComponent={<EmptyState message="کوئی ناول دستیاب نہیں ہے۔" />}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          style={[styles.card, { borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainer }]}
          onPress={() => router.push(`/novel/${item.id}`)}
        >
          <Cover uri={item.cover_image_url} style={styles.cover} />
          <View style={styles.cardInfo}>
            <Text style={[typography.urduMd, { color: theme.onSurface, textAlign: urduAlign }]} numberOfLines={1}>
              {item.title}
            </Text>
            <Text
              style={[typography.urduSm, { color: theme.onSurfaceVariant, textAlign: urduAlign }]}
              numberOfLines={1}
            >
              {item.author}
            </Text>
          </View>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 24, flexGrow: 1 },
  brand: { textAlign: 'center' },
  hero: { marginHorizontal: 16, marginBottom: 16, borderRadius: 6, borderWidth: 1, overflow: 'hidden' },
  heroCover: { width: '100%', height: 200 },
  heroContent: { padding: 16 },
  heroArrow: { alignSelf: 'flex-end' },
  section: { marginBottom: 16 },
  heading: { paddingHorizontal: 16, marginBottom: 8, textAlign: urduAlign },
  chips: { paddingHorizontal: 16, marginBottom: 12 },
  shelf: { paddingHorizontal: 16, gap: 12 },
  gridRow: { paddingHorizontal: 16, justifyContent: 'space-between' },
  // Fixed width so a lone card in the last row does not stretch across the screen
  card: { width: '48%', marginBottom: 16, borderRadius: 6, borderWidth: 1, overflow: 'hidden' },
  cover: { width: '100%', height: 200 },
  cardInfo: { padding: 8 },
  continueCard: { width: 140, borderRadius: 6, borderWidth: 1, overflow: 'hidden' },
  continueCover: { width: '100%', height: 140 },
  miniProgressBar: { height: 4, marginTop: 6, overflow: 'hidden' },
});
