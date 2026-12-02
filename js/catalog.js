/* Shared article and media browser. No external runtime dependencies. */
(() => {
'use strict';
const array = v => (Array.isArray(v) ? v : v ? [v] : []).map(String).filter(Boolean);
const dateLabel = v => v == null ? '' : String(v).slice(0,10);
const timestamp = v => { const t = Date.parse(v); return Number.isFinite(t) ? t : null; };
const make = (tag, cls, text) => { const el = document.createElement(tag); if(cls) el.className=cls; if(text !== undefined) el.textContent=text; return el; };
document.querySelectorAll('.catalog').forEach(root => {
if(root.dataset.ready) return; root.dataset.ready='true';
let items; try { items=JSON.parse(root.querySelector('.catalog-data').textContent); if(typeof items==='string')items=JSON.parse(items); } catch { root.querySelector('.catalog-app').textContent='内容加载失败，请刷新页面。'; return; }
const media=root.dataset.mode==='media';
items=items.filter(p=>!media || p.media).map(p=>({...p, topics:array(p.topics),tags:array(p.tags),genres:array(p.genres),series:array(p.series),status:array(p.status)}));
const state={q:'',kind:'',medium:'',topic:'',tag:'',genre:'',articleSeries:'',series:'',status:'',year:'',score:'',dateField:'date',sort:'date-desc',view:media?'grid':'list',shown:24};
const url=new URL(location.href); ['q','kind','medium','topic','tag','genre','articleSeries','series','status','year','score','dateField','sort','view'].forEach(k=>{if(url.searchParams.has(k))state[k]=url.searchParams.get(k);});
if(!['date','release','finished'].includes(state.dateField))state.dateField='date';
if(!['date-desc','date-asc','release-desc','release-asc','finished-desc','score-desc','score-asc','title-asc','title-desc'].includes(state.sort))state.sort='date-desc';
if(!['grid','list'].includes(state.view))state.view=media?'grid':'list';
const app=root.querySelector('.catalog-app');
const toolbar=make('div','catalog-toolbar');const search=make('input');search.type='search';search.placeholder=media?'搜索作品、作者、短评……':'搜索标题、正文、主题……';search.setAttribute('aria-label','搜索');search.value=state.q;toolbar.append(search);
const select=(label,key,options,parent)=>{const wrap=make('label','catalog-control');wrap.append(make('span','',label));const el=make('select');el.setAttribute('aria-label',label);options.forEach(([v,t])=>{const o=make('option','',t);o.value=v;el.append(o);});el.value=state[key];el.addEventListener('change',()=>{state[key]=el.value;state.shown=24;if(key==='dateField')rebuildYears();render();});wrap.append(el);parent.append(wrap);return el;};
const sort=select('排序','sort',[['date-desc','笔记发布：最新'],['date-asc','笔记发布：最早'],['release-desc','作品出版／发售：最新'],['release-asc','作品出版／发售：最早'],['finished-desc','读完／玩完：最近'],['score-desc','评分：从高到低'],['score-asc','评分：从低到高'],['title-asc','标题：正序'],['title-desc','标题：倒序']],toolbar);
const view=make('button','','切换视图');view.type='button';view.addEventListener('click',()=>{state.view=state.view==='grid'?'list':'grid';render();});toolbar.append(view);app.append(toolbar);
const quick=make('div','catalog-tabs');app.append(quick);
const details=make('details','catalog-filters');details.append(make('summary','','更多筛选'));const fields=make('div','catalog-fields');details.append(fields);app.append(details);
const unique=key=>[...new Set(items.flatMap(p=>array(p[key])))].sort((a,b)=>a.localeCompare(b,'zh-CN'));
const options=key=>[['','全部'],...unique(key).map(v=>[v,v])];
select(media?'作品类型':'文章类别',media?'medium':'kind',options(media?'medium':'kind'),fields);
select('内容主题','topic',[['','全部'],...unique('topics').map(v=>[v,v])],fields);
select('标签','tag',options('tags'),fields);
if(media)select('作品子类','genre',options('genres'),fields);
select('作品系列','series',options('series'),fields);
if(!media)select('文章连载','articleSeries',options('articleSeries'),fields);
if(media){select('体验状态','status',options('status'),fields);select('评分','score',[['','全部'],['rated','已评分'],['unrated','未评分'],['9','9 分及以上'],['7','7 分及以上']],fields);}
select('年份依据','dateField',[['date','笔记发布'],['release','作品出版／发售'],['finished','读完／玩完']],fields);
const year=select('年份','year',[['','全部']],fields);
function rebuildYears(){year.replaceChildren();const ys=[...new Set(items.map(p=>dateLabel(p[state.dateField]).slice(0,4)).filter(v=>/^\d{4}$/.test(v)))].sort().reverse();[['','全部'],...ys.map(v=>[v,v])].forEach(([v,t])=>{const o=make('option','',t);o.value=v;year.append(o);});if(!ys.includes(state.year))state.year='';year.value=state.year;}
rebuildYears();const feedback=make('div','catalog-feedback');feedback.setAttribute('aria-live','polite');app.append(feedback);const active=make('div','catalog-active');app.append(active);const results=make('div');app.append(results);const more=make('button','catalog-more','加载更多');more.type='button';more.addEventListener('click',()=>{state.shown+=24;render();});app.append(more);
let timer;search.addEventListener('input',e=>{if(e.isComposing)return;clearTimeout(timer);timer=setTimeout(()=>{state.q=search.value;state.shown=24;render();},180);});search.addEventListener('compositionend',()=>{state.q=search.value;state.shown=24;render();});
function render(){
const key=media?'medium':'kind';quick.replaceChildren();['',...unique(key)].forEach(v=>{const b=make('button',state[key]===v?'active':'',v||'全部');b.type='button';b.setAttribute('aria-pressed',String(state[key]===v));b.addEventListener('click',()=>{state[key]=v;fields.querySelector('select').value=v;state.shown=24;render();});quick.append(b);});
const terms=state.q.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
let list=items.filter(p=>terms.every(t=>[p.title,p.author,p.review,p.description,...p.tags,...p.topics,...p.series,p.articleSeries,...(!media?[p.text]:[])].join(' ').toLocaleLowerCase().includes(t))&&(!state.kind||p.kind===state.kind)&&(!state.medium||p.medium===state.medium)&&(!state.topic||p.topics.includes(state.topic))&&(!state.tag||p.tags.includes(state.tag))&&(!state.genre||p.genres.includes(state.genre))&&(!state.articleSeries||p.articleSeries===state.articleSeries)&&(!state.series||p.series.includes(state.series))&&(!state.status||p.status.includes(state.status))&&(!state.year||dateLabel(p[state.dateField]).startsWith(state.year))&&(!state.score||(state.score==='unrated'?!Number(p.score):state.score==='rated'?Number(p.score)>0:Number(p.score)>=Number(state.score))));
const [field,dir]=state.sort.split('-');list.sort((a,b)=>{if(field==='title')return (dir==='asc'?1:-1)*a.title.localeCompare(b.title,'zh-CN');const va=field==='score'?(Number(a.score)>0?Number(a.score):null):timestamp(a[field]);const vb=field==='score'?(Number(b.score)>0?Number(b.score):null):timestamp(b[field]);if(va===null&&vb===null)return a.url.localeCompare(b.url);if(va===null)return 1;if(vb===null)return -1;return (dir==='asc'?va-vb:vb-va)||a.url.localeCompare(b.url);});
feedback.textContent='共 '+list.length+' 条'+(state.q?' · 搜索：'+state.q:'');active.replaceChildren();
const names={kind:'文章类别',medium:'作品类型',topic:'主题',tag:'标签',genre:'作品子类',articleSeries:'文章连载',series:'系列',status:'状态',year:'年份',score:'评分'};
Object.entries(names).forEach(([k,label])=>{if(!state[k])return;const b=make('button','',label+'：'+state[k]+' ×');b.type='button';b.addEventListener('click',()=>{state[k]='';fields.querySelectorAll('select').forEach(el=>{if(el.closest('label').firstChild.textContent===({kind:'文章类别',medium:'作品类型',topic:'内容主题',tag:'标签',genre:'作品子类',articleSeries:'文章连载',series:'作品系列',status:'体验状态',year:'年份',score:'评分'}[k]))el.value='';});state.shown=24;render();});active.append(b);});
if(active.childElementCount||state.q){const reset=make('button','','清空筛选');reset.type='button';reset.addEventListener('click',()=>{['q','kind','medium','topic','tag','genre','articleSeries','series','status','year','score'].forEach(k=>state[k]='');search.value='';fields.querySelectorAll('select').forEach(el=>el.value=el.closest('label').firstChild.textContent==='年份依据'?state.dateField:'');state.shown=24;render();});active.append(reset);}
results.className='catalog-results '+state.view;view.textContent=state.view==='grid'?'切换为列表':'切换为封面';results.replaceChildren();
list.slice(0,state.shown).forEach(p=>{const card=make('article','catalog-card');if(media&&state.view==='grid'){const cover=make('a','catalog-cover');cover.href=p.url;cover.setAttribute('aria-label',p.title);if(p.image){const img=make('img');img.src=p.image;img.alt='';img.referrerPolicy='no-referrer';img.loading='lazy';img.addEventListener('error',()=>{img.remove();cover.append(make('span','',p.medium||'作品'));},{once:true});cover.append(img);}else cover.append(make('span','',p.medium||'作品'));card.append(cover);}const body=make('div','catalog-body');const h=make('h3');const a=make('a','',p.title);a.href=p.url;h.append(a);body.append(h);body.append(make('div','catalog-meta',media?[p.author,p.medium,p.score&&Number(p.score)>0?Number(p.score).toFixed(1)+' / 10':'未评分',p.status.join(' / ')].filter(Boolean).join(' · '):[p.kind,...p.topics].filter(Boolean).join(' · ')));const desc=media?(p.review||p.description):p.description;if(desc)body.append(make('p','catalog-description',desc));body.append(make('div','catalog-meta','笔记发布：'+(p.date||'未填写')+(media&&p.release?' · 作品出版／发售：'+dateLabel(p.release):'')));if(p.series.length)body.append(make('div','catalog-meta','作品系列：'+p.series.join(' / ')));card.append(body);results.append(card);});
if(!list.length)results.append(make('p','catalog-empty','没有符合条件的内容，可以移除筛选条件再试。'));more.hidden=list.length<=state.shown;
const params=new URLSearchParams();['q','kind','medium','topic','tag','genre','articleSeries','series','status','year','score'].forEach(k=>{if(state[k])params.set(k,state[k]);});if(state.sort!=='date-desc')params.set('sort',state.sort);if(state.dateField!=='date')params.set('dateField',state.dateField);if(state.view!==(media?'grid':'list'))params.set('view',state.view);try{history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash);}catch{}
}
render();
});
})();