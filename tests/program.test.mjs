import test from 'node:test';
import assert from 'node:assert/strict';
import {HOUSE,companions,FULL_ALBUM,galleryProgram,runningOrder,boxProgram,nowPlaying,cuts} from '../src/sequence.js';
import {channels} from '../src/house.js';
import {opening,direct} from '../src/director.js';
import {program} from '../src/hanabi.js';
import {DURATION,BREATH,shopAt} from '../src/score.js';
test('The shop is anchored to the western corner across distance, turns and a full rotation',()=>{
 const gate=shopAt(-3.674,18.44,.449),near=shopAt(-13,0,.449),far=shopAt(24,21,.449);
 const rear=shopAt(-3.674,18.44,.449+Math.PI),again=shopAt(-3.674,18.44,.449+Math.PI*2);
 assert.ok(gate.pan<-.1&&rear.pan>.1);
 assert.ok(near.gain>gate.gain&&gate.gain>far.gain);
 assert.ok(gate.hz>rear.hz&&near.hz>gate.hz&&gate.hz>far.hz);
 for(const k in gate)assert.ok(Math.abs(gate[k]-again[k])<1e-10);
 for(let i=0;i<320;i++){
  const a=shopAt(-27.6,-5.3,i/50);
  assert.ok(Math.abs(a.pan)<1&&a.gain<1&&a.hz>=500&&a.hz<2300)
 }
});
import {createHash} from 'node:crypto';
import {buildBronze} from '../sculpt.mjs';

test('Standalone sculpture keeps the positions and indices of the original baked mesh',async()=>{
 const mesh=await buildBronze();
 assert.deepEqual(mesh.map(buf=>buf.length),[97368,194844]);
 assert.deepEqual(mesh.map(buf=>createHash('sha256').update(buf).digest('hex')),[
  'c6cb5d7d9d531bc3cf0148a77eefe7a36a042f3f180a196ee533fab135bd4fd9',
  '1e3295f36c86e3e233d546c3b47037ff0b62393830835b266a5c80994cca2f09'
 ])
});

test('Every uploaded still takes a featured slot before ignition on all approaches',()=>{
 for(let n=0;n<=16;n++)for(let side of [9,4,5,19,10]){
  const valid=p=>Number.isInteger(p)&&((p>=0&&p<n)||(p>=HOUSE&&p<HOUSE+channels));
  const score=runningOrder(n,side),seen=new Set();
  for(let [t,p,id]of score.reel){
   const on=t+.82;
   assert.ok(on<program[0].time);
   assert.equal(nowPlaying(score,on)[1],p);
   const m=boxProgram(score.events[id],on);
   assert.equal(m.num,p,'Album '+n+' route '+side+' at '+t);
   assert.equal(m.x,1);assert.ok(valid(p));
   if(n>=14)assert.ok(p<n);
   if(p<n)seen.add(p)
  }
  assert.equal(seen.size,n);
  const featured=score.reel.map(r=>r[1]).filter(i=>i<n);
  if(n){
   assert.equal(score.reel[0][1],0);
   assert.equal(score.reel.at(-1)[1],n-1);
   assert.ok(nowPlaying(score,cuts.water)[1]<n);
   assert.deepEqual(featured,n<3?[0,0,n-1]:Array.from({length:n},(_,k)=>k));
   assert.equal(score.reel.length-featured.length,Math.max(0,14-Math.max(3,n)))
  }else{
   assert.equal(new Set(score.reel.map(r=>r[1])).size,channels)
  }
  if(n>14)assert.equal(score.reel[3][0],6.238);
  if(n>15)assert.equal(score.reel.at(-3)[0],21.215);
  assert.ok(program[0].time-score.reel.at(-1)[0]>2.89);
  for(let list of score.events){
   assert.ok(list.every((item,i)=>valid(item.frame)&&(i===0||item.at>=list[i-1].at)));
   assert.equal(boxProgram(list,-.1),undefined)
  }
 }
});
test('The opening is chosen from the last line of sight; finite camera throughout',()=>{
 const sites=Array.from({length:24},(_,j)=>({pos:[j-10,18,-40]}));
 for(const [id,x,y,z]of [[9,-18,15,-46],[4,-45,39,-16],[5,-59,39,2],[19,5,26,-32],[10,27,21,-1]])sites[id]={pos:[x,y,z]};
 const u=Object.fromEntries(['focusM','dream','soften','exposure'].map(v=>[v,{value:0}]));
 for(const [yaw,choice]of [[.31,9],[1.26,4],[2.08,5],[-.27,19],[-1.45,10]]){
  let origin=[.61,3.09,yaw,.21,50.6,1.667],id=opening(sites,origin);
  assert.equal(id,choice);
  const start=direct(-BREATH,origin,sites,u,false,id);
  start.slice(0,6).forEach((x,i)=>assert.ok(Math.abs(origin[i]-x)<1e-5));
  for(let t=-BREATH;t<DURATION;t+=1/60){
   let p=direct(t,origin,sites,u,false,id);
   assert.equal(p.length,7);assert.ok(p.every(Number.isFinite));assert.ok(p[4]>7&&p[4]<76&&p[5]>.8)
  }
 }
});
test('One rising fan, first chorus impact, then a long decay',()=>{
 const start=program[0].time,impacts=program.map(s=>s.time+s.flight);
 assert.ok(start>27.9);assert.equal(program.filter(s=>s.time===start).length,13);
 assert.ok(Math.abs(Math.min(...impacts)-30)<.003);
 assert.ok(Math.max(...impacts)<DURATION-6);
 assert.equal(program.length,28);
 for(let i=0;i<program.length;i++){
  const r=program[i];assert.ok(r.flight>1.1&&r.y>80&&r.size>.01);
  if(i>0)assert.ok(r.time>=program[i-1].time)
 }
})

