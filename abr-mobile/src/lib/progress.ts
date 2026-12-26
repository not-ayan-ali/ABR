import { getDeviceId } from './deviceId';
import { supabase } from './supabase';

/** From here on something counts as read to the end. */
export const FINISHED_PERCENT = 95;

let latestSave: Promise<void> = Promise.resolve();

/**
 * Resolves once the most recent progress save has finished. Screens that show
 * progress wait for it, because the Reading screen saves while it is closing.
 */
export const progressSaved = () => latestSave;

/** `place` is the scroll offset, or for complete books the character the page starts at. */
export const saveReadingProgress = (episodeId: string, percent: number, place: number) => {
  const save = async () => {
    try {
      await supabase.from('reading_progress').upsert(
        {
          device_id: await getDeviceId(),
          episode_id: episodeId,
          progress_percent: percent,
          scroll_position: Math.max(0, Math.round(place)),
          last_read_at: new Date().toISOString(),
        },
        { onConflict: 'device_id,episode_id' }
      );
    } catch {
      // Not worth interrupting the reader; the next save will retry
    }
  };
  // One after another, so an older position can never land on top of a newer one
  latestSave = latestSave.then(save);
};
