import {directLight} from './irradiance.js';
import {cues} from './light.js';
import {probe} from './enamel.js';
import * as T from 'three';
import {Batch,center} from './geometry.js';
import {TAU,clamp,mix,ease,canvas,tex} from './util.js';
import {arrival,cycle} from './walkers.js';

// Surveyed carriageway, ordered from west to east. Each pair of zebra
// indices is the common stop-line reference for the two adjacent lanes.
const routes=[
 [[-138,-71],[-114,-64.47],[-100,-61.43],[-84,-56.94],[-68,-51.74],[-52,-44.1],[-37.02,-32.19],[-23.75,-21.23],[-9,-8.7],[1.1,-.06],[13.93,11.12],[26.95,21.95],[41.57,33.05],[56,39.06],[65,45.5],[73,50.65],[84,56.45],[106,67.92],[125,77.71]],
 [[-137,1.7],[-117,5.45],[-99,10.67],[-83,15.7],[-72,19.6],[-60,23.56],[-49,24.02],[-38,21.32],[-27,15.3],[-17.54,7.67],[-5.72,-.54],[4.18,-6.04],[15.35,-13.37],[26.42,-23.88],[38.62,-35.57],[58,-54.8],[69,-66],[76,-75.7],[87,-93.8],[103,-117]]
];
const zebras=[[7,10],[9,12]],radius=.341,trackHalf=.787,steps=40;
// Cubic B-spline. Continuous curvature keeps the heading steady where
// the road rounds the corner. Only built once per road, not per frame.
function carriageway(pts){
 const last=(pts.length-1)*steps;
 const raw=pts.map(p=>new T.Vector2(...p));
 const centre=[];
 for(let k=0;k<=last;k++){
  const i=Math.min(Math.floor(k/steps),pts.length-2),u=k/steps-i,v=1-u;
  centre.push(new T.Vector2().addScaledVector(raw[Math.max(i-1,0)],v*v*v/6)
    .addScaledVector(raw[i],(4-6*u*u+3*u*u*u)/6)
    .addScaledVector(raw[i+1],(4-6*v*v+3*v*v*v)/6)
    .addScaledVector(raw[Math.min(i+2,pts.length-1)],u*u*u/6))
 }
 return centre
}
function travel(road,axis,reverse,lane){
 // Bake cumulative length AFTER displacing the centreline. For the narrow
 // west arm the two lanes zip into one before the six-metre bottleneck.
 const centre=reverse?road.slice().reverse():road,last=road.length-1;
 const zebra=zebras[axis][+reverse]*steps;
 const path=centre.map((p,i)=>{
  const a=centre[Math.max(i-1,0)],b=centre[Math.min(i+1,last)];
  const wide=1.691+lane*3.378;
  const offset=axis?mix(wide,1.46,ease((-p.x-30)/37)):mix(wide,wide*.864,ease((-p.x-75)/22));
  const k=offset/a.distanceTo(b);
  return {x:p.x-(b.y-a.y)*k,z:p.y+(b.x-a.x)*k,d:0,yaw:0}
 });
 for(let i=0;i<=last;i++){
  const p=path[i],prev=path[i-1],a=path[Math.max(0,i-2)],b=path[Math.min(last,i+2)];
  if(i)p.d=prev.d+Math.hypot(p.x-prev.x,p.z-prev.z);
  p.yaw=Math.atan2(b.x-a.x,b.z-a.z)
 }
 const base=path[reverse?last-zebra:zebra];
 return function follow(d,pose){
  let lo=0,hi=last;
  while(hi>lo+1){
   const mid=(lo+hi)>>1;
   if(path[mid].d<base.d+d)lo=mid;else hi=mid
  }
  const a=path[lo],b=path[hi],u=(base.d+d-a.d)/(b.d-a.d);
  pose.x=mix(a.x,b.x,u);pose.z=mix(a.z,b.z,u);pose.yaw=mix(a.yaw,b.yaw,u);
  // +Z is forward. A wheel at local x travels ds - x*d(yaw), the
  // longitudinal projection of the axle velocity. No frame-time integral.
  const turn=trackHalf*(pose.yaw-base.yaw);
  pose.left=((d+turn)/radius)%TAU;pose.right=((d-turn)/radius)%TAU
 }
}
// Reset each car only after its own exit fade. The first approaching
// headlights are still over 30 m behind the entry fade at that instant.
function approach(p,car){
 const {stop,wait,axis,reverse,lane}=car;
 const t=Math.max(0,p-wait),up=Math.min(t,2.92);
 let d=stop+10.71*(t-up+up*up/5.84);
 // At the west bottleneck the outside lane yields a car length. Inbound
 // cars already share the narrow road, so enter the queue half a beat
 // later. Stops, departures and the pedestrian interval stay unchanged.
 const outside=axis&&lane===1;
 if(outside&&reverse)d-=4.8*ease((d-40)/36);
 if(d>=136){
  const arrivalAt=27.62+wait*1.19+(outside&&!reverse?.5:0);
  const remaining=Math.max(0,arrivalAt-p),down=Math.min(remaining,3.18);
  d=stop-10.84*(remaining-down+down*down/6.36)
 }
 return d
}
function decal(i){
 const c=canvas(512,256),text=(s,x,y,w,h,color,font)=>{c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x+w/2,y+h*.522,w*.956)};
 c.fillStyle=i===2?'#ebe6cc':'#12352f';c.fillRect(0,0,512,155);
 const ink=i===2?'#0b3831':'#e4e3d0';
 text(['品川 500','練馬 530','世田谷 308','品川 533'][i],5,3,500,50,ink,'bold 35px sans-serif');
 text(['あ 51-39','い 31-18','ほ 78-06','う 12-50'][i],9,56,490,89,ink,'bold 94px Arial,sans-serif');
 c.fillStyle='#f0eadb';c.fillRect(0,155,512,101);
 text('T O K Y O   T A X I',0,165,512,94,'#113b4b','bold 47px Arial');
 return tex(c.canvas)
}
function windscreen(variant){
 const c=canvas(512,232),g=c.createLinearGradient(0,0,0,232);
 for(let [k,hue]of [[0,'#121620'],[.22,'#303d4d'],[.431,'#202b3c'],[.7,'#171c2b'],[1,'#24314a']])g.addColorStop(k,hue);
 c.fillStyle=g;c.fillRect(0,0,512,232);
 const oval=(x,y,w,h,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()};
 for(let x of [127,385]){
  oval(x,145,65,83,'#171d29');oval(x,78,44,38,'#182030');
  if(x===127||variant===2){
   oval(x,121,58,41,'#252731');oval(x,83,26,32,'#332e34');oval(x+3,69,28,22,'#131622');
   c.fillStyle='#181827';c.fillRect(x-18,81,39,4)
  }
 }
 c.fillStyle='#11161e';c.fillRect(0,177,512,55);c.fillRect(250,0,7,35);c.fillRect(230,31,55,16);
 c.strokeStyle='#131524';c.lineWidth=7;c.beginPath();c.ellipse(126,169,39,19,0,0,TAU);c.stroke();
 for(let i=0;i<17;i++){
  const x=(37*i+variant*125)%567-24;
  c.strokeStyle=['#d4eaff18','#de91af20','#65a5ff25','#ffdcbd23'][i%4];c.lineWidth=i%4===0?19:5;
  c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x-20,48,x-53,i%3?137:226);c.stroke()
 }
 for(let k=0;k<5;k++){c.fillStyle='#e5edff1a';c.fillRect(41+k*96,31+k*4,66,2.7)}
 return tex(c.canvas)
}
function build(i,small){
 const group=new T.Group(),b=new Batch(group),metal='#818a9b',rubber='#10141b',rim='#4e5661',lamp='#fff7d2';
 const sport=i===2,van=i===3,taxi=i!==2;
 let paint=new T.Color(['#192339','#d7a454','#c1c8d6','#132937'][i]);
 const dark=paint.clone().multiplyScalar(.33),mid=paint.clone().multiplyScalar(.67),lit=paint.clone().multiplyScalar(1.4),shine=lit.clone().lerp(new T.Color('#8cb5db'),.131);
 const stripe=[metal,'#97281a',metal,'#396085'][i];
 const height=van?1.815:sport?1.441:1.502;
 const rear=van?-2.126:-2.34,nose=van?2.155:2.355;
 const cabBack=van?-1.98:-1.622,cabFront=van?1.309:1.224;
 const rearTop=van?-1.839:-1.037,frontTop=van?.63:.416;
 const axleA=van?-1.272:-1.378,axleB=van?1.279:1.366;
 const sheet=b.use(decal(i)),wind=b.use(windscreen(i)),f=center;
 const rolling=b.use(null);
 rolling.userData.axles=[axleA,axleB];
 // The side profile and both bumpers share one set of stations. Width,
 // nose, tail and wheel-opening half-width are in local metres.
 const H=height,pillar=van?-.13:-.219;
 const sill=z=>.861-z*(van?.013:.025);
 const dh=height-.149-sill(cabFront);
 wind.userData.screen=new T.Vector2((cabFront-frontTop-.308)/dh,.616/dh);
 const rows=[
  [.159,.752,nose-.159,rear+.158,.394,rubber],
  [.222,.831,nose-.067,rear+.053,.397,dark],
  [.341,.879,nose-.012,rear+.012,.400,mid],
  [.461,.898,nose,rear,.382,mid],
  [.553,.893,nose-.014,rear+.018,.340,paint],
  [.636,.899,nose-.036,rear+.035,.270,paint],
  [.698,.891,nose-.063,rear+.057,.180,paint],
  [.730,.881,nose-.092,rear+.073,.093,lit],
  [.741,.873,nose-.119,rear+.084,0,lit],
  [.782,.845,nose-.228,rear+.111,0,shine]
 ];
 const triangle=(a,c,d,col)=>{
  const t=b.tables.get(b.solid),color=col.isColor?col:new T.Color(col);
  const j=t.pos.length/3;t.pos.push(...a,...c,...d);t.idx.push(j,j+1,j+2);
  t.uv.push(0,0,1,0,1,1);
  for(let k=0;k<3;k++)t.col.push(color.r,color.g,color.b)
 };
 const end=(s,k,j)=>{
  const [y,w,z,r]=rows[j],d=k>0?z:r;
  const deep=k>0?.211:.151;
  return [[s*(w-.187),y,d],[s*(w-.057),y,d-.23*deep*k],[s*w,y,d-deep*k]]
 };
 const width=y=>{
  for(let j=1;j<rows.length;j++)if(y<=rows[j][0]){
   const [a,x]=rows[j-1],[h,w]=rows[j];return mix(x,w,(y-a)/(h-a))
  }
  return rows.at(-1)[1]
 };
 const upper=(s,z)=>[s*.789,sill(z),z];
 for(const k of [-1,1]){
  for(let j=1;j<rows.length;j++){
   const [a,c,d]=end(-1,k,j-1),[l,m,n]=end(1,k,j-1);
   const [A,C,D]=end(-1,k,j),[L,M,N]=end(1,k,j);
   const col=rows[j][5];
   b.quad(a,l,L,A,col);
   b.quad(a,c,C,A,col);b.quad(c,d,D,C,col);
   b.quad(l,m,M,L,col);b.quad(m,n,N,M,col)
  }
  // Crown the hood and boot into the same sill as the window surround.
  const z=k>0?cabFront:cabBack;
  const [a,c,d]=end(-1,k,9),[l,m,n]=end(1,k,9);
  const left=upper(-1,z),right=upper(1,z);
  const shoulder=s=>[s*.758,mix(.782,sill(z),.55)+.017,mix(a[2],z,.49)];
  const L=shoulder(-1),R=shoulder(1);
  b.quad(a,l,R,L,lit);b.quad(L,R,right,left,lit);
  b.quad(a,c,d,L,shine);b.quad(l,m,n,R,shine);
  triangle(L,d,left,lit);triangle(R,n,right,lit)
 }
 b.box(f,0,.267,0,1.492,.232,3.895,mid);
 // Ring pairs share their vertices. Discrete spokes keep their own edges
 // and colour. The centre cap is a triangle fan, not collapsed quads.
 const wheel=b.tables.get(rolling);
 const tireVertex=(p,color,spin)=>{
  const id=wheel.pos.length/3;
  wheel.pos.push(...p);wheel.uv.push(spin,0);wheel.col.push(color.r,color.g,color.b);
  return id
 };
 const tireColors=['#121720','#0d1015','#181b22',metal,rim,'#171e25'].map(v=>new T.Color(v));
 const rearDoor=van?-1.753:axleA+.105,frontDoor=axleB-.385;
 const frame=(s,u,v,raise=0)=>{
  const rear=u<0,t=Math.abs(u);
  const foot=rear?cabBack:cabFront;
  const top=rear?rearTop:frontTop;
  const edge=mix(foot,top,v)+(rear?-.064:.077)*4*v*(1-v);
  const z=mix(pillar-.042*v,edge,t);
  const y=mix(sill(z),H-.077-.072*t*t,v);
  const w=mix(.789,.674,v)+.023*4*v*(1-v);
  return [s*(w+raise),y,z]
 };
 for(const s of [-1,1]){
  const side=(j,z)=>[s*rows[j][1],rows[j][0],z];
  const tail=j=>end(s,-1,j)[2],bow=j=>end(s,1,j)[2];
  // The doors have real wheel cutouts. Their rounded edge runs all the
  // way below the axles. Only the rubber and a dark liner sit behind it.
  for(let j=1;j<rows.length;j++){
   const p=j-1,col=rows[j][5];
   if(j===9){b.quad(tail(p),bow(p),bow(j),tail(j),col);continue}
   const rimAt=(i,z,k)=>side(i,z+k*rows[i][4]);
   b.quad(tail(p),rimAt(p,axleA,-1),rimAt(j,axleA,-1),tail(j),col);
   b.quad(rimAt(p,axleA,1),rimAt(p,axleB,-1),rimAt(j,axleB,-1),rimAt(j,axleA,1),col);
   b.quad(rimAt(p,axleB,1),bow(p),bow(j),rimAt(j,axleB,1),col);
   for(const z of [axleA,axleB])for(const k of [-1,1]){
    const lip=i=>{
     const [y,,,,w]=rows[i];
     return [s*.918,y<radius?y:radius+(y-radius)*.902,z+k*w*.902]
    };
    b.quad(rimAt(p,z,k),rimAt(j,z,k),lip(j),lip(p),j<3?dark:j<6?mid:paint)
   }
  }
  b.quad(tail(9),bow(9),upper(s,cabFront),upper(s,cabBack),lit);
  // Use the same diagonal as the two triangles that meet at the shoulder.
  // A linear blend across the whole door makes its upper seam float.
  const aft=tail(9)[2],rise=sill(cabFront)-.782;
  const skin=(y,z,gap=.004)=>{
   const w=y<=.782?width(y):mix(.789,.845,
    Math.max(1-(y-.782)/rise,(sill(z)-y)/(sill(aft)-.782)));
   return [s*(w+gap),y,z]
  };
  // The two painted mouldings are separate strips interrupted by both
  // wheel openings. Both follow the slight rake of the belt.
  for(const [lo,hi] of [[rear+.337,axleA-.389],[axleA+.389,axleB-.389],[axleB+.389,nose-.364]]){
   const band=(y,h,col)=>{
    const pt=(z,a)=>skin(y+a-z*.009,z);
    b.quad(pt(lo,0),pt(hi,0),pt(hi,h),pt(lo,h),col)
   };
   band(.503,.033,stripe);band(.548,.013,'#748691')
  }
  // Three joints start below the waist, bend around the wheel housings
  // and meet the actual glass dividers instead of stopping in the paint.
  const cuts=[
   y=>van?rearDoor:mix(axleA+.452,rearDoor,ease((y-.524)/.318)),
   ()=>pillar,
   y=>mix(axleB-.449,frontDoor,ease((y-.562)/.24))
  ];
  for(const cut of cuts){
   const seam=(y,a)=>skin(y,cut(y)+a,.007);
   const split=.782+rise*(cut(.817)-aft)/(cabFront-aft);
   const pts=[.222,.341,.461,.553,.636,.698,.741,.782,split,sill(cut(.9))];
   for(let j=1;j<pts.length;j++){
    const l=pts[j-1],h=pts[j];
    b.quad(seam(l,-.005),seam(l,.005),seam(h,.005),seam(h,-.005),dark)
   }
  }
  for(const z of [van?-1.039:-.956,pillar+.22]){
   const h=.702-z*.012;
   const pt=(t,v,d)=>skin(h+v,z+t,d);
   b.quad(pt(-.115,-.03,.008),pt(.115,-.03,.008),pt(.123,.005,.009),pt(-.123,.005,.009),rubber);
   b.quad(pt(-.102,-.009,.018),pt(.102,-.009,.018),pt(.086,.013,.022),pt(-.086,.013,.022),'#bfc1be');
   b.quad(pt(-.086,.013,.022),pt(.086,.013,.022),pt(.072,.018,.005),pt(-.072,.018,.005),metal)
  }
  // Window sections share the sill, the B-post and both roof rails.
  const rail=(u,v,raise=0)=>frame(s,u,v,raise);
  const div=(u,v)=>rail(u,v,.003);
  for(const k of [-1,1]){
   const outside=k<0?(van?.901:.845):.914;
   const inside=k<0?.047:.049;
   const col=k<0?paint:shine;
   const pane=(u,v,gap=0)=>rail(k*mix(inside,outside,u),v,gap);
   const levels=[0,.53,.914,1];
   // Opaque paint already has its own vertex colour. Store the glass
   // identifier and analytic slope of the curved side in the unused UV.
   const lean=v=>(.023+.184*v)/(H-.97);
   const windowUV=(lo,hi)=>[2,lean(lo),2,lean(hi)];
   for(let j=0;j<3;j++){
    const a=levels[j],h=levels[j+1];
    b.quad(pane(0,a),pane(1,a),pane(1,h),pane(0,h),['#202c38','#35424f','#141d28'][j],b.solid,windowUV(a,h));
    b.quad(pane(1,a),rail(k,a),rail(k,h),pane(1,h),col)
   }
   for(let j=0;j<4;j++){
    const x=.223+.163*j,w=.018+j*.009,tilt=k*.193;
    b.quad(pane(x,.53,.004),pane(x+w,.53,.004),pane(x+w+tilt,.914,.004),pane(x+tilt,.914,.004),['#526071','#42576b','#615455','#454958'][j],b.solid,windowUV(.53,.914))
   }
   const u=k<0?(rearDoor-pillar)/(pillar-cabBack):(frontDoor-pillar)/(cabFront-pillar);
   for(const [v,h] of [[0,.53],[.53,.914]]){
    const post=t=>mix(u,k<0?-.741:.889,t);
    b.quad(div(post(v)-.012,v),div(post(v)+.012,v),div(post(h)+.012,h),div(post(h)-.012,h),'#101c2b')
   }
  }
  for(const [v,h] of [[0,.53],[.53,.914],[.914,1]])
   b.quad(rail(-.047,v),rail(.049,v),rail(.049,h),rail(-.047,h),'#101c2b');
  const line=(z,h)=>[s*(h<0?.803:.795),sill(z)+h,z];
  b.quad(line(cabBack,-.011),line(cabFront,-.011),line(cabFront,.008),line(cabBack,.008),metal);
  // A low, rounded mirror pod. Keep the silver rear lens and its stem.
  b.bar([s*.799,.859,.801],[s*.944,.949,.804],.023,metal);
  const pod=(q,y,z)=>[s*q,.953+y,.807+z];
  const mirrorRim=[[.893,-.029],[1.031,-.047],[1.08,-.021],[1.064,.033],[.976,.057],[.901,.034]];
  for(let j=0;j<mirrorRim.length;j++){
   const [x,y]=mirrorRim[j],[w,h]=mirrorRim[(j+1)%mirrorRim.length];
   const P=(a,b)=>pod(a,b,-.067);
   const Q=(a,b)=>pod(.976+(a-.976)*.67,b*.58,.049);
   b.quad(P(x,y),P(w,h),Q(w,h),Q(x,y),j>=2&&j<5?shine:paint)
  }
  b.quad(pod(.9,-.027,-.068),pod(1.047,-.034,-.068),pod(1.059,.024,-.068),pod(.909,.039,-.068),'#7c98b2');
  b.quad(pod(.922,-.017,.048),pod(1.035,-.021,.048),pod(1.031,.021,.048),pod(.929,.024,.048),paint);
  for(const z of [axleA,axleB]){
   const liner=(d,y)=>[s*.837,y,z+d];
   b.quad(liner(-.399,.161),liner(.399,.161),liner(.399,.741),liner(-.399,.741),'#080b11',rolling,[0,0,0,1]);
   const divisions=small?12:20,tread=.346,step=TAU/divisions;
   const point=(r,a,q)=>{
    const h=Math.sin(a);
    return [q*s,r===tread&&h<-.95?0:radius+r*h,z+r*Math.cos(a)]
   };
   const band=(r,t,x,y,c,spin=0)=>{
    const first=wheel.pos.length/3;
    for(let j=0;j<divisions;j++){
     const a=(j+(spin?0:.5))*step;
     const k=tireVertex(point(r,a,x),tireColors[c],spin);
     tireVertex(point(t,a,y),tireColors[c],spin);
     const next=j+1===divisions?first:k+2;
     wheel.idx.push(k,next,next+1,k,next+1,k+1)
    }
   };
   band(tread,tread,.669,.905,0);
   band(tread,.296,.905,.927,1);
   band(.296,.22,.927,.927,2);
   band(.231,.189,.931,.94,3,1);
   for(let j=0;j<divisions;j++){
    const a=j*step,h=a+step;
    const m=tireColors[j%2?5:4],c=tireColors[j%4?4:3];
    const a0=tireVertex(point(.189,a,.94),m,1);
    tireVertex(point(.189,h,.94),m,1);
    tireVertex(point(.076,h,.943),m,1);
    tireVertex(point(.076,a,.943),m,1);
    wheel.idx.push(a0,a0+1,a0+2,a0,a0+2,a0+3);
    const hub=tireVertex(point(.077,a,.952),c,1);
    tireVertex(point(.077,h,.952),c,1);
    tireVertex([s*.952,radius,z],c,1);
    wheel.idx.push(hub,hub+1,hub+2)
   }
  }
 }
 // The top cap closes on the same vertices as the window surrounds.
 const rails=[-1,van?-.901:-.845,-.047,.049,.914,1];
 const roof=(s,u)=>{
  const e=frame(s,u,1);
  const y=H-.048*u*u,z=e[2]-.096*u;
  return [e,[s*.622,y-.022,z],[0,y,z-.026*u]]
 };
 for(const s of [-1,1]){
  for(let j=1;j<rails.length;j++){
   const a=roof(s,rails[j-1]),d=roof(s,rails[j]);
   b.quad(a[0],d[0],d[1],a[1],shine);
   b.quad(a[1],d[1],d[2],a[2],lit)
  }
 }
 for(const front of [true,false]){
  const k=front?1:-1;
  const a=roof(-1,k),d=roof(1,k);
  b.quad(a[0],d[0],d[1],a[1],front?shine:paint);
  triangle(a[1],d[1],d[2],lit);
  const pane=(u,v)=>{
   const lo=v<.53?0:v<.914?.53:.914,hi=v<.53?.53:v<.914?.914:1;
   const a=frame(1,k,lo),d=frame(1,k,hi),t=(v-lo)/(hi-lo);
   return [u*mix(a[0],d[0],t),mix(a[1],d[1],t),mix(a[2],d[2],t)]
  };
  const rearLean=v=>(rearTop-cabBack-.256+.512*v)/(H-.149-sill(cabBack));
  const bands=front?[0,.53,.914,1]:[0,.265,.53,.722,.914,1];
  for(let j=1;j<bands.length;j++){
   const l=bands[j-1],u=bands[j];
   const col=front?'#f6f5ff':['#141b25','#212638','#263341','#344754','#283343'][j-1];
   b.quad(pane(-1,l),pane(1,l),pane(1,u),pane(-1,u),col,front?wind:b.solid,front?[0,l,1,u]:[3,rearLean(l),3,rearLean(u)])
  }
  b.bar(pane(-.77,.103),pane(.022,.231),.012,rubber);
  b.bar(pane(.115,.09),pane(.743,.193),.012,rubber);
  const base=front?nose:rear,end=f.at(0,base,front?0:Math.PI);
  const face=(x,y,gap=.009)=>{
   let j=1;
   while(j<rows.length-1&&rows[j][0]<y)j++;
   const a=rows[j-1],d=rows[j],t=(y-a[0])/(d[0]-a[0]);
   const col=front?2:3;
   return end.p(x,y,k*(mix(a[col],d[col],t)-base)+gap)
  };
  const bar=(x,y,w,h,col,z)=>{
   const r=w/2,t=h/2;
   b.quad(face(x-r,y-t,z),face(x+r,y-t,z),face(x+r,y+t,z),face(x-r,y+t,z),col)
  };
  b.box(end,0,.343,.024,.386,.194,.043,rubber);
  b.face(end,0,.343,.049,.36,.168,'#ecf1db',sheet,[0,.407,1,.99]);
  bar(0,.233,1.529,.027,metal,.01);
  if(front){
   for(let j=3;j<=7;j++){
    const a=rows[j][0],d=rows[j+1][0];
    bar(0,(a+d)/2,.836,d-a,'#0e141b',.012)
   }
   for(let j=-3;j<=3;j++)bar(0,.626+j*.032,.835,.013,j%2?rim:metal,.021);
   bar(0,.625,.087,.102,'#adc1c9',.029);
   bar(0,.751,1.454,.023,metal,.011)
  }
  for(const s of [-1,1]){
   // Wrap each lens along the actual nose or tail radius, keeping the
   // original bulbs and their emissive points in the same world space.
   const wrap=(x,y,r)=>face(s*x,y,r);
   const glass=front?'#b9deee':'#991419',marker=front?'#e29131':'#991419';
   const corner=front?-.194:-.143,side=!front&&van?-.273:-.331;
   for(const [lo,hi] of [[.553,.636],[.636,.698]]){
    b.quad(wrap(.414,lo,.015),wrap(.727,lo,.015),wrap(.727,hi,.015),wrap(.414,hi,.015),glass);
    b.quad(wrap(.727,lo,.015),wrap(.847,lo,-.032),wrap(.847,hi,-.032),wrap(.727,hi,.015),marker);
    b.quad(wrap(.847,lo,-.032),wrap(.906,lo,corner),wrap(.906,hi,corner),wrap(.847,hi,-.032),marker)
   }
   b.quad(wrap(.906,.553,corner),wrap(.906,.592,side+.048),wrap(.904,.674,side),wrap(.906,.698,corner),marker);
   if(front){
    for(let j=0;j<2;j++){
     bar(s*(.504+j*.14),.623,.117,.103,j?'#fff8cc':'#ffffff',.028);
     b.glow(end.p(s*(.507+j*.14),.633,.044),j?'#ffe4b7':'#bfecff',j?1.253:.442,j?.406:1.07,j?.19:.58)
    }
    bar(s*.513,.31,.119,.061,'#cfe8fc',.011)
   }else{
    for(const j of [-1,1])bar(s*.584,.63+j*.044,.31,.036,'#fe3224',.028);
    b.glow(end.p(s*.599,.644,.073),'#fe260e',.647,.72,.37)
   }
  }
 }
 if(taxi){
  b.box(f,0,H+.013,.11,.477,.102,.211,rubber);
  b.box(f,0,H+.143,.11,.409,.172,.166,'#fac775',lamp);
  b.box(f,0,H+.235,.11,.31,.028,.13,lamp);
  b.face(f,0,H+.151,.2,.39,.119,'#ffdda6',sheet,[0,.025,1,.37]);
  b.glow(f.p(0,H+.141,.27),'#ffbc65',.54,.356);
  for(let s of [-1,1]){
   const label=(x,h)=>{
    const z=.522-s*x,y=.645-z*.012+h;
    return [s*(width(y)+.008),y,z]
   };
   b.quad(label(-.277,-.042),label(.277,-.042),label(.277,.042),label(-.277,.042),'#ddd6af',sheet,[0,.042,1,.351])
  }
 }
 b.finish();
 group.add(shadows(axleA,axleB));
 return group
}



