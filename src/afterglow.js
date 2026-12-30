import * as T from 'three';
import {clamp,ease} from './util.js';

const gold='kamuroGold',ice='titaniumWhite',peach='pearl',blue='blueHour';
const colors=[gold,peach,ice,gold,blue,peach,ice];
// Seconds after the end of the piano. Azimuth, elevation and range are
// relative to the crossing. Small, uneven replies leave some empty sky.
export const echoes=[
 [.38,.324,.717,166,.91,gold,1.51],
 [3.47,-.655,.792,187,.79,ice,1.39],
 [4.19,-.433,.95,196,.831,peach,1.631],
 [7.58,.532,.823,193,.985,gold,1.742],
 [10.97,.193,.884,167,.867,blue,1.657],
 [11.438,-.161,.957,185,.787,ice,1.735],
 [14.727,-.805,.788,202,.914,peach,1.586],
 [17.856,.638,.813,216,.84,ice,1.427],
 [18.543,.449,.878,178,1.028,gold,1.923],
 [22.986,-.556,.951,194,.921,peach,1.514],
 [26.557,.749,.778,200,.83,blue,1.526],
 [26.981,.145,.808,182,.897,ice,1.757],
 [27.714,-.389,.939,189,.968,peach,1.68],
 [32.438,.323,.781,169,1.156,gold,1.874]
];
export const curtainCall=40;
export const home=[-.061,.338];
const axis=(yaw,pitch)=>new T.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
export function screenPoint(x,y,r,rotated){
 const u=(x-r.left)/r.width,v=(y-r.top)/r.height;
 return rotated?new T.Vector2(2*v-1,2*u-1):new T.Vector2(2*u-1,1-2*v)
}
const rotate=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const LIFE=6.76;
// Horizontal and vertical offsets are fractions of the current view. A
// large warm willow is answered first from below and then by a distant pair.
// Keep the rise together, let the five crowns age at different speeds.
const volleys=[
 //     x      y    range scale colour  flight  delay
 [[-.676, .214,201, .984, ice,    1.34, .042],
  [-.423,-.083,167, .949, peach,  1.54, 0],
  [-.082, .392,162,1.354, gold,   1.55, .079],
  [ .373, .078,182,1.098, ice,    1.69, .126],
  [ .606, .389,222, .765, peach,  1.76, .174]],
 [[-.612, .353,218, .847, peach,  1.72, .158],
  [-.299, .105,169,1.062, ice,    1.41, .039],
  [ .081, .386,175,1.269, gold,   1.54, 0],
  [ .471,-.064,195, .933, peach,  1.35, .118],
  [ .691, .265,176,1.021, gold,   1.81, .068]]
];

