import * as T from 'three';

// Shared linear lighting cues in metres, also used by the reflection pass.
export const cues={
 cinema:{value:0},
 pitchPx:{value:1},
 keyPos:{value:[[-46,35,-15],[-21,17,-45],[5,24,-32],[26,22,-3]].map(a=>new T.Vector4(...a,1100))},
 keyEnergy:{value:Array.from({length:4},()=>new T.Vector4(0,0,0,.2))},
 fireLight:{value:Array.from({length:3},()=>new T.Vector4(0,0,0,0))},
 fireFlash:{value:Array.from({length:3},()=>new T.Vector3())},
 fireDir:{value:Array.from({length:3},()=>new T.Vector3(0,1,0))},
 skyHue:{value:Array.from({length:6},()=>new T.Vector3(1,.35,.146))},
 power:{value:0},held:{value:0},firePower:{value:0},rainTime:{value:0},transition:{value:0},
 fieldScale:{value:1},flight:{value:0},macro:{value:0},scoreTime:{value:-10},optics:{value:.33},eyeLine:{value:new T.Vector4()},cant:{value:0},
 screenCast:{value:new T.Vector3()},
 flare:{value:new T.Vector3()},
 skyLevel:{value:0},
 invitation:{value:0},quiet:{value:0},
 skyGlow:{value:Array.from({length:6},()=>new T.Vector4(0,-1,0,0))},
 festival:{value:0},afterlight:{value:0},
 streetTime:{value:0},
 headlamps:{value:Array.from({length:8},()=>new T.Vector4(1000,1000,0,1))},
 headlampGain:{value:new Float32Array(8)}
};
export const common=`uniform vec3 screenCast,flare;
 uniform float streetTime,quiet;
`;
// Integrate the low layer along the actual line of sight, including the
// reflected eye below ground. Distances and the scale height are metres.
export const nightAir=`
 vec3 streetAir(vec3 c,vec3 point){
  float distanceM=length(point-cameraPosition);
  float run=max(0.,distanceM-13.);
  float low=abs(cameraPosition.y)*.061,dy=.061*max(0.,point.y)-low;
  float density=exp(-low)*(abs(dy)<.003?1.-.5*dy:(1.-exp(-dy))/dy);
  float path=run*(.00039+.00218*density+.0000054*max(.0,distanceM-48.));
  vec3 air=vec3(.037,.052,.083)*(1.-.51*quiet);
  air+=density*(screenCast*.035+flare*.146);
  return mix(air,c,exp(-path));
 }
`;
export const nightSky=`varying vec3 dir;
 uniform vec3 fireFlash[3],fireDir[3];
 uniform sampler2D strata;
 uniform float skyLevel;
 uniform vec4 skyGlow[6];
 uniform vec3 skyHue[6];
 uniform float held;
 uniform float afterlight,festival;
 `+common+`
 float noise(vec2 v){return texture2D(strata,(v+.5)/256.).r;}
 float clouds(vec2 w){
  vec2 v=w*vec2(.78,1.21);
  mat2 m=mat2(1.62,-1.25,1.25,1.62);
  float f=.501*noise(v);v=m*v;
  f+=.243*noise(v);v=m*v;
  f+=.149*noise(v);v=m*v;
  f+=.073*noise(v);v=m*v;
  return f+.034*noise(v);
 }
 void main(){
  vec3 u=normalize(dir);
  float h=max(.0,u.y), line=exp(-5.74*h);
  vec2 v=u.xz/(.21+h)*3.08+vec2(streetTime*.004,0.);
  float mist=clouds(v)-.4;
  float depth=exp(-2.31*h);
  float scatter=pow(max(.0,dot(u,normalize(vec3(-.21,.27,-.98)))),4.5);
  // The same rain clouds stay above the crossing throughout the show.
  // Sodium haze sits below the roof line. Light from the signs reaches
  // the low mist, while the zenith stays dark between the shells.
  float deck=smoothstep(-.158,.306,mist);
  vec3 sky=mix(vec3(.025,.059,.148),vec3(.127,.221,.367),depth);
  sky+=vec3(.109,.082,.058)*line;
  sky+=vec3(.044,.043,.041)*scatter*depth;
  sky+=vec3(.083,.116,.141)*mist*(.69+depth);
  sky+=vec3(.047,.043,.038)*deck*(.123+depth);
  vec3 val=sRGBTransferEOTF(vec4(max(sky,vec3(.002)),1.)).rgb;
  float weight=.192+.808*deck;
  val+=screenCast*line*.022;
  vec3 sodium=vec3(.0084,.0061,.0046);
  val+=festival*sodium*weight*(.108+.72*depth);
  val*=1.-.322*held;
  // Smoke is illuminated from behind. Keep the flash directional instead
  // of tinting every clear patch of night for the rest of the film.
  val+=vec3(.0025,.0031,.0033)*afterlight*weight;
  val+=flare*.003*(.411+weight);
  val+=flare*(.046+.173*weight)*(.052+depth);
  // A brief flash catches the cloud immediately around each bank.
  // Leave the blue of the rest of the sky intact between bursts.
  if(afterlight>.001)for(int i=0;i<3;i++){
   float alignment=max(0.,dot(u,fireDir[i]));
   val+=fireFlash[i]*(.056+.15*weight)*pow(alignment,12.);
  }
  for(int i=0;i<6;i++){
   vec4 bank=skyGlow[i];
   if(abs(bank.w)<.001)continue;
   float d=1.-clamp(dot(u,bank.xyz),0.,1.);
   vec3 ink=skyHue[i];
   float wide=exp(-d*22.),tight=exp(-d*106.);
   val+=ink*bank.w*((.033*wide+.107*tight)*(.448+1.138*weight)+
     skyLevel*(.259*wide+.251*tight)*(.411+weight));
  }
  gl_FragColor=vec4(val,1.);
  #include <colorspace_fragment>
 }`;

// One source of truth for the halo geometry and the rain volume.
export const streetLamps=[];
export const beams=`
 uniform vec4 headlamps[8];
 uniform float headlampGain[8];
 float headlight(vec2 at,float height){
   float light=0.;
   for(int i=0;i<8;i++){
    vec4 head=headlamps[i];
    vec2 ray=at-head.xy;
    vec2 axis=head.zw;
    float dist=dot(ray,axis)-1.83;
    float shift=abs(dot(ray,vec2(axis.y,-axis.x)));
    float side=max(.0,abs(shift-.593)-.14);
    float d=max(.0,dist);
    float spread=.244+.22*d;
    float vertical=height<0.?1.:1.-smoothstep(.061+.018*d,.212+.084*d,abs(height-.644+.016*d));
    light+=vertical*headlampGain[i]*smoothstep(-.08,1.1,dist)*(1.-smoothstep(6.,18.,dist))/(1.+.028*d*d+side*side/(spread*spread));
   }
   return light;
 }
 float headlight(vec2 at){return headlight(at,-1.);}`;
