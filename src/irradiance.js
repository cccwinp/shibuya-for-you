import * as T from 'three';
import {cues} from './light.js';
import {clamp,ease} from './util.js';

// Integrate only what the wall actually shows. Bright coloured parts of the
// thumbnail contribute more than a neutral border or darkness in the image.
export function photometry(ctx){
 const rgba=ctx.getImageData(0,0,24,18).data,rgb=new Float32Array(24*18*3);
 const linear=x=>x<11?x/3294.:Math.pow((x+14.025)/269.025,2.4);
 for(let i=0;i<432;i++)for(let j=0;j<3;j++)rgb[i*3+j]=linear(rgba[i*4+j]);
 return rgb
}
const area=(t,w,h)=>w*h*t;
const hue=new T.Vector3(),prior=new T.Vector3();
function visible(frame,ratio,progress,fit,ad,opening,out){
 const {grid,eye,aspect}=frame,k=ratio/aspect;
 let w=Math.min(k,1),h=Math.min(1/k,1),x=.5,y=.5;
 if(ad){
  const f=ease(progress),crop=.976-.118*f;
  w*=crop;h*=crop;x+=.047*(f-.48);y-=.021*(f-.48)
 }else{
  const z=frame.campaign?0:k>3.62||k<.29?1:fit;
  w*=1.-.046*progress;h*=1.-.046*progress;
  x=clamp(eye.x,w*.5,1-w*.5)*(1-z)+.5*z;
  y=clamp(eye.y-.061*h,h*.5,1-h*.5)*(1-z)+.5*z;
  w+=z*(Math.max(1,k)-w);h+=z*(Math.max(1,1/k)-h)
 }
 let R=0,G=0,B=0,W=0,lit=0;
 for(let j=0;j<10;j++){
  const v=(j+.5)*.1;
  for(let i=0;i<11;i++){
   const u=(i+.5)/11,X=x+(u-.5)*w,Y=y+(v-.5)*h;
   const col=clamp((24*X-.5),0,22.999),row=clamp(18*(1-Y)-.5,0,16.999);
   const a=col|0,b=row|0,p=(b*24+a)*3;
   const fx=col-a,fy=row-b;
   const xx=(1-fx)*(1-fy),xy=fx*(1-fy),yx=(1-fx)*fy,yy=fx*fy;
   const r=grid[p]*xx+grid[p+3]*xy+grid[p+72]*yx+grid[p+75]*yy;
   const g=grid[p+1]*xx+grid[p+4]*xy+grid[p+73]*yx+grid[p+76]*yy;
   const blue=grid[p+2]*xx+grid[p+5]*xy+grid[p+74]*yx+grid[p+77]*yy;
   const key=.612+.52*(1-v),weight=key*(.557+1.24*(Math.max(r,g,blue)-Math.min(r,g,blue)));
   W+=weight;
   if(v<1-opening)continue;
   const mask=X<0||X>1||Y<0||Y>1?.185:1;
   const a0=weight*mask;
   R+=r*a0;G+=g*a0;B+=blue*a0;lit+=key*mask
  }
 }
 if(W<1e-6||lit<1e-6)return out.setScalar(0);
 R/=W;G/=W;B/=W;
 const Y=.233*R+.695*G+.072*B,blend=ad?1.34:2.083;
 const channel=x=>Math.max(.152*Y,x*blend+Y*(1-blend));
 return out.set(channel(R),channel(G)*1.026,channel(B)*1.123)
}
// Held shots light many signs for several seconds. The integral only changes
// with the source or crop, while each cabinet still reacts to light every frame.
const integrals=new WeakMap();
function readWall(m,frame,out,ad){
 const u=m.uniforms,opening=u.opening.value,ratio=u.ratio.value,fit=u.keepFull.value;
 // An uncropped image has constant UV coverage even while its neighbours
 // are pushing in. Cache that exact integral from the first fully lit frame.
 const age=fit===1&&!ad?1:u.progress.value;
 if(ad||opening<1||age<.94)return visible(frame,ratio,age,fit,ad,opening,out);
 let last=integrals.get(m);
 if(!last){last={light:new T.Vector3()};integrals.set(m,last)}
 if(last.grid!==frame.grid||last.eye!==frame.eye||last.age!==age||last.fit!==fit||last.ratio!==ratio){
  last.grid=frame.grid;last.eye=frame.eye;last.age=age;last.fit=fit;last.ratio=ratio;
  visible(frame,ratio,age,fit,false,opening,last.light)
 }
 return out.copy(last.light)
}
// The west arc, crossing bookshop, QFRONT and MAGNET each light the crowd
// from a different direction. Merge co-located screens by projected area,
// brightness and current crossfade. Only four lobes need shading on mobile.
const bank=[2,1,1,1,0,0,0,3,3,1,3,1,3,3,2,2,1,1,1,2,3,0,0,0];
const groups=Array.from({length:4},()=>({w:0,xyz:new T.Vector3(),tint:new T.Vector3(),area:0}));
export function updateWallLight(panels){
 for(let g of groups){g.w=g.area=0;g.xyz.setScalar(0);g.tint.setScalar(0)}
 for(let m of panels.panels){
  if(!m.visible)continue;
  const id=m.userData.channel,site=panels.sites[id],u=m.uniforms;
  const gain=u.drive.value,ad=u.ad.value>.5;
  if(gain<.0001)continue;
  const frame=m.userData.right;if(!frame)continue;
  const glow=panels.gift?.invitation||0;
  if(u.ad.value>2.5)hue.set(.47,.259,.156);
  else if(u.ad.value>1.5)hue.set(.137,.302,.53);else readWall(m,frame,hue,ad);
  // The amber address is a small second emitter under the QFRONT ad.
  // Its energy belongs to this bank only. The shader handles shadows
  // and falloff on the wet crossing, coats, hair and umbrella ribs.
  if(glow&&ad&&(id===0||id===1)){
   const n=glow*(id===0?.269:.186);
   hue.x+=n;hue.y+=n*.497;hue.z+=n*.12
  }
  if(!ad&&u.blend.value<.999&&m.userData.left)hue.lerp(visible(m.userData.left,u.ratio.value,u.priorProgress?.value??u.progress.value,u.priorFit?.value??u.keepFull.value,false,u.opening.value,prior),1-u.blend.value);
  const group=groups[bank[id]],{pos:[x,y,z],yaw,w,h}=site;
  const r2=x*x+(y-1)**2+z*z,d=Math.sqrt(r2);
  let front=clamp((-x*Math.sin(yaw)-z*Math.cos(yaw))/d);
  const solid=area(.058+.942*front,w,h)/(r2+80);
  // The ads play in a brighter city. Let dark adaptation open only during the cut.
  const flux=solid*gain*(ad?.29:(id===9||id===11?1.84:id===4||id===5?1.237:1.));
  const weight=flux*(hue.x*.242+hue.y*.65+hue.z*.108);
  group.w+=weight;group.tint.addScaledVector(hue,flux);
  group.xyz.x+=x*weight;group.xyz.y+=(y+h*.32*(1-u.opening.value))*weight;group.xyz.z+=z*weight;
  group.area+=weight*Math.min(.41,.535*Math.sqrt(w*h)/d)
 }
 let total=0;
 for(let i=0;i<4;i++){
  const g=groups[i],pos=cues.keyPos.value[i],out=cues.keyEnergy.value[i];
  if(g.w<.000001){out.set(0,0,0,.177);continue}
  const L=g.xyz.multiplyScalar(1/g.w);
  pos.set(L.x,L.y,L.z,L.lengthSq()+145);
  const c=g.tint,peak=Math.max(c.x,c.y,c.z);
  const s=11.35/(1+17.3*peak);
  total+=g.w*s;
  out.set(s*c.x,s*c.y,s*c.z,g.area/g.w)
 }
 // Prevent the many small signs at full chorus from clipping the white stripes.
 const atten=1/(1+.621*Math.max(0,total-.24));
 for(let q of cues.keyEnergy.value){q.x*=atten;q.y*=atten;q.z*=atten}
 cues.power.value=Math.min(1,total*3.74)
}

