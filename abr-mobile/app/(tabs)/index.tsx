import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { BlurredCover } from '../../src/components/BlurredCover';
import { CategoryChips } from '../../src/components/CategoryChips';
import { Cover } from '../../src/components/Cover';
import { ProgressLine } from '../../src/components/ProgressLine';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/States';
import { T } from '../../src/components/T';
import { Tappable } from '../../src/components/Tappable';
import { useLanguage } from '../../src/i18n/LanguageProvider';
import { useLaunchDone } from '../../src/launch/LaunchContext';
import { fetchReadingHistory, HistoryItem } from '../../src/lib/history';
import { getName } from '../../src/lib/profile';
import { supabase } from '../../src/lib/supabase';
import { radius, SCREEN_PADDING } from '../../src/theme/layout';
import { useTheme } from '../../src/theme/ThemeProvider';
import { isTourDone, TourTarget, useTour } from '../../src/tour/TourProvider';
import type { Novel } from '../../src/types';

const TOUR_DELAY_MS = 500;
// Space kept above the categories when the tour scrolls to them
const TOUR_SCROLL_MARGIN = 140;

export default function Home() {
  const [novels, setNovels] = useState<Novel[]>([]);
  const [continueReading, setContinueReading] = useState<HistoryItem[]>([]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const { theme } = useTheme();
  const { s } = useLanguage();
  const { startTour } = useTour();
  const router = useRouter();
  const focused = useIsFocused();
  const launchDone = useLaunchDone();
  const listRef = useRef<FlatList>(null);
  const categoriesY = useRef(0);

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
      getName().then(setName);
    }, [fetchData])
  );

  // The tour plays once, on the first visit with something to show
  const readyForTour = launchDone && focused && novels.length > 0;
  useEffect(() => {
    if (!readyForTour) return;
    let left = false;
    const timer = setTimeout(async () => {
      if ((await isTourDone()) || left) return;
      startTour((step) =>
        listRef.current?.scrollToOffset({
          offset: step === 'categories' ? Math.max(categoriesY.current - TOUR_SCROLL_MARGIN, 0) : 0,
          animated: false,
        })
      );
    }, TOUR_DELAY_MS);
    return () => {
      left = true;
      clearTimeout(timer);
    };
  }, [readyForTour, startTour]);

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
    <View>
      <View style={styles.top}>
        <T variant="label" color="onSurfaceVariant" numberOfLines={1} style={styles.greeting}>
          {s.home.greeting(name)}
        </T>
        <T variant="title" color="accentText" align="center" style={styles.brand}>
          ABR
        </T>
      </View>

      {featured && (
        <TourTarget id="featured" style={styles.hero}>
          <FeaturedNovel novel={featured} onPress={() => router.push(`/novel/${featured.id}`)} />
        </TourTarget>
      )}

      {continueReading.length > 0 && (
        <View style={styles.section}>
          <T variant="heading" style={styles.heading}>
            {s.home.continueReading}
          </T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shelf}>
            {continueReading.map((item) => (
              <Tappable
                key={item.novelId}
                style={[
                  styles.continueCard,
                  { borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainer },
                ]}
                onPress={() => router.push(`/read/${item.episodeId}`)}
              >
                <Cover uri={item.coverUrl} style={styles.continueCover} />
                <View style={styles.continueInfo}>
                  <T variant="label" numberOfLines={1}>
                    {item.novelTitle}
                  </T>
                  <T variant="caption" color="onSurfaceVariant" numberOfLines={1}>
                    {item.episodeTitle}
                  </T>
                  <ProgressLine percent={item.progress} style={styles.continueProgress} />
                </View>
              </Tappable>
            ))}
          </ScrollView>
        </View>
      )}

      <T variant="heading" style={styles.heading}>
        {s.home.allNovels}
      </T>
      {categories.length > 1 && (
        <View
          style={styles.chips}
          onLayout={(event) => {
            categoriesY.current = event.nativeEvent.layout.y;
          }}
        >
          <TourTarget id="categories">
            <CategoryChips categories={categories} selected={category} onSelect={setCategory} />
          </TourTarget>
        </View>
      )}
    </View>
  );

  return (
    <FlatList
      ref={listRef}
      data={visibleNovels}
      keyExtractor={(item) => item.id}
      numColumns={2}
      columnWrapperStyle={styles.gridRow}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.secondary} />}
      ListHeaderComponent={header}
      ListEmptyComponent={<EmptyState message={s.home.empty} />}
      renderItem={({ item, index }) => (
        <Animated.View entering={FadeInDown.delay(Math.min(index, 6) * 60).duration(350)} style={styles.card}>
          <Tappable onPress={() => router.push(`/novel/${item.id}`)}>
            <Cover uri={item.cover_image_url} style={styles.cover} />
            <T variant="label" numberOfLines={1} style={styles.cardTitle}>
              {item.title}
            </T>
            <T variant="caption" color="onSurfaceVariant" numberOfLines={1}>
              {item.author}
            </T>
          </Tappable>
        </Animated.View>
      )}
    />
  );
}

