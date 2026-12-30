import * as T from 'three';
import {ease,clamp,$} from './util.js';
import {screenPoint} from './afterglow.js';
import {sight,between} from './director.js';

// A phone can be used lying sideways while the browser remains in portrait.
// Only deltas from the last sample are added to the view. Never open a camera.
export function enableTilt(player){
 const button=$('tilt'),D=window.DeviceOrientationEvent;
 if(!D||!(navigator.maxTouchPoints>0)||!window.isSecureContext)return;
 let on=false,previous=null,check,seen=false,bagX=0,bagY=0;
 let first=0;
 const q=new T.Quaternion(),angles=new T.Euler(),basis=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);
 const towards=new T.Vector3();
 const off=()=>{
  removeEventListener('deviceorientation',sample);
  clearTimeout(check);previous=null;first=bagX=bagY=0;on=false;button.setAttribute('aria-pressed','false');button.title='随手机转动视角'
 };
 const sample=e=>{
  if(![e.alpha,e.beta,e.gamma].every(Number.isFinite))return;
  seen=true;if(document.hidden){previous=null;return}
  angles.set(e.beta*Math.PI/180,e.alpha*Math.PI/180,-e.gamma*Math.PI/180,'YXZ');
  q.setFromEuler(angles).multiply(basis);
  towards.set(0,0,-1).applyQuaternion(q);
  let y=Math.atan2(-towards.x,-towards.z),p=Math.asin(clamp(towards.y,-1,1));
  if(previous&&first++>1&&Math.abs(p)<1.41){
   const dy=y-previous.yaw,dp=p-previous.pitch;
   let turn=Math.atan2(Math.sin(dy),Math.cos(dy));
   if(Math.abs(turn)<.42&&Math.abs(dp)<.42){
    bagX+=turn;bagY+=dp;
    player.nudge(bagX*.594,bagY*.556);bagX*=.406;bagY*=.444
   }
  }
  previous={yaw:y,pitch:p};first++
 };
 const warn=()=>{
  off();button.title='无法使用方向传感器，请拖动环顾';
  $('guide').classList.remove('fade');setTimeout(()=>$('guide').classList.add('fade'),3210)
 };
 button.hidden=false;button.onclick=async()=>{
  if(on){off();return}
  try{
   if(D.requestPermission&&await D.requestPermission()!=='granted'){warn();return}
   on=true;seen=false;button.setAttribute('aria-pressed','true');button.title='关闭随手机转动';
   addEventListener('deviceorientation',sample);check=setTimeout(()=>{if(!seen)warn()},3020)
  }catch{warn()}
 }
 return {off,get on(){return on}}
}
export class Reprise{
 constructor(show,scene){
  this.show=show;
  this.meshes=[];scene.traverse(o=>{if(o.isMesh&&o.material?.userData.channel!==undefined)this.meshes.push(o)});
  this.ray=new T.Raycaster();
  $('back').onclick=()=>this.close();
  $('prev').onclick=()=>this.step(-1);$('next').onclick=()=>this.step(1)
 }
 select(x,y){
  const {player:p}=this.show,{layout:l}=p;
  const r=$('city').getBoundingClientRect();
  p.camera.updateMatrixWorld();
  this.ray.setFromCamera(screenPoint(x,y,r,l.rotated),p.camera);
  const target=this.ray.intersectObjects(this.meshes,false).find(hit=>hit.object.material.visible);
  if(!target)return false;
  const m=target.object.material,id=m.userData.channel;
  const site=this.show.panels.sites[id],[a,b,c]=site.pos;
  const dist=Math.hypot(p.x-a,p.z-c);
  const h=1.702;
  const extent=Math.atan2(b+site.h/2-h,dist)-Math.atan2(b-site.h/2-h,dist);
  const horizontal=2*Math.atan(.56*site.w/Math.hypot(b-h,dist))/Math.min(1.66,p.camera.aspect);
  const lens=clamp(Math.max(1.364*extent,1.29*horizontal)*180/Math.PI,6.51,66);
  this.show.state='inspect';
  this.origin=[...p.framing,0];this.endPose=sight(site,p.x,p.z,h,lens);
  this.m=m;this.index=m.userData.index??0;this.age=this.time=0;this.closing=false;
  this.show.stateUI();p.hold(true);this.step(0);
  // The first turn of the page starts on the cabinet the visitor tapped.
  this.prev=m.userData.signal??this.prev;return true
 }
 step(k){
  const n=this.show.panels.gallerySize;
  this.prev=this.show.panels.galleryFrame(this.index);this.index=(this.index+n+k)%n;this.age=0;
  $('position').textContent=String(this.index+1).padStart(2,'0')+'  /  '+String(n).padStart(2,'0')
 }
 update(dt){
  const s=this.show;
  this.time=clamp(this.time+(this.closing?-dt:dt)/.863);
  this.age+=dt;
  const weight=ease(this.time);
  s.player.frame(between(this.origin,this.endPose,weight),weight);
  const fit=ease((this.time-.16)/.84);
  s.panels.expose(this.m,{num:s.panels.galleryFrame(this.index),prior:this.prev,fit,age:this.age,x:ease(this.age/.352),first:false});
  if(this.closing&&this.time===0){
   this.m.uniforms.keepFull.value=s.panels.keepFull?1:0;s.state='after';s.player.resume();s.stateUI()
  }
 }
 close(){this.closing=true}
}
