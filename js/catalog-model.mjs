export const values = value => (Array.isArray(value) ? value : value ? [value] : []).map(String).filter(Boolean);
export const dateLabel = value => value == null ? '' : String(value).slice(0, 10);
export const yearOf = value => dateLabel(value).match(/^\d{4}/)?.[0] || '';
export function rating(score) {
  const number = Number(score);
  const valid = Number.isFinite(number) && number > 0 && number <= 10;
  const stars = valid ? Math.max(1, Math.min(5, Math.floor(number / 2 + 0.5))) : 0;
  return { number: valid ? number.toFixed(1) : '', stars, text: valid ? '★'.repeat(stars) + '☆'.repeat(5 - stars) : '' };
}
export function normalize(item) {
  return { ...item, categories: values(item.categories), types: values(item.types), tags: values(item.tags), series: values(item.series) };
}
export function matchesText(item, query) {
  const haystack = [item.title, item.originalTitle, item.author, item.review, item.description, item.text,
    ...item.categories, ...item.types, ...item.tags, ...item.series].join(' ').toLocaleLowerCase();
  return query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean).every(term => haystack.includes(term));
}
export function counts(items, field) {
  const count = new Map();
  for (const item of items) for (const name of new Set(values(item[field]))) count.set(name, (count.get(name) || 0) + 1);
  return [...count].sort(([a], [b]) => a.localeCompare(b, 'zh-CN'));
}
// Choices at each level are derived only from its upstream selections. Tags use AND.
export function facets(items, state) {
  const base = items.filter(p => matchesText(p, state.q) && (!state.longReview || p.hasLongReview));
  const category = base.filter(p => !state.category || p.categories.includes(state.category));
  const type = category.filter(p => !state.type || p.types.includes(state.type));
  const tags = type.filter(p => state.tags.every(tag => p.tags.includes(tag)));
  const series = tags.filter(p => !state.series || p.series.includes(state.series));
  const years = new Map();
  for (const p of series) { const y = yearOf(p[state.dateField]); if (y) years.set(y, (years.get(y) || 0) + 1); }
  return { categories: counts(base, 'categories'), types: counts(category, 'types'), tags: counts(type, 'tags'),
    series: counts(tags, 'series'), years: [...years].sort(([a], [b]) => b.localeCompare(a)),
    items: series.filter(p => !state.year || yearOf(p[state.dateField]) === state.year) };
}
export function reconcile(items, state) {
  let f = facets(items, state);
  if (state.category && !f.categories.some(([v]) => v === state.category)) state.category = '';
  f = facets(items, state);
  if (state.type && !f.types.some(([v]) => v === state.type)) state.type = '';
  f = facets(items, state);
  state.tags = state.tags.filter(t => f.tags.some(([v]) => v === t));
  f = facets(items, state);
  if (state.series && !f.series.some(([v]) => v === state.series)) state.series = '';
  f = facets(items, state);
  if (state.year && !f.years.some(([v]) => v === state.year)) state.year = '';
  return facets(items, state);
}
export function sortItems(items, sort) {
  const [field, direction] = sort.split('-');
  const value = p => {
    if (field === 'score') return rating(p.score).number ? Number(p.score) : null;
    const raw = dateLabel(p[field]);
    const padded = /^\d{4}$/.test(raw) ? raw + '-01-01' : /^\d{4}-\d{1,2}$/.test(raw) ? raw + '-01' : raw;
    const stamp = padded ? Date.parse(padded) : NaN;
    return Number.isFinite(stamp) ? stamp : null;
  };
  return [...items].sort((a, b) => {
    if (field === 'title') return (direction === 'asc' ? 1 : -1) * a.title.localeCompare(b.title, 'zh-CN');
    const av = value(a), bv = value(b);
    if (av === null && bv !== null) return 1;
    if (bv === null && av !== null) return -1;
    return (av === null ? 0 : direction === 'asc' ? av - bv : bv - av) || a.url.localeCompare(b.url);
  });
}
