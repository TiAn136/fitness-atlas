(() => {
"use strict";
const safe = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const href = (view, param) => "#train/" + view + (param === undefined ? "" : "/" + encodeURIComponent(param));
const a = (url, label, cls="") => '<a class="'+cls+'" href="'+safe(url)+'">'+safe(label)+'</a>';
const chip = (url,label) => a(url,label,"tr-chip");
const list = values => [...new Set(values.filter(Boolean))];
const untail = value => value.replace(/\d+$/, "");
const cellMap = r => Object.fromEntries(r.c.map(c=>[c.a.replace(/[0-9]/g,""),String(c.v ?? "").trim()]));
const src = i => a("#src/"+i,"查阅原表 · "+DATA.sheets[i].name,"tr-source");
const planTitles = ["健身房三分化","健身房四分化 · 肩单练","健身房四分化 · 手臂单练","居家三分化"];
const planIntros = ["按背、胸、腿臀三个训练日轮换。先查看同一天训练的肌群，再从每组选择动作。","将肩部独立成一天，背部日和胸部日分别保留手臂训练。","将肱二头肌、肱三头肌和腹部放在第四天，肩部训练分到背部日和胸部日。","以自重、弹力带和自由重量编排三个训练日。可先展开设备说明核对家中的条件。"];
const plans = [], actions = new Map();
function variants(name) {
 const rules = [
 ["杠铃/哑铃/史密斯",["杠铃","哑铃","史密斯"]],
 ["器械/哑铃/史密斯",["器械","哑铃","史密斯"]],
 ["坐姿器械/绳索",["坐姿器械","坐姿绳索"]],
 ["杠铃/哑铃片",["杠铃","哑铃片"]],
 ["哑铃/龙门架",["哑铃","龙门架"]],
 ["哑铃/弹力带",["哑铃","弹力带"]],
 ["罗马尼亚/传统",["罗马尼亚","传统"]]
 ];
 for (const [key, options] of rules) if(name.includes(key)) return options.map(opt=>name.replace(key,opt));
 return [name];
}
function getAction(name) {
 if(!actions.has(name)) actions.set(name,{name, entries:[]});
 return actions.get(name);
}
for(let i=21;i<=24;i++){
 const plan={id:i,name:planTitles[i-21],intro:planIntros[i-21],days:[],notes:[]};
 let day, group, previousNames=[], region="";
 for(const row of DATA.sheets[i].rows){
  const {B="",C="",D="",E="",F=""}=cellMap(row);
  if(/^Day\s*\d/i.test(B)){
   day={name:B.split("（请看")[0].replace(/^Day\s*(\d+)\s*[：:]/i,"第$1天 · ").replaceAll("+","、"),groups:[],notes:[]};
   plan.days.push(day); group=null; region=""; previousNames=[]; continue;
  }
  if(!day){if(B && C)plan.notes.push([B,C]);continue;}
  if(B==="部位" || D==="动作" || E.endsWith("关节") || F==="其他关节") continue;
  if(B && (!D || B.length>22)){day.notes.push(B);}
  if(B && D && C)region=B.split(/\s+/)[0];
  if(C && D){let lines=C.split(/\s+/).filter(Boolean);
   group={title:/^选/.test(lines[0])?region:lines[0],rule:C,region,row:row.n,names:[]};day.groups.push(group);}
  if(!group)continue;
  const terms=[E,F].filter(Boolean).map(v=>v.replace(/（借用[^）]+）/g,"").replace(/mix/g,"＋"));
  if(D){
   previousNames=variants(D);
   for(const name of previousNames){
    group.names.push(name);
    getAction(name).entries.push({plan,day,group,terms:[...terms],original:D,row:row.n});
   }
  }else if(E.startsWith("[")){
   for(const name of previousNames){getAction(name).entries.at(-1).terms.push(...terms);}
  }
 }
 plans.push(plan);
}
// Movement terms are the workbook's simplified descriptions, with its original footnotes retained below.
const joints = new Map(), muscles = new Map(), footnotes = [];
let joint="";
for(const row of DATA.sheets[28].rows){
 const c=cellMap(row);
 if(c.B?.startsWith("【注"))footnotes.push(c.B);
 if(row.n<17 || row.n>34)continue;
 if(c.B)joint=c.B.split(/\s/)[0].replace("关节","");
 const key=joint+c.C;
 const names=Object.entries(c).filter(([k])=>/^[F-J]$/.test(k)).map(x=>untail(x[1]));
 const j={key, joint, short:c.C,description:c.D,example:c.E||"",muscles:names};
 joints.set(key,j);
 for(const name of names){
  for(const m of ({"上胸中胸":["上胸","中胸"],"下胸中胸":["下胸","中胸"]}[name]||[name])){
   if(!muscles.has(m))muscles.set(m,[]);
   muscles.get(m).push(j);
  }
 }
}
// The second anatomical index has its own exercise examples for each muscle.
const muscleExamples = new Map();
let headings={}, reverseJoint="";
for(const row of DATA.sheets[28].rows.filter(r=>r.n>=44)){
 const c=cellMap(row);
 if(c.B==="关节活动"){headings=c; continue;}
 if(c.B?.endsWith("关节"))reverseJoint=c.B.slice(0,-2);
 if(!c.C)continue;
 for(const col of ["E","F","G","H","I","J"]){
  if(!c[col]?.startsWith("√")||!headings[col])continue;
  const muscle=untail(headings[col]),example=c[col].replace(/^√[0-9]*\s*/,"");
  if(!muscleExamples.has(muscle))muscleExamples.set(muscle,[]);
  muscleExamples.get(muscle).push([reverseJoint+c.C,example]);
 }
}
function cleanTerms(v){return v.replace(/\[[^\]]*\]/g,"").split(/[＋\s]+/).filter(Boolean);}
function jointNames(obj){return list(obj.entries.flatMap(e=>e.terms.flatMap(cleanTerms)));}
function guidance(name){
 const patterns = [
 [/悬垂举腿/,"从侧面看双腿相对躯干的抬起，再观察骨盆转动。原表把髋屈和骨盆后倾同时列入这个动作。"],
 [/卷腹/,"留意胸廓相对骨盆的位置变化。把画面停在卷起和回到垫面的两个时刻，对照躯干弯曲的程度。"],
 [/硬拉/,"切到侧面观察髋部折叠及伸直。比较上下两个位置时，留意髋、膝和负重之间的位置关系。"],
 [/深蹲|哈克机|倒蹬机|箭步蹲/,"从侧面同时看髋和膝。下降与返回时比较大腿、小腿和躯干的夹角，再看脚与地面或踏板的接触。"],
 [/臀冲|臀桥/,"从侧面观察骨盆抬起和落下时大腿与躯干的夹角，并区分上背和双脚这两处支撑。"],
 [/腿屈伸|腿弯举/,"让膝关节位于视图中央，观察小腿绕膝转动。区分小腿逐渐伸直与逐渐向后折叠两个阶段。"],
 [/髋外展/,"从正面观察两侧大腿之间的距离，比较展开与回到起始位时的变化。"],
 [/引体向上|高位下拉|器械下拉/,"正面观察握距和肘的方向，侧面观察上臂相对躯干的位置。原计划按握距区分肩部活动。"],
 [/划船/,"从侧后方观察肘部相对躯干的轨迹。比较上臂向后和前臂折叠两段运动，再看开肘与贴近躯干时的区别。"],
 [/反向飞鸟|俯身飞鸟/,"从背侧观察两侧上臂在水平面展开。原表将这个动作归入肩后束训练。"],
 [/弯举/,"从侧面观察肘屈时手与肩的距离如何缩短，回落时观察肘部逐渐伸直。"],
 [/推胸|卧推|俯卧撑/,"先看支撑面的角度，再观察推起时上臂与躯干、前臂与上臂的夹角。不同倾角可以在相关动作中切换。"],
 [/双杠臂屈伸/,"从侧面看双手的支撑位置与躯干前倾角度，观察下降及撑起时的肘部变化。"],
 [/夹胸/,"先确定双手合拢的方向。水平、上斜和下斜三种路线的差别可从正面与侧面交叉观察。"],
 [/臂屈伸|直杆下压/,"让肘部处在画面中心，观察前臂由折叠到伸直的过程，并留意上臂相对躯干的位置。"],
 [/直臂下压/,"从侧面观察上臂从前方回到身体两侧。原表用这个动作说明肩伸。"],
 [/推举|平举|提拉/,"从正面和侧面交替观察手臂抬起的方向。留意上臂在身体前方还是外侧，以及肘角是否变化。"]
 ];
 return patterns.find(([re])=>re.test(name))?.[1]||"从正面与侧面观察起始位置、运动方向和回程。";
}
const imageNames={4:"背阔肌",5:"腹直肌",6:"肱三头肌",7:"肩中束",8:"上斜方肌",9:"竖脊肌",10:"中下斜方肌",11:"肱二头肌",12:"肩后束",13:"胸大肌、肩前束",14:"腓肠肌、比目鱼肌",15:"股四头肌",16:"腘绳肌",17:"臀大肌",18:"关节活动总览",19:"肩内收",20:"肩屈",21:"肩水平内收",22:"肩水平外展",23:"肩外展",24:"肘屈",25:"肘伸",26:"髋伸",27:"膝屈",28:"膝伸",29:"踝足跖屈",30:"肩伸",31:"背部肌肉与肩胛活动",32:"手臂肌群与腹直肌",33:"股四头肌",34:"三角肌前、中、后束",35:"肌肉关节活动总览",36:"臀部、大腿后侧与小腿",37:"胸大肌上、中、下部"};
const imgId=img=>Number(img.url.match(/image(\d+)/)?.[1]);
function gallery(sheet,test=()=>true){
 const seen=new Set();
 return '<div class="tr-figures">'+[...DATA.sheets[sheet].images].sort((x,y)=>x.row-y.row||x.col-y.col).map(img=>{
  const id=imgId(img); if(seen.has(id)||!test(id)) return ""; seen.add(id);
  const label=imageNames[id]||"原图";
  return '<a class="tr-figure" href="'+safe(img.url)+'" target="_blank" rel="noopener" title="打开原尺寸图：'+safe(label)+'"><img loading="lazy" decoding="async" src="'+safe(img.url)+'" alt="'+safe(label)+'原图"><span>'+safe(label)+' <small>查看原图</small></span></a>';
 }).join("")+'</div>';
}
const css='<style>.tr{max-width:1120px;margin:0 auto;color:inherit}.tr *{box-sizing:border-box}.tr h1{font-size:clamp(30px,4.2vw,54px);line-height:1.2;letter-spacing:-.035em;margin:12px 0 14px}.tr h2{font-size:clamp(21px,2.6vw,30px);margin:34px 0 14px}.tr h3{font-size:19px;margin:0 0 8px}.tr p,.tr details p{line-height:1.8}.tr p{margin:8px 0 14px}.tr .tr-source{display:inline-block;margin:14px 14px 0 0;color:#405c57;text-decoration:underline;text-underline-offset:4px}.tr-tags{display:flex;gap:6px 8px;flex-wrap:wrap;margin:12px 0}.tr-chip{display:inline-block;background:#edf2ee;color:#183f34;padding:6px 11px;border-radius:5px;font-size:.91rem;line-height:1.5;text-decoration:none}.tr-chip:hover,.tr-card:hover,.tr-figure:hover{background:#e1eee4}.tr-grid,.tr-figures{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr));gap:12px}.tr-card,.tr-figure{display:block;color:inherit;background:#fafbf8;border:1px solid #d6dfd7;border-radius:8px;padding:17px;text-decoration:none}.tr-card strong,.tr-card small{display:block}.tr-card small,.tr-figure small{color:#53675e;line-height:1.7;margin-top:5px}.tr-figures{margin:15px 0}.tr-figure{overflow:hidden;padding:0}.tr-figure img{width:100%;height:170px;object-fit:contain;background:#f1f3ee;display:block}.tr-figure span{display:flex;justify-content:space-between;align-items:baseline;padding:10px;gap:7px}.tr .tr-block{border-top:1px solid #c8d3cc;padding:18px 0 12px}.tr .tr-meta{font-size:.94rem;color:#54655d}.tr details{margin:8px 0;border:1px solid #d6dfd7;border-radius:6px;padding:11px 15px}.tr summary{cursor:pointer;font-weight:600}.tr .tr-prose{white-space:pre-line}.tr .tr-filter{width:100%;padding:11px 14px;border-radius:6px;border:1px solid #abb9af;font:inherit;margin:12px 0}.tr .tr-bar{display:flex;gap:8px;flex-wrap:wrap}.tr label{display:block;font-weight:600}.tr select{font:inherit;max-width:100%;padding:8px}.tr .tr-table{border-collapse:collapse;width:100%}.tr .tr-table td,.tr .tr-table th{text-align:left;padding:8px;border-bottom:1px solid #d5dfd6}.tr-rail{border-left:3px solid #75977e;padding:0 16px}.tr [hidden]{display:none!important}</style>';
const wrap=(title,body)=>css+'<article class="tr"><h1>'+safe(title)+'</h1>'+body+'</article>';
function noteText(text){return safe(text).replace(/https?:\/\/[a-zA-Z0-9./_?=&%#-]+/g,url=>'<a href="'+url+'" target="_blank" rel="noopener">'+url+'</a>');}
const detail=(label,text)=>'<details><summary>'+safe(label)+'</summary><p class="tr-prose">'+noteText(text)+'</p></details>';
const card=(url,title,desc)=>'<a class="tr-card" href="'+safe(url)+'"><strong>'+safe(title)+'</strong><small>'+safe(desc)+'</small></a>';
function planPage(param){
 const [id,did]=String(param||"").split("~").map(Number);
 const plan=plans.find(p=>p.id===id);
 if(!plan)return wrap("训练计划",'<p>选择训练地点和分化方式，查看每个训练日的动作组。</p><div class="tr-grid">'+plans.map(p=>card(href("plan",p.id),p.name,p.intro)).join("")+'</div>');
 const index=Math.max(0,Math.min(plan.days.length-1,(did||1)-1)),day=plan.days[index];
 const tabs=plan.days.map((d,i)=>chip(href("plan",id+"~"+(i+1)),d.name)).join("");
 const groups=day.groups.map(g=>'<section class="tr-block"><h3>'+safe(g.title)+'</h3><p>'+safe(g.rule.replaceAll("\n"," · "))+'</p><div class="tr-tags">'+g.names.map(n=>chip(href("action",n),n)).join("")+'</div></section>').join("");
 return wrap(plan.name, '<p>'+safe(plan.intro)+'</p>'+chip(href("plan"),"比较四套计划")+'<h2>训练日</h2><div class="tr-tags">'+tabs+'</div><h2>'+safe(day.name)+'</h2>'+day.notes.map(n=>'<p class="tr-prose tr-rail">'+noteText(n)+'</p>').join("")+'<p class="tr-meta">下列组数是原计划为该动作组安排的合计值。器械变式共用这份组数。</p>'+groups+'<h2>原作者的编排说明</h2>'+plan.notes.map(([t,n])=>detail(t,n)).join("")+src(id));
}
function equipment(name){
 const terms=["哑铃","杠铃","史密斯","弹力带","龙门架","绳索","器械","蝴蝶机","双杠","哈克机","倒蹬机","T杆","牧师椅"];
 return terms.find(t=>name.includes(t)) || (/引体|悬垂/.test(name)?"单杠":/俯卧撑|卷腹|箭步蹲/.test(name)?"自重":"其他器械");
}
function actionIndex(){
 const items=[...actions.values()];
 const options=vals=>vals.map(v=>'<option>'+safe(v)+'</option>').join("");
 return wrap("动作图鉴",'<p>从 '+items.length+' 个动作与器械变式中，按部位、器械或动作名查找。</p><label for="tr-query">查找动作</label><input class="tr-filter" id="tr-query" type="search" placeholder="例如：下拉、弯举、髋伸" oninput="trainingFilter()"><div class="tr-bar"><label>部位 <select id="tr-region" onchange="trainingFilter()"><option value="">全部</option>'+options(list(items.flatMap(x=>x.entries.map(e=>e.group.region))))+'</select></label><label>器械 <select id="tr-equip" onchange="trainingFilter()"><option value="">全部</option>'+options(list(items.map(o=>equipment(o.name))))+'</select></label></div><p id="tr-count" aria-live="polite" class="tr-meta">'+items.length+' 个词条</p><div class="tr-grid">'+items.map(o=>{
  const regions=list(o.entries.map(e=>e.group.region)),eq=equipment(o.name),terms=jointNames(o).join("、");
  return '<div data-tr-result data-group="'+safe(regions.join("|"))+'" data-equip="'+safe(eq)+'" data-query="'+safe(o.name+" "+terms+" "+eq+" "+regions.join(" "))+'">'+card(href("action",o.name),o.name,regions.join("、")+" · "+terms)+'</div>';
 }).join("")+'</div>');
}
window.trainingFilter=()=>{
 const value=id=>document.getElementById(id)?.value||"",q=value("tr-query").trim().toLowerCase(),r=value("tr-region"),e=value("tr-equip");
 let visible=0;
 for(const el of document.querySelectorAll("[data-tr-result]")){
  el.hidden=!(el.dataset.query.toLowerCase().includes(q)&&(!r||el.dataset.group.split("|").includes(r))&&(!e||el.dataset.equip===e)); if(!el.hidden)visible++;
 }
 document.getElementById("tr-count").textContent=visible?visible+" 个词条":"没有匹配的动作，可以清除条件再试。";
};
function comparePage(param){
 const [first,second]=String(param).split("~"), left=actions.get(first), right=actions.get(second);
 if(!left||!right||left===right)return actionIndex();
 const box=o=>'<section class="tr-card"><h3>'+safe(o.name)+'</h3><p>'+safe(equipment(o.name))+'</p><h4>关节活动</h4><p>'+safe(list(o.entries.flatMap(e=>e.terms)).join(" · "))+'</p><h4>观察位置</h4><p>'+safe(guidance(o.name))+'</p><h4>计划中的位置</h4><p>'+safe(list(o.entries.map(e=>e.plan.name+" / "+e.day.name)).join("；"))+'</p>'+chip(href("action",o.name),"打开动作模型")+'</section>';
 const picker=(obj,other,isLeft)=>'<label>'+ (isLeft?'左侧动作':'右侧动作')+'<select onchange="location.hash=this.value">'+[...actions.keys()].filter(n=>n!==other.name).map(n=>'<option value="'+safe(href('compare',isLeft?n+'~'+other.name:other.name+'~'+n))+'"'+(n===obj.name?' selected':'')+'>'+safe(n)+'</option>').join('')+'</select></label>';
 const model=o=>'<section class="cmp-card"><h3>'+safe(o.name)+'</h3><div data-compare-model="'+safe(o.name)+'"></div></section>';
 return wrap("动作对照",'<h2>同步动作检视</h2><div class="cmp-pickers" data-toc-sub="选择动作">'+picker(left,right,true)+picker(right,left,false)+'</div><div id="motion-compare"><div class="cmp-controls" data-toc-sub="同步播放与视角"><button type="button" data-play>同步播放</button><button type="button" data-by="-1">上一帧</button><output data-readout aria-live="off"></output><button type="button" data-by="1">下一帧</button><label>速度 <select data-rate><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1" selected>1×</option></select></label><label class="cmp-progress">同步进度<input type="range" min="0" max="120" value="0" data-position></label><div class="cmp-options"><button data-at="0">向心起点</button><button data-at="60">向心终点</button><button data-at="90">还原途中</button><label>共同视角 <select data-camera><option value=".55">斜前方</option><option value="0">正面</option><option value="side" selected>侧面</option><option value="2.55">斜后方</option><option value="custom" disabled>自由旋转</option></select></label></div></div><p class="tr-meta">两侧按向心与离心阶段对齐。拖动任一模型可同步旋转，滚轮可同步缩放。</p><div class="cmp-models" data-toc-sub="并排观察">'+model(left)+model(right)+'</div></div><h2>动作资料</h2><div class="tr-grid cmp-info">'+box(left)+box(right)+'</div>');
}
function compareSelect(obj,related){
 const options=names=>names.map(n=>'<option value="'+safe(href("compare",obj.name+"~"+n))+'">'+safe(n)+'</option>').join("");
 const others=[...actions.keys()].filter(n=>n!==obj.name&&!related.includes(n));
 return '<h2>比较动作</h2><label>选择对照动作 <select onchange="if(this.value)location.hash=this.value"><option value="">选择要同步查看的动作</option>'+(related.length?'<optgroup label="同组候选">'+options(related)+'</optgroup>':'')+'<optgroup label="其他动作">'+options(others)+'</optgroup></select></label>';
}
function actionPager(name){
 const names=[...actions.keys()],total=names.length,index=names.indexOf(name);
 if(total<2||index<0)return '';
 const neighbor=(step,rel,label)=>{
  const target=names[(index+step+total)%total];
  return '<a rel="'+rel+'" href="'+safe(href('action',target))+'"><small>'+label+'</small><strong>'+safe(target)+'</strong></a>';
 };
 return '<nav class="action-pager" aria-label="按动作图鉴顺序翻阅">'+neighbor(-1,'prev','← 上一个动作')+
  '<span aria-label="图鉴第 '+(index+1)+' 个，共 '+total+' 个">'+(index+1)+' / '+total+'</span>'+neighbor(1,'next','下一个动作 →')+'</nav>';
}
function actionPage(name){
 const obj=actions.get(name)||[...actions.values()].find(o=>o.entries.some(e=>e.original===name));
 if(!obj)return actionIndex();
 const entries=obj.entries,first=entries[0];
 const base=obj.name.replace(/（[^）]*）/g,"");
 const related=list([...entries.flatMap(e=>e.group.names),...[...actions.keys()].filter(n=>n.startsWith(base+"（"))]).filter(n=>n!==obj.name);
 const hints=list(entries.flatMap(e=>e.terms)).map(t=>'<span>'+safe(t)+'</span>').join("　");
 return wrap(obj.name,'<p class="tr-meta">'+safe(list(entries.map(e=>e.group.region)).join("、"))+'　／　'+safe(equipment(obj.name))+'</p><p>'+safe(guidance(obj.name))+'</p>'+actionPager(obj.name)+'<div id="motion-model" data-name="'+safe(obj.name)+'"></div><h2>读懂关节活动</h2><p>'+hints+'</p><div class="tr-tags">'+jointNames(obj).filter(k=>joints.has(k)).map(k=>chip(href("joint",k),k+" · 详解")).join("")+'</div><h2>在哪些计划里出现</h2><div class="tr-grid">'+entries.map(e=>card(href("plan",e.plan.id+"~"+(e.plan.days.indexOf(e.day)+1)),e.plan.name+" / "+e.day.name,e.group.rule.replaceAll("\n"," · "))).join("")+'</div>'+compareSelect(obj,related)+(related.length?'<h2>相关的候选动作</h2><div class="tr-tags">'+related.map(n=>chip(href("action",n),n)).join("")+'</div>':"")+src(first.plan.id));
}
const labelMuscles=name=>({"上胸中胸":["上胸","中胸"],"下胸中胸":["下胸","中胸"]}[name]||[name]);
function atlasHome(){
 return wrap("肌肉与关节图谱",'<p>选择一种关节活动，可以看到参与肌肉和动作示例；从一块肌肉进入，可以反查它参与的活动。</p><h2>按关节查活动</h2>'+list([...joints.values()].map(j=>j.joint)).map(joint=>'<section class="tr-block"><h3>'+safe(joint==='肩胛骨'?joint:joint+'关节')+'</h3><div class="tr-tags">'+[...joints.values()].filter(j=>j.joint===joint).map(j=>chip(href("joint",j.key),j.short)).join("")+'</div></section>').join("")+'<h2>按肌肉查活动</h2><div class="tr-tags">'+[...muscles.keys()].map(m=>chip(href("muscle",m),m)).join("")+'</div><h2>作者原图</h2>'+gallery(29)+gallery(30)+src(28)+src(29)+src(30));
}
function jointPage(key){
 const j=joints.get(key); if(!j)return atlasHome();
 const relevant=[...actions.values()].filter(o=>jointNames(o).includes(key));
 return wrap(key,chip(href("anatomy"),"肌肉与关节图谱")+'<h2>怎样移动</h2><p>'+safe(j.description)+'</p>'+(j.example?'<p class="tr-prose">'+safe(j.example)+'</p>':"")+'<h2>原表列出的参与肌肉</h2><div class="tr-tags">'+list(j.muscles.flatMap(labelMuscles)).map(m=>chip(href("muscle",m),m)).join("")+'</div>'+gallery(29,id=>imageNames[id]===key)+(relevant.length?'<h2>在训练动作中观察</h2><div class="tr-tags">'+relevant.map(o=>chip(href("action",o.name),o.name)).join("")+'</div>':"")+detail("原表解剖注释",footnotes.join("\n\n"))+src(28));
}
const muscleImages={31:/斜方|菱形|冈下|背阔|大圆|肩胛提/,32:/肱|腹直/,33:/股四/,34:/肩前束|肩中束|肩后束/,36:/臀|腘绳|腓肠|比目鱼/,37:/胸/};
function muscleExampleList(m){
 const rows=muscleExamples.get(m)||[];
 if(!rows.length)return "";
 return '<h2>原资料的动作举例</h2><div class="tr-grid">'+rows.map(([key,example])=>card(href("joint",key),example,key)).join("")+'</div>';
}
function musclePage(m){
 const groups=muscles.get(m); if(!groups)return atlasHome();
 return wrap(m,chip(href("anatomy"),"肌肉与关节图谱")+'<h2>参与哪些活动</h2><div class="tr-grid">'+groups.map(j=>card(href("joint",j.key),j.key,j.description)).join("")+'</div>'+muscleExampleList(m)+gallery(30,id=>muscleImages[id]?.test(m)&&!["胸小肌","肱三头肌长头","肱二头肌长头","菱形肌","肩胛提肌"].includes(m))+detail("原表解剖注释",footnotes.join("\n\n"))+src(28)+src(30));
}
function stretchPage(param){
 const id=Number(param), sheets=[26,27];
 if(id && imageNames[id] && id>=4 && id<=17){
  const sheet=id<14?26:27,label=imageNames[id];
  const connected=[...muscles.keys()].filter(m=>label.split("、").includes(m));
  return wrap(label+"拉伸",chip(href("stretch"),"全部拉伸图示")+'<p>打开原尺寸图片可查看姿势、方向和原作者的图注。</p>'+gallery(sheet,x=>x===id)+'<p class="tr-prose">'+safe(DATA.sheets[sheet].rows.at(-1).c[0].v)+'</p>'+(connected.length?'<h2>相关解剖词条</h2><div class="tr-tags">'+connected.map(m=>chip(href("muscle",m),m)).join("")+'</div>':"")+src(sheet));
 }
 return wrap("肌肉拉伸图册",'<p>按部位翻阅原资料的拉伸图示。进入肌肉条目后，可放大阅读动作方向及姿势补充说明。</p>'+sheets.map(sheet=>'<h2>'+(sheet===26?"上身":"下身")+'</h2><div class="tr-figures">'+list([...DATA.sheets[sheet].images].sort((a,b)=>a.row-b.row||a.col-b.col).map(imgId)).map(id=>{
  const img=DATA.sheets[sheet].images.find(x=>imgId(x)===id);
  return '<a class="tr-figure" href="'+href("stretch",id)+'"><img loading="lazy" src="'+safe(img.url)+'" alt="'+safe(imageNames[id])+'拉伸示意"><span>'+safe(imageNames[id])+'</span></a>';
 }).join("")+'</div>'+src(sheet)).join(""));
}
window.trainingSearch=()=>[
 ...plans.map(p=>({title:p.name,desc:p.intro,href:href("plan",p.id)})),
 ...[...actions.values()].map(o=>({title:o.name,desc:list(o.entries.map(e=>e.group.region)).join("、")+" · "+jointNames(o).join("、"),href:href("action",o.name)})),
 ...[...joints.values()].map(j=>({title:j.key,desc:j.description+" · "+j.muscles.join("、"),href:href("joint",j.key)})),
 ...[...muscles.entries()].map(([m,js])=>({title:m,desc:js.map(j=>j.key).join("、"),href:href("muscle",m)})),
 ...Array.from({length:14},(_,i)=>({title:imageNames[i+4]+"拉伸",desc:i<10?"上身肌肉拉伸":"下身肌肉拉伸",href:href("stretch",i+4)}))
];
window.renderTraining=(view,param="")=>({plan:planPage,plans:planPage,actions:actionIndex,action:actionPage,compare:comparePage,anatomy:atlasHome,joint:jointPage,muscle:musclePage,stretch:stretchPage}[view]||planPage)(param);
})();
