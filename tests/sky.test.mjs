import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Afterglow,curtainCall,echoes,screenPoint} from '../src/afterglow.js';
import {DURATION} from '../src/score.js';
import {Hanabi,fireworksLight,lightsOut} from '../src/hanabi.js';
import {cues} from '../src/light.js';
import {ribbons} from '../src/embers.js';
import {PhotorealPyroEngine} from '../src/fireworks/pyroEngine.js';

const box={left:20,top:48,width:840,height:390};
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
test('Roof highlights react to each burst and fall away faster than the reflected glow',()=>{
 const shells=[{time:0,flight:1,size:1.3,palette:'kamuroGold',dir:new T.Vector3(0,.7,-.7).normalize()}];
 const light=cues.fireFlash.value;
 fireworksLight(.98,shells);assert.ok(light.every(x=>x.length()===0));
 fireworksLight(1,shells);
 const peak=light[1].length(),bounce=cues.fireLight.value[1].w;
 assert.ok(peak>.25&&light[1].x>light[1].y&&light[1].y>light[1].z);
 assert.ok(!light[0].length()&&!light[2].length());
 fireworksLight(1.96,shells);
 assert.ok(light[1].length()<peak*.13&&cues.fireLight.value[1].w>bounce*.25);
 shells.push({time:1,flight:1,size:.91,palette:'blueHour',dir:new T.Vector3(-.7,.7,-.2).normalize()});
 fireworksLight(2,shells);assert.ok(light[0].z>light[0].x&&light[0].length()>light[1].length());
 lightsOut();assert.ok(light.every(x=>x.length()===0));eq(cues.firePower.value,0)
});
test('Cloud light includes every shell, independent of emission order and viewing direction',()=>{
 const shells=Array.from({length:13},(_,i)=>{
  const angle=i*Math.PI/3;
  return {time:0,flight:1,size:.4+.07*i,palette:i%2?'pearl':'blueHour',
   dir:new T.Vector3(Math.sin(angle),.91,-Math.cos(angle)).normalize()}
 });
 const read=order=>{
  fireworksLight(1.1,order);
  return cues.skyGlow.value.map((v,i)=>[...v.toArray(),...cues.skyHue.value[i].toArray()])
 };
 const first=read(shells),other=read(shells.slice().reverse());
 first.forEach(([x,y,z,w],i)=>{
  eq(Math.hypot(x,y,z),1);assert.ok(w>0);
  first[i].forEach((n,j)=>eq(n,other[i][j]))
 });
 shells[0].size*=2;assert.ok(read(shells)[0][3]>first[0][3]);
 lightsOut();eq(cues.skyLevel.value,0);assert.ok(cues.skyGlow.value.every(v=>!v.w))
});
function rehearsal({reduced=false,small=false}={}){
 const camera=new T.PerspectiveCamera(50.6,16/9,.089,768);
 camera.position.set(-3.38,1.667,6.116);camera.rotation.set(.338,-.061,0,'YXZ');
 const player={camera,layout:{rotated:false},get framing(){return [0,0,camera.rotation.y,camera.rotation.x]},
  nudge(x,y){camera.rotation.y+=x;camera.rotation.x+=y}};
 const log={launch:[],modes:[]};
 const engine=Object.create(Hanabi.prototype);
 engine.cloud=new T.Group();engine.mains=new T.Group();
 const stub={geometry:{setDrawRange(){}}};
 engine.fx={rockets:[],subBursts:[],ashReignites:[],ribbonMesh:stub,sparkPoints:stub,smokePool:[],flashPool:[],
  launchRocket(pos,q){log.launch.push({...q,pos,at:engine.prev})},update(){}};
 const sky=new Afterglow(engine,player,[],small,reduced,k=>log.modes.push(k));
 sky.enter(DURATION);
 const wait=(duration,dt=1/60,inspect=false)=>{
  while(duration>1e-6){const step=Math.min(dt,duration);sky.tick(step,inspect);duration-=step}
 };
 return {sky,engine,log,camera,player,wait}
}

test('Automatic echoes are sparse after the coda, then the sky sleeps on fast and slow displays',()=>{
 assert.equal(echoes.length,14);
 for(const dt of [1/120,1/30,.137]){
  const {sky,wait,engine,log}=rehearsal();
  wait(.25,dt);assert.equal(log.launch.length,0);wait(42,dt);
  assert.equal(log.launch.length,14);
  for(const [i,event]of log.launch.entries())assert.ok(Math.abs(event.at-DURATION-echoes[i][0])<dt+.0001);
  assert.equal(sky.live.length,0);assert.equal(engine.next,0);assert.ok(!engine.cloud.visible&&!sky.cruise);
  eq(cues.firePower.value,0);
  wait(95,dt);assert.equal(log.launch.length,14);
  sky.mode();wait(2,dt);assert.equal(log.launch.length,15)
 }
});

