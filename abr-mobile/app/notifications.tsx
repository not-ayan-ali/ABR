import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cover } from '../src/components/Cover';
import { EmptyState, ErrorState, LoadingState } from '../src/components/States';
import { T } from '../src/components/T';
import { Tappable } from '../src/components/Tappable';
import { TopBar } from '../src/components/TopBar';
import { useLanguage } from '../src/i18n/LanguageProvider';
import { AppNotification, isUnseen, loadNotifications, markSeen } from '../src/lib/notifications';
import { radius, SCREEN_PADDING } from '../src/theme/layout';
import { useTheme } from '../src/theme/ThemeProvider';

export default function NotificationsScreen() {
  const [loaded, setLoaded] = useState<{ notifications: AppNotification[]; seen: string } | null>(null);
  const [error, setError] = useState(false);
  const { theme } = useTheme();
  const { s } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const load = useCallback(async () => {
    setError(false);
    try {
      const result = await loadNotifications();
      setLoaded(result);
      await markSeen(result.notifications);
    } catch {
      setError(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const heading = (item: AppNotification) => {
    if (item.type === 'new_episode') return s.notifications.newEpisode;
    return item.isShort ? s.notifications.newShort : s.notifications.newNovel;
  };

  const renderList = () => {
    if (!loaded) return error ? <ErrorState onRetry={load} /> : <LoadingState />;
    return (
      <FlatList
        data={loaded.notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: 16 + insets.bottom }]}
        ListEmptyComponent={<EmptyState message={s.notifications.empty} icon={Bell} />}
        renderItem={({ item }) => (
          <Tappable
            onPress={() => router.push(item.episodeId ? `/read/${item.episodeId}` : `/novel/${item.novelId}`)}
            style={[
              styles.item,
              {
                backgroundColor: theme.surfaceContainer,
                borderColor: isUnseen(item, loaded.seen) ? theme.secondary : theme.outlineVariant,
              },
            ]}
          >
            <Cover uri={item.coverUrl} style={styles.cover} iconSize={22} />
            <View style={styles.info}>
              <T variant="caption" color="accentText" numberOfLines={1}>
                {heading(item)}
              </T>
              <T variant="label" numberOfLines={1}>
                {item.novelTitle}
              </T>
              <T variant="caption" color="onSurfaceVariant" numberOfLines={1}>
                {[item.episodeTitle, new Date(item.createdAt).toLocaleDateString('en-GB')].filter(Boolean).join(' · ')}
              </T>
            </View>
          </Tappable>
        )}
      />
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <TopBar title={s.notifications.title} />
      {renderList()}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: SCREEN_PADDING, paddingTop: 12, flexGrow: 1 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 10,
    marginBottom: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  cover: { width: 58 },
  info: { flex: 1 },
});
