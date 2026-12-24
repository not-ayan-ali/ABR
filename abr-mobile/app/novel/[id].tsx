import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Heart, Star } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cover } from '../../src/components/Cover';
import { ErrorState, LoadingState } from '../../src/components/States';
import { TopBar } from '../../src/components/TopBar';
import { categoryLabel } from '../../src/lib/categories';
import { getDeviceId } from '../../src/lib/deviceId';
import { showSaveFailed } from '../../src/lib/messages';
import { progressSaved } from '../../src/lib/progress';
import { urduAlign } from '../../src/lib/rtl';
import { supabase } from '../../src/lib/supabase';
import { useTheme } from '../../src/theme/ThemeProvider';
import { typography } from '../../src/theme/typography';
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
      showSaveFailed();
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
      showSaveFailed();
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

  const startEpisodeId = lastReadEpisodeId ?? firstEpisodeId;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <TopBar
        action={
          <Pressable
            onPress={toggleFavorite}
            disabled={savingFavorite}
            style={styles.favorite}
            accessibilityRole="button"
            accessibilityState={{ selected: isFavorite }}
            accessibilityLabel={isFavorite ? 'پسندیدہ سے ہٹائیں' : 'پسندیدہ میں شامل کریں'}
          >
            <Heart size={24} color={theme.secondary} fill={isFavorite ? theme.secondary : 'transparent'} />
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}>
        <Cover
          uri={novel.cover_image_url}
          style={[styles.cover, { borderColor: theme.outlineVariant }]}
          iconSize={48}
        />
        <Text style={[typography.headlineLg, styles.text, { color: theme.onSurface }]}>{novel.title}</Text>
        <Text style={[typography.bodyMd, styles.text, { color: theme.onSurfaceVariant, marginBottom: 8 }]}>
          {novel.author}
        </Text>

        <View style={styles.badges}>
          <View style={[styles.badge, { borderColor: theme.outlineVariant }]}>
            <Text style={[typography.urduSm, { color: theme.onSurfaceVariant }]}>
              {categoryLabel(novel.category)}
            </Text>
          </View>
          {novel.age_rating ? (
            <View style={[styles.badge, { borderColor: theme.outlineVariant }]}>
              <Text style={[typography.labelSm, { color: theme.onSurfaceVariant }]}>{novel.age_rating}</Text>
            </View>
          ) : null}
          <View style={[styles.badge, { borderColor: theme.outlineVariant }]}>
            <Text style={[typography.urduSm, { color: theme.onSurfaceVariant }]}>{episodeCount} اقساط</Text>
          </View>
        </View>

        <View style={styles.ratingRow}>
          <View style={styles.stars}>
            {STARS.map((star) => (
              <Star
                key={star}
                size={18}
                color={theme.secondary}
                fill={star <= Math.round(ratings.average) ? theme.secondary : 'transparent'}
              />
            ))}
          </View>
          {ratings.count > 0 ? (
            <Text style={[typography.labelSm, { color: theme.onSurfaceVariant }]}>
              {ratings.average} ({ratings.count})
            </Text>
          ) : (
            <Text style={[typography.urduSm, { color: theme.onSurfaceVariant }]}>ابھی کوئی ریٹنگ نہیں</Text>
          )}
        </View>

        {startEpisodeId ? (
          <>
            <Pressable
              accessibilityRole="button"
              style={[styles.button, { backgroundColor: theme.secondary, borderColor: theme.secondary }]}
              onPress={() => router.push(`/read/${startEpisodeId}`)}
            >
              <Text style={[typography.urduMd, { color: theme.onSecondary }]}>
                {lastReadEpisodeId ? 'پڑھنا جاری رکھیں' : 'پڑھنا شروع کریں'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              style={[styles.button, { borderColor: theme.secondary }]}
              onPress={() => router.push(`/novel/${id}/episodes`)}
            >
              <Text style={[typography.urduMd, { color: theme.secondary }]}>تمام اقساط دیکھیں</Text>
            </Pressable>
          </>
        ) : (
          <Text style={[typography.bodyMd, styles.text, { color: theme.onSurfaceVariant }]}>
            ابھی کوئی قسط شائع نہیں ہوئی ہے۔
          </Text>
        )}

        {novel.synopsis ? (
          <>
            <Text style={[typography.headlineMd, styles.text, { color: theme.onSurface }]}>خلاصہ</Text>
            <Text style={[typography.bodyMd, styles.text, { color: theme.onSurface, marginBottom: 16 }]}>
              {novel.synopsis}
            </Text>
          </>
        ) : null}

        <Text style={[typography.bodyMd, styles.text, { color: theme.onSurface }]}>آپ کی ریٹنگ</Text>
        <View style={styles.stars}>
          {STARS.map((star) => (
            <Pressable
              key={star}
              onPress={() => handleRate(star)}
              style={styles.rateStar}
              accessibilityRole="button"
              accessibilityLabel={`${star} ستارے`}
              accessibilityState={{ selected: star <= userRating }}
            >
              <Star size={28} color={theme.secondary} fill={star <= userRating ? theme.secondary : 'transparent'} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16 },
  text: { textAlign: urduAlign },
  favorite: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  cover: { width: 190, height: 280, alignSelf: 'center', borderRadius: 4, borderWidth: 1, marginBottom: 16 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  badge: { paddingHorizontal: 10, justifyContent: 'center', minHeight: 30, borderRadius: 4, borderWidth: 1 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  stars: { flexDirection: 'row' },
  rateStar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  button: { minHeight: 52, borderRadius: 4, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
});
