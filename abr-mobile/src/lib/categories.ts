// The admin panel stores categories in English; readers see them in Urdu.
const CATEGORY_LABELS: Record<string, string> = {
  Romance: 'رومانوی',
  Mystery: 'پراسرار',
  Drama: 'ڈرامہ',
  Historical: 'تاریخی',
  Fantasy: 'تصوراتی',
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS);

export const categoryLabel = (category: string) => CATEGORY_LABELS[category] ?? category;

/** Stored category names whose Urdu label contains the given text. */
export const categoriesMatching = (text: string) =>
  CATEGORIES.filter((category) => CATEGORY_LABELS[category].includes(text));
