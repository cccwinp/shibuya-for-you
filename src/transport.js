import * as T from 'three';
import {cues} from './light.js';

// One reduced, colour-only target. Never round the short axis to zero.
// A relatively small upper bound also keeps ultrawide and 4:3 gates cheap.
export function lightSize(w,h,full){
 const s=Math.min(full?.5:1/3,(full?1152:672)/Math.max(w,h),Math.sqrt((full?746496:254016)/(w*h)));
 return [Math.max(1,Math.floor(w*s)),Math.max(1,Math.floor(h*s))]
}

// Four broad diffuse receivers on the inside faces of the surveyed
// intersection, including the front of the station. These return light
// from off-camera walls. x,y,z and the squared effective radius are in
// world metres and square metres. Normals point out into the crossing.
const walls=[
 [-47,13,-14,196,.99,-.124],
 [5.3,10,-32.55,105,-.444,.896],
 [27.6,13,-2.4,107,-.978,.209],
 [22,5.6,42,132,-.889,-.458]
];
const positions=walls.map(([x,y,z,r2])=>new T.Vector4(x,y,z,r2));
const normals=walls.map(w=>new T.Vector3(w[4],0,w[5]).normalize());
// Evaluate just 4 x 7 emitter-to-wall links per frame on the CPU.
// No cubemap redraw, readback, second city render or temporal history.
export function wallReturns(out,lights){
 for(let i=0;i<4;i++){
  const p=positions[i],n=normals[i],c=out[i].setScalar(0);
  for(let k=0;k<4;k++){
   const src=lights.keyPos.value[k],dx=src.x-p.x,dy=src.y-p.y,dz=src.z-p.z;
   const len=dx*dx+dy*dy+dz*dz;
   const facing=Math.max(0,dx*n.x+dz*n.z)/Math.sqrt(len+1);
   c.addScaledVector(lights.keyEnergy.value[k],facing*Math.min(2.976,src.w/(len+145)))
  }
  if(lights.firePower.value>.0001)for(let k=0;k<3;k++){
   const l=lights.fireDir.value[k];
   c.addScaledVector(lights.fireLight.value[k],Math.max(0,n.dot(l)+.18*l.y))
  }
  // Diffuse return is significantly weaker than the emitting surface.
  c.multiplyScalar(.465/(1.+.81*Math.max(c.x,c.y,c.z)))
 }
 return out
}