export const directLight=`
 uniform vec4 keyPos[4],keyEnergy[4];
 uniform vec4 fireLight[3];
 uniform vec3 fireDir[3];
 uniform vec3 fireFlash[3];
 uniform float power,held,firePower;
 vec3 reach(vec3 p,int i,out vec3 l){
  vec3 q=keyPos[i].xyz-p;
  float r=max(dot(q,q),2.);
  l=q*inversesqrt(r);
  return keyEnergy[i].rgb*min(2.976,keyPos[i].w/(r+145.));
 }
 // A reflected rectangular emitter softened by the surface roughness.
 float highlight(vec3 r,vec3 l,float width,float rough){
  float diff=1.-max(0.,dot(l,r));
  float span=width*width*.55;
  return 1.-smoothstep(span*.33,span+rough,diff);
 }
 // Short flashes on exposed upper storeys. A folded lip on a rail
 // sees the sky even when the wall below it faces away from the shell.
 vec3 roofLight(vec3 p,vec3 n,vec3 view){
  if(firePower<.0001||p.y<11.)return vec3(0.);
  float high=smoothstep(11.,40.,p.y);
  vec3 value=vec3(0.);
  for(int i=0;i<3;i++){
   vec3 l=normalize(183.*fireDir[i]-p);
   float bevel=max(0.,dot(n,l)+.57*l.y);
   float alignment=max(0.,dot(-view,fireDir[i]));
   float fringe=alignment*alignment;fringe*=fringe*fringe;
   value+=fireFlash[i]*(.095+.445*bevel+.59*fringe);
  }
  return high*value;
 }
 vec3 incident(vec3 p,vec3 n,vec3 v,float mat,float polish){
  vec3 l,light=vec3(0.),r=reflect(-v,n);
  if(power>.0001){
   for(int i=0;i<4;i++){
    vec3 c=reach(p,i,l);
    float lamp=max(.0,dot(n,l));
    light+=c*(mat*(.044+.916*lamp)+polish*highlight(r,l,keyEnergy[i].w,.061)*smoothstep(-.1,.21,lamp));
   }
  }
  if(firePower>.0001){
   for(int i=0;i<3;i++){
    l=fireDir[i];
    float upper=max(0.,dot(n,l));
    light+=fireLight[i].rgb*(mat*(.121+1.33*upper)+polish*highlight(r,l,.177,.083));
   }
  }
  return light;
 }
`
