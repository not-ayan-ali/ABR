import { episodes, notifications, novels, otherRatings, otherReaders } from './data';

// Stands in for Supabase in the preview build (EXPO_PUBLIC_DEMO=1), so the screens
// can be tried without a project. Answers only the requests this app makes, and
// keeps changes in memory until the app is closed.

type Row = Record<string, any>;

const tables: Record<string, Row[]> = {
  novels,
  episodes,
  readers: [],
  favorites: [],
  ratings: [],
  reading_progress: [],
  notifications,
};

const UNIQUE_KEYS: Record<string, string[]> = {
  readers: ['device_id'],
  favorites: ['device_id', 'novel_id'],
  ratings: ['device_id', 'novel_id'],
  reading_progress: ['device_id', 'episode_id'],
};

let nextId = 1;

const withRelations = (table: string, row: Row): Row => {
  const novelOf = (id: string) => novels.find((novel) => novel.id === id);
  switch (table) {
    case 'episodes':
    case 'favorites':
      return { ...row, novels: novelOf(row.novel_id) };
    case 'notifications':
      return {
        ...row,
        novels: novelOf(row.related_novel_id),
        episodes: episodes.find((item) => item.id === row.related_episode_id) ?? null,
      };
    case 'reading_progress': {
      const episode = episodes.find((item) => item.id === row.episode_id)!;
      return { ...row, episodes: { ...episode, novels: novelOf(episode.novel_id) } };
    }
    default:
      return row;
  }
};

const ratingSummaries = (): Row[] =>
  novels.flatMap(({ id }) => {
    const mine = tables.ratings.filter((row) => row.novel_id === id);
    const [sum, count] = otherRatings[id] ?? [0, 0];
    const total = count + mine.length;
    if (total === 0) return [];
    const average = mine.reduce((acc, row) => acc + row.rating, sum) / total;
    return [{ novel_id: id, rating_count: total, avg_rating: Math.round(average * 10) / 10 }];
  });

const readCounts = (): Row[] =>
  novels.map(({ id, format }) => {
    const mine = tables.reading_progress.some(
      (row) => row.progress_percent > 0 && episodes.find((item) => item.id === row.episode_id)?.novel_id === id
    );
    return { novel_id: id, format, readers: (otherReaders[id] ?? 0) + (mine ? 1 : 0) };
  });

const readPath = (row: Row, path: string) => path.split('.').reduce<any>((value, key) => value?.[key], row);

const unescape = (text: string) => text.replace(/\\(.)/g, '$1');

/** Matches filters like title.ilike."%text%",category.eq."Drama" */
const matchesAny = (row: Row, filters: string) =>
  [...filters.matchAll(/(\w+)\.(ilike|eq)\."((?:\\.|[^"\\])*)"/g)].some(([, column, operator, quoted]) => {
    const value = unescape(quoted);
    if (operator === 'eq') return row[column] === value;
    return String(row[column]).toLowerCase().includes(unescape(value.slice(1, -1)).toLowerCase());
  });

const NOT_FILTERS = ['select', 'order', 'limit', 'on_conflict', 'columns'];

const matches = (row: Row, params: URLSearchParams) => {
  let ok = true;
  params.forEach((condition, column) => {
    if (NOT_FILTERS.includes(column)) return;
    if (column === 'or') {
      ok = ok && matchesAny(row, condition);
      return;
    }
    const value = readPath(row, column);
    const operand = condition.slice(condition.indexOf('.') + 1);
    if (condition.startsWith('eq.')) ok = ok && String(value) === operand;
    if (condition.startsWith('neq.')) ok = ok && String(value) !== operand;
    if (condition.startsWith('gte.')) ok = ok && Number(value) >= Number(operand);
  });
  return ok;
};

const reply = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const select = (table: string, params: URLSearchParams, single: boolean) => {
  const views: Record<string, () => Row[]> = {
    novel_rating_summaries: ratingSummaries,
    novel_read_counts: readCounts,
  };
  const source = views[table]?.() ?? tables[table];
  let rows = source.map((row) => withRelations(table, row)).filter((row) => matches(row, params));

  const [column, direction] = (params.get('order') ?? '').split('.');
  if (column) {
    const sign = direction === 'desc' ? -1 : 1;
    rows.sort((a, b) => (a[column] < b[column] ? -sign : a[column] > b[column] ? sign : 0));
  }
  const limit = params.get('limit');
  if (limit) rows = rows.slice(0, Number(limit));

  if (!single) return reply(200, rows);
  if (rows.length === 1) return reply(200, rows[0]);
  return reply(406, { code: 'PGRST116', message: 'Not a single row', details: `The result contains ${rows.length} rows` });
};

const upsert = (table: string, incoming: Row) => {
  const keys = UNIQUE_KEYS[table];
  const existing = tables[table].find((row) => keys.every((key) => row[key] === incoming[key]));
  if (existing) Object.assign(existing, incoming);
  else tables[table].push({ id: `demo-${nextId++}`, created_at: new Date().toISOString(), ...incoming });
  return reply(201);
};

export const demoFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = String(input);
  const [address, query = ''] = url.split('?');
  const table = address.slice(address.lastIndexOf('/') + 1);
  const params = new URLSearchParams(query);

  switch (init?.method) {
    case 'POST':
      return upsert(table, JSON.parse(String(init.body)));
    case 'DELETE':
      tables[table] = tables[table].filter((row) => !matches(row, params));
      return reply(204);
    default:
      return select(table, params, (new Headers(init?.headers).get('Accept') ?? '').includes('vnd.pgrst.object'));
  }
};
