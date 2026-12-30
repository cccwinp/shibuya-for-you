import {gestures} from './look.js';
import {$,clamp,damp,mix,crossingBend} from './util.js';
import {blocked,ground} from './land.js';

export const stations=[
 ['路口中央',.021,1.65,.129,.296,59],
 ['八公口',-3.674,18.44,.449,.163,50.6],
 ['神南方向',-5.541,-7.724,-1.822,.241,56.2],
 ['涩谷站方向',3.115,-11.784,-2.493,.148,49.9],
 ['站前街角',-6.57,11.38,-.124,.291,54],
 ['斑马线近景',-3.73,7.244,.032,-.252,62]
];
// The light controls the walking pace only. The last steps use a distance
// integral, so entering a long greeting or skipping a frame cannot turn the
// camera, change the focal length or overshoot the centre of the crossing.
export function crossingStep(radius,dt,left){
 if(dt<=0||radius<=3.15)return 0;
 const t=Math.max(0,left);
 return (radius-3.15)*(1.-(t/(t+dt))**1.56)
}

export function view(camera,touch,layout){
 // Let the browser dispatch the genuine click (particularly for file pickers).
 // A release after a pan can lose its compatibility click in a rotated webview.
 // Only fall back for that specific unchanged target, well after native dispatch.
 if(touch){
  const presses=new Map();let pending=null,delivered=null;
  document.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='touch')return;
   pending=delivered=null;
   const b=e.target.closest('button');
   if(b&&!b.disabled)presses.set(e.pointerId,{b,x:e.clientX,y:e.clientY})
  },true);
  document.addEventListener('pointercancel',e=>presses.delete(e.pointerId),true);
  document.addEventListener('pointerup',e=>{
   const hit=presses.get(e.pointerId);if(!hit)return;
   presses.delete(e.pointerId);
   if(Math.hypot(e.clientX-hit.x,e.clientY-hit.y)>12)return;
   pending=hit;
   setTimeout(()=>{
    if(pending!==hit)return;
    pending=null;
    if(hit.b.isConnected&&hit.b.contains(document.elementFromPoint(hit.x,hit.y))){delivered=hit;hit.b.click()}
   },112)
  },true);
  document.addEventListener('click',e=>{
   if(!e.isTrusted)return;
   pending=null;
   if(e.detail>0&&delivered&&Math.hypot(e.clientX-delivered.x,e.clientY-delivered.y)<25){
    e.preventDefault();e.stopImmediatePropagation();delivered=null
   }
  },true)
 }
 const keys=new Set(),pad=$('stick');
 let locked=false,pose=null,along=false,filmProjection=1,landing=0;
 let x=0,z=0,yaw=0,pitch=0,roll=0,vx=0,vz=0,step=0,level=0,idx=1,stickID=null;
 let stickX=0,stickY=0,rush=0,lean=0;
 const city=$('city'),hooks={};
 const gesture=gestures(city,layout,hooks);
 let reading=null,zoom=0,baseFov=0;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 function clear(){
  keys.clear();stickID=null;stickX=stickY=0;gesture.cancel();vx=vz=0;
  pad.firstElementChild.style.transform='';rush=lean=0
 }
 function streetFov(index){
  let base=stations[index][5],a=camera.aspect;
  if(a<1.67)base=Math.min(69.5,Math.atan(Math.tan(base*Math.PI/360)*1.67/a)*360/Math.PI);
  return clamp(base,37,Math.atan(1.12/a)*360/Math.PI)
 }
 function lens(){
  if(pose){
   // The first frame inherits the actual street lens, even on a wide
   // phone. The ending meets the walkable view before releasing control.
   const a=camera.aspect;
   const correction=a<1.52?Math.min(1.24,1+(1.52-a)*.46):a>2?Math.max(.95,1+(2-a)*.18):1;
   const projected=clamp(pose[4]*mix(1,correction,filmProjection),5,76);
   camera.fov=landing?mix(projected,streetFov(0),landing):projected
  }else{
   baseFov=streetFov(idx);camera.fov=baseFov+zoom
  }
  camera.updateProjectionMatrix()
 }
 function aim(){
  camera.position.set(x,pose?pose[5]:1.667+level+(reduced?0:Math.min(1,Math.hypot(vx,vz)/2)*.022*Math.sin(step)),z);
  if(reading){
   const {turn,tilt,amount}=reading;
   camera.rotation.set(pitch+(tilt-pitch)*amount,yaw+Math.atan2(Math.sin(turn-yaw),Math.cos(turn-yaw))*amount,roll+lean,'YXZ')
  }else camera.rotation.set(pitch,yaw,roll+lean,'YXZ')
 }
 // Inspect an actual sign without moving the visitor or changing their heading.
 function readSign(view,follow=false){
  if(reading&&!view&&follow){
   yaw=camera.rotation.y;pitch=camera.rotation.x;along=false
  }
  reading=view;
  if(view){zoom=(Math.min(view.fov,baseFov)-baseFov)*view.amount;lens()}
  else if(!follow){zoom=0;lens()}
  aim()
 }
 function locate(n){
  idx=n;$('now').textContent=stations[n][0];
  document.querySelectorAll('#spots button').forEach((el,j)=>el.classList.toggle('selected',j===n))
 }
 function reset(n=idx,start){
  if(locked)return;pose=null;reading=null;zoom=0;hooks.reset?.();
  clear();locate(n);
  along=SHOW&&n===1&&!start;
  if(start)[x,z,yaw,pitch]=start;
  else [,x,z,yaw,pitch]=stations[idx];
  level=ground(x,z);step=0;roll=0;
  lens();aim();
  menu(false);$('city').focus({preventScroll:true})
 }
 function immersive(){
  if(locked)return;
  clear();document.body.classList.toggle('clean');menu(false)
 }
 function menu(on){
  document.body.classList.toggle('choosing',on);
  $('spots').hidden=!on;$('place').setAttribute('aria-expanded',on?'true':'false')
 }
 for(let i=0;i<stations.length;i++){
  const el=document.createElement('button');el.innerHTML='<em>0'+(i+1)+'</em>'+stations[i][0];
  el.onclick=()=>reset(i);$('spots').appendChild(el)
 }
 $('place').onclick=()=>menu($('spots').hidden);
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('.switcher'))menu(false)});
 $('clean').onclick=immersive;$('home').onclick=()=>reset();
 const dialog=$('about');
 $('source').onclick=()=>{clear();dialog.showModal()};
 $('close').onclick=()=>dialog.close();dialog.onclose=()=>$('city').focus();
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||dialog.open||locked||e.target.closest?.('input,textarea'))return;
  const key=e.code;
  if(!e.repeat){
   if(key==='KeyR')reset();
   if(key==='KeyH')immersive();
   if(/^Digit[1-6]$/.test(key)&&(!SHOW||document.body.dataset.state==='after'))reset(Number(key.slice(-1))-1);
   if(key==='Escape'){if(document.body.classList.contains('clean'))immersive();menu(false)}
  }
  if(/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(key)){e.preventDefault();keys.add(key);hint()}
 });
 addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',clear);
 hooks.turn=(dyaw,dpitch,mouse,x,y)=>{
  if(locked){hooks.peek?.(dyaw,dpitch,mouse,x,y);return}
  hooks.pan?.(mouse);
  along=false;yaw+=dyaw;pitch=clamp(pitch+dpitch,-1.29,1.39);
  aim();hint()
 };
 hooks.click=(x,y,mouse)=>{
  if(document.body.classList.contains('clean')){
   if(!hooks.cleanTap?.(x,y))immersive();
   return
  }
  hooks.tap?.(x,y,mouse)
 };
 function slide(e){
  if(e.pointerId!==stickID)return;
  const box=pad.getBoundingClientRect(),r=box.width*.283;
  let [dx,dy]=layout.vector(e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2);
  const l=Math.max(1,Math.hypot(dx,dy)/r);
  stickX=dx/r/l;stickY=dy/r/l;
  pad.firstElementChild.style.transform='translate('+dx/l+'px,'+dy/l+'px)'
 }
 pad.hidden=!touch;
 pad.onpointerdown=e=>{if(stickID!==null||locked)return;stickID=e.pointerId;pad.setPointerCapture(e.pointerId);slide(e);hint()};
 pad.onpointermove=slide;
 for(let name of ['pointerup','lostpointercapture','pointercancel'])pad.addEventListener(name,e=>{
  if(stickID!==e.pointerId)return;
  stickX=stickY=0;stickID=null;pad.firstElementChild.style.transform=''
 });
 const hint=()=>$('guide').classList.add('fade');if(!SHOW)setTimeout(hint,4860);
 const enter=$('expand');
 if(document.fullscreenEnabled){
  enter.hidden=false;enter.onclick=async()=>{try{await layout.expand()}catch{enter.hidden=true}};
  document.addEventListener('fullscreenchange',()=>{enter.title=document.fullscreenElement?'退出全屏':'全屏';enter.setAttribute('aria-label',enter.title)})
 }
 function update(dt){
  if(locked)return [0,0,false];
  const input=(a,b)=>Number(keys.has(a)||keys.has(b));
  let sx=input('KeyD','ArrowRight')-input('KeyA','ArrowLeft')+stickX,sz=input('KeyS','ArrowDown')-input('KeyW','ArrowUp')+stickY;
  let speed=(input('ShiftLeft','ShiftRight')?5.5:3.14)/Math.max(1,Math.hypot(sx,sz));
  // The opening shot looks across traffic, not down the crossing. Until
  // the visitor steers, let a straight first step follow the crossing.
  // Turning, stepping sideways or going backwards cancels this assistance.
  if(gesture.dragging||Math.abs(sx)>.127||sz>.02||z<3.1)along=false;
  const walking=along&&sz<-.001?Math.atan2(x,z):yaw;
  const co=Math.cos(walking),si=Math.sin(walking);
  vx=damp(vx,(co*sx+si*sz)*speed,13,dt);vz=damp(vz,(co*sz-si*sx)*speed,13,dt);
  if(Math.abs(vx)+Math.abs(vz)<.0001)vx=vz=0;
  let ox=x,oz=z;
  if(vx||vz){
   let sub=Math.ceil(dt*speed/.145)+1;
   for(let i=0;i<sub;i++){
    let dx=vx*dt/sub,dz=vz*dt/sub;
    // At the station curb let cross-traffic pass first. Keep every
    // direction on the pavement and all return paths open.
    const wait=hooks.waitAtCurb?.()&&z>13&&ground(x,z)>0;
    if(!blocked(x+dx,z)&&(!wait||ground(x+dx,z)>0))x+=dx;
    if(!blocked(x,z+dz)&&(!wait||ground(x,z+dz)>0))z+=dz
   }
   city.style.removeProperty('--hover');step+=Math.hypot(x-ox,z-oz)*6.25
  }
  if(!reading&&zoom){zoom*=Math.exp(-13*dt);if(Math.abs(zoom)<.015)zoom=0;lens()}
  level=damp(level,ground(x,z),14,dt);lean=damp(lean,0,9,dt);aim();
  return [x-ox,z-oz,gesture.dragging||!!(vx||vz)]
 }
 reset();
 function glide(dt,elapsed,left){
  const r=Math.hypot(x,z);
  if(left==null)rush=damp(rush,2.19,3.2,dt);
  const dist=left==null?Math.min(r-.41,dt*rush):crossingStep(r,dt,left);
  if(r>.8&&dist>0){
   // Walk along the west margin of the crossing before joining the centre.
   // The radial distance, and with it the timing at the lights, is unchanged.
   // Manual navigation never gets pulled sideways by the automatic route.
   let dx=-x*dist/r,dz=-z*dist/r;
   if(!reduced&&z>0){
    const angle=Math.atan2(x,z)+crossingBend(r-dist)-crossingBend(r);
    dx=(r-dist)*Math.sin(angle)-x;dz=(r-dist)*Math.cos(angle)-z
   }
   if(!blocked(x+dx,z+dz)){x+=dx;z+=dz}
   else if(!blocked(x+dx,z))x+=dx;
   else if(!blocked(x,z+dz))z+=dz;
   else if(!blocked(x-Math.sign(x)*dist,z))x-=Math.sign(x)*dist;
   step+=dist*5.31;
  }
  level=damp(level,ground(x,z),13,dt);
  if(!reduced){
   const g=dt>0?clamp(dist/(dt*2.19)):0;
   lean=g*(.0034*Math.cos(step*.5)+Math.sin(elapsed*1.413)*.0022);
   camera.position.set(x+.029*g*Math.sin(step*.5),1.667+level+g*(.026*Math.sin(step)+.006*Math.sin(elapsed*2.714)),z);
   camera.rotation.set(pitch,yaw,lean,'YXZ')
  }else aim();
 }
 function nudge(dy,dp){
  if(!locked){along=false;yaw+=dy;pitch=clamp(pitch+dp,-1.25,1.38);aim()}
 }
 return {lens,hooks,readSign,reset,locate,update,clear,immersive,menu,glide,nudge,camera,layout,
  get engaged(){return gesture.down||stickID!==null||keys.size>0},
  get zoomed(){return !!reading||zoom!==0},
  get looking(){return gesture.dragging},get walking(){return stickID!==null||keys.size>0},
  hold(value){locked=value;gesture.close();along=false;clear();menu(false)},
  get framing(){return [x,z,yaw,pitch,camera.fov,camera.position.y]},
  frame(data,weight=1,settle=0){filmProjection=weight;landing=settle;pose=data;[x,z,yaw,pitch]=data;roll=data[6]||0;lens();aim()},
  resume(){pose=null;filmProjection=1;landing=0;reading=null;zoom=0;along=false;roll=0;level=ground(x,z);locked=false;clear();lens();aim()},get x(){return x},get z(){return z},get idx(){return idx},
  ...(QA?{look(turn,tilt){yaw=turn;pitch=tilt;aim()},place(xx,zz,turn,tilt){x=xx;z=zz;yaw=turn;pitch=tilt;level=ground(x,z);aim()}}:{})}
}
