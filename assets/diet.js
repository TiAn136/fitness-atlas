/* Reader views derived from the annotated September 2026 edition. */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sheet = i => window.DATA.sheets[i];
  const cell = (row, col) => row?.c.find(c => c.a === col + row.n);
  const val = (r,c) => cell(r,c)?.v ?? '';
  const disp = (r,c) => cell(r,c)?.display ?? val(r,c);
  const para = t => '<p>'+esc(t).replace(/\n+/g,'<br>')+'</p>';
  const link = (href,label) => '<a class="dt-link" href="'+esc(href)+'">'+esc(label)+'</a>';
  const src = i => link('#src/'+i,'来源 · '+sheet(i).name);
  const wrap = (title,intro,body) => '<article class="dt">'+styles+'<h1>'+title+'</h1><p class="dt-intro">'+intro+'</p>'+body+'</article>';
  const styles = `<style>.dt{color:inherit;max-width:100%}.dt *{box-sizing:border-box}.dt h1{font-size:clamp(32px,5vw,56px);margin:0;letter-spacing:-.045em}.dt h2{font-size:24px;margin:30px 0 13px}.dt h3{margin:10px 0;font-size:19px}.dt p{line-height:1.75;overflow-wrap:anywhere}.dt-intro{max-width:64ch;color:#53635d}.dt-nav,.dt-controls{display:flex;align-items:flex-end;gap:9px;flex-wrap:wrap;margin:18px 0}.dt-link,.dt summary{color:#215848}.dt-link{display:inline-block;padding:6px 9px;text-decoration:underline;text-underline-offset:3px}.dt-nav a{border:1px solid #c8d7cd;border-radius:7px;text-decoration:none}.dt a[aria-current=true]{color:white;background:#244e42}.dt details{border-bottom:1px solid #cad5cb;padding:12px 0}.dt summary{cursor:pointer;font-weight:650}.dt label{display:flex;flex-direction:column;gap:5px;font-size:14px}.dt input,.dt select{width:auto;max-width:100%;padding:9px 12px;border:1px solid #a6bab1;border-radius:6px;background:#fff;color:#122e27;font:inherit}.dt input[type=number]{width:9em}.dt select{width:min(100%,36em)}.dt label{max-width:100%}.dt-card{padding:16px 20px;border:1px solid #cad5cb;border-radius:10px;background:#fff;margin-bottom:9px}.dt-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:10px}.dt-grid .dt-card{margin:0}.dt-meta{color:#53635d;font-size:14px}.dt-value{display:block;color:#185542;font-size:1.35rem;margin:8px 0}.dt ol{padding-left:1.4em}.dt li{margin:.65em 0}.dt-group{margin:12px 0}.dt-chip{display:inline-block;background:#e6f1e7;color:#214d38;border-radius:4px;padding:3px 8px;font-size:14px;margin:0 5px 4px 0}.dt .dt-hit[hidden]{display:none}.dt-empty{color:#55665e}.dt table{border-collapse:collapse;width:100%;font-size:15px}.dt td,.dt th{padding:9px;text-align:left;border-bottom:1px solid #cad5cb}.dt output{display:block}.dt-note{padding:13px 16px;border-left:3px solid #528468;background:#eff5ef}.dt .dt-rowlink{font-weight:650;text-decoration:none;color:#214e3e}.dt .dt-rowlink:hover{text-decoration:underline}.dt textarea,.dt input{min-width:0}</style>`;
  const nav = pairs => '<nav class="dt-nav">'+pairs.map(([url,label,active])=>'<a class="dt-link" href="'+esc(url)+'" aria-current="'+!!active+'">'+esc(label)+'</a>').join('')+'</nav>';
  const tidy = s => s.replace(/^[①②③④⑤⑥⑦]\s*/,'').replace(/（和绿表早饭完全相同）/,'').replace(/=/g,' · ');
  function mealItems(i) {
    let mode='train', current=null;
    const lists={train:[],rest:[]};
    for(const r of sheet(i).rows){
      const b=val(r,'B');
      if(b.includes('休息日饮食')) {mode='rest';current=null;}
      if(/^[①②③④⑤⑥⑦]/.test(b)){
        current={title:tidy(b),rows:[]};lists[mode].push(current);
      }
      if(/合计|^有氧方案$|^力训方案$/.test(b))current=null;
      if(current)current.rows.push(r);
    }
    return lists;
  }
  function mealLabel(c){
    if(!c)return '';
    if(c.v==='0' && c.fmt){
      return (c.fmt.match(/"[^"]*"/g)||[]).map(t=>t.slice(1,-1)).join('').replace(/g(?=（|$)/,'');
    }
    return c.display||c.v;
  }
  function mealPage(param) {
    const [id,day]=String(param||'1').split('-');
    const i=+id>=1 && +id<=15 ? +id:1;
    const rest=day==='rest'&&i!==8, gain=i>=9, list=mealItems(i)[rest?'rest':'train'];
    const route=(j,d=rest)=>'#diet/meal/'+j+(d&&j!==8?'-rest':'');
    const title=sheet(i).name.replace(/^\d+/,'').replace('-',' · ');
    const goal=nav([[route(gain?i-8:i),'减脂',!gain],[route(gain?i:Math.min(i+8,15)),'增肌',gain]]);
    const ids=gain?[9,10,11,12,13,14,15]:[1,2,3,4,5,6,7,8];
    const options=ids.map(j=>'<option value="'+route(j)+'" '+(j===i?'selected':'')+'>'+esc(sheet(j).name.replace(/^\d+.*?-/,'').replace('无力训者','无力量训练'))+'</option>').join('');
    const controls=goal+'<label>训练时段<select onchange="location.hash=this.value">'+options+'</select></label>'+ (i===8?'':nav([[route(i,false),'力量训练日',!rest],[route(i,true),'休息日',rest]]));
    const foodLinks=[
      [/熟米饭|米饭/,10],[/吐司|面包/,17],[/馒头/,18],[/熟面条/,23],[/熟面条/,25],[/燕麦片/,39],[/燕麦麸皮/,38],
      [/玉米/,32],[/土豆/,29],[/红薯/,27],[/瘦熟肉|熟瘦肉/,102],[/蛋白粉/,105],[/鸡蛋/,112],[/牛奶/,113]
    ];
    function menu(values){
      return '<ul>'+values.map(value=>{
        const hits=foodLinks.filter(([test])=>test.test(value)).map(([,id])=>id);
        return '<li>'+esc(value)+(hits.length?'<small> · 营养词条 '+hits.map(id=>link('#diet/food/'+id,val(sheet(19).rows.find(r=>r.n===id),'C'))).join('')+'</small>':'')+'</li>';
      }).join('')+'</ul>';
    }
    const cards=list.map((item,n)=>{
      const row=item.rows[0], body=item.rows.slice(1);
      const amounts=['E','I','J'].map(col=>mealLabel(cell(row,col))).filter(t=>t&&t!=='0').map(t=>'<span class="dt-chip">'+esc(t)+'</span>').join('');
      const choices=(cols)=>[...new Set(body.flatMap(r=>cols.map(c=>mealLabel(cell(r,c)))) .filter(t=>t && t!=='0' && !/^\d+\.$/.test(t) && !/^[*【]/.test(t)))];
      const cc=choices(['F']),pc=choices(['J','K']);
      const notes=body.map(r=>val(r,'B')).filter(Boolean);
      const clue=item.title.includes('练前')?'这一餐在该方案中承担练前餐的角色。':item.title.includes('练后')?'这里是该方案安排在力量训练之后的一餐。':item.title.includes('零食')?'查看方案如何安排两餐之间或睡前的食物。':'对照各餐在一天中的份额，按相同生熟口径查询食物。';
      return '<section class="dt-card"><span class="dt-meta">第 '+(n+1)+' 餐</span><h3>'+esc(item.title)+'</h3>'+amounts+para(clue)+'<details><summary>本餐食物备选与原作者说明</summary>'+(cc.length?'<h4>碳水候选</h4>'+menu(cc):'')+(pc.length?'<h4>蛋白质及其他候选</h4>'+menu(pc):'')+notes.map(para).join('')+link('#diet/food','查询食物营养率')+'</details></section>';
    }).join('');
    const raw=sheet(i).rows.find(r=>val(r,'B')==='力训时间');
    return wrap('一日餐序','选择目标和训练时段，查看原作者怎样分配各餐，以及力量训练日与休息日的区别。',controls+'<h2>'+esc(title)+'</h2>'+(raw&&!rest?para(val(raw,'C')):'')+'<div class="dt-note">百分比表示原方案分配给该餐的全天份额。同栏食物可择一；具体克数需结合个人配额填写。</div><h2>'+ (i===8?'每日餐序':rest?'休息日餐序':'力量训练日餐序')+'</h2>'+cards+link('#diet/faq/'+(gain?18:17),'查看本目标的常见问题')+src(i));
  }
  function foods(){
    let group='';
    return sheet(19).rows.flatMap(r=>{
      if(!val(r,'D') || ['碳水率','蛋白质率'].includes(val(r,'D')))return [];
      if(val(r,'B'))group=val(r,'B');
      return [{id:r.n,title:val(r,'C'),group,kind:r.n<96?'碳水':'蛋白质',rate:disp(r,'D'),rank:val(r,'E'),note:val(r,'F')}];
    });
  }
  const matchBox=(id,placeholder)=>'<label>筛选<input type="search" placeholder="'+placeholder+'" oninput="dietFilter(this,\''+id+'\')"></label>';
  window.dietFilter=(input,id)=>{
    const root=document.getElementById(id), q=input.value.trim().toLowerCase();let count=0;
    root.querySelectorAll('.dt-hit').forEach(el=>{el.hidden=!el.textContent.toLowerCase().includes(q);if(!el.hidden)count++;});
    root.querySelectorAll('.dt-group').forEach(group=>{group.hidden=!group.querySelector('.dt-hit:not([hidden])');});
    root.querySelector('.dt-empty').hidden=!!count;
  };
  const empty='<p class="dt-empty" hidden>没有找到匹配项，请换一个关键词。</p>';
  function foodPage(param){
    const all=foods(), hit=all.find(f=>f.id===+param);
    if(hit){
      const others=all.filter(f=>f.group===hit.group&&f!==hit).slice(0,6);
      return wrap(esc(hit.title),esc(hit.group)+' · '+hit.kind+'词条','<div class="dt-card"><span class="dt-meta">来源记录的'+hit.kind+'含量</span><b class="dt-value">'+esc(hit.rate)+'</b>'+(hit.rank?para(esc(hit.kind==='碳水'?'原表 GI 分级 · ':'原表定位 · ')+hit.rank):'')+(hit.note?'<h3>原作者说明</h3>'+para(hit.note):'')+'</div><h2>同类食物</h2>'+others.map(f=>link('#diet/food/'+f.id,f.title)).join('')+nav([['#diet/food','全部食物'],['#diet/tools/price','比较蛋白质价格']])+src(19));
    }
    const groups=[...new Set(all.map(f=>f.group))], fat=sheet(19).rows.filter(r=>[123,125,130,135].includes(r.n));
    return wrap('食物与营养','先看生熟状态与计量单位。百分比对应每 100 克食物中的克数；按个、盒或瓶计的条目保留了原份量。',matchBox('dt-food-hits','搜索米饭、鸡蛋、米类主食…')+'<div id="dt-food-hits">'+groups.map(g=>'<section class="dt-group"><h2>'+esc(g)+'</h2><div class="dt-grid">'+all.filter(f=>f.group===g).map(f=>'<a class="dt-hit dt-card dt-rowlink" href="#diet/food/'+f.id+'"><span class="dt-meta">'+esc(f.group)+' · '+f.kind+'</span><h3>'+esc(f.title)+'</h3>'+esc(f.rate)+'</a>').join('')+'</div></section>').join('')+empty+'</div><h2>原方案怎样看待膳食脂肪</h2>'+fat.map(r=>'<details><summary>'+esc(val(r,'B').replace(/\n/g,''))+'</summary>'+para(val(r,'C'))+'</details>').join('')+src(19));
  }
  function questions(i){
    const qs=[];let cur;
    for (const r of sheet(i).rows){
      if(r.n<(i===17?31:23))continue;
      const text=val(r,'B').trim();
      if(/^\d+\./.test(text) && text.length<100 && text.includes('？')){
        cur={id:r.n,title:text.replace(/^\d+\./,''),answer:[]};qs.push(cur);
      } else if(text&&cur)cur.answer.push(text);
    }
    return qs;
  }
  function faqPage(param){
    const [s,id]=String(param||17).split('-'), i=+s===18?18:17, goal=i===18?'增肌':'减脂';
    const qs=questions(i),q=qs.find(q=>q.id===+id);
    if(q) return wrap(esc(q.title),goal+'问答 · 原作者答复',q.answer.map(para).join('')+nav([['#diet/faq/'+i,'返回问题目录'],['#diet/meal/'+(i===18?9:1),'查看一日餐序']])+src(i));
    return wrap('常见问题','按目标查找原作者的答复。食堂、外卖、称重和改变训练时段等问题在两个目标下可能有不同说明。',nav([['#diet/faq/17','减脂问答',i===17],['#diet/faq/18','增肌问答',i===18]])+matchBox('dt-faq-hits','搜索外卖、餐序、体重…')+'<h2>'+goal+'问答</h2><div id="dt-faq-hits">'+qs.map(q=>'<div class="dt-card dt-hit">'+link('#diet/faq/'+i+'-'+q.id,q.title)+'</div>').join('')+empty+'</div>'+src(i));
  }
  const input=(id,label,value,options='')=>'<label>'+label+'<input id="'+id+'" type="number" step="any" min="0" value="'+value+'" '+options+' oninput="dietRecalc()"></label>';
  const fmt=(v,d=2)=>Number.isFinite(v)?Number(v.toFixed(d)).toLocaleString('zh-CN',{maximumFractionDigits:d}):'—';
  const selected=(id,value)=>String(id)===String(value)?' selected':'';
  function cardioEntries(){
    let group='';
    return sheet(16).rows.flatMap(r=>{
      if(r.n<14||r.n>143)return [];
      if(val(r,'C'))group=val(r,'C').split('\n')[0];
      const samples=Array.from('FGHIJKLMNOPQRST',col=>Number(val(r,col)));
      return [{id:r.n,title:group+' · '+disp(r,'D'),rate:+val(r,'E'),steps:r.n===83,samples}];
    });
  }
  function priceEntries(){
    return sheet(20).rows.filter(r=>r.n>=5&&r.n<=58).map(r=>{
      const amount=Number(val(r,'D')), pct=Number(val(r,'E'))*100;
      const units=[53,54].includes(r.n)?30:1, perItem=parseFloat(val(r,'F'));
      return {id:r.n,name:val(r,'C'),amount,pct,units,perItem,protein:Number.isFinite(amount)?amount*pct/100:perItem*units,price:+val(r,'G'),unit:disp(r,'D').includes('ml')?'毫升':'克'};
    });
  }
  const predictors=[
    (w,n)=>w/(1-.02*n),(w,n)=>(n*.0328+.9849)*w,(w,n)=>w/(1.0278-.0278*n),(w,n)=>w/(1.013-.0267123*n),
    (w,n)=>n**.1*w,(w,n)=>w/(.522+.419*Math.exp(-.055*n)),(w,n)=>.025*w*n+w,
    (w,n)=>w/(.488+.538*Math.exp(-.075*n)),(w,n)=>(n*.0333)*w+w
  ];
  const noResult='<p>请输入有效的正数。重复次数须为整数。</p>';
  function rmResults(w,n){
    if(!(w>0&&n>0&&Number.isInteger(n)))return noResult;
    return '<table><thead><tr><th>预测公式</th><th>预计最大力量</th></tr></thead><tbody>'+sheet(25).rows.filter(r=>r.n>=7&&r.n<=15).map((r,j)=>{
      const estimate=predictors[j](w,n);
      return '<tr><td><details><summary>'+esc(val(r,'B'))+'</summary>'+para(val(r,'C'))+'</details></td><td>'+ (estimate>0&&Number.isFinite(estimate)?fmt(estimate)+' kg':'超出公式范围')+'</td></tr>';
    }).join('')+'</tbody></table>';
  }
  function cardioResult(entry,weight,hours){
    if(!(entry&&weight>0&&Number.isFinite(weight)&&Number.isFinite(hours)&&hours>=0))return '<p>请填写体重和每周运动量。</p>';
    if(weight<50||weight>120)return para('原表提供 50 至 120 kg 的体重档位，请输入此范围内的体重。');
    const unit=entry.steps?'每一万步':'每小时', pos=(weight-50)/5, lo=Math.floor(pos), hi=Math.ceil(pos);
    const single=entry.samples[lo]+(pos-lo)*(entry.samples[hi]-entry.samples[lo]), weekly=single*hours;
    const method=lo===hi?'采用原表 '+weight+' kg 档的数值。':'介于原表 '+(50+lo*5)+' 和 '+(50+hi*5)+' kg 两档之间，按两档数值线性估算。';
    return '<b class="dt-value">'+fmt(single,1)+' 千卡 / '+(entry.steps?'万步':'小时')+'</b>'+para(method)+para('每周 '+fmt(weekly)+' 千卡，日均约 '+fmt(weekly/7,1)+' 千卡。')+'<span class="dt-meta">'+unit+'消耗 × 一周运动量 ÷ 7 = 日均估算。</span>';
  }
  function priceFields(entry){
    const loose=!Number.isFinite(entry.amount);
    return '<div class="dt-controls">'+(loose?input('dt-protein','单件蛋白质（克）',entry.perItem)+input('dt-units','本次购买件数',entry.units):input('dt-net','包装净含量（'+entry.unit+'）',entry.amount)+input('dt-pct','每 100 '+entry.unit+'蛋白质（克）',Number(entry.pct.toFixed(4)),'max="100"'))+input('dt-yuan','合计售价（元）',entry.price)+'</div>';
  }
  function priceResult(protein,cost){
    if(!(protein>0&&Number.isFinite(protein)&&cost>=0&&Number.isFinite(cost)))return '<p>请输入有效的含量和售价。</p>';
    return '<b class="dt-value">'+fmt(cost/protein*30)+' 元 / 30 克蛋白质</b>'+para('此包装（或单件）含 '+fmt(protein)+' 克蛋白质。售价 ÷ 蛋白质总量 × 30 即本次折算价格。');
  }
  const el=id=>document.getElementById(id), num=id=>el(id)&&el(id).value.trim()!==''?Number(el(id).value):NaN;
  window.dietRecalc=()=>{
    const result=el('dt-result');if(!result)return;
    if(el('dt-rm-load'))result.innerHTML=rmResults(num('dt-rm-load'),num('dt-reps'));
    if(el('dt-cardio')){
      const entry=cardioEntries().find(x=>x.id===num('dt-cardio'));
      el('dt-unit').textContent=entry.steps?'每周运动量（万步）':'每周运动时长（小时）';
      result.innerHTML=cardioResult(entry,num('dt-body'),num('dt-time'));
    }
    if(el('dt-price')){
      const pct=num('dt-pct'), count=num('dt-units'),protein=el('dt-protein')?(Number.isInteger(count)&&count>0?num('dt-protein')*count:NaN):num('dt-net')>0&&pct>0&&pct<=100?num('dt-net')*pct/100:NaN;
      result.innerHTML=priceResult(protein,num('dt-yuan'));
    }
  };
  window.dietPriceSelect=()=>{
    const entry=priceEntries().find(x=>x.id===num('dt-price'));
    el('dt-price-fields').innerHTML=priceFields(entry);window.dietRecalc();
  };
  function toolPage(param){
    const active=['strength','price','cardio'].includes(param)?param:'cardio';
    const tabs=nav([['#diet/tools/cardio','有氧消耗',active==='cardio'],['#diet/tools/price','蛋白质比价',active==='price'],['#diet/tools/strength','最大力量',active==='strength']]);
    let content='';
    if(active==='strength'){
      content='<h2>卧推与深蹲的最大力量预测</h2>'+para('输入一次完整做组的配重和接近标准动作下的力竭次数，比较九种公式的估算值。结果用于了解不同公式的差别。')+'<div class="dt-controls">'+input('dt-rm-load','做组配重（kg）',50)+input('dt-reps','力竭次数（次）',10)+'</div><div id="dt-result" aria-live="polite">'+rmResults(50,10)+'</div>'+src(25);
    }else if(active==='price'){
      const entries=priceEntries(),first=entries[0];
      content='<h2>每 30 克蛋白质多少钱？</h2>'+para('可以使用套表收录的样本，也可以用自己的包装标签和实际售价替换下方数字。样本价格来自 2026 年 9 月版资料。')+'<label>原资料样本<select id="dt-price" onchange="dietPriceSelect()">'+entries.map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('')+'</select></label><div id="dt-price-fields">'+priceFields(first)+'</div><output class="dt-card" id="dt-result" aria-live="polite">'+priceResult(first.protein,first.price)+'</output>'+src(20);
    }else{
      const entries=cardioEntries(),first=entries.find(x=>x.id===84);
      content='<h2>一次有氧与一周平均消耗</h2>'+para('选择运动项目与强度，或按静息心率及运动心率查找系数。日均值把一周的消耗分摊到七天。')+'<label>运动或心率组合<select id="dt-cardio" onchange="dietRecalc()">'+[entries.filter(x=>x.id>=80),entries.filter(x=>x.id<80)].map((items,j)=>'<optgroup label="'+(j?'按心率组合':'按运动项目')+'">'+items.map(x=>'<option value="'+x.id+'"'+selected(x.id,84)+'>'+esc(x.title)+'</option>').join('')+'</optgroup>').join('')+'</select></label><div class="dt-controls">'+input('dt-body','体重（kg）',70)+input('dt-time','<span id="dt-unit">每周运动时长（小时）</span>',3)+'</div><output class="dt-card" id="dt-result" aria-live="polite">'+cardioResult(first,70,3)+'</output>'+src(16);
    }
    return wrap('估算工具','可修改示例输入。计算在本机完成，系数、单位和原始资料可在每项工具下方核对。',tabs+content);
  }
  window.renderDiet=(view,param)=>({meal:mealPage,food:foodPage,faq:faqPage,tools:toolPage}[view]||mealPage)(param);
  window.dietSearch=()=>[
    ...Array.from({length:15},(_,j)=>({title:sheet(j+1).name.replace(/^\d+/,''),desc:'一日餐序 · 训练日与休息日',href:'#diet/meal/'+(j+1)})),
    ...foods().map(f=>({title:f.title,desc:f.group+' · '+f.kind+' '+f.rate,href:'#diet/food/'+f.id})),
    ...[17,18].flatMap(i=>questions(i).map(q=>({title:q.title,desc:(i===17?'减脂':'增肌')+'问答 · '+q.answer.join('').slice(0,55),href:'#diet/faq/'+i+'-'+q.id}))),
    ...[['strength','卧推与深蹲最大力量预测'],['cardio','有氧运动热量消耗'],['price','每 30 克蛋白质比价']].map(([key,title])=>({title,desc:'估算工具',href:'#diet/tools/'+key}))
  ];
})();
