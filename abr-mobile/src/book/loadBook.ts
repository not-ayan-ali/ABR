import { getDeviceId } from '../lib/deviceId';
import { supabase } from '../lib/supabase';
import type { Episode, Novel } from '../types';

export interface Chapter {
  id: string;
  title: string;
  body: string;
  align: Episode['text_align'];
  /** How far this chapter has been read, and the place in it; see pages.ts. */
  savedPercent: number;
  savedPlace: number;
}

export interface LoadedBook {
  novelId: string;
  title: string;
  author: string;
  coverUrl: string | null;
  chapters: Chapter[];
}

/** A complete book is read in one go, so all of its chapters are loaded together. */
export const loadBook = async (
  novelId: string,
  novel: Pick<Novel, 'title' | 'author' | 'cover_image_url'>
): Promise<LoadedBook> => {
  const [chapters, progress] = await Promise.all([
    supabase
      .from('episodes')
      .select('id, title, body, text_align')
      .eq('novel_id', novelId)
      .eq('status', 'published')
      .order('order', { ascending: true }),
    supabase
      .from('reading_progress')
      .select('episode_id, progress_percent, scroll_position, episodes!inner(novel_id)')
      .eq('device_id', await getDeviceId())
      .eq('episodes.novel_id', novelId),
  ]);
  if (chapters.error) throw chapters.error;
  if (progress.error) throw progress.error;
  const saved = new Map(progress.data.map((row) => [row.episode_id as string, row]));

  return {
    novelId,
    title: novel.title,
    author: novel.author,
    coverUrl: novel.cover_image_url,
    chapters: chapters.data.map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      body: chapter.body,
      align: chapter.text_align,
      savedPercent: Number(saved.get(chapter.id)?.progress_percent ?? 0),
      savedPlace: Number(saved.get(chapter.id)?.scroll_position ?? 0),
    })),
  };
};
