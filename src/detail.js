import * as T from 'three';
import {frame,facing,exits} from './land.js';
import {pivot} from './geometry.js';
import {TAU,canvas,tex,random} from './util.js';

const blue='#343e51',steel='#515761',alloy='#798493',dark='#181926',zinc='#495163';

function stationMap(){
 const c=canvas(406,586),r=random(19);
 const rect=(x,y,w,h,s)=>{c.fillStyle=s;c.fillRect(x,y,w,h)};
 rect(0,0,406,586,'#142536');rect(10,86,386,405,'#d0d0c2');
 c.fillStyle='#ffffff';c.font='700 37px sans-serif';c.fillText('渋谷駅　総合案内',17,50);
 c.font='16px Arial';c.fillText('SHIBUYA STATION      LOCAL AREA MAP',19,75);
 c.save();c.beginPath();c.rect(11,86,384,404);c.clip();
 for(let j=-2;j<9;j++)for(let k=-1;k<6;k++){
  c.save();c.translate(11+j*61,83+k*81);c.rotate(.377);rect(0,0,55,73,'#9199a3');
  for(let i=0;i<9;i++)rect(r()*39,r()*57,12+r()*7,7+r()*9,r()<.46?'#b5a78d':'#9bb9ba');
  c.restore()
 }
 const path=(p,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();for(let [x,y]of p)c.lineTo(x,y);c.stroke()};
 for(let pts of [[[28,488],[167,288],[255,241],[530,37]],[[-11,153],[124,227],[167,288],[288,404],[434,474]],[[254,479],[251,310],[283,171],[288,49]]]){
  path(pts,27,'#eff3de');path(pts,12,'#dbbd6c')
 }
 path([[305,511],[292,331],[321,182],[338,23]],11,'#264837');
 c.restore();
 for(let i=0;i<13;i++){
  const x=22+r()*322,y=101+r()*344;
  rect(x,y,25,22,'#2b5086');c.fillStyle='white';c.font='bold 15px Arial';c.fillText('A'+(i+1),x+2,y+17,21)
 }
 c.beginPath();c.arc(167,288,22,0,TAU);c.fillStyle='#e1422a';c.fill();
 c.font='21px sans-serif';c.fillStyle='white';c.fillText('JR 線 ・ 銀座線 ・ 半蔵門線',17,526);
 c.font='bold 17px Arial';c.fillText('JR      Ginza Line     Hanzomon Line',18,560);
 return tex(c.canvas)
}
function curbstuff(q){
 const {b,signs,lamp}=q,route=b.use(stationMap());
 const mapCorner=f=>{
  b.box(f,0,1.151,.0,.798,1.21,.112,'#363d48');
  b.face(f,0,1.169,.061,.754,1.099,'#eff4ff',route);
  b.box(f,0,1.786,.01,.82,.066,.184,steel);
  b.face(f,0,1.737,.096,.693,.019,'#dbeaff');
  for(let s of [-1,1])b.box(f,.362*s,.321,0,.067,.603,.075,alloy)
 };
 for(let {f,w} of exits){
  const g=f.at(w*.5+.08,1.929,Math.PI/2);
  mapCorner(g);
  for(let a of [-1,1]){
   let s=f.at(-w*.134,a*1.488,a<0?Math.PI:0);
   b.box(s,0,.874,.004,w*.546,.43,.073,'#142031');
   for(let j=0;j<4;j++){
    let tint=['#ed8725','#365692','#a89cbd','#9c735a'][j];
    b.box(s,-w*.223+j*.291,.883,.049,.177,.208,.021,tint);
    b.face(s,-w*.204+j*.291,.883,.063,.026,.157,'#eef1ed')
   }
   for(let j=0;j<9;j++)b.box(s,(j-4)*w*.107,2.379,.061,.029,.065,.029,alloy)
  }
 }
 for(let [x,z,yaw] of [[-11.13,20.2,2.41],[-12.97,-29.48,.49],[12.23,-24.2,-.7],[-28.23,-8.14,1.45],[19.35,-2.34,-1.3]]){
  const f=pivot(x,z,yaw);
  b.box(f,0,.185,0,1.591,.288,.774,'#43454f','#646876');
  for(let s of [-1,1]){
   const g=f.at(0,.368*s,s>0?0:Math.PI);
   b.face(g,0,.991,0,1.376,1.421,'#2e3443');
   for(let v of [-1,1]){
    b.box(g,.341*v,.99,0,.675,1.398,.042,'#4b535d');
    b.box(g,.083*v,1.066,.043,.044,.192,.04,'#252b31');
    for(let y of [.465,1.468])b.box(g,.68*v,y,.037,.033,.139,.027,steel);
    for(let y of [.508,1.451])for(let i=0;i<6;i++){
     b.face(g,.353*v,y+.026*(i-2.3),.033,.437,.014,'#232939');
     b.face(g,.353*v,y+.026*(i-2.3)+.009,.035,.44,.004,'#697482')
    }
   }
   b.face(g,-.401,1.178,.033,.222,.087,'#98a2a5');b.face(g,-.401,1.152,.035,.219,.017,'#914c42')
  }
 }
 // Steel post shoes and reflector strips on the pavement edge.
 for(let {x,z,t}of [
  {x:-5.53,z:-19.72,t:.236},{x:7.624,z:-19.84,t:-.716},{x:-15.73,z:-27.22,t:.49},
  {x:-8.59,z:18.54,t:3.47},{x:6.67,z:18.03,t:2.74},{x:18.87,z:5.33,t:-2.456},
  {x:18.63,z:-5.1,t:-.973},{x:-28.54,z:-2.34,t:1.87}]){
  const f=pivot(x,z,t);
  for(let sign of [-1,1]){
   b.box(f,sign*.164,.17,0,.073,.25,.129,zinc);
   b.box(f,.051*sign,1.557,.231,.067,.246,.02,'#505664');
  }
  b.box(f,0,.133,0,.434,.073,.441,'#393947');
  for(let y of [.542,.618,.752])b.bar(f.p(0,y),f.p(0,y+.045),.179,y>.62?'#bfccc8':'#856b33',10);
  b.bar(f.p(.15,1.584,.144),f.p(.084,3.222,.026),.014,zinc,5);
  b.face(f,.013,2.163,.1,.13,.338,'#b2ae94');
  for(let i=0;i<4;i++)b.face(f,.014,2.13-.028*i,.103,.087,.009,blue);
  b.box(f,.007,2.992,-.218,.264,.371,.312,dark,steel)
 }
}

