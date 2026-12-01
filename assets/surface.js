(function(){
"use strict";
// Each part is a stack of elliptical sections perpendicular to its bone axis.
// Section coordinates are length fraction, half width, half depth and forward offset.
const unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const subtract=(a,b)=>a.map((v,i)=>v-b[i]);
const rings=new Map();
function circle(n){if(!rings.has(n))rings.set(n,Array.from({length:n},(_,i)=>[Math.cos(i*2*Math.PI/n),Math.sin(i*2*Math.PI/n)]));return rings.get(n)}
const pigment=new Map();
function rgb(c){if(!pigment.has(c))pigment.set(c,[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255));return pigment.get(c)}
// One periodic relief tile for both renderers. Its filtered levels suppress shimmer at a distance.
function makeFiberTile(){
 const size=128,levels=[new Uint8Array(size*size)],tau=Math.PI*2;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size,v=(y+.5)/size;
  const strand=u*9+.18*Math.sin(tau*(v+u))+.095*Math.sin(tau*(2*v-3*u));
  const groove=.5+.5*Math.cos(tau*strand);
  const fine=.5+.5*Math.sin(tau*(strand*2+.27*Math.cos(tau*(v+2*u))));
  const filament=.5+.5*Math.cos(tau*(strand*3+.32*Math.sin(tau*(2*v+u))));
  const variation=.65+.35*Math.cos(tau*(3*u-v));
  levels[0][y*size+x]=Math.round(144+24*groove-33*(1-groove)**4+40*(fine-.5)+26*(filament**4-.25)*variation+9*Math.sin(tau*(2*u-v)));
 }
 for(let w=size;w>1;w/=2){
  const src=levels.at(-1),next=new Uint8Array(w*w/4);
  for(let y=0;y<w/2;y++)for(let x=0;x<w/2;x++){
   const i=y*2*w+x*2;next[y*w/2+x]=Math.round((src[i]+src[i+1]+src[i+w]+src[i+w+1])/4);
  }
  levels.push(next);
 }
 return levels;
}
const fiberLevels=makeFiberTile(),fiberMean=fiberLevels.at(-1)[0];
function mesh(shapes){
 const vertices=[],indices=[],patches=[],finishes=[];
 for(const s of shapes){
  if(s.patch){
   const base=vertices.length/9,{verts,norms,colors,ind}=s.patch;
   if(s.patch.fiber)patches.push([base*3,s.patch.fiber]);
   for(let k=0;k<verts.length;k+=3)vertices.push(verts[k],verts[k+1],verts[k+2],norms[k],norms[k+1],norms[k+2],colors[k],colors[k+1],colors[k+2]);
   for(const idx of ind)indices.push(base+idx);
   continue;
  }
  let a=s.a,b=s.b,delta=subtract(b,a),len=Math.hypot(...delta),profile=s.profile;
  const n=s.sides||(profile?26:14);
  if(!profile){
   if(len<.0001){
    a=[a[0],a[1]-s.r,a[2]];delta=[0,2*s.r,0];len=2*s.r;
    profile=Array.from({length:11},(_,j)=>{const angle=Math.PI*j/10;return [(1-Math.cos(angle))/2,Math.max(.00005,Math.sin(angle)*s.r)]});
   }else{
    profile=[[0,.00005],[.001,s.r*.84],[Math.min(.10,.003/len),s.r],[1-Math.min(.10,.003/len),s.r],[.999,s.r*.84],[1,.00005]];
   }
  }
  const axis=unit(delta),reference=s.ref||(Math.abs(axis[0])>.94?[0,0,1]:[1,0,0]);
  const forward=unit(cross(reference,axis)),right=unit(cross(axis,forward)), cir=circle(n);
  const start=vertices.length/9,color=rgb(s.col);
  for(let k=0;k<profile.length;k++){
   const row=profile[k],prev=profile[Math.max(0,k-1)],next=profile[Math.min(k+1,profile.length-1)];
   const dy=(next[0]-prev[0])*len, dr=next[1]-prev[1], dd=(next[2]??next[1])-(prev[2]??prev[1]), df=(next[3]||0)-(prev[3]||0);
   for(let j=0;j<n;j++){
    const [cs,sn]=cir[j],rx=row[1],rz=row[2]??rx;
    const c=s.box?Math.sign(cs)*Math.sqrt(Math.abs(cs)):cs,t=s.box?Math.sign(sn)*Math.sqrt(Math.abs(sn)):sn;
    const nx=s.box?c*c*c:c,nz=s.box?t*t*t:t;
    const v=unit([rz*nx*dy,-(rz*nx*c*dr+rx*nz*t*dd+rx*nz*df),rx*nz*dy]);
    const hairOffset=s.hairline?(t*.034-.013)*Math.pow(1-row[0],2):0;
    for(let d=0;d<3;d++)vertices.push(a[d]+delta[d]*row[0]+axis[d]*hairOffset+right[d]*rx*c+forward[d]*(rz*t+(row[3]||0)));
    for(let d=0;d<3;d++)vertices.push(right[d]*v[0]+axis[d]*v[1]+forward[d]*v[2]);
    vertices.push(...color);
    if(k){const u=start+(k-1)*n+j,l=start+(k-1)*n+(j+1)%n;indices.push(u,l,u+n,l,l+n,u+n)}
   }
  }
  if(s.finish)finishes.push([start,vertices.length/9,s.finish]);
 }
 const fiber=new Float32Array(vertices.length/3);
 for(const [start,end,finish] of finishes)for(let j=start;j<end;j++)fiber[j*3+2]=-finish;
 for(const [offset,coords] of patches)fiber.set(coords,offset);
 return {v:new Float32Array(vertices),i:new Uint16Array(indices),fiber};
}
let renderer;
function init(){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,preserveDrawingBuffer:false});
 if(!gl)return null;
 const program=gl.createProgram();
 const vert=`attribute vec3 pos,norm,col,fiber;uniform vec3 center,right,up;uniform mediump vec3 eye;uniform vec2 scale;varying vec3 N,C,F;void main(){vec3 p=pos-center;gl_Position=vec4(dot(p,right)*scale.x,dot(p,up)*scale.y,-dot(p,eye)*.19,1.);N=norm;C=col;F=fiber;}`;
 const frag=`precision mediump float;varying vec3 N,C,F;uniform vec3 eye;uniform sampler2D fibers;void main(){vec3 n=normalize(N);vec3 l=normalize(vec3(-.48,.91,.66));float diff=max(0.,dot(n,l));float fill=max(0.,dot(n,normalize(vec3(.68,.43,-.8))));float rim=pow(1.-abs(dot(n,eye)),3.);float gloss=pow(max(0.,dot(n,normalize(l+eye))),30.);float grain=(texture2D(fibers,F.xy).r*255.-${fiberMean.toFixed(1)})/124.;float metal=max(0.,-F.z);vec3 refl=reflect(-eye,n);float strip=pow(max(0.,1.-abs(refl.y-.38)),13.);gl_FragColor=vec4(C*(1.+max(0.,F.z)*grain)*(.56+.46*diff+.19*fill)+vec3(gloss*(.065+metal*.35)+rim*.047)+metal*strip*vec3(.25,.28,.29),1.);}`;
 for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);gl.attachShader(program,sh);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
 ['pos','norm','col'].forEach((k,j)=>{const loc=gl.getAttribLocation(program,k);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,j*12)});
 const fb=gl.createBuffer(),fl=gl.getAttribLocation(program,'fiber');gl.bindBuffer(gl.ARRAY_BUFFER,fb);
 gl.enableVertexAttribArray(fl);gl.vertexAttribPointer(fl,3,gl.FLOAT,false,0,0);
 const tile=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tile);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 fiberLevels.forEach((level,i)=>{const w=Math.sqrt(level.length);gl.texImage2D(gl.TEXTURE_2D,i,gl.LUMINANCE,w,w,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,level)});
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 const uniforms=Object.fromEntries(['right','up','eye','scale','center'].map(k=>[k,gl.getUniformLocation(program,k)]));
 return (ctx,m,cam)=>{
  if(gl.isContextLost())return false;
  const {w,h,dpr}=cam;
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  for(const k of ['center','right','up','eye'])gl.uniform3fv(uniforms[k],cam[k]);
  gl.uniform2f(uniforms.scale,cam.scale*2/w,cam.scale*2/h);
  gl.bindBuffer(gl.ARRAY_BUFFER,fb);gl.bufferData(gl.ARRAY_BUFFER,m.fiber,gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,m.v,gl.DYNAMIC_DRAW);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.i,gl.DYNAMIC_DRAW);
  gl.drawElements(gl.TRIANGLES,m.i.length,gl.UNSIGNED_SHORT,0);ctx.drawImage(canvas,0,0,w,h);return true;
 };
}
// Barycentric depth and interpolated lighting for browsers without a GPU context.
const raster=document.createElement('canvas');
let rasterImage=null, depths=null;
function sampleTile(level,u,v){
 const data=fiberLevels[level],size=128>>level,mask=size-1;
 const x=u*size-.5,y=v*size-.5,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
 const a=(iy&mask)*size,b=((iy+1)&mask)*size,left=ix&mask,right=(ix+1)&mask;
 return (data[a+left]*(1-fx)+data[a+right]*fx)*(1-fy)+(data[b+left]*(1-fx)+data[b+right]*fx)*fy;
}
function software(ctx,m,c){
 const dpi=Math.min(c.dpr,1.5),w=Math.round(c.w*dpi),h=Math.round(c.h*dpi);
 const rc=raster.getContext('2d');
 if(!rasterImage||raster.width!==w||raster.height!==h){
  raster.width=w;raster.height=h;rasterImage=rc.createImageData(w,h);depths=new Float32Array(w*h);
 }
 const pixels=rasterImage.data; pixels.fill(0);depths.fill(-Infinity);
 const {v,i}=m,points=new Float32Array(v.length/9*4),scale=c.scale*dpi;
 for(let j=0,k=0;j<v.length;j+=9,k+=4){
  const p=subtract(v.subarray(j,j+3),c.center),n=v.subarray(j+3,j+6);
  points[k]=w/2+scale*dot(p,c.right);points[k+1]=h/2-scale*dot(p,c.up);points[k+2]=dot(p,c.eye);
  points[k+3]=.59+.44*Math.max(0,dot(n,[-.40,.76,.50]))+.15*Math.max(0,dot(n,[.61,.38,-.70]));
  const finish=-m.fiber[j/3+2];
  if(finish>0){
   const reflectionY=2*dot(n,c.eye)*n[1]-c.eye[1];
   points[k+3]+=finish*.51*Math.pow(Math.max(0,1-Math.abs(reflectionY-.38)),13);
  }
 }
 for(let j=0;j<i.length;j+=3){
  const a=i[j]*4,b=i[j+1]*4,d=i[j+2]*4,ax=points[a],ay=points[a+1],bx=points[b],by=points[b+1],dx=points[d],dy=points[d+1];
  const area=(by-dy)*(ax-dx)+(dx-bx)*(ay-dy);if(Math.abs(area)<.0001)continue;
  const x0=Math.max(0,Math.floor(Math.min(ax,bx,dx))),x1=Math.min(w-1,Math.ceil(Math.max(ax,bx,dx)));
  const y0=Math.max(0,Math.floor(Math.min(ay,by,dy))),y1=Math.min(h-1,Math.ceil(Math.max(ay,by,dy)));
  const ix=(by-dy)/area, jx=(dy-ay)/area,col=i[j]*9+6;
  const fa=i[j]*3,fb=i[j+1]*3,fc=i[j+2]*3,F=m.fiber,isMuscle=F[fa+2]>0;
  let lod=0,mip=0;
  if(isMuscle){
   const iy=(dx-bx)/area,jy=(ax-dx)/area;
   const du=F[fa]-F[fc],dv=F[fa+1]-F[fc+1],eu=F[fb]-F[fc],ev=F[fb+1]-F[fc+1];
   lod=Math.max(0,Math.min(7,Math.log2(128*Math.max(Math.hypot(du*ix+eu*jx,dv*ix+ev*jx),Math.hypot(du*iy+eu*jy,dv*iy+ev*jy)))));
   mip=Math.floor(lod);
  }
  for(let y=y0;y<=y1;y++){
   let u=ix*(x0+.5-dx)+(dx-bx)*(y+.5-dy)/area,vv=jx*(x0+.5-dx)+(ax-dx)*(y+.5-dy)/area;
   for(let x=x0;x<=x1;x++,u+=ix,vv+=jx){
    const t=1-u-vv;if(u<0||vv<0||t<0)continue;
    const idx=y*w+x,z=u*points[a+2]+vv*points[b+2]+t*points[d+2];
    if(z<depths[idx])continue;depths[idx]=z;
    let light=255*(u*points[a+3]+vv*points[b+3]+t*points[d+3]);const o=idx*4;
    if(isMuscle){
     const s=u*F[fa]+vv*F[fb]+t*F[fc],r=u*F[fa+1]+vv*F[fb+1]+t*F[fc+1];
     const g=sampleTile(mip,s,r),filtered=g+(sampleTile(Math.min(mip+1,7),s,r)-g)*(lod-mip);
     light*=1+(filtered-fiberMean)/124*(u*F[fa+2]+vv*F[fb+2]+t*F[fc+2]);
     for(let ch=0;ch<3;ch++)pixels[o+ch]=light*(u*v[col+ch]+vv*v[i[j+1]*9+6+ch]+t*v[i[j+2]*9+6+ch]);
    }else{pixels[o]=light*v[col];pixels[o+1]=light*v[col+1];pixels[o+2]=light*v[col+2]}
    pixels[o+3]=255;
   }
  }
 }
 rc.putImageData(rasterImage,0,0);ctx.drawImage(raster,0,0,c.w,c.h);
}
window.motionSurface={mesh,draw(ctx,m,cam){if(renderer===undefined)renderer=init();if(!renderer||!renderer(ctx,m,cam))software(ctx,m,cam)}};
})();
