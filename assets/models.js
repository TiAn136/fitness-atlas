/* Local, dependency-free articulated movement studies. Coordinates are in metres:
   x is lateral, y is vertical and z is the direction the person faces. */
(() => {
  "use strict";
  const pi = Math.PI, sin = Math.sin, cos = Math.cos;
  const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
  const plus = (a,b) => a.map((v,i)=>v+b[i]);
  const minus = (a,b) => a.map((v,i)=>v-b[i]);
  const mul = (a,k) => a.map(v=>v*k);
  const mix = (a,b,k) => plus(a,mul(minus(b,a),k));
  const unit = a => mul(a,1/(Math.hypot(...a)||1));
  const dot = (a,b) => a.reduce((sum,v,i)=>sum+v*b[i],0);
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const rad = deg => deg*pi/180;
  const rotate = (p,t) => [p[0],p[1]*cos(t)-p[2]*sin(t),p[1]*sin(t)+p[2]*cos(t)];
  // Each family has an independent joint path. Equipment, stance, hand spacing
  // and bench angles are resolved from the selected original exercise name.
  const families = [
    [/引体向上/,'pullup','观察手固定在横杆上时，肩和躯干怎样靠近横杆。'],
    [/高位下拉|器械下拉/,'pulldown','手柄下降时观察肘的位置，并从正面比较握距。'],
    [/直臂下压/,'straight','留意上臂向身体两侧回落时，肘角变化较小。'],
    [/划船/,'row','侧面看上臂向后移动，再转到背面看肘部与躯干的距离。'],
    [/反向飞鸟|俯身飞鸟/,'reverse','双臂展开时，从斜后方观察上臂向两侧移动。'],
    [/腿弯举/,'legcurl','侧面观察小腿绕膝关节向后转动。'],
    [/弯举/,'curl','看前臂如何绕肘关节转动，并比较上臂与前臂的运动。'],
    [/双杠/,'dip','观察双手支撑时，身体上升与肘部伸展的关系。'],
    [/窄距俯卧撑|俯卧撑/,'pushup','从侧面看肩和髋一起升降，从正面看双手间距。'],
    [/卧推|推胸/,'press','对照起止位置，观察上臂靠拢、肘逐渐伸展的过程。'],
    [/夹胸/,'fly','沿手的弧线观察两臂合拢，再转到侧面比较夹胸方向。'],
    [/推举/,'overhead','观察两手从肩附近上移，以及肘部的伸展。'],
    [/前平举/,'front','从侧面看手臂由身前下方向前上方抬起。'],
    [/侧平举/,'side','转到正面，观察上臂离开躯干的方向。'],
    [/提拉/,'upright','观察肘带动上臂向外抬起时，手和肘的相对高度。'],
    [/颈后臂屈伸/,'neck','从侧面看上臂朝上时，前臂如何在头后移动。'],
    [/仰卧臂屈伸/,'skull','观察仰卧位下，前臂绕肘部转动的弧线。'],
    [/直杆下压|绳索臂屈伸/,'down','看手柄下移时，前臂如何从弯曲位置伸开。'],
    [/倒蹬机/,'legpress','观察脚踏板与髋之间的距离，比较膝部屈伸。'],
    [/箭步蹲/,'lunge','侧面比较前后脚的位置及两侧膝关节的变化。'],
    [/深蹲|哈克机/,'squat','从侧面观察下蹲与站起时，髋、膝怎样一起运动。'],
    [/硬拉/,'hinge','观察髋向后移与躯干前倾，切到侧面对照膝部弯曲程度。'],
    [/腿屈伸/,'legextend','从侧面观察坐姿下，小腿从屈膝位抬起的轨迹。'],
    [/臀冲|臀桥/,'bridge','观察足部与上背支撑时，骨盆的升降。'],
    [/髋外展/,'abduct','从正面观察膝部向两侧分开的路径。'],
    [/卷腹/,'crunch','观察胸廓朝骨盆靠近时，头肩抬离支撑面的过程。'],
    [/悬垂举腿/,'legraise','观察悬垂时大腿向前抬起以及骨盆转动。']
  ];
  function variants(name) {
    if(name.includes('罗马尼亚/传统')) return ['罗马尼亚硬拉','传统硬拉'];
    const match=name.match(/(杠铃\/哑铃\/史密斯|器械\/哑铃\/史密斯|杠铃\/哑铃片|哑铃\/龙门架|哑铃\/弹力带|器械\/绳索)/);
    return match ? match[0].split('/').map(x=>name.replace(match[0],x)) : [name];
  }
  const colors={body:'#ce997d',core:'#293c43',active:'#26776e',frame:'#8d9d9e',metal:'#34434a',grip:'#ccd2c8',pad:'#485957',band:'#c4804f'};
  const contours=new Map();
  function smoothContour(profile){
    const key=JSON.stringify(profile);if(contours.has(key))return contours.get(key);
    const rows=profile.map(([t,w,d=w,offset=0])=>[t,w,d,offset]),out=[];
    function slope(i,j){
      if(i===0||i===rows.length-1)return 0;
      const prev=rows[i-1],cur=rows[i],next=rows[i+1];
      const a=(cur[j]-prev[j])/(cur[0]-prev[0]),b=(next[j]-cur[j])/(next[0]-cur[0]);
      return a*b<=0?0:2*a*b/(a+b);
    }
    for(let i=0;i<rows.length-1;i++){
      const a=rows[i],b=rows[i+1],dt=b[0]-a[0];out.push(a);
      const middle=[a[0]+dt*.5];for(let j=1;j<4;j++)middle.push((a[j]+b[j])*.5+dt*(slope(i,j)-slope(i+1,j))*.125);
      out.push(middle);
    }
    out.push(rows.at(-1));contours.set(key,out);return out;
  }
  function build(name,id,p,grip,lesson=null) {
    const shapes=[], has=word=>name.includes(word);
    const line=(a,b,r,col)=>shapes.push({a,b,r,col});
    const ball=(a,r,col)=>line(a,a,r,col);
    const loft=(a,b,profile,col,sides,ref)=>shapes.push({a,b,profile,col,sides,ref});
    const bodyPart=(a,b,profile,col)=>loft(a,b,smoothContour(profile),col,36);
    const oval=(a,b,rx,rz,col,ref)=>loft(a,b,[[0,.0001],[.08,rx*.55,rz*.55],[.23,rx*.88,rz*.88],[.5,rx,rz],[.77,rx*.88,rz*.88],[.92,rx*.55,rz*.55],[1,.0001]],col,20,ref);
    const rod=(a,b,r,col=colors.frame,finish=.8)=>{line(a,b,r,col);shapes.at(-1).finish=finish};
    const pvc=(a,b,r=.018)=>rod(a,b,r,'#55676b',.43);
    function beam(a,b,wide,deep,col,finish=.24){
      loft(a,b,[[0,wide*.85,deep*.85],[.012,wide,deep],[.988,wide,deep],[1,wide*.85,deep*.85]],col,20);
      Object.assign(shapes.at(-1),{box:true,finish});
    }
    function bolt(a,b,r=.014){
      loft(a,b,[[0,r*.90],[.14,r],[.80,r],[1,r*.84]],'#adbbbc',6);shapes.at(-1).finish=.85;
    }
    const pad=(a,b,r=.075)=>{
      loft(a,b,[[0,r*.98,r*.34],[.018,r*1.31,r*.5],[.055,r*1.42,r*.58],[.945,r*1.42,r*.58],[.982,r*1.31,r*.5],[1,r*.98,r*.34]],'#34454a',32);
      shapes.at(-1).box=true;
      for(const fraction of [.065,.935]){
        loft(mix(a,b,fraction),mix(a,b,fraction+.005),[[0,r*1.424,r*.585],[1,r*1.424,r*.585]],'#738182',32);
        shapes.at(-1).box=true;
      }
    };
    const rig=(a,b)=>rod(a,b,has('弹力带')?.009:.0045,has('弹力带')?'#b87345':'#505d61',has('弹力带')?.02:.60);
    const dumb=(h,s=1)=>{
      const at=z=>plus(h,[0,0,z*s]);
      pvc(at(-.124),at(.124),.012*s);
      for(const z of [-.045,0,.045])rod(at(z-.003),at(z+.003),.013*s,'#9daaaa');
      for(const side of [-1,1]){
        loft(at(side*.058),at(side*.122),[[0,.038*s],[.13,.058*s],[.84,.058*s],[1,.048*s]],colors.metal,6);
        line(at(side*.122),at(side*.125),.026*s,'#82908c');
        bolt(at(side*.125),at(side*.128),.012*s);
      }
    };
    function bar(y,z,w=.62,x=0) {
      shapes.barCenter=[x,y,z];
      rod([x-w,y,z],[x+w,y,z],.014,'#acb9bb',1);
      for(const side of [-1,1]){
        const at=d=>[x+side*(w+d),y,z];
        rod(at(-.46),at(-.24),.0148,'#718182',.85);
        for(const d of [-.41,-.27])rod(at(d-.003),at(d+.003),.015,'#bdc5c0',.75);
        line(at(-.13),at(-.012),.023,'#bbc4c4');
        for(const d of [-.123,-.088])loft(at(d),at(d+.03),[[0,.010],[.015,.112],[.15,.124],[.85,.124],[.985,.113],[1,.010]],colors.metal,32);
        line(at(-.056),at(-.039),.035,'#a7b0a9');
        for(const d of [-.123,-.088]){
          rod(at(d+.029),at(d+.032),.102,'#47595b',.20);
          rod(at(d+.032),at(d+.034),.077,'#324347',.22);
          rod(at(d+.034),at(d+.036),.036,'#9aa9a8',.75);
        }
        bolt(at(-.012),at(-.007),.016);
      }
    }
    let hip=[0,.91,0], lean=0, seated=/坐姿|牧师|集中|器械弯举|器械推胸|蝴蝶机/.test(name)||['pulldown','legextend','legcurl','abduct'].includes(id);
    let hanging=['legraise','pullup'].includes(id), mat=id==='crunch'||id==='bridge'&&has('臀桥');
    let supine=id==='press'&&!has('推胸')||id==='skull';
    let single=has('单边')||has('集中');
    let bent=has('俯身')||has('单边');
    const upperArm=.292, forearm=.285, thighLength=.425, shinLength=.425;
    const spread=grip==='宽握'?.35:grip==='窄握'?.15:.245;
    const pushPalm=[0,.036+(has('手垫高')?.10:0),.56];
    const pushAnkle=[0,.134+(has('脚垫高')?.20:0),-.68];
    if(seated)hip=[0,.50,0];
    if(bent){lean=rad(57);hip=[0,.81,-.1]}
    if(has('集中'))lean=rad(23);
    if(supine){lean=rad(has('上斜')?-55:has('下斜')?-103:-90);hip=[0,has('下斜')?.65:.46,.04]}
    if(id==='press'&&has('推胸'))lean=rad(-9);
    if(hanging){
      const width=id==='legraise'?.24:spread;
      const reach=Math.sqrt(.572**2-(width-.17)**2-.105**2);
      hip=[0,2.11-.45-reach+(id==='pullup'?(reach-.069)*p:0),-.05-(id==='pullup'?.085*p:0)];
    }
    if(id==='dip'){lean=rad(31);hip=[0,1.18+.35+.215*p-.45*cos(lean),.06-.45*sin(lean)]}
    if(id==='squat'){lean=has('哈克')?-.23:rad(25*p);hip=[0,.90-.34*p,has('史密斯')?-.40*sin(lean)+.08*(cos(lean)-1):-.20*p]}
    if(id==='lunge'){hip=[0,.80-.26*p,.025+.035*p];lean=rad(8+9*p)}
    if(has('哈克')){lean=-.32;hip=[0,.86-.31*p,.035-.12*p]}
    if(id==='hinge'){lean=rad((has('传统')?56:65)*p);hip=[0,.90-(has('传统')?.31:.15)*p,-.34*sin(lean)]}
    if(id==='legpress'){hip=[0,.42,-.32];lean=-.65}
    if(id==='pushup') {
      const bodyLength=.849+.45,span=minus(pushPalm,pushAnkle),base=Math.hypot(span[1],span[2]);
      const handOffset=has('窄距')?-.03:.10,reach=.365+.208*p;
      const theta=Math.atan2(span[1],span[2])+Math.acos(clamp((base**2+bodyLength**2+handOffset**2-reach**2)/(2*base*bodyLength),-1,1));
      lean=pi/2-theta;hip=plus(pushAnkle,[0,.849*sin(theta),.849*cos(theta)]);
    }
    if(id==='bridge'){
      const pivot=mat?[0,.136,-.39]:[0,.465,-.35];
      lean=rad(mat?-88-26*p:-56-36*p);
      hip=minus(pivot,rotate([0,.45,0],lean));
    }
    if(mat&&id==='crunch'){hip=[0,.13,0];lean=rad(-88)}
    const local=(x,y,z)=>{
      if(id==='crunch'){
        // Keep the pelvis on the mat. Distribute the curl along the spine.
        const lower=Math.min(y,.09),middle=clamp(y-.09,0,.17),upper=Math.max(0,y-.26);
        const lumbar=lean+rad(13)*p,ribs=lean+rad(32)*p;
        const spine=plus(rotate([0,lower,0],lean),plus(rotate([0,middle,0],lumbar),rotate([0,upper,0],ribs)));
        return plus(hip,plus(spine,rotate([x,0,z],y<.09?lean:y<.26?lumbar:ribs)));
      }
      if(id==='bridge'&&y>.45){
        const shoulderSupport=plus(hip,rotate([0,.45,0],lean));
        return plus(shoulderSupport,rotate([x,y-.45,z],mat?-pi/2:Math.max(-pi/2,lean)));
      }
      if(id==='legraise'&&y<.18){
        const lumbar=plus(hip,[0,.18,0]),tilt=-rad(16)*p*clamp((.18-y)/.14,0,1);
        return plus(lumbar,rotate([x,y-.18,z],tilt));
      }
      return plus(hip,rotate([x,y,z],lean));
    };
    const torsoTop=local(0,.46,0),neck=local(0,.52,0),head=local(0,.635,.006);
    const waist=local(0,.18,0);
    // Resolve a bend in the plane towards the pole while keeping segment lengths.
    function chain(root,target,pole,l1,l2) {
      const axis=unit(minus(target,root)),len=clamp(Math.hypot(...minus(target,root)),.055,l1+l2-.001);
      const d=(len*len+l1*l1-l2*l2)/(2*len);
      const off=unit(minus(pole,mul(axis,dot(pole,axis))));
      return [plus(plus(root,mul(axis,d)),mul(off,Math.sqrt(Math.max(0,l1*l1-d*d)))),plus(root,mul(axis,len))];
    }
    const shoulders=[],hands=[],knees=[],feet=[];
    
    const pelvic=local(0,.035,0);
    const limbs=[],skin=lesson?'#d0b59c':colors.body, shirt=lesson?'#bbaa95':colors.active, shorts=lesson?'#b4a48f':colors.core, piping='#90c5b6';
    // Profiles follow the pelvis, lumbar waist, rib cage and clavicles.
    bodyPart(local(0,-.07,0),local(0,.16,0),[[0,.086,.068],[.16,.143,.099],[.48,.156,.109],[.8,.138,.095],[1,.118,.088]],shorts);
    const pelvis=shapes.at(-1);
    bodyPart(local(0,.09,0),local(0,.493,0),[[0,.126,.098],[.08,.14,.104],[.23,.13,.090],[.40,.139,.094],[.66,.172,.11,.007],[.79,.181,.115,.011],[.88,.179,.097],[.96,.139,.077],[1,.055,.059]],shirt);
    const torso=shapes.at(-1);
    if(!lesson)loft(local(0,.095,0),local(0,.115,0),[[0,.134,.101],[1,.137,.104]],'#365655');
    bodyPart(local(0,.462,0),local(0,.557,.009),[[0,.07,.063],[.27,.059,.052],[.80,.049,.05],[1,.055,.053]],skin);
    if(!lesson)loft(local(0,.482,0),local(0,.498,0),[[0,.079,.066],[.9,.062,.057],[1,.056,.055]],'#203f40');
    // Jaw and nose project forwards. The ears and cropped hair follow head orientation.
    bodyPart(local(0,.531,.01),local(0,.743,.01),[[0,.030,.036,.023],[.07,.048,.055,.017],[.18,.062,.065,.010],[.32,.072,.077,.007],[.51,.079,.085],[.68,.080,.086,-.004],[.84,.071,.077,-.004],[.96,.044,.055],[1,.002,.003]],skin);
    bodyPart(local(0,.649,.004),local(0,.75,.004),[[0,.076,.084,-.003],[.12,.082,.090],[.41,.081,.088],[.72,.066,.076],[.91,.044,.055],[1,.002,.003]],'#363738');
    shapes.at(-1).hairline=true;
    oval(local(0,.600,.099),local(0,.642,.091),.012,.018,skin);
    line(local(-.019,.582,.091),local(0,.580,.095),.0021,'#9e7162');
    line(local(0,.580,.095),local(.019,.582,.091),.0021,'#9e7162');
    for(const s of [-1,1]){
      oval(local(s*.074,.596,.001),local(s*.076,.638,.002),.012,.015,skin);
      oval(local(s*.083,.605,.001),local(s*.084,.627,.002),.004,.008,'#ad9989');
      oval(local(s*.020,.625,.095),local(s*.043,.626,.085),.0036,.0041,'#dfd7c9');
      ball(local(s*.032,.626,.093),.003,'#493f38');
      line(local(s*.018,.641,.094),local(s*.047,.641,.082),.0032,'#65554a');
      line(local(s*.021,.629,.095),local(s*.042,.629,.087),.0017,'#705e51');
      line(local(s*.118,.419,.078),local(s*.066,.475,.057),.003,lesson?'#b7a78f':piping);
      if(lesson){
        oval(local(s*.014,.459,.076),local(s*.129,.456,.060),.006,.008,'#cabea9');
        oval(local(s*.047,.543,.028),local(s*.018,.474,.060),.005,.006,'#c2b19a');
      }
    }
    for(const s of [-1,1]){
      const h=local(s*.096,0,0);
      const glide=id==='row'&&(!single||s>0)?p:0;
      const sh=local(s*(.170-.013*glide),.45,-.036*glide);
      let foot=[s*.14,.070,.055],pole=[0,0,1];
      if(seated||supine)foot=[s*(has('集中')?.27:.14),.07,.47];
      if(hanging)foot=[s*.115,h[1]-.82,-.08];
      if(id==='dip')foot=[s*.1,h[1]-.73,-.32];
      if(id==='lunge')foot=[s*.13,s<0?.15:.07,s*.32];
      if(id==='squat'&&has('哈克'))foot[2]=.28;
      if(id==='pushup'){foot=plus(pushAnkle,[s*.096,0,0]);pole=[0,1,0]}
      if(id==='bridge'||id==='crunch')foot=[s*.14,.07,id==='bridge'?.43:.61];
      if(id==='legpress')foot=[s*.14,.72+.23*p,.00+.31*p];
      if(id==='legraise'){const a=rad(82*p);foot=plus(h,[0,-.84*cos(a),.84*sin(a)]);}
      let [k,ankle]=chain(h,foot,pole,.425,.425);
      if(id==='legcurl'||id==='legextend'||id==='abduct'){
        const turn=rad(id==='abduct'?5+34*p:4);
        k=plus(h,[s*thighLength*sin(turn),0,thighLength*cos(turn)]);
        let a=id==='legextend'?rad(78*p):id==='legcurl'?rad(75*(1-p)-10*p):0;
        ankle=plus(k,[0,-shinLength*cos(a),shinLength*sin(a)]);
      }
      if(id==='bridge'||id==='crunch') [k,ankle]=chain(h,foot,[0,1,0],.425,.425);
      if(id==='legpress') [k,ankle]=chain(h,foot,[0,1,0],.425,.425);
      bodyPart(h,k,[[0,.084,.090],[.17,.091,.096],[.35,.087,.090],[.60,.070,.078],[.84,.051,.054],[1,.044,.048]],skin);
      const thigh=shapes.at(-1);
      if(!lesson)loft(h,mix(h,k,.57),[[0,.093,.094],[.23,.100,.103],[.48,.099,.104],[.82,.088,.098],[1,.081,.088]],shorts);
      if(!lesson)line(plus(mix(h,k,.12),[s*.092,0,0]),plus(mix(h,k,.55),[s*.081,0,0]),.0035,'#91b7a5');
      ball(k,.047,skin);
      bodyPart(k,ankle,[[0,.043,.046],[.11,.052,.054],[.30,.057,.064],[.45,.049,.055],[.68,.030,.037],[.88,.022,.027],[1,.023,.028]],skin);
      const calf=shapes.at(-1);
      for(const side of [-1,1])ball(plus(mix(k,ankle,.95),[side*.020,0,0]),.009,skin);
      loft(mix(k,ankle,.72),ankle,[[0,.032,.036],[.15,.032,.035],[1,.026,.031]],'#e4e6dc');
      const shoePitch=id==='pushup'?rad(112):id==='lunge'&&s<0?rad(47):id==='legextend'||id==='legcurl'?-Math.atan2(ankle[2]-k[2],k[1]-ankle[1]):id==='legpress'?rad(-53):0;
      const shoeAt=(x,y,z)=>plus(ankle,rotate([x,y,z],shoePitch));
      const footAt=(y,z)=>shoeAt(0,y,z);
      const shoe=[ [0,.022,.012],[.13,.043,.018],[.39,.042,.020],[.64,.047,.021],[.85,.044,.017],[1,.01,.009] ];
      loft(footAt(-.043,-.052),footAt(-.043,.151),shoe,'#e3e6d8');
      loft(footAt(-.022,-.052),footAt(-.033,.15),[[0,.022,.018],[.13,.043,.034],[.33,.044,.052],[.53,.042,.036],[.75,.046,.027],[.90,.037,.020],[1,.01,.008]],'#536e71');
      loft(footAt(-.052,-.049),footAt(-.052,.147),[[0,.021,.007],[.17,.041,.008],[.50,.041,.007],[.79,.045,.008],[1,.012,.004]],'#38494b',20);
      for(const edge of [-1,1]){
        line(shoeAt(edge*.038,-.027,-.022),shoeAt(edge*.042,-.023,.058),.003,'#98aaa4');
        line(shoeAt(edge*.042,-.023,.058),shoeAt(edge*.036,-.030,.108),.0028,'#98aaa4');
      }
      for(const z of [.038,.052,.066])line(shoeAt(-.020,.009-(z-.038)*.55,z),shoeAt(.020,.011-(z-.038)*.55,z+.006),.0025,'#d8ded2');
      knees.push(k);feet.push(ankle);
      let el, hand,tar=plus(sh,[s*.04,-.56,.06]),bend=[s*.4,-.24,-1];
      const angle=has('上斜')?.28:has('下斜')?-.25:0;
      const handDelta=(x,y,z)=>plus(sh,[s*x,y,z]);
      if(id==='pullup'||id==='legraise'){tar=[s*(id==='legraise'?.24:spread),2.11,.055];bend=[s*(spread+.12),-.32,-.34]}
      if(id==='pulldown'){tar=handDelta(spread-.17,Math.sqrt(.572**2-(spread-.17)**2-.12**2)*(1-p)+.045*p,.12+.05*p);bend=[s*(spread+.10),-.30,-.25]}
      if(id==='row'){
        const open=has('开肘')?.24:grip==='宽握'?.18:grip==='中握'?.08:.02;
        const x=single||has('开肘')?.23:spread;
        const dx=s*x-sh[0],reach=Math.sqrt(.572**2-dx**2-.035**2);
        const low=bent?plus(sh,[dx,-reach,.035]):plus(sh,[dx,-.035,reach]);
        const high=bent?plus(sh,[dx,-.17,-.16]):plus(sh,[dx,-.16,.15]);
        tar=mix(low,high,p);bend=[s*(open*3+.12),bent?.18:-.20,-1];
        if(has('T杆')){
          const pivot=[s*x,.06,-.72],start=plus(local(s*.17,.45,0),[s*(x-.17),-Math.sqrt(.572**2-(x-.17)**2-.035**2),.035]);
          tar=plus(pivot,mul(unit(minus(tar,pivot)),Math.hypot(...minus(start,pivot))));
        }
        if(single&&s===-1){tar=handDelta(.20,-.50,.10);bend=[-.15,-.3,-1]}
      }
      if(id==='reverse'||id==='fly'){
        let t=id==='reverse'?p:1-p;
        const theta=rad(-4+87*t),slope=rad(has('完全下夹')?-52:has('下斜')?-25:has('上斜')?26:0);
        const forward=bent?[0,-.998,.063]:[0,sin(slope),cos(slope)];
        const swing=a=>plus([s*sin(a),0,0],mul(forward,cos(a)));
        el=plus(sh,mul(swing(theta),upperArm));hand=plus(el,mul(swing(theta-rad(19)),forearm));
      }
      if(id==='curl'||id==='down'){
        let fixed=has('牧师')||has('集中')?.40:.05;
        el=plus(sh,mul(unit([s*.06,-cos(fixed),sin(fixed)]),upperArm));
        let a=id==='curl'?.12+(1.90*p)+fixed:1.58*(1-p)+.06;
        hand=plus(el,[0,-forearm*cos(a),forearm*sin(a)]);
        if(single&&s===-1){[el,hand]=chain(sh,plus(k,[0,.045,0]),[s,-.4,-1],upperArm,forearm)}
      }
      if(id==='front'||id==='side'||id==='straight'){
        let a=id==='straight'?rad(93*(1-p)+8):rad(7+77*p);
        let direction=id==='side'?[s*sin(a),-cos(a),.06]:[s*.04,-cos(a),sin(a)];
        direction=unit(direction);
        const tilt=id==='side'?[0,0,1]:[0,sin(a),cos(a)];
        const foreDir=unit(plus(direction,mul(tilt,.16)));
        el=plus(sh,mul(direction,upperArm));hand=plus(el,mul(foreDir,forearm));
      }
      if(id==='dip')tar=[s*.24,1.18,.06];
      if(id==='press'){
        const x0=has('窄距')?.025:.195,x1=has('哑铃')?.018:x0;
        if(supine){
          const z0=has('窄距')?.27:.21,z1=has('史密斯')?z0:.045;
          const y0=forearm-Math.sqrt(Math.max(.001,upperArm**2-x0**2-z0**2)),y1=Math.sqrt(.572**2-x1**2-z1**2);
          tar=mix(handDelta(x0,y0,z0),handDelta(x1,y1,z1),p);bend=[s*x0,-.16,z0];
        }else{tar=mix(handDelta(.19,-.06,.21),handDelta(.10,angle*.55,.55),p);bend=[s*.75,-.40,-.5]}
      }
      if(id==='pushup'){tar=plus(pushPalm,[s*(has('窄距')?.14:.27),0,0]);bend=[s*(has('窄距')?.25:.60),.30,-1]}
      if(id==='overhead'){const x=has('史密斯')?.16:.16-.13*p,z=has('史密斯')?.135:.135-.085*p;tar=handDelta(x,.14*(1-p)+Math.sqrt(.572**2-x*x-z*z)*p,z);bend=[s,-.60,-.2]}
      if(id==='upright'){
        const lift=rad(9+67*p);
        el=plus(sh,mul(unit([s*sin(lift),-cos(lift),.18]),upperArm));
        const gripX=s*.195,gripZ=sh[2]+.13;
        const drop=Math.sqrt(forearm**2-(gripX-el[0])**2-(gripZ-el[2])**2);
        hand=[gripX,el[1]-drop,gripZ];
      }
      if(id==='neck'||id==='skull'){
        el=handDelta(id==='neck'?-.06:.01,.27,id==='neck'?-.065:0);
        let a=rad(128*(1-p)+(id==='neck'?24:12));hand=plus(el,[0,.28*cos(a),-.28*sin(a)]);
      }
      if(id==='hinge'){el=plus(sh,mul(unit([s*.06,-1,.05]),upperArm));hand=plus(el,mul(unit([s*.03,-1,.07]),forearm))}
      if(id==='squat'){tar=has('哑铃')?local(s*.068,.33,.18):local(s*.30,.40,-.08);bend=[s*.45,-1,0]}
      if(id==='lunge')tar=handDelta(.02,-.55,.04);
      if(id==='crunch'){tar=local(s*.12,.52,.11);bend=[s,.12,.15]}
      if(id==='bridge'){tar=mat?[s*.27,.030,.11]:plus(hip,[s*.22,.085,.01]);bend=mat?[s*.45,-.04,0]:[s*.6,-.8,-.2]}
      if(['legpress','legextend','legcurl','abduct'].includes(id))tar=plus(hip,[s*.21,.06,.11]);
      if(!el)[el,hand]=chain(sh,tar,bend,.292,.285);
      bodyPart(sh,el,[[0,.051,.054],[.14,.059,.062],[.32,.051,.056],[.55,.051,.055],[.75,.043,.049],[.95,.033,.036],[1,.031,.034]],skin);
      const arm=shapes.at(-1);
      ball(sh,lesson?.058:.064,shirt);
      if(!lesson)loft(sh,mix(sh,el,.37),[[0,.061,.064],[.24,.065,.067],[.61,.065,.067],[.94,.062,.064],[1,.061,.063]],shirt);
      ball(el,.037,skin);
      bodyPart(el,hand,[[0,.031,.034],[.13,.040,.043],[.31,.043,.046],[.52,.036,.040],[.78,.024,.028],[.93,.021,.024],[1,.021,.021]],skin);
      const forearmPart=shapes.at(-1);
      limbs.push({s,sh,el,hand,h,k,ankle,arm,thigh,forearmPart,calf});
      const wrist=mix(el,hand,.92);
      ball(hand,.024,skin);
      oval(wrist,plus(hand,mul(unit(minus(hand,el)),.033)),.029,.027,skin);
      const relaxed=id==='pushup'||id==='row'&&single&&s===-1||id==='bridge'&&mat;
      if(relaxed)oval(plus(hand,[0,-.014,-.016]),plus(hand,[0,-.020,.040]),.029,.016,skin);
      const wristAxis=unit(minus(hand,el)),handleAxis=has('哑铃')&&!has('片')?[0,0,1]:[1,0,0];
      const across=unit(minus(handleAxis,mul(wristAxis,dot(wristAxis,handleAxis))));
      const inward=unit(cross(wristAxis,across));
      const palm=(x,y,z)=>plus(hand,relaxed?[x,y,z]:plus(mul(across,x),plus(mul(wristAxis,-y),mul(inward,z))));
      for(let f=0;f<4;f++){
        const offset=s*(f-1.5)*.011,knuckle=palm(offset,-.011,.012);
        const length=[.95,1,.93,.76][f],middle=palm(offset,relaxed?-.016:-.027,relaxed?.032*length:.021);
        const tip=palm(offset,relaxed?-.019:-.033,relaxed?.057*length:-.005);
        const distal=mix(middle,tip,.56);
        line(knuckle,middle,.0065,skin);ball(middle,.0066,skin);
        line(middle,distal,.0058,skin);line(distal,tip,.0048,skin);
      }
      oval(palm(-s*.018,.010,.007),palm(-s*.029,-.017,.017),.010,.011,skin);
      shoulders.push(sh);hands.push(hand);
    }
    const center=mix(hands[0],hands[1],.5);
    const equipmentStart=shapes.length;
    if(seated||supine||has('臀冲')||id==='legpress'||single&&has('划船')){
      let y=hip[1]-.092;
      if(supine){
        pad(local(0,-.22,-.13),local(0,.065,-.13),.114);
        pad(local(0,.075,-.13),local(0,.74,-.13),.115);
        beam(local(0,-.20,-.207),local(0,.70,-.207),.025,.018,'#495b60');
        for(const t of [-.14,.49]){
          const support=local(0,t,-.193),base=[0,.032,support[2]];
          beam(base,support,.027,.025,'#53666a');
          beam([-.22,.032,base[2]],[.22,.032,base[2]],.028,.024,'#4a6062');
          for(const side of [-1,1]){
            beam([side*.19,.027,base[2]],[side*.235,.027,base[2]],.032,.027,'#394446');
            bolt(plus(support,[side*.024,0,0]),plus(support,[side*.031,0,0]),.012);
          }
        }
      }
      else if(has('臀冲')){
        pad([-.34,.356,-.35],[.34,.356,-.35],.092);
        for(const side of [-1,1])pvc([side*.23,.025,-.35],[side*.23,.33,-.35],.025);
      }
      else if(id==='legpress'){
        const seat=local(0,0,-.10);
        pad(plus(seat,[0,-.06,-.08]),plus(seat,[0,-.06,.19]),.12);
        pad(local(0,.02,-.13),local(0,.58,-.13),.115);
        pvc([0,.02,seat[2]],plus(seat,[0,-.08,0]),.025);
      }
      else if(single&&has('划船')){let hh=hands[0];pad([hh[0],hh[1]-.055,hh[2]-.59],[hh[0],hh[1]-.055,hh[2]+.12],.097);
        for(const z of [hh[2]-.50,hh[2]+.045]){pvc([hh[0],.025,z],[hh[0],hh[1]-.085,z],.021);pvc([hh[0]-.15,.025,z],[hh[0]+.15,.025,z],.021)}}
      else {pad([-.15,y,.03],[.15,y,.03]);pvc([0,.02,0],[0,y,0]);if(id==='press'||id==='legpress')pad(local(0,.1,-.09),local(0,.43,-.09))}
    }
    if(has('牧师'))pad([-.2,.78,.23],[.2,.78,.23]);
    if(hanging){
      rod([-.59,2.11,.055],[.59,2.11,.055],.016,'#849496',.9);
      for(const side of [-1,1]){
        const x=side*.56;
        beam([x,.030,-.14],[x,2.17,-.14],.028,.033,'#394c50');
        beam([x,2.11,-.17],[x,2.11,.080],.028,.027,'#46595c');
        beam([x,1.88,-.14],[x,2.085,.043],.014,.016,'#516568');
        beam([x,.037,-.42],[x,.037,.33],.054,.023,'#405357');
        for(const z of [-.38,.29]){
          beam([x,.012,z-.042],[x,.012,z+.042],.059,.012,'#303b3d');
          bolt([x,.060,z],[x,.069,z]);
        }
        for(const y of [1.94,2.09])bolt([x,y,-.108],[x,y,-.097]);
        const gx=hands[side>0?1:0][0];
        rod([gx-.061,2.11,.055],[gx+.061,2.11,.055],.017,'#454e4d',.25);
        for(const d of [-.060,.060])rod([gx+d-.002,2.11,.055],[gx+d+.002,2.11,.055],.0178,'#b3bcb8',.66);
      }
    }
    if(id==='dip')for(const s of [-1,1]){pvc([s*.24,1.18,-.25],[s*.24,1.18,.30],.025);pvc([s*.24,0,.28],[s*.24,1.18,.28])}
    if(id==='pushup'&&(has('垫高'))) {
      const f=has('脚垫高'),y=(f?.20:.10)-.04,z=f?pushAnkle[2]-.075:pushPalm[2]+.012;
      pad([-.34,y,z],[.34,y,z],.07);
    }
    if(id==='bridge'&&has('杠铃'))bar(hip[1]+.07,hip[2]+.02);
    else if(id==='squat'&&!has('哑铃')&&!has('哈克'))bar(center[1],center[2]);
    else if(!['squat','bridge'].includes(id)&&(/杠铃|史密斯/.test(name)||id==='hinge'&&!/弹力带|哑铃/.test(name)))bar(center[1],center[2]);
    if(has('哑铃')||has('集中')||has('牧师')){
      if(has('哑铃片'))ball(center,.088,colors.metal);
      else if(id==='squat'||id==='neck')dumb(center,1.15);
      else hands.forEach((h,i)=>{if(!single||i===1)dumb(h)});
    }
    if(has('史密斯'))for(const s of [-1,1]){
      const x=s*.50,z=center[2];
      rod([x,.045,z],[x,1.97,z],.018,'#b7c3c5',1);
      beam([x,.04,z-.24],[x,.04,z+.22],.048,.029,'#415256');
      beam([x,.05,z-.12],[x,1.99,z-.12],.027,.032,'#485b5f');
      beam([x,1.96,z-.15],[x,1.96,z+.04],.032,.025,'#485b5f');
      rod([x,center[1]-.048,z],[x,center[1]+.048,z],.028,'#66797d',.6);
    }
    if(has('哈克'))for(const s of [-1,1]){
      const trackZ=y=>-.22+(y-.86)*(.12/.31);
      pvc([s*.29,.15,trackZ(.15)],[s*.29,1.55,trackZ(1.55)],.026);
      pad(local(s*.15,.08,-.13),local(s*.15,.45,-.13),.08);
    }
    if(has('T杆')){
      const pivot=[0,.06,-.72],shaft=unit(minus(center,pivot));
      pvc(pivot,plus(center,mul(shaft,.16)),.022);pvc(hands[0],hands[1],.015);
      line(plus(center,mul(shaft,.04)),plus(center,mul(shaft,.072)),.095,colors.metal);
    }
    const isCable=/龙门架|绳索|高位下拉/.test(name);
    if(isCable||has('弹力带')){
      if(id==='abduct')rig(knees[0],knees[1]);
      else if(id==='pullup') {rig([0,2.11,.055],knees[1]);rig([.06,2.11,.055],knees[1])}
      else if(id==='bridge') {rig(feet[0],hip);rig(hip,feet[1])}
      else if(id==='pulldown'){pvc(hands[0],hands[1],.018);rig([0,2.03,.13],center);pvc([0,.03,.60],[0,2.03,.60]);pvc([0,2.03,.60],[0,2.03,.13])}
      else for(let i=0;i<2;i++){
        const s=i?1:-1;let anchor=[s*.16,.06,.06];
        if(['down','straight','pulldown'].includes(id))anchor=[s*.05,1.97,.55];
        else if(id==='row'&&!bent||id==='reverse')anchor=[s*.35,1.26,.80];
        else if(id==='fly')anchor=[s*.70,has('上斜')?.18:has('下')?1.70:1.35,-.37];
        rig(anchor,hands[i]);if(isCable){pvc([anchor[0],.04,anchor[2]],anchor);rig(anchor,[.40,1.52,.65])}
      }
    }
    if(isCable){
      const x=id==='pulldown'?0:.40,z=id==='pulldown'?.59:.65;
      const travel=id==='pulldown'?Math.max(0,(2.03-center[1])*.33):p*.16;
      beam([x,.045,z-.15],[x,.045,z+.15],.16,.033,'#43555a');
      for(const side of [-1,1])rod([x+side*.083,.08,z],[x+side*.083,1.47,z],.008,'#aebcbe',1);
      for(let i=0;i<9;i++){
        const y=.091+i*.034+(i>=6?travel:0);
        beam([x-.116,y,z],[x+.116,y,z],.064,.015,'#41494b');
      }
      rod([x,.37+travel,z],[x,1.50,z],.006,'#68787a',.65);
      const anchors=id==='pulldown'?[[0,2.03,.13],[0,2.03,.60]]:[ [x,1.52,z] ];
      if(id==='pulldown'){rig([0,2.07,.13],[0,2.07,.60]);rig([0,2.03,.63],[0,.38+travel,z])}
      for(const [ax,ay,az] of anchors){
        rod([ax-.015,ay,az],[ax+.015,ay,az],.044,'#435155',.26);
        bolt([ax+.015,ay,az],[ax+.023,ay,az],.013);
      }
    }
    if(has('器械')||has('蝴蝶机'))for(let i=0;i<2;i++){
      const s=i?1:-1,front=has('推胸')?-.25:.48;
      if(/腿屈伸|腿弯举/.test(name)){pad(plus(feet[i],[0,.07,0]),plus(feet[i],[s*.10,.07,0]),.039);pvc(knees[i],feet[i]);continue}
      if(id==='bridge'){pad([-.20,hip[1]+.1,.08],[.20,hip[1]+.1,.08],.04);pvc([s*.30,.1,.4],[s*.20,hip[1]+.1,.08]);continue}
      const lever=[s*.48,id==='pulldown'?1.52:.90,front];pvc([s*.48,.03,front],lever);
      const [hinge]=chain(lever,hands[i],[s,0,-1],.53,.53);
      pvc(lever,hinge,.014);pvc(hinge,hands[i],.014);
    }
    if(id==='legpress'){
      const footCenter=mix(feet[0],feet[1],.5);
      const plate=(x,y,z)=>plus(footCenter,plus([x,0,0],rotate([0,y,z],rad(-53))));
      pad(plate(-.30,-.095,.04),plate(.30,-.095,.04),.095);
      for(const s of [-1,1])pvc([s*.32,.64,-.10],[s*.32,1.04,.44],.023);
    }
    shapes.equipment=shapes.slice(equipmentStart);
    if(lesson){
      const l=limbs[1], pose={joints:{肩胛:[waist,local(.095-.016*p,.398,-.083-.026*p),l.sh],肩:[l.h,l.sh,l.el],肘:[l.sh,l.el,l.hand],髋:[l.sh,l.h,l.k],膝:[l.h,l.k,l.ankle],
        躯干:[l.h,waist,neck],骨盆:[l.k,l.h,waist]}};
      window.motionAtlas.muscleMesh(shapes,pose,{local,torso,pelvis,limbs,single},lesson);
      shapes.pose=pose;
    }
    const movingSide=limbs[1];
    shapes.limbs=limbs;
    shapes.landmarks={el:movingSide.el,hand:movingSide.hand,sh:movingSide.sh,hip:movingSide.h,knee:movingSide.k,ankle:movingSide.ankle,bar:shapes.barCenter};
    return shapes;
  }
  const style = document.createElement('style');
  style.textContent = `
  .mv-panel{border:1px solid #c8d5d4;border-radius:18px;overflow:hidden;background:#fafcfb;color:#243e45;font:15px/1.5 system-ui,"Microsoft YaHei",sans-serif}
  .mv-top,.mv-controls,.mv-stage,.mv-bottom{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:11px 16px}
  .mv-top{background:#edf2f0;justify-content:space-between}.mv-top b{font-weight:650;font-size:15px}
  .mv-top select,.mv-controls button,.mv-stage button{font:inherit;color:#25484b;background:white;border:1px solid #c9d5d1;border-radius:8px;padding:5px 10px;cursor:pointer;min-height:34px}
  .mv-panel button:focus-visible,.mv-panel input:focus-visible,.mv-panel select:focus-visible,.mv-panel canvas:focus-visible{outline:3px solid #328b79;outline-offset:-2px}
  .mv-controls button:first-child{background:#165953;color:white;border-color:#165953;min-width:70px}
  .mv-stage{padding-top:0}.mv-stage button{background:transparent;border-color:#dce3e0;font-size:13px}
  .mv-stage button[aria-pressed=true]{background:#dceddf;color:#214c40}
  .mv-panel canvas{display:block;width:100%;height:clamp(270px,42vh,420px);touch-action:none;cursor:grab}
  .mv-panel canvas:active{cursor:grabbing}.mv-controls label{display:flex;gap:8px;align-items:center;flex:1;min-width:150px}
  .mv-controls input{accent-color:#14675d;width:100%;min-width:60px}.mv-bottom{border-top:1px solid #d8e1dd;align-items:flex-start;justify-content:space-between}
  .mv-bottom span{font-size:13px;color:#49615e}.mv-headopts{display:flex;flex-wrap:wrap;gap:6px}.mv-top select{max-width:100%}
  `;
  style.textContent+=`
  .mv-headopts button{font:inherit;border:1px solid #bdcec3;background:white;border-radius:7px;padding:4px 12px}.mv-headopts button[aria-pressed=true]{background:#214b41;color:white}
  .mv-live{padding:10px 16px;background:#eef2eb;display:flex;align-items:flex-start;gap:14px;flex-wrap:wrap;border-block:1px solid #d9e2d7}.mv-live [data-stage]{font-weight:700;color:#235951}.mv-live [data-pairs]{display:flex;gap:5px 17px;flex-wrap:wrap}.mv-live [data-pairs] span{font-size:14px}.mv-live i{width:9px;height:9px;border-radius:50%;display:inline-block;margin:0 4px 0 6px}.mv-live[hidden]{display:none}.mv-live button{border:1px solid #ccdad1;background:#fff;color:#284639;padding:4px 8px;border-radius:6px;font-size:14px}.mv-live button[aria-pressed=true]{outline:2px solid #298679;background:#f0faf4}
  `;
  document.head.append(style);
  const lastFrame=120;
  function addSceneExpansion(host,controls){
    const open=document.createElement('button');
    open.type='button';open.textContent='放大场景';open.setAttribute('aria-haspopup','dialog');controls.append(open);
    open.onclick=()=>{
      const dialog=document.createElement('dialog');dialog.className='mv-theater';dialog.setAttribute('aria-label','放大三维场景');
      const close=document.createElement('button');close.type='button';close.textContent='返回阅读';close.onclick=()=>dialog.close();
      const bar=document.createElement('div');bar.className='mv-theater-bar';bar.append(close);
      host.before(dialog);dialog.append(bar,host);open.hidden=true;
      dialog.addEventListener('close',()=>{dialog.before(host);dialog.remove();open.hidden=false;open.focus({preventScroll:true})},{once:true});
      dialog.showModal();close.focus({preventScroll:true});
    };
  }
  const trackInfo={
    el:['肘','#a44317'],hand:['手','#5146aa'],sh:['肩','#12645e'],
    hip:['髋','#12645e'],knee:['膝','#a44317'],ankle:['踝','#5146aa'],bar:['杠铃中心','#195aaa']
  };
  function drawTrack(ctx,points,current,color,project){
    ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
    ctx.beginPath();
    points.forEach((p,i)=>{const [x,y]=project(p);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});
    ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
    const [x,y]=project(current);ctx.beginPath();ctx.arc(x,y,4,0,2*pi);ctx.fillStyle=color;ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
  }
  function mountFrameNotes(box,actionName,capture,restore){
    const storageKey='fitness.frame-notes.v1.'+actionName;
    const note=box.querySelector('input'),list=box.querySelector('[data-marks]'),status=box.querySelector('[role=status]');
    const read=()=>{try{const records=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(records)?records:[]}catch{return []}};
    function save(records){
      try{localStorage.setItem(storageKey,JSON.stringify(records));render();return true}
      catch{status.textContent='浏览器未能保存此更改。';return false}
    }
    function render(){
      const records=read();list.replaceChildren();
      for(const mark of records){
        const row=document.createElement('div'),go=document.createElement('button'),del=document.createElement('button');
        go.type=del.type='button';go.textContent=mark.chosen+' · 第 '+(mark.frame+1)+' 帧'+(mark.note?' · '+mark.note:'');
        go.onclick=()=>{restore(mark);status.textContent='已定位到标记的姿势和视角。'};
        del.textContent='删除';del.setAttribute('aria-label','删除标记 '+go.textContent);
        del.onclick=()=>{if(save(read().filter(item=>item.id!==mark.id)))status.textContent='已删除标记。'};
        row.append(go,del);list.append(row);
      }
      box.querySelector('summary').textContent='帧标记（'+records.length+'）';
    }
    box.querySelector('[data-save]').onclick=()=>{
      const mark={...capture(),id:Date.now().toString(36)+Math.random().toString(36).slice(2),note:note.value.trim()};
      if(save([...read(),mark])){note.value='';status.textContent='已保存第 '+(mark.frame+1)+' 帧。'}
    };
    render();
  }
  window.mountModel = (container, actionName, comparison=null) => {
    if(typeof container==='string')container=document.querySelector(container);
    if(!container)return;
    if(typeof container.mvCleanup==='function')container.mvCleanup();
    const family=families.find(([test])=>test.test(actionName));
    if(!family){container.textContent='此条目尚无对应的动作模型。';return}
    const [,id,tip]=family,options=variants(actionName);
    const root=document.createElement('section');root.className='mv-panel';
    root.innerHTML=`<div class="mv-top"><b>三维动作检视</b><div class="mv-headopts"><button type="button" data-layer aria-pressed="true">肌肉与关节</button></div></div>
      <canvas tabindex="0" role="img"></canvas>
      <div class="mv-live"><span data-stage></span><div data-pairs></div></div>
      <div class="mv-controls"><button type="button" data-run>播放</button><label>进度<input aria-label="动作进度" type="range" min="0" max="120" step="1" value="20"></label><button type="button" data-zoom="-1" aria-label="缩小模型">−</button><button type="button" data-zoom="1" aria-label="放大模型">＋</button></div>
      <div class="mv-inspect"><div class="mv-tools"><button type="button" data-step="-1">上一帧</button><span data-frame></span><button type="button" data-step="1">下一帧</button>
      <label>速度 <select data-speed><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1" selected>1×</option></select></label></div>
      <div class="mv-stage"><span>关键姿势</span><button type="button" data-phase="0">起始</button><button type="button" data-phase=".5">转折</button><button type="button" data-phase=".75">返回途中</button></div>
      <div class="mv-stage"><span>视角</span><button type="button" data-view="0.55">斜前方</button><button type="button" data-view="0">正面</button><button type="button" data-view="1.5707963267948966">侧面</button><button type="button" data-view="2.55">斜后方</button><button type="button" data-lock aria-pressed="false">锁定视角</button></div>
      <div class="mv-stage" data-tracks aria-label="显示运动轨迹"><span>运动轨迹</span></div><small data-path-hint hidden>线条为完整路径，圆点为当前帧的位置。</small>
      <details class="mv-notes"><summary>帧标记</summary><div class="mv-tools"><label>备注 <input maxlength="160" placeholder="例如：复查转折时的肘部位置"></label><button type="button" data-save>标记这一帧</button></div><small>保存在当前浏览器。点击标记可恢复姿势、视角和轨迹。</small><div data-marks></div><span role="status"></span></details></div>
      <div class="mv-bottom"><strong></strong><span>本站绘制 · 拖动旋转，滚轮缩放</span></div>`;
    root.querySelector('strong').textContent=tip;
    const canvas=root.querySelector('canvas'),range=root.querySelector('input'),run=root.querySelector('[data-run]');
    canvas.setAttribute('aria-label',actionName+'的立体动作示意。方向键旋转，空格切换播放。');
    container.replaceChildren(root);
    let chosen=options[0],grip=actionName.includes('宽握')?'宽握':actionName.includes('窄握')?'窄握':'中握',yaw=['press','row','hinge','legpress','pushup'].includes(id)?1.04:.55,tilt=.115,zoom=1,phase=.17,playing=false,raf=0,last=0;
    let sizing=null,meshKey=null,surfaceMesh=null,pose=null,sceneLimbs=null,sceneEquipment=null,anatomy=true,lesson=null,lastPanel='',focusSite='';
    const studio=window.motionStudio.create();
    let locked=false,speed=1,paths=null,landmarks=null;
    const enabledTracks=new Set(),speedSelect=root.querySelector('[data-speed]'),lock=root.querySelector('[data-lock]');
    const phaseButtons=[...root.querySelectorAll('[data-phase]')];
    const captions={squat:['准备位','下蹲最低点','起身途中'],press:['屈肘起始','推至顶点','回落途中'],row:['伸臂起始','拉至顶点','放回途中']};
    if(captions[id])phaseButtons.forEach((btn,i)=>btn.textContent=captions[id][i]);
    function configureTracks(){
      paths=null;
      const lower=['squat','lunge','hinge','legpress','legextend','legcurl','bridge','abduct','legraise'].includes(id);
      const keys=lower?['hip','knee','ankle']:['el','hand','sh'];
      if(build(chosen,id,0,grip).barCenter)keys.push('bar');
      const group=root.querySelector('[data-tracks]');
      for(const old of group.querySelectorAll('button'))old.remove();
      for(const k of enabledTracks)if(!keys.includes(k))enabledTracks.delete(k);
      for(const k of keys){
        const [label,color]=trackInfo[k],btn=document.createElement('button');
        btn.type='button';btn.textContent=label;btn.dataset.track=k;btn.style.setProperty('--track-color',color);
        btn.setAttribute('aria-pressed',String(enabledTracks.has(k)));
        btn.onclick=()=>{if(enabledTracks.has(k))enabledTracks.delete(k);else enabledTracks.add(k);btn.setAttribute('aria-pressed',String(enabledTracks.has(k)));draw()};
        group.append(btn);
      }
    }
    const toggleLayer=root.querySelector('[data-layer]'),phaseLabel=root.querySelector('[data-stage]'),pairs=root.querySelector('[data-pairs]');
    let lens=null;
    const fiberSelect=document.createElement('select');
    fiberSelect.setAttribute('aria-label','肌纤维特写');
    fiberSelect.title='选择肌肉可查看随动作变化的纤维束走向';
    if(!comparison)root.querySelector('.mv-headopts').append(fiberSelect);
    if(!comparison)addSceneExpansion(root,root.querySelector('.mv-headopts'));
    function leaveLens(){
      if(lens){[yaw,tilt,zoom]=lens.previous;lens=null}
      fiberSelect.value='';
    }
    fiberSelect.onchange=()=>{
      const muscle=fiberSelect.value;
      if(!muscle){leaveLens();draw();return}
      if(focusSite){focusSite='';lastPanel='';draw()}
      const sites=pose.muscles[muscle];if(!sites?.length)return;
      const eye=[sin(yaw)*cos(tilt),sin(tilt),cos(yaw)*cos(tilt)];
      const index=sites.reduce((best,site,i)=>dot(site.normal,eye)>dot(sites[best].normal,eye)?i:best,0);
      const normal=sites[index].normal;
      lens={muscle,index,previous:lens?.previous||[yaw,tilt,zoom]};
      if(!locked){yaw=Math.atan2(normal[0],normal[2]);tilt=Math.asin(clamp(normal[1],-.90,.90))}
      zoom=1;draw();
    };
    pairs.onclick=e=>{
      const button=e.target.closest('[data-site]');if(!button)return;
      leaveLens();focusSite=focusSite===button.dataset.site?'':button.dataset.site;lastPanel='';draw();
    };
    const refreshLesson=()=>{
      lesson=window.motionAtlas.lesson(id,chosen,grip);lastPanel='';
      if(!comparison){
        fiberSelect.replaceChildren(new Option('肌纤维特写',''),...Object.keys(lesson.colors).map(m=>new Option(m+' · 纤维',m)));
        if(lens&&!lesson.colors[lens.muscle])leaveLens();
        fiberSelect.value=lens?.muscle||'';fiberSelect.disabled=!anatomy;
      }
    };
    if(id==='row'){
      if(/杠铃俯身/.test(chosen))grip='宽握';
      else if(/单边|坐姿器械划船/.test(chosen))grip='窄握';
      yaw=2.34;
    }
    refreshLesson();
    toggleLayer.onclick=()=>{leaveLens();anatomy=!anatomy;fiberSelect.disabled=!anatomy;toggleLayer.setAttribute('aria-pressed',String(anatomy));root.querySelector('.mv-live').hidden=!anatomy;draw()};
    root.querySelector('.mv-bottom span').textContent='点击下方关节可单独观察。颜色标示肌肉位置，虚线指向背面；角度为模型屈曲角。';
    const context=canvas.getContext('2d');
    if(!context){container.textContent='当前浏览器无法显示动作模型。';return}
    function addSelect(label,values,selected,change) {
      const select=document.createElement('select');select.setAttribute('aria-label',label);
      for(const v of values){const opt=document.createElement('option');opt.textContent=v;opt.value=v;select.append(opt)}
      select.value=selected;select.onchange=()=>{change(select.value);refreshLesson();configureTracks();sizing=null;draw()};root.querySelector('.mv-headopts').append(select);
    }
    if(options.length>1)addSelect('动作变式',options,chosen,v=>chosen=v);
    if(['pullup','pulldown','row'].includes(id)&&!/单边|开肘/.test(actionName))addSelect('握距',['宽握','中握','窄握'],grip,v=>grip=v);
    function draw(){
      if(!root.isConnected)return;
      const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
      const dpr=Math.min(window.devicePixelRatio||1,2);
      if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
      context.setTransform(dpr,0,0,dpr,0,0);
      const bg=context.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#edf3f2');bg.addColorStop(.8,'#f6f8f5');bg.addColorStop(1,'#e8efea');
      context.fillStyle=bg;context.fillRect(0,0,w,h);
      const project=([x,y,z])=>{const d=z*cos(yaw)+x*sin(yaw);return [x*cos(yaw)-z*sin(yaw),y*cos(tilt)-d*sin(tilt),d*cos(tilt)+y*sin(tilt)]};
      if(!sizing){
        const points=[...build(chosen,id,0,grip),...build(chosen,id,1,grip)].flatMap(seg=>[seg.a,seg.b]);
        const extent=i=>[Math.min(...points.map(pt=>pt[i])),Math.max(...points.map(pt=>pt[i]))];
        const [x0,x1]=extent(0),[y0,y1]=extent(1),[z0,z1]=extent(2);
        sizing={center:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],height:y1-y0,width:Math.hypot(x1-x0,z1-z0)};
      }
      const frameNumber=Math.round(phase*lastFrame),shownPhase=frameNumber/lastFrame;
      const p=(1-cos(shownPhase*pi*2))/2;
      const key=[chosen,grip,p,anatomy,focusSite,lens?.muscle,lens?.index].join('|');
      if(key!==meshKey){const selected=lesson.rows.find(r=>r.site===focusSite);
        const displayLesson=selected?{...lesson,colors:Object.fromEntries(selected.muscles.map(m=>[m,lesson.colors[m]]))}:lesson;
        const shapes=build(chosen,id,p,grip,anatomy?displayLesson:null);pose=shapes.pose;landmarks=shapes.landmarks;sceneLimbs=shapes.limbs;sceneEquipment=shapes.equipment;
        const part=lens&&pose?.muscles[lens.muscle]?.[lens.index]?.parent;
        surfaceMesh=window.motionSurface.mesh(part?shapes.filter(s=>s===part||s.parent===part):shapes);meshKey=key}
      const center=lens?pose?.muscles[lens.muscle]?.[lens.index]?.pt||sizing.center:sizing.center;
      const focus=project(center);
      const lensLabel=lens?'返回全身视图':'肌纤维特写';
      if(!comparison&&fiberSelect.options[0].textContent!==lensLabel)fiberSelect.options[0].textContent=lensLabel;
      const scale=(lens?Math.min(w,h)/.39:Math.min((w-25)/(sizing.width+.24),(h-26)/(sizing.height+.30+Math.abs(sin(tilt))*sizing.width)))*zoom;
      const pos=point=>{const q=project(point);return [w/2+(q[0]-focus[0])*scale,h/2-(q[1]-focus[1])*scale,q[2]]};
      if(!lens)studio(context,{w,h,dpr,center,scale,yaw,tilt},pos,sceneLimbs,sceneEquipment);
      window.motionSurface.draw(context,surfaceMesh,{w,h,dpr,center,scale,
        right:[cos(yaw),0,-sin(yaw)],up:[-sin(yaw)*sin(tilt),cos(tilt),-cos(yaw)*sin(tilt)],
        eye:[sin(yaw)*cos(tilt),sin(tilt),cos(yaw)*cos(tilt)]});
      if(enabledTracks.size){
        if(!paths)paths=Array.from({length:41},(_,i)=>build(chosen,id,i/40,grip).landmarks);
        for(const k of enabledTracks)drawTrack(context,paths.map(sample=>sample[k]),landmarks[k],trackInfo[k][1],pos);
      }
      if(anatomy){
        const stage=window.motionAtlas.annotate(context,pose,lesson,pos,shownPhase,w,h,focusSite,!lens);
        if(stage!==lastPanel){
          lastPanel=stage;phaseLabel.textContent=stage;
          pairs.innerHTML=lesson.rows.map(row=>'<button type="button" data-site="'+row.site+'" aria-pressed="'+(row.site===focusSite)+'"><b>'+row.site+(stage==='动作转折'?'':stage==='向心阶段'?row.work:row.back)+'</b> · '+row.muscles.map(m=>'<i style="background:'+lesson.colors[m]+'"></i>'+m).join('')+'</button>').join('');
          pairs.setAttribute('aria-label','当前阶段的关节活动与参与肌群，选择一项可单独观察');
          pairs.title='点击一个关节可单独观察；再次点击恢复全部。';
        }
      }
      for(const el of root.querySelectorAll('[data-view]')){
        el.disabled=locked;
        el.setAttribute('aria-pressed',String(Math.abs(yaw-Number(el.dataset.view))<.015&&Math.abs(tilt-(el.textContent==='侧面'?0:.115))<.015));
      }
      range.value=frameNumber;
      root.querySelector('[data-path-hint]').hidden=!enabledTracks.size;
      root.querySelector('[data-frame]').textContent=(frameNumber+1)+' / '+(lastFrame+1);
      range.setAttribute('aria-valuetext','第 '+(frameNumber+1)+' 帧，共 '+(lastFrame+1)+' 帧');
      for(const btn of phaseButtons)btn.setAttribute('aria-pressed',String(frameNumber===Number(btn.dataset.phase)*lastFrame));
      for(const btn of root.querySelectorAll('[data-step]'))btn.disabled=btn.dataset.step==='1'?frameNumber===lastFrame:frameNumber===0;
    }
    function frame(now){if(!playing||!root.isConnected){stop();return}phase=(phase+Math.min(last?now-last:0,80)*speed/4200)%1;last=now;draw();raf=requestAnimationFrame(frame)}
    function stop(){playing=false;last=0;cancelAnimationFrame(raf);run.textContent='播放'}
    function toggle(){if(playing){stop();return}playing=true;run.textContent='暂停';raf=requestAnimationFrame(frame)}
    run.onclick=toggle;
    speedSelect.onchange=()=>{speed=Number(speedSelect.value)};
    lock.onclick=()=>{locked=!locked;lock.setAttribute('aria-pressed',String(locked));draw()};
    range.oninput=()=>{stop();phase=+range.value/lastFrame;draw()};
    for(const btn of root.querySelectorAll('[data-step]'))btn.onclick=()=>{stop();phase=clamp(Math.round(phase*lastFrame)+Number(btn.dataset.step),0,lastFrame)/lastFrame;draw()};
    for(const el of root.querySelectorAll('[data-view]'))el.onclick=()=>{yaw=+el.dataset.view;tilt=el.textContent==='侧面'?0:.115;draw()};
    for(const el of root.querySelectorAll('[data-phase]'))el.onclick=()=>{stop();phase=+el.dataset.phase;draw()};
    function cameraChanged(){if(comparison)comparison.camera({yaw,tilt,zoom});else draw()}
    function magnify(k){zoom=clamp(zoom*k,.62,2.15);cameraChanged()}
    for(const el of root.querySelectorAll('[data-zoom]'))el.onclick=()=>magnify(el.dataset.zoom==='1'?1.13:1/1.13);
    let drag=null;
    canvas.onpointerdown=e=>{if(locked)return;drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
    canvas.onpointermove=e=>{if(!drag||locked)return;yaw+=(e.clientX-drag[0])*.012;tilt=clamp(tilt+(e.clientY-drag[1])*.008,-.45,.9);drag=[e.clientX,e.clientY];cameraChanged()};
    canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
    canvas.onwheel=e=>{e.preventDefault();magnify(e.deltaY<0?1.075:1/1.075)};
    canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))return;e.preventDefault();if(e.key===' '){if(comparison)comparison.toggle();else toggle();return}if(locked)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowLeft'?-.16:.16;else tilt=clamp(tilt+(e.key==='ArrowUp'?.10:-.10),-.45,.9);cameraChanged()};
    configureTracks();
    if(comparison){
      comparison.attach({
        camera(view){yaw=view.yaw;tilt=view.tilt;zoom=view.zoom;draw()},
        seek(n){const normalized=n/lastFrame;phase=lesson.reverse?(normalized+.5)%1:normalized;draw()}
      });
    }else{
      const tocTargets=[['.mv-controls','播放与逐帧'],['[data-phase]','关键姿势'],['[data-tracks]','运动轨迹'],['.mv-notes','帧标记']];
      for(const [selector,label] of tocTargets){
        const el=root.querySelector(selector);
        (el.hasAttribute('data-phase')?el.parentElement:el).dataset.tocSub=label;
      }
    }
    root.querySelector('.mv-notes').addEventListener('toggle',e=>{if(e.currentTarget.open)stop()});
    mountFrameNotes(root.querySelector('.mv-notes'),actionName,()=>{
      stop();phase=Math.round(phase*lastFrame)/lastFrame;draw();
      return {frame:Math.round(phase*lastFrame),chosen,grip,yaw,tilt,zoom,locked,speed,anatomy,focusSite,lens,tracks:[...enabledTracks]};
    },mark=>{
      stop();chosen=mark.chosen;grip=mark.grip;phase=mark.frame/lastFrame;
      yaw=mark.yaw;tilt=mark.tilt;zoom=mark.zoom;locked=mark.locked;speed=mark.speed;
      anatomy=mark.anatomy;focusSite=mark.focusSite;lens=mark.lens||null;
      const variant=root.querySelector('[aria-label="动作变式"]'),grips=root.querySelector('[aria-label="握距"]');
      if(variant)variant.value=chosen;if(grips)grips.value=grip;
      for(const option of speedSelect.options)option.selected=Number(option.value)===speed;
      lock.setAttribute('aria-pressed',String(locked));toggleLayer.setAttribute('aria-pressed',String(anatomy));root.querySelector('.mv-live').hidden=!anatomy;
      enabledTracks.clear();for(const k of mark.tracks)enabledTracks.add(k);
      sizing=null;refreshLesson();configureTracks();draw();
    });
    const observer=new ResizeObserver(draw);observer.observe(canvas);
    const cleanup=()=>{stop();observer.disconnect();removal.disconnect();container.mvCleanup=null};
    const removal=new MutationObserver(()=>{if(!root.isConnected)cleanup()});removal.observe(document.body,{childList:true,subtree:true});
    container.mvCleanup=cleanup;draw();
    return cleanup;
  };
  window.mountComparison=container=>{
    const models=[],cleanups=[];
    const get=s=>container.querySelector(s),slider=get('[data-position]'),play=get('[data-play]'),cameraMenu=get('[data-camera]');
    addSceneExpansion(container,get('.cmp-options'));
    let frameNumber=-1,elapsed=0,previous=null,raf=0,view={yaw:pi/2,tilt:0,zoom:1};
    function seek(n){
      if(n===frameNumber)return;
      frameNumber=n;for(const model of models)model.seek(n);
      slider.value=n;get('[data-readout]').textContent=(n+1)+' / '+(lastFrame+1);
      slider.setAttribute('aria-valuetext','第 '+(n+1)+' 帧');
      for(const b of container.querySelectorAll('[data-at]'))b.setAttribute('aria-pressed',String(+b.dataset.at===n));
      get('[data-by="-1"]').disabled=n===0;get('[data-by="1"]').disabled=n===lastFrame;
    }
    function camera(next){
      view=next;
      const preset=[...cameraMenu.options].find(o=>o.value!=='custom'&&Math.abs((o.value==='side'?pi/2:Number(o.value))-view.yaw)<.001&&Math.abs((o.value==='side'?0:.115)-view.tilt)<.001);
      cameraMenu.value=preset?preset.value:'custom';
      for(const model of models)model.camera(view);
    }
    function stop(){cancelAnimationFrame(raf);raf=0;previous=null;play.textContent='同步播放'}
    function tick(now){
      if(!container.isConnected){stop();return}
      if(previous!==null)elapsed=(elapsed+(now-previous)*Number(get('[data-rate]').value)*lastFrame/4200)%lastFrame;
      previous=now;seek(Math.round(elapsed));raf=requestAnimationFrame(tick);
    }
    function toggle(){
      if(raf){stop();return}
      elapsed=frameNumber;play.textContent='暂停';raf=requestAnimationFrame(tick);
    }
    for(const slot of container.querySelectorAll('[data-compare-model]')){
      const cleanup=window.mountModel(slot,slot.dataset.compareModel,{attach:m=>models.push(m),camera,toggle});
      if(cleanup)cleanups.push(cleanup);
    }
    play.onclick=toggle;slider.oninput=()=>{stop();seek(Number(slider.value))};
    cameraMenu.onchange=()=>{const side=cameraMenu.value==='side';camera({yaw:side?pi/2:Number(cameraMenu.value),tilt:side?0:.115,zoom:view.zoom})};
    for(const b of container.querySelectorAll('[data-by]'))b.onclick=()=>{stop();seek(clamp(frameNumber+Number(b.dataset.by),0,lastFrame))};
    for(const b of container.querySelectorAll('[data-at]'))b.onclick=()=>{stop();seek(Number(b.dataset.at))};
    camera(view);seek(0);
    return ()=>{stop();for(const cleanup of cleanups)cleanup()};
  };
})();
