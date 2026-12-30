import * as T from 'three';
import {cues,beams,streetLamps} from './light.js';
import {probe} from './enamel.js';
import {random,ease,clamp} from './util.js';
import {STILL} from './sequence.js';
export {STILL};

// Integrated speed, in seconds. A raindrop has a single, stable world
// position through the hold. Camera parallax continues independently.
function integral(t,d){
 if(t<=0)return 0;
 if(t>d)return t-d*.5;
 let x=t/d;return d*x*x*x*(1-.5*x)
}
// Only the crowd and water brake to rest. Foreground motion, the switch
// of focus and the panels continue on the score clock during the silence.
export function rainTravel(t){
 return Math.min(0,-integral(STILL-t,.121))+integral(t-27.99,1.46)
}
// Carry the street to the first beat and then through the fireworks on
// the same clock. Summing a frame's end speed adds one step at low FPS.
export function streetTravel(t){
 if(t<28)return rainTravel(t);
 return rainTravel(28)+.164*integral(t-28,1.5)+.836*integral(t-38.41,6.59)
}
export function stopTime(t,origin,base,reduced){
 const wet=cues.held.value=ease((t-STILL+.121)/.121)*(1.-ease((t-27.99)/1.46));
 const seen=ease((t+.719)/.421)*(1.-ease((t-1.29)/1.02));
 cues.fieldScale.value=clamp(Math.tan((origin[4]||50.6)*Math.PI/360)/Math.tan(50.6*Math.PI/360),.19,1.56);
 const rain=rainTravel(t);
 cues.rainTime.value=base+rain-rainTravel(-1.285);
 cues.flight.value=rain;
 cues.macro.value=reduced?0:seen;
 cues.transition.value=reduced?0:ease((t+1.268)/.119)*(1-ease((t-.29)/.49));
 cues.scoreTime.value=t;
 cues.optics.value=clamp(.56+.152*wet+.493*seen+.15*ease((t-28)/1.34)-.382*ease((t-32.)/3.));
 cues.eyeLine.value.set(origin[0],origin[5],origin[1],origin[2]);
 cues.cant.value=clamp(origin[3],-1.29,1.39)
}
export function freeTime(t){
 cues.held.value=cues.macro.value=cues.transition.value=cues.flight.value=0;
 cues.fieldScale.value=1;cues.rainTime.value=t;cues.optics.value=.56;cues.scoreTime.value=-10
}