import {cues} from '../src/light.js';
import {signInk,tightMemory} from '../src/util.js';
import {Adaptive,raster,FrameRate} from '../src/clarity.js';
import {RainPlate,rainTravel,stopTime,freeTime,STILL} from '../src/suspended.js';
import {umbrellas} from '../src/umbrellas.js';
import {updateWallLight,photometry} from '../src/irradiance.js';
import * as T from 'three';

test('World-space rain brakes to a full stop and resumes only on launch',()=>{
 const origin=[.6,3.01,.31,.24,50.6,1.66];
 for(let fps of [17,30,60,120]){
  let prev=rainTravel(-BREATH),still;
  for(let f=0;f<32*fps;f++){
   const t=f/fps-BREATH;
   stopTime(t,origin,51,false);
   const tick=rainTravel(t);
   assert.ok(tick>=prev-1e-9);prev=tick;
   if(t>=STILL&&t<27.99){
    assert.equal(cues.held.value,1);still??=cues.rainTime.value;
    assert.equal(cues.rainTime.value,still);
   }
   if(t>29.5){assert.equal(cues.held.value,0);assert.ok(cues.rainTime.value>still)}
  }
 }
 stopTime(-.2,origin,51,true);
 assert.equal(cues.transition.value,0);assert.equal(cues.macro.value,0);
 freeTime(51);
 assert.equal(cues.held.value,0);assert.equal(cues.rainTime.value,51)
});

test('A narrow desktop can hold 1080p. Automatic sampling can recover from a long stall.',()=>{
 const hi=raster('high',640,360,1,false,.742);
 assert.equal(hi*640,1920);assert.equal(hi*360,1080);
 assert.ok(raster('auto',640,360,1,false)>2.5);
 const meter=new Adaptive();
 for(let f=0;f<60;f++)meter.sample(1/60,false);
 for(let f=0;f<110;f++)meter.sample(1/15,false);
 assert.ok(meter.scale<1);assert.ok(meter.scale>=.742);
 for(let f=0;f<1600;f++)meter.sample(1/60,false);
 assert.equal(meter.scale,1);
 assert.ok(raster('high',844,390,3,true)**2*844*390<=2160001)
});

test('The screen casts its actual subject colour and a dark screen cannot leak its old light',()=>{
 const left=new Uint8ClampedArray(24*18*4),right=left.slice();
 for(let k=0;k<left.length;k+=4){left[k]=246;right[k+2]=245}
 const pic=data=>({aspect:1,eye:new T.Vector2(.5,.5),grid:photometry({getImageData:()=>({data})})});
 const u={};
 for(const [key,value]of Object.entries({drive:.9,ad:0,ratio:1,progress:0,keepFull:0,opening:1,blend:0}))u[key]={value};
 const board={visible:true,userData:{channel:9,left:pic(left),right:pic(right)},uniforms:u};
 const panels={panels:[board],sites:{9:{pos:[-18,15,-46],yaw:.59,w:9.86,h:15.57}}};
 updateWallLight(panels);const rgb=cues.keyEnergy.value[1];
 assert.ok(rgb.x>rgb.z*2);assert.ok(cues.power.value>0);
 u.blend.value=1;updateWallLight(panels);
 assert.ok(rgb.z>rgb.x*2);
 u.drive.value=0;updateWallLight(panels);
 assert.equal(rgb.x+rgb.y+rgb.z,0);assert.equal(cues.power.value,0)
});