test('One tap projects a real sky point, while a nearby double tap only returns the gaze',()=>{
 const {sky,wait,log,camera}=rehearsal();
 wait(curtainCall+4);const start=log.launch.length;
 assert.ok(sky.tap(314,131,box));wait(.35);eq(start+1,log.launch.length);
 const point=log.launch.at(-1).pos.clone().project(camera),hit=screenPoint(314,131,box,false);
 eq(point.x,hit.x);eq(point.y,hit.y);
 sky.tap(300,122,box);wait(.18);sky.tap(307,123,box);wait(2);
 assert.equal(log.launch.length,start+1);eq(camera.position.x,-3.38);assert.ok(Math.abs(camera.rotation.x-.656)<.002);
 const r=screenPoint(box.left+.8*390,box.top+.34*840,{...box,width:390,height:840},true);
 eq(r.x,-.32);eq(r.y,.6)
});

test('Geometry occludes a tap and the pavement never becomes a launcher',()=>{
 const {sky,wait,camera}=rehearsal({reduced:true});
 const wall=new T.Mesh(new T.PlaneGeometry(1200,1200),new T.MeshBasicMaterial());
 wall.position.z=-32;wall.updateMatrixWorld();sky.facades.push(wall);
 assert.equal(sky.tap(300,121,box),false);wait(.34);assert.equal(sky.wheel,0);
 sky.facades.length=0;
 assert.equal(sky.tap(400,423,box),false);wait(2);
 eq(camera.rotation.x,.338);assert.equal(sky.wheel,0)
});

test('The five shells launch together, open in depth and fade during photo inspection',()=>{
 const {sky,wait,log,engine,camera}=rehearsal({small:true});
 wait(43);sky.center();wait(2);camera.updateMatrixWorld();const since=sky.elapsed;
 assert.ok(sky.salute());assert.ok(!sky.salute());wait(2,.06,true);
 eq(sky.elapsed,since);assert.equal(log.launch.length,19);assert.ok(cues.firePower.value>0);
 const points=log.launch.slice(-5).map(v=>v.pos.clone().project(camera)).sort((a,b)=>a.x-b.x);
 const spread=xs=>Math.max(...xs)-Math.min(...xs);
 const gaps=points.slice(1).map((p,i)=>p.x-points[i].x);
 assert.ok(spread(gaps)>.12 && Math.min(...gaps)>.16);
 assert.ok(spread(points.map(p=>p.y))>.43 && points[2].y>.34);
 assert.ok(spread(sky.live.map(v=>v.time))<.2);
 assert.ok(spread(sky.live.map(v=>v.time+v.flight))>.39);
 assert.ok(spread(log.launch.slice(-5).map(v=>v.pos.distanceTo(camera.position)))>45);
 wait(11,.12,true);eq(sky.elapsed,since);eq(cues.firePower.value,0);assert.equal(engine.next,0);
 assert.equal(sky.live.length,0)
});

test('A manual fan keeps side and rear sky views, even at the steepest elevation',()=>{
 for(const reduced of [false,true])for(const yaw of [-3.09,-1.6,.12,3.14,8.21]){
  for(const pitch of [.613,.79,1.225,1.39]){
   const {sky,wait,camera}=rehearsal({reduced});
   camera.rotation.set(pitch,yaw,0,'YXZ');
   assert.ok(sky.salute());
   for(let i=0;i<110;i++){
    wait(1/35);eq(camera.rotation.x,pitch);eq(camera.rotation.y,yaw)
   }
   const fan=sky.live.filter(q=>q.time<=DURATION+.2);
   assert.equal(fan.length,5);camera.updateMatrixWorld();
   for(const q of fan){
    const hit=new T.Vector3(q.x,q.y,q.z).project(camera);
    assert.ok(Math.abs(hit.x)<.73&&Math.abs(hit.y)<.4)
   }
  }
  const {sky,wait,camera}=rehearsal({reduced});
  camera.rotation.set(-.15,yaw,0,'YXZ');
  sky.salute();wait(1.55);eq(camera.rotation.y,yaw);
  assert.ok(camera.rotation.x>.728&&camera.rotation.x<=.73101)
 }
});

