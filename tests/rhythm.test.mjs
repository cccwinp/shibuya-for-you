import test from 'node:test';
import assert from 'node:assert/strict';
import {HOUSE,cuts,boxProgram,runningOrder,nowPlaying} from '../src/sequence.js';
import {direct} from '../src/director.js';
import {rainTravel,streetTravel,visualTime,STILL,stopTime,freeTime} from '../src/suspended.js';
import {Score,BREATH} from '../src/score.js';
import * as T from 'three';
import {walkers} from '../src/walkers.js';
import {cues} from '../src/light.js';

const sites=Array.from({length:24},(_,i)=>({pos:[i-10,18,-40]}));
for (const [id,...pos] of [[9,-18.1,15.7,-46.6],[11,-31.3,19.6,-46.3],
 [4,-45.3,39.3,-16],[5,-59,39,2],[19,5,26.4,-32.3],[10,27,20.6,-1.3]])sites[id]={pos};
const origin=[-.616,3.089,.306,.162,50.6,1.687],routes=[4,5,9,10,19];
function sample(t,side=9,reduced=false){
 const u=Object.fromEntries(['focusM','dream','soften','exposure'].map(k=>[k,{value:0}]));
 const clock=visualTime(t,reduced);
 const pose=direct(clock,origin,sites,u,reduced,side);
 return {pose,focus:u.focusM.value,fov:pose[4],u,rain:rainTravel(clock)};
}
test('After the wipe every approach holds through the last silent fraction of a second',()=>{
 assert.equal(STILL,-.288);
 assert.equal(visualTime(-BREATH),-BREATH);
 for(const side of routes){
  const held=sample(STILL,side);
  assert.ok(Math.abs(held.focus-.721)<1e-8);
  for(const t of [-.287,-.261,-.226,-.2,-.08,-.0001])assert.deepEqual(sample(t,side),held);
  assert.ok(rainTravel(STILL-.1)<held.rain);
 }
 assert.equal(visualTime(-.1,true),-.1);
 assert.equal(visualTime(.02),.02);
});
test('The piano starts a near move before focus travels from the rain to the portrait',()=>{
 const start=sample(0),first=sample(1/60),shoulder=sample(1/3),end=sample(.65);
 assert.equal(start.fov,origin[4]);
 assert.ok(first.fov<start.fov);
 assert.ok(shoulder.fov>46 && shoulder.fov<48);
 assert.ok(end.fov>41 && end.fov<43);
 assert.ok(sample(.22).focus<1 && shoulder.focus>.9 && shoulder.focus<1.21);
 assert.ok(end.focus>4 && end.focus<9 && sample(.8).focus>45);
 assert.ok(sample(1/3,9,true).focus>25);
 const travel=Math.hypot(shoulder.pose[0]-origin[0],shoulder.pose[1]-origin[1]);
 assert.ok(travel>.10 && travel<.31);
 assert.ok(sample(1.925).fov<20 && sample(2.337).fov===sample(1.925).fov);
 for(const side of routes){
  let last=sample(0,side);
  for(let f=1;f<=48;f++){
   const here=sample(f/60,side);
   assert.ok(here.fov<last.fov && here.focus>0);
   last=here;
  }
 }
});
test('In each approach the note leaves droplets in focus and the push lands before the reply',()=>{
 for(const side of routes)for(const fps of [15,24,30,48,60,90,120]){
  for(const phase of [.02,.47,.91]){
   const at=f=>sample((f+phase)/fps,side);
   const a=at(-1),b=at(0);
   assert.equal(a.fov,origin[4]);
   assert.ok(b.fov<a.fov&&Math.abs(a.focus-b.focus)<1e-9);
   assert.ok(at(Math.floor(.2*fps)).focus<1.07);
   assert.ok(at(Math.ceil(.88*fps)).focus>25);
   assert.equal(at(Math.ceil(1.93*fps)).fov,sample(2.24,side).fov)
  }
 }
});
test('The whole roof is lit on the first frame of the cut even at uneven frame rates',()=>{
 assert.equal(cuts.corner,4.988);
 for(const side of routes)for(const n of [1,2,7,14,15,16]){
  const score=runningOrder(n,side);
  for(const fps of [17,24,30,60,120])for(const phase of [0,.21,.91]){
   const t=cuts.corner+phase/fps;
   for(const id of [4,5,21,22,23]){
    const m=boxProgram(score.events[id],t);
    assert.ok(m && m.x===1,'Unlit roof '+id+' on approach '+side);
   }
   assert.equal(boxProgram(score.events[4],t).num,nowPlaying(score,t)[1]);
  }
  for(const [at,frame,id]of score.reel){
   const m=boxProgram(score.events[id],at);
   assert.equal(m.num,frame);
   if([cuts.corner,cuts.east,cuts.glass,cuts.water,cuts.return,cuts.reverse,cuts.home].includes(at))
    assert.equal(m.x,1,'Previous image on the first frame at '+at);
  }
 }
});
test('Glass changes keep the outgoing crop and cross the midpoint on the beat',()=>{
 const list=runningOrder(14).events[19];
 for(const [t,last] of [[cuts.double,cuts.glass],[cuts.triple,cuts.double]]){
  const m=boxProgram(list,t);
  assert.ok(Math.abs(m.x-.5)<1e-9);
  assert.equal(m.age,0);
  assert.ok(Math.abs(m.priorAge-(t-last))<1e-9);
  assert.equal(boxProgram(list,t+.035).x,1);
  assert.equal(boxProgram(list,t-.035).num,m.prior);
 }
});
test('Identical images hold their crop across repeated cues',()=>{
 for(let n=1;n<=16;n++)for(const side of routes){
  for(const list of runningOrder(n,side).events){
   if(n===1)assert.ok(list.every(({frame})=>frame===0||frame>=HOUSE));
   for(let i=1;i<list.length;i++)assert.notEqual(list[i-1].frame,list[i].frame);
   if(list.length)assert.equal(boxProgram(list,list[0].start-.0001),undefined);
  }
 }
});
test('Last portrait lands continuously on the first frame of the fireworks crane',()=>{
 for(const reduced of [false,true]){
  const a=sample(25.65-.000001,9,reduced),b=sample(25.65,9,reduced);
  a.pose.forEach((x,i)=>assert.ok(Math.abs(x-b.pose[i])<1e-5));
  assert.ok(Math.abs(a.focus-b.focus)<1e-5);
 }
});

