import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {umbrellas} from '../src/umbrellas.js';
import {Batch,pivot} from '../src/geometry.js';
import {shutterFor,optics,raster,adapterName} from '../src/clarity.js';
import {streetLamps,cues} from '../src/light.js';
import {RainPlate} from '../src/suspended.js';
import {Filaments} from '../src/filaments.js';
import {FootWater} from '../src/puddles.js';
import {program} from '../src/hanabi.js';
import {lightSize,Transport,wallReturns} from '../src/transport.js';
import {skyView,roofHeight} from '../src/horizon.js';

test('Ground skylight follows the surveyed roof heights, including the distant ring',()=>{
 const wall=[[10,-45],[14,-45],[14,45],[10,45]];
 const sky=skyView([],[],32);
 const low=skyView([[100,'',5,0,wall]],[],32);
 const high=skyView([],[[0,50,0,wall]],32);
 const i=16*32+16;
 assert.ok(sky.every(x=>x===255));
 assert.ok(sky[i]>low[i]&&low[i]>high[i]&&high[i]>0);
 assert.equal(high[i+3],0);
 assert.ok(high[i-10]>high[i]);
 assert.equal(roofHeight(1,50,2),39.61);
 assert.equal(roofHeight(164,50,2),52);
 assert.equal(roofHeight(164,50,-2),50)
});

test('Only eligible cinema gates enable the two indirect lighting controls',()=>{
 for(const phone of [true,false]){
  for(const mode of ['auto','low','high']){
   const q=optics(mode,phone,2200,1210);
   assert.deepEqual([q.gi,q.ao],[false,false])
  }
  const q=optics('cinema',phone,2560,1440);
  assert.deepEqual([q.gi,q.ao],[q.extra,q.extra])
 }
 assert.deepEqual(lightSize(2560,1440,true),[1152,648]);
 assert.deepEqual(lightSize(2421,1119,false),[672,310]);
 for(const full of [true,false]){
  for(const dims of [[1,1],[13,311],[390,844],[576,324],[2160,2160],[3440,1440],[6400,2304]]){
   const [w,h]=lightSize(...dims,full);
   assert.ok(w>=1&&h>=1);
   assert.ok(Math.max(w,h)<=(full?1152:672));
   assert.ok(w*h<=(full?746496:254016));
   if(Math.min(...dims)>100)assert.ok(Math.abs(w*h/dims[0]/dims[1])<=(full?.25:1/9)+.0001)
  }
 }
});

test('One texture serves either or both effects and tracks the scene camera, never the quad',()=>{
 const target=new T.WebGLRenderTarget(2560,1440,{depthTexture:new T.DepthTexture(2560,1440)});
 const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({fragmentShader,uniforms});
 const field=new Transport(target,pass,true),rt=field.buffer,u=field.material.uniforms;
 assert.equal(rt.depthBuffer,false);assert.equal(rt.texture.type,T.UnsignedByteType);
 assert.equal(u.surface.value,target.depthTexture);assert.equal(u.radiance.value,target.texture);
 const eye=new T.PerspectiveCamera(57,16/9,.089,768);
 eye.position.set(-8,1.6,18);eye.rotation.y=.6;eye.updateMatrixWorld();
 const screen=new T.OrthographicCamera(),quad={},log=[];
 const renderer={setRenderTarget(t){assert.equal(t,rt)},render(q,c){assert.equal(q,quad);assert.equal(c,screen);log.push(q.material)}};
 for(const [gi,ao] of [[true,false],[false,true],[true,true]]){
  field.resize(2560,1440,gi,ao);
  assert.equal(field.buffer,rt);assert.equal(u.indirect.value,+gi);assert.equal(u.occlusion.value,+ao);
  field.render(renderer,quad,screen,eye);
  assert.deepEqual(u.eye.value.toArray(),eye.position.toArray());
  assert.deepEqual(u.clipZ.value.toArray(),[eye.near,eye.far]);
  assert.ok(Math.abs(u.frustum.value.y-Math.tan(57*Math.PI/360))<1e-9)
 }
 assert.equal(log.length,3);
 let released=0;for(const o of [rt,field.material])o.addEventListener('dispose',()=>released++);
 field.dispose();assert.equal(released,2);target.dispose()
});

