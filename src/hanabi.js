import * as T from 'three';
import {PhotorealPyroEngine,PYRO_PALETTES} from './fireworks/pyroEngine.js';
import {cues} from './light.js';
import {ribbons} from './embers.js';
import {Filaments} from './filaments.js';
import {clamp,ease} from './util.js';

// Aim the stars through the gaps between buildings. Composition is specified
// at the front of the viewing cone then converted to metres exactly once.
// From here on every shell and every spark is simulated in world space.
export const program=[];
function salutation(rise,burst,u,v,distance,size,palette,willow=false,far=false,tilt=.928){
 const h=(.5-v)*1.221;
 const y=(Math.sin(tilt)+Math.cos(tilt)*h)*distance+2.5;
 const z=-(Math.cos(tilt)-Math.sin(tilt)*h)*distance+2.22;
 const x=(u-.5)*distance*2.13-6.33;
 program.push({time:rise,flight:burst-rise,x,y,z,size,kind:willow?'kamuroWillow':'chrysanthemum',palette,distant:far})
}
const goldKey='kamuroGold',milk='titaniumWhite',petal='pearl',blue='blueHour';
// A single breath in and a bank of 13 comets, none before the last portrait.
salutation(27.961,30.0,.497,.209,180,1.47,goldKey,true);
salutation(27.961,30.05,.321,.335,182,1.37,milk);
salutation(27.961,30.05,.697,.362,191,1.391,milk);
salutation(27.961,30.281,.193,.262,227,1.12,petal,false,true);
salutation(27.961,30.282,.812,.245,229,1.126,petal,false,true);
salutation(27.961,30.461,.109,.483,185,1.04,goldKey,true,true);
salutation(27.961,30.462,.878,.443,211,1.27,goldKey,true,true);
salutation(27.961,30.648,.426,.127,232,.83,petal,false,true);
salutation(27.961,30.648,.584,.127,239,.82,petal,false,true);
salutation(27.961,30.405,.249,.527,184,.757,blue,false,true);
salutation(27.961,30.405,.783,.561,179,.789,blue,false,true);
salutation(27.961,30.937,.055,.265,198,.858,milk,false,true);
salutation(27.961,30.937,.947,.241,184,.858,milk,false,true);
// Lower echo across three roofs. Leave the middle clear for the high willow.
salutation(30.839,32.493,.216,.314,172,1.414,goldKey,true);
salutation(30.862,32.493,.751,.236,181,1.595,goldKey,true);
salutation(31.147,33.085,.375,.223,188,1.302,petal);
salutation(31.176,33.085,.623,.31,201,1.179,petal);
salutation(31.521,33.711,.508,.428,199,.996,blue,false,true);
// Last chord: the long trails point back to the portrait, then die away.
salutation(32.84,34.993,.494,.23,165,1.831,goldKey,true,false,.994);
salutation(32.84,34.995,.316,.283,166,1.674,goldKey,true,false,.994);
salutation(32.84,34.995,.69,.291,169,1.711,goldKey,true,false,.994);
salutation(32.853,35.308,.144,.341,166,1.381,petal,true,true,.994);
salutation(32.853,35.308,.839,.333,169,1.411,petal,true,true,.994);
salutation(33.529,35.586,.388,.469,184,.922,milk,false,true,.968);
salutation(33.529,35.586,.655,.433,185,.994,milk,false,true,.968);
salutation(34.721,36.484,.239,.402,166,1.262,goldKey,true,false,.885);
salutation(34.721,36.484,.749,.387,172,1.268,goldKey,true,false,.885);
salutation(35.174,37.134,.474,.219,188,1.273,milk,true,false,.872);
program.sort((a,b)=>a.time-b.time);
const gold=PYRO_PALETTES.kamuroGold;
gold.tail.set('#ed6616');gold.head.set('#ffcc77');gold.smoke.set('#d09488');
PYRO_PALETTES.pearl={
 core:new T.Color('#fffcf6'),head:new T.Color('#ffa796'),tail:new T.Color('#e55562'),smoke:new T.Color('#dc7889')
};
PYRO_PALETTES.blueHour={
 core:new T.Color('#fffef8'),head:new T.Color('#8fdaff'),tail:new T.Color('#4c85de'),smoke:new T.Color('#6c92c3')
};
// The sum of simultaneous shells drives the light. The launch, the core,
// burning stars and light caught by smoke have distinct lifetimes.
const sectors=Array.from({length:3},()=>({dir:new T.Vector3(),color:new T.Vector3(),flash:new T.Vector3(),sum:0}));
const hues={kamuroGold:[1,.421,.118],titaniumWhite:[1,.851,.713],blueHour:[.216,.607,1],pearl:[1,.247,.281]};
const skypoints=program.map(q=>new T.Vector3(q.x,q.y,q.z).normalize());
export function lightsOut(){
 for(let q of cues.fireLight.value)q.set(0,0,0,0);
 for(let q of cues.fireFlash.value)q.setScalar(0);
 for(let q of cues.skyGlow.value)q.w=0;
 cues.skyLevel.value=cues.firePower.value=0;cues.flare.value.setScalar(0)
}
export function fireworksLight(t,shells=program){
 for(let q of sectors){q.dir.setScalar(0);q.color.setScalar(0);q.flash.setScalar(0);q.sum=0}
 // Integrate all visible shells, in six fixed regions, without switching
 // the centre of the whole cloud to the latest or brightest explosion.
 const banks=cues.skyGlow.value,huesOut=cues.skyHue.value;
 for(let i=0;i<banks.length;i++){banks[i].set(0,0,0,0);huesOut[i].setScalar(0)}
 let sum=0,flash=0;
 for(let i=shells.length-1;i>=0;i--){
  const q=shells[i],age=t-q.time-q.flight;
  if(age<-.00001||age>6.7)continue;
  const after=Math.max(0,age),u=q.dir||skypoints[i],slot=sectors[u.x<-.136?0:u.x>.136?2:1];
  const hot=Math.exp(-after*6.74),veil=.51*Math.exp(-after*1.064)+.14*Math.exp(-after*.651);
  // The low return shot sees the city while the first willow is falling.
  // Delay only its warm bounce. The cool sky still follows the real burst.
  const lingering=q.palette===goldKey?.39*ease((after-.47)/1.16)*Math.exp(-Math.max(0,after-1.89)*1.153):0;
  const intensity=(.56*hot+veil+lingering)*q.size*(q.distant?.602:1.)*(1-ease((after-5.5)/1.2));
  if(intensity<.00002)continue;
  const [r,g,b]=hues[q.palette]||hues.titaniumWhite;
  const white=.475*hot;
  const R=r+(1.-r)*white,G=g+(1.-g)*white,B=b+(1.-b)*white;
  slot.color.x+=R*intensity;slot.color.y+=G*intensity;slot.color.z+=B*intensity;
  // Sheet metal catches the shells' short-lived cores. Keep this
  // independent of smoke, which stays almost constant during a volley.
  const strike=q.size*(q.distant?.47:1)*(.78*Math.exp(-after*5.45)+.22*Math.exp(-after*1.78));
  slot.flash.x+=strike*(.81*r+.19*R);
  slot.flash.y+=strike*(.81*g+.19*G);
  slot.flash.z+=strike*(.81*b+.19*B);
  flash+=strike;
  slot.dir.addScaledVector(u,intensity);slot.sum+=intensity;sum+=intensity;
  // During the coda a visitor can fire in any direction.
  const cell=shells!==program?Math.floor(Math.atan2(u.x,-u.z)*3/Math.PI+6.5)%6:
    u.z>0?5:u.x<-.46?0:u.x<-.136?1:u.x<.136?2:u.x<.46?3:4;
  const haze=q.size*Math.exp(-after*1.061)*(q.distant?.65:.921)*(1-ease((after-5.5)/1.2));
  const a=banks[cell],color=huesOut[cell];
  a.x+=haze*u.x;a.y+=haze*u.y;a.z+=haze*u.z;a.w+=haze;
  color.x+=R*haze;color.y+=G*haze;color.z+=B*haze
 }
 let light=0;
 for(let i=0;i<banks.length;i++){
  const a=banks[i];if(!a.w)continue;
  huesOut[i].multiplyScalar(1/a.w);
  const weight=a.w/(1+.47*Math.max(0,a.w-.93));
  const mag=Math.hypot(a.x,a.y,a.z)||1;
  a.set(a.x/mag,a.y/mag,a.z/mag,weight);light+=weight
 }
 const s=.655/(1.63+sum);
 cues.skyLevel.value=.268*sum*s/Math.max(.059,light);
 cues.firePower.value=sum*s;
 cues.flare.value.setScalar(0);
 for(let i=0;i<3;i++){
  const q=sectors[i],a=cues.fireLight.value[i];
  if(q.sum>.0000001)cues.fireDir.value[i].copy(q.dir).normalize();
  a.set(q.color.x*s,q.color.y*s,q.color.z*s,q.sum*s);
  cues.fireFlash.value[i].copy(q.flash).multiplyScalar(.92/(1.39+1.07*flash));
  cues.flare.value.addScaledVector(q.color,s*.268)
 }
}
export class Hanabi{
 constructor(scene,compact,sound){
  this.next=0;this.prev=0;this.cloud=new T.Group();this.cloud.visible=false;scene.add(this.cloud);
  this.mains=new T.Group();this.cloud.add(this.mains);
  this.silk=ribbons(this.mains,program,compact);
  this.fx=new PhotorealPyroEngine(this.cloud,(p,s,k)=>sound.boom(p,s,k),()=>{},p=>sound.launch(p),compact);
  const fx=this.fx;
  fx.ribbonMat.uniforms.uGlowMul.value=1.276;
  fx.sparkMat.uniforms.uGlowMul.value=.771;
 }
 resize(w,h,{extra}){
  const fx=this.fx;
  if(extra&&!this.fine)this.fine=new Filaments(this.cloud,fx.isMobile);
  if(!extra&&this.fine){this.fine.dispose();this.fine=null}
  if(this.fine)this.fine.height.value=h;
  this.silk.resolution.value.set(w,h);fx.onResize(clamp(h/803,.61,1.64));
  fx.ribbonMat.uniforms.uAspect.value=w/h
 }
 clear(){
  const fx=this.fx;
  for(const rocket of fx.rockets)if(rocket.tailRay)rocket.tailRay.owner=null;
  fx.rockets.length=0;
  fx.rayOverwriteCursor=fx.sparkOverwriteCursor=0;
  fx.activeRays=fx.activeSparks=fx.lastFlashEnergy=0;
  fx.ribbonMesh.geometry.setDrawRange(0,0);fx.sparkPoints.geometry.setDrawRange(0,0);
  fx._sparkStaticMin=0;fx._sparkStaticMax=-1;
  for(let a of [...fx.smokePool,...fx.flashPool])a.active=a.sprite.visible=false;
  this.fine?.reset();lightsOut();
  cues.afterlight.value=0;
  this.mains.visible=true;
  this.next=0;this.prev=0;this.cloud.visible=false;cues.flare.value.set(0,0,0)
 }
 update(t){
  if(t<program[0].time||t>43.82){
   if(this.next)this.clear();
   this.cloud.visible=false;this.prev=program[0].time;return
  }
  this.cloud.visible=t>=program[0].time;
  if(t<this.prev-.000001){this.clear();this.cloud.visible=true}
  if(!this.prev)this.prev=program[0].time;
  this.silk.moment.value=t;
  fireworksLight(t);
  cues.afterlight.value=clamp((t-29.93)*2.583)*clamp((42.262-t)*.255);
  this.advance(t,program)
 }
 // The interactive sky has its own short queue, but advances through the
 // same simulation, depth buffer, fog and reflected light as the film.
 openSky(time){
  this.clear();this.mains.visible=false;this.prev=time
 }
 glow(t,shells){
  if(!shells.length){
   if(this.cloud.visible)this.openSky(t);
   this.prev=t;return
  }
  this.cloud.visible=true;
  fireworksLight(t,shells);cues.afterlight.value=clamp(cues.firePower.value*1.8);
  this.advance(t,shells)
 }
 advance(t,shells){
  this.fine?.update(t,shells);
  let delta=t-this.prev;
  while(delta>.000001){
   let dt=Math.min(delta,1/60);
   while(this.next<shells.length&&this.prev+.0000001>=shells[this.next].time){
    const {flight,x,y,z,size,kind,palette,distant,base,arc}=shells[this.next++];
    this.fx.launchRocket(new T.Vector3(x,y,z),{
     type:kind,scale:size,palette,flightTime:flight,isDistant:distant,
     curveArcX:arc??(x>0?-1.263:1.074),startPos:base||new T.Vector3(x*.785,6.7,z*.942-13.321)
    })
   }
   if(this.next<shells.length)dt=Math.min(dt,shells[this.next].time-this.prev);
   this.prev+=dt;delta-=dt;

   if(this.cloud.visible)this.fx.update(this.prev,dt*.925,dt,delta<=.000001)
  }this.prev=t;
 }
}
