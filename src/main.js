import {qualityControls,pixelPitch} from './clarity.js';
import {updateWallLight} from './irradiance.js';
import {Screens,prepareAlbum} from './display.js';
import {enamel} from './enamel.js';
import {cues} from './light.js';
import * as T from 'three';
import {$,clamp,download} from './util.js';
import {evening,Pavement} from './weather.js';
import {map} from './land.js';
import {commuter} from './station.js';
import {traffic} from './cabs.js';
import {Lens} from './lens.js';
import {city} from './blocks.js';
import {landscape} from './landscape.js';
import {view} from './view.js';
import {walkers,interval} from './walkers.js';
import {buildBronze} from '../sculpt.mjs';

// Compile and submit one tiny, discarded view of objects that first appear
// after the soundtrack starts. No animation state or random seed advances.
async function prepare(renderer,scene,camera,target,groups,preload){
 const old=renderer.getRenderTarget(),test=camera.clone();
 test.layers.set(2);
 const saved=[],rect=target.scissor.clone(),scissor=target.scissorTest;
 try{
  renderer.setRenderTarget(target);
  const prepared=renderer.compileAsync(scene,camera);
  preload?.();await prepared;
  for(const group of groups)group?.traverse(o=>{
   saved.push([o,o.layers.mask,o.visible,o.frustumCulled]);
   o.visible=true;o.frustumCulled=false;o.layers.enable(2)
  });
  target.scissor.set(0,0,8,8);target.scissorTest=true;
  renderer.setRenderTarget(target);
  renderer.render(scene,test)
 }finally{
  for(const [o,mask,v,c] of saved){o.layers.mask=mask;o.visible=v;o.frustumCulled=c}
  target.scissor.copy(rect);target.scissorTest=scissor;
  renderer.setRenderTarget(old)
 }
}
async function start(){
 const Concert=SHOW?(await import('./concert.js')).Concert:null;
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 const fine=matchMedia('(any-pointer:fine)').matches;
 const touch=matchMedia('(pointer:coarse)').matches||(!fine&&navigator.maxTouchPoints>0);
 const layout=landscape(touch),small=touch&&!fine&&Math.min(screen.width,screen.height)<=1050;
 const renderer=new T.WebGLRenderer({canvas:$('city'),powerPreference:'high-performance',alpha:false,antialias:false});
 const scene=new T.Scene();
 scene.background=new T.Color('#122135');scene.fog=new T.FogExp2('#263047',.00341);
 const camera=new T.PerspectiveCamera(59,layout.width/layout.height,.089,768);
 camera.layers.enable(1);
 const lens=new Lens(renderer,small);
 const pack=JSON.parse($('media').textContent),bronze=buildBronze();
 evening(scene);
 const stones=await new T.TextureLoader().loadAsync(pack.aggregate);
 const road=new Pavement(scene,small,stones,pack.horizon);
 const data=SHOW?JSON.parse($("slides").textContent):null;
 const slates=data?.demo?data.sample:null;
 if(data)delete data.sample;
 const panels=SHOW?new Screens(data):null;
 const bank=SHOW?(await import('./score.js')).soundtrack(data):null;
 if(SHOW){
  const cache=new Map();
  const [frames,ads]=await Promise.all([prepareAlbum(slates??data.items,small,cache,data.photos),prepareAlbum(pack.commercials,small,cache)]);
  panels.commercials=ads;
  panels.replace(frames,data.keepFull,data.focus,data.layout==='auto');
 }
 $('progress').textContent='正在布置街灯…';
 const lamps=city(scene,small,await bronze,panels),bake=enamel(scene,renderer,small),player=view(camera,touch,layout),people=walkers(scene,small,camera),autos=traffic(scene,small),trains=commuter(scene);
 panels?.prepareAds();
 const concert=SHOW?new Concert(scene,small,panels,player,data,lens,await bank):null;
 $('data').onclick=()=>download(new Blob([JSON.stringify(map)],{type:'application/json'}),'shibuya-streets-ODbL.json');
 let t=SHOW?37.893:0,last=0,active=true,resetting=false;
 const quality=qualityControls(small,renderer,resize,changeLight);
 function changeLight(){
  if(resetting)return;
  const el=renderer.domElement,options=quality.settings(el,renderer.getPixelRatio());
  lens.lighting(el.width,el.height,options);
  quality.update(el,lens,options);active=true
 }
 function resize(){
  if(resetting)return;
  if(layout.fit())player.clear();
  const w=layout.width,h=layout.height;
  camera.aspect=w/h;player.lens();
  const ratio=quality.layout(w,h);
  renderer.setDrawingBufferSize(w,h,ratio);
  const el=renderer.domElement;
  cues.pitchPx.value=pixelPitch(el.width,w,devicePixelRatio);
  const options=quality.settings(el,ratio);
  if(options.extra)camera.layers.enable(4);else camera.layers.disable(4);
  cues.cinema.value=options.cinema?1:0;
  lens.resize(el.width,el.height,options);
  road.resize(el.width,el.height,options,lens.target.texture);
  const prior=concert?.pyro.fine;
  concert?.resize(el.width,el.height,options);
  const sparks=concert?.pyro.fine;
  if(sparks&&sparks!==prior){
   // The new draw normally first appears exactly on the downbeat.
   // Prepare its program against the scene target while changing presets.
   const saved=renderer.getRenderTarget();
   try{renderer.setRenderTarget(lens.target);renderer.compile(sparks.mesh,camera,scene)}
   finally{renderer.setRenderTarget(saved)}
  }
  quality.update(el,lens,options);active=true
 }
 function update(dt){
  let [dx,dz,moving]=player.update(Math.min(.091,dt));
  const directed=concert?.update(dt,moving||Math.abs(dx)+Math.abs(dz)>.0001);
  if(concert){t=concert.world;updateWallLight(panels)}
  else{t+=dt;cues.rainTime.value=t}
  cues.streetTime.value=t;
  active=active||moving||directed;
  lamps(interval(t));active=autos(t,player,true)||active;
  people(t,player);road.wakes.step(people.casters,t);trains(t)
 }
 function draw(force=false){
  autos.submit(camera,road.u.guardBand.value);
  road.reflect(renderer,scene,camera,force||active,people.casters);
  lens.render(renderer,scene,camera);concert?.capture(renderer.domElement);active=false
 }
 function run(ts){
  let elapsed=last?Math.max(0,(ts-last)*.001):0,dt=clamp(elapsed,0,.15);last=ts;
  if(!document.hidden&&!resetting&&!(QA&&window.qa?.pause)){
   if(!concert||!['entry','edit'].includes(concert.state)||active){
    if(!QA)quality.check(elapsed,concert?.state||'street');
    update(dt);draw()
   }
  }
  requestAnimationFrame(run)
 }
 const syncSound=()=>concert?.sound.pause(resetting||document.hidden);
 layout.observe(resize);
 document.addEventListener('visibilitychange',()=>{last=0;player.clear();syncSound()});
 $('city').addEventListener('webglcontextlost',e=>{
  e.preventDefault();resetting=true;syncSound();quality.recover();
  $('loading').hidden=false;$('loading').textContent='正在恢复街景…';
  // Release variable-size targets and replaceable resources while their
  // original context is still attached. A resize after restoration must
  // never try to delete a handle from the previous GL context. Three.js
  // retains the CPU-side textures, so unsaved albums survive this reset.
  for(const rt of [road.target,road.shadows?.buffer,road.wakes.buffer,
    lens.target,lens.disk,lens.rain?.buffer,...lens.chain])rt?.dispose();
  lens.releaseLight();
  lens.rain?.detail(false);
  concert?.resize(renderer.domElement.width,renderer.domElement.height,{extra:false});
  if(panels)for(const texture of panels.textures())texture.dispose()
 });
 $('city').addEventListener('webglcontextrestored',()=>{
  resetting=false;last=0;bake();resize();concert?.preload?.();
  // A lost context invalidates the compiled programs. Resume only after
  // sending the restored frame, since compiling it can take a full beat.
  draw(true);$('loading').hidden=true;syncSound()
 });
 resize();update(0);
 if(concert)concert.preload=()=>panels.preload(renderer);
 $('progress').textContent='正在点亮街道…';
 await prepare(renderer,scene,camera,lens.target,[trains.train,concert?.pyro.cloud],concert?.preload);
 draw(true);$('loading').hidden=true;document.body.classList.remove('loading');
 if(data?.demo){
  if(location.hash==='#make')$('edit').click();
  if(location.hash==='#guide')$('how').click()
 }

 if(QA)window.qa={cues,panels,boom:concert?.pyro,data,concert,renderer,scene,camera,player,road,lens,people,update,draw,get time(){return t}};
 requestAnimationFrame(run)
}
start().catch(err=>{console.error(err);$('loading').textContent='街景未能载入。请使用支持 WebGL 2 的新版浏览器，确认硬件加速已开启。'})
