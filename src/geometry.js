import {cues} from './light.js';
import * as T from 'three';
import {TAU} from './util.js';

// Store all static faces sharing a material in one indexed buffer. Local front is +Z.
export function pivot(x=0,z=0,yaw=0){
 let c=Math.cos(yaw),s=Math.sin(yaw);
 return {yaw,p:(u,y,v=0)=>[x+c*u+s*v,y,z-s*u+c*v],
   at(u,v=0,a=0){const [X,,Z]=this.p(u,0,v);return pivot(X,Z,yaw+a)}}
}
export const center=pivot();
const vec=a=>new T.Vector3(...a);
const tones=new Map();
function tint(col){
 if(col.isColor)return col;
 if(!tones.has(col))tones.set(col,new T.Color(col));
 return tones.get(col)
}
export class Batch{
 constructor(scene){this.scene=scene;this.tables=new Map();this.lights=[];this.materials={};this.solid=this.use(null)}
 shader(options){
  let m=new T.ShaderMaterial({side:T.DoubleSide,...options});
  this.tables.set(m,{pos:[],uv:[],col:[],idx:[]});return m
 }
 use(map,opts={}){
  let m=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,...opts});
  this.tables.set(m,{pos:[],uv:[],col:[],idx:[]});return m
 }
 quad(a,b,c,d,col='#ffffff',mat=this.solid,uv=[0,0,1,1]){
  const t=this.tables.get(mat),i=t.pos.length/3,[u,v,s,r]=uv;
  t.pos.push(...a,...b,...c,...d);t.idx.push(i,i+1,i+2,i,i+2,i+3);
  t.uv.push(u,v,s,v,s,r,u,r);
  let color=tint(col);for(let j=0;j<4;j++)t.col.push(color.r,color.g,color.b);
 }
 face(f,x,y,z,w,h,col,mat,uv){
  this.quad(f.p(x-w/2,y-h/2,z),f.p(x+w/2,y-h/2,z),f.p(x+w/2,y+h/2,z),f.p(x-w/2,y+h/2,z),col,mat,uv);
 }
 box(f,x,y,z,w,h,d,col='#252343',top=null){
  const [a,b,l,u,n,k]=[x-w/2,x+w/2,y-h/2,y+h/2,z+d/2,z-d/2];
  const c=tint(col),dark=c.clone().multiplyScalar(.53),light=top||c.clone().multiplyScalar(1.4);
  this.face(f,x,y,n,w,h,c);this.face(f,x,y,k,w,h,dark);
  for(let q of [a,b])this.quad(f.p(q,l,k),f.p(q,l,n),f.p(q,u,n),f.p(q,u,k),dark);
  this.quad(f.p(a,u,k),f.p(b,u,k),f.p(b,u,n),f.p(a,u,n),light);
  this.quad(f.p(a,l,k),f.p(a,l,n),f.p(b,l,n),f.p(b,l,k),dark)
 }
 bar(a,b,width,col,sides=5){
  const v=vec(b).sub(vec(a)).normalize(),x=v.clone().cross(Math.abs(v.y)>.92?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize(),z=x.clone().cross(v);
  const offset=j=>x.clone().multiplyScalar(Math.cos(j*TAU/sides)*width).addScaledVector(z,Math.sin(j*TAU/sides)*width);
  let c=tint(col);
  for(let j=0;j<sides;j++){
   let u=offset(j),r=offset(j+1);
   this.quad(vec(a).add(u).toArray(),vec(b).add(u).toArray(),vec(b).add(r).toArray(),vec(a).add(r).toArray(),c.clone().multiplyScalar(.82+.28*Math.cos(j*TAU/sides)))
  }
 }
 arc(f,r,theta,y,h,col,mat,uv=[0,0,1,1],n=48){
  for(let i=0;i<n;i++){
   let a=(i/n-.5)*theta,b=((i+1)/n-.5)*theta;
   const p=(k,l)=>f.p(r*Math.sin(k),y+l*h*.5,r*Math.cos(k));
   this.quad(p(a,-1),p(b,-1),p(b,1),p(a,1),col,mat,[uv[0]+i/n*(uv[2]-uv[0]),uv[1],uv[0]+(i+1)/n*(uv[2]-uv[0]),uv[3]])
  }
 }
 glow(position,color,r=.7,strength=.5,star=0){
  const c=tint(color);this.lights.push({position,r,strength,star,c})
 }
 finish(){
  for(let [m,t] of this.tables){
   if(!t.idx.length)continue;
   let g=new T.BufferGeometry();
   for(let [k,a,w] of [['position',t.pos,3],['uv',t.uv,2],['color',t.col,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,w));
   if(m.userData.surface===0){
    // Quads are emitted with four independent vertices. Classify once
    // in metres so the same steel catches light at every pixel density.
    const profile=new Uint8Array(t.pos.length/3),p=t.pos;
    for(let i=0;i<p.length;i+=12){
     if(Math.max(p[i+1],p[i+4],p[i+7],p[i+10])<=11)continue;
     const w=Math.hypot(p[i]-p[i+3],p[i+1]-p[i+4],p[i+2]-p[i+5]);
     const h=Math.hypot(p[i]-p[i+9],p[i+1]-p[i+10],p[i+2]-p[i+11]);
     const scale=Math.max(0,Math.min(1,(.54-Math.min(w,h))/.42));
     profile.fill(Math.round(255*scale),i/3,i/3+4);
    }
    g.setAttribute('profile',new T.Uint8BufferAttribute(profile,1,true));
   }
   g.setIndex(t.idx);
   // The office quads do not share vertices across corners. Preserve
   // their world-space normals even for a one-pixel strip of a tower.
   if(m.userData.surface===1)g.computeVertexNormals();
   let mesh=new T.Mesh(g,m);mesh.matrixAutoUpdate=false;
   if(m.userData.cinemaOnly)mesh.layers.set(4);
   this.scene.add(mesh)
  }
  this.tables.clear();
  const arr=this.lights;
  if(!arr.length)return;
  let g=new T.BufferGeometry(),p=[],u=[],cols=[],param=[],idx=[];
  arr.forEach(({position,c,r,strength,star},j)=>{
   for(let i=0;i<4;i++){p.push(...position);cols.push(c.r,c.g,c.b);param.push(r,strength,star);u.push(i===0||i===3?-1:1,i<2?-1:1)}
   let k=j*4;idx.push(k,k+1,k+2,k,k+2,k+3);
  });
  for(let [k,a,w] of [['position',p,3],['tint',cols,3],['uv',u,2],['param',param,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,w));
  g.setIndex(idx);
  let mat=new T.ShaderMaterial({uniforms:{quiet:cues.quiet},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`attribute vec3 tint,param;varying vec3 hue;varying vec2 st;varying vec2 k;
   void main(){st=uv;hue=tint;k=param.yz;vec4 q=vec4(position,1.);
  #ifdef USE_INSTANCING
  q=instanceMatrix*q;
  #endif
  vec4 p=modelViewMatrix*q;p.xy+=uv*param.x;p.z+=min(.11,param.x*.2);gl_Position=projectionMatrix*p;}`,
   fragmentShader:`uniform float quiet;varying vec3 hue;varying vec2 st;varying vec2 k;
   void main(){vec2 a=abs(st);float r=length(a);float glow=pow(max(0.,1.-r),3.0)*.9+exp(-r*17.)*1.3;
   float ray=exp(-min(a.x,a.y)*70.)*pow(max(0.,1.-r),2.)*k.y;
   gl_FragColor=vec4(hue*(1.-.911*quiet),mix(1.,0.,smoothstep(.88,1.,r))*min((glow+ray)*k.x,1.));
   #include <colorspace_fragment>
   }`});
  const mesh=new T.Mesh(g,mat);mesh.renderOrder=5;this.scene.add(mesh)
 }
}
