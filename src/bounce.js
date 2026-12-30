import * as T from 'three';

// A low resolution radiance field on the four large signs nearest the camera.
// Sample the actual colour at each corner instead of tinting the whole façade.
const group=4;
const info=()=>({value:Array.from({length:group},()=>new T.Vector4())});
export const lamps={positionLed:info(),axisLed:info(),ltLed:info(),rtLed:info(),lbLed:info(),rbLed:info()};
const corner=[lamps.ltLed,lamps.rtLed,lamps.lbLed,lamps.rbLed];

export function regionAverage(ctx){
 const rgba=ctx.getImageData(0,0,24,18).data;
 const side=[0,1,2,3].map(()=>new T.Vector4(0,0,0,0));
 for(let i=0;i<24*18;i++){
  let x=(i%24+.5)/24,y=(Math.floor(i/24)+.5)/18;
  for(let k=0;k<4;k++){
   let u=k%2?x:1.-x,v=k<2?1.-y:y;
   let w=.009+(u*v)**2*(1.+2.*Math.max(u,v));
   let c=side[k],s=w/(255*255);
   c.x+=rgba[i*4]**2*s;c.y+=rgba[i*4+1]**2*s;c.z+=rgba[i*4+2]**2*s;c.w+=w
  }
 }
 return side.map(q=>q.multiplyScalar(1/q.w))
}
const lampsById={0:0,19:0,9:1,11:2,10:3};
export function borrowLight(site,id,uniforms,previous,next=previous,t=1){
 const i=lampsById[id];
 if(i===undefined)return;
 const {w,h,pos,yaw}=site;
 const arc=uniforms.azimuth.value.z;
 lamps.positionLed.value[i].set(...pos,.5*arc/w);
 lamps.axisLed.value[i].set(Math.cos(yaw),-Math.sin(yaw),w*.5,h*.5);
 const level=uniforms.drive.value;
 for(let k=0;k<4;k++){
  const c=corner[k].value[i];
  c.copy(previous.edges[k]).lerp(next.edges[k],t);
  c.x*=level*.972;c.y*=level*1.012;c.z*=level*1.128;
  c.w=uniforms.opening.value
 }
}
export function extinguish(){
 for(let q of lamps.axisLed.value)q.set(0,0,0,0)
}

export const cast=`
 uniform vec4 positionLed[4],axisLed[4],ltLed[4],rtLed[4],lbLed[4],rbLed[4];
 vec3 wallLight(vec3 p){
  vec3 sum=vec3(0.);
  for(int i=0;i<4;i++){
   vec4 a=axisLed[i];
   if(a.z<.01)continue;
   vec3 v=p-positionLed[i].xyz;
   if(dot(v,v)>390.)continue;
   vec2 loc=vec2(dot(a.xy,v.xz),v.y);
   float thickness=dot(vec2(-a.y,a.x),v.xz)+loc.x*loc.x*positionLed[i].w;
   vec2 edge=max(abs(loc)-a.zw,0.);
   float d=dot(edge,edge)+thickness*thickness*.874;
   if(d>19.)continue;
   vec2 t=clamp(loc*.5/a.zw+.5,0.,1.);
   vec3 lo=mix(lbLed[i].rgb,rbLed[i].rgb,t.x);
   vec3 hi=mix(ltLed[i].rgb,rtLed[i].rgb,t.x);
   float spread=.53/(1.+d*8.)+.123/(1.+d*.91);
   float bank=smoothstep(.004,.12,ltLed[i].w+t.y-1.+.081);
   sum+=mix(lo,hi,t.y)*spread*bank*(1.-smoothstep(5.,19.,d));
  }
  return sum;
 }
`;
