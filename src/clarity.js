import {$,clamp,ease,tightMemory} from './util.js';

// Internal sampling follows the stage resolution and the selected optical
// quality. CSS width is never a signal for lowering the model/detail preset.
export function raster(mode,w,h,dpr,handheld,scale=1){
 if(mode==='cinema'){
  // A 1440p film gate at a conventional 16:9 desktop size. Keep the
  // 4:3 and ultra-wide cases inside the same pixel and memory budgets.
  const lite=tightMemory(handheld);
  const budget=handheld?(lite?2130000:2710000):5310000;
  const max=handheld?(lite?2240:2464):3440;
  const min=handheld?(lite?1840:2048):2560;
  const wanted=Math.max(min/w,clamp(dpr,handheld?1:1.25,handheld?3:2.25));
  return Math.min(wanted,handheld?3.5:6,max/w,Math.sqrt(budget/(w*h)))
 }
 const high=mode==='high',low=mode==='low';
 const pixels=handheld?(low?620000:high?2160000:1180000):(low?1050000:high?3690000:2260000);
 const maxWidth=handheld?(low?1160:high?2240:1600):(low?1430:high?2880:2150);
 const minWidth=handheld?(low?980:high?1840:1360):(low?1100:high?1920:1640);
 const budget=Math.min(maxWidth/w,Math.sqrt(pixels/(w*h)));
 const native=clamp(dpr,handheld?1:low?1:high?1.22:1.09,handheld?2.57:low?1.12:high?2.0:1.42);
 const ceiling=handheld?3.07:high?5.:4.0;
 const ratio=Math.min(budget,ceiling,Math.max(native,minWidth/w));
 return (mode==='auto'?scale:1)*ratio
}

// Resize the auxiliary buffers independently of the CSS viewport. A phone
// keeps the same sequence, with fewer samples for its smaller memory budget.
export function optics(mode,handheld,w,h,scale=1){
 const cinema=mode==='cinema',lite=tightMemory(handheld);
 const full=cinema&&!handheld;
 const fast=cinema&&handheld&&!lite;
 const samples=cinema||mode==='high'||(mode==='auto'&&!handheld&&scale>=.9);
 const mirrorScale=full?.9:fast?.774:handheld?.598:.722;
 const mirrorCap=full?2432:fast?1520:handheld?912:1364;
 const s=Math.min(mirrorScale,mirrorCap/Math.max(w,h));
 return {cinema,full,extra:full||fast,gi:full||fast,ao:full||fast,samples:samples?(handheld?2:4):0,
    mirrorW:Math.min(mirrorCap,Math.ceil(w*s)),mirrorH:Math.min(mirrorCap,Math.ceil(h*s)),
    shadow:full?1792:fast?896:handheld?640:1152,
    footsteps:full?1280:fast?672:handheld?416:704}
}