// The visible cell ends at 11.92 m, each cone reaches at most 7.1 m
// outwards. At most eight of this crossing's 34 bulbs fall within 21 m.
const LAMP_SLOTS=12;
const vertex=`
 ${beams}
 uniform int lampCount;
 uniform vec3 lamps[${LAMP_SLOTS}],colours[${LAMP_SLOTS}];
 uniform vec4 keyEnergy[4],keyPos[4];
 vec3 passingLight(vec3 at,vec3 sight){
  vec3 c=vec3(.304,.388,.521);
  for(int i=0;i<lampCount;i++){
   vec3 toLamp=lamps[i]-at;
   float h=toLamp.y,span=.84+.716*max(0.,h);
   float spot=max(0.,1.-dot(toLamp.xz,toLamp.xz)/(span*span));
   float align=max(0.,dot(toLamp,sight)*inversesqrt(.034+dot(toLamp,toLamp)));
   c+=colours[i]*spot*spot*smoothstep(-.09,.28,h)*(.95+3.06*align*align)/(1.+.054*h*h);
  }
  if(at.y<2.6)c+=vec3(1.07,1.18,1.32)*headlight(at.xz,at.y);
  for(int i=0;i<4;i++){
   vec3 toSign=keyPos[i].xyz-at;
   float r2=dot(toSign,toSign);
   float rim=max(0.,dot(toSign,sight)*inversesqrt(max(r2,.01)));
   c+=keyEnergy[i].rgb*(.13+1.6*rim*rim*rim*rim)*min(2.5,keyPos[i].w/(145.+r2));
  }
  return c;
 }
 attribute vec3 spawn,seed;
 uniform vec2 px;
 uniform float held,rainTime,optics,macro,flight,focusM,transition,scoreTime,cant,fieldScale;
 uniform vec4 eyeLine;
 varying vec2 disc;
 varying vec4 lens,drop;
 varying vec3 ray,litRain;
 void main(){
  bool hero=seed.z>1.,pearl=seed.z==1.,mist=seed.z<0.;
  float size=seed.x,spark=seed.y;
  vec3 p;
  float speed=3.76+size*1.89;
  if(mist)speed=2.77+1.37*size;
  float vis=optics;
  if(hero){
   // Spread the near layer over the cone of the lens at the cut, in metres.
   // This is fixed in the world when the camera then turns or racks focus.
   float yaw=eyeLine.w;
   vec3 side=vec3(cos(yaw),0.,-sin(yaw)),fwd=vec3(-sin(yaw),0.,-cos(yaw));
   vec3 up=vec3(0.,1.,0.);
   vec2 offset=spawn.xy*fieldScale;
   p=eyeLine.xyz+fwd*(spawn.z*cos(cant)-offset.y*sin(cant))+up*(offset.y*cos(cant)+spawn.z*sin(cant))+side*offset.x;
   p.y-=flight*speed;
   p.x+=flight*.36;
   vis*=macro*smoothstep(.0,.816,held);
  }else{
   vec3 cell=pearl?vec3(17.,11.46,17.):vec3(24.,13.4,24.);
   p=spawn*cell+vec3(rainTime*.29,-rainTime*speed,rainTime*.121);
   p+=cell*floor((cameraPosition-p)/cell+.5);
   vis*=1.-smoothstep(9.65,11.92,length(p-cameraPosition));
   vis*=.441+1.267*spark*spark;
   vis*=1.+.418*(1.-held)*smoothstep(.66,1.,spark);
   if(mist)vis*=.51*smoothstep(1.57,3.83,length(p-cameraPosition))*(1.-.61*held);
   if(pearl){
    float t=scoreTime;
    float pulse=.85+.15*cos(2.63*t+582.7*spark);
    float tele=smoothstep(1.46,5.52,projectionMatrix[1][1]);
    vis=held*pulse*(.6+.46*spark)*(.31+.74*tele)*(1.-smoothstep(6.72,8.39,length(p-cameraPosition)));
    vis*=1.-smoothstep(4.83,5.725,abs(p.y-cameraPosition.y));
    vis*=smoothstep(-.44+.166*spark,.24+.47*spark,t)*(1.-smoothstep(24.72,27.91,t));
   }
  }
  vec4 mv=viewMatrix*vec4(p,1.);
  float z=-mv.z;
  if(z<.148||vis<.003||p.y<.057){
   gl_Position=vec4(3.,0.,0.,1.);return;
  }
  vec4 clip=projectionMatrix*mv;
  float k=projectionMatrix[1][1]*.5/z;
  vec2 center=clip.xy/clip.w*.5+.5;
  vec2 bounds=(center-.5)*vec2(1.465,1.);
  // Pull the small highlights away from the eyes, especially on a long lens.
  float fade=mix(1.,smoothstep(.119,.348,length(bounds)),held*(1.-.923*macro));
  if(pearl)fade*=smoothstep(.247,.561,length(bounds))*smoothstep(1.36,3.61,z);
  if(hero)fade*=mix(1.,smoothstep(.193,.443,length(bounds)),smoothstep(.28,.961,scoreTime));
  float physical=hero?fieldScale*(.00283+size*size*.01286):pearl?.006+.032*size*size:.00065+.00225*size*size;
  if(mist)physical*=.51;
  // Start each pearl at a different time. The close beads stay motionless
  // throughout the silence and clear the centre on the first push.
  float arrive=1.-smoothstep(.08,.945,scoreTime);
  if(hero)physical*=1.-arrive*.205;
  if(pearl){
   float birth=smoothstep(-.26+.18*spark,.52+.36*spark,scoreTime);
   physical*=mix(.29,1.33,birth)-.33*smoothstep(1.,2.32,scoreTime);
  }
  float radius=physical*k;
  float coc=clamp(abs(1./max(z,.428)-1./focusM)*.019,0.,.017);
  float bokeh=coc*(.64+.25*held);
  if(hero)bokeh*=mix(.79,1.,smoothstep(.464,.953,scoreTime));
  if(pearl)bokeh*=mix(.49,.764,smoothstep(.68,2.22,scoreTime));
  // A narrow moving streak gathers light along its length. Do not
  // spread the energy of the falling rain across a whole bokeh disc.
  if(!hero&&!pearl)bokeh*=mix(mist?.64:.39,1.,held);
  float r=clamp(max(mix(.873,.601,held)*px.y,radius+bokeh),.00003,.043);
  float lengthY=min(hero?.0034:.036,(1.-held)*speed*k*(.0095+.0044*spark));
  float streak=lengthY/r;
  // Cull only whole offscreen instances, including the full tilted
  // shutter trail. The centre and the bounds agree at all four corners.
  float span=r*(1.012+.048*size+(1.-held)*.113)+lengthY;
  float tilt=(.086+.046*(seed.x-.5))*(1.-held);
  vec2 extent=vec2(r*px.x/px.y+abs(tilt)*span,span);
  if(any(greaterThan(abs(center-.5),.5001+extent))){
   gl_Position=vec4(3.,0.,0.,1.);return;
  }
  vec2 q=position.xy;
  vec2 offset=q*vec2(r,span);
  offset.x*=px.x/px.y;offset.x+=offset.y*tilt;
  clip.xy+=offset*2.*clip.w;
  gl_Position=clip;
  float soft=clamp(bokeh/max(.0001,r),0.,1.);
  float intensity=hero?1.:pearl?.753:min(.77,.193+.49*radius/px.y);
  if(hero)intensity*=1.-.147*arrive;
  if(pearl)intensity*=1.+.26*(1.-smoothstep(1.,2.31,scoreTime));
  intensity*=fade*vis*min(1.,z*1.14+.221);
  intensity*=hero?1.-.641*soft:pearl?1.-.749*soft:1.-.91*soft;
  if(!hero&&!pearl){
   float catchLight=(.52+.93*smoothstep(.34,.97,spark))*smoothstep(.37,1.26,z);
   intensity*=1.+(1.-held)*catchLight*(mist?.34:.73);
  }
  disc=q;
  lens=vec4(center,soft,clamp(streak*.392,0.,1.));
  drop=vec4(intensity,seed.y,hero?1.:pearl?.75:mist?-1.:0.,z);
  ray=p-cameraPosition;
  litRain=vec3(0.);
  if(seed.z<=0.&&held<1.)litRain=passingLight(p,normalize(ray))*(1.-.31*smoothstep(.014,.036,lengthY));
 }`;
