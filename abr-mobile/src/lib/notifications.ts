import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

export const SEEN_KEY = 'abr_notifications_seen';
const LIMIT = 50;

/** Written by the database when the writer publishes something. */
export interface AppNotification {
  id: string;
  type: 'new_novel' | 'new_episode';
  createdAt: string;
  novelId: string;
  novelTitle: string;
  isShort: boolean;
  coverUrl: string | null;
  episodeId: string | null;
  episodeTitle: string | null;
}

export const fetchNotifications = async (): Promise<AppNotification[]> => {
  const { data, error } = await supabase
    .from('notifications')
    .select('id, trigger_type, created_at, novels(id, title, format, cover_image_url), episodes(id, title)')
    .order('created_at', { ascending: false })
    .limit(LIMIT);
  if (error) throw error;
  // The novel is null once the writer has unpublished it
  return (data as any[])
    .filter((row) => row.novels)
    .map((row) => ({
      id: row.id,
      type: row.trigger_type,
      createdAt: row.created_at,
      novelId: row.novels.id,
      novelTitle: row.novels.title,
      isShort: row.novels.format === 'short',
      coverUrl: row.novels.cover_image_url,
      episodeId: row.episodes?.id ?? null,
      episodeTitle: row.episodes?.title ?? null,
    }));
};

/** Creation time of the newest notification the reader has seen. */
const lastSeen = async () => (await AsyncStorage.getItem(SEEN_KEY)) ?? '';

export const markSeen = async (notifications: AppNotification[]) => {
  if (notifications.length > 0) await AsyncStorage.setItem(SEEN_KEY, notifications[0].createdAt);
};

export const isUnseen = (notification: AppNotification, seen: string) =>
  !seen || new Date(notification.createdAt) > new Date(seen);

/** The notifications together with what had been seen before now. */
export const loadNotifications = async () => {
  const [notifications, seen] = await Promise.all([fetchNotifications(), lastSeen()]);
  return { notifications, seen };
};
