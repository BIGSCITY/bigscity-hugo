(() => {
 'use strict';
 const english=document.documentElement.lang.startsWith('en');
 const t=(zh,en)=>english?en:zh;
 const root=document.querySelector('.publication-app');if(!root)return;
 const papers=JSON.parse(document.querySelector('#publication-data').textContent);
 const results=root.querySelector('.publication-results');
 const rows=new Map([...results.children].map(row=>[row.id,row]));
 const viewSwitch=root.querySelector('.view-switch');
 const topicFilters=root.querySelector('.primary-filters');
 const rankFilters=root.querySelector('.publication-rank-filter');
 const rankButtons=[...rankFilters.querySelectorAll('[data-rank]')];
 const bookFilter=rankFilters.querySelector('.publication-book-filter');
 const ieeeButton=bookFilter.querySelector('[data-rank="venue:IEEE Trans"]');
 const bookButton=bookFilter.querySelector('[data-rank="venue:Book"]');
 const previousVenue=bookFilter.previousElementSibling;
 const memberNames=new Map();
 for(const p of papers){
  for(const a of p.author_entries||[])if(a.member_id&&!memberNames.has(a.member_id))memberNames.set(a.member_id,(p.display_authors||[]).find(b=>b.member_id===a.member_id)?.label?.replace(/[*†]+$/,'')||a.name);
 }
 const labelConfig=JSON.parse(document.querySelector('#publication-labels').textContent);
 const categories=labelConfig.categories;
 const categoryOrder=new Map(categories.map(({id},index)=>[id,index]));
 const firstIndividualYear=2017;
 const earlierYears=`before-${firstIndividualYear}`;
 const yearBucket=year=>!year?'unknown':year<firstIndividualYear?earlierYears:String(year);
 const numericYears=[...new Set(papers.map(p=>p.year).filter(Boolean))].sort((a,b)=>b-a);
 const years=[...new Set(numericYears.map(yearBucket))];
 if(papers.some(p=>!p.year))years.push('unknown');
 const rankOptions=rankButtons.map(button=>button.dataset.rank);
 const views=['year','category','ranking'];
 const defaults=()=>({view:'year',year:'all',category:'all',rank:rankOptions[0],author:'',member:''});
 let state=defaults();
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function loadState(){
  const params=new URLSearchParams(location.search);
  state=defaults();
  const view=params.get('view');
  const categoryParam=params.get('category');
  const category=Object.hasOwn(labelConfig.aliases,categoryParam)?labelConfig.aliases[categoryParam]:categoryParam;
  const yearParam=params.get('year');
  const year=/^\d{4}$/.test(yearParam)?yearBucket(Number(yearParam)):yearParam;
  const rankParam=params.get('rank');
  let rank=rankParam;
  if(!rankOptions.includes(rankParam)){
   if(['venue:MS','venue:JF'].includes(rankParam))rank='UTD24';
   else if(rankParam?.startsWith('venue:')||['CIKM','EMNLP','ICDM'].includes(rankParam))rank='other';
  }
  if(categoryOrder.has(category))state.category=category;
  if(years.includes(year))state.year=year;
  if(rankOptions.includes(rank))state.rank=rank;
  if(views.includes(view))state.view=view;
  else if(state.category!=='all')state.view='category';
  else if(rankOptions.includes(rank))state.view='ranking';
  for(const key of ['author','member'])state[key]=params.get(key)||'';
 }
 function writeState(){
  const url=new URL(location.href);
  for(const key of ['page','saved','q','view','year','category','rank','author','member'])url.searchParams.delete(key);
  if(state.view!=='year')url.searchParams.set('view',state.view);
  const filter={year:'year',category:'category',ranking:'rank'}[state.view];
  if(state[filter]!=='all')url.searchParams.set(filter,state[filter]);
  for(const key of ['author','member'])if(state[key])url.searchParams.set(key,state[key]);
  history.replaceState(null,'',url);
 }
 const sorted=ps=>[...ps].sort((a,b)=>(b.year||0)-(a.year||0)||(a.source_row??Number.MAX_SAFE_INTEGER)-(b.source_row??Number.MAX_SAFE_INTEGER));
 const primaryMatch=(p,c)=>c==='all'||p.topics.categories.includes(c);
 const authorKey=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const personMatch=p=>(!state.member||(p.member_ids||[]).includes(state.member))&&(!state.author||(p.author_entries||[]).some(a=>[a.name,a.name_en,...(a.aliases||[])].filter(Boolean).some(name=>authorKey(name)===authorKey(state.author))));
 const yearLabel=key=>{
  if(key===earlierYears)return t(`${firstIndividualYear} 年以前`,`Before ${firstIndividualYear}`);
  return key==='unknown'?t('年份待补','Year unavailable'):key;
 };
 function fitVenueFilters(){
  if(rankFilters.hidden)return;
  const gap=parseFloat(getComputedStyle(rankFilters).columnGap);
  // Compare Book on its own with the space left on the preceding button's line.
  const remaining=rankFilters.getBoundingClientRect().right-previousVenue.getBoundingClientRect().right-gap;
  const bookStartsLine=bookButton.getBoundingClientRect().width>remaining;
  ieeeButton.hidden=!bookStartsLine&&state.rank!==ieeeButton.dataset.rank&&document.activeElement!==ieeeButton;
 }
 function renderFilters(){
  const focused=topicFilters.contains(document.activeElement)?document.activeElement.dataset:null;
  const view=state.view;
  for(const button of viewSwitch.querySelectorAll('button')){
   button.setAttribute('aria-pressed',button.dataset.paperView===view);
  }
  topicFilters.hidden=view==='ranking';
  rankFilters.hidden=view!=='ranking';
  for(const button of rankButtons)button.setAttribute('aria-pressed',button.dataset.rank===state.rank);
  fitVenueFilters();
  topicFilters.classList.toggle('is-year',view==='year');
  topicFilters.classList.toggle('is-category',view==='category');
  if(view!=='ranking'){
   const type=view==='year'?'year':'category';
   topicFilters.setAttribute('aria-label',type==='year'?t('按年份筛选论文','Filter papers by year'):t('按主题筛选论文','Filter papers by category'));
   const button=(key,label)=>`<button type="button" data-${type}="${esc(key)}" aria-pressed="${key===state[type]}">${esc(label)}</button>`;
   const all=button('all',t('全部','All'));
   if(view==='year'){
    topicFilters.innerHTML=all+years.map(year=>button(year,yearLabel(year))).join('');
   }else{
    topicFilters.innerHTML=all+categories.map(({id,zh,en})=>button(id,t(zh,en))).join('');
   }
   if(focused){
    [...topicFilters.querySelectorAll('button')].find(el=>el.dataset[type]===focused[type])?.focus({preventScroll:true});
   }
  }
 }
 function clearPaperAnchor(){
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);
 }
 function render(update=true){
  const context=root.querySelector('.author-context');
  context.hidden=!state.author&&!state.member;
  const authorName=state.member?(memberNames.get(state.member)||state.member):state.author;
  context.querySelector('span').textContent=t(`${authorName} 的论文`,`Publications by ${authorName}`);
  const pool=papers.filter(personMatch);
  renderFilters();
  const selected=sorted(pool.filter(p=>{
   if(state.view==='year')return state.year==='all'||yearBucket(p.year)===state.year;
   if(state.view==='category')return primaryMatch(p,state.category);
   if(state.rank==='all')return true;
   if(state.rank==='CCF-A'||state.rank==='UTD24')return p.rank_badges.includes(state.rank);
   if(state.rank===ieeeButton.dataset.rank)return p.ieee_transactions;
   return p.venue_filter===state.rank;
  }));
  if(state.view==='category'&&state.category==='all'){
   const firstTopic=paper=>Math.min(...paper.topics.categories.map(id=>categoryOrder.get(id)));
   selected.sort((a,b)=>firstTopic(a)-firstTopic(b));
  }
  results.replaceChildren(...selected.map(p=>rows.get(p.id)));
  root.querySelector('.publication-empty').hidden=selected.length>0;
  if(update)writeState();
 }
 viewSwitch.addEventListener('click',event=>{
  const button=event.target.closest('[data-paper-view]');
  if(!button||button.dataset.paperView===state.view)return;
  clearPaperAnchor();
  state.view=button.dataset.paperView;
  render();
 });
 topicFilters.addEventListener('click',event=>{
  const button=event.target.closest('[data-category],[data-year]');
  if(!button)return;
  clearPaperAnchor();
  if(button.dataset.category)state.category=button.dataset.category;
  else state.year=button.dataset.year;
  render();
 });
 rankFilters.addEventListener('click',event=>{
  const button=event.target.closest('[data-rank]');
  if(!button||button.dataset.rank===state.rank)return;
  clearPaperAnchor();
  state.rank=button.dataset.rank;
  render();
 });
 root.querySelector('#empty-reset').addEventListener('click',()=>{
  clearPaperAnchor();
  state=defaults();
  render();
 });
 root.querySelector('[data-author-clear]').addEventListener('click',()=>{clearPaperAnchor();state.author='';state.member='';render();});

 function renderFromURL(){
  loadState();
  const anchor=location.hash.slice(1);
  render(false);
  if(anchor)requestAnimationFrame(()=>document.getElementById(anchor)?.scrollIntoView());
 }
 addEventListener('popstate',renderFromURL);
 new ResizeObserver(fitVenueFilters).observe(rankFilters);
 document.fonts.ready.then(fitVenueFilters);
 ieeeButton.addEventListener('blur',fitVenueFilters);
 viewSwitch.hidden=false;
 root.querySelector('.publication-tools').hidden=false;
 renderFromURL();
})();
