import { categoriesMatching } from './categories';

/**
 * Turns typed text into a quoted PostgREST ilike pattern. Without the quoting, a
 * comma, bracket or quote in the search box would break (or alter) the filter.
 */
export const containsPattern = (text: string) => {
  const literal = text
    .trim()
    .replace(/\*/g, '') // PostgREST treats * as a wildcard and has no escape for it
    .replace(/[\\%_]/g, '\\$&'); // match SQL wildcards literally
  return `"%${literal.replace(/[\\"]/g, '\\$&')}%"`;
};

export const novelSearchFilter = (text: string) => {
  const pattern = containsPattern(text);
  const filters = ['title', 'author', 'category'].map((column) => `${column}.ilike.${pattern}`);
  for (const category of categoriesMatching(text.trim())) {
    filters.push(`category.eq."${category}"`);
  }
  return filters.join(',');
};
