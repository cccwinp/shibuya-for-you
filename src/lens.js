import {shutterFor} from './clarity.js';
import {RainPlate} from './suspended.js';
import * as T from 'three';
import {cues} from './light.js';
import {Transport,resolveLight} from './transport.js';

// A small, separable pyramid keeps the highlight diffusion independent of
// viewport size. Work in linear light until the very last pass.
const vertexShader=`varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const down=`varying vec2 st;
uniform sampler2D source;uniform vec2 d;uniform float highpass,coal,cinema;
void main(){
 vec3 c=.24*texture2D(source,st).rgb;
 c+=.19*(texture2D(source,st+vec2(d.x,d.y)).rgb+texture2D(source,st-d).rgb);
 c+=.19*(texture2D(source,st+vec2(d.x,-d.y)).rgb+texture2D(source,st+vec2(-d.x,d.y)).rgb);
 float m=max(c.r,max(c.g,c.b));
 c*=mix(1.,smoothstep(mix(.118,.044,coal),mix(.86,.426,coal),m),highpass);
 // A launch flash can be several stops brighter than the sky. Stop it
 // from flooding the whole pyramid, preserving its hue in the scatter.
 if(cinema>.5&&highpass>.5)c/=1.+.68*max(0.,m-1.);
 gl_FragColor=vec4(c,1.);
}`;
const film=`varying vec2 st;
uniform sampler2D scenePic,tight,soft,wide,air,backgroundDisk;
${SHOW?"uniform sampler2D rainPlate;":""}
uniform mat4 previous;uniform float shutter,cinema,fullGate;
uniform vec2 aspect;uniform float pitchPx;uniform sampler2D focusDepth;uniform float tilt,blind,dream,focusM,focal,soften,clock,exposure,afterlight,invitation;
vec3 halo(sampler2D src,vec2 v){
 return .25*(texture2D(src,st+v).rgb+texture2D(src,st-v).rgb+texture2D(src,st+vec2(v.x,-v.y)).rgb+texture2D(src,st+vec2(-v.x,v.y)).rgb);
}
float metres(float z){return .089*768./(768.-z*(768.-.089));}
float zAt(vec2 v){return metres(textureLod(focusDepth,v,0.).r);}
#ifdef DIFFUSE_FIELD
${resolveLight}
#endif
// Opposing pairs estimate local depth curvature. A tilted but flat slab
// cancels out, and a foreground cut-out cannot cast a halo onto the sky.
float foldAt(float depth,vec2 axis,float span){
 float a=(depth-zAt(st-axis))/span,b=(depth-zAt(st+axis))/span;
 float contact=max(0.,a+b-.045);
 return min(1.,contact*2.6)*(1.-smoothstep(.5,1.27,max(abs(a),abs(b))));
}
float contactAt(float z){
 float v=clamp(.036*focal/z,.0019,.015);
 float span=max(.079,z*v*3.73/max(.5,focal));
 vec2 d=vec2(aspect.x/aspect.y,1.)*v;
 float c=foldAt(z,vec2(d.x,0.),span)+foldAt(z,vec2(0.,d.y),span);
 c+=foldAt(z,d*.641,span)+foldAt(z,d*vec2(.641,-.641),span);
 return c*(1.-smoothstep(21.,56.,z))*.25;
}
// Thin-lens approximation. Move the plane of focus from the passers-by to the
// first sliver of light. Foreground samples never erase the in-focus subject.
vec3 groundGlass(vec3 c,vec2 uv,float z,out float softness){
 float defocus=abs(1./max(z,.57)-1./focusM);
 float aperture=.037*min(22.,focal*focal);
 // The enlarged circle of confusion and extra taps only apply to
 // the near-water rack. The street and distant photos retain their lens.
 float closeRain=1.-smoothstep(.74,1.15,focusM);
 float radius=min(.016,max(0.,aperture*defocus-.0016));
 // Keep near surface detail when the eye follows the crosswalk.
 float street=mix(.331,.84,smoothstep(-.39,.062,tilt));
 radius*=mix(street*smoothstep(-.86,-.12,tilt),1.,dream);
 // Opening: the people at the curb are within the lens's depth of field.
 // Reserve a large blur circle for the intentional close-focus water cut.
 float streetFocus=(1.-smoothstep(.13,.77,dream))*smoothstep(3.,9.,focusM);
 radius=mix(radius,min(radius,.00122+.00179*(1.-smoothstep(.49,2.5,z))),streetFocus);
 radius+=soften*.012;
 softness=0.;
 if(radius<.00043)return c;
 softness=smoothstep(.0002,.0027,radius);
 // With a one-texel blur, even a 21-tap spiral revisits the same samples.
 // Reserve the full disk for the freeze and the foreground canopy.
 int rings=radius<1.95*aspect.y?6:SAMPLES;
 if(fullGate>.5)rings=radius<1.95*aspect.y?8:(closeRain>.03?58:34);
 vec2 shift=radius*vec2(aspect.x/aspect.y,1.);
 // Close focus leaves the whole city behind the drop. Pool tiny
 // background lights before gathering the disk so bright type doesn't
 // turn into a handful of sparkling pinholes as the lens racks.
 float plate=fullGate*smoothstep(4.6,10.8,radius/aspect.y)*(1.-smoothstep(1.13,2.4,focusM));
 vec3 sum=c*(.7-.69*plate); float credit=.7-.69*plate;
 vec2 l=vec2(.0,1.);
 float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float phase=noise*6.283;
 l=vec2(cos(phase),sin(phase));
 for(int j=1;j<=rings;j++){
  l=mat2(-.73737,.67549,-.67549,-.73737)*l;
  vec2 tap=uv+l*shift*sqrt((float(j)-.35)/float(rings));
  float dz=focusM>1.26?zAt(tap)-z:0.;
  vec3 sampleC;
  if(plate>=.999)sampleC=textureLod(backgroundDisk,tap,0.).rgb;
  else{
   sampleC=textureLod(scenePic,tap,0.).rgb;
   if(plate>.001)sampleC=mix(sampleC,textureLod(backgroundDisk,tap,0.).rgb,plate);
  }
  // The signal pole and the tower are both far behind the water.
  // Only reject a depth edge if one side of it is near the focal plane.
  float guard=smoothstep(1.26,6.,focusM);
  float weight=(1.-.82*guard*smoothstep(.85,3.55,abs(dz)))*(1.+min(3.,dot(sampleC,vec3(.5,1.58,.47))));
  sum+=weight*sampleC;credit+=weight;
 }
 return mix(c,sum/credit,softness);
}
vec3 printCurve(vec3 c){
 float l=dot(c,vec3(.25,.66,.09));
 // Cyan shadows in the street. Warm print density and open blacks later on.
 vec3 dark=vec3(.624,1.079,1.16);
 vec3 light=vec3(1.125,1.011,.846);
 float tone=smoothstep(.009,.25,l);
 c*=mix(dark,light,tone);
 c=mix(vec3(dot(c,vec3(.242,.683,.075))),c,1.044-.128*smoothstep(.34,.87,l));
 c=max(vec3(0.),c);
 c*=.697+.5*smoothstep(.0,.148,c);
 c+=mix(vec3(.00089,.00161,.00217),vec3(.00213,.00186,.00336),dream)/(1.+l*18.);
 // Continuous shoulder in linear camera space.
 return min(c,vec3(.424))+.62*(1.-exp(-max(vec3(0.),c-.424)*1.713));
}
void main(){
 vec2 edge=(st-.5)*vec2(1.054,.953);
 float r=dot(edge,edge);
 vec2 fringe=(1.36-.54*cinema)*edge*r*aspect;
 vec4 exposed=texture2D(scenePic,st);
 vec3 c=exposed.rgb;
 c.rb=vec2(texture2D(scenePic,st+fringe).r,texture2D(scenePic,st-fringe).b);
 // A narrow desktop preview can be a 3:1 reduction. Integrate the street
 // furniture and wet reflections over the footprint of a visible pixel.
 if(pitchPx>1.38){
  vec2 r0=aspect*(.257*min(pitchPx,4.));
  vec2 r1=vec2(-r0.x,r0.y);
  vec3 area=(texture2D(scenePic,st-r0).rgb+texture2D(scenePic,st+r0).rgb+
             texture2D(scenePic,st-r1).rgb+texture2D(scenePic,st+r1).rgb)*.25;
  c=mix(c,area,.792*smoothstep(1.38,2.79,pitchPx));
 }
 float depth=textureLod(focusDepth,st,0.).r,z=metres(depth),softness;
 c=groundGlass(c,st,z,softness);
 #ifdef DIFFUSE_FIELD
 if(focusM>1.11&&z>.32&&z<102.){
  float matte=1.-smoothstep(.098,.52,max(c.r,max(c.g,c.b)));
  c=transport(c,z,matte*exposed.a);
 }
 if((occlusion<.5||focusM<4.1)&&fullGate>.5&&z>.64&&z<56.){
  float basic=1.-occlusion*smoothstep(1.11,4.1,focusM);
 #else
 if(fullGate>.5&&z>.64&&z<56.){
  float basic=1.;
 #endif
  float matte=1.-smoothstep(.102,.56,max(c.r,max(c.g,c.b)));
  c*=1.-contactAt(z)*.244*matte*(1.-.65*dream)*basic;
 }
 // Only drag the sharp, co-visible part of the exposure. A far sign
 // must not leave a stroke across an umbrella or a nearer set of wires.
 if(shutter>.001&&focusM>1.24&&z>3.&&softness<1.){
  vec4 prior=previous*vec4(st*2.-1.,depth*2.-1.,1.);
  vec2 velocity=(prior.xy/max(.1,prior.w)*.5+.5-st)*shutter;
  float speed=length(velocity);
  if(speed>.00043){
   velocity*=min(1.,.0121/speed);
   // The centre sample is already in exposed. Reject other layers and
   // normalise to the original five taps over the unobstructed plane.
   vec3 delta=vec3(0.);
   float weight=1.;
   for(int i=0;i<4;i++){
    vec2 q=st+velocity*((i<2?float(i)-2.:float(i)-1.)*.2);
    float w=1.-smoothstep(.045,.16,abs(zAt(q)-z)/z);
    delta+=(textureLod(scenePic,q,0.).rgb-exposed.rgb)*w;
    weight+=w;
   }
   float open=.795*smoothstep(.0004,.003,speed)*smoothstep(3.,11.,z)*smoothstep(1.24,6.,focusM);
   open*=(1.-softness)*(1.-.792*smoothstep(1.38,2.79,pitchPx));
   c=max(vec3(0.),c+delta*(open/weight));
  }
 }
 vec3 a=texture2D(tight,st).rgb;
 vec3 b=texture2D(soft,st).rgb;
 vec3 d=halo(wide,aspect*5.2);
 vec3 e=halo(air,aspect*12.3);
 vec3 hot=max(vec3(0.),b*.86+d*.6-c*1.44);
 vec3 diffusion=(.112*a+.128*b+.198*d+.142*e)*vec3(1.021,1.,.98);
 vec3 halation=vec3(1.,.272,.102)*dot(hot,vec3(.063,.053,.019));
 // Optical scatter is sourced by the local highlights. Keep foreground
 // silhouettes clear and let fine mist lift the distant street openings.
 float distanceHaze=smoothstep(24.,104.,z)*(1.-smoothstep(154.,310.,z));
 vec3 lamps=max(vec3(0.),e-.013);
 vec3 veil=vec3(.0008,.0023,.0052)+lamps*vec3(.372,.272,.283);
 c+=distanceHaze*veil*(1.-dream*.57);
 vec3 amber=vec3(1.,.49,.201);
 // The bright panels round the crossing give up half a stop.
 // Keep the warm end of the spectrum and reflected white type.
 float blueStreet=smoothstep(-.015,.087,c.b-c.r);
 c*=1.-invitation*(.057+.207*blueStreet);
 c+=invitation*(.054*d+.158*e+.057*hot)*amber;
 c+=afterlight*vec3(1.,.452,.114)*(.059*hot+.054*d);
 // Compact anamorphic spill from practical lights.
 vec3 streak=vec3(0.);
 for(int i=1;i<=5;i++){
  vec2 spread=vec2(.0021*float(i*i),0.);
  vec3 q=(texture2D(soft,st+spread).rgb+texture2D(soft,st-spread).rgb)*.5;
  streak+=max(vec3(0.),q-.28)*(.028/float(i));
 }
 c+=diffusion*(.884+dream*.439+afterlight*.161)+halation+streak*vec3(.78,1.04,1.36);
 ${SHOW?"vec4 water=texture2D(rainPlate,st);c=c*(1.-water.a)+water.rgb*1.18;":""}
 c*=exposure*(1.132-.701*smoothstep(.047,.576,r));
 // Compress hot light by its peak before printing. Retain the saturated
 // amber and blue skirts around the white centres on an SDR display.
 if(cinema>.5){
  float peak=max(c.r,max(c.g,c.b));
  float hotPeak=max(0.,peak-.87);
  c*=min(1.,(.87+1.16*hotPeak/(1.16+hotPeak))/max(.001,peak));
 }
 c=printCurve(c);
 vec3 outSrgb=sRGBTransferOETF(vec4(c,1.)).rgb;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy+floor(clock*24.),vec2(.06711056,.00583715))))-.5;
 gl_FragColor=vec4(max(vec3(0.),mix(outSrgb,vec3(.006,.009,.014),blind)+grain*(1.-.34*cinema)*(.0126+.006*smoothstep(.051,.48,outSrgb.g))),1.);
}`;
export class Lens{
 constructor(renderer,small){
  this.currentVP=new T.Matrix4();this.lastVP=new T.Matrix4();this.inverseVP=new T.Matrix4();this.eye=new T.Vector3();
  const mesh=this.quad=new T.Mesh(new T.PlaneGeometry(2,2));mesh.frustumCulled=false;
  this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,fragmentShader,vertexShader});
  this.pass=pass;
  // Multisample fine rails and fins on desktop. Keep handheld render targets light.
  this.maxSamples=renderer.capabilities.maxSamples;
  this.gl=renderer.getContext();this.hdr=false;
  const msaa=small?0:Math.min(4,this.maxSamples);
  const target=this.target=new T.WebGLRenderTarget(1,1,{samples:msaa,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),colorSpace:T.SRGBColorSpace});
  const chain=this.chain=Array.from({length:4},()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false}));
  this.blur=pass(down,{cinema:cues.cinema,source:{value:null},d:{value:new T.Vector2()},highpass:{value:1},coal:{value:0}});
  const slot=i=>({value:chain[i].texture});
  this.film=pass('#define SAMPLES '+(small?'12':'21')+'\n'+film,{
   cinema:cues.cinema,fullGate:{value:0},backgroundDisk:{value:target.texture},pitchPx:cues.pitchPx,invitation:cues.invitation,dream:{value:0},afterlight:this.blur.uniforms.coal,previous:{value:new T.Matrix4()},shutter:{value:0},clock:{value:0},focusM:{value:19},focal:{value:1},soften:{value:0},exposure:{value:1},
   blind:{value:0},tilt:{value:0},focusDepth:{value:target.depthTexture},scenePic:{value:target.texture},tight:slot(0),soft:slot(1),wide:slot(2),air:slot(3),aspect:{value:new T.Vector2()}});
  if(SHOW){this.rain=new RainPlate(small,this);this.film.uniforms.rainPlate={value:this.rain.buffer.texture}}
 }
 releaseLight(){
  if(this.litFilm&&this.quad.material===this.litFilm)this.quad.material=this.film;
  this.transport?.dispose();this.transport=null;
  this.litFilm?.dispose();this.litFilm=null
 }
 lighting(w,h,{full,extra,gi,ao}){
  if(!extra||(!gi&&!ao)){this.releaseLight();return}
  if(this.transport&&this.transport.full!==full)this.releaseLight();
  if(!this.transport){
   this.transport=new Transport(this.target,this.pass,full);
   const u=this.transport.material.uniforms;
   this.litFilm=this.pass('#define DIFFUSE_FIELD\n'+this.film.fragmentShader,{
    ...this.film.uniforms,lightField:{value:this.transport.buffer.texture},
    fieldSize:{value:new T.Vector2()},occlusion:u.occlusion
   });
  }
  this.transport.resize(w,h,gi,ao);
  const buffer=this.transport.buffer;
  this.litFilm.uniforms.fieldSize.value.set(buffer.width,buffer.height)
 }
 configure({samples,full}){
  const t=this.target,gl=this.gl,k=Math.min(this.maxSamples,samples);
  // Keep the conventional path on phones or where multisampled RGBA16F
  // cannot be resolved. Query only on entry, never once per animation frame.
  const hdr=full&&!!gl.getExtension('EXT_color_buffer_float')&&
   (!k||!!gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)?.includes(k));
  if(t.samples!==k||hdr!==this.hdr){t.dispose();t.samples=k}
  if(hdr!==this.hdr){
   this.hdr=hdr;
   t.texture.type=hdr?T.HalfFloatType:T.UnsignedByteType;
   t.texture.colorSpace=hdr?T.LinearSRGBColorSpace:T.SRGBColorSpace;
   for(const level of this.chain){
    level.dispose();level.texture.type=hdr?T.HalfFloatType:T.UnsignedByteType
   }
  }
  if(this.disk&&(!full||this.disk.texture.type!==t.texture.type)){
   this.disk.dispose();this.disk=null
  }
  if(full&&!this.disk)this.disk=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:t.texture.type});
  this.film.uniforms.backgroundDisk.value=this.disk?.texture||t.texture;
  this.film.uniforms.fullGate.value=full?1:0;
 }
 resize(w,h,options){
  this.configure(options);this.vp=null;
  this.target.setSize(w,h);this.rain?.buffer.setSize(w,h);
  this.lighting(w,h,options);
  this.disk?.setSize(Math.max(1,w>>2),Math.max(1,h>>2));
  this.warmPlate=!!this.disk;
  this.rain?.detail(options.extra);
  this.film.uniforms.aspect.value.set(1/w,1/h);
  for(let i=0;i<4;i++){
   let d=(options.full?[2,5,11,24]:[3,6,13,28])[i];this.chain[i].setSize(Math.max(1,Math.floor(w/d)),Math.max(1,Math.floor(h/d)))
  }
 }
 render(renderer,scene,camera){
  // A short mechanical shutter. Reproject the world using the previous
  // view-projection transform, with zero exposure across cuts and resizes.
  const film=this.film.uniforms,time=film.clock.value,elapsed=time-(this.lastClock??time);
  camera.updateMatrixWorld();
  const m=this.currentVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  film.shutter.value=this.vp?shutterFor(elapsed,camera.rotation.y-this.lastYaw,
   camera.rotation.x-this.lastTilt,camera.position.distanceToSquared(this.eye)):0;
  if(film.shutter.value>.001)film.previous.value.multiplyMatrices(this.vp,this.inverseVP.copy(m).invert());
  this.eye.copy(camera.position);this.vp=this.lastVP.copy(m);this.lastClock=time;this.lastYaw=camera.rotation.y;this.lastTilt=camera.rotation.x;
  this.blur.uniforms.coal.value=cues.afterlight.value;this.film.uniforms.tilt.value=camera.rotation.x;this.film.uniforms.focal.value=.442/Math.tan(camera.fov*Math.PI/360);
  let last=this.target,q=this.quad,u=this.blur.uniforms;
  renderer.setRenderTarget(last);renderer.render(scene,camera);
  // Nothing in the street is in focus during the macro pause. Keep the
  // original soft background and spend the available time on the droplets.
  if(this.transport&&film.focusM.value>1.11)this.transport.render(renderer,q,this.cam,camera);
  q.material=this.blur;
  if(this.disk&&(this.warmPlate||film.focusM.value<2.4)){
   u.source.value=last.texture;u.highpass.value=0;
   u.d.value.set(1.07/last.width,1.07/last.height);
   renderer.setRenderTarget(this.disk);renderer.render(q,this.cam);this.warmPlate=false
  }
  for(let i=0;i<4;i++){
   const rt=this.chain[i];u.source.value=last.texture;u.highpass.value=i===0?1:0;
   u.d.value.set(.85/last.width,.85/last.height);
   renderer.setRenderTarget(rt);renderer.render(q,this.cam);last=rt
  }
  this.rain?.render(renderer,camera);
  q.material=this.litFilm||this.film;renderer.setRenderTarget(null);renderer.render(q,this.cam)
 }
}