test('The tilt follows the reflection past the crowd to the same principal screen',()=>{
 const sites=Array.from({length:24},(_,i)=>({pos:[i-10,18,-40]}));
 sites[19]={pos:[5.05,26.43,-32.33]};
 const u=Object.fromEntries(['focusM','dream','soften','exposure'].map(v=>[v,{value:0}]));
 const aim=(t,safe=false)=>direct(t,[.61,3.09,.31,.21,50.6,1.667],sites,u,safe);
 assert.ok(aim(15.34)[3]<-.32);assert.ok(u.focusM.value<3);
 // At 15.65 the crosswalk is still visible. The next beat lands on QFRONT.
 const mid=aim(15.65);
 assert.ok(mid[3]<0 && mid[3]>-.4);
 assert.ok(u.focusM.value>3 && u.focusM.value<7);
 const [x,z,yaw,pitch]=aim(16.226);
 assert.ok(pitch>.27);assert.ok(Math.abs(yaw-Math.atan2(x-5.05,z+32.33))<.12);
 assert.ok(aim(32.8)[3]>.92);assert.ok(aim(35.31)[3]>.96);
 assert.ok(aim(15.34,true)[3]>.25);assert.equal(aim(32.8,true)[6],0)
});

import {FootWater} from '../src/puddles.js';
import {stepPose,hipReach} from '../src/gait.js';

test('Resolved travel plants a supporting foot and never rewrites the sidewalk route seed',()=>{
 for(const hz of [24,30,60,120])for(const build of [.89,1,1.117]){
  const reach=hipReach(.651),h=.96,scale=h*build;
  const a={h,build,reach,angle:0,prevAngle:0,X:0,Z:0,prevX:0,prevZ:0,
   shift:.583,gait:1,dist:0,seed:Math.PI/2,pace:Math.PI/(2*reach*scale)};
  stepPose(a,false,0);
  const planted=a.plant*scale;
  for(let i=0;i<Math.floor(hz*2*planted/1.6);i++){
   a.prevZ=a.Z;a.Z+=1.6/hz;a.dist+=2.4/hz;
   stepPose(a,true,1/hz);
   assert.ok(Math.abs(a.Z+a.plant*scale-planted)<1e-6);
   assert.equal(a.shift,.583)
  }
  const last=a.phase;a.prevZ=a.Z;a.X=.113;
  stepPose(a,true,1/hz);
  assert.equal(a.phase,last);assert.ok(Math.abs(a.ankleX)<=.088);
  const now={...a};stepPose(a,true,0);assert.deepEqual(a,now);
  a.dist=0;stepPose(a,false,0);assert.equal(a.ankleX,0);assert.equal(a.phase,a.seed)
 }
});

test('A heel strike stays in the puddle on a frozen clock, then resets on replay',()=>{
 for(const compact of [false,true]){
  const water=new FootWater(compact);
  const person={X:1,Z:-2,angle:0,h:1,build:1,mood:.5,gait:1,width:.102,ankleX:0,reach:.322,phase:1.416};
  const crowd=[person];
  water.step(crowd,4);assert.equal(water.count,0);
  person.prevZ=-2;person.Z=-1.91;person.phase=1.814;
  water.step(crowd,4.05);
  assert.equal(water.count,1);
  const first=Array.from(water.contacts.slice(0,6));
  assert.ok(first[0]>1&&first[0]<1.2&&first[1]>-1.75&&first[1]<-1.55);
  assert.ok(first[2]>4&&first[2]<4.05);
  person.X=1.59;person.Z=-1.12;
  for(let k=0;k<150;k++)water.step(crowd,4.05);
  assert.deepEqual(Array.from(water.contacts.slice(0,6)),first);
  assert.equal(water.count,1);
  for(let k=0;k<9;k++){
   person.phase+=.397;person.prevX=person.X;person.prevZ=person.Z;person.Z+=.081;
   water.step(crowd,4.1+k*.05)
  }
  assert.equal(water.count,2);
  assert.ok(water.contacts[6]<person.X);
  assert.ok(water.contacts[7]>person.Z,'The second heel must also land in front of the body');
  water.step(crowd,0);assert.equal(water.count,0);
  person.gait=0;person.phase=7.341;water.step(crowd,.05);
  person.phase=7.98;water.step(crowd,.15);
  assert.equal(water.count,0)
 }
});

