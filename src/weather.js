import {FootWater} from './puddles.js';
import {directLight} from './irradiance.js';
import {GroundShadows} from './shadows.js';
import {cues,nightSky,beams,common,nightAir} from './light.js';
import * as T from 'three';
import {random,tex} from './util.js';
import {roadMap} from './land.js';
import {lineUniforms,weathering} from './seal.js';

export function evening(scene){
 const m=new T.ShaderMaterial({
  depthWrite:false,side:T.BackSide,
  vertexShader:`varying vec3 dir;
   void main(){dir=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
  uniforms:{...cues,strata:{value:speckle()}},fragmentShader:nightSky});
 const dome=new T.Mesh(new T.SphereGeometry(205,48,29),m);
 // Clip at the far plane and draw last among opaque geometry. Existing
 // depth rejects the expensive clouds behind a building, even in mirrors.
 dome.renderOrder=7;dome.frustumCulled=false;scene.add(dome)
}
function speckle(){
 let a=new Uint8Array(256*256*4),rng=random(101);
 for(let i=0;i<a.length;i++)a[i]=rng()*256;
 const n=new T.DataTexture(a,256,256);n.minFilter=T.LinearMipmapLinearFilter;n.magFilter=T.LinearFilter;n.wrapS=n.wrapT=T.RepeatWrapping;n.generateMipmaps=true;n.needsUpdate=true;return n
}
const asphalt=`uniform sampler2D road,centre,stones,wear,speckles,reflection,horizon;
 uniform sampler2D footField;uniform vec3 footTile;
 uniform vec2 size;uniform float guardBand;uniform vec4 zebra[6],limits[6];
 ${common}
 ${nightAir}
 ${directLight}
 uniform sampler2D peopleShade;uniform float rainTime,invitation,cinema,mirrorLod;
${beams}
 varying vec2 p;
 flat varying vec2 focal;
 const mat2 stoneAxes=mat2(.697,.717,-.717,.697);
 const mat2 detailAxes=mat2(-.837,.547,.547,.837);
 float sat(float x){return clamp(x,0.,1.);}
 float noise(vec2 x){return texture2D(speckles,x/256.).b;}
 float lineField(vec2 point,float edge){
  float a=0.;
  vec2 px=dFdx(point),py=dFdy(point);
  // A whole zebra cannot contribute beyond the footprint plus edge wear.
  // Take derivatives before the divergent branch, then rotate them into
  // the lane axes. All covered stripes retain both directional widths.
  float reach=.002+.531*sqrt(dot(px,px)+dot(py,py))+abs(edge);
  for(int k=0;k<6;k++){
   vec2 v=point-zebra[k].xy;
   float x=dot(v,zebra[k].zw);
   float y=dot(v,vec2(-zebra[k].w,zebra[k].z));
   vec4 l=limits[k];
   vec2 ext=abs(vec2(x,y))-l.xy;
   if(max(ext.x,ext.y)>reach)continue;
   float t=(x+l.x)/l.z, id=floor(t);
   float r=fract(sin((id+74.)*173.35+l.w)*128.391);
   float e=abs(fract(t)-.5)-.251+(r-.5)*.014;
   vec2 axis=zebra[k].zw;
   mat2 turn=mat2(axis.x,-axis.y,axis.y,axis.x);
   vec2 ux=turn*px,uy=turn*py;
   vec2 aa=max(vec2(.002),sqrt(ux*ux+uy*uy)*.53);
   float edgeMask=1.-smoothstep(-aa.y,aa.y,ext.y+edge);
   float mean=1.-smoothstep(-aa.x,aa.x,max(e*l.z,ext.x)+edge);
   float broad=.51*(1.-smoothstep(-aa.x,aa.x,ext.x));
   a=max(a,edgeMask*mix(mean,broad,smoothstep(.21,.69,aa.x))*(.894+.103*r));
  }return a;
 }
 vec3 lamp(vec2 at,vec3 tone){
   vec2 v=p-at;float q=dot(v,v);return tone*(1./(1.+q*.057));
 }
 // Each drop has a fixed address in metres and an independent birth time.
 // Shafts of reflected light bend with the *slope* of each small wave.
 // The first crest and the weaker return travel on the same city clock.
 vec3 impact(vec2 cell,float rate,float footprint){
   vec4 seed=textureLod(speckles,(floor(cell)+.5)/256.,0.);
   vec2 v=fract(cell)-(.267+.466*seed.xy);
   float age=fract(rainTime*rate+seed.z*13.);
   float r=length(v),width=.012+footprint;
   float x=r-(.013+.335*age);
   float env=smoothstep(.0,.046,age)*(1.-smoothstep(.102,.735,age));
   env*=smoothstep(.185,.767,seed.w)*(1.-smoothstep(.212,.265,r));
   float lead=exp(-abs(x)/width);
   float back=exp(-abs(x+.055)/(1.31*width));
   float arc=(lead-.61*back)*env;
   return vec3(arc*v/max(.004,r),lead*env);
 }
 void main(){
  vec2 offset=p-cameraPosition.xz;
  float d=length(offset);
  float local=1.-smoothstep(30.,33.8,max(abs(p.x),abs(p.y)));
  vec2 meter=p*vec2(1.,-1.);
  vec4 tileMap=mix(texture2D(road,meter/204.+.5),texture2D(centre,meter/68.+.5),local);
  if(tileMap.a<.49)discard;
  vec3 chart=tileMap.rgb;
  float walk=chart.r;
  vec3 mask=mix(vec3(.495,.35,.15),texture2D(wear,meter/68.+.5).rgb,local);
  vec2 st=stoneAxes*p;
  vec3 grain=texture2D(stones,st/3.22).rgb-.5;
  vec3 attr=texture2D(stones,detailAxes*p/5.73).rgb-.5;
  vec3 macro=texture2D(stones,st/27.3).rgb-.5;
  float large=noise(p*.163)-.5;
  float ripples=noise(st*vec2(2.7,7.1))-.5;
  float medium=noise(p*1.04)-.5;
  float relief=grain.b+.337*attr.b+.17*macro.b;
  float pits=texture2D(stones,p*.72+attr.rg*.064).b-.5;
  float glaze=smoothstep(.08,.57,mask.b);
  // A wet aggregate and the free surface in a depression respond differently.
  // Warp the retention survey in metres before finding the waterline. The
  // larger slopes separate low spots, the small ones fracture their margins.
  vec2 bend=texture2D(speckles,(st*1.743+.73)/256.).rg-.5;
  vec2 vein=texture2D(speckles,(p*vec2(6.5,9.73)+bend*.81)/256.).rg-.5;
  vec2 drift=bend*.374+vein*.135+grain.rg*.101+attr.rg*.091;
  float bed=mix(.313,texture2D(wear,(meter+drift*vec2(1.,-1.))/68.+.5).g,local);
  float bank=.095*large+.092*medium+.103*ripples+.138*vein.x-.211*relief-.085*pits;
  float depth=bed+bank+.018*glaze-.035*grain.r-.038*macro.b;
  // The porous film darkens the aggregate over a much larger area, but its
  // reflection is broad. The centre of a rut holds a smaller, clear pool.
  float damp=.145+.834*smoothstep(.198,.717,.54*depth+.46*mask.g+.054*medium-.05*relief+.041*glaze);
  vec2 dx=p-vec2(-4.937,1.958);
  vec2 track=mat2(.966,.258,-.258,.966)*dx;
  // Open a broken edge into the wheel ruts. Keep the still centre in
  // the path of the low camera and let the shallows reveal the paint.
  float grade=length(track*vec2(1.098,.84));
  float bankWear=smoothstep(.413,.776,grade)*(.202*attr.b+.266*bend.y+.251*medium-.17*glaze);
  float gap=grade+.28*medium+.138*ripples+.138*large+.261*relief+.147*vein.y+bankWear;
  depth=max(depth,.789-.968*max(0.,gap-.581)+.088*vein.x-.092*pits);
  float basin=1.-smoothstep(.69,.872,gap);
  float pool=max(basin,smoothstep(.456,.701,depth))*(1.-walk);
  float sheet=max(basin,smoothstep(.651,.782,depth))*(1.-walk);
  damp=max(damp,pool);
  float edge=(grain.g+.64*attr.r)*.038+.024*macro.b+.013*ripples;
  float grit=abs(relief)*.051+.009*large+.036*pits;
  float chips=lineField(p,edge+grit+(mask.b-.4)*.014);
  float coating=max(chips*local,chart.g);
  // A thinner painted layer on the roll of a wheel. Pits break into
  // islands instead of a uniform layer of black speckles over the stripes.
  float wearPatch=noise(st*vec2(4.7,7.3)+attr.rg*.268)-.5;
  float exposed=smoothstep(-.12,.32,.21*medium+.43*wearPatch+.72*macro.b+.37*mask.b);
  float erosion=smoothstep(-.371,-.197,.74*relief+.34*pits+.164*attr.b-.347*exposed-.225*sat((.384-mask.r)*3.));
  // Solid chalk across the middle of a stripe, chipped on the
  // polished wheel paths. Keep the aggregate scale under the paint.
  float stripped=smoothstep(.095,.84,mask.b+.28*wearPatch+.32*macro.b-.12*large);
  float paint=coating*mix(mix(.759,.254,stripped),1.,erosion)*smoothstep(.081,.338,mask.r);
  float seam=smoothstep(.17,.442,mask.r);
  vec2 grid=mat2(.79,.61,-.61,.79)*p*vec2(3.32,5.17);
  vec2 tilePx=max(fwidth(grid),vec2(.065));
  grid.x+=.5*mod(floor(grid.y),2.);
  vec2 border=abs(fract(grid+.5)-.5);
  vec2 hi=clamp((.0425-border)/tilePx+.5,0.,1.);
  vec2 lo=clamp((-.0425-border)/tilePx+.5,0.,1.);
  vec2 joint=mix(hi-lo,vec2(.085),smoothstep(.39,.91,tilePx));
  float grout=max(joint.x,joint.y)*(1.-smoothstep(6.,24.,d));
  // The seed is a property of each stone. A wrapped derivative at its
  // edge must not alter the colour and surface slope of the whole tile.
  float tile=textureLod(speckles,floor(grid)/256.,0.).b;
  tile=mix(tile,.5,smoothstep(.32,.92,max(tilePx.x,tilePx.y)));
  vec3 poolLight=lamp(vec2(-7.6,-19.3),vec3(.616,.755,1.))+lamp(vec2(9.21,-18.44),vec3(.96,.771,.56))+
    lamp(vec2(-6.52,17.76),vec3(.59,.73,.97))+lamp(vec2(8.72,18.8),vec3(1.,.815,.653))+
    lamp(vec2(20.67,3.95),vec3(.96,.793,.644))+lamp(vec2(17.43,-6.9),vec3(.63,.817,.93))+
    lamp(vec2(-26.85,-17.56),vec3(.99,.756,.51))+lamp(vec2(-27.86,-4.2),vec3(.68,.841,1.));
  // Diffuse sky, attenuated by the surrounding roofs and distinct
  // from the sharp reflections. The broad lobe also reaches dark gaps.
  float openSky=mix(.39,texture2D(horizon,p/96.+.5).r,1.-smoothstep(40.,48.,max(abs(p.x),abs(p.y))));
  vec3 diffuse=vec3(.481,.496,.554)*(.75+openSky*.814)+poolLight*.885+
    vec3(.074,.02,.016)*smoothstep(-2.,18.,-p.x);
  float car=headlight(p);
  diffuse+=vec3(1.13,1.04,.89)*car*.872+flare*vec3(.8,.735,.68);
  diffuse+=screenCast*vec3(.196,.19,.186)*(.37+sat(.45-.021*p.y));
  float stone=.159+.031*large+.026*medium+.053*macro.b+.252*relief+.048*grain.r+.117*pits;
  float density=(.57+.86*mask.r)*(.915+.07*seam);
  vec3 dry=vec3(stone)*diffuse*density*(1.-.266*damp)*(1.-.323*pool);
  dry*=1.-.065*mask.b;
  vec3 chalk=diffuse*vec3(.49,.468,.462)*(.992+.173*relief+.039*large+.066*medium+.088*macro.b-.156*mask.b)*(.946+.054*seam);
  vec3 asphalt=mix(dry,chalk,paint*(1.-.172*pool));
  vec3 sidewalk=diffuse*vec3(.237,.219,.217)*(.85+.285*tile-.37*grout+.19*relief);
  vec3 pigment=mix(asphalt,sidewalk,walk);
  pigment=mix(pigment,vec3(.77,.527,.239)*diffuse*(.9+relief*.33),chart.b*.801);
  // The brightest lobe is limited to depressions, with distance-dependent
  // Fresnel and a rough, streaked lower lobe on the exposed road surface.
  vec2 uv=gl_FragCoord.xy/size;uv.y=1.-uv.y;
  // Tangent-space gradients rotate back to the XZ axes of the street.
  // The same world slope steers the mirror ray and the key-light lobe.
  vec2 bump=(grain.rg+.21*macro.rg)*stoneAxes+.55*attr.rg*detailAxes;
  // Two different scales of disturbance. Submerged road paint can remain
  // legible under a reflected shop sign; the rough lobe is elongated.
  // Roughness never reaches zero. A light skin of capillary texture
  // breaks up even a full pool where the road has a slight crossfall.
  float crinkle=smoothstep(-.227,.223,wearPatch*.472+.308*attr.b+.607*macro.b-.394*ripples-.211*medium);
  float skim=pool*(1.-.172*paint)*(1.-(.053+.501*crinkle*crinkle)*(1.-basin));
  // Some pockets flood the old white paint. The stones at their edges
  // still divide the optical surface into small glints.
  skim=mix(skim,.971-.072*paint-.041*crinkle,sheet*(1.-basin));
  float grains=smoothstep(.022,.393,relief+.497*pits+.157*vein.x);
  float rim=pool*(1.-sheet);
  skim*=1.-.723*grains*rim;
  float shallows=smoothstep(.129,.596,pool)*(1.-smoothstep(.683,1.,pool));
  // The last millimetres of water cannot cover all of the aggregate.
  // Small slopes along the waterline catch the same lamps as the pool.
  float bead=smoothstep(.087,.337,.42*vein.y+.703*pits-relief)*shallows;
  skim+=.48*bead*(1.-skim);
  float rough=1.-skim;
  // Between puddles, water bridges the tips of the aggregate without
  // submerging its colour. A worn wheel rut carries a thinner film.
  float film=smoothstep(.16,.927,damp+.183*glaze+.138*paint+.081*large-.069*ripples);
  vec2 tilt=.123*bump+vec2(medium*.004,ripples*.011+pits*.014);
  tilt*=mix(1.,.009,skim)*(.86+.18*walk)*(1.-.46*paint)*(1.-.582*film);
  tilt+=vec2(.012,.026)*(tile-.5)*walk;
  tilt+=.0038*vec2(large+.66*medium,medium+.32*ripples);
  tilt*=mix(1.,.366,max(sheet,basin));
  tilt+=rim*.01*(vein.yx+.84*attr.gr);
  float pixel=max(length(dFdx(p)),length(dFdy(p)));
  float wave=0.,filament=0.;
  if(d<14.){
   vec3 splash=impact(st*2.91+48.74,1.74,min(.072,pixel*1.71));
   splash.xy=splash.xy*stoneAxes;
   splash=splash*.93+impact(p*1.932,1.12,min(.067,pixel));
   splash*=damp*(1.-smoothstep(5.,14.,d))*(.137+1.163*pool);
   tilt+=.034*splash.xy;
   wave=splash.z;
   if(cinema>.5&&d<9.8){
    // Tiny impacts read as a broken crescent on the lit side of each
    // wave. Evaluate slopes in metres so the rings stay in the puddle.
    float nearWater=(1.-smoothstep(4.1,9.75,d))*(.075*damp+.925*pool);
    vec3 fine=impact(vec2(-st.y,st.x)*4.167+118.73,2.19,min(.067,pixel*2.81))*nearWater;
    vec2 wind=textureLod(speckles,(st*vec2(6.2,18.6)+vec2(-.99,.69)*rainTime)/256.,0.).rg-.5;
    fine.xy=vec2(fine.y,-fine.x)*stoneAxes;
    tilt+=.013*fine.xy+.00096*wind*nearWater;
    float slope=dot(fine.xy+.637*splash.xy,vec2(.463,-.886));
    filament=(fine.z+.61*splash.z)*(.32+1.32*max(0.,slope))*(1.-.72*walk);
   }
   if(d<11.){
     vec4 push=textureLod(footField,(p-footTile.xy)*footTile.z+.5,0.);
     vec2 wake=(push.rg-push.ba)*damp*(.156+.844*pool)*(1.-smoothstep(7.,10.9,d));
     tilt+=.054*wake;
     wave+=1.674*length(wake);
     // Only the near, lit crest breaks the reflection. Bare, dry
     // stone stays quiet even when a whole row of pedestrians passes.
     if(cinema>.5)filament+=pool*(1.-walk)*max(0.,dot(wake,vec2(.58,-.815)))*.81;
   }
  }
  // Project d(reflect(ray,normal)) at the horizontal plane through the
  // actual lens. gl_FragCoord.w is reciprocal view depth. The vertical
  // flip maps the reflected camera back to its render target.
  vec3 deltaRay=mat3(viewMatrix)*vec3(cameraPosition.y*tilt.x,dot(offset,tilt),cameraPosition.y*tilt.y);
  vec2 move=(focal*deltaRay.xy+(uv*2.-1.)*deltaRay.z)*gl_FragCoord.w;
  move*=inversesqrt(1.+dot(move,move)*57.);
  vec2 v=.5+(uv-.5+move*(.34+.76*(1.-smoothstep(1.,19.,d))))/guardBand;
  float blur=rough*(.816+.2*walk-.074*paint-.234*film);
  // Keep the broad return of porous tarmac at the same physical width
  // when the mirror resolution rises. Only still water resolves fine type.
  float lod=.05+2.52*blur+.68*smoothstep(12.,60.,d)+mirrorLod*rough;
  vec2 grainBlur=vec2(-viewMatrix[1].x,viewMatrix[1].y)*vec2(.025,.048)*blur;
  vec3 centreLight=textureLod(reflection,v,lod).rgb;
  vec3 spec=centreLight*.43
          +textureLod(reflection,v+grainBlur,lod+.31).rgb*.21
          +textureLod(reflection,v-grainBlur*.92,lod).rgb*.18
          +textureLod(reflection,v+grainBlur*2.39,lod+.41).rgb*.105
          +textureLod(reflection,v-grainBlur*2.56,lod+.63).rgb*.075;
  float incidence=max(.0,1.-cameraPosition.y*inversesqrt(dot(offset,offset)+cameraPosition.y*cameraPosition.y));
  float fresnel=.152+.848*pow(incidence,2.71);
  float roughWet=smoothstep(.23,.84,damp);
  // Rough wet asphalt still catches light at a grazing view. Only the
  // long and broken component of that response is visible between pools.
  float grazing=smoothstep(.204,.782,fresnel);
  float coat=smoothstep(-.407,.421,.73*medium+.48*large+.45*macro.b+.286*ripples+.079*glaze-.43*relief);
  float tight=.154+.158*roughWet+.19*grazing+.104*coat+.034*glaze+.112*pool+.072*film;
  float amount=mix(tight,.819,skim);
  amount*=mix(1.,.315+.237*roughWet+.335*pool,paint);
  amount*=mix(1.,.441,walk);
  float fleck=smoothstep(.076,.31,abs(bump.x)+.281*ripples+.482*pits);
  amount*=mix((.828+.621*fleck)*(.778+.342*coat),.985,skim);
  vec3 col=sRGBTransferEOTF(vec4(max(pigment,vec3(.012)),1.)).rgb;
  vec3 halo=textureLod(reflection,v+grainBlur*4.92,lod+.65).rgb*.492
           +textureLod(reflection,v-grainBlur*5.29,lod+.83).rgb*.508;
  // A wavy mirror can cover more than one source texel. Integrate its
  // longest axis in the same mip level, with two extra samples. The
  // spatially broad reflection of dry aggregate stays independent.
  vec2 du=dFdx(v),dv=dFdy(v);
  vec2 rayStep=dot(du,du)>dot(dv,dv)?du:dv;
  float footprint=length(rayStep*vec2(textureSize(reflection,0)))*exp2(-lod);
  if(cinema>.5&&footprint>1.18){
   vec2 q=.3125*rayStep*min(1.,7.5/footprint);
   vec3 side=textureLod(reflection,v+q,lod).rgb+textureLod(reflection,v-q,lod).rgb;
   spec+=.135*smoothstep(1.18,3.62,footprint)*(side-2.*centreLight);
  }
  vec3 trace=mix(spec,halo,blur*.173);
  if(cinema>.5){
   // Additional samples straddle the waterline and catch thin neon tubes.
   vec2 delta=grainBlur*.46+move*.071*(1.-skim);
   vec3 mid=.5*(textureLod(reflection,v+delta,lod+.14).rgb+textureLod(reflection,v-delta,lod+.14).rgb);
   trace=mix(trace,mid,.154*rough);
   vec3 crest=max(spec*.47,textureLod(reflection,v+vec2(.00054,.0026),max(.0,lod-.68)).rgb);
   col+=filament*(.009+crest*.79+halo*.19)*vec3(.86,.964,1.);
   col+=max(0.,skim-.31)*max(vec3(0.),spec-halo*.463)*(.081+.113*fleck)*fresnel;
  }
  vec3 core=max(vec3(.0),trace-.051);
  // Let white road paint read through the shallow edge at a steep angle
  // without obscuring the picture on the upward camera move.
  float waterF=.02+.98*pow(incidence,5.);
  float window=.344+.545*sqrt(waterF)+.139*(.51+medium)+.414*relief;
  float sheenAmt=mix(amount*(fresnel+.153*skim+.071*sheet),window,basin);
  col*=1.-(.69-.361*paint*(1.-waterF))*basin;
  col+=(trace*(.99+.082*diffuse)+core*(.297+fleck*.462)*(1.-basin)*(1.-.83*skim))*sheenAmt;
  col+=wave*(.017+.45*halo)*vec3(.72,.857,1.);
  col+=pow(max(.0,car),1.53)*vec3(.155,.141,.114)*fresnel*(.25+.85*damp)*(.43+1.79*fleck);
  col+=core*fleck*fleck*(.079+.138*damp*damp)*(1.-walk);
  // Rain picks up the warm address only on wet shoulders of the stones.
  vec3 glint=pow(max(vec3(0.),halo-.025),vec3(.85));
  col+=glint*vec3(.21,.138,.116)*(.38+fleck)*skim*fresnel;
  col+=glint*vec3(.31,.145,.031)*invitation*(.11+.89*pool)*(.46+fleck);
  col+=vec3(.019,.023,.035)*fleck*fleck*poolLight*.462*damp;
  col+=vec3(.118,.121,.13)*car*fresnel*(.179+.39*damp+.15*pool)*(.53+.96*fleck);
  col+=vec3(.065,.071,.096)*damp*damp*poolLight*(.1+.25*fleck)*fresnel;
  col+=mix(vec3(.012,.034,.064),vec3(.081,.037,.019),smoothstep(-4.,12.,-p.x))*damp*damp*pow(max(0.,-offset.y/ max(d,.06)),2.)*.189;
  // Shallow pools return the neighbouring pink and blue practical lights
  // even in the gaps of the glass towers.
  vec3 tint=mix(vec3(.004,.012,.021),vec3(.024,.012,.009),smoothstep(-.42,.62,large+medium*.64+.11));
  col+=tint*(.126+.254*paint)*(.113+.783*damp+.166*coat)*(1.-walk)*(.672+.224*crinkle)*(1.-basin);
  float throat=smoothstep(.0,.18,pool)*(1.-smoothstep(.279,.972,pool));
  col*=1.-.216*throat*(1.-.722*paint);
  col+=rim*(.041+.959*grains)*(.012+.252*halo);
  col+=bead*(.021+.531*halo)*(.36+.51*fleck);
  // The substrate remains faintly visible through darker reflections.
  col+=vec3(.007,.008,.008)*(.268+relief+.49*pits)*pool*(1.-paint);
  col+=tint*(.044+.103*large)*skim*(1.-basin);
  vec3 broadSky=vec3(.017,.02,.026)*openSky*(.43+.57*grazing);
  col+=broadSky*(.24+.76*damp)*rough*(1.-.56*walk)*(1.-.61*paint)*(.94+.34*relief);
  col+=vec3(.0112,.0115,.013)*(relief+.76*pits)*(.73+.31*fresnel)*(1.-.971*skim)*(1.-walk);
  col*=1.-quiet*.374;
  if((power>.0001||firePower>.0001)&&d<65.){
   float field=1.-smoothstep(25.6,31.9,max(abs(p.x),abs(p.y)));
   vec4 shadows=texture2D(peopleShade,p/64.+.5)*field;
   vec3 eye=normalize(vec3(-offset.x,cameraPosition.y,-offset.y));
   vec3 here=vec3(p.x,.01,p.y);
   vec3 n=normalize(vec3(tilt.x*4.03+.022*medium,1.,tilt.y*4.03+.02*large));
   vec3 rays=vec3(0.),sheen=vec3(0.),l;
   vec2 sight=-eye.xz/max(length(eye.xz),.0001);
   // A rough, directionally stretched reflection around the true planar return.
   // White traffic paint carries diffuse light, exposed blacktop carries specular.
   for(int i=0;i<4;i++){
    vec3 glow=reach(here,i,l);
    float occ=i<2?shadows.r:i==2?shadows.g:shadows.b;
    float sun=max(0.,dot(n,l));
    rays+=glow*(.064+sun*.894)*(1.-occ*.963);
    vec2 towards=normalize(l.xz+.000001);
    float width=.013+keyEnergy[i].w*.12+.49*mix(.0,.042,1.-damp);
    float ridge=1.-smoothstep(.0,width,1.-dot(sight,towards)+.015*(ripples+relief));
    float miss=abs(l.y-eye.y+2.06*dot(n.xz,towards)+.089*ripples);
    float lobe=exp(-miss*5.45)*ridge;
    sheen+=glow*lobe*(1.-.75*occ);
   }
   vec3 skyLight=vec3(0.);
   for(int i=0;i<3;i++){
    float skyOcc=1.-shadows.a*.84;
    vec3 skylamp=fireLight[i].rgb*skyOcc;
    skyLight+=skylamp*(.346+.917*max(0.,dot(n,fireDir[i])));
    float specular=pow(max(0.,dot(normalize(eye+fireDir[i]),n)),19.);
    sheen+=skylamp*(.078+1.61*specular);
   }
   // A painted stripe, stone or tactile tile reflects the source through
   // its own albedo. The dark gaps in the road never become a mirror.
   float tooth=clamp(.85+relief*1.57+pits*.337+large*.23,.3,1.39);
   float reflectance=mix(.022+.028*damp,.292,paint);
   reflectance=mix(reflectance,.117*(1.-.31*grout),walk);
   float wetness=(.051+.21*pool+.153*damp*damp)*(.39+.87*fleck)*(.19+.81*fresnel);
   vec3 spill=(rays*.64+skyLight*.901)*reflectance*tooth+sheen*wetness;
   spill+=skyLight*vec3(.14,.055,.016)*(.033+.36*pool+.31*paint)*(.39+.61*fleck);
   spill*=1.-.083*mask.b;
   col+=spill*(1.-smoothstep(35.,65.,d))*(1.-.817*basin);
   col+=core*(.201*damp+.12*pool)*fresnel*min(1.,power+firePower);
  }
  col=streetAir(col,vec3(p.x,0.,p.y));
  gl_FragColor=vec4(max(vec3(.00023),col),1.);
  #include <colorspace_fragment>
 }`;
export class Pavement{
 constructor(scene,small,stones,exposure){
  const cells=Uint8Array.from(atob(exposure),c=>c.charCodeAt(0)),n=Math.sqrt(cells.length);
  const horizon=new T.DataTexture(cells,n,n,T.RedFormat);
  horizon.minFilter=horizon.magFilter=T.LinearFilter;horizon.needsUpdate=true;
  this.shadows=SHOW?new GroundShadows(small):null;
  this.mirror=new T.PerspectiveCamera();
  this.target=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  stones.wrapS=stones.wrapT=T.RepeatWrapping;stones.anisotropy=4;
  this.wakes=new FootWater(small);
  this.small=small;this.u={horizon:{value:horizon},mirrorLod:{value:0},footField:{value:this.wakes.buffer.texture},footTile:this.wakes.tile,guardBand:{value:1.113},peopleShade:{value:this.shadows?.buffer.texture||null},size:{value:new T.Vector2()},reflection:{value:this.target.texture},road:{value:roadMap(small)},centre:{value:roadMap(small,true)},
   stones:{value:stones},speckles:{value:speckle()},wear:{value:weathering(small)},...cues,...lineUniforms()};
  this.plane=new T.Mesh(new T.PlaneGeometry(408,408),new T.ShaderMaterial({uniforms:this.u,
   vertexShader:`varying vec2 p;flat varying vec2 focal;
    void main(){
     vec4 a=modelMatrix*vec4(position,1.);
     p=a.xz;focal=vec2(projectionMatrix[0][0],-projectionMatrix[1][1]);
     gl_Position=projectionMatrix*viewMatrix*a;
    }`,
   fragmentShader:asphalt}));
  // Preserve the earlier tie-break at coplanar curbs when drawing late.
  this.plane.material.depthFunc=T.LessDepth;this.plane.renderOrder=6;
  this.plane.rotation.x=-Math.PI*.5;this.plane.userData.streetMirror=true;scene.add(this.plane);this.pending=0
 }
 resize(w,h,{mirrorW,mirrorH,shadow,footsteps,full,extra},film){
  this.u.size.value.set(w,h);
  const s=Math.min(this.small?.598:.722,(this.small?912:1364)/Math.max(w,h));
  this.u.mirrorLod.value=extra?Math.max(0,Math.log2(mirrorW/(w*s))):0;
  this.full=full;
  // The mirror feeds the lens. Preserve over-white sources before the
  // reflection is attenuated by the road or averaged into the mip chain.
  const mirror=this.target.texture;
  if(film&&(mirror.type!==film.type||mirror.colorSpace!==film.colorSpace)){
   this.target.dispose();mirror.type=film.type;mirror.colorSpace=film.colorSpace
  }
  this.target.setSize(mirrorW,mirrorH);
  this.shadows?.buffer.setSize(shadow,shadow);this.wakes.resize(footsteps);
  this.pending=0
 }

 reflect(renderer,scene,camera,active,actors){
  // Outside the ground frustum, skip the redundant city draw. Preserve the
  // last reflection texture for the instant the camera dips again.
  if(camera.rotation.x>camera.fov*Math.PI/360+Math.abs(camera.rotation.z)*camera.aspect+.092)return;
  // Keep the virtual eyepoint locked to even a small gyro or mouse move.
  // Throttle only on a stationary wide shot with a narrow strip of road.
  const prior=this.mirror;
  const stable=prior.rotation.x===-camera.rotation.x&&prior.rotation.y===camera.rotation.y&&
    prior.rotation.z===-camera.rotation.z&&prior.position.x===camera.position.x&&
    prior.position.z===camera.position.z&&prior.position.y===-camera.position.y&&
    prior.aspect===camera.aspect&&prior.fov===camera.fov;
  if(!this.full&&!active&&stable&&camera.rotation.x>.054&&this.pending++%2!==0)return;
  this.wakes.paint(renderer,camera);
  if(this.shadows&&actors&&(cues.power.value>.0001||cues.firePower.value>.0001))this.shadows.paint(renderer,actors,camera);
  const c=this.mirror;c.copy(camera);
  // Off-frame façades supply the entire footprint of a rough reflection.
  c.zoom=camera.zoom/this.u.guardBand.value;c.updateProjectionMatrix();
  // Fine silhouettes beyond the crossing are lost in the wet-asphalt blur.
  // Full-resolution reflections use the live people and umbrella ribs.
  // The proxy layer must be excluded or each actor will appear twice.
  if(this.full){c.layers.enable(1);c.layers.disable(3)}
  else{c.layers.disable(1);c.layers.enable(3)}
  c.position.y=-camera.position.y;c.rotation.set(-camera.rotation.x,camera.rotation.y,-camera.rotation.z,'YXZ');c.updateMatrixWorld();
  // Only the upper portion of the mirror can reach the visible road.
  // Reserve a generous band for roughness, the mip cascade and camera roll.
  const high=.5+.5*(Math.tan(camera.rotation.x)/Math.tan(.5*camera.fov*Math.PI/180)-
   Math.abs(Math.tan(camera.rotation.z))*camera.aspect)/this.u.guardBand.value;
  const h=this.target.height;
  const y=Math.floor(Math.min(.76,Math.max(0,high-.234))*h);
  this.target.scissorTest=y>0;
  this.target.scissor.set(0,y,this.target.width,h-y);
  this.plane.visible=false;const prev=renderer.getRenderTarget();
  try{renderer.setRenderTarget(this.target);renderer.render(scene,c)}finally{this.plane.visible=true;renderer.setRenderTarget(prev)}
 }
}