function ventilators(b,f,w,h,num){
 for(let k=0;k<num;k++){
  let x=w*((k+.5)/num-.5);
  b.box(f,x,h+.961,-1.18,w/num-.235,1.538,1.824,'#2a303c',zinc);
  b.face(f,x,h+.964,-.255,w/num-.386,1.351,'#121726');
  for(let j=0;j<11;j++)b.box(f,x,h+.344+j*.124,-.197,w/num-.367,.043,.129,steel);
  b.box(f,x-.276,h+1.899,-1.167,.659,.331,.664,blue,steel);
  for(let t of [-1,1])b.box(f,x+t*w/num*.392,h+.212,-.99,.126,.314,1.764,zinc)
 }
}
export function joinery(q){
 const {b,store,glassUV,glass,retail,posters,lamp}=q,rnd=random(90);
 curbstuff(q);
 // Service rails, end plates and gaskets. The upper floors of the shops
 // facing Center-gai are shallow recesses, angled away from each other.
 for(let [a,d]of [[[-49.02,-59.94],[-20.94,-45.78]],[[-16.8,-49.89],[-23.84,-82.26]]]){
  const {width:w,f}=frame(a,d),n=Math.round(w/2.46);
  ventilators(b,f.at(1,-.11),w*.72,26.476,5);
  for(let j=0;j<n;j++){
   const x=((j+.5)/n-.5)*w;
   b.box(f,x,2.06,.693,.081,3.89,.174,blue);
   for(let k=0;k<6;k++){
    let y=5.65+k*3.84;
    if(rnd()>.477){
     b.face(f,x,y,.338,w/n-.235,3.05,k>3?'#685951':'#988c91',store,retail[(j+2*k+3)%6]);
     b.face(f,x,y+1.107,.38,w/n-.397,.067,rnd()>.5?'#acaeae':'#be9653')
    }
    b.box(f,x,y,.407,.065,3.28,.163,blue);
    b.box(f,x,y+.742,.457,w/n-.17,.058,.12,steel);
    b.face(f,x,y-1.047,.498,w/n-.266,.021,'#808699')
   }
   b.box(f,x,2.976,.78,w/n-.182,.067,.313,'#462d31');
   b.box(f,x,3.129,.87,w/n-.266,.037,.09,'#fef7d6')
  }
  b.box(f,0,26.649,.39,w,.167,.723,blue,steel);
  for(let i=0;i<=n;i++)b.box(f,(i/n-.5)*w,27.362,.38,.075,1.365,.08,zinc);
  for(let y of [27.015,27.932])b.box(f,0,y,.378,w,.063,.073,steel);
  for(let i=0;i<7;i++)b.bar(f.p(-w*.489+.187*i,4.21,.587),f.p(-w*.489+.187*i,26.293,.582),.041,i%3===0?'#655551':zinc,5)
 }
 // Additional detail along both flanks of QFRONT. Thin mullions are kept
 // off the LED face itself; these little pools of light continue around it.
 for(let [a,d,i]of [[[13.3,-29.89],[26.92,-43.41],0],[[-6.36,-56.86],[-1.89,-37.42],1]]){
  const {f,width:w}=facing(a,d);
  let n=8;
  for(let k=0;k<n;k++){
   let x=((k+.5)/n-.5)*w;
   b.box(f,x,4.64,.394,.086,8.77,.242,'#46515b');
   for(let y of [2.92,4.02,7.764]){
    b.box(f,x,y,.382,w/n+.029,.051,.14,steel);
    b.box(f,x,y+.026,.442,w/n-.026,.012,.026,'#88736c')
   }
   b.box(f,x,5.62,.469,.037,3.19,.092,'#56586a');
   if((i+k)%3!==2){
    b.face(f,x-.477,6.92,.431,w/n*.481,.058,'#ffc985');
    lamp(f,x-.431,6.866,.525,'#fbc383',1.86,.168)
   }
  }
  for(let y of [4.01,10.32,14.88,24.36,39.561]){
   b.box(f,0,y,.261,w+.139,.14,.655,blue,'#677089');
   b.box(f,0,y+.071,.551,w+.17,.031,.119,steel)
  }
  for(let j=0;j<6;j++){
   let y=14.92+j*4.502;
   if(j%2===i)for(let k=0;k<4;k++){
    b.face(f,w*(.238-.036*k),y+.485,.391,.61,.036,j===0?'#e5a465':'#8494a4')
   }
  }
  for(let j=0;j<9;j++){
   let x=(j/8-.5)*w;
   b.box(f,x,40.13,.082,.141,1.11,.218,zinc)
  }
  for(let y of [39.711,40.631])b.box(f,0,y,.041,w,.055,.086,steel);
 }
 // Enclosed upper passage and layered shopfront at the corner behind the bus lane.
 for(let [a,d,h] of [[[27.1,-43.9],[58.65,-75.73],31.618],[[29.98,3.72],[42.31,13.49],34.59]]){
  const {f,width:w}=facing(a,d);
  ventilators(b,f.at(0,-1.874),w*.662,h,4);
  for(let k=0;k<7;k++){
   let x=w*((k+.5)/7-.5);
   for(let y of [11.221,15.207,21.193,27.175]){
    if(rnd()>.47&&w>25)b.face(f,x,y,.298,w/7-.128,2.75,'#777b81',store,retail[(k+1)%5])
   }
   b.box(f,x,h+.307,.437,.053,.876,.083,steel)
  }
  b.box(f,0,h+.742,.437,w,.066,.067,steel)
 }
}
