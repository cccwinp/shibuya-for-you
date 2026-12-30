import * as T from 'three';
import {cues} from './light.js';
import {frame,cross,survey,ground} from './land.js';
import {random,canvas,tex,TAU,tightMemory} from './util.js';

// Centimetre-scale civil details, all in local survey metres.
// R = local exposure / re-surfacing, G = water retention, B = tyre polish.
export function weathering(small){
 const res=tightMemory(small)?1040:small?1344:1920,ctx=canvas(res,res,true),rnd=random(7356);
 ctx.translate(res/2,res/2);ctx.scale(res/68,res/68);
 ctx.fillStyle='#805000';ctx.fillRect(-35,-35,70,70);
 const spot=(x,y,rx,ry,theta,k)=>{
  ctx.save();ctx.translate(x,y);ctx.rotate(theta);ctx.scale(rx,ry);
  let g=ctx.createRadialGradient(0,0,.07,0,0,1);
  g.addColorStop(0,k+'ea');g.addColorStop(.49,k+'9a');g.addColorStop(1,k+'00');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
 };
 // Run-off is discontinuous. Keep a crown in the middle of each approach.
 for(let [x,z,r,d,a]of [[9.42,.92,6.3,1.094,.77],[4.83,8.74,2.04,1.42,.81],[-14.9,4.31,4.9,1.05,-.63],
  [-5.2,-.9,3.43,1.01,.794],[-8.1,12.71,3.87,1.38,.71],[2.43,-7.8,4.7,.621,-.78],
  [-7.8,-12.68,6.22,.94,.67],[-17.7,-6.74,5.16,.914,.63],[13.9,-6.96,5.27,.776,-.76],
  [1.45,3.17,1.521,.41,.722],[1.3,5,2.65,.52,.846],[7.12,-14,1.57,.84,-.778],[-8.62,-.14,1.997,.51,-.73]]){
  spot(x,z,r,d,a,'#69ff01');
  for(let j=0;j<7;j++){
   let dx=(rnd()-.5)*r*1.64,dz=(rnd()-.5)*d*1.69;
   spot(x+Math.cos(a)*dx-Math.sin(a)*dz,z+Math.cos(a)*dz+Math.sin(a)*dx,.21+rnd()*r*.41,.09+rnd()*d*.49,a+.271*rnd(),'#6cdb04')
  }
 }
 for(let i=0;i<72;i++){
  spot((rnd()-.5)*53,(rnd()-.5)*46,1.3+rnd()*3.45,.21+rnd()*.79,(rnd()>.5?1:-1)*.748,rnd()>.35?'#7aa205':'#8c3f04')
 }
 // The shallow groove east of the lid is only a few shoe lengths wide.
 // Offset the smaller outlets so the wet spots do not read as painted ovals.
 for(const [x,z,rx,rz,a,g] of [
  [-5.094,7.48,1.381,.782,-.514,'#68fc06'],[-5.453,7.38,.767,.536,.564,'#6aef08'],
  [-5.177,6.974,.817,.537,.838,'#68ef0a'],[-4.772,7.619,.282,.486,.445,'#65cb07'],
  [-5.733,7.171,.376,.316,.121,'#6bc307'],[-5.738,7.553,.436,.168,-.541,'#60a610'],
  [-5.508,7.92,.484,.213,-.916,'#6ceb12'],[-4.76,7.966,.362,.14,-.56,'#6bb90f'],
  [-5.786,8.221,.444,.153,.241,'#68cf0b'],[-5.62,8.294,.243,.153,.961,'#69db07'],
  [-3.618,7.332,.696,.237,-.341,'#6dea08'],[-3.664,7.24,.329,.343,.93,'#62cd06'],
  [-3.23,7.116,.36,.196,-.22,'#69ce0b'],[-3.882,7.592,.215,.118,-.311,'#78d604'],
  [-4.238,8.396,.675,.247,.677,'#72d709'],[-4.145,8.356,.353,.163,-.337,'#6ed208'],
  [-6.56,7.762,.737,.318,-.843,'#65cc04'],[-6.806,7.725,.328,.237,-.521,'#64db07'],
  [-4.457,7.099,.617,.237,-.363,'#63c408'],[-4.029,7.72,.548,.224,.65,'#67d30c'],
  [-5.125,6.161,1.412,.453,-.445,'#6aef0c'],[-5.877,6.311,.89,.373,.86,'#67ce08'],
  [-4.389,5.467,.895,.427,-.815,'#68da0c'],[-3.779,4.918,.434,.332,-.217,'#77d109'],
  [-3.019,8.754,1.489,.615,-.86,'#67e608'],[-3.131,8.71,.782,.317,.45,'#6ced04'],
  [-6.469,9.55,1.356,.747,-.963,'#68c309'],[-6.911,9.372,.883,.361,.568,'#69ed0a'],
  [-3.938,11.63,2.67,.78,-.644,'#65f009'],[-3.22,11.892,1.492,.407,-.464,'#61dc06'],
  [-2.279,7.389,2.345,.518,.759,'#75d20b'],[-2.229,7.325,1.295,.342,1.02,'#6ddb0c'],
  [-.625,10.49,2.14,.592,-.776,'#63d105'],[.97,12.87,1.52,.75,.78,'#68cf05'],
  [3.52,5.45,3.18,1.62,-.462,'#57dc07'],[5.476,10.12,3.65,1.043,-.712,'#7cea05'],
  [2.885,8.53,1.748,.619,.658,'#73b619'],[4.385,2.356,1.947,.855,.781,'#5fc907'],
  [-1.226,-2.58,3.2,1.07,-.783,'#60b507'],[-3.66,-5.58,3.51,1.23,.719,'#6cb715'],
  [-.51,-8.626,2.31,.58,.683,'#72b71f'],[3.961,-10.83,2.93,1.42,-.751,'#5cc107']
 ])spot(x,z,rx,rz,a,g);
 for(let poly of survey.streets)for(let ring of poly){
  for(let [w,col]of [[2.85,'#59850458'],[1.683,'#62950462'],[.873,'#75cc0391'],[.43,'#55d505bb'],[.18,'#412c00']]){
   ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(...ring[0]);for(let p of ring)ctx.lineTo(...p);ctx.closePath();ctx.stroke()
  }
 }
 // Patch cuts, sealed cracks, kerb-edge variation and broken aggregate.
 ctx.lineJoin=ctx.lineCap='round';
 function crack(x,y,len,ang,w,level){
  let steps=8+Math.floor(14*rnd()),line=new Path2D();line.moveTo(x,y);
  for(let i=0;i<steps;i++){
   const phi=ang+.982*(rnd()-.5),b=len/steps*(.51+.92*rnd());
   x+=b*Math.cos(phi);y+=b*Math.sin(phi);
   line.lineTo(x+.039*rnd(),y-.034*rnd());
   if(level>0&&rnd()>.946)crack(x,y,len*.23,ang+(rnd()>.5?1:-1)*.89,w*.367,level-1)
  }
  ctx.strokeStyle='#386b1778';ctx.lineWidth=w*2.184;ctx.stroke(line);ctx.strokeStyle='#201d04';ctx.lineWidth=w;ctx.stroke(line)
 }
 for(let j=0;j<19;j++){
  ctx.save();ctx.translate((rnd()-.5)*50,(rnd()-.5)*46);ctx.rotate(.738+rnd()*.052+(j%2)*Math.PI/2);
  let w=.61+5.97*rnd(),h=.46+rnd()*2.88;
  ctx.fillStyle=rnd()>.49?'#41660b70':'#9a48015e';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#334314b2';ctx.lineWidth=.024+rnd()*.064;ctx.strokeRect(0,0,w,h);
  if(rnd()>.52)crack(w,h,.38+rnd()*1.94,.38,.025,1);ctx.restore()
 }
 for(let i=0;i<26;i++)crack((rnd()-.5)*46,(rnd()-.5)*43,.43+rnd()*3.4,.63+rnd()*2.73,.014+.028*rnd(),1);
 ctx.globalCompositeOperation='lighter';
 for(let [a,b]of [[[-38,-32],[39,30]],[[36,-35],[-37,30]]]){
  const {f}=frame(a,b);ctx.save();ctx.translate(...a);ctx.rotate(-f.yaw);
  for(let offset of [-5.2,-1.74,1.68,5.125])for(let side of [-.766,.766]){
   for(let k=0;k<11;k++){
    ctx.strokeStyle=k<5?'#000027':'#000013';
    ctx.lineWidth=.145+rnd()*.212;
    const y=offset+side+(rnd()-.5)*.57;
    ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(36,y-.81+rnd(),66,y+rnd()-.22,99,y);ctx.stroke()
   }
  }
  ctx.restore()
 }
 ctx.globalCompositeOperation='source-over';
 for(let p of hatches){
  const [x,z,r]=p;spot(x,z,r*1.88,r*1.67,.74,'#355603')
 }
 const t=tex(ctx.canvas,false);t.anisotropy=6;return t
}
export const hatches=[[-3.08,2.368,.213],[-6.12,7.21,.324],[6.97,3.11,.34],[11.33,-3.28,.313],[2.4,-11.48,.3],[-9.79,-6.99,.385],[-13,3.05,.299],[-14.68,-13.79,.378],[.65,10.57,.21],[15.82,2.95,.261],[8.96,8.99,.296],[-2.55,16.29,.354],[-7.78,13.51,.35],[-22.62,-15.7,.383],[-6.81,-16.37,.303]];
export function castIron(b){
 const c=canvas(640,640);c.translate(320,320);
 const circle=(x,y,r,fill,stroke,l=2)=>{c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=l;c.strokeStyle=stroke;c.stroke()}};
 const rnd=random(593);
 circle(0,0,318,'#161923','#24262d',4);
 for(let [r,line,w]of [[298,'#383842',11],[292,'#575460',3],[284,'#111118',7],[277,'#564f4a',5],[266,'#35363a',11],[256,'#55505b',2],[239,'#171924',9],[205,'#414045',7],[135,'#32343c',8],[69,'#43505b',5]])circle(0,0,r,null,line,w);
 for(let j=0;j<11;j++){
  const d=84+j*16,n=Math.round(d*.245);
  for(let i=0;i<n;i++){
   let a=TAU*(i+j*.51)/n;let x=Math.cos(a)*d,y=Math.sin(a)*d;
   c.save();c.translate(x,y);c.rotate(a+.51);c.fillStyle='#12141b';c.fillRect(-4.6,-6.8,11,18);
   c.fillStyle=['#454550','#393943','#473f3b','#373842'][Math.floor(rnd()*4)];c.fillRect(-4.4,-8.6,9,16);
   c.fillStyle='#66616a';c.fillRect(-4.4,-8.6,3,13);c.restore()
  }
 }
 for(let k=0;k<16;k++){
  c.rotate(TAU/16);circle(0,267,6,'#19212b','#454553',2);
  if(k%4===0){c.fillStyle='#161923';c.fillRect(-27,193,54,41);c.fillStyle='#888288';c.fillRect(-18,202,39,3);c.fillStyle='#06060f';c.fillRect(-17,205,37,15)}
 }
 circle(0,0,57,'#22202a','#605b60',3);
 for(let j=0;j<6;j++){c.rotate(TAU/6);c.fillStyle='#69626a';c.beginPath();c.moveTo(-2,-2);c.lineTo(-9,-26);c.lineTo(0,-47);c.lineTo(9,-26);c.fill()}
 c.fillStyle='#22212a';c.fillRect(-49,131,98,45);c.textAlign='center';c.fillStyle='#766d6d';c.font='bold 29px sans-serif';c.fillText('雨  水',0,164);
 for(let j=0;j<22040;j++){
  let x=rnd()*636-318,y=rnd()*636-318;
  if(x*x+y*y<312*312){c.fillStyle=rnd()>.5?'#bda2843c':'#01071489';c.fillRect(x,y,rnd()*6,.3+rnd()*3)}
 }
 const iron=tex(c.canvas);iron.anisotropy=8;
 const lid=b.shader({
  uniforms:{...cues,iron:{value:iron}},
  vertexShader:`varying vec3 at;varying vec2 v;
   void main(){v=uv;at=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 at;varying vec2 v;
    uniform sampler2D iron;
    uniform vec3 screenCast,flare;
    uniform float quiet;
    void main(){
     vec4 t=texture2D(iron,v);
     if(t.a<.48)discard;
     vec2 q=v*2.-1.;
     float r=length(q);
     vec3 eye=normalize(cameraPosition-at);
     vec2 dir=normalize(dFdx(q)+vec2(.00001));
     float rim=exp(-83.*abs(r-.943))+exp(-92.*abs(r-.887))*.51;
     float rough=smoothstep(.019,.096,t.g);
     float spot=pow(max(.0,dot(q,dir)),3.)+.72*pow(max(.0,-dot(q,dir)),5.);
     vec3 key=vec3(.44,.334,.31)+vec3(.165,.225,.364)*spot+flare*.62+screenCast*.427;
     vec3 base=t.rgb*key*.956;
     base+=vec3(.063,.068,.085)*rough*(.257+.619*spot)*(1.-eye.y);
     base+=rim*(.176+spot)*key*.158;
     gl_FragColor=vec4(base*(1.-quiet*.569),1.);
     #include <colorspace_fragment>
    }`
 });
 for(let [x,z,r] of hatches){
  let a=rnd()*2*Math.PI;
  const p=(u,v)=>[x+r*(u*Math.cos(a)-v*Math.sin(a)),.003,z+r*(v*Math.cos(a)+u*Math.sin(a))];
  b.quad(p(-1,1),p(1,1),p(1,-1),p(-1,-1),'#abb6cf',lid)
 }
 for(let poly of survey.streets)for(let ring of poly){
  let gap=1;
  for(let i=0;i<ring.length;i++){
   const {f,width}=frame(ring[i],ring[(i+1)%ring.length]);gap+=width;
   const [x,,z]=f.p(0,0);
   if(width<1.26||Math.hypot(x,z)>39||gap<6.87)continue;
   const [tx,,tz]=f.p(0,0,.39);
   const dir=ground(tx,tz)>0?-1:1;
   b.box(f,0,.001,.354*dir,.804,.005,.469,'#0c0f19','#11131e');
   for(let a of [-1,1]){
    b.box(f,0,.004,.35*dir+.214*a,.794,.006,.028,'#343736');
    b.box(f,.382*a,.004,.35*dir,.029,.006,.439,'#383739')
   }
   for(let k=-8;k<=8;k++)b.box(f,k*.043,.005,.35*dir,.021,.005,.413,'#2d2d33');
   gap=0
  }
 }
}
export function lineUniforms(){
 return {
  zebra:{value:cross.map(({f,width,w})=>{let [x,,z]=f.p(0,0);return new T.Vector4(x,z,Math.cos(f.yaw),-Math.sin(f.yaw))})},
  limits:{value:cross.map(({width,w},i)=>{let pitch=(width-.64)/Math.round((width-.64)/.928);return new T.Vector4((width-.64)/2,w/2,pitch,i*.07)})}
 }
}