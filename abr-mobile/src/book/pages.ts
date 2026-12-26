import type { Chapter } from './loadBook';

/** Lines of one paragraph, or part of one, on a page. */
export type Block = string[];

export type Page =
  | { kind: 'cover' }
  | { kind: 'text'; chapter: number; isChapterStart: boolean; isChapterEnd: boolean; place: number; percent: number; blocks: Block[] }
  | { kind: 'end' };

export interface PageMetrics {
  height: number;
  /** Height of the chapter heading, on a chapter's first page. */
  headingHeight: number;
  lineHeight: number;
  /** What a block takes up beyond its lines; negative, see typography.ts. */
  blockExtra: number;
  paragraphGap: number;
}

export const paragraphsOf = ({ body }: Pick<Chapter, 'body'>) => {
  const paragraphs = body.split(/\r?\n/).filter((paragraph) => paragraph.trim());
  return paragraphs.length > 0 ? paragraphs : ['\u00A0'];
};

// Places in the text are counted in visible characters, which stay the same whatever
// the text size and however the lines break.
const visibleLength = (line: string) => line.replace(/[\s\u200B\u200E\u200F]/g, '').length;

/** Fills pages with the measured lines of a chapter. */
export const paginate = (chapter: number, paragraphs: string[][], metrics: PageMetrics): Page[] => {
  const pages: { place: number; blocks: Block[] }[] = [{ place: 0, blocks: [] }];
  let room = metrics.height - metrics.headingHeight;
  let place = 0;

  const startPage = () => {
    pages.push({ place, blocks: [] });
    room = metrics.height;
  };

  for (const lines of paragraphs) {
    let rest = lines;
    while (rest.length > 0) {
      const page = pages[pages.length - 1];
      const gap = page.blocks.length > 0 ? metrics.paragraphGap : 0;
      const fits = Math.floor((room - gap - metrics.blockExtra) / metrics.lineHeight);
      // An empty page takes at least a line, however small the screen
      const count = Math.min(rest.length, page.blocks.length > 0 || pages.length === 1 ? fits : Math.max(fits, 1));
      if (count < 1) {
        startPage();
        continue;
      }
      const taken = rest.slice(0, count);
      page.blocks.push(taken);
      room -= gap + metrics.blockExtra + count * metrics.lineHeight;
      place += taken.reduce((sum, line) => sum + visibleLength(line), 0);
      rest = rest.slice(count);
      if (rest.length > 0) startPage();
    }
  }

  return pages.map((page, index) => ({
    kind: 'text',
    chapter,
    isChapterStart: index === 0,
    isChapterEnd: index === pages.length - 1,
    percent: Math.round(((index + 1) / pages.length) * 100),
    ...page,
  }));
};

/** The page holding a place in a chapter. */
export const pageAt = (pages: Page[], chapter: number, place: number) => {
  let found = -1;
  pages.forEach((page, index) => {
    if (page.kind === 'text' && page.chapter === chapter && page.place <= place) found = index;
  });
  return found;
};
