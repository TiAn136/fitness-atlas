(function(){
"use strict";
const pec='胸大肌',lat='背阔肌',rear='三角肌后束',front='三角肌前束',side='三角肌中束',bi='肱二头肌',tri='肱三头肌',quad='股四头肌',ham='腘绳肌',glute='臀大肌',abs='腹直肌',med='臀中肌';
const joint=(site,work,back,muscles)=>({site,work,back,muscles});
function lesson(id,name,grip){
 const S=(a,b,...m)=>joint('肩',a,b,m),E=(a,b,...m)=>joint('肘',a,b,m),H=(a,b,...m)=>joint('髋',a,b,m),K=(a,b,...m)=>joint('膝',a,b,m);
 const elbowFlex=E('屈','伸',bi),elbowExt=E('伸','屈',tri),hipExt=H('伸','屈',glute,ham),kneeExt=K('伸','屈',quad);
 const row=grip==='宽握'||name.includes('开肘')?S('水平外展','水平内收',rear):grip==='窄握'||name.includes('单边')?S('伸','屈',lat):S('伸＋水平外展','屈＋水平内收',lat,rear);
 const pull=grip==='宽握'?S('内收','外展',lat):grip==='窄握'?S('伸','屈',lat):S('内收＋伸','外展＋屈',lat);
 const chest=name.includes('完全下夹')?S('内收','外展',pec):name.includes('窄距')?S('屈','伸',front):S('水平内收','水平外展',pec,front);
 const dictionary={
 row:[row,elbowFlex,joint('肩胛','后缩','前引',['中斜方肌'])],pullup:[pull,elbowFlex],pulldown:[pull,elbowFlex],straight:[S('伸','屈',lat)],
 reverse:[S('水平外展','水平内收',rear)],fly:[chest],press:[chest,elbowExt],pushup:[chest,elbowExt],dip:[chest,elbowExt],
 curl:[elbowFlex],down:[elbowExt],skull:[elbowExt],neck:[elbowExt],front:[S('屈','伸',front)],side:[S('外展','内收',side)],
 upright:[S('外展','内收',side),elbowFlex],overhead:[S('屈＋外展','伸＋内收',front,side),elbowExt],
 squat:[hipExt,kneeExt],lunge:[hipExt,kneeExt],hinge:name.includes('传统')?[hipExt,kneeExt]:[hipExt],
 legpress:[hipExt,kneeExt],legextend:[kneeExt],legcurl:[K('屈','伸',ham)],bridge:[H('伸','屈',glute)],
 abduct:[H('外展','内收',med)],crunch:[joint('躯干','屈曲','展开',[abs])],
 legraise:[H('屈','伸','股直肌'),joint('骨盆','后倾','回位',[abs])]
 };
 const rows=dictionary[id],reverse=['squat','hinge','lunge'].includes(id);
 const palette=['#bb4b31','#d78c28','#98536f','#9e6634'],colors={};
 for(const m of rows.flatMap(r=>r.muscles))if(!(m in colors))colors[m]=palette[Object.keys(colors).length];
 return {rows,colors,reverse};
}
const unit=a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l)}, sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// A surface patch conforms to the moving volume underneath and tapers towards both insertions.
function muscleMesh(shapes,pose,body,lesson){
 const marks={},cols=lesson.colors;
 function patch(parent,m,dir,lo,hi,width,sweep=0,relief=.009){
  const axis=unit(sub(parent.b,parent.a)),delta=sub(parent.b,parent.a),ref=Math.abs(axis[0])>.94?[0,0,1]:[1,0,0];
  const z=unit(cross(ref,axis)),x=unit(cross(axis,z)),theta=Math.atan2(dot(dir,z),dot(dir,x));
  const profile=parent.profile;
  const rows=19,segments=23,verts=[],norms=[],colors=[],ind=[],fiber=[],active=!!cols[m],hex=cols[m]||'#c7b8a5';
  const mirror=Math.sign(dot(dir,x))||1;
  function strands(u,t){
   // Coordinates belong to the deforming muscle patch, in repeats of the fiber tile.
   if(m===pec)return [(t-.60)/(1+.45*mirror*u)*1.65+.10*mirror*u,u*.68];
   if(m==='中斜方肌')return [t*1.25-mirror*u*.17,u*.7];
   if(m===lat||m===glute||m===med)return [(u*.87+mirror*(t-.5)*(m===lat?1.6:.76))/(.8+.4*t),t];
   if(m===quad||m==='股直肌'||m===side)return [Math.sqrt(u*u+.006)*1.15+(.5-t)*.64,t];
   return [u*(m===abs?.47:.69)+.08*Math.sin(t*Math.PI*1.4)+.09*(t-.5),t];
  }
  const base=[1,3,5].map(j=>parseInt(hex.slice(j,j+2),16)/255);
  for(let r=0;r<rows;r++){
   const t=r/(rows-1),f=lo+(hi-lo)*t;
   const ri=profile.findIndex(q=>q[0]>=f),b=profile[ri<0?profile.length-1:ri],a=profile[Math.max(0,ri-1)];
   const f2=Math.max(0,Math.min(1,(f-a[0])/(b[0]-a[0]||1)));
   const interp=(v,w)=>v+(w-v)*f2,rx=interp(a[1],b[1]),rz=interp(a[2]??a[1],b[2]??b[1]),offset=interp(a[3]||0,b[3]||0);
   const fullness=.09+.91*Math.pow(Math.sin(Math.PI*t),.62);
   for(let j=0;j<segments;j++){
    const u=2*j/(segments-1)-1,ang=theta+sweep*(t-.5)+width*u*fullness,co=Math.cos(ang),si=Math.sin(ang);
    const radial=unit(x.map((v,i)=>v*co/rx+z[i]*si/rz));
    const belly=fullness*(1-u*u),[across,along]=strands(u,t);
    const ridge=Math.pow(.5+.5*Math.cos(across*Math.PI*5),2);
    const lift=.002+relief*belly+.0015*ridge*belly;
    const pt=axis.map((_,i)=>parent.a[i]+delta[i]*f+x[i]*co*rx+z[i]*(si*rz+offset)+radial[i]*lift);
    verts.push(...pt);norms.push(...radial);
    const tendon=(1-fullness)*.58,shade=.91+.085*ridge+.025*belly;
    colors.push(...base.map(v=>(v*(1-tendon)+.88*tendon)*shade));
    fiber.push(across,along,(active?1:.50)*Math.min(1,fullness*2));
    if(r===(rows-1)/2&&j===(segments-1)/2&&active)(marks[m]??=[]).push({pt,normal:radial,parent});
    if(r&&j){const k=r*segments+j;ind.push(k-segments-1,k-1,k,k,k-segments,k-segments-1)}
   }
  }
  shapes.push({a:parent.a,b:parent.b,parent,patch:{verts,norms,colors,ind,fiber}});
 }
 const {local,torso,pelvis,limbs}=body;
 const orient=(x,y,z)=>sub(local(x,y,z),local(0,0,0));
 for(const l of limbs){
  const {s,arm,thigh,sh,el,hand,h,k,ankle}=l;
  const delta=unit(sub(el,sh)),fore=sub(hand,el),flex=unit(fore.map((v,i)=>v-dot(fore,delta)*delta[i]));
  const thighAxis=unit(sub(k,h)),lateral=[s,0,0],anterior=unit(cross([1,0,0],thighAxis)).map(v=>-v);
  const opp=a=>a.map(v=>-v),sideDir=(s,z)=>orient(s,0,z);
  // Unloaded arm in a one-arm study keeps the neutral anatomical surface.
  const preserve={...cols};if(body.single&&s<0)for(const m of [lat,rear,bi,tri,front,side,'中斜方肌'])delete cols[m];
  patch(torso,pec,sideDir(s*.59,1),.47,.94,.55,s*.25);
  patch(torso,lat,sideDir(s*.92,-1),.10,.87,.62,-s*.65);
  patch(torso,'中斜方肌',sideDir(s*.46,-1),.66,.91,.46,s*.52);
  for(let n=0;n<4;n++)patch(torso,abs,sideDir(s*.24,1),.025+n*.115,.130+n*.115,.20,0,.006);
  patch(pelvis,glute,sideDir(s*.69,-1),.04,.94,.80,-s*.29,.015);
  patch(pelvis,med,sideDir(s,-.1),.49,.96,.54,s*.20,.010);
  patch(arm,bi,flex,.17,.88,.88,.09);
  patch(arm,tri,opp(flex),.12,.89,.98,-.09);
  for(const [m,d] of [[rear,-.86],[side,0],[front,.86]]){
   const vec=lateral.map((v,i)=>v*.88+flex[i]*d);
   patch(arm,m,vec,.015,.41,.41,d*.14,.012);
  }
  patch(thigh,quad,anterior,.08,.95,1.12,s*.15,.012);
  if(cols['股直肌'])patch(thigh,'股直肌',anterior,.14,.85,.36,0,.020);
  patch(thigh,ham,opp(anterior),.05,.87,.89,-s*.18,.010);
  // Secondary surface landmarks remain neutral alongside the highlighted lesson muscles.
  const shinAxis=unit(sub(ankle,k)),calfBack=unit(cross([1,0,0],shinAxis));
  for(const side of [-1,1]){
   patch(l.calf,'小腿后侧',calfBack.map((v,i)=>v+(i===0?side*.45:0)),.08,side===s?.58:.65,.44,side*.11,.006);
  }
  patch(l.forearmPart,'前臂外侧',lateral,.07,.72,.72,s*.26,.004);
  patch(l.forearmPart,'前臂内侧',opp(lateral),.10,.81,.57,-s*.26,.0035);
  Object.assign(cols,preserve);
 }
 pose.muscles=marks;
}
function annotate(ctx,pose,lesson,pos,phase,w,h,focus,labels=true){
 const load=(phase<.5)!==lesson.reverse,turn=phase<.004||phase>.996||Math.abs(phase-.5)<.004;
 const stage=turn?'动作转折':load?'向心阶段':'离心阶段';
 if(!labels)return stage;
 const active=lesson.rows.filter(r=>!focus||r.site===focus), compact=w<490;
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.font=`600 ${compact?11:13}px "Microsoft YaHei",sans-serif`;
 function mark(pt,label,col,isLeft,idx,n,dashed=false){
  const [x,y]=pos(pt),pad=compact?4:14,width=ctx.measureText(label).width+14;
  if(w<245){
   ctx.beginPath();ctx.arc(x,y,isLeft?3:2,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();return;
  }
  const lx=isLeft?pad:w-width-pad,ly=Math.min(h-31,Math.max(24,h*(.31+.40*(n>1?idx/(n-1):.5))));
  const edge=isLeft?lx+width:lx;
  ctx.strokeStyle=col;ctx.lineWidth=1.35;ctx.setLineDash(dashed?[3,4]:[]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(edge+(isLeft?9:-9),ly+10);ctx.lineTo(edge,ly+10);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,isLeft?4:3,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.stroke();
  ctx.fillStyle='#fffffff2';ctx.beginPath();ctx.roundRect(lx,ly,width,22,5);ctx.fill();ctx.strokeStyle=col;ctx.stroke();
  ctx.fillStyle='#1f3932';ctx.fillText(label,lx+7,ly+15);
 }
 const joints=pose.joints;
 active.forEach((row,i)=>{
  const [a,b,c]=joints[row.site],pb=pos(b),aa=unit(sub(a,b)),cc=unit(sub(c,b)),angle=Math.acos(Math.max(-1,Math.min(1,dot(aa,cc))));
  const pointer=v=>pos(b.map((t,j)=>t+v[j]*.088));
  if(['肘','膝'].includes(row.site)){
   ctx.beginPath();ctx.moveTo(pb[0],pb[1]);
   for(let j=0;j<=15;j++){let u=j/15;const xy=pointer(unit(aa.map((v,k)=>-(1-u)*v+u*cc[k])));ctx.lineTo(xy[0],xy[1])}
   ctx.closePath();ctx.fillStyle='#068b9555';ctx.fill();ctx.strokeStyle='#117e83';ctx.lineWidth=1.4;ctx.stroke();
  }else{
   ctx.beginPath();ctx.arc(pb[0],pb[1],7,0,Math.PI*2);ctx.strokeStyle='#117e83';ctx.lineWidth=1.6;ctx.stroke();
  }
  const flexion=['肘','膝'].includes(row.site)?' '+Math.round(180-angle*180/Math.PI)+'°':'';
  mark(b,row.site+(turn?'':(load?row.work:row.back))+flexion,'#187c78',true,i,active.length);
 });
 const names=[...new Set(active.flatMap(r=>r.muscles))];
 names.forEach((m,i)=>{
  const locations=pose.muscles[m];if(!locations?.length)return;
  const visible=locations.map(l=>({l,view:pos(l.pt.map((n,j)=>n+l.normal[j]*.01))[2]-pos(l.pt)[2]})).sort((a,b)=>b.view-a.view)[0];
  mark(visible.l.pt,m,lesson.colors[m],false,i,names.length,visible.view<0);
 });
 ctx.restore();
 return stage;
}
window.motionAtlas={lesson,muscleMesh,annotate};
})();