export class Afterglow{
 constructor(pyro,player,facades,small,reduced,onMode){
  Object.assign(this,{pyro,player,facades,small,reduced,onMode});
  this.ray=new T.Raycaster();this.ray.far=214;
  this.reset()
 }
 reset(){
  this.live=[];this.elapsed=this.index=this.wheel=this.volley=0;
  this.pending=this.returning=null;this.fanAt=this.tapAt=-10;
  this.cruise=false;this.started=false
 }
 enter(time){
  this.reset();this.started=true;
  this.pyro.openSky(time);this.time=time;
  this.cruise=!this.reduced;this.onMode(this.cruise)
 }
 steering(){
  this.returning=null;
  if(this.cruise){this.cruise=false;this.onMode(false)}
 }
 mode(){
  if(this.cruise){this.steering();return}
  if(this.elapsed>=curtainCall){this.elapsed=this.index=0}
  this.cruise=true;this.returning=null;this.onMode(true)
 }
 center(high=false){
  this.pending=null;
  const p=this.player;
  this.steering();
  const [, ,yaw,pitch]=p.framing;
  // Re-centre the view, never teleport the visitor back to the station.
  this.returning={yaw:high?yaw:.032,pitch:high?Math.max(.731,pitch):.656};
  if(this.reduced){this.look(1);this.returning=null}
 }
 look(dt){
  const p=this.player,[,,yaw,pitch]=p.framing,t=this.elapsed;
  if(this.returning){
   const dy=rotate(this.returning.yaw,yaw),dp=this.returning.pitch-pitch;
   const a=this.reduced?1:1-Math.exp(-6.48*dt);
   p.nudge(dy*a,dp*a);
   if(Math.abs(dy)+Math.abs(dp)<.001)this.returning=null;
   return
  }
  if(!this.cruise||p.engaged||this.time-this.fanAt<3.61)return;
  const lift=ease((t-.11)/2.49),settle=ease((t-36.36)/3.6);
  const y=home[0]+(.081+.107*Math.sin(.476*t+.63))*lift*(1-settle);
  const h=home[1]+(.365+.039*Math.sin(.342*t-1.84))*lift-.217*settle;
  const a=1-Math.exp(-3.464*dt);
  p.nudge(clamp(rotate(y,yaw)*a,-1.17*dt,1.17*dt),clamp((h-pitch)*a,-.724*dt,.724*dt));
  if(t>=curtainCall)this.steering()
 }
 add(origin,dir,range,size,palette,flight,delay=0,fan=null,distant=false){
  if(this.live.length>=(this.small?18:26))return;
  const {x,y,z}=origin.clone().addScaledVector(dir,range);
  const pad=fan===null ? .918 : .46;
  const base=new T.Vector3(origin.x+dir.x*range*pad,7.4,origin.z+dir.z*range*pad);
  if(fan!==null){
   const yaw=this.player.framing[2];
   base.x-=Math.sin(yaw)*69;base.z-=Math.cos(yaw)*69
  }
  const q={time:this.time+delay,x,y,z,dir:dir.clone(),size,palette,flight,base,
   arc:fan!==null?fan*1.862:(dir.x>0?-1.374:1.265),kind:palette===gold?'kamuroWillow':'chrysanthemum',distant};
  // Never reorder consumed events. A click may precede the last comets
  // of a fan already in the queue.
  let k=this.live.length;
  while(k>this.pyro.next&&this.live[k-1].time>q.time)k--;
  this.live.splice(k,0,q)
 }
 salute(){
  if(!this.started||this.time-this.fanAt<2.65)return false;
  this.pending=null;this.fanAt=this.time;
  const p=this.player,[,,yaw,pitch]=p.framing;
  // Build the fan in the current sky, even when looking straight up.
  // Only lift a street-level view. A previous recenter must never drag
  // the eye down through a shot the visitor has just placed.
  this.returning=null;
  const h=pitch<.606 ? .731 : pitch;
  if(pitch<.606)this.center(true);
  // Project a composition into world space once, then let the visitor turn.
  const half=Math.tan(p.camera.fov*Math.PI/360);
  const right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const up=axis(yaw,h+Math.PI/2),span=Math.min(1.09,half*p.camera.aspect);
  for(const [x,y,range,size,colour,flight,delay]of volleys[this.volley++%volleys.length]){
   const dir=axis(yaw,h).addScaledVector(right,x*span).addScaledVector(up,y*half).normalize();
   this.add(p.camera.position,dir,range,size,colour,flight,delay,x/.7,this.small&&Math.abs(x)>.2)
  }
  return true
 }
 tap(x,y,rect){
  if(!this.started)return;
  const p=this.player,q=this.pending;
  if(q&&this.time-q.at<.287&&Math.hypot(x-q.x,y-q.y)<26){
   this.center();return true
  }
  if(q)this.shoot(q);
  p.camera.updateMatrixWorld();
  this.ray.setFromCamera(screenPoint(x,y,rect,p.layout.rotated),p.camera);
  const {direction,origin}=this.ray.ray;
  const sky=direction.y>.158&&!this.ray.intersectObjects(this.facades,false).length;
  this.pending={x,y,at:this.time,eye:origin.clone(),dir:direction.clone(),sky};
  return sky
 }
 shoot(q){
  if(!q.sky||this.time-this.tapAt<.152)return;
  const n=this.wheel++,color=colors[n%colors.length];
  this.tapAt=this.time;
  this.add(q.eye,q.dir,157+n%3*8,color===gold?1.045:.931,color,.948+(n%4)*.043)
 }
 tick(dt,inspect=false){
  if(!this.started)return;
  if(inspect)this.pending=null;
  else{
   if(this.player.walking||this.player.looking)this.steering();
   if(this.pending&&this.time-this.pending.at>=.278){this.shoot(this.pending);this.pending=null}
   this.elapsed+=dt;
   this.look(dt);
   while(this.index<echoes.length&&this.elapsed>=echoes[this.index][0]){
    const [,yaw,pitch,range,size,pal,flight]=echoes[this.index++];
    if(this.time-this.fanAt<1.76)continue;
    this.add(new T.Vector3(-3.38,1.667,6.116),axis(yaw,pitch),range,size,pal,flight)
   }
  }
  this.time+=dt;
  while(this.pyro.next&&this.live.length){
   const q=this.live[0];
   if(this.time-q.time<q.flight+LIFE)break;
   this.live.shift();this.pyro.next--
  }
  this.pyro.glow(this.time,this.live)
 }
}