// Sample the same, resolved frame used for the lens. A single gather
// estimates obscurance and diffuse colour transfer from the visible layer.
// Work in view-space metres. Do not use derivatives across a silhouette.
const gather=`
 varying vec2 st;
 uniform sampler2D radiance,surface;
 uniform vec2 pixel,frustum,clipZ;
 uniform mat3 toWorld;
 uniform vec3 eye,fireGround;
 uniform vec4 keyPos[4],keyEnergy[4];
 uniform vec4 patches[4];
 uniform vec3 reflectance[4],direction[4];
 uniform float indirect,occlusion;
 float depthAt(vec2 uv){
  float z=textureLod(surface,uv,0.).r;
  return clipZ.x*clipZ.y/(clipZ.y-z*(clipZ.y-clipZ.x));
 }
 vec3 span(vec2 uv,float z,vec3 ray,vec2 stepUV){
  float a=depthAt(uv-stepUV),b=depthAt(uv+stepUV);
  vec3 da=ray*(z-a)+vec3(2.*frustum*stepUV*a,0.);
  vec3 db=ray*(b-z)+vec3(2.*frustum*stepUV*b,0.);
  return abs(a-z)<abs(b-z)?da:db;
 }
 // The pavement below a person sees the billboards even when the viewer
 // turns their back. Approximate a diffuse patch on that plane, integrating
 // incident flux over the four actual billboard banks and the flare lobes.
 vec3 pavement(vec3 p,vec3 n){
  float weight=(1.-smoothstep(1.6,10.,p.y))*(1.-smoothstep(25.,43.,length(p.xz)));
  weight*=clamp(.55-.62*n.y,0.,1.);
  if(weight<.001)return vec3(0.);
  vec3 patchPos=vec3(p.x,0.,p.z)+vec3(n.x,0.,n.z)*(.95+max(.0,p.y)*.72);
  vec3 flux=fireGround;
  for(int i=0;i<4;i++){
   vec3 delta=keyPos[i].xyz-patchPos;
   float r2=max(dot(delta,delta),1.);
   flux+=keyEnergy[i].rgb*(max(0.,delta.y)*inversesqrt(r2)*min(2.976,keyPos[i].w/(145.+r2)));
  }
  return flux*(weight*.151)/(1.+max(flux.r,max(flux.g,flux.b))*.98);
 }
 vec3 indirectField(vec3 p,vec3 n){
  vec3 sum=pavement(p,n);
  for(int i=0;i<4;i++){
   vec3 delta=patches[i].xyz-p;
   float d2=dot(delta,delta),area=patches[i].w;
   vec3 l=delta*inversesqrt(max(d2,1.));
   float viewFactor=max(0.,dot(l,n))*max(0.,dot(-l,direction[i]));
   sum+=reflectance[i]*(viewFactor*area/(d2+area));
  }
  return sum;
 }
 void main(){
  // Align the receiver with an actual depth sample, including odd-sized gates.
  vec2 uv=(floor(st/pixel)+.5)*pixel;
  float z=depthAt(uv);
  if(z<.32||z>102.){gl_FragColor=vec4(0.);return;}
  vec3 ray=vec3((2.*uv-1.)*frustum,-1.);
  vec3 p=z*ray;
  vec3 dx=span(uv,z,ray,vec2(pixel.x,0.));
  vec3 dy=span(uv,z,ray,vec2(0.,pixel.y));
  vec3 n=cross(dx,dy);
  n*=inversesqrt(max(dot(n,n),1.e-23));
  // Limit the footprints on close-up objects. Coarse geometry at street
  // scale needs a larger radius than a sleeve a metre from the lens.
  float metres=2.*pixel.y*frustum.y*z;
  float radius=clamp(.27+.052*z,.28,3.35);
  float units=min(radius/metres,.084/pixel.y);
  float ao=0.;
  vec3 light=vec3(0.);
  // Fixed spiral (no frame noise, history reprojection or cut smearing).
  // Rounded offsets align the radiance tap with its depth on sloped planes.
  vec2 dir=vec2(.9781476,.2079117);
  for(int j=0;j<TAPS;j++){
   float t=(float(j)+.53)/float(TAPS);
   float d=1.6+units*(.032+.968*t*t);
   vec2 delta=floor(dir*d+.5)*pixel;
   dir=mat2(-.7373689,.6754903,-.6754903,-.7373689)*dir;
   vec2 v=uv+delta;
   if(any(lessThan(v,vec2(.0)))||any(greaterThanEqual(v,vec2(1.))))continue;
   float q=depthAt(v);
   vec3 diff=ray*(q-z)+vec3(delta*frustum*(2.*q),0.);
   float d2=max(dot(diff,diff),1.e-9);
   float scale=d2/(radius*radius);
   float cosine=max(0.,(dot(n,diff)-.092*metres)*inversesqrt(d2)-.055);
   float weight=cosine/(1.+scale*1.4);
   if(occlusion>.5)ao+=weight*(1.-smoothstep(.38,2.35,scale));
   if(indirect>.5&&weight>.002&&scale<7.){
    // Do not transport a bright sample across a nearer silhouette.
    // On a plane, inverse depth is affine in screen space.
    #if TAPS > 10
     float centre=2.*z*q/(z+q);
     float clear=depthAt(uv+.5*delta)-centre;
     weight*=smoothstep(-.27*radius,-.08*radius,clear);
    #endif
    vec4 hit=textureLod(radiance,v,0.);
    vec3 emission=max(vec3(0.),hit.rgb);
    // A diffuse patch returns only part of what it receives. A powered
    // LED can supply its own radiance. Bound hot specular pins in both.
    float peak=max(emission.r,max(emission.g,emission.b));
    float chroma=(peak-min(emission.r,min(emission.g,emission.b)))/(.071+peak);
    weight*=mix(1.7,.61,hit.a)+.78*chroma;
    light+=emission*(weight*(1.-smoothstep(2.,7.,scale))/(1.+peak*.88));
   }
  }
  float fade=1.-smoothstep(59.,102.,z);
  if(indirect>.5){
   light=light*(1.85/float(TAPS))+indirectField(eye+toWorld*p,toWorld*n);
  }
  // sqrt coding retains small coloured bounces in the single RGBA8 target.
  gl_FragColor=vec4(sqrt(clamp(light*(fade*9.),vec3(0.),vec3(1.))),
      fade*min(1.,ao*(3.38/float(TAPS))));
 }`;

