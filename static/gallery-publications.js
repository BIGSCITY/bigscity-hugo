(() => {
 'use strict';
 const english=document.documentElement.lang.startsWith('en');
 const t=(zh,en)=>english?en:zh;
 const root=document.querySelector('.publication-app');if(!root)return;
 const papers=JSON.parse(document.querySelector('#publication-data').textContent);
 const results=root.querySelector('.publication-results');
 const viewSwitch=root.querySelector('.view-switch');
 const topicFilters=root.querySelector('.primary-filters');
 const subtopics=root.querySelector('.chosen-secondaries');
 const rankFilters=root.querySelector('.publication-rank-filter');
 const rankButtons=[...rankFilters.querySelectorAll('[data-rank]')];
 const paperById=new Map(),memberNames=new Map();
 for(const p of papers){
  paperById.set(p.id,p);
  for(const a of p.author_entries||[])if(a.member_id&&!memberNames.has(a.member_id))memberNames.set(a.member_id,(p.display_authors||[]).find(b=>b.member_id===a.member_id)?.label?.replace(/[*†]+$/,'')||a.name);
 }
 const labelConfig=JSON.parse(document.querySelector('#publication-labels').textContent);
 const categoryRows=labelConfig.rows.map(row=>({...row,title:t(row.title,row.title_en),labels:t(row.labels,row.labels_en)}));
 const primaryLabels=new Map(categoryRows.flatMap(row=>Object.entries(row.labels)));
 const primaryLabel=key=>primaryLabels.get(key)||key;
 const secondaryLabels=labels=>[...new Set(labels.flatMap(label=>label.split(/[;；]/)).map(label=>label.trim()).filter(Boolean).map(label=>Object.hasOwn(labelConfig.secondary,label)?labelConfig.secondary[label]:label))];
 const years=[...new Set(papers.map(p=>p.year).filter(Boolean))].sort((a,b)=>b-a).map(String);
 if(papers.some(p=>!p.year))years.push('unknown');
 const rankOptions=rankButtons.map(button=>button.dataset.rank);
 const views=['year','category','ranking'];
 const defaults=()=>({view:'year',year:'all',category:'all',rank:rankOptions[0],author:'',member:''});
 let state=defaults(),toastTimer;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const safe=url=>/^https?:\/\//.test(url);
 function notify(message){const el=root.querySelector('.publication-toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2500);}
 function loadState(){
  const params=new URLSearchParams(location.search);
  state=defaults();
  const view=params.get('view');
  const category=params.get('category');
  const year=params.get('year');
  const rank=params.get('rank');
  if(primaryLabels.has(category)||category==='uncategorized')state.category=category;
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
 const groups=p=>p.groups.length?p.groups:[{primary:'uncategorized',secondary:[]}];
 const sorted=ps=>[...ps].sort((a,b)=>(b.year||0)-(a.year||0)||(a.source_row??Number.MAX_SAFE_INTEGER)-(b.source_row??Number.MAX_SAFE_INTEGER));
 const primaryMatch=(p,c)=>c==='all'||groups(p).some(g=>g.primary===c);
 const authorKey=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const personMatch=p=>(!state.member||(p.member_ids||[]).includes(state.member))&&(!state.author||(p.author_entries||[]).some(a=>[a.name,...(a.aliases||[])].some(name=>authorKey(name)===authorKey(state.author))));
 const featuredAuthorKeys=new Set(['王静远','王静远老师','王静远教授','jingyuanwang','wangjingyuan']);
 const featuredAuthor=a=>a.member_id?a.member_id==='jingyuan-wang':[a.name,a.label].some(value=>featuredAuthorKeys.has(String(value||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')));
 function authorMarkup(p){return (p.display_authors||[]).map(a=>`<a class="publication-author${a.member_id?' linked-member':''}${featuredAuthor(a)?' author-featured':''}" href="${esc(a.url)}" ${a.member_id?`data-member-id="${esc(a.member_id)}"`:''} title="${esc(a.label)} · ${a.url.includes('/members/')?t('成员介绍','Member profile'):t('相关论文','Related papers')}">${esc(a.label)}</a>`).join('<span class="author-comma">, </span>')||esc(p.authors);}

 const yearOf=p=>String(p.year||'unknown');
 const rankingOf=p=>p.rank_badges||[];
 const yearLabel=key=>key==='unknown'?t('年份待补','Year unavailable'):key;
 const topicCounts=pool=>{
  const counts=new Map();
  for(const paper of pool){
   for(const key of new Set(groups(paper).map(group=>group.primary))){
    counts.set(key,(counts.get(key)||0)+1);
   }
  }
  return counts;
 };
 const byCount=counts=>(a,b)=>(counts.get(b)||0)-(counts.get(a)||0);
 function renderFilters(pool,counts){
  const focused=topicFilters.contains(document.activeElement)?document.activeElement.dataset:null;
  const view=state.view;
  for(const button of viewSwitch.querySelectorAll('button')){
   button.setAttribute('aria-pressed',button.dataset.paperView===view);
  }
  topicFilters.hidden=view==='ranking';
  rankFilters.hidden=view!=='ranking';
  for(const button of rankButtons)button.setAttribute('aria-pressed',button.dataset.rank===state.rank);
  topicFilters.classList.toggle('is-year',view==='year');
  if(view!=='ranking'){
   const type=view==='year'?'year':'category';
   topicFilters.setAttribute('aria-label',type==='year'?t('按年份筛选论文','Filter papers by year'):t('按主题筛选论文','Filter papers by category'));
   const button=(key,label)=>`<button type="button" data-${type}="${esc(key)}" aria-pressed="${key===state[type]}">${esc(label)}</button>`;
   const all=button('all',t('全部','All'));
   if(view==='year'){
    topicFilters.innerHTML=all+years.map(year=>button(year,yearLabel(year))).join('');
   }else{
    topicFilters.innerHTML=`<div class="publication-filter-options">${all}</div>`
     +categoryRows.map(row=>{
      const keys=Object.keys(row.labels).filter(key=>counts.has(key)).sort(byCount(counts));
      if(!keys.length)return '';
      return `<div class="publication-filter-row" role="group" aria-label="${esc(row.title)}"><span class="publication-filter-name" aria-hidden="true">${esc(row.title)}</span><div class="publication-filter-options">${keys.map(key=>button(key,primaryLabel(key))).join('')}</div></div>`;
     }).join('');
   }
   if(focused){
    [...topicFilters.querySelectorAll('button')].find(el=>el.dataset[type]===focused[type])?.focus({preventScroll:true});
   }
  }
  const labels=view==='category'&&state.category!=='all'?secondaryLabels(pool.flatMap(p=>
   groups(p).filter(group=>group.primary===state.category).flatMap(group=>group.secondary)
  )):[];
  subtopics.hidden=labels.length===0;
  subtopics.innerHTML=labels.map(label=>`<span>${esc(label)}</span>`).join('');
 }
 function clearPaperAnchor(){
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);
 }
 function topicBadges(p){
  return p.groups.map(group=>
   `<span class="taxonomy-pair"><span class="paper-chip chip-primary">${esc(primaryLabel(group.primary))}</span>${secondaryLabels(group.secondary).map(label=>`<span class="paper-chip chip-secondary">${esc(label)}</span>`).join('')}</span>`
  ).join('');
 }
 const rankBadges=p=>(p.rank_badges||[]).map(rank=>`<span class="paper-chip chip-rank">${esc(rank)}</span>`).join('');
 function row(p){
  const id=p.id;
  const links=[...p.links.pdf.map(u=>['PDF',u]),...p.links.code.map(u=>[t("代码/资料","Code or materials"),u]),...p.links.posts.map((u,i)=>[p.links.posts.length>1?t("推文 ","Article ")+(i+1):t("推文解读","Article"),u])].filter(x=>safe(x[1]));
  return `<article class="publication-row spotlight-surface" id="${id}"><div><h3>${esc(p.display_title)}</h3><p class="authors">${authorMarkup(p)}</p><div class="paper-highlights" aria-label="${t('论文分类及会议','Publication categories and venue')}">${topicBadges(p)}<span class="paper-chip chip-venue venue-short" title="${esc(p.display_venue_full)}">${esc(p.display_venue)}</span>${rankBadges(p)}</div><div class="paper-actions-v2">${links.map(([label,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener">${label} </a>`).join('')}<button data-cite="${p.id}">${t('复制引用','Copy citation')}</button></div><button type="button" class="paper-detail-trigger" data-paper-detail="${p.id}" aria-haspopup="dialog">${t('详细信息','Details')}</button></div></article>`;

 }
 function render(update=true){
  const context=root.querySelector('.author-context');
  context.hidden=!state.author&&!state.member;
  const authorName=state.member?(memberNames.get(state.member)||state.member):state.author;
  context.querySelector('span').textContent=t(`${authorName} 的论文`,`Publications by ${authorName}`);
  const pool=papers.filter(personMatch);
  const counts=topicCounts(pool);
  renderFilters(pool,counts);
  const selected=sorted(pool.filter(p=>{
   if(state.view==='year')return state.year==='all'||yearOf(p)===state.year;
   if(state.view==='category')return primaryMatch(p,state.category);
   return rankingOf(p).includes(state.rank);
  }));
  if(state.view==='category'){
   const grouped=new Map();
   for(const paper of selected){
    const key=state.category==='all'?groups(paper)[0].primary:state.category;
    if(!grouped.has(key))grouped.set(key,[]);
    grouped.get(key).push(paper);
   }
   const headings=[...grouped.keys()].sort((a,b)=>
    (a==='uncategorized')-(b==='uncategorized')||byCount(counts)(a,b)
   );
   results.innerHTML=headings.map(key=>{
    const title=key==='uncategorized'?'':`<div class="primary-heading"><h2>${esc(primaryLabel(key))}</h2></div>`;
    return `<section class="primary-section">${title}${grouped.get(key).map(row).join('')}</section>`;
   }).join('');
  }else{
   results.innerHTML=selected.map(row).join('');
  }
  root.querySelector('.publication-empty').hidden=selected.length>0;
  if(update)writeState();
 }
 const detailDialog=root.querySelector('.paper-detail-dialog');let detailOpener=null;
 function openPaperDetail(p,opener){
  detailOpener=opener;detailDialog.dataset.paperId=p.id;
  detailDialog.querySelector('#paper-detail-title').textContent=p.display_title;
  const resources=[...p.links.pdf.map(url=>[t("论文文件","Paper PDF"),url]),...p.links.code.map(url=>[t("代码 / 资料","Code or materials"),url]),...p.links.posts.map((url,i)=>[p.links.posts.length>1?t("推文解读 ","Article ")+(i+1):t("推文解读","Article"),url])].filter(([,url])=>safe(url));
  detailDialog.querySelector('.paper-detail-body').innerHTML=`<p class="detail-authors">${authorMarkup(p)}</p><div class="detail-badges"><span class="paper-chip chip-venue" title="${esc(p.display_venue_full)}">${esc(p.display_venue)}</span>${rankBadges(p)}</div><dl class="paper-metadata"><div><dt>${t('会议 / 期刊','Conference or journal')}</dt><dd>${esc(p.display_venue_full||t('待补充','Not available'))}</dd></div>${p.year?`<div><dt>${t('年份','Year')}</dt><dd>${p.year}</dd></div>`:''}${p.doi?`<div><dt>DOI</dt><dd>${esc(p.doi)}</dd></div>`:''}${p.display_rank?`<div><dt>${t('分级','Classification')}</dt><dd>${esc(p.display_rank)}</dd></div>`:''}</dl>${p.groups.length?`<section class="detail-taxonomy"><h3>${t('研究方向','Research areas')}</h3>${topicBadges(p)}</section>`:''}${resources.length?`<section class="detail-resources"><h3>${t('论文与资料','Papers and materials')}</h3>${resources.map(([label,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`).join('')}</section>`:''}<div class="paper-actions-v2 detail-paper-actions"><button data-cite="${p.id}">${t('复制引用','Copy citation')}</button></div>`;
  detailDialog.showModal();
 }
 detailDialog.querySelector('[data-paper-detail-close]').addEventListener('click',()=>detailDialog.close());
 detailDialog.addEventListener('close',()=>{const target=detailOpener?.isConnected?detailOpener:root.querySelector(`[data-paper-detail="${detailDialog.dataset.paperId}"]`);target?.focus({preventScroll:true});});
 detailDialog.addEventListener('click',event=>{if(event.target!==detailDialog)return;const r=detailDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)detailDialog.close();});
 async function copy(text){try{await navigator.clipboard.writeText(text);notify(t("已复制","Copied"));}catch{const dialog=root.querySelector('.citation-dialog');dialog.querySelector('textarea').value=text;dialog.showModal();dialog.querySelector('textarea').select();}}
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
 root.addEventListener('click',e=>{
  const trigger=e.target.closest('[data-paper-detail]');if(trigger){const p=paperById.get(trigger.dataset.paperDetail);if(p)openPaperDetail(p,trigger);}
  const cite=e.target.closest('[data-cite]');if(cite){const p=paperById.get(cite.dataset.cite);const citation=[p.authors&&`${p.authors}.`,`${p.title}.`,p.venue_full,p.doi&&`https://doi.org/${p.doi}`].filter(Boolean).join(' ');copy(citation);}
 });
 root.querySelector('[data-author-clear]').addEventListener('click',()=>{clearPaperAnchor();state.author='';state.member='';render();});
 root.querySelector('[data-close]').addEventListener('click',()=>root.querySelector('.citation-dialog').close());

 function renderFromURL(){
  loadState();
  const anchor=location.hash.slice(1);
  render(false);
  if(anchor)requestAnimationFrame(()=>document.getElementById(anchor)?.scrollIntoView());
 }
 addEventListener('popstate',renderFromURL);
 viewSwitch.hidden=false;
 root.querySelector('.publication-tools').hidden=false;
 renderFromURL();
})();