test('The camera rises through every volley, holds the last shell, then returns to the street',()=>{
 const u=Object.fromEntries(['focusM','dream','soften','exposure'].map(k=>[k,{value:0}]));
 const pose=(t,lowMotion=false)=>direct(t,[-.62,3.08,.31,.169,50.6,1.667],[],u,lowMotion);
 for(const lowMotion of [true,false])for(const fps of [15,24,30,60,120,144]){
  let prev=pose(28,lowMotion);
  for(let i=1;i<=17*fps;i++){
   const t=28+i/fps,curr=pose(t,lowMotion);
   const dy=curr[3]-prev[3];
   if(t<=37.78)assert.ok(dy>=-1e-9,'down at '+t);
   if(t>37.78)assert.ok(dy<=1e-9&&dy*fps>-.18,'settling at '+t);
   if(t>=30&&t<=37.78){
    assert.ok(curr[3]>.902&&curr[5]>1.8);
    assert.ok(u.focusM.value>145&&Math.abs(dy)*fps<.09);
    assert.ok(Math.hypot(prev[0]-curr[0],prev[1]-curr[1])*fps<1.3)
   }
   prev=curr
  }
  assert.ok(Math.abs(prev[3]-.338)<1e-7)
 }
 // A continuous curve is not enough if a real burst is outside the lens.
 for(const aspect of [16/9,844/390]){
  const cam=new T.PerspectiveCamera(60,aspect,.089,768);
  for(const q of program){
   const [x,z,yaw,pitch,fov,y,roll]=pose(q.time+q.flight);
   cam.position.set(x,y,z);cam.rotation.set(pitch,yaw,roll,'YXZ');
   cam.fov=fov*(aspect>2?Math.max(.95,1+(2-aspect)*.18):1);
   cam.updateProjectionMatrix();cam.updateMatrixWorld();
   const p=new T.Vector3(q.x,q.y,q.z).project(cam);
   assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1,'shell at '+(q.time+q.flight))
  }
 }
});

test('Short albums premiere in order and never share a cabinet, even inside a fade',()=>{
 for(let n=0;n<FULL_ALBUM;n++)for(const side of [9,4,5,10,19]){
  const {events,reel}=runningOrder(n,side);
  const times=new Set([0,30,45,46.5779,46.578,46.91,51.866,54,56.01,95]);
  for(const list of events)for(const e of list){
   for(const t of [e.start,e.at,e.start+e.span]){
    times.add(t-.00001);times.add(t);times.add(t+.00001)
   }
  }
  for(let i=0;i<n;i++){
   const debut=reel.find(row=>row[1]===i);
   const plays=events.flat().filter(e=>e.frame===i).sort((a,b)=>a.at-b.at);
   assert.equal(plays[0].at,debut[0]);assert.ok(plays[0].hero);
   assert.ok(plays.filter(e=>!e.hero).length<=1)
  }
  for(const t of times){
   const active=new Set();
   for(const list of events){
    const f=galleryProgram(list,t,n);
    if(!f)continue;
    for(const k of new Set([f.num,...(f.x<1?[f.prior]:[])])){
     if(k>=HOUSE)continue;
     assert.ok(k<n&&!active.has(k),'Album '+n+' route '+side+' time '+t+' repeat '+k);
     active.add(k)
    }
   }
   if(t>=29)assert.equal(active.size,n,'Incomplete wall '+[n,side,t])
  }
 }
});
test('All 19 cabinets carry a full album through every cut, fade and gallery turn',()=>{
 assert.equal(FULL_ALBUM,14);
 for(const side of [9,4,5,10,19])for(const n of [14,15,16]){
  const {events,reel}=runningOrder(n,side);
  const pairs=companions(n);
  assert.equal(pairs.length,19-n);
  assert.equal(new Set(pairs.flat()).size,pairs.length*2);
  assert.deepEqual(reel.map(row=>row[1]),Array.from({length:n},(_,i)=>i));
  const times=new Set([cuts.corner,25.4,29,46.57799,46.578,51.866,95]);
  for(const e of events.flat()){
   assert.ok(e.frame>=0&&e.frame<n);
   for(const t of [e.start,e.at,e.start+e.span]){
    times.add(t-.00001);times.add(t);times.add(t+.00001)
   }
  }
  for(const t of times){
   if(t<cuts.corner)continue;
   const wall=events.map(list=>galleryProgram(list,t,n));
   const slots=wall.filter(Boolean).map(f=>f.num);
   assert.equal(slots.length,19);
   assert.equal(new Set(slots).size,n);
   for(const [id,mirror] of pairs)assert.equal(wall[id].num,wall[mirror].num);
   for(const f of wall)if(f)assert.ok(f.prior<n&&f.num<n);
   const showing=id=>new Set([wall[id].num,...(wall[id].x<1?[wall[id].prior]:[])]);
   for(const p of showing(22))assert.ok(!showing(4).has(p));
  }
  const diptych=reel.filter(([t])=>t>=cuts.corner&&t<cuts.east)
   .flatMap(([t])=>[4,22].map(id=>boxProgram(events[id],t+.1).num));
  assert.equal(diptych.length,n>14?6:4);
  assert.equal(new Set(diptych).size,diptych.length);
 }
});
test('Only a short album uses commercial artwork to fill empty positions',()=>{
 for(const side of [9,4,5,10,19])for(let n=0;n<FULL_ALBUM;n++){
  const {events}=runningOrder(n,side);
  for(const t of [29,45,46.578,66]){
   const slots=events.map(list=>galleryProgram(list,t,n)).filter(Boolean).map(f=>f.num);
   assert.equal(slots.length,19);
   assert.equal(slots.filter(f=>f>=HOUSE).length,19-n)
  }
  if(n>=3)assert.ok(boxProgram(events[22],cuts.corner+.1).num<n)
 }
});
test('The last hero switch resolves quickly and a neighbour keeps a different photo',()=>{
 const {events}=runningOrder(14,9);
 const screen=(id,t)=>boxProgram(events[id],t);
 assert.equal(screen(19,25.11).x,1);
 assert.equal(screen(19,25.11).num,13);
 assert.notEqual(screen(13,20.24).num,screen(10,20.24).num);
 assert.ok(screen(13,20.24).num<14);
 assert.equal(screen(15,20.24).num,2);
});

