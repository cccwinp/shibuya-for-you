import {Dedication} from './dedication.js';
import {Tickers} from './ticker.js';
import {photometry} from './irradiance.js';
import {regionAverage,borrowLight,extinguish} from './bounce.js';
import * as T from 'three';
import {canvas,ease,mix,clamp,tightMemory} from './util.js';
import {cues} from './light.js';
import {probe} from './enamel.js';
import {diode} from './diode.js';
import {HOUSE,boxProgram,runningOrder,nowPlaying} from './sequence.js';
import {HouseAds,channels} from './house.js';
import {lettering} from './ads.js';

const vertexShader=`
 varying vec2 board;
 varying vec3 wallPoint;
 void main(){board=uv;wallPoint=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
`;
const fragmentShader=`
 varying vec2 board;
 uniform sampler2D fromPhoto,toPhoto,copyPlate;
 uniform float fromAspect,toAspect,blend,drive,ratio,keepFull,priorFit,progress,priorProgress,opening,ad,age;
 uniform vec2 panels,fromEye,toEye;
 uniform vec3 fadeTone;
 ${diode}
 // Integrate four sub-pixel positions on the actual LED face before its
 // mask, viewing falloff or lens. Derivatives come from the flat image
 // plane, never from the locally shifted centres of the diode packages.
 vec3 signalAt(sampler2D layer,vec2 uv,vec2 rect){
  vec2 x=dFdx(board)*rect,y=dFdy(board)*rect;
  vec2 pixels=vec2(textureSize(layer,0));
  vec2 size=(x*x+y*y)*pixels*pixels;
  float span=smoothstep(.45,.79,max(size.x,size.y));
  if(span<=0.)return textureGrad(layer,uv,x,y).rgb;
  vec2 a=(.375*x+.125*y)*span,b=(.125*x-.375*y)*span;
  return .25*(textureGrad(layer,uv+a,x,y).rgb+textureGrad(layer,uv-a,x,y).rgb+
              textureGrad(layer,uv+b,x,y).rgb+textureGrad(layer,uv-b,x,y).rgb);
 }
 // Focus anchors come from the edit, not a centre crop. The personalised
 // edition keeps every user image intact unless a focal point was supplied.
 vec3 printOnWall(sampler2D layer,float aspect,vec2 eye,vec2 st,float push,float framing,out vec3 bounce) {
  float scale=ratio/aspect;
  vec2 cover=min(vec2(scale,1./scale),vec2(1.));
  float fit=framing<0.?0.:scale>3.62||scale<.29?1.:framing;
  vec2 trim=cover*(1.-.046*push);
  vec2 rect=mix(trim,max(vec2(scale,1./scale),vec2(1.)),fit);
  vec2 center=mix(clamp(eye-vec2(0.,.061)*trim,.5*trim,1.-.5*trim),vec2(.5),fit);
  vec2 uv=(st-.5)*rect+center;
  vec3 a=signalAt(layer,uv,rect);
  bounce=textureLod(layer,clamp(uv,.0,1.),5.2).rgb;
  if(fit>.0001){
   vec2 under=(st-.5)*cover*.96+.5;
   vec3 tone=textureLod(layer,under,5.2).rgb;
   float rim=max(abs(uv.x-.5),abs(uv.y-.5));
   float band=smoothstep(.498,.502,rim);
   vec3 mat=tone*.182+.023*fadeTone+vec3(.002,.003,.007);
   a=mix(a,mat,band);bounce=mix(bounce,mat,band);
  }
  return a;
 }
 void main(){
  vec2 uv=reconstruct(board);
  // The fascia behind the LED unit must stay hidden even on the first
  // scan. A discarded fragment used to reveal a strip of the old ad.
  float powered=opening<.999?smoothstep(-.065,.065,opening*1.13+uv.y-1.065):1.;
  vec3 image,bounce;
  if(ad>1.5){
   // A moving spectrum on the centre radio billboard, separate from the
   // neighbouring travel campaign. Bands are drawn in cabinet coordinates.
   float x=floor(uv.x*62.)/62.,a=boardClock*2.65;
   float p=.058+.111*pow(.5+.5*sin(x*34.+a*1.83)*cos(x*15.-a),2.)+
       .122*pow(.5+.5*sin(8.*x-a*.714),2.)+.028*lot(vec2(x));
   float bar=(1.-smoothstep(p-.006,p+.006,uv.y))*(.68+.32*smoothstep(.02,.085,fract(uv.x*62.)));
   bounce=mix(vec3(.049,.018,.189),vec3(.006,.238,.348),smoothstep(.1,.89,uv.x+.136*cos(a*.4)));
   image=bounce*(1.3-.84*uv.y)+bar*mix(vec3(.854,.155,.264),vec3(.144,.884,1.),uv.x);
   if(ad>2.5){
    // Keep the spectral bars and station slug from the previous advert.
    // The greeting illuminates the same cabinets, pixel pitch and glass.
    float band=1.-smoothstep(.045,.087,abs(uv.y-.128));
    bounce=mix(vec3(.143,.018,.042),vec3(.018,.081,.202),smoothstep(.18,.89,uv.x+.16*sin(.623*a)));
    image=bounce*(1.09-.64*uv.y)+bar*mix(vec3(1.,.292,.181),vec3(.08,.652,.962),uv.x)*.57*(1.-smoothstep(.113,.23,uv.y));
    image+=vec3(.066,.028,.009)*band;
    float roll=smoothstep(uv.x*.37,uv.x*.37+.62,progress);
    float ink=texture2D(copyPlate,uv+vec2(0.,.04*(1.-roll))).r;
    image=mix(image,mix(vec3(1.06,.863,.639),vec3(.705,.9,1.),smoothstep(.77,.86,uv.y)),ink*roll);
   }else image=mix(image,vec3(.89,.949,.971),texture2D(copyPlate,uv).r);
  }else if(ad>.5){
   vec2 coverage=min(vec2(ratio/toAspect,toAspect/ratio),vec2(1.));
   float slide=smoothstep(.0,1.,progress);
   vec2 under=(uv-.5)*coverage*(.976-.118*slide)+.5+vec2(.047,-.021)*(slide-.48);
   image=signalAt(toPhoto,under,coverage*(.976-.118*slide))*vec3(.774,.812,.811);
   bounce=textureLod(toPhoto,under,5.3).rgb;
   float gradient=smoothstep(.09,.81,uv.y);
   image*=.59+gradient*.63;
   vec2 typeUV=(uv-.5)/min(vec2(ratio,1./ratio),vec2(1.))+.5;
   vec4 ink=texture2D(copyPlate,typeUV+vec2(.0,.067*(1.-smoothstep(0.,.224,progress))));
   image=mix(image,vec3(.976,.918,.801),ink.r*smoothstep(.012,.201,progress)*(1.-smoothstep(.891,.996,progress)));
   image+=.046*exp(-abs(uv.x+uv.y*.217-1.61*progress+.25)*12.);
  }else{
   image=printOnWall(toPhoto,toAspect,toEye,uv,progress,keepFull,bounce);
   if(blend<.999){
    vec3 fromBounce;
    vec3 prev=printOnWall(fromPhoto,fromAspect,fromEye,uv,priorProgress,priorFit,fromBounce);
    // A short refresh down the LED rows. Never superimpose two full
    // portraits for a long dissolve. Each has its own moving crop.
    float row=smoothstep(0.,1.,blend*2.16-(1.-uv.y)*1.16);
    image=mix(prev,image,row);bounce=mix(fromBounce,bounce,row);
   }
   float l=dot(image,vec3(.259,.674,.067));
   image=mix(vec3(l),image,1.087);
   image=pow(max(image,vec3(.0001)),vec3(1.021));
   image+=fadeTone*.003;
  }
  vec3 col=vision(image*powered,bounce*powered,board);
  // Opaque LED surfaces light their surroundings but do not receive
  // ambient obscurance. The scene target's spare alpha is the receiver mask.
  gl_FragColor=vec4(col,0.);
  #include <colorspace_fragment>
 }`;