test('Reflection, crossing and wall share one continuous, rate-limited camera move',()=>{
 const start=sample(cuts.water),past=sample(cuts.street),reveal=sample(16.226);
 assert.ok(start.pose[3]<-.57 && start.focus<3);
 assert.ok(past.pose[3]>-.45 && past.pose[3]<-.22);
 assert.ok(past.focus>3 && past.focus<6);
 assert.ok(reveal.pose[3]>.26 && reveal.focus>28);
 // Units per second for x, z, yaw, pitch, field of view, height and roll.
 const bound=[1.3,1.59,.36,1.52,23,.72,.115];
 for(const fps of [15,17,24,30,60,90,120,144])for(const phase of [0,.49,.98]){
  let prev=sample(cuts.water+phase/fps);
  for(let i=1;cuts.water+(i+phase)/fps<cuts.return;i++){
   const now=sample(cuts.water+(i+phase)/fps);
   now.pose.forEach((v,j)=>assert.ok(Math.abs(v-prev.pose[j])*fps<bound[j],
     'Camera component '+j+' jumped at '+fps+' fps, frame '+i));
   assert.ok(now.focus>=prev.focus && (1/prev.focus-1/now.focus)*fps<.75);
   assert.ok(now.fov>=prev.fov);
   prev=now;
  }
 }
});
test('Street beat does not swap the reflected subject or break reduced motion',()=>{
 for(let n=1;n<=16;n++){
  const score=runningOrder(n);
  const wall=score.events[19],frame=boxProgram(wall,cuts.water).num;
  for(const t of [cuts.street-.01,cuts.street,cuts.street+.01,16.12,16.226,17.46]){
   assert.equal(boxProgram(wall,t).num,frame);
   assert.equal(nowPlaying(score,t)[1],frame);
  }
 }
 for(let t=cuts.water;t<cuts.return;t+=1/60){
  const {pose,focus}=sample(t,9,true);
  assert.ok(pose[3]>.2 && pose[4]>67 && focus===30 && pose[6]===0);
 }
});

test('Willows, wet crossing and final volley share a continuous sightline at every frame rate',()=>{
 for(const fps of [15,17,24,30,60,90,120,144]){
  for(const phase of [0,.32,.91]){
   let before=sample(31+phase/fps);
   for(let i=1;i<=4.4*fps;i++){
    const now=sample(31+(i+phase)/fps);
    const [dx,dz,yaw,pitch,fov,dy,roll]=now.pose.map((v,k)=>Math.abs(v-before.pose[k])*fps);
    assert.ok(Math.hypot(dx,dz)<3.24 && dy<1.75);
    assert.ok(yaw<.33 && pitch<1.08 && roll<.065 && fov<11);
    assert.ok(Math.abs(1/now.focus-1/before.focus)*fps<.23);
    before=now
   }
  }
 }
});

