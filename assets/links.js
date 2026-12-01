(function(){
'use strict';
const escape=v=>String(v).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
function key(url){
 let r=url.split('?at=')[0];try{r=decodeURIComponent(r)}catch{}
 if(r.startsWith('#src/'))return r.split('/').slice(0,2).join('/');
 if(/^#train\/plan\/\d+$/.test(r))return r+'~1';
 return ({'#diet/meal':'#diet/meal/1','#diet/tools':'#diet/tools/cardio','#diet/faq':'#diet/faq/17'})[r]||r;
}
const encode=r=>r.split('/').map((s,i)=>i?encodeURIComponent(s):s).join('/');
const entries=[...trainingSearch(),...dietSearch()];
const known=new Map(entries.map(e=>[key(e.href),e.title]));
const terms=new Map();
const ambiguous=new Set();
for(const e of entries){
 if(!/^#(?:train\/(?:action|joint|muscle)|diet\/food)\//.test(e.href)||e.title.length<2)continue;
 if(terms.has(e.title)&&terms.get(e.title)!==key(e.href))ambiguous.add(e.title);
 else terms.set(e.title,key(e.href));
}
for(const t of ambiguous)terms.delete(t);
const rx=new RegExp([...terms.keys()].sort((a,b)=>b.length-a.length).map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');
function enhance(root,route){
 const current=key(route),seen=new Set();
 if(!route.startsWith('#src/'))for(const paragraph of root.querySelectorAll('p')){
  if(paragraph.closest('a,nav,.crumb,.tr-meta,.dt-meta'))continue;
  const walker=document.createTreeWalker(paragraph,NodeFilter.SHOW_TEXT),nodes=[];
  while(walker.nextNode())if(!walker.currentNode.parentElement.closest('a,button,code,script,style'))nodes.push(walker.currentNode);
  for(const node of nodes){
   const value=node.data,frag=document.createDocumentFragment();let pos=0;
   for(const match of value.matchAll(rx)){
    const target=terms.get(match[0]);if(target===current||seen.has(target))continue;
    const a=document.createElement('a');a.className='wiki-mention';a.href=encode(target);a.textContent=match[0];frag.append(value.slice(pos,match.index),a);
    pos=match.index+match[0].length;seen.add(target);
   }
   if(pos){frag.append(value.slice(pos));node.replaceWith(frag)}
  }
 }
 let section='',sub='',ordinal=0;
 const links=new Map();
 for(const el of root.querySelectorAll('h2,h3,a[href^="#"]')){
  if(el.matches('h2')){section=el.textContent.trim();sub='';continue}
  if(el.matches('h3')){sub=el.textContent.trim();continue}
  if(el.closest('nav,.crumb,.sourcefoot,.sourcehead,.dt-nav,.dt-controls'))continue;
  const url=el.getAttribute('href'),target=key(url);
  if(current===target||target.includes('/compare/')||target==='#main')continue;
  const at='mention-'+(++ordinal);el.id=at;
  if(!links.has(target))links.set(target,{target,url,at,context:(sub||section||el.closest('details')?.querySelector('summary')?.textContent||'正文').slice(0,65)});
 }
 return [...links.values()];
}
const group=k=>k.startsWith('#src/')?'原资料':({'train/action':'训练动作','train/plan':'训练计划','train/joint':'关节活动','train/muscle':'肌肉','train/stretch':'拉伸','diet/meal':'一日餐序','diet/faq':'实践问答','diet/tools':'估算工具','diet/food':'食物'})[k.slice(1).split('/').slice(0,2).join('/')]||'栏目';
const graph=window.BOOK_LINKS||[],byRoute=new Map(graph.map((p,i)=>[p[0],i])),incoming=graph.map(()=>[]);
graph.forEach((p,i)=>{for(const [dest,at,context] of p[2])incoming[dest].push([i,at,context])});
const storage='fitness-encyclopedia.personal-links.v1';
function loadPairs(){try{const a=JSON.parse(localStorage.getItem(storage)||'[]');return Array.isArray(a)?a.filter(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(r=>byRoute.has(r))):[]}catch{return []}}
function panel(root,route){
 const current=key(route),id=byRoute.get(current);if(id===undefined)return;
 const page=graph[id],box=document.createElement('section');box.className='wiki-panel';box.innerHTML='<h2>词条双链</h2><div class="wiki-switch"></div><div class="wiki-results"></div><details class="wiki-personal"><summary>我的关联</summary><div class="wiki-saved"></div><label>关联另一条词条<input type="search" placeholder="输入动作、食物或其他词条名" autocomplete="off"></label><div class="wiki-matches"></div><p role="status"></p></details>';root.append(box);
 let mode=incoming[id].length?'in':'out';
 const tabs=box.querySelector('.wiki-switch'),results=box.querySelector('.wiki-results');
 function show(){
  tabs.innerHTML=[['in','引用本页',incoming[id].length],['out','本页引用',page[2].length]].map(([k,l,n])=>`<button type="button" data-mode="${k}" aria-pressed="${k===mode}">${l} <b>${n}</b></button>`).join('');
  const buckets=new Map();
  for(const [index,at,context,direct] of mode==='in'?incoming[id]:page[2]){
   const [r,title]=graph[index],g=group(r),url=mode==='in'?encode(r)+'?at='+at:(direct||encode(r));
   if(!buckets.has(g))buckets.set(g,[]);buckets.get(g).push(`<a href="${escape(url)}"><strong>${escape(title)}</strong><small>${escape(context)}</small></a>`);
  }
  results.innerHTML=[...buckets].map(([g,rows],i)=>`<details ${rows.length<=8||(!i&&buckets.size===1&&rows.length<=16)?'open':''}><summary>${g} · ${rows.length}</summary><div class="wiki-items">${rows.join('')}</div></details>`).join('')||`<p>暂无${mode==='in'?'引用本页的词条':'指向其他词条的正文链接'}。</p>`;
 }
 tabs.onclick=e=>{const button=e.target.closest('button');if(button){mode=button.dataset.mode;show()}};
 const saved=box.querySelector('.wiki-saved'),field=box.querySelector('input'),matches=box.querySelector('.wiki-matches'),status=box.querySelector('[role=status]');
 function mine(){return loadPairs().filter(p=>p.includes(current)).map(p=>p.find(r=>r!==current))}
 function listSaved(){
  const links=mine();box.querySelector('.wiki-personal summary').textContent='我的关联 · '+links.length;
  saved.innerHTML=links.map(r=>`<div><a href="${escape(encode(r))}">${escape(graph[byRoute.get(r)][1])}</a><button type="button" data-remove="${byRoute.get(r)}" aria-label="移除与${escape(graph[byRoute.get(r)][1])}的关联">移除</button></div>`).join('');
 }
 function suggest(){
  const query=field.value.trim().toLowerCase(),existing=new Set(mine());
  const hits=query?graph.map(([r,t],i)=>({r,t,i})).filter(x=>x.r!==current&&!existing.has(x.r)&&x.t.toLowerCase().includes(query)).sort((a,b)=>a.t.length-b.t.length).slice(0,10):[];
  matches.innerHTML=hits.map(x=>`<button type="button" data-add="${x.i}">${escape(x.t)} <small>${group(x.r)}</small></button>`).join('');
  if(query&&!hits.length)matches.textContent='没有可添加的匹配词条。';
 }
 box.addEventListener('click',e=>{
  const button=e.target.closest('[data-add],[data-remove]');if(!button)return;
  const add=button.hasAttribute('data-add'),other=graph[+(add?button.dataset.add:button.dataset.remove)][0],pairs=loadPairs().filter(pair=>!(pair.includes(current)&&pair.includes(other)));
  if(add)pairs.push([current,other].sort());
  try{localStorage.setItem(storage,JSON.stringify(pairs));field.value='';listSaved();suggest();status.textContent=add?'已添加，两端均可查看。':'已移除关联。'}catch{status.textContent='当前浏览器未允许本地保存。'}
 });
 field.addEventListener('input',suggest);listSaved();show();
}
window.entryLinks={enhance,panel,key,known};
})();
