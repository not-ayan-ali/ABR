import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CategoryChips } from '../../src/components/CategoryChips';
import { NovelRow } from '../../src/components/NovelRow';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/States';
import { CATEGORIES, categoryLabel } from '../../src/lib/categories';
import { urduAlign } from '../../src/lib/rtl';
import { containsPattern, novelSearchFilter } from '../../src/lib/search';
import { supabase } from '../../src/lib/supabase';
import { useTheme } from '../../src/theme/ThemeProvider';
import { typography } from '../../src/theme/typography';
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
  title: string;
  data: ResultRow[];
}

const search = async (text: string): Promise<ResultSection[]> => {
  const [novels, episodes] = await Promise.all([
    supabase
      .from('novels')
      .select('*')
      .eq('status', 'published')
      .or(novelSearchFilter(text))
      .limit(RESULT_LIMIT),
    supabase
      .from('episodes')
      .select('id, title, novels!inner(title, cover_image_url)')
      .eq('status', 'published')
      .or(`title.ilike.${containsPattern(text)}`)
      .limit(RESULT_LIMIT),
  ]);
  if (novels.error) throw novels.error;
  if (episodes.error) throw episodes.error;

  return [
    {
      title: 'ناولز',
      data: (novels.data as Novel[]).map((novel) => ({
        key: novel.id,
        title: novel.title,
        subtitle: `${novel.author} · ${categoryLabel(novel.category)}`,
        coverUrl: novel.cover_image_url,
        href: `/novel/${novel.id}` as const,
      })),
    },
    {
      title: 'اقساط',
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
  const router = useRouter();
  const latestRequest = useRef(0);
  const trimmed = query.trim();

  const runSearch = useCallback(async (text: string) => {
    const request = ++latestRequest.current;
    try {
      const found = await search(text);
      // A slower, older search must not replace the results of a newer one
      if (request !== latestRequest.current) return;
      setSections(found);
      setStatus('done');
    } catch {
      if (request !== latestRequest.current) return;
      setSections([]);
      setStatus('error');
    }
  }, []);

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
        return <EmptyState message="کوئی نتیجہ نہیں ملا۔" />;
      default:
        return (
          <View>
            <Text style={[typography.bodyMd, styles.heading, { color: theme.onSurfaceVariant }]}>
              نام لکھیں یا کوئی قسم منتخب کریں
            </Text>
            <CategoryChips
              categories={CATEGORIES}
              selected={null}
              showAll={false}
              onSelect={(category) => category && setQuery(categoryLabel(category))}
            />
          </View>
        );
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <TextInput
        style={[
          typography.bodyMd,
          styles.input,
          {
            color: theme.onSurface,
            borderColor: focused ? theme.secondary : theme.outlineVariant,
            backgroundColor: theme.surfaceContainer,
          },
        ]}
        placeholder="ناول، قسط یا مصنف تلاش کریں..."
        placeholderTextColor={theme.onSurfaceVariant}
        value={query}
        onChangeText={setQuery}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        maxLength={80}
        returnKeyType="search"
      />
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.key}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.secondary} />}
        ListEmptyComponent={renderEmpty()}
        renderSectionHeader={({ section }) => (
          <Text style={[typography.bodyMd, styles.heading, { color: theme.secondary }]}>{section.title}</Text>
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
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 16 },
  input: {
    width: '100%',
    minHeight: 56,
    paddingHorizontal: 12,
    borderRadius: 4,
    borderWidth: 1,
    marginBottom: 12,
    textAlign: 'right',
  },
  heading: { textAlign: urduAlign, marginBottom: 8 },
  listContent: { flexGrow: 1, paddingBottom: 16 },
});