function FeaturedNovel({ novel, onPress }: { novel: Novel; onPress: () => void }) {
  const { theme } = useTheme();
  const { s } = useLanguage();
  return (
    <Tappable
      onPress={onPress}
      style={[styles.heroCard, { borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainer }]}
    >
      <BlurredCover uri={novel.cover_image_url} fadeTo={theme.surfaceContainer} veil="b3" />
      <View style={styles.heroRow}>
        <Cover uri={novel.cover_image_url} style={styles.heroCover} iconSize={44} />
        <View style={styles.heroText}>
          <T variant="caption" color="accentText" numberOfLines={1}>
            {s.home.featured}
          </T>
          <T variant="title">{novel.title}</T>
          <T variant="caption" color="onSurfaceVariant" numberOfLines={1}>
            {novel.author}
          </T>
        </View>
      </View>
      {novel.synopsis ? (
        <T numberOfLines={2} align="content" style={styles.heroSynopsis}>
          {novel.synopsis}
        </T>
      ) : null}
      {/* The whole card is the button; this only shows it */}
      <View style={[styles.heroButton, { backgroundColor: theme.secondary }]}>
        <T variant="label" align="center" color="onSecondary" numberOfLines={1}>
          {s.home.read}
        </T>
      </View>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 24, flexGrow: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: SCREEN_PADDING,
    paddingTop: 12,
    paddingBottom: 16,
  },
  greeting: { flex: 1 },
  brand: { letterSpacing: 3 },
  hero: { marginHorizontal: SCREEN_PADDING, marginBottom: 28 },
  heroCard: { padding: 16, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  heroCover: { width: 118, borderRadius: radius.md },
  heroText: { flex: 1, gap: 6 },
  heroSynopsis: { marginTop: 14 },
  heroButton: { minHeight: 48, justifyContent: 'center', marginTop: 14, borderRadius: radius.md },
  section: { marginBottom: 28 },
  heading: { marginHorizontal: SCREEN_PADDING, marginBottom: 10 },
  chips: { paddingHorizontal: SCREEN_PADDING, marginBottom: 20 },
  shelf: { paddingHorizontal: SCREEN_PADDING, gap: 12 },
  continueCard: {
    width: 270,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 10,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  continueCover: { width: 60 },
  continueInfo: { flex: 1 },
  continueProgress: { marginTop: 8 },
  gridRow: { paddingHorizontal: SCREEN_PADDING, justifyContent: 'space-between' },
  // Fixed width so a lone card in the last row does not stretch across the screen
  card: { width: '47.5%', marginBottom: 22 },
  cover: { width: '100%', borderRadius: radius.md },
  cardTitle: { marginTop: 8 },
});
