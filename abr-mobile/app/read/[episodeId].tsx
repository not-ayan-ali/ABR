import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { AArrowDown, AArrowUp, ChevronLeft, ChevronRight, Moon, Star, Sun } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookReader } from '../../src/book/BookReader';
import { loadBook, LoadedBook } from '../../src/book/loadBook';
import { LinkRow } from '../../src/components/LinkRow';
import { ErrorState, LoadingState } from '../../src/components/States';
import { alignTo, T } from '../../src/components/T';
import { Tappable } from '../../src/components/Tappable';
import { IconButton, TopBar } from '../../src/components/TopBar';
import { useLanguage } from '../../src/i18n/LanguageProvider';
import { getDeviceId } from '../../src/lib/deviceId';
import { FINISHED_PERCENT, saveReadingProgress } from '../../src/lib/progress';
import { useReadingFontSize } from '../../src/lib/readingFontSize';
import { supabase } from '../../src/lib/supabase';
import { useReadingRewards } from '../../src/rewards/RewardsProvider';
import { radius } from '../../src/theme/layout';
import { useTheme } from '../../src/theme/ThemeProvider';
import { protectSwings, rightToLeft, urduTextStyle } from '../../src/theme/typography';
import type { Episode, Novel, NovelFormat, TextAlignment } from '../../src/types';

interface SavedProgress {
  percent: number;
  scrollY: number;
}

interface LoadedEpisode {
  episode: Episode;
  format: NovelFormat;
  prevId: string | null;
  nextId: string | null;
  saved: SavedProgress;
}

const loadEpisode = async (episodeId: string): Promise<LoadedEpisode | LoadedBook> => {
  const [episodeResult, progressResult] = await Promise.all([
    supabase.from('episodes').select('*, novels(title, author, cover_image_url, format)').eq('id', episodeId).single(),
    supabase
      .from('reading_progress')
      .select('scroll_position, progress_percent')
      .eq('device_id', await getDeviceId())
      .eq('episode_id', episodeId)
      .maybeSingle(),
  ]);
  if (episodeResult.error) throw episodeResult.error;
  if (progressResult.error) throw progressResult.error;
  const { novels: novel, ...episode } = episodeResult.data as Episode & {
    novels: Pick<Novel, 'title' | 'author' | 'cover_image_url' | 'format'>;
  };
  if (novel.format === 'book') return loadBook(episode.novel_id, novel);

  const siblings = await supabase
    .from('episodes')
    .select('id')
    .eq('novel_id', episode.novel_id)
    .eq('status', 'published')
    .order('order', { ascending: true });
  if (siblings.error) throw siblings.error;
  const ids = siblings.data.map((row) => row.id as string);
  const index = ids.indexOf(episodeId);

  return {
    episode,
    format: novel.format,
    prevId: ids[index - 1] ?? null,
    nextId: index >= 0 ? ids[index + 1] ?? null : null,
    saved: {
      percent: Number(progressResult.data?.progress_percent ?? 0),
      scrollY: Number(progressResult.data?.scroll_position ?? 0),
    },
  };
};

export default function ReadingScreen() {
  const { episodeId, from } = useLocalSearchParams<{ episodeId: string; from?: string }>();
  // Keyed, so moving to another episode starts fresh and one episode's scroll
  // position can never be saved against another.
  return <EpisodeLoader key={episodeId} episodeId={episodeId} fromStart={from === 'start'} />;
}