const fragment=`
 uniform sampler2D city,depth;
 uniform samplerCube outside;
 uniform vec2 px;
 uniform vec3 screenCast,flare;
 uniform float power,held,firePower,macro,cinema;
 uniform vec4 keyEnergy[4],keyPos[4],fireLight[3];
 uniform vec3 fireDir[3];
 varying vec2 disc;
 varying vec4 lens,drop;
 varying vec3 ray,litRain;
 void main(){
  vec2 uv=gl_FragCoord.xy*px;
  float r2=dot(disc,disc);
  if(r2>=1.||gl_FragCoord.z>textureLod(depth,uv,0.).r+.000002)discard;
  vec2 q=disc;
  float soft=lens.z,lineWeight=lens.w;
  float radius=sqrt(r2);
  vec3 view=normalize(-ray),sx=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
  vec3 sy=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  float z=sqrt(max(.0001,1.-r2));
  vec3 n=normalize(sx*q.x+sy*q.y+view*z);
  vec3 ref=reflect(-view,n);
  vec3 cityLight=vec3(.075,.159,.346);
  vec3 gleam=vec3(0.);
  for(int i=0;i<4;i++){
   vec3 l=normalize(keyPos[i].xyz-cameraPosition-ray);
   float align=max(0.,dot(l,ref));
   gleam+=keyEnergy[i].rgb*(.106+4.22*pow(align,21.));
  }
  if(firePower>.0001)for(int i=0;i<3;i++)
   gleam+=fireLight[i].rgb*(.24+5.64*pow(max(0.,dot(fireDir[i],ref)),11.));
  vec3 cool=vec3(.291,.565,1.);
  vec3 sodium=vec3(1.,.65,.261);
  vec3 key=mix(cool,sodium,smoothstep(.47,.638,drop.y));
  // Keep the suspended beads and the first musical downbeat unchanged.
  if(drop.z<=0.&&held<1.)key=mix(litRain,key,held);
  vec3 sparkle=key*(.23+.37*drop.y)+gleam+screenCast*.39+flare;
  vec3 col;
  float a;
  float rim=exp(-abs(radius-.864)*19.);
  if(drop.z>.5){
   // A water sphere reverses the scene behind it. Refraction samples the
   // current *rendered* city, so even a newly imported photograph is visible.
   vec2 aspect=vec2(px.x/px.y,1.);
   vec2 focus=mix(lens.xy,vec2(.5),.797);
   vec2 lookup=clamp(focus-q*aspect*(.382+.384*r2),vec2(.002),vec2(.998));
   vec3 env=textureCube(outside,ref,1.6).rgb;
   vec3 inside=texture2D(city,lookup).rgb;
   if(cinema>.5){
    // Trace air -> water -> air across a unit sphere. Preserve the city
    // outside the camera frustum via the crossing's cube probe. A narrow
    // colour split is confined to the curved wall of the drop.
    vec3 enter=refract(-view,n,.75019);
    vec3 exitNormal=n-2.*dot(n,enter)*enter;
    vec3 leave=refract(enter,-exitNormal,1.333);
    vec3 local=mat3(viewMatrix)*leave;
    vec2 lensUV=lens.xy+local.xy*aspect*.736/max(.28,-local.z);
    vec2 edgeDist=min(lensUV,1.-lensUV);
    float onscreen=smoothstep(.0,.091,min(edgeDist.x,edgeDist.y))*smoothstep(.09,.29,-local.z);
    vec2 spread=q*aspect*r2*.009;
    vec3 transmitted=texture2D(city,lensUV).rgb;
    transmitted.r=texture2D(city,lensUV+spread).r;
    transmitted.b=texture2D(city,lensUV-spread).b;
    inside=mix(inside,mix(textureCube(outside,leave,.66).rgb,transmitted,onscreen),.63);
    env=mix(env,textureCube(outside,ref,.36).rgb,.71);
   }
   float edge=pow(1.-z,2.28);
   float pin=exp(-175.*dot(q-vec2(-.337,.611),q-vec2(-.337,.611)));
   float glint=exp(-94.*dot(q-vec2(.28,-.708),q-vec2(.28,-.708)));
   float under=.5-.5*q.y;
   // Fine crescent highlights sample opposite light banks. Fresnel colour
   // falls off over the centre, leaving the refracted image transparent.
   vec3 rose=vec3(1.0,.334,.256),aqua=vec3(.169,.63,1.);
   float iridescence=.5+.5*sin(4.1*q.y+3.24*q.x+9.*drop.y+radius*2.883);
   vec3 silk=mix(aqua,rose,iridescence)+.37*screenCast+vec3(.093,.044,.016);
   float arc=pow(max(.0,dot(q,vec2(-.79,.61))),4.)+pow(max(.0,dot(q,vec2(.716,-.698))),6.);
   float lip=exp(-abs(radius-.837)*14.);
   col=mix(inside*1.86+.022*cool,env*1.52+.029*cool,edge*.92);
   col+=gleam*.36+lip*(.33+1.62*arc+.24*under*under)*(silk+.47*gleam);
   // The leading edge picks up the first photograph while focus still
   // rests on the bead. This light comes from the live screen colours.
   if(drop.z>.9)col+=macro*lip*(.18+1.4*arc)*(.19*env+.77*gleam+.28*screenCast);
   col+=pin*vec3(1.54,1.55,1.882)+glint*(.34+.628*under)*sparkle;
   if(cinema>.5){
    float line=exp(-abs(radius-.764-.071*q.y)*55.)*smoothstep(.12,.76,-q.y);
    col+=line*(.108*silk+.326*inside+.051+.089*gleam);
   }
   a=drop.x*(.48+.29*edge+.417*lip+.472*pin+.18*glint)*(1.-smoothstep(.896,1.,radius));
  }else{
   float shine=pow((1.-q.x*.41)*(.68+.24*q.y),2.);
   col=sparkle*(.261+.667*shine+.233*rim+lineWeight*.24);
   a=drop.x*(1.-smoothstep(.18,.97,r2))*(1.-.36*lineWeight);
   if(cinema>.5){
    float core=exp(-37.*q.x*q.x-6.*(q.y+.48)*(q.y+.48));
    col+=core*(.111*key+.376*gleam+.614*flare);
    if(drop.z<0.)a*=smoothstep(.074,.463,max(gleam.r,max(gleam.g,gleam.b))+.11);
   }
  }
  float blade=exp(-r2*3.42);
  col=mix(col,sparkle*(.381+.43*blade+.161*rim),soft*soft);
  a=mix(a,drop.x*(.44+.27*rim+.42*blade)*(1.-smoothstep(.426,.983,r2)),soft);
  if(drop.z==0.&&held<.999){
   float core=exp(-10.*q.x*q.x-2.83*q.y*q.y)*lineWeight*(1.-held);
   col+=core*(.056+.57*key+.29*gleam);
   a+=drop.x*core*.22;
  }
  gl_FragColor=vec4(max(col,vec3(0.)),clamp(a,.0,1.));
 }`;