import {pixelPitch} from '../src/clarity.js';

test('LED detail uses the physical preview footprint, leaving 1:1 and high-DPI output intact',()=>{
 assert.equal(pixelPitch(1920,640,1),3);
 assert.equal(pixelPitch(1920,640,3),1);
 assert.equal(pixelPitch(1920,1574,1),1);
 assert.equal(pixelPitch(1920,1280,1),1.5);
 assert.equal(pixelPitch(1417,844,1.68),1);
 assert.equal(pixelPitch(1920,1920,1),1);
 assert.ok(pixelPitch(1640,640,1)>2.55);
});

import {lookDelta} from '../src/look.js';
import {Screens} from '../src/display.js';
import {Tickers,finishLine} from '../src/ticker.js';
test('Desktop look is a direction in CSS pixels, independent of canvas and window size',()=>{
 const narrow={width:640,height:360},wide={width:1920,height:1080};
 const motion=lookDelta(100,10,true,narrow);
 assert.deepEqual(motion,lookDelta(100,10,true,wide));
 assert.ok(motion[0]<0&&motion[1]<0);
 assert.ok(Math.abs(motion[0]*180/Math.PI+8.594)<.01);
 assert.deepEqual(lookDelta(100,10,true,wide,1,true),motion.map(n=>-n));
 assert.ok(Math.abs(lookDelta(100,10,true,wide,.55)[0]/motion[0]-.55)<1e-6);
 assert.ok(lookDelta(100,10,false,narrow).every(n=>n>0))
});
test('QFRONT always covers the cabinet, even on the first frame of a takeover',()=>{
 const mock=Object.create(Screens.prototype);
 mock.panels=[];mock.screen=[];mock.sites=[];mock.titles=[null];
 const wall={pos:[5,26.4355,-32.33],yaw:-.46,w:17.211,h:22.989};
 mock.sites[19]=wall;
 const m=mock.material({shader:options=>new T.ShaderMaterial(options)},19,wall.w,wall.h,.49);
 const corners=Array.from({length:4},()=>new T.Vector4(.41,.3,.1,1));
 mock.frames=[{aspect:1.25,eye:new T.Vector2(.5,.5),cast:new T.Vector3(.4,.2,.3),edges:corners}];
 for(const age of [0,.022,.041,.073,.091,.132,.182,1.1]){
  mock.expose(m,{num:0,prior:0,first:true,x:1,age});
  assert.equal(m.uniforms.opening.value,1);assert.equal(m.visible,true);
  assert.ok(Number.isFinite(m.uniforms.drive.value))
 }
 assert.ok(m.uniforms.drive.value>0);m.dispose()
});
test('Only a discovered ribbon is changed and reset removes the name until the next approach',()=>{
 const signs=Object.create(Tickers.prototype);
 signs.motion=true;
 signs.rows=[0,1,2].map(id=>({id,aspect:8,pace:1.55,stock:{span:.3},custom:id===2?null:{span:id?.35:1,fixed:!id},
  start:null,m:{uniforms:{serviceUV:{value:new T.Vector2()},letterUV:{value:new T.Vector2()},boardClock:{},reveal:{},drive:{}}}}));
 const revealed=()=>signs.rows.map(r=>r.m.uniforms.reveal.value);
 signs.update(78);assert.deepEqual(revealed(),[0,0,0]);
 signs.update(79,1);signs.update(80);assert.deepEqual(revealed(),[0,1,0]);
 signs.update(81,-1,1);const x=signs.rows[1].m.uniforms.letterUV.value.y;
 signs.update(82,-1,1);assert.deepEqual(revealed(),[1,1,0]);
 assert.notEqual(signs.rows[1].m.uniforms.letterUV.value.y,x);
 signs.reset();signs.update(0);assert.deepEqual(revealed(),[0,0,0])
});

