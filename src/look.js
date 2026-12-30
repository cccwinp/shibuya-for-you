import {$,clamp} from './util.js';

// Rotate by CSS travel. A narrower embedded desktop viewport should not
// amplify the same hand movement. Touch still grabs the scene itself.
export function lookDelta(x,y,mouse,layout,speed=1,reverse=false){
 if(mouse){
  const k=(reverse?1:-1)*.0015*speed;
  return [x*k,y*k*.78]
 }
 const k=clamp(1.67/Math.min(layout.width,layout.height),.00125,.0058);
 return [x*k,y*k]
}

export function gestures(city,layout,hooks){
 let active=null,speed=1,reverse=false;
 const prefs=$('mousePrefs'),open=$('mouseButton'),tools=$('mouseTools');
 tools.hidden=!matchMedia('(any-pointer:fine)').matches;
 function menu(state){
  prefs.hidden=!state;open.setAttribute('aria-expanded',String(state))
 }
 open.onclick=()=>menu(prefs.hidden);
 document.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse')tools.hidden=false;
  if(!tools.contains(e.target))menu(false)
 },true);
 tools.addEventListener('focusout',e=>{if(e.relatedTarget&&!tools.contains(e.relatedTarget))menu(false)});
 addEventListener('keydown',e=>{
  if(e.code!=='Escape'||prefs.hidden)return;
  e.preventDefault();e.stopImmediatePropagation();
  menu(false);city.focus({preventScroll:true})
 },true);
 for(const b of prefs.querySelectorAll('button')){
  b.onclick=()=>{
   for(const el of b.parentElement.querySelectorAll('button'))el.setAttribute('aria-pressed',String(el===b));
   if(b.dataset.speed)speed=+b.dataset.speed;
   else reverse=b.dataset.reverse==='1'
  }
 }
 function cancel(){
  const p=active;active=null;city.classList.remove('panning');
  if(p&&city.hasPointerCapture(p.id))city.releasePointerCapture(p.id)
 }
 city.addEventListener('pointerdown',e=>{
  if(active||e.button!==0)return;
  const mouse=e.pointerType==='mouse';
  active={mouse,x:e.clientX,y:e.clientY,id:e.pointerId,time:performance.now(),state:document.body.dataset.state};
  city.setPointerCapture(e.pointerId);hooks.start?.(mouse)
 });
 function move(e){
  const a=active;if(!a||e.pointerId!==a.id)return;
  if(a.state!==document.body.dataset.state){cancel();return}
  let [x,y]=layout.vector(e.clientX-a.x,e.clientY-a.y);
  const d=Math.hypot(x,y);if(!d)return;
  if(!a.pan){
   const threshold=a.mouse?3:7;
   if(d<=threshold)return;
   // Remove the dead zone once. Returning over the down point never taps.
   x*=1-threshold/d;y*=1-threshold/d;
   a.pan=true;city.classList.add('panning')
  }
  a.x=e.clientX;a.y=e.clientY;
  const [yaw,pitch]=lookDelta(x,y,a.mouse,layout,speed,reverse);
  hooks.turn(yaw,pitch,a.mouse,x,y)
 }
 city.addEventListener('pointermove',move);
 city.addEventListener('pointerup',e=>{
  move(e);
  const a=active;if(!a||a.id!==e.pointerId)return;
  cancel();
  if(!a.pan&&a.state===document.body.dataset.state&&performance.now()-a.time<550)hooks.click(e.clientX,e.clientY,a.mouse)
 });
 for(const name of ['pointercancel','lostpointercapture'])city.addEventListener(name,e=>{if(e.pointerId===active?.id)cancel()});
 return {get down(){return !!active},get dragging(){return !!active?.pan},cancel,close:()=>menu(false)}
}