test('World-space patches react to a photo colour change and a firework without retaining the previous beat',()=>{
 const list=(n,val)=>({value:Array.from({length:n},val)});
 const cues={keyPos:list(4,()=>new T.Vector4(0,16,0,1050)),keyEnergy:list(4,()=>new T.Vector4(0,0,0,.1)),
   firePower:{value:0},fireLight:list(3,()=>new T.Vector4()),fireDir:list(3,()=>new T.Vector3(0,1,0))};
 const field=list(4,()=>new T.Vector3()).value;
 const sample=()=>wallReturns(field,cues);
 assert.ok(sample().every(v=>v.lengthSq()===0));
 cues.keyEnergy.value[1].set(.41,0,0,.1);
 assert.ok(sample().every(v=>v.x>0&&v.y===0&&v.z===0));
 cues.keyEnergy.value[1].set(0,0,.31,.2);
 assert.ok(sample().every(v=>v.z>0&&v.x===0&&v.y===0));
 cues.keyEnergy.value[1].setScalar(0);
 cues.fireLight.value[0].set(.84,.47,.2,1);cues.firePower.value=1;
 assert.ok(sample().every(v=>v.x>v.y&&v.y>v.z&&v.z>0));
 cues.firePower.value=0;assert.ok(sample().every(v=>v.lengthSq()===0))
});

test('Opt-in cinema leaves the three existing desktop sizes and reflection budgets intact',()=>{
 const config=(mode,w=1536,h=864)=>{
  const s=raster(mode,w,h,1,false),W=Math.floor(w*s),H=Math.floor(h*s);
  const p=optics(mode,false,W,H);
  return [W,H,p.samples,p.mirrorW,p.mirrorH,p.shadow,p.footsteps,p.full,p.extra]
 };
 assert.deepEqual(config('low'),[1366,768,0,987,555,1152,704,false,false]);
 assert.deepEqual(config('auto'),[1674,941,4,1209,680,1152,704,false,false]);
 assert.deepEqual(config('high'),[1920,1080,4,1364,768,1152,704,false,false]);
 assert.deepEqual(config('cinema'),[2560,1440,4,2304,1296,1792,1280,true,true]);
 assert.equal(optics('auto',false,1216,684,.87).samples,0);
 for(const name of ['low','auto','high','cinema']){
  const o=optics(name,true,1620,780);
  assert.equal(o.full,false);
  assert.ok(o.samples<=2&&o.mirrorW<=1520&&o.shadow<=896)
 }
});

test('Cinema never follows frame throttling, and remains bounded on very large or narrow displays',()=>{
 for(const handheld of [true,false]){
  for(const [w,h]of [[568,320],[844,390],[1600,1200],[2560,1440],[7680,4320],[3440,1000],[330,186]]){
   for(const dpr of [1,1.25,2,3.5]){
    const s=raster('cinema',w,h,dpr,handheld);
    assert.equal(raster('cinema',w,h,dpr,handheld,.592),s);
    assert.ok(s*w<=(handheld?2464:3440)+1e-6);
    assert.ok(s*s*w*h<=(handheld?2710001:5310001));
    assert.ok(s>0&&s<=(handheld?3.5:6))
   }
  }
 }
});

