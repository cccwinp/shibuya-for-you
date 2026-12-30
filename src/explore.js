import * as T from 'three';
import {sight} from './director.js';
import {clamp,ease,$} from './util.js';
import {cross} from './land.js';

// The approaching wave is driven by the traffic signal. Tapping the
// diagonal also lets a visitor rejoin after a detour.
const diagonal=cross.find(v=>v.id===754454449);
function crossing(ray){
 const v=ray.direction;
 if(v.y>=-.036)return false;
 const t=-ray.origin.y/v.y;
 if(t<2.2||t>34)return false;
 const [a,,b]=diagonal.f.p(0,0);
 const dx=ray.origin.x+t*v.x-a,dz=ray.origin.z+t*v.z-b;
 const co=Math.cos(diagonal.f.yaw),si=Math.sin(diagonal.f.yaw);
 return Math.abs(dx*co-dz*si)<diagonal.width*.5&&Math.abs(dx*si+dz*co)<diagonal.w*.5
}

export class Explore{
 constructor(show,scene){
  this.show=show;this.ray=new T.Raycaster();this.targets=[];
  scene.traverse(o=>{
   if(!o.isMesh)return;
   const d=o.material?.userData;
   if(d?.ticker!==undefined||[0,1,2,7].includes(d?.channel))this.targets.push(o)
  });
  this.control=$('cross');
  const city=$('city');
  city.addEventListener('pointermove',e=>{
   if(e.pointerType!=='mouse'||e.buttons||!show.onFoot)return;
   let cursor='move';
   if(this.active)cursor='zoom-out';
   else{
    const {hit,ground}=this.pick(e.clientX,e.clientY,true);
    if(hit)cursor='zoom-in';else if(ground&&show.state==='street'&&!show.auto)cursor='pointer'
   }
   city.style.setProperty('--hover',cursor)
  });
  city.addEventListener('pointerdown',()=>city.style.removeProperty('--hover'));
  this.control.onclick=()=>{this.close();city.focus({preventScroll:true})}
 }
 pick(x,y,mouse){
  const p=this.show.player,l=p.layout;
  const r=$('city').getBoundingClientRect();
  const u=(x-r.left)/r.width,v=(y-r.top)/r.height;
  const coord=l.rotated?new T.Vector2(2*v-1,2*u-1):new T.Vector2(2*u-1,1-2*v);
  const ray=this.ray;
  p.camera.updateMatrixWorld();
  function cast(point){ray.setFromCamera(point,p.camera)}
  cast(coord);
  const ground=crossing(ray.ray);
  const pick=()=>ray.intersectObjects(this.targets,false).find(hit=>hit.object.material.visible);
  let hit=pick();
  // A thin ribbon can be only 7 CSS pixels high on a handset.
  if(!hit&&!ground&&!mouse)for(const d of [-6,6,-11,11]){
   cast(new T.Vector2(coord.x,coord.y+2*d/l.height));
   const h=pick();
   if(h&&h.object.material.userData.ticker!==undefined){hit=h;break}
  }
  return {hit,ground}
 }
 hit(x,y,mouse){
  if(this.active){this.close();return}
  const {hit,ground}=this.pick(x,y,mouse),{panels}=this.show;
  if(hit){
   const {ticker,channel}=hit.object.material.userData;
   if(ticker!==undefined)this.visit(ticker);
   else this.start(panels.sites[channel],({0:1,1:0,2:0})[channel]??-1,false);
  }else if(ground&&!this.show.auto)this.show.join()
 }
 visit(id,preview=false){this.start(this.show.panels.letters.rows[id].site,id,true,preview)}
 start(site,id,letter,preview=false){
  const c=this.show,p=c.player;
  c.pauseFlow();c.tilt?.off();
  this.active={site,id,letter,preview,weight:0,closing:false};
  $('city').style.setProperty('--hover','zoom-out');
  $('guide').classList.add('fade');
  this.control.hidden=false
 }
 close(){
  if(this.active)this.active.closing=true
 }
 release(steer=false){
  if(this.active){
   this.show.player.readSign(null,steer);
   if(this.active.preview)this.show.panels.letters.reset();
   this.show.pauseFlow()
  }
  this.control.hidden=true;
  $('city').style.removeProperty('--hover');
  this.active=null
 }
 inspect(dt){
  const a=this.active,c=this.show,p=c.player;
  const site=a.site,[x,y,z]=site.pos,h=p.camera.position.y;
  const d=Math.hypot(x-p.x,z-p.z),range=Math.hypot(d,y-h);
  const extent=Math.atan2(y+site.h*.5-h,d)-Math.atan2(y-site.h*.5-h,d);
  const width=2*Math.atan(site.w*.5/range);
  const fov=clamp(Math.max(extent*1.28,width*1.24/Math.min(2.05,p.camera.aspect))*180/Math.PI,6.9,64);
  const [, ,turn,tilt]=sight(site,p.x,p.z,h,fov);
  const fade=c.reduced?.185:a.closing?.51:.855;
  a.weight=clamp(a.weight+dt*(a.closing?-1:1)/fade);
  if(a.closing&&a.weight===0){this.release();return}
  p.readSign({turn,tilt,fov,amount:ease(a.weight)});
  c.lens.film.uniforms.focusM.value=range
 }
}
