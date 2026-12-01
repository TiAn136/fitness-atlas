(function(){
"use strict";
const app=document.querySelector("#main");
const findDialog=document.querySelector("#finder"), field=document.querySelector("#q");
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyphs=[
'<circle cx="12" cy="6" r="3"/><path d="m3 13 8-3 4 3 6-2m-9-1-2 6-5 5m6-6 4 2 1 4"/>',
'<path d="M5 3v6m3-6v6m3-6v6M5 9q3 5 6 0M8 13v8m11-18q-6 5-4 10h4m0-10v18"/>',
'<path d="M5 5h14v16H5zm4-2h6v4H9zm-1 9h8m-8 4h6"/>',
'<path d="M4 20c2-5 0-11 4-15 6-1 8 0 7 3l-4 1-1 5c4-3 10-3 11 2-1 5-10 6-17 4z"/>',
'<path d="M4 13h4l2-8 4 14 3-8 2 2h2"/><path d="M3 20h18"/>',
'<path d="M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 5v15"/>'
];
const topicList=[
['动作图鉴','从器械和身体部位查动作，转动模型观察关节轨迹。','#train/actions',[['浏览动作','#train/actions'],['看单边哑铃划船','#train/action/单边哑铃划船']],'#e0eee1','#386a48'],
['饮食与食物','按训练时间阅读一天的餐序，查常见食物的营养率。','#diet/meal/1',[['一日餐序','#diet/meal/1'],['食物词典','#diet/food']],'#faf0d6','#83651f'],
['训练计划','对照健身房和居家计划，逐日查看候选动作与组数。','#train/plan',[['健身房三分化','#train/plan/21'],['居家三分化','#train/plan/24']],'#e1eaf3','#3d6690'],
['肌肉、关节与拉伸','从关节查参与肌肉，也能沿着肌肉找到动作和拉伸图。','#train/anatomy',[['解剖图谱','#train/anatomy'],['拉伸插图','#train/stretch']],'#f4e5e0','#9b5540'],
['估算工具','换算有氧消耗、比较蛋白质价格，或估算最大力量。','#diet/tools',[['打开工具','#diet/tools']],'#e9e5f4','#79619b'],
['实践问答','从食堂外卖、餐序调整到体重变化，按问题查原作者解答。','#diet/faq',[['减脂与增肌问答','#diet/faq']],'#e3edea','#427666']
];
const anchor=(label,href,cls='')=>`<a class="${cls}" href="${esc(href)}">${esc(label)}</a>`;
function home(){return `<section class="hero"><div class="hero-copy"><div class="eyeline">好人松松 · 2026 年 9 月版</div><h1>健身图解百科</h1><p>从一项动作查到它牵动的关节，从一次训练读到当天的饮食安排。</p><div class="hero-buttons">${anchor('翻阅动作图鉴','#train/actions')}${anchor('查看训练计划','#train/plan')}</div></div><a class="hero-art" href="#train/anatomy" aria-label="查看背部肌肉解剖图谱"><img src="assets/hero.webp" alt="原解剖图所示的背部肌肉及关节活动"><span>解剖图谱 · 背部肌肉</span></a></section>
<div class="section-heading"><h2>按主题翻阅</h2>${anchor('查看全部原资料','#sources')}</div><div class="topics">${topicList.map(([title,desc,url,links,bg,ink],i)=>`<article class="topic"><span class="symbol" style="--tile:${bg};--ink:${ink}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">${glyphs[i]}</svg></span><h3>${anchor(title,url)}</h3><p>${desc}</p><div class="quicklinks">${links.map(([t,h])=>anchor(t,h)).join('')}</div></article>`).join('')}</div>
<div class="section-heading"><h2>从一个问题开始</h2></div><div class="routes"><a class="route" href="#diet/meal/6"><strong>晚饭后练，练前餐和练后餐怎么排？</strong><small>减脂饮食 · 晚饭后练</small></a><a class="route" href="#train/plan/21"><strong>三分化第一天，划船动作要选几个？</strong><small>健身房三分化 · 动作与组数</small></a></div>`}
function topicOf(i){if(i===0)return '#home';if(i<=15)return '#diet/meal/'+i;if(i===16)return '#diet/tools/cardio';if(i===20)return '#diet/tools/price';if(i===25)return '#diet/tools/strength';if(i===17||i===18)return '#diet/faq/'+i;if(i===19)return '#diet/food';if(i<=24)return '#train/plan/'+i;if(i<=27)return '#train/stretch';return '#train/anatomy'}
const groups=[['目录与作者说明',0,0],['减脂饮食方案',1,8],['增肌饮食方案',9,15],['有氧、问答与食物',16,20],['训练计划与力量预测',21,25],['拉伸与解剖图谱',26,30]];
const cleanName=s=>s.replace(/^\d+\s*/,'');
function sources(){return `<h1>原资料索引</h1><p class="source-note">好人松松《健身 Excel 超级套表》2026 年 9 月版。以下按原顺序收录 31 张工作表。每项均可回到百科主题，也可核对原文、插图和公式。</p>${anchor('打开完整 Excel 工作簿','原始工作簿.xlsx','pill')}${groups.map(([t,a,b])=>`<section class="source-group"><h2>${t}</h2><div class="index-grid">${DATA.sheets.slice(a,b+1).map((s,k)=>`<a class="sourcecard" href="#src/${a+k}"><small>${a+k?'原表 '+(a+k):'原始目录'}</small><b>${esc(cleanName(s.name))}</b></a>`).join('')}</div></section>`).join('')}`}
function linkText(value){
 return String(value).split(/(https?:\/\/[a-zA-Z0-9./_?%=&:+#~-]+)/g).map(t=>/^https?:\/\//.test(t)?`<a target="_blank" rel="noopener noreferrer" href="${esc(t)}">${esc(t)}</a>`:esc(t)).join('');
}
function sourceLink(link){
 if(!link)return '';
 if(/^https?:\/\//.test(link.url))return link.url;
 const m=link.location.match(/^'?(.*?)'?!\$?[A-Z]+\$?(\d+)$/);if(!m)return '';
 const ix=DATA.sheets.findIndex(s=>s.name===m[1]);
 return ix<0?'':'#src/'+ix+'/'+m[2];
}
function rowView(r,s,i,target){return `<section id="sr-${r.n}" class="sourcerow ${r.n===target?'srchit':''}"><div class="rownum">行 ${r.n}</div><div class="cells">${r.c.map(c=>{
 const l=sourceLink(s.links.find(x=>x.a===c.a));const val=c.display??c.v;
 return `<div><small>${esc(c.a)}</small>${l?anchor(val,l):linkText(val)}${c.f?`<details><summary>公式</summary><code>${esc('='+c.f)}</code></details>`:''}</div>`}).join('')}</div></section>`}
function src(i,target){
 const s=DATA.sheets[i];if(!s)return sources();
 return `<h1>${esc(cleanName(s.name))}</h1><div class="sourcehead">${anchor('阅读对应百科主题',topicOf(i),'pill')}${anchor('全部原资料','#sources','pill')}<a class="pill" href="原始工作簿.xlsx" download>保存原工作簿</a></div><p class="muted">原表摘录按行排列。单元格位置可用于核对；含公式的数值保留工作簿缓存结果。</p>${s.images.length?`<div class="gallery">${s.images.map((im,k)=>`<a href="${esc(im.url)}" target="_blank" rel="noopener"><img src="${esc(im.url)}" alt="${esc(cleanName(s.name))}，第 ${k+1} 幅" loading="lazy">放大原图 ${k+1}</a>`).join('')}</div>`:''}<div class="section-heading"><h2>原文与数据</h2></div><input id="source-filter" type="search" class="sourcesearch" aria-label="筛选本页原文" placeholder="在这份原资料中查找"><div class="sourcerows">${s.rows.map(r=>rowView(r,s,i,target)).join('')}</div><div class="sourcefoot">${i>0?anchor('上一份原资料','#src/'+(i-1)):''}${i<30?anchor('下一份原资料','#src/'+(i+1)):''}</div>`;
}
const decode=s=>{try{return decodeURIComponent(s)}catch{return s}};
const crumb=t=>`<div class="crumb">${anchor('百科首页','#home')}<span>／</span><span>${esc(t)}</span></div>`;
let previousHash='',modelStop=null;
const scrollPositions=new Map();
const toc=document.querySelector('#reader-toc'),tocDialog=document.querySelector('#toc-dialog');
const desktop=matchMedia('(min-width: 960px)');
const tocOpen=document.createElement('button');
tocOpen.type='button';tocOpen.className='toc-open';tocOpen.textContent='目录';
tocOpen.setAttribute('aria-haspopup','dialog');tocOpen.setAttribute('aria-controls','toc-dialog');
document.querySelector('#search-open').after(tocOpen);
const chapters=[
 ['百科首页','#home',['home']],['动作图鉴','#train/actions',['train/actions','train/action','train/compare']],
 ['训练计划','#train/plan',['train/plan']],['一日餐序','#diet/meal/1',['diet/meal']],
 ['食物词典','#diet/food',['diet/food']],['解剖图谱','#train/anatomy',['train/anatomy','train/muscle','train/joint']],
 ['拉伸图册','#train/stretch',['train/stretch']],['估算工具','#diet/tools',['diet/tools']],
 ['实践问答','#diet/faq',['diet/faq']],['原资料索引','#sources',['sources','src']]
];
let sections=[],selected=-1,frame=0,clicked=null;
const chapterChildren={
 '#train/actions':[['逐帧检视','#train/action/杠铃俯身划船'],['同步动作对照','#train/compare/杠铃俯身划船~单边哑铃划船']],
 '#train/plan':DATA.sheets.slice(21,25).map((s,i)=>[cleanName(s.name),'#train/plan/'+(i+21)]),
 '#diet/meal/1':[['减脂餐序','#diet/meal/1'],['增肌餐序','#diet/meal/9']],
 '#diet/tools':[['有氧消耗','#diet/tools/cardio'],['蛋白质价格','#diet/tools/price'],['最大力量','#diet/tools/strength']],
 '#diet/faq':[['减脂问答','#diet/faq/17'],['增肌问答','#diet/faq/18']]
};
function selectSection(i){
 if(i===selected)return;
 toc.querySelector('[aria-current="location"]')?.removeAttribute('aria-current');
 toc.querySelector('[data-section="'+i+'"]')?.setAttribute('aria-current','location');
 selected=i;
}
function syncSection(){
 frame=0;
 if(!sections.length)return;
 if(clicked&&Math.abs(window.scrollY-clicked.y)<2){selectSection(clicked.i);return}
 clicked=null;
 const headerBottom=document.querySelector('.mast').getBoundingClientRect().bottom+24;
 let i=0;
 for(let j=1;j<sections.length;j++){
  if(sections[j].el.getBoundingClientRect().top>headerBottom)break;
  i=j;
 }
 if(window.scrollY>0&&innerHeight+window.scrollY>=document.documentElement.scrollHeight-2)i=sections.length-1;
 selectSection(i);
}
function queueSection(){if(!frame)frame=requestAnimationFrame(syncSection)}
function buildToc(route){
 sections=[...app.querySelectorAll('h1,h2,#motion-model,[data-toc-sub],.tr-block>h3,.dt-card>h3,.cmp-info h3:first-child,.topic>h3')].filter(el=>!el.parentElement.closest('details')&&(!el.matches('.dt-card>h3')||route==='diet/meal')).map(el=>({
  el,label:el.dataset.tocSub||(el.id==='motion-model'?'三维动作检视':el.textContent.trim()),child:el.matches('h3,[data-toc-sub]')
 })).filter(s=>s.label);
 selected=-1;clicked=null;
 const groups=[];
 for(const [i,s] of sections.entries()){
  const button='<button type="button" data-section="'+i+'">'+esc(s.label)+'</button>';
  if(s.child&&groups.length)groups.at(-1).children.push(button);
  else groups.push({button,label:s.label,children:[]});
 }
 function branch(parent,children,label,open){
  if(!children.length)return parent;
  return '<div class="toc-branch"><div class="toc-parent">'+parent+'<button class="toc-fold" type="button" aria-label="'+esc(label)+'子目录" aria-expanded="'+open+'"><span aria-hidden="true">⌄</span></button></div><div class="toc-children"'+(open?'':' hidden')+'>'+children.join('')+'</div></div>';
 }
 toc.innerHTML='<nav aria-label="本页目录"><h2>本页目录</h2><div class="toc-sections">'+groups.map(g=>branch(g.button,g.children,g.label,true)).join('')+'</div></nav>'+
 '<nav aria-label="全书目录"><h2>全书目录</h2>'+chapters.map(([name,href,routes])=>branch('<a href="'+href+'"'+(routes.includes(route)?' aria-current="page"':'')+'>'+name+'</a>',(chapterChildren[href]||[]).map(([t,h])=>anchor(t,h)),name,routes.includes(route))).join('')+'</nav>';
 queueSection();
}
tocOpen.onclick=()=>{document.querySelector('#toc-mobile-slot').append(toc);tocDialog.showModal()};
document.querySelector('#toc-close').onclick=()=>tocDialog.close();
tocDialog.addEventListener('close',()=>document.querySelector('.reader-rail').append(toc));
tocDialog.addEventListener('click',e=>{if(e.target===tocDialog)tocDialog.close()});
desktop.addEventListener('change',()=>{if(desktop.matches&&tocDialog.open)tocDialog.close();queueSection()});
window.addEventListener('scroll',queueSection,{passive:true});
window.addEventListener('resize',queueSection,{passive:true});
toc.addEventListener('click',e=>{
 const fold=e.target.closest('.toc-fold');if(fold){
  const next=fold.getAttribute('aria-expanded')!=='true';
  fold.setAttribute('aria-expanded',String(next));fold.parentElement.nextElementSibling.hidden=!next;return;
 }
 const button=e.target.closest('[data-section]');
 if(!button&&!e.target.closest('a'))return;
 if(tocDialog.open)tocDialog.close();
 if(!button)return;
 const i=Number(button.dataset.section),el=sections[i].el;
 if(el.matches('details'))el.open=true;
 el.tabIndex=-1;el.focus({preventScroll:true});
 el.scrollIntoView({block:'start',behavior:'instant'});
 clicked={i,y:window.scrollY};selectSection(i);
});
function render(){
 if(previousHash)scrollPositions.set(previousHash,window.scrollY);
 if(typeof modelStop==='function')modelStop();modelStop=null;
 const key=location.hash||'#home',[route,mention]=key.split('?at='),[type,view='',...rest]=route.slice(1).split('/'),param=decode(rest.join('/'));
 const pagerLink=document.activeElement?.closest('.action-pager a');
 const pageDirection=pagerLink?.hash===key?pagerLink.rel:null;
 let title='',body='';
 if(type==='diet'){title=({meal:'饮食与训练时段',food:'食物词典',tools:'估算工具',faq:'实践问答'})[view]||'饮食百科';body=window.renderDiet(view,param)}
 else if(type==='train'){title=({plan:'训练计划',actions:'动作图鉴',action:param,stretch:'拉伸插图',anatomy:'解剖图谱'})[view]||'训练百科';body=window.renderTraining(view,param)}
 else if(type==='src'){title='原资料摘录';body=src(Number(view),Number(param))}
 else if(type==='sources'){title='原资料索引';body=sources()}
 else body=home();
 app.innerHTML=title?crumb(title)+`<div class="content">${body}</div>`:body;
 const article=app.querySelector('.content')||app;
 window.entryLinks.enhance(article,route);
 window.entryLinks.panel(article,route);
 document.title=(title?title+' · ':'')+'健身图解百科';
 document.querySelectorAll('.bar nav a').forEach(a=>a.setAttribute('aria-current',a.hash===key?'page':'false'));
 const mount=document.querySelector('#motion-model');if(mount)modelStop=window.mountModel(mount,mount.dataset.name);
 const compare=document.querySelector('#motion-compare');if(compare)modelStop=window.mountComparison(compare);
 if(tocDialog.open)tocDialog.close();
 buildToc(type==='src'?'src':[type,view].filter(Boolean).join('/'));
 if(findDialog.open)findDialog.close();
 const filter=document.querySelector('#source-filter');if(filter)filter.addEventListener('input',()=>{const term=filter.value.trim().toLowerCase();app.querySelectorAll('.sourcerow').forEach(row=>row.style.display=row.textContent.toLowerCase().includes(term)?'':'none')});
 requestAnimationFrame(()=>{
  if(key!==(location.hash||'#home'))return;
  const target=/^mention-\d+$/.test(mention||'')?document.getElementById(mention):null;
  if(target){
   for(let el=target.parentElement;el&&el!==app;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true;
   target.classList.add('wiki-target');target.scrollIntoView({block:'center'});target.focus({preventScroll:true});
  }else if(type==='src'&&param)document.getElementById('sr-'+Number(param))?.scrollIntoView({block:'center'});
  else if(pageDirection){
   window.scrollTo(0,0);
   app.querySelector('.action-pager a[rel="'+pageDirection+'"]')?.focus({preventScroll:true});
  }else window.scrollTo(0,scrollPositions.get(key)||0);
 });
 previousHash=key;
}
let index=null;
function getIndex(){
 if(index)return index;
 const entries=topicList.flatMap(([t,d,url,links])=>[{title:t,desc:d,href:url},...links.map(([title,href])=>({title,desc:t,href}))]);
 for(const fn of [window.trainingSearch,window.dietSearch])if(typeof fn==='function')entries.push(...fn());
 for(const [i,s] of DATA.sheets.entries()){
  entries.push({title:cleanName(s.name),desc:'原资料索引',href:'#src/'+i});
  for(const r of s.rows){
   const content=r.c.map(c=>c.display??c.v).filter(v=>!/^[\s\d.HRSA①②③④⑤]+$/.test(v)).join(' · ');
   if(content.length>3)entries.push({title:cleanName(s.name)+' · 行 '+r.n,desc:content,href:'#src/'+i+'/'+r.n,archive:true});
  }
 }
 return index=entries;
}
function showResults(){
 const q=field.value.trim().toLowerCase(),words=q.split(/\s+/);
 const score=e=>words.reduce((n,w)=>n+(e.title.toLowerCase().includes(w)?4:e.desc.toLowerCase().includes(w)?1:-100),0)+(e.archive?-0.5:0);
 let found=q?getIndex().map(e=>[e,score(e)]).filter(a=>a[1]>0).sort((a,b)=>b[1]-a[1]).map(a=>a[0]):getIndex().filter(e=>!e.archive).slice(0,9);
 const seen=new Set();found=found.filter(e=>!seen.has(e.href)&&(seen.add(e.href),true));const list=found.slice(0,65);
 document.querySelector('#results').innerHTML=`<p class="results-title">${q?(found.length?'找到 '+found.length+' 项'+(found.length>65?'，显示前 65 项':''):'没有匹配内容，可试试更短的动作名或食物名。'):'常用入口'}</p>`+list.map(e=>{
 const pos=q?e.desc.toLowerCase().indexOf(words[0]):-1;const start=Math.max(0,pos-18);return `<a class="finder-result" href="${esc(e.href)}"><strong>${esc(e.title)}</strong><small>${start?'…':''}${esc(e.desc.slice(start,start+110))}</small></a>`}).join('');
}
function openSearch(){if(!findDialog.open)findDialog.showModal();field.value='';showResults();field.focus()}
document.getElementById('search-open').onclick=openSearch;
document.querySelector('.skip').onclick=e=>{e.preventDefault();app.focus();app.scrollIntoView()};
document.getElementById('search-close').onclick=()=>findDialog.close();
findDialog.addEventListener('click',e=>{if(e.target===findDialog||e.target.closest('a'))findDialog.close()});
field.addEventListener('input',showResults);
field.addEventListener('keydown',e=>{if(e.key==='Enter'){document.querySelector('#results a')?.click()}});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}});
window.addEventListener('hashchange',render);if('scrollRestoration' in history)history.scrollRestoration='manual';render();
})();
