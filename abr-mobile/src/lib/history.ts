import { getDeviceId } from './deviceId';
import { progressSaved } from './progress';
import { supabase } from './supabase';
import type { NovelFormat } from '../types';

export interface HistoryItem {
  novelId: string;
  novelTitle: string;
  format: NovelFormat;
  coverUrl: string | null;
  episodeId: string;
  episodeTitle: string;
  progress: number;
}

/** Novels this device has read, most recent first, each with its last-read episode. */
export const fetchReadingHistory = async (): Promise<HistoryItem[]> => {
  await progressSaved();
  const { data, error } = await supabase
    .from('reading_progress')
    .select('progress_percent, episodes(id, title, novels(id, title, format, cover_image_url))')
    .eq('device_id', await getDeviceId())
    .order('last_read_at', { ascending: false })
    .limit(200);
  if (error) throw error;

  const byNovel = new Map<string, HistoryItem>();
  for (const row of data as any[]) {
    // The episode is null once the writer has unpublished it
    const novel = row.episodes?.novels;
    if (!novel || byNovel.has(novel.id)) continue;
    byNovel.set(novel.id, {
      novelId: novel.id,
      novelTitle: novel.title,
      format: novel.format,
      coverUrl: novel.cover_image_url,
      episodeId: row.episodes.id,
      episodeTitle: row.episodes.title,
      progress: Number(row.progress_percent),
    });
  }
  return [...byNovel.values()];
};
