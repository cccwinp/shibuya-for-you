import * as T from 'three';
import {random} from './util.js';

// The main engine already fills its spark pool on the final chord. Keep
// the fine, slower-burning fragments on the GPU so they never evict a
// live star. Each instance is one existing shell, including manual shots.
const shades={
 kamuroGold:[1,.51,.116],titaniumWhite:[.943,.895,.772],
 pearl:[1,.364,.295],blueHour:[.38,.739,1]
};
const vertex=`
 attribute vec4 origin,ink;
 attribute vec3 scatter;
 uniform float screenH;
 varying vec3 spark;
 void main(){
  float age=origin.w,willow=step(0.,ink.w);
  float size=abs(ink.w);
  float spin=dot(origin.xz,vec2(.2883,.1981));
  float a=position.x+spin,y=position.y,h=sqrt(1.-y*y);
  vec3 dir=vec3(cos(a)*h,y,sin(a)*h);
  float seed=fract(scatter.z+spin*.277);
  float life=mix(2.01,3.19,willow)*(.81+.526*seed);
  float trail=scatter.x*(.451+.624*willow);
  float t=age-trail;
  if(t<0.||t>life){
   gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;spark=vec3(0.);return;
  }
  // Closed form of linear drag with gravity. Sub-fragments coast for
  // a fraction of a second after parting from their parent star.
  float drag=mix(1.69,1.45,willow);
  float v=(1.-exp(-drag*t))/drag;
  float speed=size*(41.+12.*position.z)*(1.+.041*sin(spin));
  vec3 p=origin.xyz+dir*(2.8+speed*v);
  p.y+=mix(4.2,6.1,willow)*v-mix(5.2,8.89,willow)*(t-v);
  p+=trail*(.136*speed*exp(-drag*t)*dir+vec3(1.57+scatter.y,-1.73-2.34*trail,seed-.5));
  vec4 center=projectionMatrix*viewMatrix*vec4(p,1.);
  gl_Position=center;
  float pulse=.5+.5*cos(t*(13.+10.*seed)+seed*87.);
  float flame=(.16+.84*pulse*pulse)*smoothstep(.041,.49,t)*(1.-smoothstep(.47*life,life,t));
  flame*=.46+.82*seed;
  float heat=exp(-trail*3.64)*(.49+.39*pulse);
  vec3 tint=mix(ink.rgb,vec3(1.,.929,.811),heat);
  spark=tint*flame*(.29+.39*exp(-trail*2.58));
  gl_PointSize=clamp((2.52+1.46*seed+1.39*heat)*screenH/1080.*186./max(55.,center.w),1.8,11.);
 }`;
const fragment=`
 varying vec3 spark;
 void main(){
  vec2 p=gl_PointCoord-.5;
  float r=dot(p,p);
  if(r>.25)discard;
  float w=exp(-42.*r)+.119*exp(-13.*r);
  gl_FragColor=vec4(spark*w,1.);
 }`;

export class Filaments{
 constructor(parent,small){
  const g=this.geometry=new T.InstancedBufferGeometry();
  const lines=small?76:198,nodes=small?4:6,rnd=random(98621);
  const path=[],split=[];
  for(let i=0;i<lines;i++){
   const a=rnd()*Math.PI*2,y=rnd()*1.998-.999,speed=rnd();
   for(let k=0;k<nodes;k++){
    path.push(a,y,speed);
    split.push((k+rnd()*.83)/nodes,rnd()-.5,rnd())
   }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(path,3));
  g.setAttribute('scatter',new T.Float32BufferAttribute(split,3));
  const slot=name=>{
   const buf=new T.InstancedBufferAttribute(new Float32Array(4*32),4);
   buf.setUsage(T.DynamicDrawUsage);g.setAttribute(name,buf);return buf
  };
  this.origin=slot('origin');this.ink=slot('ink');
  this.height={value:1080};
  const material=new T.ShaderMaterial({
   vertexShader:vertex,fragmentShader:fragment,uniforms:{screenH:this.height},
   transparent:true,depthWrite:false,blending:T.AdditiveBlending
  });
  const cloud=this.mesh=new T.Points(g,material);
  cloud.renderOrder=11;cloud.frustumCulled=false;
  parent.add(cloud);this.reset()
 }
 reset(){this.mesh.visible=false;this.geometry.instanceCount=0}
 update(time,shells){
  let n=0;
  for(const q of shells){
   const age=time-q.time-q.flight,willow=q.kind==='kamuroWillow';
   if(age<0||age>(willow?5.4:3.22))continue;
   const hue=shades[q.palette]||shades.titaniumWhite,flux=q.distant?.54:1;
   this.origin.setXYZW(n,q.x,q.y,q.z,age);
   this.ink.setXYZW(n,hue[0]*flux,hue[1]*flux,hue[2]*flux,willow?q.size:-q.size);
   if(++n===this.origin.count)break
  }
  this.mesh.visible=n>0;this.geometry.instanceCount=n;
  if(n)this.origin.needsUpdate=this.ink.needsUpdate=true
 }
 dispose(){this.mesh.removeFromParent();this.geometry.dispose();this.mesh.material.dispose()}
}
