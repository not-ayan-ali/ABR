import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { ChevronLeft, Heart, LucideIcon, Pencil, Settings } from 'lucide-react-native';
import { NovelRow } from '../../src/components/NovelRow';
import { EmptyState, ErrorState } from '../../src/components/States';
import { getDeviceId } from '../../src/lib/deviceId';
import { fetchReadingHistory, HistoryItem } from '../../src/lib/history';
import { showSaveFailed } from '../../src/lib/messages';
import { urduAlign } from '../../src/lib/rtl';
import { supabase } from '../../src/lib/supabase';
import { useTheme } from '../../src/theme/ThemeProvider';
import { typography } from '../../src/theme/typography';

export default function ProfileScreen() {
  const [username, setUsername] = useState('');
  const [draftName, setDraftName] = useState<string | null>(null); // null when not editing
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<HistoryItem[] | null>(null); // null until loaded
  const [error, setError] = useState(false);
  const { theme } = useTheme();
  const router = useRouter();

  const load = useCallback(async () => {
    setUsername((await AsyncStorage.getItem('username')) ?? '');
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

  const saveUsername = async () => {
    const trimmed = draftName?.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      const { error: saveError } = await supabase
        .from('readers')
        .upsert({ device_id: await getDeviceId(), username: trimmed });
      if (saveError) throw saveError;
      await AsyncStorage.setItem('username', trimmed);
      setUsername(trimmed);
      setDraftName(null);
    } catch {
      showSaveFailed();
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <>
      <View style={[styles.header, { borderBottomColor: theme.outlineVariant }]}>
        {draftName !== null ? (
          <View>
            <TextInput
              style={[
                typography.bodyMd,
                styles.input,
                { color: theme.onSurface, borderColor: theme.secondary, backgroundColor: theme.surfaceContainer },
              ]}
              value={draftName}
              onChangeText={setDraftName}
              maxLength={40}
              autoFocus
            />
            <View style={styles.editActions}>
              <Pressable
                onPress={saveUsername}
                disabled={saving || !draftName.trim()}
                accessibilityRole="button"
                style={[
                  styles.editButton,
                  { backgroundColor: theme.secondary, opacity: saving || !draftName.trim() ? 0.6 : 1 },
                ]}
              >
                <Text style={[typography.urduMd, { color: theme.onSecondary }]}>محفوظ کریں</Text>
              </Pressable>
              <Pressable
                onPress={() => setDraftName(null)}
                accessibilityRole="button"
                style={[styles.editButton, { borderWidth: 1, borderColor: theme.secondary }]}
              >
                <Text style={[typography.urduMd, { color: theme.secondary }]}>منسوخ کریں</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable
            onPress={() => setDraftName(username)}
            style={styles.nameRow}
            accessibilityRole="button"
            accessibilityHint="نام تبدیل کریں"
          >
            <Text style={[typography.headlineMd, { color: theme.onSurface, flexShrink: 1 }]} numberOfLines={1}>
              {username || 'نام درج کریں'}
            </Text>
            <Pencil size={18} color={theme.secondary} />
          </Pressable>
        )}
      </View>

      <ProfileLink icon={Heart} label="پسندیدہ ناولز" onPress={() => router.push('/(tabs)/favorites')} />
      <ProfileLink icon={Settings} label="ترتیبات" onPress={() => router.push('/settings')} />

      <Text style={[typography.headlineMd, styles.heading, { color: theme.onSurface }]}>تاریخِ مطالعہ</Text>
    </>
  );

  const empty = error ? (
    <ErrorState onRetry={load} />
  ) : history ? (
    <EmptyState message="آپ نے ابھی تک کچھ نہیں پڑھا۔" />
  ) : null;

  return (
    <FlatList
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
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

function ProfileLink({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.link, { borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainer }]}
    >
      <Icon size={20} color={theme.secondary} />
      <Text style={[typography.urduMd, { color: theme.onSurface, flex: 1, textAlign: urduAlign }]}>{label}</Text>
      <ChevronLeft size={20} color={theme.onSurfaceVariant} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, flexGrow: 1 },
  header: { paddingBottom: 16, marginBottom: 16, borderBottomWidth: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  input: { minHeight: 56, paddingHorizontal: 12, borderWidth: 1, borderRadius: 4, textAlign: 'right' },
  editActions: { flexDirection: 'row', gap: 12, marginTop: 12 },
  editButton: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 4 },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 12,
    borderRadius: 6,
    borderWidth: 1,
  },
  heading: { marginTop: 8, marginBottom: 8, textAlign: urduAlign },
});