test('The adapter hint uses the active WebGL context and is optional',()=>{
 const read=name=>adapterName({getExtension:()=>({UNMASKED_RENDERER_WEBGL:24}),getParameter:()=>name});
 assert.equal(read('ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x000028A0) Direct3D11 vs_5_0 ps_5_0, D3D11)'),'RTX 4060 Laptop');
 assert.equal(read('ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x0000A7A0) Direct3D11 vs_5_0 ps_5_0, D3D11)'),'Intel Iris Xe');
 assert.equal(read('ANGLE (Apple, ANGLE Metal Renderer: Apple M3, Unspecified Version)'),'Apple M3');
 assert.equal(read('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)'),'软件渲染');
 assert.equal(adapterName({getExtension:()=>null}),'');
 assert.equal(adapterName({getExtension(){throw Error('not exposed')}}),'')
});

test('Air receives the street lights in world space without retaining obsolete lights',()=>{
 const drop=new RainPlate(false,{target:{},film:{uniforms:{}}});
 const mesh=drop.scene.children[0],u=mesh.material.uniforms;
 const old=streetLamps.slice(),camera=new T.PerspectiveCamera();
 const renderer={getClearAlpha:()=>1,getClearColor(){},setRenderTarget(){},setClearColor(){},render(){}};
 try{
  const position=[-8.2,6,2],gold=new T.Color('#ffd39c');
  streetLamps.length=0;
  streetLamps.push({p:position,c:gold},{p:[30,6,4],c:new T.Color('#accfff')});
  drop.render(renderer,camera);
  assert.equal(u.lampCount.value,1);
  assert.deepEqual(u.lamps.value.slice(0,3),Float32Array.from(position));
  assert.deepEqual(u.colours.value.slice(0,3),Float32Array.from(gold.toArray()));
  camera.position.x=14;drop.render(renderer,camera);
  assert.equal(u.lampCount.value,1);
  assert.equal(u.lamps.value[0],30);
  camera.position.x=88;drop.render(renderer,camera);
  assert.equal(u.lampCount.value,0);
  assert.equal(mesh.geometry.instanceCount,14964+2184+77);
  assert.equal(mesh.material.uniforms.headlampGain,cues.headlampGain);
  assert.equal(mesh.material.uniforms.keyEnergy,cues.keyEnergy)
 }finally{
  streetLamps.splice(0,streetLamps.length,...old);
  mesh.material.dispose();mesh.geometry.dispose();drop.buffer.dispose()
 }
});

test('Additional rain is lazy, reversible and never reshuffles the 77 foreground drops',()=>{
 for(const small of [false,true]){
  const drop=new RainPlate(small,{target:{},film:{uniforms:{}}});
  const base=drop.scene.children[0],seeds=base.geometry.attributes.seed;
  assert.equal(drop.scene.children.length,1);
  for(let i=0;i<3;i++){
   drop.detail(true);drop.detail(true);
   assert.equal(drop.scene.children.length,2);
   assert.equal(drop.mist.geometry.instanceCount,small?2150:6384);
   assert.ok(drop.mist.renderOrder<base.renderOrder);
   drop.detail(false);drop.detail(false);
   assert.deepEqual(drop.scene.children,[base])
  }
  assert.equal(base.geometry.attributes.seed,seeds);
  assert.equal(Array.from({length:seeds.count},(_,i)=>seeds.getZ(i)).filter(x=>x===2).length,77);
  base.material.dispose();base.geometry.dispose();drop.buffer.dispose()
 }
});

test('The footprint field preserves object-space contacts across a change in sampling density',()=>{
 const wake=new FootWater(false),tile=wake.tile.value.z,tex=wake.buffer.texture;
 wake.count=12;wake.empty=true;wake.resize(1280);
 assert.equal(wake.unit,22/1280);assert.equal(wake.tile.value.z,tile);assert.equal(wake.count,12);
 assert.equal(wake.empty,false);assert.equal(wake.buffer.texture,tex);
 wake.resize(704);assert.equal(wake.unit,22/704);wake.buffer.dispose()
});