// Contact on the pavement and the two pools from dipped headlights. The
// planar pass already supplies the long specular component of the lights.
const beamOffset=2.639;
function shadows(rear,front){
 const g=new T.PlaneGeometry(4.7,11.66);
 g.rotateX(-Math.PI*.5);g.translate(0,.009,beamOffset);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
  uniforms:{contactAxles:{value:new T.Vector2(rear,front)}},
  vertexShader:`varying vec2 st;void main(){
   st=position.xz;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
  }`,
  fragmentShader:`uniform vec2 contactAxles;varying vec2 st;void main(){
   float x=abs(st.x),z=st.y;
   float shadow=1.-smoothstep(.73,1.165,max(x*.882,abs(z)*.4));
   vec2 wheel=vec2(x-${trackHalf},min(abs(z-contactAxles.x),abs(z-contactAxles.y)))/vec2(.264,.326);
   float contactAO=1.-smoothstep(.09,1.,dot(wheel,wheel));
   float spot=exp(-pow(abs(x-.62)*1.82,2.)-pow(abs(z-3.74)*.46,2.))*smoothstep(1.83,2.77,z);
   gl_FragColor=vec4(mix(vec3(.001,.002,.004),vec3(.53,.71,.91),smoothstep(1.92,2.862,z)),mix(shadow*.76,.968,contactAO)+spot*.067);
   #include <colorspace_fragment>
  }`});
 return new T.Mesh(g,mat)
}
export function trafficPlan(small){
 const banks=[[],[],[],[]],roads=routes.map(carriageway);
 for(let axis=0;axis<2;axis++)for(let reverse of [false,true])for(let lane=0;lane<2;lane++){
  const follow=travel(roads[axis],axis,reverse,lane);
  const n=small?2:3+(lane&&reverse?1:0);
  for(let order=0;order<n;order++){
   let index=(axis*3+Number(reverse)+lane*2+order)%4;
   const stop=-9.41-order*7.3-.679*lane-.68*Math.sin(order*6.51+index);
   const wait=lane*.416+order*.733;
   banks[index].push({axis,reverse,follow,stop,wait,order,lane,lit:false})
  }
 }
 return banks
}
export function placeCar(car,p,player){
 const since=(p-(car.axis?42.4:28.8)+cycle)%cycle,d=approach(since,car);
 car.wanted=false;car.depth=0;
 if(d<=-92||d>=136)return false;
 car.follow(d,car);
 const {x,z,yaw}=car,dx=player.x-x,dz=player.z-z;
 const u=Math.sin(yaw),v=Math.cos(yaw);
 const wide=Math.abs(dx*v-dz*u),long=Math.abs(dx*u+dz*v);
 const near=ease(Math.max((wide-.96)/.592,(long-2.09)/1.2));
 car.depth=Math.min(ease((d+92)/13.2),ease((136-d)/17),near);
 car.u=u;car.v=v;car.rank=(x+6.25*u)**2+(z+6.25*v)**2;
 return car.depth>0
}
// A slot stays attached to its original car until dark. Swapping a
// position at zero gain avoids a beam sweeping between unrelated lanes.
function lampPool(){
 const lights=cues.headlamps.value,gain=cues.headlampGain.value;
 const slots=lights.map(()=>({car:null,level:0}));
 const byDistance=(a,b)=>a.rank-b.rank;
 let prior;
 return (t,nearby)=>{
  const reset=prior===undefined||t<prior||t-prior>.4;
  const step=reset?1:(t-prior)/.21;prior=t;
  nearby.sort(byDistance);
  const n=Math.min(nearby.length,slots.length);
  for(let i=0;i<n;i++)nearby[i].wanted=true;
  for(const slot of slots){
   const car=slot.car;
   if(!car)continue;
   if(reset||!car.depth)slot.level=0;
   else slot.level=clamp(slot.level+(car.wanted?step:-step));
   if(!slot.level){car.lit=false;slot.car=null}
  }
  let next=0;
  for(let i=0;i<slots.length;i++){
   const slot=slots[i];
   if(!slot.car){
    while(next<n&&nearby[next].lit)next++;
    if(next<n){
     slot.car=nearby[next++];slot.car.lit=true;slot.level=reset?1:0
    }
   }
   const car=slot.car;
   gain[i]=car?ease(slot.level)*car.depth:0;
   if(car)lights[i].set(car.x,car.z,car.u,car.v);
   else lights[i].set(1000,1000,0,1)
  }
 }
}
export function traffic(scene,small){
 const banks=trafficPlan(small);
 let transform=new T.Object3D(),units=[];
 for(let idx=0;idx<4;idx++){
  const list=banks[idx],car=build(idx,small),parts=[];
  // A single coverage mask for the whole car, its glass, headlights and
  // contact shadow. A vehicle keeps its volume as it passes a street camera.
  const fade=new T.InstancedBufferAttribute(new Float32Array(list.length),1);
  fade.setUsage(T.DynamicDrawUsage);
  const turns=new T.InstancedBufferAttribute(new Float32Array(list.length*2),2);
  turns.setUsage(T.DynamicDrawUsage);
  for(let src of car.children){
   src.geometry.setAttribute('fadeLevel',fade);
   const axles=src.material.userData.axles;
   if(axles){
    src.geometry.setAttribute('wheelTurn',turns);
    src.material.customProgramCacheKey=()=>('axles'+axles.join('_'))
   }
   const screen=src.material.userData.screen;
   if(screen)src.material.customProgramCacheKey=()=>'windscreen';
   src.material.onBeforeCompile=shader=>{
    // A wet clear coat picks up the actual reflected station and windows.
    // The tiny lights and wheel inserts keep their own material response.
    if(src.material.isMeshBasicMaterial&&!axles&&(!src.material.map||screen)){
     Object.assign(shader.uniforms,cues);shader.uniforms.bodyEnvironment=probe;
     const windowVaryings='varying vec3 chassis;varying vec3 glazing;\n';
     if(screen)shader.uniforms.rake={value:screen};
     shader.vertexShader=windowVaryings+'uniform vec2 rake;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      chassis=(instanceMatrix*vec4(position,1.)).xyz;
      #ifdef USE_MAP
       glazing=mat3(instanceMatrix)*vec3(position.x*.12,rake.x+rake.y*uv.y,1.);
      #else
       vec3 pane=uv.x>2.5?vec3(.082*position.x,uv.y,-1.):vec3(sign(position.x),uv.y,position.z*.024);
       glazing=uv.x>1.5?mat3(instanceMatrix)*pane:vec3(0.);
      #endif`);
     shader.fragmentShader=directLight+windowVaryings+'uniform samplerCube bodyEnvironment;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 view=normalize(cameraPosition-chassis);
      vec3 n=normalize(cross(dFdx(chassis),dFdy(chassis)));
      float glass=step(.25,dot(glazing,glazing));
      n=normalize(mix(n,glazing,glass));
      float edge=pow(1.-clamp(abs(dot(n,view)),.0,1.),2.33);
      vec3 ray=reflect(-view,n);
      vec3 cube=ray*44.+(chassis-vec3(0.,11.78,0.))*vec3(.218,.7,.218);

      vec3 sheen=textureCube(bodyEnvironment,cube,mix(1.43,.65,glass)).rgb;
      float clear=1.-smoothstep(.741,.991,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)));
      float roof=smoothstep(.28,.992,n.y);
      float wet=.54+.28*roof+.14*abs(n.x)+.045*sin(chassis.z*2.41);
      vec3 bound=mix(vec3(.527,.724,1.),vec3(1.,.611,.315),smoothstep(-4.,12.,-chassis.x));
      outgoingLight*=mix(1.,wet*smoothstep(-.23,.351,chassis.y),clear);
      outgoingLight+=clear*(sheen*(.074+.32*edge+.077*roof+.016*glass)+bound*(.009+.056*edge));
      outgoingLight+=incident(chassis,n,view,.053+.077*roof,.41+.25*edge)*clear;
      #include <opaque_fragment>
     `)
    }
    if(axles){
     // Untextured wheel inserts use uv.x as a spin flag. GLSL matrices
     // are column-major: local -Y at the contact point turns toward -Z.
     const roll=`if(uv.x>.5){
      vec2 axle=vec2(${radius},position.z<0.?${axles[0]}:${axles[1]});
      float turn=position.x<0.?wheelTurn.x:wheelTurn.y;
      float ca=cos(turn),sa=sin(turn);
      transformed.yz=axle+mat2(ca,sa,-sa,ca)*(position.yz-axle);
     }`;
     shader.vertexShader='attribute vec2 wheelTurn;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+roll)
    }
    shader.vertexShader='attribute float fadeLevel;varying float coverage;\n'+shader.vertexShader.replace(/void main\s*\(\s*\)\s*\{/,s=>s+'coverage=fadeLevel;');
    shader.fragmentShader='varying float coverage;\n'+shader.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/,s=>s+'if(coverage<.999 && coverage<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;')
   };
   const inst=new T.InstancedMesh(src.geometry,src.material,list.length);
   // A cab, its trim and its contact shadow are one rigid transform.
   if(parts.length)inst.instanceMatrix=parts[0].instanceMatrix;
   else inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
   inst.frustumCulled=inst.matrixAutoUpdate=false;
   inst.renderOrder=src.renderOrder;scene.add(inst);parts.push(inst)
  }
  units.push({list,parts,fade,turns})
 }
 const lamps=lampPool(),nearby=[];
 // Keep all cars and their headlight spill in the simulation. The final
 // lens can be different from the visitor's position during the show.
 function update(t,player,defer=false){
  const p=arrival(t);nearby.length=0;
  let moving=false;
  for(const {list}of units)for(const car of list){
   const {x,z}=car;
   if(!placeCar(car,p,player))continue;
   if(!moving&&(x!==car.x||z!==car.z))moving=(player.x-car.x)**2+(player.z-car.z)**2<26*26;
   nearby.push(car)
  }
  lamps(t,nearby);
  if(!defer)update.submit();
  return moving
 }
 // A sphere centred on y=0 is identical in the reflected camera. Widen
 // the projection by the pavement's actual guard band and include the
 // full 4.7 × 11.66 m headlight/shadow plane as well as the spinning tyres.
 const view=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),6.51);
 update.submit=(camera,guard=1)=>{
  if(camera){
   camera.updateMatrixWorld();
   vp.copy(camera.projectionMatrix);vp.elements[0]/=guard;vp.elements[5]/=guard;
   view.setFromProjectionMatrix(vp.multiply(camera.matrixWorldInverse))
  }
  for(const {list,parts,fade,turns}of units){
   let n=0;
   for(const car of list){
    if(!car.depth)continue;
    bounds.center.set(car.x+beamOffset*car.u,0,car.z+beamOffset*car.v);
    // Three records a transparent batch's initial sort centre on its first
    // draw. Populate that view in full to keep glass blending order stable.
    if(camera&&parts[0].boundingSphere&&!view.intersectsSphere(bounds))continue;
    transform.position.set(car.x,0,car.z);transform.rotation.y=car.yaw;
    fade.setX(n,car.depth);turns.setXY(n,car.left,car.right);
    transform.updateMatrix();
    parts[0].setMatrixAt(n++,transform.matrix)
   }
   if(n)parts[0].instanceMatrix.needsUpdate=turns.needsUpdate=fade.needsUpdate=true;
   for(const part of parts){part.count=n;part.visible=n>0}
  }
 };
 return update
}
