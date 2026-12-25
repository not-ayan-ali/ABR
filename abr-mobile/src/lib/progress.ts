import { getDeviceId } from './deviceId';
import { supabase } from './supabase';

let latestSave: Promise<void> = Promise.resolve();

/**
 * Resolves once the most recent progress save has finished. Screens that show
 * progress wait for it, because the Reading screen saves while it is closing.
 */
export const progressSaved = () => latestSave;

export const saveReadingProgress = (episodeId: string, percent: number, scrollY: number) => {
  const save = async () => {
    try {
      await supabase.from('reading_progress').upsert(
        {
          device_id: await getDeviceId(),
          episode_id: episodeId,
          progress_percent: percent,
          scroll_position: Math.max(0, Math.round(scrollY)),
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