test('The fine sparks follow the original burst clock, survive camera movement and fully clear',()=>{
 for(const small of [false,true]){
  const parent=new T.Group(),dust=new Filaments(parent,small);
  assert.equal(dust.geometry.attributes.position.count,small?304:1188);
  dust.update(29.999,program);assert.equal(dust.mesh.visible,false);
  dust.update(31.4,program);assert.equal(dust.geometry.instanceCount,13);
  assert.equal(dust.origin.getX(0),Math.fround(program[0].x));
  assert.ok(Math.abs(dust.origin.getW(0)-1.4)<.0001);
  dust.update(43.8,program);assert.equal(dust.mesh.visible,false);
  const manual=[{...program[0],time:65,flight:1.42}];
  dust.update(66.66,manual);assert.equal(dust.geometry.instanceCount,1);
  dust.reset();assert.equal(dust.geometry.instanceCount,0);
  dust.dispose();assert.equal(parent.children.length,0)
 }
});

test('the folded canopy keeps its rib creases and shares smooth radial rings',()=>{
 for(const lite of [false,true])for(const blue of [false,true]){
  const scene=new T.Scene(),buffers=new T.BufferGeometry();
  for(const id of ['loc','stepData'])buffers.setAttribute(id,new T.InstancedBufferAttribute(new Float32Array(4),4));
  const g=umbrellas(scene,buffers,lite,blue);
  const {normal,position,panel}=g.attributes;
  const rings=lite?3:8;
  assert.equal(normal.count,position.count);
  const v=(source,i)=>new T.Vector3().fromBufferAttribute(source,i);
  let canopy=0,checks=0;
  for(let i=0;i<normal.count;i++){
   assert.ok(Math.abs(v(normal,i).length()-1)<1e-6);
   if(panel.getX(i)!==0)continue;
   canopy++;
   const r=panel.getY(i);
   if(r<.001||r>.999)continue;
   const at=k=>panel.getX(k)===0&&panel.getZ(k)===panel.getZ(i)&&panel.getY(k)>r;
   let j=i+1;
   while(j<normal.count&&!at(j))j++;
   let h=i-1;
   while(h>=0&&(panel.getX(h)!==0||panel.getZ(h)!==panel.getZ(i)||panel.getY(h)>=r))h--;
   assert.ok(j<normal.count&&h>=0);
   const d=v(position,j).sub(v(position,h)).normalize();
   assert.ok(Math.abs(d.dot(v(normal,i)))<2e-6);
   checks++
  }
  assert.equal(canopy,8*(rings+1)*(rings+1));
  assert.equal(checks,8*(rings+1)*(rings-1));
  for(const i of g.index.array)assert.ok(i<position.count)
 }
});
test('a wrapped turn uses the short arc, the stopped frame has no shutter and cuts stay clean',()=>{
 const f=(theta,dt=1/60)=>shutterFor(dt,theta,0,0);
 assert.equal(f(.03),.6);
 assert.equal(f(.03-Math.PI*2),.6);
 assert.equal(f(0,0),0);
 assert.equal(f(.091),0);
 assert.ok(f(.073)>f(.081)&&f(.081)>f(.09)&&f(.09)>0);
 assert.equal(shutterFor(.014,0,.071,0),0);
 assert.equal(shutterFor(.014,0,0,1.81),0);
 assert.equal(f(.01,.087),0);
 assert.ok(Math.abs(f(.03,1/30)-.42)<1e-12);
 assert.ok(f(.03,.084)<.03)
});
test('each office face keeps a constant world normal even across its diagonal',()=>{
 const scene=new T.Scene(),b=new Batch(scene),glass=b.use(null),turns=[.1,Math.PI-.01,-1.5,.511];
 glass.userData.surface=1;
 for(const yaw of turns)b.face(pivot(53,-32,yaw),.4,21,.215,1.39,3.6,'#ffffff',glass);
 b.finish();
 const {normal}=scene.children[0].geometry.attributes;
 assert.equal(normal.count,turns.length*4);
 for(let i=0;i<normal.count;i++){
  const yaw=turns[i>>2];
  assert.ok(new T.Vector3().fromBufferAttribute(normal,i).distanceTo(new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)))<1e-5)
 }
});