import {copyFor,linesFor,Dedication} from '../src/dedication.js';
import {crossingStep} from '../src/view.js';

test('The first address, full billboard, and postcard stay distinct',()=>{
 assert.deepEqual(copyFor({messages:['  小满  ','小满，新年快乐！','冬']}),
  {name:'小满',headline:'小满，新年快乐！',sub:'',lines:['小满','小满，新年快乐！','冬']});
 assert.equal(copyFor({messages:['小满','新年快乐']}).sub,'小满');
 for(const data of [{note:'某某新年快乐'},{messages:['某某新年快乐']},{messages:['','某某新年快乐']}]){
  const o=copyFor(data);
  assert.equal(o.headline,'某某新年快乐');assert.equal(o.lines[0],'某某')
 }
 assert.equal(copyFor({messages:['','祝大家新年快乐']}).name,'');
 assert.equal(copyFor({messages:['兔子','雪儿生日快乐']}).name,'兔子');
 assert.equal(copyFor({note:'只给明信片',noteOnly:true}).headline,'');
 assert.equal(copyFor({note:'只给明信片',messages:['','街上的话']}).headline,'街上的话');
 assert.ok(copyFor({note:'空',noteOnly:true}).lines.every(x=>!x));
 assert.equal(copyFor().headline,'');
});
test('Billboard text wraps on punctuation and preserves complete graphemes',()=>{
 assert.deepEqual(linesFor('好久不见。还记得那天的雨吗？'),['好久不见。','还记得那天的雨吗？']);
 assert.deepEqual(linesFor('小满，新年快乐'),['小满，新年快乐']);
 for(const s of ['愿你每次抬头都看到烟花，愿你每天走过这座城的时候都听见最喜欢的歌。','小满🫶🏼生日快乐，🥂我们明年再见！','朝夕🌠岁月🌠一年🌠四季🌠十一月🎵']){
  const rows=linesFor(s);
  assert.equal(rows.join(''),s);assert.ok(rows.every(x=>!x.startsWith('🏼')));
  assert.ok(rows.every(x=>x.length>0))
 }
});
test('A greeting is hidden while browsing, follows the scrolling name, then resets on replay',()=>{
 const g=Object.create(Dedication.prototype);
 g.pages=['page1','page2'];g.copy={name:'小满'};g.reset();
 const uniforms=()=>({copyPlate:{value:'ad'},ad:{value:2},progress:{value:0},drive:{value:.8}});
 const read=t=>{g.update(t);const u=uniforms();g.show(u,0);return u.copyPlate.value};
 assert.equal(read(108),'ad');
 g.begin(111);assert.equal(read(112.8),'ad');
 assert.equal(read(114.4),'page1');assert.equal(read(116.9),'page2');
 g.reset();assert.equal(read(500),'ad')
});
test('The name cue has only a walking distance, independent of heading, frame rate and message length',()=>{
 for(const duration of [5.64,8.04,10.44])for(const fps of [15,24,30,60,120]){
  let r=9.857;
  for(let i=1;i<=Math.ceil(fps*duration);i++){
   const delta=crossingStep(r,1/fps,duration-i/fps);
   assert.ok(delta>=0&&delta<=1.86/fps);
   r-=delta;assert.ok(r>=3.15-1e-7)
  }
  assert.ok(Math.abs(r-3.15)<1e-7);
  assert.equal(crossingStep(2.3,.1,1),0);
  assert.equal(crossingStep(9.8,0,0),0);
 }
});
test('The name leads the distant billboard, then the near ribbon echoes its greeting',()=>{
 const g=Object.create(Dedication.prototype);
 g.copy={name:'小满'};g.pages=['p'];g.reset();assert.equal(g.litRibbons,0);
 g.begin(13);g.update(13.9);assert.equal(g.litRibbons,0);
 g.update(14.22);assert.equal(g.litRibbons,1);
 g.update(13+g.revealAt+.1);assert.equal(g.litRibbons,1);
 g.update(13+g.revealAt+.55);assert.equal(g.litRibbons,2);
 g.reset();assert.equal(g.litRibbons,0)
});
test('The close umbrella crosses the wide view and clears before suspended drops recede',()=>{
 const p=[-3.57,9.1,-1.234,.415,50.6,1.67];
 const read=t=>{stopTime(t,p,54,false);return ['transition','macro','held'].map(k=>cues[k].value)};
 assert.deepEqual(read(-BREATH),[0,0,0]);
 assert.deepEqual(read(-.79),[1,0,0]);
 assert.deepEqual(read(-.085),[1,1,1]);
 const stopped=cues.rainTime.value;assert.equal(cues.fieldScale.value,1);
 assert.deepEqual(cues.eyeLine.value.toArray(),[p[0],p[5],p[1],p[2]]);
 const trailing=read(.535);
 assert.ok(Math.abs(trailing[0]-.5)<1e-8);
 assert.deepEqual(read(.82),[0,1,1]);
 assert.deepEqual(trailing.slice(1),[1,1]);
 assert.deepEqual(read(1.285),[0,1,1]);assert.equal(cues.rainTime.value,stopped);
 assert.deepEqual(read(2.38),[0,0,1]);freeTime(52)
});
test('Both device profiles keep the full foreground bubble layout and the moving opaque umbrella',()=>{
 const layouts=[];
 for(const small of [true,false]){
  const layer=new RainPlate(small,{target:{},film:{uniforms:{}}});
  const rain=layer.scene.children[0],seed=rain.geometry.getAttribute('seed'),p=rain.geometry.getAttribute('spawn');
  const near=[];
  for(let i=0;i<seed.count;i++)if(seed.getZ(i)>1)near.push([p.getX(i),p.getY(i),p.getZ(i),seed.getX(i)]);
  assert.equal(near.length,94);
  assert.ok(near.some(([x,y,z,r])=>x<0&&r>.8)&&near.some(([x,y,z,r])=>x>0&&r>.8));
  layouts.push(near);rain.geometry.dispose();rain.material.dispose();layer.buffer.dispose()
 }
 assert.deepEqual(layouts[0],layouts[1]);
 const scene=new T.Scene(),walker=new T.InstancedBufferGeometry();
 for(const key of ['loc','stepData'])walker.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(4),4));
 const canopy=umbrellas(scene,walker,false,true);
 for(const key of ['loc','stepData'])assert.equal(canopy.getAttribute(key),walker.getAttribute(key));
 assert.equal(scene.children[0].material.transparent,false);
 canopy.computeBoundingBox();const span=canopy.boundingBox.getSize(new T.Vector3());
 assert.ok(span.x>1.5&&span.z>1.5);
 canopy.dispose();walker.dispose();scene.children[0].material.dispose()
});