// A separate water pass can safely read both scene depth and scene colour.
// Premultiplied colour then bypasses the background defocus in Lens.
export class RainPlate{
 constructor(small,lens){
  this.small=small;
  const rnd=random(5772);
  this.buffer=new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:false});
  this.bg=new T.Color();this.scene=new T.Scene();
  const p=new T.PlaneGeometry(2,2),g=new T.InstancedBufferGeometry(),spawn=[],seed=[];
  g.index=p.index;g.setAttribute('position',p.getAttribute('position'));
  for(let i=0;i<(small?7936:14964);i++){
   spawn.push(rnd(),rnd(),rnd());seed.push(rnd(),rnd(),0)
  }
  // A second layer lives in the same rain volume throughout the photo
  // montage. The vertex shader lets it fade in only outside the subject.
  for(let i=0;i<(small?1397:2184);i++){
   spawn.push(rnd(),rnd(),rnd());seed.push(rnd(),rnd(),1)
  }
  const near=[
   [-.157,.038,.616,1.046],[.253,-.085,.771,.72],[-.475,-.124,.858,.561],[.096,.183,.926,.24],
   [-.312,.259,.821,.284],[.614,.293,.967,.639],[-.053,-.217,.739,.26],[.404,.024,.721,.169],
   [-.665,.197,1.002,.273],[.193,.323,.843,.213],[-.347,-.372,.921,.137],[-.24,.095,.77,.16],
   [.447,-.363,1.082,.242],[.79,-.019,1.05,.29],[-.578,-.269,.893,.157]
  ];
  // Keep a few well separated large glints, including on compact phones.
  near.push([-.386,.168,.726,.891],[.322,.203,.648,.844],[-.171,-.202,.782,.84],
    [.069,-.172,.618,.755],[.53,-.171,.855,.963]);
  near.push([.152,.071,.708,1.032],[-.324,-.069,.704,.683],[.033,.166,.679,.461],[.196,-.193,.761,.47],[-.089,.114,.711,.598]);
  const rand=random(8757);
  for(let tries=0;near.length<94&&tries<260;tries++){
   const x=(rand()-.5)*1.682,y=(rand()-.5)*.908;
   if(x*x+y*y<.011||near.some(([a,b,d])=>(x-a/d)**2+(y-b/d)**2<.0044))continue;
   const z=.625+rand()**1.516*.797,r=near.length<34?.484+rand()*.263:.154+rand()*.315;
   near.push([x*z,y*z,z,r])
  }
  near.sort((a,b)=>b[2]-a[2]);
  for(const [x,y,z,r]of near){spawn.push(x,y,z);seed.push(r,rand(),2)}
  g.setAttribute('spawn',new T.InstancedBufferAttribute(new Float32Array(spawn),3));
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seed),3));
  g.instanceCount=spawn.length/3;
  const vecs=()=>({value:new Float32Array(LAMP_SLOTS*3)});
  this.lamps=vecs();this.colours=vecs();this.count={value:0};
  const uniforms={...cues,lamps:this.lamps,colours:this.colours,lampCount:this.count,px:lens.film.uniforms.aspect,focusM:lens.film.uniforms.focusM,
   city:{value:lens.target.texture},depth:{value:lens.target.depthTexture},outside:probe};
  const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms,transparent:true,depthTest:false,depthWrite:false,
   vertexShader:vertex,fragmentShader:fragment}));
  mesh.frustumCulled=false;this.scene.add(mesh)
 }
 detail(enabled){
  if(enabled===!!this.mist)return;
  if(!enabled){
   this.scene.remove(this.mist);this.mist.geometry.dispose();this.mist=null;return
  }
  // Thin droplets only appear in grazing light. A separate draw keeps
  // their depth behind the 77 close-up beads and costs nothing at startup.
  const base=this.scene.children[0],n=this.small?2150:6384,rnd=random(84533);
  const g=new T.InstancedBufferGeometry();
  const p=new T.PlaneGeometry(2,2);
  g.index=p.index;g.setAttribute('position',p.getAttribute('position'));
  const spawn=new Float32Array(n*3),seed=new Float32Array(n*3);
  for(let i=0;i<spawn.length;i++){
   spawn[i]=rnd();seed[i]=i%3===2?-1:rnd()
  }
  g.setAttribute('spawn',new T.InstancedBufferAttribute(spawn,3));
  g.setAttribute('seed',new T.InstancedBufferAttribute(seed,3));
  g.instanceCount=n;
  this.mist=new T.Mesh(g,base.material);this.mist.renderOrder=-1;
  this.mist.frustumCulled=false;this.scene.add(this.mist)
 }
 render(renderer,camera){
  const {x,z}=camera.position;
  let n=0;
  for(const {p,c} of streetLamps){
   if((p[0]-x)**2+(p[2]-z)**2>21*21)continue;
   this.lamps.value.set(p,n*3);
   c.toArray(this.colours.value,n*3);
   if(++n===LAMP_SLOTS)break
  }
  this.count.value=n;
  const alpha=renderer.getClearAlpha();renderer.getClearColor(this.bg);
  renderer.setRenderTarget(this.buffer);renderer.setClearColor(0,0);
  try{renderer.render(this.scene,camera)}finally{renderer.setClearColor(this.bg,alpha)}
 }
}
