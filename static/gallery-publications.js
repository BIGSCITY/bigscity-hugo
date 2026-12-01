(() => {
 'use strict';
 const t=(zh,en)=>document.documentElement.lang.startsWith('en')?en:zh;
 const root=document.querySelector('.publication-app');if(!root)return;
 const papers=JSON.parse(document.querySelector('#publication-data').textContent);
 const results=root.querySelector('.publication-results');
 const pager=root.querySelector('.paper-pagination');
 pager.setAttribute('aria-label',t('论文分页','Publication pages'));
 const search=root.querySelector('#paper-search');
 const topicFilters=root.querySelector('.primary-filters');
 const subtopics=root.querySelector('.chosen-secondaries');
 const yearFilter=root.querySelector('#paper-year');
 const paperById=new Map(),memberNames=new Map();
 for(const p of papers){
  paperById.set(p.id,p);
  for(const a of p.author_entries||[])if(a.member_id&&!memberNames.has(a.member_id))memberNames.set(a.member_id,(p.display_authors||[]).find(b=>b.member_id===a.member_id)?.label?.replace(/[*†]+$/,'')||a.name);
 }
 const names=[...new Set(papers.flatMap(p=>p.groups.map(g=>g.primary)))];if(papers.some(p=>!p.groups.length))names.push('uncategorized');
 const labelConfig=JSON.parse(document.querySelector('#publication-labels').textContent);
 const primaryLabels=new Map(labelConfig.rows.flatMap(row=>Object.entries(row.labels)));
 const configuredTopics=[...primaryLabels.keys()].filter(key=>names.includes(key));
 const primaryLabel=key=>primaryLabels.get(key)||(key==='uncategorized'?t('未标注分类','Uncategorized'):key);
 const secondaryLabels=labels=>[...new Set(labels.flatMap(label=>label.split(/[;；]/)).map(label=>label.trim()).filter(Boolean).map(label=>Object.hasOwn(labelConfig.secondary,label)?labelConfig.secondary[label]:label))];
 const paperTags=p=>groups(p).flatMap(g=>[primaryLabel(g.primary),...secondaryLabels(g.secondary)]);
 const years=[...new Set(papers.map(p=>p.year).filter(Boolean))].sort((a,b)=>b-a);
 const pageSize=20;
 const defaults=()=>({page:1,category:'all',year:'all',q:'',view:'category',author:'',member:''});
 let state=defaults(),timer,toastTimer;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const safe=url=>/^https?:\/\//.test(url);
 function notify(message){const el=root.querySelector('.publication-toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2500);}
 const filterKeys=Object.keys(defaults());
 function loadState(){
  const params=new URLSearchParams(location.search);
  state=defaults();
  const page=Number(params.get('page'));
  if(Number.isSafeInteger(page)&&page>0)state.page=page;
  const category=params.get('category');
  const year=params.get('year');
  if(names.includes(category))state.category=category;
  if([...years.map(String),'unknown'].includes(year))state.year=year;
  if(params.get('view')==='year')state.view='year';
  for(const key of ['q','author','member'])state[key]=params.get(key)||'';
 }
 function pageURL(page){
  const url=new URL(location.href);
  for(const key of ['saved',...filterKeys])url.searchParams.delete(key);
  const initial=defaults();
  const next={...state,page};
  for(const key of filterKeys)if(next[key]!==initial[key])url.searchParams.set(key,next[key]);
  return url;
 }
 const groups=p=>p.groups.length?p.groups:[{primary:'uncategorized',secondary:[]}];
 const sorted=ps=>[...ps].sort((a,b)=>(b.year||0)-(a.year||0)||(a.source_row??Number.MAX_SAFE_INTEGER)-(b.source_row??Number.MAX_SAFE_INTEGER));
 const primaryMatch=(p,c)=>c==='all'||groups(p).some(g=>g.primary===c);
 const authorKey=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const personMatch=p=>(!state.member||(p.member_ids||[]).includes(state.member))&&(!state.author||(p.author_entries||[]).some(a=>[a.name,...(a.aliases||[])].some(name=>authorKey(name)===authorKey(state.author))));
 const featuredAuthorKeys=new Set(['王静远','王静远老师','王静远教授','jingyuanwang','wangjingyuan']);
 const featuredAuthor=a=>a.member_id?a.member_id==='jingyuan-wang':[a.name,a.label].some(value=>featuredAuthorKeys.has(String(value||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')));
 function authorMarkup(p){return (p.display_authors||[]).map(a=>`<a class="publication-author${a.member_id?' linked-member':''}${featuredAuthor(a)?' author-featured':''}" href="${esc(a.url)}" ${a.member_id?`data-member-id="${esc(a.member_id)}"`:''} title="${esc(a.label)} · ${a.url.includes('/members/')?t('成员介绍','Member profile'):t('相关论文','Related papers')}">${esc(a.label)}</a>`).join('<span class="author-comma">, </span>')||esc(p.authors);}

 const option=(value,label)=>`<option value="${esc(value)}">${esc(label)}</option>`;
 const topics=['all',...new Set([...configuredTopics,...names])];
 const topicButtons=topics.map(key=>{
  const button=document.createElement('button');
  const count=document.createElement('span');
  button.type='button';
  button.dataset.category=key;
  const label=key==='all'?t('全部','All'):primaryLabel(key);
  button.append(label+' ',count);
  topicFilters.append(button);
  return {key,button,count};
 });
 function updateTopics(pool,selected){
  const counts=new Map([['all',pool.length]]);
  for(const paper of pool){
   for(const key of new Set(groups(paper).map(group=>group.primary))){
    counts.set(key,(counts.get(key)||0)+1);
   }
  }
  for(const {key,button,count} of topicButtons){
   button.setAttribute('aria-pressed',key===state.category);
   count.textContent=counts.get(key)||0;
  }
  const labels=state.category==='all'?[]:secondaryLabels(selected.flatMap(p=>
   groups(p).filter(group=>group.primary===state.category).flatMap(group=>group.secondary)
  ));
  subtopics.hidden=labels.length===0;
  subtopics.innerHTML=labels.map(label=>`<span>${esc(label)}</span>`).join('');
 }
 yearFilter.innerHTML=option('all',t('全部年份','All years'))
  +years.map(year=>option(year,year)).join('')
  +(papers.some(p=>!p.year)?option('unknown',t('年份待补','Year unavailable')):'');
 function clearPaperAnchor(){
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);
 }
 function pagerLink(label,page,enabled){
  if(!enabled)return `<span aria-disabled="true">${label}</span>`;
  const url=pageURL(page);
  url.hash=results.id;
  return `<a href="${esc(url.pathname+url.search+url.hash)}" data-paper-page="${page}">${label}</a>`;
 }
 function renderPager(total){
  pager.hidden=total<=1;
  if(pager.hidden){pager.innerHTML='';return;}
  const {page}=state;
  const pages=Array.from({length:total},(_,i)=>option(i+1,t(`第 ${i+1} / ${total} 页`,`Page ${i+1} of ${total}`))).join('');
  pager.innerHTML=`${pagerLink(t('上一页','Previous'),page-1,page>1)}
   <select aria-label="${t('选择论文页码','Choose a page')}">${pages}</select>
   ${pagerLink(t('下一页','Next'),page+1,page<total)}`;
  pager.querySelector('select').value=page;
 }
 function goToPage(page){
  clearTimeout(timer);
  const url=pageURL(page);
  url.hash=results.id;
  history.pushState(null,'',url);
  state.page=page;
  render(false);
  results.focus({preventScroll:true});
  results.scrollIntoView();
 }
 pager.addEventListener('change',event=>goToPage(Number(event.target.value)));
 pager.addEventListener('click',event=>{
  const link=event.target.closest('[data-paper-page]');
  if(!link||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  goToPage(Number(link.dataset.paperPage));
 });
 const rankBadges=p=>(p.rank_badges||[]).map(rank=>`<span class="paper-chip chip-rank">${esc(rank)}</span>`).join('');
 const acceptanceBadge=p=>p.status==='accepted'
  ? `<span class="paper-chip chip-venue">${t('已录用','Accepted')}</span>`
  : '';
 function row(p){
  const id=p.id;
  const links=[...p.links.pdf.map(u=>[t('论文文件','PDF'),u]),...p.links.code.map(u=>[t("代码/资料","Code or materials"),u]),...p.links.posts.map((u,i)=>[p.links.posts.length>1?t("推文 ","Article ")+(i+1):t("推文解读","Article"),u])].filter(x=>safe(x[1]));
  const labels=groups(p).map(g=>`<span class="taxonomy-pair"><span class="paper-chip chip-primary">${esc(primaryLabel(g.primary))}</span>${secondaryLabels(g.secondary).map(name=>`<span class="paper-chip chip-secondary">${esc(name)}</span>`).join('')}</span>`).join('');
  return `<article class="publication-row spotlight-surface" id="${id}"><div><h3>${esc(p.display_title)}</h3><p class="authors">${authorMarkup(p)}</p><div class="paper-highlights" aria-label="${t('论文分类及会议','Publication categories and venue')}">${labels}<span class="paper-chip chip-venue venue-short" title="${esc(p.display_venue_full)}">${esc(p.display_venue)}</span>${rankBadges(p)}${acceptanceBadge(p)}</div><div class="paper-actions-v2">${links.map(([label,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener">${label} </a>`).join('')}<button data-cite="${p.id}">${t('复制引用','Copy citation')}</button></div><button type="button" class="paper-detail-trigger" data-paper-detail="${p.id}" aria-haspopup="dialog">${t('详细信息','Details')}</button></div></article>`;

 }
 function render(update=true,anchor=''){
  search.value=state.q;
  yearFilter.value=state.year;
  const context=root.querySelector('.author-context');
  context.hidden=!state.author&&!state.member;
  const personName=memberNames.get(state.member);
  const authorName=state.member?(personName||state.member):state.author;
  context.querySelector('span').textContent=t(`${authorName} 的论文`,`Publications by ${authorName}`);

  const query=state.q.trim().toLowerCase();
  const matchesQuery=p=>!query||[p.title,p.display_title,p.authors,p.venue,p.display_venue,p.venue_full,p.doi,p.tags_raw,...(p.rank_badges||[]),...paperTags(p)].join(' ').toLowerCase().includes(query);
  const pool=papers.filter(p=>personMatch(p)&&(state.year==='all'||state.year==='unknown'&&!p.year||String(p.year)===state.year)&&matchesQuery(p));
  const selected=sorted(pool.filter(p=>primaryMatch(p,state.category)));
  updateTopics(pool,selected);
  // Keep the existing browse order while displaying one continuous list.
  const ordered=state.view==='year'||state.category!=='all'
   ? selected
   : names.flatMap(name=>selected.filter(p=>groups(p)[0].primary===name));
  const count=ordered.length;
  const totalPages=Math.max(1,Math.ceil(count/pageSize));
  const anchorIndex=anchor?ordered.findIndex(p=>p.id===anchor):-1;
  if(anchorIndex>=0)state.page=Math.floor(anchorIndex/pageSize)+1;
  state.page=Math.min(state.page,totalPages);
  const offset=(state.page-1)*pageSize;
  root.querySelector('.publication-status').textContent=t(
   `共 ${count} 篇论文`,
   `${count} ${count===1?'publication':'publications'}`
  );
  results.innerHTML=ordered.slice(offset,offset+pageSize).map(row).join('');
  root.querySelector('.publication-empty').hidden=count>0;
  renderPager(totalPages);
  if(update||anchorIndex>=0)history.replaceState(null,'',pageURL(state.page));
 }
 const detailDialog=root.querySelector('.paper-detail-dialog');let detailOpener=null;
 function openPaperDetail(p,opener){
  detailOpener=opener;detailDialog.dataset.paperId=p.id;
  detailDialog.querySelector('#paper-detail-title').textContent=p.display_title;
  const resources=[...p.links.pdf.map(url=>[t("论文文件","Paper PDF"),url]),...p.links.code.map(url=>[t("代码 / 资料","Code or materials"),url]),...p.links.posts.map((url,i)=>[p.links.posts.length>1?t("推文解读 ","Article ")+(i+1):t("推文解读","Article"),url])].filter(([,url])=>safe(url));
  detailDialog.querySelector('.paper-detail-body').innerHTML=`<p class="detail-authors">${authorMarkup(p)}</p><div class="detail-badges"><span class="paper-chip chip-venue" title="${esc(p.display_venue_full)}">${esc(p.display_venue)}</span>${rankBadges(p)}${acceptanceBadge(p)}</div><dl class="paper-metadata"><div><dt>${t('会议 / 期刊','Conference or journal')}</dt><dd>${esc(p.display_venue_full||t('待补充','Not available'))}</dd></div>${p.year?`<div><dt>${t('年份','Year')}</dt><dd>${p.year}</dd></div>`:''}${p.doi?`<div><dt>DOI</dt><dd>${esc(p.doi)}</dd></div>`:''}${p.display_rank?`<div><dt>${t('分级','Classification')}</dt><dd>${esc(p.display_rank)}</dd></div>`:''}</dl><section class="detail-taxonomy"><h3>${t('研究方向','Research areas')}</h3>${groups(p).map(g=>`<div class="taxonomy-pair"><span class="paper-chip chip-primary">${esc(primaryLabel(g.primary))}</span>${secondaryLabels(g.secondary).map(x=>`<span class="paper-chip chip-secondary">${esc(x)}</span>`).join('')}</div>`).join('')}</section>${resources.length?`<section class="detail-resources"><h3>${t('论文与资料','Papers and materials')}</h3>${resources.map(([label,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`).join('')}</section>`:''}<div class="paper-actions-v2 detail-paper-actions"><button data-cite="${p.id}">${t('复制引用','Copy citation')}</button></div>`;
  detailDialog.showModal();
 }
 detailDialog.querySelector('[data-paper-detail-close]').addEventListener('click',()=>detailDialog.close());
 detailDialog.addEventListener('close',()=>{const target=detailOpener?.isConnected?detailOpener:root.querySelector(`[data-paper-detail="${detailDialog.dataset.paperId}"]`);target?.focus({preventScroll:true});});
 detailDialog.addEventListener('click',event=>{if(event.target!==detailDialog)return;const r=detailDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)detailDialog.close();});
 async function copy(text){try{await navigator.clipboard.writeText(text);notify(t("已复制","Copied"));}catch{const dialog=root.querySelector('.citation-dialog');dialog.querySelector('textarea').value=text;dialog.showModal();dialog.querySelector('textarea').select();}}
 function changeFilter(key,value){
  clearPaperAnchor();
  clearTimeout(timer);
  state.q=search.value;
  state[key]=value;
  state.page=1;
  state.view='category';
  render();
 }
 topicFilters.addEventListener('click',event=>{
  const button=event.target.closest('[data-category]');
  if(button)changeFilter('category',button.dataset.category);
 });
 yearFilter.addEventListener('change',()=>changeFilter('year',yearFilter.value));
 search.addEventListener('input',()=>{
  clearPaperAnchor();
  state.q=search.value;
  state.page=1;
  clearTimeout(timer);
  timer=setTimeout(render,180);
 });
 const reset=()=>{clearPaperAnchor();clearTimeout(timer);state=defaults();render();};
root.querySelector('#empty-reset').addEventListener('click',reset);
 root.addEventListener('click',e=>{
  const trigger=e.target.closest('[data-paper-detail]');if(trigger){const p=paperById.get(trigger.dataset.paperDetail);if(p)openPaperDetail(p,trigger);}
  const cite=e.target.closest('[data-cite]');if(cite){const p=paperById.get(cite.dataset.cite);const citation=[p.authors&&`${p.authors}.`,`${p.title}.`,p.venue_full,p.doi&&`https://doi.org/${p.doi}`].filter(Boolean).join(' ');copy(citation);}
 });
 root.querySelector('[data-author-clear]').addEventListener('click',()=>{clearPaperAnchor();clearTimeout(timer);state.author='';state.member='';state.page=1;render();});
 root.querySelector('[data-close]').addEventListener('click',()=>root.querySelector('.citation-dialog').close());
 document.querySelector('[data-publication-search]')?.addEventListener('click',()=>search.focus());

 function renderFromURL(){
  clearTimeout(timer);
  loadState();
  const anchor=location.hash.slice(1);
  render(false,anchor);
  if(anchor)requestAnimationFrame(()=>document.getElementById(anchor)?.scrollIntoView());
 }
 addEventListener('popstate',renderFromURL);
 root.querySelector('.publication-tools').hidden=false;
 renderFromURL();
})();
