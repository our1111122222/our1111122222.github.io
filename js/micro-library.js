(() => {
'use strict';
function init(){document.querySelectorAll('.micro-library-root').forEach(root=>{
if(root.dataset.ready)return;root.dataset.ready='true';
const items=[];root.querySelectorAll('.micro-day').forEach(day=>{const list=day.querySelector('.raw-list')||day;Array.from(list.children).filter(el=>el.tagName==='UL'||el.tagName==='OL').forEach(ul=>Array.from(ul.children).filter(el=>el.tagName==='LI').forEach((li,index)=>{const clone=li.cloneNode(true);const first=clone.querySelector('p')||clone;const text=first.textContent.trim();const match=text.match(/^(\d{1,2}:\d{2})\s*/);const time=match?match[1].padStart(5,'0'):'';
if(match){const walker=document.createTreeWalker(first,NodeFilter.SHOW_TEXT);const node=walker.nextNode();if(node)node.textContent=node.textContent.replace(/^\s*\d{1,2}:\d{2}\s*/,'');}
items.push({day:day.dataset.day,time,html:clone.innerHTML,index});}));});
items.sort((a,b)=>b.day.localeCompare(a.day)||b.time.localeCompare(a.time)||b.index-a.index);
const feed=root.querySelector('.micro-feed');const more=root.querySelector('.micro-more');let shown=0;const batch=Number(root.dataset.limit)||30;
function append(){items.slice(shown,shown+batch).forEach(it=>{const card=document.createElement('article');card.className='micro-card';const time=document.createElement('time');time.textContent=it.day+(it.time?' · '+it.time:'');if(/^\d{4}-\d{2}-\d{2}$/.test(it.day))time.dateTime=it.day+(it.time?'T'+it.time+':00+08:00':'');const body=document.createElement('div');body.className='micro-content';body.innerHTML=it.html;card.append(time,body);feed.append(card);});shown=Math.min(shown+batch,items.length);root.querySelector('.micro-count').textContent=items.length?'显示 '+shown+' / '+items.length+' 条动态':'还没有动态，之后再来看看。';more.hidden=root.dataset.more!=='true'||shown>=items.length;}
more.addEventListener('click',append);append();
});}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();