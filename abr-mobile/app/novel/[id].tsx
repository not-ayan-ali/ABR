import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Heart, Star, UserRound } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurredCover } from '../../src/components/BlurredCover';
import { Button } from '../../src/components/Button';
import { Cover } from '../../src/components/Cover';
import { LinkRow } from '../../src/components/LinkRow';
import { ErrorState, LoadingState } from '../../src/components/States';
import { T } from '../../src/components/T';
import { Tappable } from '../../src/components/Tappable';
import { IconButton, TopBar } from '../../src/components/TopBar';
import { useLanguage } from '../../src/i18n/LanguageProvider';
import { categoryLabel } from '../../src/lib/categories';
import { getDeviceId } from '../../src/lib/deviceId';
import { showSaveFailed } from '../../src/lib/messages';
import { progressSaved } from '../../src/lib/progress';
import { supabase } from '../../src/lib/supabase';
import { radius, SCREEN_PADDING } from '../../src/theme/layout';
import { useTheme } from '../../src/theme/ThemeProvider';
import type { Novel } from '../../src/types';

const STARS = [1, 2, 3, 4, 5];

interface RatingSummary {
  average: number;
  count: number;
}

// Row-level security only shows a reader their own rating, so the public average
// has to come from this view rather than from the ratings table.
const fetchRatingSummary = async (novelId: string): Promise<RatingSummary> => {
  const { data, error } = await supabase
    .from('novel_rating_summaries')
    .select('avg_rating, rating_count')
    .eq('novel_id', novelId)
    .maybeSingle();
  if (error) throw error;
  return { average: data?.avg_rating ?? 0, count: data?.rating_count ?? 0 };
};

