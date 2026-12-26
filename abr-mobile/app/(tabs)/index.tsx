import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { CategoryChips } from '../../src/components/CategoryChips';
import { Cover } from '../../src/components/Cover';
import { FeaturedCarousel, FeaturedSlide } from '../../src/components/FeaturedCarousel';
import { ProgressLine } from '../../src/components/ProgressLine';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/States';
import { T } from '../../src/components/T';
import { Tappable } from '../../src/components/Tappable';
import { WriterCard } from '../../src/components/WriterCard';
import { useLanguage } from '../../src/i18n/LanguageProvider';
import { useLaunchDone } from '../../src/launch/LaunchContext';
import { fetchReadingHistory, HistoryItem } from '../../src/lib/history';
import { categoryLabel } from '../../src/lib/categories';
import { getName } from '../../src/lib/profile';
import { FINISHED_PERCENT } from '../../src/lib/progress';
import { supabase } from '../../src/lib/supabase';
import { StreakBadge } from '../../src/rewards/RewardCards';
import { radius, SCREEN_PADDING } from '../../src/theme/layout';
import { useTheme } from '../../src/theme/ThemeProvider';
import { isTourDone, TourTarget, useTour } from '../../src/tour/TourProvider';
import type { Novel } from '../../src/types';

const TOUR_DELAY_MS = 500;
// Space kept above the categories when the tour scrolls to them
const TOUR_SCROLL_MARGIN = 140;

const SECTIONS = [
  { id: 'novels', label: 'allNovels', empty: 'empty' },
  { id: 'short', label: 'shortWritings', empty: 'noShortWritings' },
] as const;

/** The most read novel, then the newest of the others. */
const featuredSlides = (novels: Novel[], mostReadId: string | null): FeaturedSlide[] => {
  const mostRead = novels.find((novel) => novel.id === mostReadId);
  const newest = novels.find((novel) => novel !== mostRead);
  const slides: FeaturedSlide[] = [];
  if (mostRead) slides.push({ kind: 'mostRead', novel: mostRead });
  if (newest) slides.push({ kind: 'newest', novel: newest });
  return slides;
};

