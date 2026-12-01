(function(){
'use strict';
const rubber=document.createElement('canvas');
rubber.width=rubber.height=160;
function floorTile(){
 const ctx=rubber.getContext('2d');
 ctx.fillStyle='#647174';ctx.fillRect(0,0,160,160);
 let seed=7163;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<3400;i++){
  const x=random()*160,y=random()*160,r=random()*1.3+.3;
  ctx.fillStyle=i%4?'rgba(34,48,50,.12)':'rgba(232,229,204,.26)';
  ctx.fillRect(x,y,r,r*.62);
 }
 ctx.fillStyle='#4f6062';ctx.fillRect(0,0,160,1.1);ctx.fillRect(0,0,1.1,160);
 ctx.fillStyle='#738083';ctx.fillRect(1,1,159,.7);ctx.fillRect(1,1,.7,159);
}
floorTile();
function create(){
 const background=document.createElement('canvas');
 const shadows=document.createElement('canvas');
 let cached='';
 function paint(ctx,w,h,pos,yaw,tilt){
  ctx.fillStyle='#e6e8e2';ctx.fillRect(0,0,w,h);
  // Orthographic wall and floor planes use the model's camera transform.
  function plane(origin,u,v,draw){
   const a=pos(origin),b=pos(origin.map((x,i)=>x+u[i])),c=pos(origin.map((x,i)=>x+v[i]));
   const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1];
   if(Math.abs(ux*vy-uy*vx)<.01)return;
   ctx.save();ctx.transform(ux,uy,vx,vy,a[0],a[1]);draw();ctx.restore();
  }
  const edge=3.8,span=edge*2;
  function wall(horizontal,sign){
   const point=horizontal?[-edge,0,sign*edge]:[sign*edge,0,-edge];
   plane(point,horizontal?[1,0,0]:[0,0,1],[0,1,0],()=>{
    const plaster=ctx.createLinearGradient(0,0,0,4.8);
    plaster.addColorStop(0,'#a6b6b3');plaster.addColorStop(.38,horizontal?'#d5dcd7':'#d1d6cd');plaster.addColorStop(1,'#edf0e8');
    ctx.fillStyle=plaster;ctx.fillRect(0,0,span,5);
    ctx.fillStyle='#879995';ctx.fillRect(0,0,span,.079);
    ctx.fillStyle='#bdc9c4';ctx.fillRect(0,.08,span,.015);
    if(horizontal){
     // High frosted glass with deep sills and recessed aluminium mullions.
     ctx.fillStyle='#a5b2ac';ctx.fillRect(.22,1.04,span-.44,2.03);
     const glass=ctx.createLinearGradient(0,1.05,0,3.06);
     glass.addColorStop(0,'#c9d9d6');glass.addColorStop(.46,'#e0e9e5');glass.addColorStop(1,'#f7f6e9');
     ctx.fillStyle=glass;ctx.fillRect(.26,1.09,span-.52,1.94);
     for(let i=0;i<8;i++){const x=.23+i*(span-.46)/7;ctx.fillStyle='#a3b1ad';ctx.fillRect(x,1.06,.030,2);ctx.fillStyle='#d7dfd9';ctx.fillRect(x+.023,1.06,.011,2)}
     ctx.fillStyle='#b0bdb8';ctx.fillRect(.24,2.58,span-.48,.024);ctx.fillRect(.18,1.01,span-.36,.047);
    }else{
     for(let i=0;i<8;i++){const x=.18+i*.94;ctx.fillStyle=i%2?'#c6ccc1':'#cbd1c7';ctx.fillRect(x,.34,.88,2.59);
      ctx.fillStyle='#b9c2b7';ctx.fillRect(x,.34,.008,2.59)}
     for(const start of [.18,4.88]){
      for(let j=0;j<15;j++){const x=start+j*.056;ctx.fillStyle='#acb5a8';ctx.fillRect(x,.35,.014,2.57);ctx.fillStyle='#c0c6b9';ctx.fillRect(x+.014,.35,.008,2.57)}
     }
    }
   });
  }
  wall(true,Math.cos(yaw)>0?-1:1);wall(false,Math.sin(yaw)>0?-1:1);
  if(tilt>0)plane([-edge,0,-edge],[1,0,0],[0,0,1],()=>{
   const nearX=Math.sin(yaw)<0?-24:0,nearZ=Math.cos(yaw)<0?-24:0;
   ctx.save();ctx.scale(.76/160,.76/160);
   ctx.fillStyle=ctx.createPattern(rubber,'repeat');ctx.fillRect(nearX*160/.76,nearZ*160/.76,(span+24)*160/.76,(span+24)*160/.76);ctx.restore();
   const light=ctx.createLinearGradient(0,0,span,span);
   light.addColorStop(0,'rgba(230,238,224,.20)');light.addColorStop(.63,'rgba(213,226,210,.03)');light.addColorStop(1,'rgba(36,49,55,.12)');
   ctx.fillStyle=light;ctx.fillRect(nearX,nearZ,span+24,span+24);
  });
 }
 return (ctx,cam,pos,limbs,equipment)=>{
  const {w,h,dpr,center,scale,yaw,tilt}=cam,key=[w,h,dpr,...center,scale,yaw,tilt].join('|');
  if(key!==cached){
   background.width=Math.round(w*dpr);background.height=Math.round(h*dpr);
   const bg=background.getContext('2d');bg.setTransform(dpr,0,0,dpr,0,0);paint(bg,w,h,pos,yaw,tilt);cached=key;
  }
  ctx.drawImage(background,0,0,w,h);
  if(tilt<=.008||!limbs)return;
  // Project a soft silhouette from the shoulder, hip and limb centres onto the tiles.
  const sw=Math.ceil(w/2),sh=Math.ceil(h/2);
  if(shadows.width!==sw||shadows.height!==sh){shadows.width=sw;shadows.height=sh}
  const mask=shadows.getContext('2d');
  mask.setTransform(1,0,0,1,0,0);mask.clearRect(0,0,sw,sh);
  const o=pos([0,.002,0]),xAxis=pos([1,.002,0]),zAxis=pos([0,.002,1]);
  mask.setTransform((xAxis[0]-o[0])/2,(xAxis[1]-o[1])/2,(zAxis[0]-o[0])/2,(zAxis[1]-o[1])/2,o[0]/2,o[1]/2);
  mask.lineCap='round';mask.strokeStyle='#172a2c';
  function cast(a,b,r){
   mask.lineWidth=2*r;mask.beginPath();mask.moveTo(a[0]+a[1]*.24,a[2]-a[1]*.29);mask.lineTo(b[0]+b[1]*.24,b[2]-b[1]*.29);mask.stroke();
  }
  for(const part of equipment){
   const r=part.r??Math.max(...part.profile.map(row=>row[1]));
   if(r>.010)cast(part.a,part.b,r);
  }
  for(const limb of limbs){
   for(const [a,b,radius] of [[limb.h,limb.sh,.10],[limb.sh,limb.el,.044],[limb.el,limb.hand,.032],[limb.h,limb.k,.060],[limb.k,limb.ankle,.042]]){
    cast(a,b,radius);
   }
  }
  ctx.save();ctx.globalAlpha=.27;ctx.filter='blur(2px)';ctx.drawImage(shadows,0,0,sw*2,sh*2);ctx.restore();
  ctx.save();
  for(const limb of limbs){
   const foot=limb.ankle;
   if(foot[1]<.18){
    const [x,y]=pos([foot[0],.001,foot[2]+.04]);ctx.save();ctx.translate(x,y);ctx.scale(scale*.13,Math.max(2,scale*.12*Math.sin(tilt)));
    const shade=ctx.createRadialGradient(0,0,.04,0,0,1);shade.addColorStop(0,'rgba(22,28,29,.46)');shade.addColorStop(1,'rgba(22,28,29,0)');ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
   }
  }
  ctx.restore();
 };
}
window.motionStudio={create};
})();
