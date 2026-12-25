import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { BookOpen, Heart, Pencil, Settings, Trophy, UserRound } from 'lucide-react-native';
import { Button } from '../../src/components/Button';
import { LinkRow } from '../../src/components/LinkRow';
import { NovelRow } from '../../src/components/NovelRow';
import { EmptyState, ErrorState } from '../../src/components/States';
import { T } from '../../src/components/T';
import { Tappable } from '../../src/components/Tappable';
import { IconButton } from '../../src/components/TopBar';
import { useLanguage } from '../../src/i18n/LanguageProvider';
import { fetchReadingHistory, HistoryItem } from '../../src/lib/history';
import { showSaveFailed } from '../../src/lib/messages';
import { getName, MAX_NAME_LENGTH, saveName } from '../../src/lib/profile';
import { RewardSummary } from '../../src/rewards/RewardCards';
import { radius, SCREEN_PADDING } from '../../src/theme/layout';
import { useTheme } from '../../src/theme/ThemeProvider';
import { inputFont, isUrduText } from '../../src/theme/typography';

export default function ProfileScreen() {
  const [name, setName] = useState('');
  const [draftName, setDraftName] = useState<string | null>(null); // null when not editing
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<HistoryItem[] | null>(null); // null until loaded
  const [error, setError] = useState(false);
  const { theme } = useTheme();
  const { s, isRTL } = useLanguage();
  const router = useRouter();

  const load = useCallback(async () => {
    setName(await getName());
    try {
      setHistory(await fetchReadingHistory());
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleSaveName = async () => {
    const trimmed = draftName?.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      await saveName(trimmed);
      setName(trimmed);
      setDraftName(null);
    } catch {
      showSaveFailed(s);
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <View>
      <View style={styles.top}>
        <T variant="title" style={styles.title}>
          {s.tabs.profile}
        </T>
        <IconButton onPress={() => router.push('/settings')} label={s.settings.title}>
          <Settings size={20} color={theme.onSurface} />
        </IconButton>
      </View>

      <View style={[styles.card, { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant }]}>
        <View style={[styles.avatar, { backgroundColor: theme.accentSoft, borderColor: theme.secondary }]}>
          <T variant="display" align="center" color="accentText" numberOfLines={1}>
            {name.trim().charAt(0).toUpperCase() || '؟'}
          </T>
        </View>
        {draftName !== null ? (
          <>
            <TextInput
              style={[
                inputFont(isUrduText(draftName) || (!draftName && isRTL)),
                styles.input,
                { color: theme.onSurface, borderColor: theme.secondary, backgroundColor: theme.background },
              ]}
              accessibilityLabel={s.profile.editName}
              value={draftName}
              onChangeText={setDraftName}
              maxLength={MAX_NAME_LENGTH}
              autoFocus
            />
            <View style={styles.editActions}>
              <Button
                label={s.common.save}
                onPress={handleSaveName}
                disabled={saving || !draftName.trim()}
                style={styles.editButton}
              />
              <Button
                kind="outline"
                label={s.common.cancel}
                onPress={() => setDraftName(null)}
                style={styles.editButton}
              />
            </View>
          </>
        ) : (
          <>
            <T variant="title" align="center" numberOfLines={1}>
              {name || s.profile.addName}
            </T>
            <Tappable
              onPress={() => setDraftName(name)}
              style={[styles.edit, { backgroundColor: theme.accentSoft }]}
            >
              <Pencil size={14} color={theme.accentText} />
              <T variant="caption" color="accentText" numberOfLines={1} style={styles.editLabel}>
                {s.profile.editName}
              </T>
            </Tappable>
          </>
        )}
      </View>

      <RewardSummary />
      <View style={styles.links}>
        <LinkRow icon={Trophy} label={s.rewards.title} onPress={() => router.push('/rewards')} />
        <LinkRow icon={Heart} label={s.favorites.title} onPress={() => router.push('/(tabs)/favorites')} />
        <LinkRow icon={UserRound} label={s.writer.title} onPress={() => router.push('/writer')} />
      </View>

      <T variant="heading" style={styles.heading}>
        {s.profile.history}
      </T>
    </View>
  );

  const empty = error ? (
    <ErrorState onRetry={load} />
  ) : history ? (
    <EmptyState message={s.profile.empty} icon={BookOpen} />
  ) : null;

  return (
    <FlatList
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      data={history ?? []}
      keyExtractor={(item) => item.novelId}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      renderItem={({ item }) => (
        <NovelRow
          title={item.novelTitle}
          subtitle={item.episodeTitle}
          coverUrl={item.coverUrl}
          progress={item.progress}
          onPress={() => router.push(`/read/${item.episodeId}`)}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: SCREEN_PADDING, paddingTop: 12, paddingBottom: 16, flexGrow: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  title: { flex: 1 },
  card: { padding: 24, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, marginBottom: 12 },
  avatar: {
    width: 92,
    height: 92,
    alignSelf: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1.5,
    marginBottom: 14,
  },
  edit: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 18,
    marginTop: 12,
    borderRadius: radius.pill,
  },
  editLabel: { flexShrink: 1 },
  input: {
    minHeight: 64,
    paddingHorizontal: 18,
    paddingVertical: 0,
    borderWidth: 1,
    borderRadius: radius.md,
    textAlign: 'center',
  },
  editActions: { flexDirection: 'row', gap: 12, marginTop: 14 },
  editButton: { flex: 1, paddingHorizontal: 8 },
  links: { gap: 10, marginTop: 12 },
  heading: { marginTop: 28, marginBottom: 12 },
});
