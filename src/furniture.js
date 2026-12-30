import * as T from 'three';
import {cues,streetLamps} from './light.js';
import {canvas,tex,random,TAU} from './util.js';
import {pivot,center} from './geometry.js';
import {frame,facing,map,perimeter,exits} from './land.js';

const black='#0e161c',paint='#384448',post='#556267',metal='#7e8885',amber='#ffd39c',cyan='#64ffdf',red='#ff3021';
// Scattering in the rain just beneath each real lamp. The veil remains
// in world space and is depth-tested against passers-by and balconies.
function drizzleLight(scene,spots){
 const g=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(2,2);
 g.index=quad.index;g.attributes={...quad.attributes};g.instanceCount=spots.length;
 g.setAttribute('bulb',new T.InstancedBufferAttribute(new Float32Array(spots.flatMap(v=>v.p)),3));
 g.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(spots.flatMap(v=>v.c.toArray())),3));
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  uniforms:{quiet:cues.quiet,rainTime:cues.rainTime},
  vertexShader:`attribute vec3 bulb,tint;
   varying vec2 strip;varying vec3 tintV,world;
   void main(){
    vec2 right=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0])+.0001);
    float fall=bulb.y*(1.-uv.y);
    float span=.84+.716*fall;
    strip=vec2(position.x,fall);
    world=bulb+vec3(right.x*strip.x*span,-fall,right.y*strip.x*span);
    tintV=tint*smoothstep(2.3,8.,length(cameraPosition.xz-bulb.xz));
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`varying vec2 strip;varying vec3 tintV,world; uniform float quiet,rainTime;
   void main(){
    float d=strip.y;
    float smoke=sin(.75*world.x+1.46*world.z-.46*rainTime+sin(1.82*d+world.z));
    float mote=sin(1.31*world.x-.77*world.z+.82*rainTime-d*.42);
    float haze=(.778+.142*smoke+.079*mote)*(1.-quiet*.93);
    float fall=(.087/(1.+d*d*.59)+.009)*smoothstep(0.,.38,d)*smoothstep(.3,3.8,world.y);
    float beam=exp(-3.62*strip.x*strip.x)*(1.-smoothstep(.67,1.,abs(strip.x)));
    gl_FragColor=vec4(tintV,haze*fall*beam);
    #include <colorspace_fragment>
   }`
 });
 mat.forceSinglePass=true;
 const cloud=new T.Mesh(g,mat);cloud.frustumCulled=false;cloud.renderOrder=4;scene.add(cloud)
}
function signalTex(color,pose){
 const c=canvas(120,120);
 c.fillStyle='#091319';c.fillRect(0,0,120,120);c.strokeStyle=c.fillStyle=color;
 if(pose){
  c.lineCap='round';c.lineJoin='round';c.lineWidth=12;
  c.beginPath();c.arc(61,21,10,0,TAU);c.fill();
  c.stroke(new Path2D(pose===1?'M52 40V69L46 103 M65 39V69L72 102 M43 68V37H76V68 M60 41V66':'M58 41L43 66L19 97 M39 41L58 38L72 59L92 66 M40 61L58 73L78 103 M38 44L29 61'));
 }else{
  for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++)if(Math.hypot(i,j)<10.75){
   c.beginPath();c.arc(60+i*5,60+j*5,2,0,TAU);c.fill()
  }
 }
 return tex(c.canvas)
}
export function furniture(scene,q){
 const {b,signs,lamp,small}=q,rng=random(139);
 // A single batch per signal phase includes the lens and its optically
 // diffuse halo. The hardware stays on the pole through every change.
 const halo=canvas(96,96),bloom=halo.createRadialGradient(48,48,0,48,48,48);
 for(let [step,color] of [[0,'#ffffffff'],[.13,'#ffffffe3'],[.25,'#ffffff5a'],[.6,'#ffffff15'],[1,'#ffffff00']])bloom.addColorStop(step,color);
 halo.fillStyle=bloom;halo.fillRect(0,0,96,96);
 const mask=tex(halo.canvas);
 const lights=[
  [red,0],[cyan,0],['#ffad26',0],[red,1],[cyan,2]
 ].map(([tone,icon])=>[signalTex(tone,icon),tone]);
 function group(k){
  const [map,tone]=lights[k];
  const stamp=b.use(map,{fog:false,side:T.FrontSide});
  const glow=b.use(mask,{fog:false,transparent:true,depthWrite:false,side:T.FrontSide,blending:T.AdditiveBlending});
  return {
   draw(f,x,y,z,size){
    b.face(f,x,y,z,size,size,'#ffffff',stamp);
    b.face(f,x,y,z+.079,size*(k>=3?4.45:3.85),size*(k>=3?4.45:3.85),new T.Color(tone).multiplyScalar(k>=3?.493:.399),glow)
   },on(value){stamp.visible=glow.visible=value}
  }
 }
 const roads=[[group(0),group(1),group(2)],[group(0),group(1),group(2)]],ped=[group(3),group(4)];
 function rails(a,d,guard=true){
  let {f,width}=frame(a,d),n=Math.ceil(width/2.94);
  for(let j=0;j<=n;j++){
   let x=(j/n-.5)*width;
   b.bar(f.p(x,.07),f.p(x,1.03),.047,paint,7);
   b.box(f,x,.87,0,.129,.112,.13,'#b69851');
   if(j<n&&guard)for(let h of [.49,.59,.972])b.bar(f.p(x,h),f.p(x+width/n,h),.026,metal)
  }
  if(guard)perimeter(f,width,.26)
 }
 for(let args of [
 [[-6.04,-20.14],[-4.74,-19.32]],[[5.42,-17.84],[9.66,-19.37]],
 [[13.25,-22.99],[32.53,-41.08]],[[19.6,-6.77],[22.89,-9.93]],
 [[-27.6,-6.72],[-27.97,-12.1]],[[-34.56,-18.76],[-46.95,-22.64]],
 [[-9.91,19.89],[-22.84,30.03]],[[7.66,18.38],[24.84,31.19]],[[17.42,1.23],[18.11,4.93]],
 [[-30.77,-37.77],[-18.43,-27.92]],[[-4.49,-18.97],[4.76,-17.77],false],
 [[-4.42,15.61],[-3.48,15.51],false],[[3.48,15.61],[4.42,15.51],false],[[-5.95,-24.14],[-4.55,-31.3]]
 ])rails(...args);
 streetLamps.length=0;
 function pole(x,z,height,yaw,side,sign=false,signal=true){
  const f=pivot(x,z,yaw),cold=rng()>.35;
  perimeter(f,.45,.44);
  b.bar(f.p(0,.01),f.p(0,height),.09,paint,9);
  b.bar(f.p(.059,.1,.06),f.p(.059,height,.06),.016,metal);
  b.bar(f.p(0,.1),f.p(0,1.26),.174,post,8);
  for(let y of [1.24,2.75,3.73,height-1.25,height-.78])b.bar(f.p(0,y),f.p(0,y+.059),.127,metal,8);
  b.box(f,.13,1.57,.075,.32,.66,.28,paint,post);
  b.face(f,.13,1.55,.22,.247,.43,'#8d999b');
  b.bar(f.p(0,height-.58),f.p(side*.68,height+.11),.091,paint);
  b.bar(f.p(side*.68,height+.11),f.p(side*2.26,height+.11),.084,paint);
  b.bar(f.p(0,height-.97),f.p(side*1.39,height+.11),.039,metal);
  b.box(f,side*2.14,height+.08,0,1.04,.154,.39,'#4f5e63');
  b.box(f,side*2.14,height-.024,0,.814,.113,.27,'#fffbe5');
  const temp=cold?'#accfff':amber;
  streetLamps.push({p:f.p(side*2.14,height-.107,.074),c:new T.Color(temp)});
  b.glow(f.p(side*2.14,height-.09,.23),temp,1.39,.257,.14);
  b.glow(f.p(side*2.14,height-.091,.24),temp,.42,.762,.39);
  b.glow(f.p(side*2.14,height-.58,0),temp,4.03,.072);
  if(!signal)return;
  const high=5.69;
  b.bar(f.p(0,high+.26),f.p(side*3.72,high+.26),.08,paint,7);
  b.bar(f.p(0,high+1.05),f.p(side*2.27,high+.26),.034,metal);
  b.bar(f.p(0,high-.4),f.p(side*3.76,high-.4),.05,paint);
  const arm=side*3.18;
  b.box(f,arm,high,0,1.49,.536,.311,black,post);
  for(let k=0;k<3;k++){
   let a=arm+.473*(1-k);
   b.box(f,a,high+.191,.237,.409,.046,.434,paint);
   b.face(f,a,high,.172,.372,.379,'#060f13')
  }
  if(sign){
   signs.sign(f,side*1.51,high+.862,.158,2.58,.813,'渋谷駅前|Shibuya Sta.','#eaf7ff','#11497a');
   for(let g of [-1,1]){
    b.bar(f.p(side*1.51+g*.76,high+.168,-.087),f.p(side*1.51+g*.76,high+1.36,-.087),.036,'#636b71');
    b.box(f,side*1.51,high+.862+g*.402,.193,2.59,.021,.046,'#bcc6d2')
   }
  }
  b.box(f,side*.284,3.018,.179,.47,1,.338,black,post);
  b.face(f,side*.284,3.04,.359,.406,.91,'#071419');
  b.box(f,side*.284,3.52,.386,.489,.066,.254,metal);
  const road=roads[Math.sin(yaw)*Math.cos(yaw)>0?0:1];
  for(let m of [0,1,2]){
   road[m].draw(f,arm+[.473,-.473,0][m],high,.226,.366);
   if(m<2)ped[m].draw(f,side*.284,3.03+(m?-.204:.214),.392,.403)
  }
 }
 for(let p of [
  [-5.53,-19.72,7.13,.236,-1,false],[7.624,-19.84,6.26,-.716,1,false],
  [-15.73,-27.22,7.81,.49,-1,true],[-29.87,-15.94,8.06,.865,1,false],
  [-28.54,-2.34,8.57,1.87,1,false],[-8.59,18.54,8.28,3.47,-1,true],
  [6.67,18.03,8.52,2.74,-1,true],[18.87,5.33,7.79,-2.456,-1,false],
  [18.63,-5.1,8.26,-.973,-1,true],[13.42,-23.94,7.13,-.656,1,false,false]
 ])pole(...p);
 for(let j=0;j<6;j++){
  pole(24.91+j*8.8,-14.74-j*8.4,8.59,-.82,-1,false,false);
  pole(19.7+j*8.8,-30.2-j*8.4,8.3,-.83,1,false,false);
  pole(-28-j*9.13,-36.24-j*7.21,7.18,.82,1,false,false);
  pole(-40.71-j*9.13,-24.64-j*7.2,7.18,.68,-1,false,false)
 }
 drizzleLight(scene,streetLamps);
 // Recessed steps behind a thin glazed canopy. The opening uses the same
 // plan as the cutout drawn into the street mask in land.js.
 const panes=b.use(null,{transparent:true,opacity:.201,depthWrite:false});
 for(let {name,f,w}of exits){
  const h=2.42,front=f.at(w*.5,0,Math.PI*.5),rear=f.at(-w*.5,0,-Math.PI*.5);
  perimeter(f,w+.083,2.86);
  for(let s of [-1,1]){
   b.box(f,0,-1.653,1.316*s,w,3.987,.41,'#474453','#5f6270');
   b.box(f,0,.442,1.297*s,w+.067,.144,.365,'#656875','#8c919e');
   b.box(f,0,.639,1.33*s,w,.041,.077,'#91969c');
   b.box(f,0,1.215,1.276*s,w,.057,.057,metal);
   b.box(f,0,h,1.387*s,w+.148,.123,.138,'#383949','#6f7486');
   b.box(f,0,h-.16,1.367*s,w+.102,.072,.085,'#272834');
   b.face(f,0,1.41,1.338*s,w-.067,1.892,'#495277',panes);
   const n=Math.max(3,Math.round(w/1.437));
   for(let j=0;j<=n;j++){
    const x=w*(j/n-.5);
    b.box(f,x,1.428,1.334*s,j===0||j===n?.104:.042,2.029,.063,'#474954');
    b.face(f,x-.016,1.44,1.379*s,.017,2.018,'#888799');
    b.bar(f.p(x,h-.063,1.403*s),f.p(x,h+.167,.0),.038,'#5f6278')
   }
   b.quad(f.p(-w*.5,h+.121,0),f.p(w*.5,h+.121,0),f.p(w*.5,h-.082,s*1.339),f.p(-w*.5,h-.082,s*1.339),'#888da7',panes);
   b.box(f,0,.175,1.416*s,w-.093,.034,.033,'#666472');
   b.box(f,-.741,h-.185,s*.937,2.531,.059,.057,'#becff3');
   b.bar(f.p(w*.5,.947,1.039*s),f.p(w*.5-.539,.947,1.039*s),.028,'#c0b4ba');
   b.bar(f.p(w*.5-.539,.947,1.039*s),f.p(-w*.5+.934,-2.008,1.039*s),.027,'#a59794');
   b.box(f,-.144,-.938,s*1.091,w-.545,.067,.073,'#f1b782')
  }
  b.box(rear,0,-1.422,-.128,2.75,3.776,.319,'#2b2c38');
  b.face(rear,0,1.633,-.023,2.678,1.573,'#333b57',panes);
  b.face(rear,0,.789,-.027,2.673,.685,'#232834');
  const n=Math.floor((w-1.262)/.336);
  for(let i=0;i<n;i++){
   let x=w/2-.436-.323*i,y=-.193*(i+.93);
   b.box(f,x,y,0,.34,.216,2.359,'#575363','#737385');
   b.box(f,x+.137,y+.102,0,.052,.011,2.275,'#d9ad64')
  }
  for(let g of [front,rear]){
   b.box(g,0,2.284,.038,2.808,.491,.186,'#101626','#4a5261');
   b.box(g,0,2.02,.033,2.61,.052,.181,'#c9d3e7');
   signs.sign(g,.306,2.295,.114,2.01,.365,'渋谷駅   '+name,'#fefbfc','#172443','bold',false);
   signs.sign(g,-.963,2.295,.135,.51,.379,'M','#ecffff','#117fa4','fine',false);
   lamp(g,0,1.966,.08,'#afbeff',1.396,.146)
  }
  for(let s of [-1,1]){
   const g=f.at(w*.377,s*1.391,s<0?Math.PI:0);
   signs.sign(g,0,1.487,.029,.66,.714,name,'#fafcfd','#334566','fine',false)
  }
 }
 for(let p of [[-11.13,20.2,2.41],[-12.97,-29.48,.49],[12.23,-24.2,-.7],[-28.23,-8.14,1.45],[19.35,-2.34,-1.3]]){
  const f=pivot(...p);
  b.box(f,0,.887,0,1.47,1.64,.67,'#60696a','#86898a');b.box(f,0,1.73,0,1.52,.083,.76,metal);
  for(let j=0;j<5;j++)b.box(f,.26,1.22+j*.051,.357,.56,.027,.029,paint)
 }
 return ({walk,road,amber,flash})=>{
  for(let k=0;k<2;k++){
   const mode=road===k?(amber?2:1):0;
   for(let j=0;j<3;j++)roads[k][j].on(j===mode)
  }
  ped[0].on(!walk);ped[1].on(walk&&!flash)
 }
}