// Read the active canvas on demand. The adapter chosen by the browser can
// differ from the one the WebGL context asked for. Never retain the ID.
export function adapterName(gl){
 try{
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  if(!ext)return '';
  const raw=String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||'');
  const label=raw.replace(/^ANGLE\s*\([^,]+,\s*/,'').replace(/^ANGLE Metal Renderer:\s*/,'').split(/,|\s+Direct3D|\s+OpenGL|\s+\(0x/i)[0]
   .replace(/\((?:R|TM)\)/gi,'').replace(/\s+(?:Graphics|GPU)$/i,'')
   .replace(/^NVIDIA GeForce /,'').replace(/^AMD Radeon\s*/,'Radeon ').replace(/\s+/g,' ').trim();
  return /SwiftShader|llvmpipe|Basic Render Driver/i.test(raw)?'软件渲染':label.slice(0,48)
 }catch{return ''}
}

// One render texel and one physical display pixel can differ by a factor
// of three in a narrow preview. Suppress subpixel LED rows before the
// browser scales the canvas. Leave native/near-native output unchanged.
export function pixelPitch(width,cssWidth,dpr){
 const density=width/Math.max(1,cssWidth*dpr);
 const k=clamp((density-1.235)/.257);
 return 1+(density-1)*k*k*(3-2*k)
}

export class Adaptive{
 constructor(){this.reset()}
 reset(){this.scale=1;this.cool=1.81;this.clear()}
 clear(){this.n=this.seconds=this.slow=this.fast=0}
 sample(dt,handheld){
  if(dt<=0||dt>.25)return false;
  if(this.cool>0){this.cool-=dt;return false}
  this.seconds+=dt;this.n++;
  if(this.seconds<1.126)return false;
  const fps=this.n/this.seconds;
  this.slow=fps<(handheld?24.7:27.6)?this.slow+1:0;
  this.fast=fps>(handheld?33.6:38.1)?this.fast+1:0;
  this.n=this.seconds=0;
  const prior=this.scale;
  // Reach a sensible first fallback promptly on low-power devices.
  // Allow a further, temporary step only under sustained severe pressure.
  if(this.slow>=2){
   if(fps<19)this.scale=Math.max(handheld?.592:.632,this.scale*(this.scale>.9?.779:.87));
   else this.scale=Math.max(Math.min(prior,handheld?.704:.742),this.scale*.87)
  }
  else if(this.fast>=3)this.scale=Math.min(1,this.scale/.87);
  if(Math.abs(this.scale-prior)<.001)return false;
  this.clear();this.cool=fps<19?2.33:1.971;return true
 }
}

// One local, in-memory reading in the existing quality menu. Rendering
// pauses at the title and in the studio. Exclude both and hidden tabs.
export class FrameRate{
 constructor(){this.reset()}
 reset(){this.state='';this.frames=0;this.elapsed=0;this.live=0;this.shot=0}
 sample(state,dt){
  const part=state==='overture'?'run':state;
  if(part!==this.state){
   if(part==='after'&&this.state==='run'&&this.elapsed>1)
    this.shot=Math.round(this.frames/this.elapsed);
   if(part==='street'||part==='run')this.shot=0;
   this.frames=0;this.elapsed=0;this.live=0;this.state=part;
   return true
  }
  if(!['run','street','after'].includes(part)||!(dt>0)||dt>2)return false;
  this.frames++;this.elapsed+=dt;
  if(part!=='run'&&this.elapsed>=1.94){
   this.live=Math.round(this.frames/this.elapsed);this.frames=0;this.elapsed=0;
   return true
  }
  return false
 }
 text(){
  if(this.shot)return '演出平均 '+this.shot+' 帧/秒';
  return this.live?'近两秒约 '+this.live+' 帧/秒':''
 }
}
export function qualityControls(handheld,renderer,resize,changeLight){
 const control=$('quality'),menu=$('qualities'),summary=$('density');
 const keys={auto:'自动',high:'高清',cinema:'电影级',low:'流畅'};
 const modes=Array.from(menu.querySelectorAll('button[data-mode]'));
 const switches=Array.from(menu.querySelectorAll('[data-light]'));
 const enabled={gi:true,ao:true};
 for(let b of switches)b.onclick=()=>{
  const which=b.dataset.light;
  enabled[which]=!enabled[which];
  b.setAttribute('aria-checked',String(enabled[which]));
  if(!stats.shot)stats.reset();
  changeLight();report()
 };
 const sampler=new Adaptive(),stats=new FrameRate();
 const meter=$('frameRate'),details=$('opticalSize'),chip=$('adapter');
 const advice=$('qualityAdvice');
 function report(){
  const txt=stats.live&&stats.shot?'演出平均 '+stats.shot+' · 当前 '+stats.live+' 帧/秒':stats.text();
  meter.hidden=!txt;
  if(txt&&meter.textContent!==txt)meter.textContent=txt;
  const fps=stats.live;
  advice.hidden=mode!=='cinema'||!fps||fps>=24
 }
 let mode='auto',failsafe=false;
 function open(flag){
  control.setAttribute('aria-expanded',String(flag));
  menu.hidden=!flag;
  if(flag){
   report();
   const gpu=adapterName(renderer.getContext());
   chip.hidden=!gpu;chip.textContent=gpu?'显卡 · '+gpu:'';
   menu.scrollTop=0
  }
 }
 function select(id){
  mode=id;sampler.reset();if(mode==='auto'&&tightMemory(handheld))sampler.scale=.87;
  if(!stats.shot)stats.reset();
  else{stats.live=stats.frames=stats.elapsed=0}
  control.firstElementChild.textContent=keys[mode];
  control.title='画质 · '+keys[mode];control.setAttribute('aria-label',control.title);
  for(let b of modes)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
  open(false)
 }
 control.onclick=()=>open(menu.hidden);
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#optics'))open(false)});
 menu.addEventListener('focusout',e=>{if(e.relatedTarget&&!e.relatedTarget.closest('#optics'))open(false)});
 addEventListener('keydown',e=>{
  if(e.code!=='Escape'||menu.hidden)return;
  e.preventDefault();e.stopImmediatePropagation();
  open(false);control.focus()
 },true);
 for(let b of modes)b.onclick=()=>{select(b.dataset.mode);resize();control.focus({preventScroll:true})};
 // Optional, explicit preview link. Normal visits and exported gifts
 // never inherit the creator's high-power choice or store it on disk.
 select(globalThis.location?.hash==='#cinema'?'cinema':'auto');
 return {
  layout(w,h){return raster(mode,w,h,devicePixelRatio,handheld,sampler.scale)},
  settings(el,ratio){
   const options=optics(mode,handheld,el.width,el.height,sampler.scale);
   options.gi=options.gi&&enabled.gi&&!failsafe;
   options.ao=options.ao&&enabled.ao&&!failsafe;
   // A tiny preview already samples several texels per screen pixel.
   if(failsafe||(mode==='auto'&&ratio>devicePixelRatio*1.68))options.samples=0;
   return options
  },
  update(el,lens,options){
   $('lighting').hidden=!options.cinema;
   const available=options.extra&&!failsafe;
   $('lightSwitches').hidden=!available;
   const field=lens.transport?.buffer;
   $('lightStatus').textContent=!available?(failsafe?'已恢复，使用基础光照':'低内存设备使用基础光照')
    :field?'光照采样 '+field.width+' × '+field.height:'基础光照';
   $('stageSize').textContent=(handheld?'移动端':'电脑')+' · 画面 '+el.clientWidth+' × '+el.clientHeight;
   summary.textContent='渲染 '+el.width+' × '+el.height+(lens.target.samples?' · '+lens.target.samples+'× MSAA':'');
   details.textContent='反射 '+options.mirrorW+' × '+options.mirrorH+(lens.hdr?' · HDR 光照':'')
  },
  check(dt,state){
   if(stats.sample(state,dt)&&!menu.hidden)report();
   if(mode==='auto'&&sampler.sample(Math.min(.15,dt),handheld))resize()
  },
  recover(){failsafe=true;select('low')},
 }
}

// Suppress a discontinuous cut, ease out of a fast pan and preserve the
// circular yaw coordinate. Repeated score samples hold the entire lens.
export function shutterFor(dt,yaw,pitch,travel2){
 if(!(dt>0&&dt<.087)||travel2>=1.81)return 0;
 const turn=Math.max(Math.abs(Math.atan2(Math.sin(yaw),Math.cos(yaw)))/.091,
  Math.abs(pitch)/.071,Math.sqrt(travel2/1.81),dt/.087);
 return Math.min(.6,.014/dt)*(1-ease((turn-.72)/.28))
}
