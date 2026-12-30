import {directLight} from './irradiance.js';
import {lamps,cast} from './bounce.js';
import * as T from 'three';
import {common,cues,nightAir} from './light.js';

// A single radiance probe, taken from the actual façades, above the crossing.
// Not a sky panorama. The public scene and the reflection use the same meshes.
export const probe={value:null};
function expose(scene,renderer,compact){
 const target=new T.WebGLCubeRenderTarget(compact?256:512,{
   colorSpace:T.SRGBColorSpace,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,
   depthBuffer:true
 });
 const cam=new T.CubeCamera(.44,412,target);
 cam.position.set(0,11.78,0);
 const draw=()=>{
  let hidden=[];
  scene.traverse(o=>{
   if(o.isMesh&&o.visible&&(o.userData.streetMirror||o.userData.directOnly||o.material?.userData.channel!==undefined||o.material?.userData.ticker!==undefined)){
    hidden.push(o);o.visible=false
   }
  });
  const saved=probe.value;probe.value=null;
  try{cam.update(renderer,scene)}finally{probe.value=saved;for(let o of hidden)o.visible=true}
 };
 draw();probe.value=target.texture;
 return draw
}
const reflection=`
 ${cast}
 ${directLight}
 varying vec3 surfacePos;
 #if SURFACE==0
 varying float narrow;
 #elif SURFACE==1
 flat varying vec3 facet;
 // Integrate the original soft joint across a projected pixel footprint.
 // Work inside one bay so a distant floor number cannot lose precision.
 float joint(float x,float width){
  float w=clamp(width,.002,1.);
  vec2 u=fract(x+.5)-.5+vec2(-.5,.5)*w;
  vec2 k=floor(u+.5),d=u-k,v=min(abs(d),vec2(.084));
  vec2 t=(v+.003)/.087;
  vec2 f=k*.081007012+sign(d)*(v-.087*t*t*t*(1.-.5*t)+.000003506);
  return clamp((f.y-f.x)/w,0.,1.);
 }
 #endif
 uniform samplerCube facadeMap;uniform float invitation;
 `+common+nightAir+`
 float panelHash(vec2 k){
  vec3 i=fract(k.xyx*vec3(.1031,.1030,.0973));
  i+=dot(i,i.yzx+33.33);return fract((i.x+i.y)*i.z);
 }
 vec3 shade(vec3 world,vec3 base){
   vec3 view=normalize(cameraPosition-world),dx=dFdx(world),dy=dFdy(world);
   #if SURFACE==1
    vec3 normal=gl_FrontFacing?facet:-facet;
   #else
    vec3 normal=normalize(cross(dx,dy));
   #endif
   float incidence=clamp(abs(dot(normal,view)),0.,1.);
   vec3 ray=reflect(-view,normal);
   vec2 tangent=vec2(-normal.z,normal.x);
   float horiz=dot(world.xz,tangent);
   float span=abs(dot(dx.xz,tangent))+abs(dot(dy.xz,tangent));
   vec2 face=vec2(horiz,world.y);
   vec2 bay=vec2(1.393,3.673);
   vec2 cells=floor(face/bay);
   float rand=panelHash(cells);
   float lum=max(base.r,max(base.g,base.b));
   float dist=length(world.xz);
   float diffuse=1.-smoothstep(.09,.58,lum);
   float fade=(1.-smoothstep(54.,126.,dist));
   float low=1.-smoothstep(1.,10.,world.y);
   float vert=1.-abs(normal.y);
   float uneven=sin(horiz*.58-world.y*.27)*.006;
   ray.xz+=(.022*(rand-.5)+uneven)*vec2(.36,1.);
   vec3 virtualPoint=(world-vec3(.0,11.78,.0))*vec3(.236,1.,.236)+ray*56.;
   float facing=pow(1.-incidence,3.);
   vec3 exposure=vec3(.78,.83,.948)+vec3(.316,.197,.121)*low;
   vec3 spill=vec3(.24,.061,.028)*(.6+.4*sin(world.x*.79))*max(.0,-normal.x*.596-normal.z*.802);
   spill+=vec3(.047,.125,.276)*max(.0,-normal.z*.6+normal.x*.76);
   vec3 delta=vec3(5.7,19.3,-30.59)-world;
   float incidenceKey=clamp(dot(normal,normalize(delta))*.76+.201,0.,.97)*min(1.,967./(16.+dot(delta,delta)));
   vec3 glow=screenCast*incidenceKey+flare*(.437+.404*max(.0,normal.y));
   float bottomAO=.51+.49*smoothstep(.0,.59,world.y);
   #if SURFACE==0
    // Ribbed and folded opaque sheet, coloured by the surrounding street.
    vec3 glint=textureCube(facadeMap,virtualPoint,1.61).rgb;
    float patina=.9+.133*rand+.023*sin(71.*horiz)*(1.-smoothstep(.016,.05,span));
    float upward=.79+.25*normal.y+.11*normal.x;
    base*=mix(vec3(1.),(exposure+spill)*upward*patina*bottomAO,diffuse*fade);
    base+=glint*(.017+.111*facing)*diffuse*fade;
    base+=glow*(base*.77+.083)*fade*diffuse;
    base+=vec3(.026,.029,.051)*pow(facing,3.)*fade;
   #elif SURFACE==1 || SURFACE==2 || SURFACE==3
    vec3 glint=textureCube(facadeMap,virtualPoint,SURFACE==1?.3:1.13).rgb;
    float layer=step(.11,rand);
    float turned=panelHash(vec2(floor(face.x/5.63),cells.y));
    float glass=.031+.173*facing+.057*rand;
    glint*=vec3(.79,.961,1.178);
    #if SURFACE==1
     float vertical=1.-.278*joint(horiz/1.41,span/1.41)*fade;
    #else
     float panelDist=abs(fract(face.x/1.41)-.5);
     float vertical=mix(1.,.722,smoothstep(.416,.503,panelDist)*fade);
    #endif
    float windows=1.-smoothstep(.25,.91,turned);
    #if SURFACE==1
     // An independent pattern for high floors avoids a repeating atlas at night.
     float lit=step(.752,turned)*step(.13,rand);
     vec3 office=turned>.858?vec3(1.,.651,.485):vec3(.584,.833,1.);
     vec2 f=fract(face/vec2(5.51,3.673));
     float light=(1.-smoothstep(.05,.155,abs(f.y-.714)))*smoothstep(.016,.23,f.x)*(1.-smoothstep(.81,.988,f.x));
     // Take derivatives before wrapping the floor pattern. A wrapped
     // derivative briefly widens every strip when the camera pans.
     float fw=min(.24,(abs(dx.y)+abs(dy.y))/3.673);
     float band=max(.0025,.5*fw);
     vec2 limits=clamp((vec2(.0215,-.0215)-(f.y-.768)+band)/(2.*band),0.,1.);
     float tube=limits.x-limits.y;
     float fadeIn=clamp((world.y-6.)*.103,0.,1.)*smoothstep(27.,81.,dist);
     float blind=.93+.07*sin(world.y*112.)*(1.-smoothstep(.01,.07,(abs(dx.y)+abs(dy.y))));
     base*=((.71+.27*windows)+.21*rand)*vec3(.74,.827,.993)*vertical;
     base+=lit*(.019+.264*light*light+.198*tube*light)*office*fadeIn*vertical*blind*(.26+.74*rand);
     base+=glint*glass*fade;
    #elif SURFACE==2
     base*=vec3(.94,.865,.84)*(.911+.132*rand)*bottomAO;
     base+=glint*glass*.977;
    #elif SURFACE==3
     base=mix(base*.74,base*vec3(1.135,.92,.76),low);
     base+=glint*glass*.97*vertical;
    #endif
    base+=glow*(base*.47+.09+facing*.19)*fade*diffuse;
   #elif SURFACE==5
    // Low-amplitude LED luma and a passing highlight on commercial screens.
    float local=world.y*.347+world.x*.17+world.z*.233;
    float m=fract(streetTime*.133+local*.062);
    float band=exp(-225.*(m-.51)*(m-.51));
    base=base*(.931+.083*sin(streetTime*1.126+local));
    base+=band*vec3(.086,.121,.194)*(1.-diffuse);
   #elif SURFACE==4
    // Fascia type; retain the colour on white strokes without clipping.
    base*=vec3(.965,.98,.978)*(.922+.064*smoothstep(1.,20.,world.y));
    base+=glow*.042*diffuse*fade;
    base*=1.-invitation*mix(.223,.487,smoothstep(6.,20.,world.y));
   #endif
   float quietness=SURFACE==4?mix(1.,.729,diffuse):mix(.938,.537,diffuse);
   base*=1.-quiet*quietness;
   #if SURFACE!=5
    if(world.y>4.8&&world.y<42.&&world.z<12.){
     vec3 rim=wallLight(world);
     float amount=SURFACE==0?.787:(SURFACE==4?.321:.569);
     base+=rim*amount*(.25+.75*diffuse);
    }
   #endif
   #if SURFACE!=5
    if((power>.001||firePower>.001)&&dist<108.){
     float skyView=smoothstep(.1,37.,world.y);
     float metal=SURFACE==0?1.:SURFACE==4?.176:.65;
     float shine=SURFACE==1||SURFACE==3?.273:.071;
     vec3 light=incident(world,normal,view,.075*metal,shine);
     base+=light*(.336+.66*diffuse)*(.4+.6*fade);
     base+=flare*(.06+.29*skyView+.15*max(0.,normal.y))*metal*(.36+.64*diffuse);
     #if SURFACE==0
      // Rails, mullions and parapets respond more than concrete.
      base+=roofLight(world,normal,view)*(.052+.69*narrow)*(.68+.32*diffuse)*fade;
     #elif SURFACE==1 || SURFACE==3
      base+=roofLight(world,normal,view)*(.076+.16*facing)*(.71+.29*rand)*fade;
     #endif
    }
   #endif
   return streetAir(max(base,vec3(.00047,.00051,.0009)),world);
 }
`;
function bind(m,flag){
 m.fog=false;
 m.customProgramCacheKey=()=> 'shibuya-metal-r4-'+flag;
 m.onBeforeCompile=prog=>{
  Object.assign(prog.uniforms,cues,lamps,{facadeMap:probe});
  prog.vertexShader='varying vec3 surfacePos;\n'+prog.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsurfacePos=position;');
  if(flag===0)prog.vertexShader='attribute float profile;varying float narrow;\n'+prog.vertexShader.replace('surfacePos=position;','surfacePos=position;narrow=profile;');
  if(flag===1)prog.vertexShader='flat varying vec3 facet;\n'+prog.vertexShader.replace('surfacePos=position;','surfacePos=position;facet=normal;');
  if(flag===5){
   const tx=T.ShaderChunk.map_fragment.replace(/vMapUv/g,'livingUV');
   const sign=`
    vec2 livingUV=vMapUv;
    float anchor=smoothstep(.138,.4,livingUV.y)*(1.-smoothstep(.62,.91,livingUV.y));
    livingUV.y+=.021*anchor*sin(livingUV.x*7.17+surfacePos.z*.146+streetTime*.866);
    livingUV.x+=.009*anchor*sin(livingUV.y*4.27+streetTime*.971)*sin(3.14159*livingUV.x);
    `+tx;
   prog.fragmentShader=prog.fragmentShader.replace('#include <map_fragment>',sign)
  }
  prog.fragmentShader='#define SURFACE '+flag+'\n'+reflection+'\n'+prog.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=shade(surfacePos,outgoingLight);\n#include <opaque_fragment>');
 };
 m.needsUpdate=true
}
export function enamel(scene,renderer,compact){
 const draw=expose(scene,renderer,compact),done=new Set();
 scene.traverse(o=>{
  const m=o.material;if(!o.isMesh||!m?.isMeshBasicMaterial||done.has(m)||o.isInstancedMesh)return;
  if(m.userData.surface!==undefined){
   bind(m,m.userData.surface);done.add(m)
  }
 });
 return draw
}
