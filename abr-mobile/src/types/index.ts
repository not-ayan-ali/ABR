export type PublishStatus = 'draft' | 'published';
export type TextAlignment = 'left' | 'center' | 'right';

/** How a work is read: in episodes, as a whole book with pages, or as one short piece. */
export type NovelFormat = 'serial' | 'book' | 'short';

export interface Novel {
  id: string;
  title: string;
  author: string;
  synopsis: string | null;
  cover_image_url: string | null;
  category: string;
  age_rating: string | null;
  format: NovelFormat;
  status: PublishStatus;
  created_at: string;
}

export interface Episode {
  id: string;
  novel_id: string;
  title: string;
  order: number;
  body: string;
  text_align?: TextAlignment | null;
  status: PublishStatus;
  published_at: string | null;
}

/** The parts of an episode shown in lists; the body is only fetched for reading. */
export type EpisodeSummary = Pick<Episode, 'id' | 'title' | 'order' | 'published_at'>;
