import * as T from 'three';
import {pivot,Batch,center} from './geometry.js';
import {frame,facing,perimeter,map} from './land.js';
import {random,tex,canvas,TAU} from './util.js';

const metal='#475662',cold='#aac8eb',white='#f7f6ed',dark='#17202a',green='#008249';
const rail=facing(...map.rail.find(row=>row[0]===146060265)[1]).f;
export function concourse(q,tools){
 const {b,store,retail,glass,glassUV,shop,line,lamp,signs}=q;
 const {label,grid,beam,obstruction,scaff}=tools;
 const {f:jr,width:W}=facing([24.65,37.8],[4.35,77.1]);
 const gate=jr.at(-11.7,.95);
 // Deep station bays, a group of ticket validators, fluorescent tubes and
 // open roof trusses. The booths on the plaza remain lower than the trains.
 const N=11,pitch=W/N;
 for(let j=0;j<N;j++){
  const f=jr.at((j+.5-N/2)*pitch,.14);
  const front=j>0&&j<5;
  const width=pitch;
  b.face(f,0,2.77,-1.836,width,5.66,'#c2d0de',store,retail[6]);
  b.box(f,0,8,-.313,width,5,.887,'#666874');
  b.face(f,0,7.77,.208,width-.168,2.87,'#647d89',store,retail[3]);
  b.box(f,-width*.5,5.26,.256,.155,10.52,.428,'#748496');
  b.box(f,-width*.5,2.481,.97,.688,5.116,.841,'#999fa3');
  b.box(f,0,10.251,.367,width,.631,1.156,'#96a6a8');
  b.box(f,0,5.518,.158,width,.37,6.11,metal);
  if(front){
   b.box(f,-width*.5,2.066,1.421,.625,1.25,.081,green);
   b.face(f,-width*.5,2.36,1.468,.48,.112,white);
   for(let k=0;k<3;k++){
    let x=(k-1)*1.179;
    b.box(f,x,.53,.339,.34,.996,1.817,'#435a5e','#b8cace');
    b.box(f,x,.43,1.27,.29,.85,.081,'#226640');
    b.box(f,x,.88,1.319,.245,.16,.05,'#101922');
    b.box(f,x,.887,1.356,.132,.073,.02,k===0?'#ee5228':'#68ffc6');
    b.box(f,x,1.073,1.068,.21,.067,.234,'#45caca');
   }
  }else{
   b.face(f,0,2.703,.218,width-.76,5.18,'#b8c3d4',store,j%3===0?retail[8]:retail[3]);
   b.box(f,0,.314,.279,width,.487,.457,metal)
  }
  for(let z of [-1.4,.15,1.77,2.97]){
   b.box(f,0,5.182,z,width-.093,.081,.158,metal);
   b.box(f,0,5.137,z,width-.59,.045,.081,'#deedff')
  }
  b.box(f,0,5.463,3.26,width,.529,.558,'#777d8a');
  b.box(f,0,5.123,3.42,width-.081,.107,.08,white);
  if(j%2===0)lamp(f,0,5.032,3.485,cold,3.17,.34)
 }
 b.box(jr,0,10.556,-1.83,W+.319,.416,6.213,'#788490');
 for(let j=0;j<4;j++)line(jr,0,8.06+j*.6,.459,W,'#35434c');
 for(let k=0;k<5;k++)b.box(jr,0,9.24+k*.231,.347,W,.144,.227,'#555c64');
 label(gate,0,4.071,2.69,13.56,1.256,'JR   渋谷駅    Shibuya Station',white,green);
 label(gate,0,3.032,2.709,9.68,.655,'ハチ公改札　 Hachiko Gate','#172327','#f4d961');
 label(gate,0,7.132,.083,15.09,2.183,'JR   渋  谷  駅',green,'#e3e1d6','bold');
 label(jr,8.363,4.166,3.571,11.97,1.396,'駅  レンタカー　　みどりの窓口',white,'#154c42','fine');
 // The small police kiosk is on the plaza side of the station.
 const [,kx,kz]=map.plaza.find(t=>t[0].endsWith('交番'));
 const f=pivot(kx,kz,-2.718);
 b.box(f,0,2.231,0,5.384,4.452,4.69,'#757880','#8f939b');
 b.box(f,0,4.491,.194,5.674,.265,5.8,'#798898','#b9b9c0');
 for(let j=0;j<10;j++)b.face(f,0,.31+j*.396,2.36,5.4,.038,'#5f6068');
 for(let j=0;j<3;j++){
  const x=(j-1)*1.46;
  b.box(f,x,1.596,2.408,1.331,2.662,.296,'#303746');
  b.face(f,x,1.593,2.581,1.228,2.462,'#a5bccf',store,retail[3])
 }
 label(f,0,3.56,2.596,3.079,.688,'K O B A N',white,'#212936');
 b.box(f,0,4.867,.812,.129,1.044,.109,dark);
 b.bar(f.p(0,5.04,.827),f.p(0,5.511,.827),.158,'#ef4928',9);
 lamp(f,0,5.502,.836,'#ff4725',1.648,.799);
 perimeter(f,5.611,5.33);
 // Rail bridge under the Yamanote Line. End piers leave the actual road clear.
 b.box(rail,0,7.672,-3.96,69.6,2.731,14.59,'#435262');
 for(let j=0;j<3;j++)b.box(rail,0,6.736+j*.833,3.477,69.69,.189,.493,'#678087');
 for(let u of [-30.29,-17.69,-12.45,12.48,18.39,31.91]){
  for(let v of [-8.21,1.53])b.box(rail,u,3.262,v,1.4,6.56,2.31,'#4f5864');
  b.box(rail,u,5.939,-3.148,4.043,1.026,12.482,'#3c4a57');
  b.box(rail,u,11.547,2.99,.131,5.816,.18,metal);
  b.box(rail,u,14.23,-3.511,.169,.239,13.661,metal);
  lamp(rail,u,6.1,.91,'#ffcc98',2.91,.236);
 }
 for(let j of [10.09,13.72,14.38])b.box(rail,0,j,2.977,74,.041,.045,dark);
 for(let j=0;j<2;j++){
  let z=-1.851+j*3.57;
  b.box(rail,0,13.54,z,91,.04,.04,metal);
  for(let s of [-1,1])b.box(rail,0,9.113,z+.533*s,78,.134,.071,'#717273')
 }
 b.box(rail,0,7.92,3.779,26.8,1.899,.522,'#b3b5b3');
 b.box(rail,0,6.901,4.077,26.87,.193,.102,'#268265');
 for(let j=0;j<7;j++)b.face(rail,0,7.123+j*.264,4.057,26.814,.026,'#7e7e83');
 label(rail,0,7.991,4.081,12.719,1.608,'JR　 渋　 谷　 駅','#0d8051','#cecec3','bold',false);
 for(let j of [-1,1]){
  let F=rail.at(22.291*j,3.99);
  b.face(F,0,10.463,0,17.965,2.123,'#9b9ca2');
  grid(F,17.992,10.933,3.719,.13,2.14,'#748794',1.27);
  // The exposed track disappears into the station structure at both ends.
  const end=rail.at(33.13*j,3.11);
  b.box(end,0,11.911,.08,5.74,5.791,.786,'#464858');
  b.box(end,0,14.714,-5.91,5.81,.51,14.48,'#555d69');
  b.box(end,0,9.389,.461,5.784,.622,.206,'#798290');
  for(let k=0;k<13;k++)b.box(end,(k-6)*.413,11.959,.509,.085,5.761,.132,'#707783');
  b.box(F,0,12.596,.107,18.032,.104,.102,'#b1b7b8')
 }
 // A low utility building on the surveyed site at the Hachiko plaza.
 const {f:plz,width}=facing([-3.9,43.48],[7.99,49]);
 b.box(plz,0,2.109,.18,width+.069,4.105,.496,'#646b75');
 for(let j=0;j<3;j++)b.face(plz,(j-1)*width/3,1.958,.439,width/3-.246,3.512,'#8791a6',store,retail[j===0?1:3]);
 b.box(plz,0,3.896,.644,width+.073,.407,1.671,'#8a8983');
 label(plz,0,3.396,1.229,width-.26,.717,'SHIBUYA      INFORMATION',white,'#202938','fine');
 // The tall tower is set back behind the low station, on the actual traced
 // perimeter of the 220 m east block. Its front has a second glass skin.
 const {f:tower,width:tw}=facing([95.07,158.14],[36.83,147.24]);
 b.box(tower,0,109.98,.171,tw+.29,219.97,.342,'#102030');
 for(let j=0;j<8;j++)for(let k=0;k<4;k++){
  let x=tw*((k+.5)/4-.5);
  b.face(tower,x,13.75+j*27.5,.438,tw*.25,27.5,k===3?'#9eb3c8':'#a3afb9',glass,glassUV(0))
 }
 for(let k=-1;k<=1;k++)b.box(tower,k*tw*.5,109.95,.612,.259,219.9,.351,'#637d95');
 grid(tower,tw,109.38,218.71,.58,2.096,'#31435b',3.83);
 for(let y of [47.29,99.947,162.309,211.77,219.74])b.box(tower,0,y,.743,tw+.781,.572,.486,'#798495');
 for(let s of [-1,1])obstruction(tower,s*tw*.469,219.66,1.281);
 // Roof across the tracks, shop mezzanines and steel supports above them.
 const waiting=jr.at(6.89,-18.6);
 b.box(waiting,0,11.873,0,65.71,8.79,8.516,'#353f50');
 for(let i=0;i<6;i++){
  b.face(waiting,(i-2.5)*10.9,12.526,4.32,10.806,6.61,'#d5d0cf',store,retail[i%2?3:4]);
  b.box(waiting,(i-2.5)*10.9,16.16,5.084,10.921,.446,1.953,'#667281')
 }
 grid(waiting,65.6,13.063,5.91,4.516,1.537,'#334554',2.61);
 scaff(waiting,65.61,16.46,1.571,3.69,29);
}