function EpisodeLoader({ episodeId, fromStart }: { episodeId: string; fromStart: boolean }) {
  const [loaded, setLoaded] = useState<LoadedEpisode | LoadedBook | null>(null);
  const [error, setError] = useState(false);
  const { theme } = useTheme();

  const load = useCallback(() => {
    setError(false);
    loadEpisode(episodeId).then(setLoaded, () => setError(true));
  }, [episodeId]);

  useEffect(load, [load]);

  if (loaded) {
    return 'chapters' in loaded ? (
      <BookReader {...loaded} openChapterId={episodeId} fromStart={fromStart} />
    ) : (
      <Reader {...loaded} />
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <TopBar />
      {error ? <ErrorState onRetry={load} /> : <LoadingState />}
    </View>
  );
}

function Reader({ episode, format, prevId, nextId, saved }: LoadedEpisode) {
  const { theme, isDark, setThemeMode } = useTheme();
  const { isRTL, s } = useLanguage();
  const { fontSize, increase, decrease } = useReadingFontSize();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [progress, setProgress] = useState(0); // 0 to 1, for the bar

  useReadingRewards(episode.id, progress * 100 >= FINISHED_PERCENT);

  const scrollRef = useRef<ScrollView>(null);
  // A finished episode opens from the top again
  const restoreY = useRef(saved.percent >= FINISHED_PERCENT ? 0 : saved.scrollY);
  const position = useRef<SavedProgress>({ percent: saved.percent, scrollY: restoreY.current });
  const viewportHeight = useRef(0);
  const contentHeight = useRef(0);
  const savedOnOpen = useRef(false);

  const saveProgress = useCallback(() => {
    saveReadingProgress(episode.id, position.current.percent, position.current.scrollY);
  }, [episode.id]);

  // Save on leaving the screen, and when the app goes to the background
  useFocusEffect(
    useCallback(() => {
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'background') saveProgress();
      });
      return () => {
        subscription.remove();
        saveProgress();
      };
    }, [saveProgress])
  );

  const updateProgress = (scrollY: number) => {
    if (!viewportHeight.current || !contentHeight.current) return;
    const fraction = Math.min(Math.max((scrollY + viewportHeight.current) / contentHeight.current, 0), 1);
    setProgress(fraction);
    // Scrolling back up must not turn a finished episode into an unread one
    position.current = { percent: Math.max(position.current.percent, Math.round(fraction * 100)), scrollY };
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    // Ignore events from before the saved position has been restored
    if (restoreY.current === 0) updateProgress(event.nativeEvent.contentOffset.y);
  };

  // Runs when either height is known or changes. An episode short enough to fit
  // on screen never scrolls, so this is also what marks it as read.
  const handleMeasured = () => {
    if (!viewportHeight.current || !contentHeight.current) return;
    const target = restoreY.current;
    if (target > 0) {
      restoreY.current = 0;
      scrollRef.current?.scrollTo({ y: target, animated: false });
    }
    updateProgress(target || position.current.scrollY);
    // Opening an episode already makes it the one to continue from
    if (!savedOnOpen.current) {
      savedOnOpen.current = true;
      saveProgress();
    }
  };

  const hasOthers = prevId !== null || nextId !== null;
  const ThemeIcon = isDark ? Sun : Moon;
  const PreviousIcon = isRTL ? ChevronRight : ChevronLeft;
  const NextIcon = isRTL ? ChevronLeft : ChevronRight;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <TopBar
        title={episode.title}
        action={
          <IconButton
            onPress={() => setThemeMode(isDark ? 'light' : 'dark')}
            label={isDark ? s.reader.toLight : s.reader.toDark}
          >
            <ThemeIcon size={20} color={theme.accentText} />
          </IconButton>
        }
      />
      <View style={[styles.progressTrack, { backgroundColor: theme.surfaceBright }]}>
        <View style={{ width: `${progress * 100}%`, height: '100%', backgroundColor: theme.secondary }} />
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        scrollEventThrottle={100}
        onScroll={handleScroll}
        onScrollEndDrag={saveProgress}
        onMomentumScrollEnd={saveProgress}
        onLayout={(event) => {
          viewportHeight.current = event.nativeEvent.layout.height;
          handleMeasured();
        }}
        onContentSizeChange={(_width, height) => {
          contentHeight.current = height;
          handleMeasured();
        }}
      >
        <T variant="title" align="center" color="accentText" style={styles.title}>
          {episode.title}
        </T>
        <View style={[styles.ornament, { backgroundColor: theme.secondary }]} />
        <EpisodeBody
          body={episode.body}
          align={episode.text_align ?? 'right'}
          fontSize={fontSize}
          color={theme.onSurface}
          layoutIsRTL={isRTL}
        />
        {format === 'short' && (
          <View style={styles.details}>
            <LinkRow
              icon={Star}
              label={s.novel.details}
              onPress={() => router.push(`/novel/${episode.novel_id}`)}
            />
          </View>
        )}
      </ScrollView>

      <View style={{ paddingBottom: 10 + insets.bottom, paddingTop: 6 }}>
        <View style={[styles.controls, { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant }]}>
          {hasOthers && (
            <Tappable
              style={[styles.navButton, !prevId && styles.disabled]}
              onPress={() => router.replace(`/read/${prevId}`)}
              disabled={!prevId}
            >
              <PreviousIcon size={20} color={theme.accentText} />
              <T variant="caption" numberOfLines={1} style={styles.navLabel}>
                {s.reader.previous}
              </T>
            </Tappable>
          )}
          <IconButton onPress={decrease} label={s.reader.smaller}>
            <AArrowDown size={20} color={theme.accentText} />
          </IconButton>
          <IconButton onPress={increase} label={s.reader.larger}>
            <AArrowUp size={20} color={theme.accentText} />
          </IconButton>
          {hasOthers && (
            <Tappable
              style={[styles.navButton, !nextId && styles.disabled]}
              onPress={() => router.replace(`/read/${nextId}`)}
              disabled={!nextId}
            >
              <T variant="caption" align={isRTL ? 'left' : 'right'} numberOfLines={1} style={styles.navLabel}>
                {s.reader.next}
              </T>
              <NextIcon size={20} color={theme.accentText} />
            </Tappable>
          )}
        </View>
      </View>
    </View>
  );
}

interface EpisodeBodyProps {
  body: string;
  align: TextAlignment;
  fontSize: number;
  color: string;
  layoutIsRTL: boolean;
}

// Memoised and split by paragraph: scrolling updates the progress bar many times a
// second, and laying out a whole long episode each time would make it stutter.
const EpisodeBody = memo(function EpisodeBody({ body, align, fontSize, color, layoutIsRTL }: EpisodeBodyProps) {
  const style = [
    urduTextStyle(fontSize, 'NotoNastaliqUrdu_400Regular'),
    styles.paragraph,
    { color, textAlign: alignTo(align, layoutIsRTL) },
  ];
  return (
    <>
      {body.split(/\r?\n/).map((paragraph, index) => (
        <Text key={index} style={style} allowFontScaling={false}>
          {/* An empty line, as between the couplets of a poem, still takes up a line */}
          {rightToLeft(align === 'right' ? protectSwings(paragraph) : paragraph) || '\u00A0'}
        </Text>
      ))}
    </>
  );
});

const styles = StyleSheet.create({
  progressTrack: { height: 3, overflow: 'hidden' },
  content: { paddingTop: 24, paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' },
  title: { paddingHorizontal: 24 },
  ornament: { width: 56, height: 2, borderRadius: radius.pill, alignSelf: 'center', marginTop: 16, marginBottom: 28 },
  details: { marginTop: 40, paddingHorizontal: 24 },
  paragraph: { writingDirection: 'rtl', paddingHorizontal: 24 },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 16,
    padding: 8,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  navButton: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 48, paddingHorizontal: 6 },
  navLabel: { flex: 1 },
  disabled: { opacity: 0.35 },
});
