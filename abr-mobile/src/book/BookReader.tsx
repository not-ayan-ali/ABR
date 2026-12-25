import { memo, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Image, PanResponder, StyleSheet, Text, TextStyle, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { AArrowDown, AArrowUp, ChevronLeft, ChevronRight, Moon, Sun } from 'lucide-react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { LoadingState } from '../components/States';
import { T } from '../components/T';
import { IconButton, TopBar } from '../components/TopBar';
import { useLanguage } from '../i18n/LanguageProvider';
import { saveReadingProgress } from '../lib/progress';
import { useReadingFontSize } from '../lib/readingFontSize';
import { useReadingRewards } from '../rewards/RewardsProvider';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { protectSwings, rightToLeft, urduTextStyle } from '../theme/typography';
import type { Chapter, LoadedBook } from './loadBook';
import { MeasureChapter } from './MeasureChapter';
import { Page, pageAt, PageMetrics, paginate, paragraphsOf } from './pages';
import { PageStack, TurningPage } from './TurningPage';

const PAPER = { light: '#fffaf0', dark: '#1a2442' };
const PAGE_PADDING = { side: 26, top: 26, bottom: 44 };
// Lines set on their own can come out slightly wider than they were in the paragraph.
// Pages are this much wider than measured, so that such a line does not wrap again.
const SPARE_WIDTH = 18;
const TURN_MS = 520;
const DRAG_START = 8;
const FLICK = 0.4; // points per millisecond

interface Props extends LoadedBook {
  openChapterId: string;
  /** Open the chapter at its first page rather than where the reader left it. */
  fromStart: boolean;
}

interface Size {
  width: number;
  height: number;
}

/** Reads a complete book page by page, with pages that turn. */
export function BookReader({ novelId, title, author, coverUrl, chapters, openChapterId, fromStart }: Props) {
  const { theme, isDark, setThemeMode } = useTheme();
  const { s } = useLanguage();
  const { fontSize, increase, decrease } = useReadingFontSize();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [size, setSize] = useState<Size | null>(null);

  // Where the reader is, in terms that survive a change of text size
  const anchor = useRef<{ chapter: number; place: number; onCover: boolean }>(null!);
  if (!anchor.current) {
    const chapter = Math.max(chapters.findIndex(({ id }) => id === openChapterId), 0);
    const place = fromStart ? 0 : chapters[chapter].savedPlace;
    const isNew = chapters.every(({ savedPercent }) => savedPercent === 0);
    anchor.current = { chapter, place, onCover: chapter === 0 && place === 0 && isNew };
  }

  const openPage = useCallback(
    (page: Page) => {
      if (page.kind !== 'text') {
        anchor.current = { ...anchor.current, onCover: page.kind === 'cover' };
        return;
      }
      anchor.current = { chapter: page.chapter, place: page.place, onCover: false };
      const chapter = chapters[page.chapter];
      chapter.savedPercent = Math.max(chapter.savedPercent, page.percent);
      saveReadingProgress(chapter.id, chapter.savedPercent, page.place);
    },
    [chapters]
  );

  const paper = isDark ? PAPER.dark : PAPER.light;
  const ThemeIcon = isDark ? Sun : Moon;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <TopBar
        title={title}
        action={
          <IconButton
            onPress={() => setThemeMode(isDark ? 'light' : 'dark')}
            label={isDark ? s.reader.toLight : s.reader.toDark}
          >
            <ThemeIcon size={20} color={theme.accentText} />
          </IconButton>
        }
      />
      <View style={styles.fill} onLayout={(event) => setSize(event.nativeEvent.layout)}>
        {size && (
          <Book
            // A new text size or screen size means new pages; the anchor keeps the place
            key={`${fontSize}-${Math.round(size.width)}-${Math.round(size.height)}`}
            size={size}
            bottomInset={insets.bottom}
            chapters={chapters}
            fontSize={fontSize}
            paper={paper}
            anchor={anchor.current}
            onOpenPage={openPage}
            sizeButtons={[
              <IconButton key="smaller" onPress={decrease} label={s.reader.smaller}>
                <AArrowDown size={20} color={theme.accentText} />
              </IconButton>,
              <IconButton key="larger" onPress={increase} label={s.reader.larger}>
                <AArrowUp size={20} color={theme.accentText} />
              </IconButton>,
            ]}
            cover={
              <View style={styles.cover}>
                {coverUrl ? (
                  <Image source={{ uri: coverUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                ) : (
                  <>
                    <T variant="display" align="center" color="accentText">
                      {title}
                    </T>
                    <T align="center">{author}</T>
                  </>
                )}
              </View>
            }
            end={
              <View style={styles.end}>
                <T variant="display" align="center" color="accentText">
                  {s.reader.bookEnd}
                </T>
                <View style={[styles.ornament, { backgroundColor: theme.secondary }]} />
                <T align="center" color="onSurfaceVariant" style={styles.endText}>
                  {s.reader.bookEndText}
                </T>
                <Button label={s.novel.details} onPress={() => router.push(`/novel/${novelId}`)} />
              </View>
            }
          />
        )}
      </View>
    </View>
  );
}

interface BookProps {
  size: Size;
  bottomInset: number;
  chapters: Chapter[];
  fontSize: number;
  paper: string;
  anchor: { chapter: number; place: number; onCover: boolean };
  onOpenPage: (page: Page) => void;
  sizeButtons: [ReactNode, ReactNode];
  cover: ReactNode;
  end: ReactNode;
}

const CONTROLS_HEIGHT = 76;
const BOOK_MARGIN = { left: 20, right: 12, top: 10 };

function Book({
  size,
  bottomInset,
  chapters,
  fontSize,
  paper,
  anchor,
  onOpenPage,
  sizeButtons,
  cover,
  end,
}: BookProps) {
  const { theme } = useTheme();
  const { s } = useLanguage();
  const pageWidth = size.width - BOOK_MARGIN.left - BOOK_MARGIN.right;
  const pageHeight = size.height - BOOK_MARGIN.top - CONTROLS_HEIGHT - bottomInset;

  // One chapter is measured at a time; the book opens once the reader's own is ready
  const [chapterPages, setChapterPages] = useState<Page[][]>([]);
  const [headingHeight, setHeadingHeight] = useState<number | null>(null);
  const measuring = chapters[chapterPages.length];
  const complete = !measuring;
  const pages = useMemo<Page[]>(
    () => [{ kind: 'cover' }, ...chapterPages.flat(), ...(complete ? [{ kind: 'end' } as const] : [])],
    [chapterPages, complete]
  );

  const textStyle = useMemo<TextStyle>(
    () => ({ ...urduTextStyle(fontSize, 'NotoNastaliqUrdu_400Regular'), writingDirection: 'rtl' }),
    [fontSize]
  );
  const paragraphGap = Math.round(fontSize * 0.5);

  const handleMeasured = (lines: string[][]) => {
    const metrics: PageMetrics = {
      height: pageHeight - PAGE_PADDING.top - PAGE_PADDING.bottom,
      headingHeight: headingHeight!,
      lineHeight: textStyle.lineHeight!,
      blockExtra: Number(textStyle.paddingTop) + Number(textStyle.marginTop) + Number(textStyle.marginBottom),
      paragraphGap,
    };
    setHeadingHeight(null); // the next chapter has its own
    setChapterPages((done) => [...done, paginate(done.length, lines, metrics)]);
  };

  const [index, setIndex] = useState<number | null>(null);
  const position = useSharedValue(0);
  useEffect(() => {
    if (index !== null || chapterPages.length <= anchor.chapter) return;
    const start = anchor.onCover ? 0 : Math.max(pageAt(pages, anchor.chapter, anchor.place), 1);
    position.value = start;
    setIndex(start);
  }, [anchor, chapterPages.length, index, pages, position]);

  const page = index === null ? null : pages[index];
  useEffect(() => {
    if (page) onOpenPage(page);
  }, [onOpenPage, page]);

  // Saving goes over the network, so repeat it when the reader leaves
  const latestPage = useRef(page);
  useEffect(() => {
    latestPage.current = page;
  }, [page]);
  useFocusEffect(
    useCallback(() => {
      const save = () => latestPage.current && onOpenPage(latestPage.current);
      const subscription = AppState.addEventListener('change', (state) => state === 'background' && save());
      return () => subscription.remove();
    }, [onOpenPage])
  );

  const chapterIndex = page?.kind === 'text' ? page.chapter : page?.kind === 'end' ? chapters.length - 1 : 0;
  useReadingRewards(chapters[chapterIndex].id, page?.kind === 'end' || (page?.kind === 'text' && page.isChapterEnd));

  const turnTo = (target: number) => {
    const next = Math.min(Math.max(target, 0), pages.length - 1);
    const distance = Math.abs(next - position.value);
    position.value = withTiming(next, {
      duration: TURN_MS * Math.min(Math.max(distance, 0.35), 1.4),
      easing: Easing.inOut(Easing.quad),
    });
    setIndex(next);
  };

  // The gesture handlers are created once, so they reach the current page through this
  const gesture = useRef({ index: 0, count: 0, turnTo });
  useEffect(() => {
    gesture.current = { index: index ?? 0, count: pages.length, turnTo };
  });
  const responder = useMemo(() => {
    const isDrag = (dx: number, dy: number) => Math.abs(dx) > DRAG_START && Math.abs(dx) > Math.abs(dy);
    /** How far the finger has turned a page: 1 for a whole page on, -1 for one back. */
    const turnBy = (dx: number) => {
      const { index: current, count } = gesture.current;
      const by = Math.min(Math.max(dx / (pageWidth * 0.85), -1), 1);
      return Math.min(Math.max(by, -current), count - 1 - current);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: (_event, { dx, dy }) => isDrag(dx, dy),
      onPanResponderMove: (_event, { dx }) => {
        if (Math.abs(dx) > DRAG_START) position.value = gesture.current.index + turnBy(dx);
      },
      onPanResponderRelease: (event, { dx, dy, vx }) => {
        const { index: current, turnTo: turn } = gesture.current;
        if (Math.abs(dx) <= DRAG_START && Math.abs(dy) <= DRAG_START) {
          // A tap: the left side goes on, the right side goes back
          const x = event.nativeEvent.pageX;
          if (x < pageWidth * 0.45) turn(current + 1);
          else if (x > pageWidth * 0.7) turn(current - 1);
          return;
        }
        const by = turnBy(dx);
        const flicked = Math.abs(vx) > FLICK && Math.sign(vx) === Math.sign(by);
        turn(current + (flicked || Math.abs(by) > 0.4 ? Math.sign(by) : 0));
      },
      onPanResponderTerminate: () => gesture.current.turnTo(gesture.current.index),
    });
  }, [pageWidth, position]);

  const paragraphs = useMemo(
    () =>
      measuring &&
      paragraphsOf(measuring).map((text) => rightToLeft(measuring.align === 'center' ? text : protectSwings(text))),
    [measuring]
  );

  // Two leaves each side, so that turning quickly never shows a gap
  const visible = index === null ? [] : [2, 1, 0, -1, -2].map((offset) => index + offset).filter((i) => pages[i]);
  const isFirst = index === null || index === 0;
  const isLast = index === null || index === pages.length - 1;

  return (
    <View style={[styles.fill, styles.leftToRight]}>
      <View
        style={[styles.book, { width: pageWidth, height: pageHeight }]}
        {...(index === null ? {} : responder.panHandlers)}
      >
        {index === null ? (
          <LoadingState />
        ) : (
          <>
            {!isLast && <PageStack paper={paper} edge={theme.outlineVariant} />}
            {/* Later pages first, so that earlier ones lie on top of them */}
            {visible.map((i) => (
              <TurningPage key={i} index={i} position={position} paper={paper} edge={theme.outlineVariant}>
                <PageContent
                  page={pages[i]}
                  number={i}
                  chapters={chapters}
                  textStyle={textStyle}
                  paragraphGap={paragraphGap}
                  cover={cover}
                  end={end}
                />
              </TurningPage>
            ))}
          </>
        )}
      </View>

      {measuring && (
        <View key={measuring.id} style={[styles.measure, { width: pageWidth - 2 * PAGE_PADDING.side }]}>
          <View onLayout={(event) => setHeadingHeight(event.nativeEvent.layout.height)}>
            <ChapterHeading title={measuring.title} />
          </View>
          {headingHeight !== null && paragraphs && (
            <MeasureChapter paragraphs={paragraphs} style={textStyle} onMeasured={handleMeasured} />
          )}
        </View>
      )}

      <View style={[styles.controls, { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant }]}>
        <View style={isLast && styles.disabled}>
          <IconButton onPress={() => turnTo(index! + 1)} disabled={isLast} label={s.reader.nextPage}>
            <ChevronLeft size={20} color={theme.accentText} />
          </IconButton>
        </View>
        {sizeButtons[0]}
        <T variant="caption" align="center" color="onSurfaceVariant" numberOfLines={1} style={styles.pageLabel}>
          {page?.kind === 'text' ? s.reader.page(index!, complete ? pages.length - 2 : null) : ''}
        </T>
        {sizeButtons[1]}
        <View style={isFirst && styles.disabled}>
          <IconButton onPress={() => turnTo(index! - 1)} disabled={isFirst} label={s.reader.previousPage}>
            <ChevronRight size={20} color={theme.accentText} />
          </IconButton>
        </View>
      </View>
    </View>
  );
}

function ChapterHeading({ title }: { title: string }) {
  const { theme } = useTheme();
  return (
    <View style={styles.heading}>
      <T variant="title" align="center" color="accentText">
        {title}
      </T>
      <View style={[styles.ornament, { backgroundColor: theme.secondary }]} />
    </View>
  );
}

interface PageContentProps {
  page: Page;
  number: number;
  chapters: Chapter[];
  textStyle: TextStyle;
  paragraphGap: number;
  cover: ReactNode;
  end: ReactNode;
}

const PageContent = memo(function PageContent({
  page,
  number,
  chapters,
  textStyle,
  paragraphGap,
  cover,
  end,
}: PageContentProps) {
  const { theme } = useTheme();
  if (page.kind === 'cover') return cover;
  if (page.kind === 'end') return end;
  const chapter = chapters[page.chapter];
  const align = chapter.align ?? 'right';
  const spare = {
    left: { marginRight: -SPARE_WIDTH },
    center: { marginHorizontal: -SPARE_WIDTH / 2 },
    right: { marginLeft: -SPARE_WIDTH },
  }[align];

  return (
    <View style={styles.page}>
      {page.isChapterStart && <ChapterHeading title={chapter.title} />}
      <View style={[{ gap: paragraphGap }, spare]}>
        {page.blocks.map((lines, index) => (
          <Text
            key={index}
            style={[textStyle, { color: theme.onSurface, textAlign: align, userSelect: 'none' }]}
            allowFontScaling={false}
            textBreakStrategy="simple"
          >
            {/* Exactly the measured lines, so a page can never grow past its end */}
            {lines.map(rightToLeft).join('\n')}
          </Text>
        ))}
      </View>
      <T variant="caption" align="center" color="onSurfaceVariant" style={styles.folio}>
        {number}
      </T>
    </View>
  );
});

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // The book is bound on the right in both languages
  leftToRight: { direction: 'ltr' },
  book: { marginLeft: BOOK_MARGIN.left, marginRight: BOOK_MARGIN.right, marginTop: BOOK_MARGIN.top },
  page: { flex: 1, paddingHorizontal: PAGE_PADDING.side, paddingTop: PAGE_PADDING.top },
  folio: { position: 'absolute', left: 0, right: 0, bottom: 10 },
  heading: { paddingTop: 6, paddingBottom: 22 },
  ornament: { width: 56, height: 2, borderRadius: radius.pill, alignSelf: 'center', marginTop: 14 },
  cover: { flex: 1, justifyContent: 'center', padding: 24, gap: 12 },
  end: { flex: 1, justifyContent: 'center', padding: 28 },
  endText: { marginTop: 24, marginBottom: 24 },
  measure: { position: 'absolute', top: 0, left: 0, opacity: 0, pointerEvents: 'none' },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 12,
    marginTop: 10,
    padding: 8,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pageLabel: { flex: 1 },
  disabled: { opacity: 0.35 },
});