// A local train passes behind the front parapet. The pace is for the scene,
// not a simulation of a particular timetable.
function carWindows(){
 const c=canvas(1792,258),rnd=random(899),W=c.canvas.width,H=c.canvas.height;
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const oval=(x,y,w,h,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()};
 const grad=c.createLinearGradient(0,0,0,H);
 for(let [k,tone] of [[0,'#717480'],[.07,'#9da7b9'],[.23,'#d8d8d6'],[.633,'#c3cbd7'],[.67,'#718094'],[.926,'#555e70'],[1,'#485060']])grad.addColorStop(k,tone);
 rect(0,0,W,H,grad);
 function window(x,w,full=false){
  const h=full?112:97,y=64;
  c.save();c.beginPath();c.roundRect(x,y,w,h,8);c.clip();
  rect(x,y,w,h,'#142630');
  const sl=c.createLinearGradient(0,64,0,171);
  sl.addColorStop(0,'#294452');sl.addColorStop(.29,'#abc1ca');sl.addColorStop(.56,'#466079');sl.addColorStop(1,'#224659');
  rect(x+5,y+5,w-10,h-10,sl);
  rect(x+6,y+14,w-14,4,'#c6f8ef');
  rect(x+w*.46,y+6,3,h-19,'#253a43');
  for(let i=0;i<Math.max(1,Math.round(w/33));i++){
   let px=x+(i+.42)*31+rnd()*8,py=y+32+rnd()*31;
   oval(px,py+8,10,13,rnd()<.5?'#20303b':'#6d5e59');
   oval(px,py+4,10.5,10,'#182837');
   oval(px,py+43,18,26,rnd()>.71?'#66727c':'#182c3a')
  }
  rect(x+6,y+8,w-12,h-14,'#38928d25');
  rect(x,y+31,w,2,'#657b80');
  c.restore()
 }
 for(let i=0;i<4;i++){
  const x=148+i*444;
  rect(x-5,37,151,214,'#27323b');
  rect(x,38,141,207,'#79b245');rect(x,1,141,32,'#9ed348');
  rect(x+69,38,4,207,'#304956');
  for(let s of [0,1])window(x+9+s*71,52,true);
  if(i<3)window(x+168,249);
  rect(x+56,201,6,8,'#b4bfd0');
  rect(x+79,201,6,8,'#b4bfd0')
 }
 window(11,119);window(W-129,116);
 for(let j=0;j<40;j++)rect(j*44,179,1,68,'#33404c25');
 rect(765,10,211,34,'#162333');
 c.font='bold 23px sans-serif';c.fillStyle='#b8fa84';c.fillText('山手線',773,37);
 c.fillStyle='#fff4d4';c.fillText('渋谷・新宿',853,37);
 return tex(c.canvas)
}
export function commuter(scene){
 const train=new T.Group(),b=new Batch(train),windows=b.use(carWindows()),a=center;
 const count=11;
 for(let k=0;k<count;k++){
  let x=-k*19.88;
  b.box(a,x,1.83,-.132,19.57,2.715,2.787,'#5a626e','#939caa');
  b.box(a,x,3.225,-.14,19.497,.167,2.581,'#909798');
  b.box(a,x,3.397,-.13,5.12,.316,1.57,'#79808a');
  b.face(a,x,1.84,1.293,19.472,2.66,'#cacdde',windows);
  b.box(a,x,.355,-.06,18.633,.311,2.39,'#222738');
  b.box(a,x-9.85,1.786,-.053,.37,2.11,2.24,'#1a1e27');
  for(let j of [-1,1])b.box(a,x+j*6.19,.211,.147,3.05,.459,2.18,'#121619');
  if(k===0||k===count-1){
   let s=k===0?1:-1;
   const front=a.at(x+s*9.678,-.091,s*Math.PI*.5);
   b.box(front,0,1.871,.131,2.856,2.658,.316,'#27323e');
   b.face(front,0,1.946,.302,2.684,2.078,'#101c2e');
   b.face(front,0,1.797,.311,2.353,1.56,'#33485c');
   b.box(front,0,1.627,.327,.706,2.103,.091,'#161d25');
   for(let side of [-1,1]){
    b.box(front,side*1.089,2.754,.319,.39,.166,.097,k?'#ff6852':'#fefcdc');
    b.box(front,side*.826,.783,.31,.93,.178,.037,'#82b93a');
    b.glow(front.p(side*1.1,2.775,.41),k?'#ff4917':'#c1dbff',1.21,.51)
   }
  }
 }
 b.finish();
 // Use track coordinates for the clipping so light sprites and panels
 // vanish behind the same terminal trusses in both render passes.
 const run={value:0};
 for(let c of train.children){
  c.matrixAutoUpdate=true;
  c.material.onBeforeCompile=shader=>{
   shader.uniforms.trainFront=run;
   shader.vertexShader='uniform float trainFront;varying float axle;\n'+shader.vertexShader.replace(/void main\s*\(\s*\)\s*\{/,s=>s+'axle=position.x+trainFront;');
   shader.fragmentShader='varying float axle;\n'+shader.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/,s=>s+'if(abs(axle)>33.84)discard;')
  }
 }
 train.rotation.y=rail.yaw;scene.add(train);
 const advance=t=>{
  const pass=(t+5.267)%46.5;
  run.value=-45.32+pass*8.584;
  train.visible=run.value<45.32+(count-1)*19.88;
  if(train.visible)train.position.set(...rail.p(run.value,9.171,1.238));
 }
 return Object.assign(advance,{train})
}