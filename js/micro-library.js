import { extractMicroContent } from './micro-content.mjs';

for (const root of document.querySelectorAll('.micro-library-root')) {
  if (root.dataset.ready) continue;
  root.dataset.ready = 'true';
  const items = [];
  for (const day of root.querySelectorAll('.micro-day')) {
    const lists = Array.from(day.children).filter(el => el.tagName === 'UL' || el.tagName === 'OL');
    for (const list of lists) {
      Array.from(list.children).filter(el => el.tagName === 'LI').forEach((li, index) => {
        items.push({ ...extractMicroContent(li), day: day.dataset.day, index });
      });
    }
  }
  items.sort((a, b) => b.day.localeCompare(a.day) || b.time.localeCompare(a.time) || b.index - a.index);
  const feed = root.querySelector('.micro-feed'), more = root.querySelector('.micro-more');
  const batch = Number(root.dataset.limit) || 30;
  let shown = 0;
  function append() {
    for (const item of items.slice(shown, shown + batch)) {
      const card = document.createElement('article'); card.className = 'micro-card';
      const avatar = document.createElement('div'); avatar.className = 'micro-avatar';
      const image = document.createElement('img'); image.src = root.dataset.avatar; image.alt = ''; image.loading = 'lazy'; avatar.append(image);
      const column = document.createElement('div'); column.className = 'micro-body';
      const time = document.createElement('time'); time.className = 'micro-time';
      time.textContent = item.day + (item.time ? ' · ' + item.time : '');
      if (/^\d{4}-\d{2}-\d{2}$/.test(item.day)) time.dateTime = item.day + (item.time ? 'T' + item.time + ':00+08:00' : '');
      const body = document.createElement('div'); body.className = 'micro-content'; body.innerHTML = item.html;
      column.append(time, body); card.append(avatar, column); feed.append(card);
    }
    shown = Math.min(shown + batch, items.length);
    root.querySelector('.micro-count').textContent = items.length ? '显示 ' + shown + ' / ' + items.length + ' 条动态' : '还没有动态，之后再来看看。';
    more.hidden = root.dataset.more !== 'true' || shown >= items.length;
  }
  more.addEventListener('click', append);
  append();
}