test('Moving the lens cannot push a walker through the crowd or bypass the stride limit',()=>{
 const oldShow=globalThis.SHOW,oldQA=globalThis.QA;
 globalThis.SHOW=true;globalThis.QA=false;
 try{
  for(const small of [false,true]){
   const rig=()=>walkers(new T.Scene(),small,new T.PerspectiveCamera(69,16/9,.089,768));
   const audience=rig(),otherAngle=rig();
   assert.equal(audience.casters.length,otherAngle.casters.length);
   assert.ok(audience.casters.length>350);
   const previous=new Float64Array(audience.casters.length*3);
   for(const fps of [17,30,60,120]){
    // The world clock advances at 16.4% of the music clock in this shot.
    // Include the two original cut points and a deliberately large camera jump.
    let prev;
    for(let f=0;f<4.2*fps;f++){
     const t=31.125+f/fps,street=55.5461666667+.164*(t-28-.75);
     stopTime(t,origin,54.61,false);
     const [x,z]=sample(t).pose;
     audience(street,{x,z});
     otherAngle(street,t<34.92?{x:f%2?3.1:-8.6,z:f%2?8.91:1.8}:{x,z});
     let maxDelta=0,maxTurn=0,error=0;
     for(let k=0;k<audience.casters.length;k++){
      const a=audience.casters[k],b=otherAngle.casters[k],i=k*3;
      error=Math.max(error,Math.abs(a.X-b.X),Math.abs(a.Z-b.Z),Math.abs(a.angle-b.angle));
      if(prev!==undefined){
       maxDelta=Math.max(maxDelta,Math.hypot(a.X-previous[i],a.Z-previous[i+1]));
       const turn=a.angle-previous[i+2];
       maxTurn=Math.max(maxTurn,Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn))))
      }
      previous[i]=a.X;previous[i+1]=a.Z;previous[i+2]=a.angle
     }
     assert.equal(error,0,'View-dependent position at '+t+' / '+fps);
     if(prev!==undefined){
      assert.ok(maxDelta<=3.4191*(street-prev),'Stride jump at '+t+' / '+fps);
      assert.ok(maxTurn<=2.1901*(street-prev),'Turn jump at '+t+' / '+fps)
     }
     prev=street
    }
   }
  }
 }finally{
  freeTime(0);
  if(oldShow===undefined)delete globalThis.SHOW;else globalThis.SHOW=oldShow;
  if(oldQA===undefined)delete globalThis.QA;else globalThis.QA=oldQA
 }
});
test('silent playback can progress, but a suspended running score must hold the picture',()=>{
 const prior=globalThis.QA;
 try{
  globalThis.QA=false;
  const score=Object.create(Score.prototype);
  assert.equal(score.time(4),4);
  score.ctx={state:'suspended',currentTime:2};
  score.downbeat=1;
  assert.equal(score.time(4),4);
  score.ctx.state='running';
  assert.equal(score.time(4),1);
  for(const state of ['suspended','interrupted']){
   score.ctx.state=state;
   assert.equal(score.time(7.2),1)
  }
  score.ctx.state='running';score.ctx.currentTime=2.25;
  assert.equal(score.time(7.3),1.25);
  score.ctx.state='closed';assert.equal(score.time(7.4),7.4)
 }finally{if(prior===undefined)delete globalThis.QA;else globalThis.QA=prior}
});
test('the street restarts once and travels the same distance at every final beat',()=>{
 const edge=streetTravel(28);
 const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-7);
 for(const x of [-BREATH,0,12,27.99,28])approx(streetTravel(x),rainTravel(x));
 approx(streetTravel(29.5),edge+.164*.75);
 approx(streetTravel(45),edge+.164*(17-.75)+.836*6.59/2);
 approx(streetTravel(46)-streetTravel(45),1);
 for(const fps of [24,30,60,120,144]){
  let prior=streetTravel(0);
  for(let n=1;n<=45*fps;n++){
   const x=streetTravel(n/fps);
   assert.ok(x>=prior&&x-prior<=1/fps+1e-7);
   prior=x
  }
  approx(prior,streetTravel(45))
 }
});
