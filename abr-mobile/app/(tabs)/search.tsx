import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Search, SearchX } from 'lucide-react-native';
import { CategoryChips } from '../../src/components/CategoryChips';
import { NovelRow } from '../../src/components/NovelRow';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/States';
import { T } from '../../src/components/T';
import { useLanguage } from '../../src/i18n/LanguageProvider';
import type { Strings } from '../../src/i18n/strings';
import { CATEGORIES, categoryLabel } from '../../src/lib/categories';
import { containsPattern, novelSearchFilter } from '../../src/lib/search';
import { supabase } from '../../src/lib/supabase';
import { radius, SCREEN_PADDING } from '../../src/theme/layout';
import { useTheme } from '../../src/theme/ThemeProvider';
import { inputFont, isUrduText } from '../../src/theme/typography';
import type { Novel } from '../../src/types';

const SEARCH_DEBOUNCE_MS = 300;
const RESULT_LIMIT = 50;

interface ResultRow {
  key: string;
  title: string;
  subtitle: string;
  coverUrl: string | null;
  href: `/novel/${string}` | `/read/${string}`;
}

interface ResultSection {
  kind: 'novels' | 'episodes';
  data: ResultRow[];
}

const search = async (text: string, s: Strings): Promise<ResultSection[]> => {
  const [novels, episodes] = await Promise.all([
    supabase
      .from('novels')
      .select('*')
      .eq('status', 'published')
      .or(novelSearchFilter(text))
      .limit(RESULT_LIMIT),
    supabase
      .from('episodes')
      .select('id, title, novels!inner(title, format, cover_image_url)')
      .eq('status', 'published')
      .neq('novels.format', 'short') // found by their own title already
      .or(`title.ilike.${containsPattern(text)}`)
      .limit(RESULT_LIMIT),
  ]);
  if (novels.error) throw novels.error;
  if (episodes.error) throw episodes.error;

  return [
    {
      kind: 'novels' as const,
      data: (novels.data as Novel[]).map((novel) => ({
        key: novel.id,
        title: novel.title,
        subtitle: `${novel.author} · ${categoryLabel(novel.category, s)}`,
        coverUrl: novel.cover_image_url,
        href: `/novel/${novel.id}` as const,
      })),
    },
    {
      kind: 'episodes' as const,
      data: (episodes.data as any[]).map((episode) => ({
        key: episode.id,
        title: episode.title,
        subtitle: episode.novels.title,
        coverUrl: episode.novels.cover_image_url,
        href: `/read/${episode.id}` as const,
      })),
    },
  ].filter((section) => section.data.length > 0);
};

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [sections, setSections] = useState<ResultSection[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [refreshing, setRefreshing] = useState(false);
  const [focused, setFocused] = useState(false);
  const { theme } = useTheme();
  const { s, isRTL } = useLanguage();
  const router = useRouter();
  const latestRequest = useRef(0);
  const trimmed = query.trim();

  const runSearch = useCallback(async (text: string) => {
    const request = ++latestRequest.current;
    try {
      const found = await search(text, s);
      // A slower, older search must not replace the results of a newer one
      if (request !== latestRequest.current) return;
      setSections(found);
      setStatus('done');
    } catch {
      if (request !== latestRequest.current) return;
      setSections([]);
      setStatus('error');
    }
  }, [s]);

  useEffect(() => {
    if (!trimmed) {
      latestRequest.current++;
      setSections([]);
      setStatus('idle');
      return;
    }
    setStatus('loading');
    const timer = setTimeout(() => runSearch(trimmed), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [trimmed, runSearch]);

  const onRefresh = async () => {
    if (!trimmed) return;
    setRefreshing(true);
    await runSearch(trimmed);
    setRefreshing(false);
  };

  const renderEmpty = () => {
    switch (status) {
      case 'loading':
        return <LoadingState />;
      case 'error':
        return <ErrorState onRetry={() => runSearch(trimmed)} />;
      case 'done':
        return <EmptyState message={s.search.empty} icon={SearchX} />;
      default:
        return (
          <View>
            <T variant="heading" style={styles.heading}>
              {s.search.browse}
            </T>
            <CategoryChips
              categories={CATEGORIES}
              selected={null}
              showAll={false}
              onSelect={(category) => category && setQuery(categoryLabel(category, s))}
            />
          </View>
        );
    }
  };

  return (
    <View style={styles.container}>
      <T variant="title">{s.search.title}</T>
      <View
        style={[
          styles.searchBox,
          { borderColor: focused ? theme.secondary : theme.outlineVariant, backgroundColor: theme.surfaceContainer },
        ]}
      >
        <Search size={20} color={focused ? theme.accentText : theme.onSurfaceVariant} />
        <TextInput
          style={[
            inputFont(query ? isUrduText(query) : isRTL),
            styles.input,
            { color: theme.onSurface, textAlign: isRTL ? 'right' : 'left' },
          ]}
          placeholder={s.search.placeholder}
          placeholderTextColor={theme.onSurfaceVariant}
          accessibilityLabel={s.search.title}
          value={query}
          onChangeText={setQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          maxLength={80}
          returnKeyType="search"
        />
      </View>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.key}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.secondary} />}
        ListEmptyComponent={renderEmpty()}
        renderSectionHeader={({ section }) => (
          <T variant="heading" color="accentText" style={styles.heading}>
            {s.search[section.kind]}
          </T>
        )}
        renderItem={({ item }) => (
          <NovelRow
            title={item.title}
            subtitle={item.subtitle}
            coverUrl={item.coverUrl}
            onPress={() => router.push(item.href)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: SCREEN_PADDING, paddingTop: 12 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 64,
    paddingHorizontal: 18,
    marginTop: 12,
    marginBottom: 20,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  input: { flex: 1, minHeight: 62, paddingVertical: 0 },
  heading: { marginBottom: 12 },
  listContent: { flexGrow: 1, paddingBottom: 16 },
});
