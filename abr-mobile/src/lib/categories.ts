import { Strings, STRINGS } from '../i18n/strings';

// Stored in English by the admin panel; shown in the reader's language
export const CATEGORIES = Object.keys(STRINGS.en.categories);

export const categoryLabel = (category: string, s: Strings) => s.categories[category] ?? category;

/** Stored category names whose Urdu label contains the given text. */
export const categoriesMatching = (text: string) =>
  CATEGORIES.filter((category) => STRINGS.ur.categories[category].includes(text));