test('Repeated visitors cannot grow the queue without limit or leak shells into replay',()=>{
 for(const small of [true,false]){
  const {sky,wait,engine,log}=rehearsal({small});
  for(let i=0;i<120;i++){
   if(i%10===0)sky.salute();
   sky.tap(i%2?347:552,106,box);wait(.19,.06);
   assert.ok(sky.live.length<=(small?18:26));
   assert.ok(engine.next<=sky.live.length&&engine.next>=0)
  }
  assert.ok(log.launch.length>10);
  const n=log.launch.length;sky.reset();engine.clear();wait(60);
  assert.equal(log.launch.length,n);assert.equal(sky.live.length,0);
  assert.ok(!sky.salute());assert.ok(!engine.cloud.visible);eq(cues.firePower.value,0)
 }
});

// Exercise the production allocator and integrator without textures or WebGL.
// A tiny pool reproduces the same wrap as the two dense late volleys.
function crowdedSky(capacity){
 const fx=Object.assign(Object.create(PhotorealPyroEngine.prototype),{
  rockets:[],maxRays:capacity,activeRays:0,rayOverwriteCursor:0,
  rays:Array.from({length:capacity},()=>({
   cHead:new T.Color(),cTail:new T.Color(),
   hx:new Float32Array(16),hy:new Float32Array(16),hz:new Float32Array(16)
  })),
  densityScale:1,damping:[],activeSparks:0,maxSmoke:0,maxFlashes:0,
  ribbonMat:{uniforms:{uTime:{}}},sparkMat:{uniforms:{uTime:{},uBokehBoost:{value:0}}},
  bokehBoost:0,lastFlashEnergy:0,_spawnSpark(){}
 });
 const launch=()=>fx.launchRocket(new T.Vector3(0,100,-80),{
  startPos:new T.Vector3(0,10,-80),curveArcX:0,flightTime:1,visualOnly:true
 });
 const star=()=>fx._spawnRay(90,80,-80,2,1,1,new T.Color(),new T.Color(),3,.3,.972,8,0);
 const step=()=>fx.update(0,1/60,1/60,false);
 return {fx,launch,star,step}
}

test('Live rocket trails survive eviction, compaction and repeated full-pool wraps',()=>{
 const {fx,launch,star,step}=crowdedSky(4);
 const dying=star();launch();star();launch();
 const tails=fx.rockets.map(k=>k.tailRay);
 dying.life=.0001;step(); // move the second rocket to the first slot
 assert.equal(fx.rays[0],tails[1]);
 for(let i=0;i<30;i++){
  assert.ok(!tails.includes(star()),'a burst took an in-flight trail');
  step();
  for(const t of tails)assert.ok(t.hx.every(x=>x===0),'trail bridged unrelated shells')
 }
 for(let i=0;i<31;i++)step();
 assert.equal(fx.rockets.length,0);
 const recycled=new Set(Array.from({length:4},star));
 assert.equal(recycled.size,4);
 assert.ok(tails.every(t=>recycled.has(t)))
});

test('Even a pool entirely occupied by rockets cannot have two writers per trail',()=>{
 const {fx,launch,star,step}=crowdedSky(1);
 launch();const burst=star();step();
 assert.ok(!burst||burst.hx[0]>89);
 launch();step();
 assert.equal(fx.rockets.length,2);
 const tails=fx.rockets.map(k=>k.tailRay).filter(Boolean);
 assert.equal(tails.length,1)
});

test('Near-degenerate MSAA tips cannot amplify the exponential outside the ribbon',()=>{
 for(const small of [false,true]){
  const g=new T.Group();
  ribbons(g,[{x:0,y:46,z:-150,time:0,flight:1,kind:'kamuroWillow',size:1.3,palette:'kamuroGold'}],small);
  const mesh=g.children[0],shader=mesh.material.fragmentShader;
  // Check the shader bound as well as the HDR failure mode it prevents.
  assert.match(shader,/float u=clamp\(along,0\.,1\.\);/);
  assert.match(shader,/float tip=exp\(-u\*22\.\);/);
  assert.match(shader,/pow\(1\.-u,1\.8\)/);
  for(const along of [-1e6,-19,-4.2,-.5,0,.015,.72,1,1.0002,4,1e6]){
   const u=T.MathUtils.clamp(along,0,1),tip=Math.exp(-u*22);
   const flux=(1-u)**1.8*(.536+tip*.936);
   assert.ok(Number.isFinite(flux)&&flux>=0&&flux<=1.473);
   if(along>=0&&along<=1)eq(flux,(1-along)**1.8*(.536+.936*Math.exp(-22*along)));
  }
  assert.equal(mesh.geometry.instanceCount,small?68:129);
  mesh.material.dispose();mesh.geometry.dispose()
 }
});