function measure(img) {
 const c=canvas(24,18,true);c.drawImage(img,0,0,24,18);
 const data=c.getImageData(0,0,24,18).data;
 let color=new T.Vector3(),k=0;
 for(let i=0;i<data.length;i+=4){
  let r=data[i]/255,g=data[i+1]/255,b=data[i+2]/255;
  let w=.21+Math.max(r,g,b)-Math.min(r,g,b);
  color.x+=r*r*w;color.y+=g*g*w;color.z+=b*b*w;k+=w
 }
 color.multiplyScalar(1/k);return {grid:photometry(c),cast:color,edges:regionAverage(c)}
}
export function prepareAlbum(items,handheld=false,cache=new Map()){
 const loader=new T.TextureLoader();
 const limit=handheld?(items.length>9?956:1192):1752;
 const economical=tightMemory(handheld)&&items.length>6;
 // Keep no more than three full-camera images decoding at once.
 const result=new Array(items.length);let cursor=0;
 async function decode(row,fit){
  const texture=await loader.loadAsync(row);
  const img=texture.image,k=fit/Math.max(img.width,img.height);
  if(k<1){
   const out=canvas(Math.max(1,Math.round(img.width*k)),Math.max(1,Math.round(img.height*k)));
   out.imageSmoothingQuality='high';out.drawImage(img,0,0,out.canvas.width,out.canvas.height);
   texture.image=out.canvas;texture.needsUpdate=true;
  }
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return {src:row,fit,texture,aspect:texture.image.width/texture.image.height,...measure(texture.image)}
 }
 async function queue(){
  while(cursor<items.length){
   const i=cursor++,row=items[i],fit=economical&&i!==items.length-1?784:limit;
   const old=cache.get(row);
   // A street ad and a slide may have identical pixels but different crops.
   // Never reuse a smaller texture for the closing image on a low-RAM phone.
   const ready=old?.fit===fit?old.ready:decode(row,fit);
   cache.set(row,{fit,ready});
   result[i]={...await ready}
  }
 }
 return Promise.all(Array.from({length:handheld?2:3},queue)).then(()=>result)
}
export class Screens{
 constructor(data){this.gift=new Dedication(data);this.letters=new Tickers(this.gift.copy.lines);this.panels=[];this.screen=[];this.frames=[];this.sites=[];this.dirty=false;this.master=0;this.titles=lettering()}
 installPrints(posters,small){
  this.printedAd=posters[3];
  this.house=new HouseAds(posters,small,img=>({...measure(img),eye:new T.Vector2(.5,.561)}))
 }
 get gallerySize(){return this.frames.length||channels}
 galleryFrame(k){return this.frames.length?k:HOUSE+k}
 image(code,m){return code<HOUSE?this.frames[code]:this.house.frame(code,m.uniforms.ratio.value)}
 prepareAds(){
  const n=this.frames.length;
  this.graphic=n<14||!this.commercials.length;
  this.house.prepare(this.sites,this.score.events,n,this.graphic);
  for(const m of this.panels){m.userData.index=0;m.userData.signal=null;m.userData.left=m.userData.right=null}
 }
 // Include the off-screen album and captions, even during a context reset.
 *textures(){
  yield* new Set([...this.commercials,...this.frames].map(f=>f.texture));
  for(const a of this.house.cache.values())yield a.texture;
  yield* this.titles;yield* this.gift.pages;
  for(const row of this.letters.rows)
   for(const line of [row.stock,row.intro,row.custom])if(line)yield line.texture
 }
 // Stage the entire album behind the loading screen.
 preload(renderer){
  for(const t of this.textures())renderer.initTexture(t)
 }
 replace(frames,keepFull=false,focus=[]){
  this.keepFull=keepFull;
  const keep=new Set([...(this.commercials||[]),...frames].map(f=>f.texture));
  for(const old of new Set(this.frames.map(f=>f.texture)))if(!keep.has(old))old.dispose();
  this.frames=frames;
  this.frames.forEach((f,i)=>{f.eye=new T.Vector2(focus[i]?.[0]??.5,1-(focus[i]?.[1]??.5))});
  this.score=runningOrder(frames.length);
  if(this.house)this.prepareAds();
  for(let m of this.panels){m.uniforms.keepFull.value=keepFull?1:0;m.uniforms.fromPhoto.value=null;m.uniforms.toPhoto.value=null}
 }
 material(b,id,w,h,curve=0){
  const yaw=this.sites[id].yaw;
  const uniform=x=>({value:x});
  const m=b.shader({uniforms:{
   metres:uniform(new T.Vector2(w,h)),azimuth:uniform(new T.Vector3(Math.sin(yaw),Math.cos(yaw),curve)),
   boardClock:uniform(0),pitchPx:cues.pitchPx,facadeMap:probe,flare:cues.flare,
   keepFull:uniform(this.keepFull?1:0),priorFit:uniform(0),fromPhoto:uniform(null),toPhoto:uniform(null),
   fromEye:uniform(new T.Vector2(.5,.5)),toEye:uniform(new T.Vector2(.5,.5)),
   drive:uniform(0),ratio:uniform(w/h),fromAspect:uniform(1),toAspect:uniform(1),blend:uniform(1),
   age:uniform(0),progress:uniform(0),priorProgress:uniform(0),ad:uniform(0),opening:uniform(1),fadeTone:uniform(new T.Vector3()),copyPlate:uniform(this.titles[0]),
   panels:uniform(new T.Vector2(Math.round(w/.591),Math.round(h/.49)))
  },vertexShader,fragmentShader});
  m.visible=false;m.userData.channel=id;this.panels.push(m);this.screen[id]=m;return m
 }
 panel(b,f,id,x,y,z,w,h){this.sites[id]={pos:f.p(x,y,z),yaw:f.yaw,w,h};b.face(f,x,y,z,w,h,'white',this.material(b,id,w,h))}
 arc(b,f,id,r,angle,y,h){this.sites[id]={pos:f.p(0,y,r),yaw:f.yaw,w:r*angle,h};b.arc(f,r,angle,y,h,'white',this.material(b,id,r*angle,h,angle),undefined,64)}
 route(side){this.score=runningOrder(this.frames.length,side)}
 off(){
  extinguish();
  this.printedAd?.color.setScalar(1);
  for(let m of this.panels)m.visible=false;
  cues.screenCast.value.set(0,0,0);cues.quiet.value=0;cues.festival.value=0;this.dirty=false
 }
 commercialsAt(m,t,dim){
  const id=m.userData.channel,u=m.uniforms;
  // Keep familiar station branding. Fill only the actual vision screens.
  if(id!==0&&id!==1&&id!==2&&id!==7){m.visible=false;return}
  const clock=t*(id===1?.297:id===2?.23:id===0?.201:.171)+({0:1.244,1:2.593,2:3.061,4:.27,7:.69})[id];
  const program=Math.floor(clock)%4;
  if(this.graphic&&id!==1){
   this.expose(m,{num:HOUSE+program,prior:HOUSE+program,age:(clock%1)*3.8,x:1,first:false});
   u.boardClock.value=t;
   u.drive.value*=(1.-dim*.884)*(1.-(id===0?.51:id===2?.58:0)*this.gift.invitation)*
    (.132+.868*ease((clock%1)/.042)*(1.-ease(((clock%1)-.973)/.027)));
   borrowLight(this.sites[id],id,u,m.userData.right);
   return
  }
  const ad=this.graphic?this.image(HOUSE+program,m):this.commercials[program];m.userData.right=ad;
  u.boardClock.value=t;
  m.visible=true;u.ad.value=id===1?2:1;u.opening.value=1;u.fromPhoto.value=u.toPhoto.value=ad.texture;
  u.copyPlate.value=this.titles[id===1?4:program];u.toAspect.value=ad.aspect;u.progress.value=clock%1;
  const f=ease((clock%1)/.042)*(1.-ease(((clock%1)-.973)/.027));
  u.drive.value=(id===1?.891:(id===0?.88:.989)*(.132+.868*f))*(1.-dim*.884);
  // Advertising backlights settle around the two bands. Keep street
  // activity visible, including the side-facing poster and headlights.
  const invitation=this.gift.invitation;
  if(id===1){
   this.gift.show(u,dim);
   if(u.ad.value<2.5)u.drive.value*=1.-.37*invitation
  }else if(id===0||id===2)u.drive.value*=1.-(id===0?.51:.58)*invitation;
  borrowLight(this.sites[id],id,u,ad)
 }
 outside(t,selected=-1){
  this.off();
  this.gift.update(t);cues.invitation.value=this.gift.invitation;
  this.letters.update(t,selected,this.gift.litRibbons,null,this.gift.addressAge,this.gift.duration-this.gift.age);
  for(let m of this.panels)this.commercialsAt(m,t,0);
  const main=this.screen[0],u=main.uniforms;
  const cast=main.userData.right?.cast;
  if(cast)cues.screenCast.value.copy(cast).multiplyScalar(.338*u.drive.value);
  this.street=t
 }
 expose(m,f){
  const u=m.uniforms,prev=this.image(f.prior,m),to=this.image(f.num,m);
  const id=m.userData.channel;
  m.visible=true;u.ad.value=0;
  const fit=this.keepFull||id===13||id===12?1:(f.fit??0);
  u.keepFull.value=to.campaign?-1:fit;u.priorFit.value=prev.campaign?-1:fit;
  u.fromPhoto.value=prev.texture;u.toPhoto.value=to.texture;
  u.fromAspect.value=prev.aspect;u.toAspect.value=to.aspect;u.fromEye.value.copy(prev.eye);u.toEye.value.copy(to.eye);
  const travel=age=>ease((age+.238)/3.025)*(id===19?1.766:.943);
  u.blend.value=f.x;u.age.value=f.age;u.progress.value=travel(f.age);
  u.priorProgress.value=travel(f.priorAge??f.age);
  const color=u.fadeTone.value.copy(prev.cast).lerp(to.cast,f.x);
  const turnOn=f.first&&!f.cut?ease(f.age/(id===9?.047:.058)):1;
  const y=.213*color.x+.71*color.y+.077*color.z;
  const light=(id===19?.742:id===12||id===13?.48:id>=16&&id<=18?.571:.711)*clamp(1.164-.966*y,.736,1.041);
  const pulse=age=>1.-ease((age-.061)/.249);
  u.drive.value=turnOn*light*(1.-.18*cues.afterlight.value)*(1.+.054*mix(pulse(f.priorAge??f.age),pulse(f.age),f.x));
  // The QFRONT bank is already powered. Fade its signal, never cut a
  // hole in the glass while handing the cabinet from an ad to a portrait.
  u.opening.value=f.first&&!f.cut&&id!==19?.39+.61*ease((f.age+.011)/.075):1;
  borrowLight(this.sites[id],id,u,prev,to,f.x);
  m.userData.left=prev;m.userData.right=to;
  m.userData.signal=f.num;
  if(f.num<HOUSE)m.userData.index=f.num;
  else if(!this.frames.length)m.userData.index=f.num-HOUSE
 }
 cue(t){
  const n=this.frames.length;
  extinguish();
  const breath=ease((t+.409)/.119);
  // Leave the unlit print readable in the reflected light until its own
  // screen answers the first one. Pure black looked like a missing panel.
  this.printedAd?.color.setScalar(1.-.957*breath);
  cues.invitation.value=this.gift.invitation*(1.-ease((t+1.2)/.88));
  const act=nowPlaying(this.score,t);
  this.master=act[1];
  const stage=breath*(.981-.38*ease((t-.534)/1.462)-.153*ease((t-4.86)/2.81)+.249*ease((t-24.82)/2.914)-.392*ease((t-38.71)/6.12));
  cues.quiet.value=stage;cues.festival.value=ease((t+1.187)/9.8)*(1.-.63*ease((t-37.219)/8.8));
  this.letters.update((this.street||0)+1.285+t,-1,0,t);
  // The other signals hesitate, then recover one at a time. No global black frame.
  for(let m of this.panels){
   const id=m.userData.channel;
   m.uniforms.boardClock.value=t+1.287+(this.street||0);
   const substitute=({0:19,7:10,3:11,1:9,2:9})[id];
   if(substitute!==undefined&&t>=this.score.events[substitute][0].start){m.visible=false;continue}
   let f=boxProgram(this.score.events[id],t);
   if(t>46.52&&f&&n>1){
    // Keep the neighbouring bays together even during the relaxed coda.
    const rank=({4:3,23:2,22:4,5:5,21:6,16:7,17:8,18:9,9:10,11:11,10:12,19:1})[id]??id;
    const beat=(t-46.52-.058*rank)/5.288;
    let k=Math.floor(beat);
    if(k>=0){
     const index=f.num>=HOUSE?rank%n:f.num;
     f={num:(index+k+1)%n,prior:k?(index+k)%n:f.num,x:ease((beat-k)/.048),age:(beat-k)*5.288,priorAge:k?5.288:f.age,first:false}
    }
   }
   if(f)this.expose(m,f);
   else {
    this.commercialsAt(m,(this.street||0)+1.287+Math.min(t,-.277),breath);
    if(substitute===this.score.side){
     if(id===1&&t>-.407){m.visible=true;m.uniforms.opening.value=1;m.uniforms.drive.value=0}
     else m.uniforms.drive.value*=1.-ease((t+.405)/.104)
    }
   }
  }
  // Follow the actual cabinet rather than the finished cue sheet in the coda.
  const main=this.screen[act[2]],live=main.visible&&main.uniforms.ad.value===0;
  const a=live?main.userData.right:this.image(this.master,main);
  const b=live?main.userData.left:a;
  const color=cues.screenCast.value.copy(b.cast).lerp(a.cast,live?main.uniforms.blend.value:1);
  let k=Math.max(color.x,color.y,color.z,.06);
  color.multiplyScalar((.398+.463*ease(t/11.5))*ease(t/.263)/(.37+k));
  this.dirty=true
 }
}