// Bilateral upsampling in the print pass. Consult full-resolution depth
// at the four exact receivers. If none belong to a thin object, fade out
// instead of borrowing light from the background.
export const resolveLight=`
 uniform sampler2D lightField;
 uniform vec2 fieldSize;
 uniform float occlusion;
 vec4 neighbour(vec2 uv,float bilinear,float z,float range,inout float valid){
  float dz=(zAt(uv)-z)/range;
  float w=bilinear/(1.+dz*dz);
  valid+=w;
  return textureLod(lightField,uv,0.)*w;
 }
 vec3 transport(vec3 c,float z,float matte){
  vec2 f=st*fieldSize-.5;
  vec2 uv=(floor(f)+.5)/fieldSize,b=fract(f),a=1.-b;
  float range=.021+.012*z;
  vec2 stepUV=1./fieldSize;
  float valid=0.;
  vec4 value=neighbour(uv,a.x*a.y,z,range,valid);
  value+=neighbour(uv+vec2(stepUV.x,0.),b.x*a.y,z,range,valid);
  value+=neighbour(uv+vec2(0.,stepUV.y),a.x*b.y,z,range,valid);
  value+=neighbour(uv+stepUV,b.x*b.y,z,range,valid);
  value/=max(.356,valid);
  // A defocused background should not regain sharp creases during the
  // droplet close-up. The rain, grain, halation and sky remain independent.
  float amount=matte*smoothstep(1.11,4.1,focusM);
  amount*=1.-.73*smoothstep(.003,.014,abs(1./z-1./focusM)*.037*min(22.,focal*focal))*dream;
  vec3 albedo=min(vec3(.9),.207+1.8*sqrt(max(vec3(0.),c)));
  vec3 bounce=(value.rgb*value.rgb)*(1./9.)*albedo;
  float shade=value.a*.598;
  return c*(1.-shade*amount)+bounce*amount*(1.-.75*shade);
 }`;

export class Transport{
 constructor(target,pass,full){
  const rt=this.buffer=new T.WebGLRenderTarget(1,1,{
   depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter
  });
  rt.texture.name='Diffuse bounce and obscurance';
  this.full=full;
  this.material=pass('#define TAPS '+(full?18:10)+'\n'+gather,{
   radiance:{value:target.texture},surface:{value:target.depthTexture},
   pixel:{value:new T.Vector2()},frustum:{value:new T.Vector2()},clipZ:{value:new T.Vector2()},
   toWorld:{value:new T.Matrix3()},eye:{value:new T.Vector3()},
   keyPos:cues.keyPos,keyEnergy:cues.keyEnergy,fireGround:{value:new T.Vector3()},
   patches:{value:positions},direction:{value:normals},
   reflectance:{value:positions.map(()=>new T.Vector3())},
   indirect:{value:1},occlusion:{value:1}
  })
 }
 resize(w,h,gi,ao){
  this.buffer.setSize(...lightSize(w,h,this.full));
  const u=this.material.uniforms;
  u.pixel.value.set(1/w,1/h);
  u.indirect.value=Number(gi);u.occlusion.value=Number(ao)
 }
 render(renderer,quad,cam,camera){
  const u=this.material.uniforms,projection=camera.projectionMatrix.elements;
  u.frustum.value.set(1/projection[0],1/projection[5]);
  u.clipZ.value.set(camera.near,camera.far);
  u.toWorld.value.setFromMatrix4(camera.matrixWorld);
  u.eye.value.setFromMatrixPosition(camera.matrixWorld);
  const f=u.fireGround.value.setScalar(0);
  if(u.indirect.value)wallReturns(u.reflectance.value,cues);
  if(u.indirect.value&&cues.firePower.value>.0001){
   for(let i=0;i<3;i++)f.addScaledVector(cues.fireLight.value[i],Math.max(0,cues.fireDir.value[i].y))
  }
  quad.material=this.material;
  renderer.setRenderTarget(this.buffer);renderer.render(quad,cam)
 }
 dispose(){this.buffer.dispose();this.material.dispose()}
}