test('The local rate readout excludes the gate and a hidden tab and summarises the show',()=>{
 const m=new FrameRate();
 m.sample('entry',0);for(let i=0;i<400;i++) m.sample('entry',.1);
 assert.equal(m.text(),'');m.sample('street',.02);
 for(let i=0;i<70;i++)m.sample('street',1/35);
 assert.match(m.text(),/35 帧/);
 m.sample('overture',.1);
 for(let i=0;i<30;i++)m.sample('overture',1/30);
 m.sample('run',7);m.sample('run',0);
 for(let i=0;i<60;i++)m.sample('run',1/60);
 m.sample('after',1/60);
 assert.equal(m.text(),'演出平均 45 帧/秒');
 m.sample('street',1/35);assert.equal(m.text(),'')
});
test('A heavy mobile scene backs off and recovers without degrading the high setting',()=>{
 for(const handheld of [true,false]){
  const q=new Adaptive(),hi=raster('high',844,390,3,handheld,1);
  for(let j=0;j<270;j++)q.sample(.076,handheld);
  assert.ok(q.scale<=.66&&q.scale>=.59);
  assert.equal(raster('high',844,390,3,handheld,q.scale),hi);
  for(let j=0;j<3400;j++)q.sample(1/60,handheld);
  assert.equal(q.scale,1)
 }
 const size=(x)=>raster(x,844,390,3,true)**2*844*390;
 assert.ok(size('low')<=620001&&size('auto')<=1180001&&size('high')>1490000)
});
test('Packed sign masks preserve alpha, two-channel tint, and top-to-bottom orientation',()=>{
 const c={canvas:{width:2,height:2},getImageData:()=>({data:Uint8Array.from([7,5,3,9,4,2,8,6,1,7,3,5,8,3,2,0])})};
 const a=signInk(c),b=signInk(c,true);
 assert.equal(a.format,T.RedFormat);assert.equal(b.format,T.RGFormat);
 assert.deepEqual([...a.image.data],[5,0,9,6]);
 assert.deepEqual([...b.image.data],[1,7,8,3,7,5,4,2]);
 assert.equal(a.generateMipmaps,true);assert.equal(a.flipY,false)
});
test('The near fascia spells the name before the dedication, then loses its amber cue on reset',()=>{
 const g=Object.create(Dedication.prototype);g.copy={name:'小满'};g.pages=['x'];g.reset();
 assert.equal(g.invitation,0);g.begin(8);g.update(9.23);assert.equal(g.litRibbons,1);assert.ok(g.addressAge<0);
 g.update(10.1);assert.ok(g.addressAge>.6);assert.equal(g.invitation,1);assert.equal(g.litRibbons,1);
 g.update(11.3);assert.equal(g.litRibbons,2);
 g.reset();assert.equal(g.invitation,0);assert.ok(g.addressAge<0);
 g.copy={name:''};g.begin(1);g.update(3);assert.ok(g.addressAge<0)
});
test('Memory hints lower mobile texture cost without treating a narrow desktop as a phone',()=>{
 assert.equal(tightMemory(true,4),true);
 for(const gb of [0,null,8,16,NaN])assert.equal(tightMemory(true,gb),false);
 assert.equal(tightMemory(false,2),false)
});
test('The end of a long greeting holds inside the fascia before the wipe, including reduced motion',()=>{
 for(const seconds of [2.45,3.1,4.87,7.33]){
  for(const motion of [true,false]){
   const line={span:.34,stop:.651};
   let prev=0;
   for(let i=0;i<=seconds*60;i++){
    const now=finishLine(i/60,seconds,line,.047,motion);
    assert.ok(now>=prev-1e-7&&now<=line.stop+.00001);prev=now
   }
   assert.ok(Math.abs(finishLine(seconds-.40,seconds,line,.047,motion)-line.stop)<1e-6);
   assert.ok(Math.abs(finishLine(seconds+.62,seconds,line,.047,motion)-line.stop)<1e-6);
   assert.ok(finishLine(seconds+1.88,seconds,line,.047,motion)>line.stop)
  }
 }
});

