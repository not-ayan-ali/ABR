import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import { Flame, LucideIcon, Sparkles } from 'lucide-react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useLanguage } from '../i18n/LanguageProvider';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import type { Novel } from '../types';
import { BlurredCover } from './BlurredCover';
import { Cover } from './Cover';
import { T } from './T';
import { Tappable } from './Tappable';

const SLIDE_EVERY_MS = 5000;

export interface FeaturedSlide {
  kind: 'mostRead' | 'newest';
  novel: Novel;
}

const ICONS: Record<FeaturedSlide['kind'], LucideIcon> = { mostRead: Flame, newest: Sparkles };

/** The main spot on Home. Slides by itself, and by swiping. */
export function FeaturedCarousel({ slides }: { slides: FeaturedSlide[] }) {
  const { theme } = useTheme();
  const { s, isRTL } = useLanguage();
  const router = useRouter();
  const focused = useIsFocused();
  const reducedMotion = useReducedMotion();
  const scrollRef = useRef<ScrollView>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [dragging, setDragging] = useState(false);

  // Restarts whenever the slide changes, so a swiped-to slide also stays its full time
  useEffect(() => {
    if (!focused || dragging || reducedMotion || !width || slides.length < 2) return;
    const timer = setTimeout(() => {
      const next = (index + 1) % slides.length;
      scrollRef.current?.scrollTo({ x: next * width, animated: true });
      setIndex(next);
    }, SLIDE_EVERY_MS);
    return () => clearTimeout(timer);
  }, [dragging, focused, index, reducedMotion, slides.length, width]);

  return (
    <View>
      {/* Scrolls left to right in both languages; each slide follows the language */}
      <View style={styles.frame} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          horizontal
          pagingEnabled
          scrollEnabled={slides.length > 1}
          showsHorizontalScrollIndicator={false}
          onScrollBeginDrag={() => setDragging(true)}
          onScrollEndDrag={() => setDragging(false)}
          onMomentumScrollEnd={(event) => {
            if (width) setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
          }}
        >
          {width > 0 &&
            slides.map((slide) => (
              <View key={slide.kind} style={{ width, direction: isRTL ? 'rtl' : 'ltr' }}>
                <Slide {...slide} onPress={() => router.push(`/novel/${slide.novel.id}`)} />
              </View>
            ))}
        </ScrollView>
      </View>
      {slides.length > 1 && (
        <View style={styles.dots} accessible accessibilityLabel={s.home.slide(index + 1, slides.length)}>
          {slides.map((slide, position) => (
            <View
              key={slide.kind}
              style={[
                styles.dot,
                position === index
                  ? { width: 24, backgroundColor: theme.secondary }
                  : { backgroundColor: theme.outlineVariant },
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

function Slide({ kind, novel, onPress }: FeaturedSlide & { onPress: () => void }) {
  const { theme } = useTheme();
  const { s } = useLanguage();
  const Icon = ICONS[kind];
  return (
    <Tappable
      onPress={onPress}
      style={[styles.card, { borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainer }]}
    >
      <BlurredCover uri={novel.cover_image_url} fadeTo={theme.surfaceContainer} veil="b3" />
      <View style={[styles.label, { backgroundColor: theme.secondary }]}>
        <Icon size={16} color={theme.onSecondary} />
        <T variant="label" color="onSecondary" numberOfLines={1}>
          {s.home[kind]}
        </T>
      </View>
      <View style={styles.row}>
        <Cover uri={novel.cover_image_url} style={styles.cover} iconSize={44} />
        <View style={styles.text}>
          <T variant="title">{novel.title}</T>
          <T variant="caption" color="onSurfaceVariant" numberOfLines={1}>
            {novel.author}
          </T>
        </View>
      </View>
      {novel.synopsis ? (
        <T numberOfLines={2} align="content" style={styles.synopsis}>
          {novel.synopsis}
        </T>
      ) : null}
      {/* The whole card is the button; this only shows it */}
      <View style={[styles.button, { backgroundColor: theme.secondary }]}>
        <T variant="label" align="center" color="onSecondary" numberOfLines={1}>
          {s.home.read}
        </T>
      </View>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, flexShrink: 0 },
  frame: { direction: 'ltr', borderRadius: radius.lg, overflow: 'hidden' },
  // Not `flex: 1`, which lets the card collapse where the height around it is fixed
  card: { flexGrow: 1, padding: 16, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  label: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    minHeight: 38,
    paddingHorizontal: 16,
    marginBottom: 14,
    borderRadius: radius.pill,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  cover: { width: 118, borderRadius: radius.md },
  text: { flex: 1, gap: 6 },
  synopsis: { marginTop: 14, marginBottom: 14 },
  button: { minHeight: 48, justifyContent: 'center', marginTop: 'auto', borderRadius: radius.md },
  dots: { direction: 'ltr', flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 14 },
  dot: { width: 8, height: 8, borderRadius: radius.pill },
});