export default function NovelDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [novel, setNovel] = useState<Novel | null>(null);
  const [episodeCount, setEpisodeCount] = useState(0);
  const [firstEpisodeId, setFirstEpisodeId] = useState<string | null>(null);
  const [lastReadEpisodeId, setLastReadEpisodeId] = useState<string | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [ratings, setRatings] = useState<RatingSummary>({ average: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [savingFavorite, setSavingFavorite] = useState(false);
  const { theme } = useTheme();
  const { s } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const load = useCallback(async () => {
    try {
      await progressSaved();
      const deviceId = await getDeviceId();
      const [novelResult, episodes, favorite, myRating, summary] = await Promise.all([
        supabase.from('novels').select('*').eq('id', id).single(),
        supabase
          .from('episodes')
          .select('id')
          .eq('novel_id', id)
          .eq('status', 'published')
          .order('order', { ascending: true }),
        supabase.from('favorites').select('id').eq('novel_id', id).eq('device_id', deviceId).maybeSingle(),
        supabase.from('ratings').select('rating').eq('novel_id', id).eq('device_id', deviceId).maybeSingle(),
        fetchRatingSummary(id),
      ]);
      const failed = novelResult.error || episodes.error || favorite.error || myRating.error;
      if (failed) throw failed;

      // Inner join, so only progress on this novel's visible episodes comes back
      const { data: lastRead, error: progressError } = await supabase
        .from('reading_progress')
        .select('episode_id, episodes!inner(novel_id)')
        .eq('device_id', deviceId)
        .eq('episodes.novel_id', id)
        .order('last_read_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (progressError) throw progressError;

      setNovel(novelResult.data as Novel);
      setEpisodeCount(episodes.data!.length);
      setFirstEpisodeId(episodes.data![0]?.id ?? null);
      setLastReadEpisodeId(lastRead?.episode_id ?? null);
      setIsFavorite(!!favorite.data);
      setUserRating(myRating.data?.rating ?? 0);
      setRatings(summary);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Refetch on focus so the button says "continue" after coming back from reading
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const toggleFavorite = async () => {
    setSavingFavorite(true);
    try {
      const deviceId = await getDeviceId();
      const { error: saveError } = isFavorite
        ? await supabase.from('favorites').delete().eq('novel_id', id).eq('device_id', deviceId)
        : await supabase
            .from('favorites')
            .upsert({ novel_id: id, device_id: deviceId }, { onConflict: 'device_id,novel_id' });
      if (saveError) throw saveError;
      setIsFavorite(!isFavorite);
    } catch {
      showSaveFailed(s);
    } finally {
      setSavingFavorite(false);
    }
  };

  const handleRate = async (rating: number) => {
    try {
      const { error: saveError } = await supabase
        .from('ratings')
        .upsert({ device_id: await getDeviceId(), novel_id: id, rating }, { onConflict: 'device_id,novel_id' });
      if (saveError) throw saveError;
      setUserRating(rating);
    } catch {
      showSaveFailed(s);
      return;
    }
    // The rating is saved at this point; a stale average is not worth an error
    fetchRatingSummary(id).then(setRatings, () => {});
  };

  if (loading) return <LoadingState />;
  if (error && !novel) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <TopBar />
        <ErrorState
          onRetry={() => {
            setLoading(true);
            load();
          }}
        />
      </View>
    );
  }
  if (!novel) return null;

  const isBook = novel.format === 'book';
  const startEpisodeId = lastReadEpisodeId ?? firstEpisodeId;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={styles.backdrop}>
        <BlurredCover uri={novel.cover_image_url} fadeTo={theme.background} fadeTop />
      </View>
      <TopBar
        action={
          <IconButton
            onPress={toggleFavorite}
            disabled={savingFavorite}
            selected={isFavorite}
            label={isFavorite ? s.favorites.remove : s.favorites.add}
          >
            <Heart size={20} color={theme.accentText} fill={isFavorite ? theme.accentText : 'transparent'} />
          </IconButton>
        }
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}
      >
        <View style={styles.coverShadow}>
          <Cover uri={novel.cover_image_url} style={styles.cover} iconSize={48} />
        </View>
        <T variant="display" align="center">
          {novel.title}
        </T>
        <T align="center" color="onSurfaceVariant" style={styles.author}>
          {novel.author}
        </T>

        <View style={styles.ratingRow}>
          <View style={styles.stars}>
            {STARS.map((star) => (
              <Star
                key={star}
                size={16}
                color={theme.accentText}
                fill={star <= Math.round(ratings.average) ? theme.accentText : 'transparent'}
              />
            ))}
          </View>
          <T variant="caption" color="onSurfaceVariant" numberOfLines={1}>
            {ratings.count > 0 ? `${ratings.average} (${ratings.count})` : s.novel.noRatings}
          </T>
        </View>

        <View style={styles.badges}>
          <Badge text={categoryLabel(novel.category, s)} />
          {novel.age_rating ? <Badge text={novel.age_rating} /> : null}
          {isBook && <Badge text={s.novel.book} />}
          {novel.format !== 'short' && (
            <Badge text={isBook ? s.novel.chapterCount(episodeCount) : s.novel.episodeCount(episodeCount)} />
          )}
        </View>

        {startEpisodeId ? (
          <View style={styles.buttons}>
            <Button
              label={lastReadEpisodeId ? s.novel.continue : s.novel.start}
              onPress={() => router.push(`/read/${startEpisodeId}`)}
            />
            {episodeCount > 1 && (
              <Button
                kind="outline"
                label={isBook ? s.novel.allChapters : s.novel.allEpisodes}
                onPress={() => router.push(`/novel/${id}/episodes`)}
              />
            )}
          </View>
        ) : (
          <T align="center" color="onSurfaceVariant" style={styles.buttons}>
            {s.novel.noEpisodes}
          </T>
        )}

        {novel.synopsis ? (
          <View style={styles.section}>
            <T variant="heading" style={styles.heading}>
              {s.novel.synopsis}
            </T>
            <T align="content" color="onSurfaceVariant">
              {novel.synopsis}
            </T>
          </View>
        ) : null}

        <View style={[styles.rateCard, { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant }]}>
          <T variant="label" align="center">
            {s.novel.yourRating}
          </T>
          <View style={styles.rateStars}>
            {STARS.map((star) => (
              <Tappable
                key={star}
                onPress={() => handleRate(star)}
                style={styles.rateStar}
                accessibilityLabel={s.novel.stars(star)}
                accessibilityState={{ selected: star <= userRating }}
              >
                <Star size={28} color={theme.accentText} fill={star <= userRating ? theme.accentText : 'transparent'} />
              </Tappable>
            ))}
          </View>
        </View>
        <LinkRow icon={UserRound} label={s.writer.title} onPress={() => router.push('/writer')} />
      </ScrollView>
    </View>
  );
}

function Badge({ text }: { text: string }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant }]}>
      <T variant="caption" align="center" color="onSurfaceVariant" numberOfLines={1}>
        {text}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, height: 380 },
  content: { paddingHorizontal: SCREEN_PADDING, paddingTop: 8 },
  coverShadow: {
    alignSelf: 'center',
    marginBottom: 22,
    borderRadius: radius.md,
    boxShadow: '0px 14px 34px rgba(0, 0, 0, 0.38)',
  },
  cover: { width: 184, borderRadius: radius.md },
  author: { marginTop: 4 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 12 },
  stars: { flexDirection: 'row', gap: 2 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 14 },
  badge: {
    minHeight: 38,
    minWidth: 56,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  buttons: { gap: 12, marginTop: 24 },
  section: { marginTop: 32 },
  heading: { marginBottom: 8 },
  rateCard: { marginTop: 32, marginBottom: 12, padding: 18, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth },
  rateStars: { flexDirection: 'row', justifyContent: 'center', marginTop: 4 },
  rateStar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
