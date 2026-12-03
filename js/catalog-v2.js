import { dateLabel, rating, normalize, reconcile, sortItems } from './catalog-model.mjs';

const make = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
};
const button = (text, action, active) => {
  const el = make('button', active ? 'active' : '', text);
  el.type = 'button'; if (active !== undefined) el.setAttribute('aria-pressed', String(active));
  el.addEventListener('click', action); return el;
};
const link = (url, text, className) => { const a = make('a', className, text); a.href = url; return a; };

document.querySelectorAll('.catalog').forEach(root => {
  if (root.dataset.ready) return;
  root.dataset.ready = 'true';
  const media = root.dataset.mode === 'media', app = root.querySelector('.catalog-app');
  let items;
  try {
    items = JSON.parse(root.querySelector('.catalog-data').textContent);
    if (typeof items === 'string') items = JSON.parse(items);
    items = items.filter(p => Boolean(p.media) === media).map(normalize);
  } catch { app.textContent = '内容加载失败，请刷新页面。'; return; }
  const params = new URL(location.href).searchParams;
  const state = {
    q: params.get('q') || '', category: params.get('category') || params.get(media ? 'medium' : 'kind') || '',
    type: params.get('type') || params.get('genre') || '', tags: params.getAll('tag'),
    series: media ? params.get('series') || '' : '', year: params.get('year') || '',
    dateField: media && ['date', 'release', 'finished'].includes(params.get('dateField')) ? params.get('dateField') : 'date',
    longReview: media && params.get('longReview') === '1', sort: params.get('sort') || 'date-desc',
    view: media && params.get('view') === 'grid' ? 'grid' : 'list', shown: 24
  };
  const sortOptions = [['date-desc', '笔记发布：最新'], ['date-asc', '笔记发布：最早']];
  if (media) sortOptions.push(['release-desc', '作品出版／发售：最新'], ['release-asc', '作品出版／发售：最早'], ['score-desc', '评分：从高到低'], ['score-asc', '评分：从低到高']);
  sortOptions.push(['title-asc', '名称：正序'], ['title-desc', '名称：倒序']);
  if (!sortOptions.some(([v]) => v === state.sort)) state.sort = 'date-desc';
  const toolbar = make('div', 'catalog-toolbar');
  const search = make('input'); search.type = 'search'; search.value = state.q;
  search.placeholder = media ? '搜索作品、原文名、作者、短评……' : '搜索文章标题、正文、标签……';
  search.setAttribute('aria-label', media ? '搜索媒体库' : '搜索文章'); toolbar.append(search);
  const controls = {};
  function setOptions(el, options, value) {
    el.replaceChildren();
    for (const [v, text] of options) { const o = make('option', '', text); o.value = v; el.append(o); }
    el.value = value;
  }
  function select(label, key, options, parent) {
    const wrap = make('label', 'catalog-control'); wrap.append(make('span', '', label));
    const el = make('select'); el.setAttribute('aria-label', label); el.dataset.field = key;
    controls[key] = el; setOptions(el, options, state[key]);
    el.addEventListener('change', () => {
      state[key] = el.value;
      if (key === 'series' || key === 'dateField') state.year = '';
      state.shown = 24; render();
    });
    wrap.append(el); parent.append(wrap); return el;
  }
  select('排序', 'sort', sortOptions, toolbar);
  let view;
  if (media) {
    view = button('封面画廊', () => { state.view = state.view === 'grid' ? 'list' : 'grid'; render(); });
    toolbar.append(view);
  }
  app.append(toolbar);
  const filterRows = make('div', 'catalog-filter-rows'); app.append(filterRows);
  let longCheck;
  if (media) {
    const label = make('label', 'catalog-long-review'); longCheck = make('input'); longCheck.type = 'checkbox';
    longCheck.checked = state.longReview;
    longCheck.addEventListener('change', () => { state.longReview = longCheck.checked; state.shown = 24; render(); });
    label.append(longCheck, document.createTextNode('只看有长评的作品')); app.append(label);
  }
  const details = make('details', 'catalog-filters'); details.append(make('summary', '', '更多筛选'));
  const fields = make('div', 'catalog-fields'); details.append(fields); app.append(details);
  if (media) {
    select('作品系列', 'series', [], fields);
    select('年份依据', 'dateField', [['date', '笔记发布'], ['release', '作品出版／发售'], ['finished', '读完／玩完']], fields);
  }
  select(media ? '年份' : '笔记发布年份', 'year', [], fields);
  const feedback = make('div', 'catalog-feedback'); feedback.setAttribute('aria-live', 'polite'); app.append(feedback);
  const active = make('div', 'catalog-active'); app.append(active);
  const results = make('div'); app.append(results);
  const more = button('加载更多', () => { state.shown += 24; render(); }); more.className = 'catalog-more'; app.append(more);
  let timer;
  const searchNow = () => { clearTimeout(timer); state.q = search.value; state.shown = 24; render(); };
  search.addEventListener('input', e => { if (!e.isComposing) { clearTimeout(timer); timer = setTimeout(searchNow, 180); } });
  search.addEventListener('compositionend', searchNow); search.addEventListener('search', searchNow);

  function row(label, key, options) {
    const group = make('div', 'catalog-filter-row'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', label);
    group.append(make('span', 'catalog-filter-label', label)); const choices = make('div', 'catalog-choices');
    choices.append(button('全部', () => change(key, ''), key === 'tags' ? !state.tags.length : !state[key]));
    for (const [value, count] of options) choices.append(button(value + ' (' + count + ')', () => change(key, value), key === 'tags' ? state.tags.includes(value) : state[key] === value));
    if (!options.length) choices.append(make('span', 'catalog-meta', '暂无可选项'));
    group.append(choices); filterRows.append(group);
  }
  function change(key, value) {
    if (key === 'tags') state.tags = !value ? [] : state.tags.includes(value) ? state.tags.filter(t => t !== value) : [...state.tags, value];
    else state[key] = value;
    if (key === 'category') { state.type = ''; state.tags = []; }
    if (key === 'type') state.tags = [];
    state.series = ''; state.year = ''; state.shown = 24; render();
  }
  function cover(p) {
    const wrap = link(p.url, undefined, 'catalog-cover'); wrap.setAttribute('aria-label', p.title);
    const image = make('img'); image.src = p.image || root.dataset.fallback;
    image.alt = ''; image.loading = 'lazy'; image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => {
      if (image.dataset.fallback) { image.remove(); wrap.append(make('span', 'catalog-cover-placeholder', p.categories.join(' / ') || '作品')); }
      else { image.dataset.fallback = 'true'; image.src = root.dataset.fallback; }
    });
    wrap.append(image); return wrap;
  }
  function score(p) {
    const r = rating(p.score), wrap = make('div', 'catalog-rating');
    if (!r.number) { wrap.append(make('span', 'catalog-meta', '未评分')); return wrap; }
    const stars = make('span', 'rating-stars', r.text); stars.setAttribute('aria-label', r.stars + ' 星，满分 5 星');
    wrap.append(stars, make('span', 'rating-number', r.number)); return wrap;
  }
  function badges(p) {
    const wrap = make('div', 'catalog-badges');
    for (const v of p.types) wrap.append(make('span', 'catalog-type', v));
    for (const v of p.tags) wrap.append(make('span', 'catalog-tag', v));
    if (p.hasLongReview) wrap.append(make('span', 'catalog-long-badge', '长评'));
    return wrap;
  }
  function card(p) {
    const card = make('article', 'catalog-card'), image = cover(p); card.append(image);
    const body = make('div', 'catalog-body'), title = make('h3'); title.append(link(p.url, p.title)); body.append(title);
    if (media && state.view === 'grid') {
      const badge = score(p); badge.classList.add('catalog-rating-overlay'); image.append(badge);
      image.append(make('span', 'catalog-review-overlay', p.review || '暂无短评'));
      card.append(body); return card;
    }
    if (media && p.originalTitle && p.originalTitle !== p.title) body.append(make('div', 'catalog-original-title', p.originalTitle));
    body.append(make('div', 'catalog-meta', (media ? [p.categories.join(' / '), dateLabel(p.release), p.author] : [p.categories.join(' / '), p.types.join(' / ')]).filter(Boolean).join(' / ')));
    if (media) body.append(score(p), badges(p));
    const description = media ? p.review : p.review || p.description;
    if (description) body.append(make('p', 'catalog-description', description));
    body.append(make('div', 'catalog-date', '笔记发布：' + (p.date || '未填写'))); card.append(body); return card;
  }
  function render() {
    const f = reconcile(items, state), list = sortItems(f.items, state.sort);
    filterRows.replaceChildren(); row(media ? '媒体' : '类别', 'category', f.categories);
    row(media ? '类型' : '主题', 'type', f.types); row('标签 · 可多选', 'tags', f.tags);
    if (media) {
      setOptions(controls.series, [['', '全部系列'], ...f.series.map(([v, n]) => [v, v + ' (' + n + ')'])], state.series);
      longCheck.checked = state.longReview; view.textContent = state.view === 'grid' ? '切换为详细列表' : '切换为封面画廊';
    }
    setOptions(controls.year, [['', '全部年份'], ...f.years.map(([v, n]) => [v, v + ' (' + n + ')'])], state.year);
    feedback.textContent = '共 ' + list.length + (media ? ' 部作品' : ' 篇文章') + (state.tags.length > 1 ? ' · 同时包含所选标签' : '');
    active.replaceChildren();
    const chips = [['category', state.category], ['type', state.type], ...state.tags.map(v => ['tags', v]), ['series', state.series], ['year', state.year], ['longReview', state.longReview ? '有长评' : '']];
    for (const [key, value] of chips) if (value) active.append(button(value + ' ×', () => {
      if (key === 'tags') state.tags = state.tags.filter(v => v !== value);
      else state[key] = key === 'longReview' ? false : '';
      state.shown = 24; render();
    }));
    if (active.childElementCount || state.q) active.append(button('清空筛选', () => {
      clearTimeout(timer); Object.assign(state, { q: '', category: '', type: '', tags: [], series: '', year: '', longReview: false, shown: 24 }); search.value = ''; render();
    }));
    results.className = 'catalog-results ' + (media ? 'media-' + state.view : 'article-list-view');
    results.replaceChildren(...list.slice(0, state.shown).map(card));
    if (!list.length) results.append(make('p', 'catalog-empty', '没有符合条件的内容，试着清空筛选或修改关键词。'));
    more.hidden = list.length <= state.shown;
    const query = new URLSearchParams();
    for (const key of ['q', 'category', 'type', 'series', 'year']) if (state[key]) query.set(key, state[key]);
    for (const tag of state.tags) query.append('tag', tag);
    if (state.longReview) query.set('longReview', '1');
    if (state.dateField !== 'date') query.set('dateField', state.dateField);
    if (state.sort !== 'date-desc') query.set('sort', state.sort);
    if (media && state.view === 'grid') query.set('view', 'grid');
    try { history.replaceState(null, '', location.pathname + (query.size ? '?' + query : '') + location.hash); } catch { /* File previews can lack History support. */ }
  }
  render();
});