export default function Home() {
  const [works, setWorks] = useState<Novel[]>([]); // novels and short writings, newest first
  const [mostReadId, setMostReadId] = useState<string | null>(null);
  const [shortEpisodeIds, setShortEpisodeIds] = useState(new Map<string, string>()); // by novel ID
  const [section, setSection] = useState<(typeof SECTIONS)[number]['id']>('novels');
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
  const listRef = useRef<FlatList<Novel[]>>(null);
  const categoriesY = useRef(0);

  const fetchData = useCallback(async () => {
    try {
      const [worksResult, readCounts, shortEpisodes, history] = await Promise.all([
        supabase
          .from('novels')
          .select('*')
          .eq('status', 'published')
          .order('created_at', { ascending: false }),
        supabase
          .from('novel_read_counts')
          .select('novel_id')
          .neq('format', 'short')
          .order('readers', { ascending: false })
          .limit(1),
        supabase
          .from('episodes')
          .select('id, novel_id, novels!inner(format)')
          .eq('status', 'published')
          .eq('novels.format', 'short')
          .order('order', { ascending: false }),
        fetchReadingHistory(),
      ]);
      const failed = worksResult.error || readCounts.error || shortEpisodes.error;
      if (failed) throw failed;
      setWorks(worksResult.data as Novel[]);
      setMostReadId(readCounts.data![0]?.novel_id ?? null);
      // Last first, so the first part of each writing is the one that stays in the map
      setShortEpisodeIds(new Map(shortEpisodes.data!.map((episode) => [episode.novel_id, episode.id])));
      setContinueReading(history.filter((item) => item.format !== 'short' || item.progress < FINISHED_PERCENT));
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
  const readyForTour = launchDone && focused && works.length > 0;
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
  if (error && works.length === 0) {
    return (
      <ErrorState
        onRetry={() => {
          setLoading(true);
          fetchData();
        }}
      />
    );
  }

  const novels = works.filter((work) => work.format !== 'short');
  const slides = featuredSlides(novels, mostReadId);
  const sectionWorks = section === 'short' ? works.filter((work) => work.format === 'short') : novels;
  const categories = [...new Set(sectionWorks.map((work) => work.category))];
  const visibleWorks = category ? sectionWorks.filter((work) => work.category === category) : sectionWorks;

  const openShort = (id: string) => {
    const episodeId = shortEpisodeIds.get(id);
    router.push(episodeId ? `/read/${episodeId}` : `/novel/${id}`);
  };

  const header = (
    <View>
      <View style={styles.top}>
        <T variant="label" color="onSurfaceVariant" numberOfLines={1} style={styles.greeting}>
          {s.home.greeting(name)}
        </T>
        <StreakBadge />
      </View>

      {slides.length > 0 && (
        <TourTarget id="featured" style={styles.hero}>
          <FeaturedCarousel slides={slides} />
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

      <View style={styles.writer}>
        <WriterCard />
      </View>

      <View
        accessibilityRole="tablist"
        style={[styles.sections, { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant }]}
      >
        {SECTIONS.map(({ id, label }) => {
          const active = id === section;
          return (
            <Tappable
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                setSection(id);
                setCategory(null);
              }}
              style={[styles.sectionButton, active && { backgroundColor: theme.secondary }]}
            >
              <T
                variant="label"
                align="center"
                numberOfLines={1}
                color={active ? 'onSecondary' : 'onSurfaceVariant'}
              >
                {s.home[label]}
              </T>
            </Tappable>
          );
        })}
      </View>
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

  // Novels two to a row, short writings one to a row
  const perRow = section === 'short' ? 1 : 2;
  const rows: Novel[][] = [];
  for (let start = 0; start < visibleWorks.length; start += perRow) {
    rows.push(visibleWorks.slice(start, start + perRow));
  }

  return (
    <FlatList
      ref={listRef}
      data={rows}
      keyExtractor={(row) => row[0].id}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.secondary} />}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <EmptyState message={s.home[SECTIONS.find(({ id }) => id === section)!.empty]} />
      }
      renderItem={({ item: row, index }) => (
        <Animated.View entering={FadeInDown.delay(Math.min(index, 3) * 90).duration(350)} style={styles.gridRow}>
          {row.map((work) =>
            work.format === 'short' ? (
              <Tappable
                key={work.id}
                onPress={() => openShort(work.id)}
                style={[
                  styles.shortCard,
                  { borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainer },
                ]}
              >
                <View style={[styles.shortMark, { backgroundColor: theme.secondary }]} />
                <View style={styles.shortInfo}>
                  <T variant="caption" color="accentText" numberOfLines={1}>
                    {categoryLabel(work.category, s)}
                  </T>
                  <T variant="heading">{work.title}</T>
                  {work.synopsis ? (
                    <T variant="caption" align="content" color="onSurfaceVariant" numberOfLines={2}>
                      {work.synopsis}
                    </T>
                  ) : null}
                </View>
              </Tappable>
            ) : (
              <Tappable key={work.id} onPress={() => router.push(`/novel/${work.id}`)} style={styles.card}>
                <Cover uri={work.cover_image_url} style={styles.cover} />
                <T variant="label" numberOfLines={1} style={styles.cardTitle}>
                  {work.title}
                </T>
                <T variant="caption" color="onSurfaceVariant" numberOfLines={1}>
                  {work.format === 'book' ? s.novel.book : work.author}
                </T>
              </Tappable>
            )
          )}
        </Animated.View>
      )}
    />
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
  hero: { marginHorizontal: SCREEN_PADDING, marginBottom: 28 },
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
  writer: { marginHorizontal: SCREEN_PADDING, marginBottom: 28 },
  sections: {
    flexDirection: 'row',
    gap: 6,
    padding: 6,
    marginHorizontal: SCREEN_PADDING,
    marginBottom: 18,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sectionButton: { flex: 1, minHeight: 50, justifyContent: 'center', paddingHorizontal: 6, borderRadius: radius.pill },
  gridRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: SCREEN_PADDING },
  // Fixed width so a lone card in the last row does not stretch across the screen
  card: { width: '47.5%', marginBottom: 22 },
  cover: { width: '100%', borderRadius: radius.md },
  cardTitle: { marginTop: 8 },
  shortCard: {
    flex: 1,
    flexDirection: 'row',
    gap: 16,
    padding: 16,
    marginBottom: 12,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  shortMark: { width: 4, borderRadius: radius.pill },
  shortInfo: { flex: 1, gap: 4 },
});
