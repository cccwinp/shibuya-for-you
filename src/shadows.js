import * as T from 'three';
import {cues} from './light.js';
import {directLight} from './irradiance.js';

// One draw for four soft visibility maps. R is the west + bookshop bank,
// G is the glass tower, B is the east wall, A is the instantaneous sky.
// Each instance projects the gait, body and canopy onto the crossing in
// metres. The apparent size of the source controls the growing penumbra.
const vertex=`
 attribute vec4 track,motion;
 uniform mat4 streetVP;
 flat varying vec4 uBody,vBody;
 flat varying vec2 sun;
 varying vec2 meter;
 ${directLight}
 void main(){
  int channel=gl_InstanceID%4;
  vec3 source;float size;
  if(channel==0){
   float a=dot(keyEnergy[0].rgb,vec3(.27,.63,.1)),b=dot(keyEnergy[1].rgb,vec3(.27,.63,.1));
   source=mix(keyPos[0].xyz,keyPos[1].xyz,b/(a+b+.000001));
   size=mix(keyEnergy[0].w,keyEnergy[1].w,b/(a+b+.000001));
  }else if(channel==3){
   vec3 s=vec3(0.);
   for(int j=0;j<3;j++)s+=fireDir[j]*fireLight[j].w;
   source=vec3(track.x,0.,track.y)+s*(180./max(firePower,.0001));
   size=.163;
  }else{source=keyPos[channel+1].xyz;size=keyEnergy[channel+1].w;}
  float height=track.z,stepSize=motion.x;
  float ca=cos(track.w),sa=sin(track.w);
  uBody=vec4(mat2(ca,-sa,sa,ca)*(vec2(motion.y,stepSize)*motion.z),height,float(channel));
  vBody=vec4(motion.z,motion.w,size,1.);
  sun=clamp((track.xy-source.xz)*height/max(2.,source.y-.864),vec2(-4.4),vec2(4.4));
  // Cull whole projected footprints beyond the camera. Keep the whole
  // penumbra plus a filtering margin even when the person is off screen.
  vec2 reach=sun*1.03;
  vec2 extent=vec2(1.56)+abs(reach);
  vec4 clip=streetVP*vec4(track.x+reach.x,0.,track.y+reach.y,1.);
  vec4 bound=abs(streetVP[0])*(extent.x+.25)+abs(streetVP[2])*(extent.y+.25);
  bool outside=any(greaterThan(abs(clip.xy),bound.xy+clip.w+bound.w));
  meter=reach+sign(position.xy)*extent;
  gl_Position=vec4((track.xy+meter)/32.,0.,1.);
  if(outside||(power<.0004&&channel<3)||(firePower<.0004&&channel==3))gl_Position=vec4(3.);
 }`;
const fragment=`
 flat varying vec4 uBody,vBody;
 flat varying vec2 sun;
 varying vec2 meter;
 float span(vec2 a,vec2 b,float radius,float start,float slope){
  vec2 q=b-a;
  float t=clamp(dot(meter-a,q)/max(.0001,dot(q,q)),0.,1.);
  vec2 p=meter-a-t*q;
  float blur=start+t*slope;
  float r=radius+blur;
  float d=dot(p,p)/(r*r);
  return (1.-smoothstep(.024,1.,d))*(radius/(radius+.621*blur));
 }
 void main(){
  float height=uBody.z;
  vec2 leg=uBody.xy*height;
  float spread=.908*vBody.z+.021;
  float foot=span(leg,.82*sun+leg*.37,.132*height,.042,spread);
  foot=max(foot,span(-leg,.82*sun-leg*.37,.132*height,.042,spread));
  float body=span(.77*sun,1.422*sun,.29*height*vBody.x,.211+spread*.547,.126+spread*.452);
  float head=span(1.36*sun,1.603*sun,.179*height,.21+spread*.66,spread*.16);
  float mask=max(foot,max(body,head));
  if(vBody.y>.5)mask=max(mask,span(1.73*sun,1.98*sun,.685*height,.37+spread,.17)*.56);
  vec4 outData=vec4(0.);outData[int(uBody.w+.05)]=mask;
  gl_FragColor=outData;
 }`;
export class GroundShadows{
 constructor(compact){
  const d=compact?640:1152;
  this.buffer=new T.WebGLRenderTarget(d,d,{depthBuffer:false,generateMipmaps:false});
  this.group=new T.Scene();this.camera=new T.Camera();
  const shape=new T.PlaneGeometry(2,2);
  const g=this.g=new T.InstancedBufferGeometry();
  g.setIndex(shape.index);g.setAttribute('position',shape.attributes.position);
  const part=k=>{
   const att=new T.InstancedBufferAttribute(new Float32Array(4*650),4,false,4);
   att.setUsage(T.DynamicDrawUsage);g.setAttribute(k,att);return att
  };
  this.track=part('track');this.motion=part('motion');
  this.streetVP=new T.Matrix4();
  const draw=new T.Mesh(g,new T.ShaderMaterial({
   uniforms:{...cues,streetVP:{value:this.streetVP}},vertexShader:vertex,fragmentShader:fragment,transparent:true,
   depthTest:false,depthWrite:false,blending:T.CustomBlending,
   blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor
  }));
  this.old=new T.Color();this.group.add(draw);draw.frustumCulled=false
 }
 paint(renderer,actors,eye){
  eye.updateMatrixWorld();
  this.streetVP.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
  let n=0;
  for(let a of actors){
   if(Math.abs(a.X)>35.3||Math.abs(a.Z)>35.3)continue;
   this.track.setXYZW(n,a.X,a.Z,a.h,a.angle);
   this.motion.setXYZW(n++,a.plant,a.width,a.build,a.kind===7?1:0)
  }
  this.g.instanceCount=n*4;
  this.motion.needsUpdate=this.track.needsUpdate=true;
  const saved=renderer.getRenderTarget(),oldAlpha=renderer.getClearAlpha();
  renderer.getClearColor(this.old);renderer.setClearColor(0,0);
  try{renderer.setRenderTarget(this.buffer);renderer.render(this.group,this.camera)}
  finally{renderer.setRenderTarget(saved);renderer.setClearColor(this.old,oldAlpha)}
 }
}
