import * as T from 'three';
import {random} from './util.js';

// Longer-burning stars of the same shells. A ribbon traces the actual path of
// a star back in time under drag, gravity and wind. Render behind the roofs.
const vertexShader=`
 attribute vec4 start,velocity,properties,tint;
 uniform float moment;
 uniform vec2 resolution;
 varying float side,along,varnish;
 varying vec3 light;
 vec3 path(float t){
  float drag=properties.x;
  float travelled=(1.-exp(-drag*t))/drag;
  vec3 p=start.xyz+velocity.xyz*travelled;
  p.y-=(t-travelled)*properties.y;
  p.x+=(t-travelled)*(1.71+1.53*properties.z);
  return p;
 }
 void main(){
  float age=moment-start.w;
  if(age<0.||age>velocity.w+.8){
   gl_Position=vec4(2.,2.,2.,1.);
   return;
  }
  float tail=position.y;
  float seconds=age-min(age*.936,properties.w)*tail;
  vec4 p=projectionMatrix*viewMatrix*vec4(path(seconds),1.);
  vec4 q=projectionMatrix*viewMatrix*vec4(path(seconds+.032),1.);
  vec2 dir=resolution*(q.xy/q.w-p.xy/p.w);
  vec2 across=length(dir)<.0001?vec2(0.,1.):normalize(vec2(-dir.y,dir.x));
  float hot=smoothstep(.071,.31,age)*(1.-smoothstep(velocity.w*.613,velocity.w+.33,age));
  float width=mix(2.46,1.52,tail)*(1.25+properties.z*.42)*min(1.31,224./max(20.,p.w));
  width*=max(.65,resolution.y/910.);
  p.xy+=across*position.x*width/resolution*p.w*2.;
  gl_Position=p;
  side=position.x;along=tail;
  varnish=.72+.28*sin(seconds*69.+properties.z*667.);
  vec3 rgb=mix(tint.rgb,vec3(1.,.869,.621),.38*exp(-tail*9.));
  light=rgb*tint.w*hot*mix(1.,.51,smoothstep(.71,2.317,age));
 }`;
const fragmentShader=`
 varying float side,along,varnish;
 varying vec3 light;
 void main(){
  float r=side*side;
  // MSAA can cover a very thin tip without covering the pixel centre.
  // The interpolated distance then falls outside the physical ribbon.
  // Bound it before the exponential so a single sample cannot overflow
  // the HDR target and propagate through every level of the glow.
  float u=clamp(along,0.,1.);
  float tip=exp(-u*22.);
  float line=exp(-r*32.)*.72+exp(-r*5.)*.17+exp(-r*3.)*.084;
  float shadow=pow(1.-u,1.8)*mix(.59,1.,clamp(varnish,0.,1.));
  gl_FragColor=vec4(light*line*shadow*(.536+tip*.936),1.);
 }`;
const inks={
 kamuroGold:[1.,.335,.041],pearl:[1.,.115,.087],titaniumWhite:[.97,.819,.572],blueHour:[.26,.652,1.]
};
export function ribbons(group,shells,compact){
 const geo=new T.InstancedBufferGeometry(),rand=random(62728),nodes=compact?12:20;
 const index=[],verts=[];
 for(let i=0;i<=nodes;i++){
  verts.push(-1,i/nodes,0,1,i/nodes,0);
  if(i<nodes)index.push(2*i,2*i+1,2*i+2,2*i+1,2*i+2,2*i+3)
 }
 geo.setIndex(index);geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 const start=[],velocity=[],properties=[],tint=[];
 for(let {x,y,z,time,flight,kind,size,palette,distant} of shells){
  const falling=kind==='kamuroWillow';
  const count=Math.floor((distant?36:falling?129:82)*(compact?.53:1));
  for(let i=0;i<count;i++){
   const v=rand()*1.986-.993,h=Math.sqrt(1-v*v),a=rand()*Math.PI*2;
   const speed=size*(falling?31+rand()*13:36+rand()*18);
   const seconds=(falling?2.91:1.71)*(.856+.486*rand());
   start.push(x,y,z,time+flight+rand()*.128);
   velocity.push(speed*h*Math.cos(a),speed*v+4.31,speed*h*Math.sin(a),seconds);
   properties.push((falling?.983:1.27)+rand()*.34,falling?15.881:9.62,rand(),(falling?1.55:.894)+rand()*.489);
   const energy=(distant?.45:.61)*(.62+.617*rand())*(compact?1.273:1);
   tint.push(...inks[palette],energy)
  }
 }
 for(const [k,a]of Object.entries({start,velocity,properties,tint}))geo.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(a),4));
 geo.instanceCount=start.length/4;
 const uniforms={moment:{value:0},resolution:{value:new T.Vector2(1280,720)}};
 const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide});
 material.forceSinglePass=true;
 const mesh=new T.Mesh(geo,material);mesh.renderOrder=9;mesh.frustumCulled=false;group.add(mesh);return uniforms
}