async function withConcert(doc,run){
 const shared=['SHOW','QA','document'],prev=shared.map(k=>globalThis[k]);
 try{
  globalThis.SHOW=globalThis.QA=false;globalThis.document=doc;
  const {Concert}=await import('../src/concert.js');
  run(Object.create(Concert.prototype))
 }finally{
  shared.forEach((k,i)=>{if(prev[i]===undefined)delete globalThis[k];else globalThis[k]=prev[i]})
 }
}

test('A greeting leaves steering alone and waits for a close-up to finish before handing over',()=>{
 const noop=()=>{},el={hidden:true,focus:noop,setAttribute:noop,classList:{add:noop,contains:()=>false}};
 return withConcert({getElementById:()=>el},c=>{
  const holds=[],angles=[],gift=Object.assign(Object.create(Dedication.prototype),{pages:[1],duration:5.64});
  const p={camera:{rotation:{y:1.12}},engaged:true,walking:true,hold:x=>holds.push(x),
   framing:[1.31,4,1.12,.184,50.6,1.667]};
  Object.assign(c,{enabled:true,world:44,elapsed:7,state:'street',stateUI:noop,player:p,
   sky:{reset:noop},pyro:{clear:noop},explore:{release:noop},lens:{film:{uniforms:{clock:{},focusM:{}}}},
   sound:{enable:noop,recognition:noop,performance:noop,orient:x=>angles.push(x)},
   panels:{gift,letters:{reset:noop},outside:t=>gift.update(t),route:noop,
    sites:Array.from({length:24},(_,i)=>({pos:[i-12,17,-32]}))}});
  c.play(true);assert.equal(c.state,'overture');assert.ok(c.onFoot);
  c.overture(3.43,true);assert.equal(c.auto,false);assert.deepEqual(holds,[]);
  p.zoomed=true;p.camera.rotation.y=p.framing[2]=-1.35;
  c.overture(2.3,true);assert.deepEqual(angles,[1.12,-1.35]);assert.deepEqual(holds,[]);
  p.zoomed=false;c.overture(1/60,false);
  assert.equal(c.state,'run');assert.equal(c.t,-BREATH);assert.deepEqual(holds,[true]);
  assert.deepEqual(c.origin,[1.31,4,-1.35,.184,50.6,1.667]);
  freeTime(0)
 })
});

test('Saving a real film frame measures the note, adds the date and requests a JPEG',()=>{
 const card={},text=[],copies=[];
 const ctx={canvas:card,fillRect(){},drawImage(...args){copies.push(args)},
  measureText:value=>({width:value.length*32}),fillText:value=>text.push(value)};
 card.getContext=()=>ctx;
 card.toBlob=(_callback,type)=>{card.mime=type};
 return withConcert({createElement:()=>card},c=>{
  const frame={width:2560,height:1440};
  c.moment=frame;c.when=new Date(2026,11,31,18);c.data={note:'新年快乐'};
  c.save();
  assert.equal(copies[0][0],frame);assert.equal(card.width,2560);
  assert.ok(card.height>1440);assert.ok(text.includes(c.data.note));
  assert.ok(text.some(x=>x.includes('2026')));assert.equal(card.mime,'image/jpeg')
 })
});
