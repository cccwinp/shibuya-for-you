import {qfront} from './curtain.js';
import {concourse} from './station.js';
import {dogenzaka} from './arcade.js';
import * as T from 'three';
import {pivot,center} from './geometry.js';
import {frame,facing,survey,perimeter} from './land.js';
import {random} from './util.js';
const ice='#a2d4eb',paper='#fff4d7',metal='#404355',ink='#101c26',amber='#ffbc6c',red='#da3825',white='#f2fbfa';
export function landmarks(q){
 const {b,signs,glass,store,retail,posters,poster,line,glassUV,shop,block,lamp}=q;
 const rng=random(726);
 const label=(...args)=>signs.sign(...args);
 function beam(f,x,y,u,v,z,d=.068,c=metal){
  b.bar(f.p(x,y,z),f.p(u,v,z),d,c,5)
 }
 function grid(f,width,y,h,z,pitch=2,tint='#627583',rail=2.04){
  let n=Math.round(width/pitch);
  for(let i=0;i<=n;i++)b.box(f,width*(i/n-.5),y,z,.077,h,.165,tint);
  for(let j=0;j<h/rail;j++)b.box(f,0,y-h*.5+j*rail,z,width,.073,.176,tint)
 }
 function scaff(f,w,y,h,z,count=6,color='#40505c'){
  const span=w/count;
  for(let i=0;i<=count;i++){
   const x=span*i-w*.5;
   b.box(f,x,y+h*.5,z,.119,h,.18,color);
   if(i<count){beam(f,x,y,x+span,y+h,z,.044,color);beam(f,x+span,y,x,y+h,z,.044,color)}
  }
  for(let y0 of [y,y+h*.52,y+h])b.box(f,0,y0,z,w,.092,.17,color)
 }
 function obstruction(f,x,y,z){
  b.box(f,x,y,z,.154,.24,.15,'#ff3a2f');b.glow(f.p(x,y,z+.24),'#ff2310',1.19,.65,.29)
 }
 // QFRONT. The endpoints come from the south-facing wall in the 2025 ward model.
 // Only the shallow bowed glass skin sits beyond the measured wall chord.
 const a=[-1.89,-37.42],d=[13.3,-29.89],{f:Q,width:width}=frame(a,d);
 const R=34.3,angle=2*Math.asin(width/(2*R)),H=Q.at(0,-Math.sqrt(R*R-width*width/4));
 const arc=(depth,span,y,h,tint,m,uv)=>b.arc(H,R+depth,span/R,y,h,tint,m,uv,42);
 const along=(s,d=0)=>{let t=s/R;return H.at(Math.sin(t)*(R+d),Math.cos(t)*(R+d),t)};
 const S=R*angle;
 qfront(q,H,R,S,along,arc);
 // Side elevations face the streets at different angles.
 for(let [u,v] of [[d,[26.92,-43.41]],[[-6.36,-56.86],a]]){
  let {f,width}=facing(u,v);
  b.face(f,0,24.81,.087,width,29.38,'#93aebb',glass,glassUV(0));
  grid(f,width,24.85,29.65,.18,.88,'#526571',1.85);
  scaff(f,width,39.62,6.1,.021,8);
  q.trim.bar(f.p(-width/2,45.785,.063),f.p(width/2,45.785,.063),.048,'#647384',8);
  for(let j=0;j<=8;j++){
   let x=width*(j/8-.5);
   q.trim.box(f,x,45.703,.113,.215,.18,.133,'#515c70');
   q.trim.box(f,x,42.779,.117,.196,.177,.155,'#475162');
   q.trim.bar(f.p(x,45.683,.072),f.p(x,44.822,-.581),.036,'#3f4b55',5)
  }
  for(let n of [-1,1])shop(f,n*width/4,.146,width*.496,8.66,4,'#c5d4ed');
  label(f,0,9.57,.29,width,1.45,'T S U T A Y A',paper,'#1a2328','fine');
  q.panels?.panel(b,f,u===d?14:15,0,24.1,.426,width-.69,21.6);
  label(f,-width*.21,23,.375,2.04,20.42,'ＴＳＵＴＡＹＡ','#eceddf','#1b3043','bold')
 }
 centerGai(q,{label,grid,scaff,obstruction});
 station(q,{label,grid,scaff,obstruction,beam});
}

function centerGai(q,tools){
 const {b,signs,glass,store,retail,poster,line,glassUV,shop,block,lamp}=q;
 const {label,grid,scaff,obstruction}=tools;
 // The converging street walls, the short bevel and the receding entrance
 // are built from three separate measured edges. No square corner at TAISEIDO.
 const {f:F,width:w}=frame([-49.02,-59.94],[-20.94,-45.78]);
 const {f:E,width:ew}=frame([-20.94,-45.78],[-16.8,-49.89]);
 const {f:B,width:bw}=frame([-16.8,-49.89],[-23.84,-82.26]);
 const {posters}=q;
 const dark='#111623',joint='#222635',steel='#2b3040';
 for(let [f,ww] of [[F,w],[B,bw],[E,ew]]){
  b.box(f,0,13.23,-.21,ww+.06,26.46,.93,dark);
  b.box(f,0,26.45,.39,ww,.176,.52,steel);
  b.box(f,0,22.72,.4,ww,.123,.52,joint);
  const n=Math.round(ww/2.46);
  for(let i=0;i<n;i++){
   const x=((i+.5)/n-.5)*ww;
   for(let j=0;j<6;j++){
    let y=5.65+j*3.84;
    b.face(f,x,y,.301,ww/n-.22,3.28,(i*7+j*19)%9===0?'#505164':'#333747',glass,glassUV(1));
    b.box(f,x,y-1.68,.36,ww/n,.33,.29,'#282e3c');
    b.box(f,x,y+1.6,.37,ww/n,.12,.32,'#333441')
   }
   b.box(f,x-ww/n*.5,15.058,.43,.274,22.962,.38,steel);
  }
  let shops=Math.max(1,Math.round(ww/5.34));
  for(let j=0;j<shops;j++)shop(f,((j+.5)/shops-.5)*ww,.51,ww/shops,3.5,(j+1)%5,'#e4eff8');
  b.box(f,0,3.49,.49,ww,.217,.94,'#171f28');
  for(let y of [3.26,3.76])b.box(f,0,y,.981,ww,.045,.06,'#cbd4d8');
 }
 label(F,-w*.398,4.16,.99,w*.2,1.21,'三千里薬品','#11316b','#f8d848');
 label(F,-w*.155,4.16,.99,w*.277,1.21,'サンドラッグ',white,'#e23542');
 label(F,w*.14,4.16,.99,w*.31,1.21,'渋谷 西村',white,'#154e3d');
 label(F,w*.394,4.16,.99,w*.205,1.21,'フルーツパーラー',white,'#346746');
 label(F,9.091,10.02,1.015,1.303,9.1,'アイシティ',white,'#0e73a2');
 label(F,-10.51,11.63,1.03,2.35,13.16,'カラオケ',white,'#163f79');
 label(F,-6.38,12.76,.986,1.54,10.54,'うなぎ 松川',paper,'#802c23','serif');
 label(F,.21,7.08,.994,6.1,1.55,'お好み焼き','#ffdd96','#392b28','serif');
 // One steel return at the turn of the block. All three illuminated faces
 // share a baseline, a tangent and a 38 mm setback from the retaining lips.
 const bend=.447,bracket=4.035,anchor=6.19;
 const fruit=F.at(anchor,bracket,bend);
 const wingX=6.271,wingW=1.615,rim=5.287,base=14.28;
 // The end soffit is a real wedge, tied back to the columns of the building.
 for(let x of [-5.39,-2.73,.013,2.72,5.39]){
  const cap=fruit.p(x,0,-.47);
  const back=(y)=>F.p(anchor+Math.cos(bend)*x-Math.sin(bend)*.47,y,.438);
  for(let y of [13.15,17.918,21.972,25.139]){
   const front=[cap[0],y,cap[2]];
   b.bar(back(y),front,.129,steel,5);
   b.bar(back(y-.874),front,.058,'#445061',5)
  }
 }
 for(let x of [-5.394,5.4]){
  const a=y=>fruit.p(x,y,-.401);
  const back=y=>F.p(anchor+Math.cos(bend)*x-.18,y,.485);
  b.quad(a(12.81),back(12.81),back(25.29),a(25.29),'#171c2a');
  for(let k=0;k<30;k++){
   let y=13.+k*.411;
   b.bar(a(y),back(y),.044,'#374050',4)
  }
 }
 const soffit=u=>fruit.p(u,12.82,-.315);
 b.quad(soffit(-5.4),soffit(5.4),F.p(10.81,12.82,.54),F.p(1.1,12.82,.54),'#151824');
 b.box(fruit,0,19.056,-.199,10.851,12.517,.561,'#171825','#4a5261');
 poster(fruit,0,21.522,.107,10.372,7.051,3);
 label(fruit,0,16.13,.109,10.342,3.612,'FRUITS  PARLOR|渋谷 西村','#c4ffe0','#11533e','serif');
 label(fruit,0,13.552,.155,10.374,1.031,'フルーツパーラー','#ffe4dd','#ac1350');
 for(let d of [-1,1]){
  b.box(fruit,d*rim,19.054,.178,.175,12.44,.242,'#373c48');
  b.face(fruit,d*rim-.03,19.052,.302,.036,12.42,'#828997');
  for(let j=0;j<9;j++)b.box(fruit,d*rim,13.416+j*1.413,.312,.068,.171,.049,'#222837')
 }
 for(let y of [12.963,14.172,25.102,25.258]){
  b.box(fruit,0,y,.212,10.644,.114,.252,'#30384a','#757f88');
  b.face(fruit,0,y+.041,.342,10.624,.021,'#99a3a6')
 }
 // Projecting top service rail with downlights. The little kicker and the
 // access wire also give a depth cue on a long lens.
 for(let j=0;j<=7;j++){
  let x=(j-3.5)*1.457;
  b.box(fruit,x,25.356,.265,.065,.075,.621,'#6a7681');
  b.box(fruit,x,25.338,.553,.265,.107,.156,'#313743');
  b.face(fruit,x,25.317,.635,.21,.024,'#b4c9df');
  b.box(fruit,x,25.579,-.136,.033,.613,.035,'#4c5662')
 }
 for(let y of [25.542,25.873])b.box(fruit,0,y,-.135,10.319,.039,.037,'#525a63');
 label(F,-10.35,21.108,.97,7.73,1.801,'FRUITS  PARLOR','#d1dee6','#15272c','fine');
 label(B,-13.91,10.7,.872,1.62,12.01,'大盛堂書店',paper,'#131922','serif');
 label(B,-8.06,6.38,.96,4.52,1.72,'BOOKS','#f0f4fe','#374564');
 label(B,1.91,15.26,.969,1.81,12.48,'カラオケ',white,'#943135');
 // The steel rooftop frames are set back from the chamfer and directed
 // toward the busy east side of the crossing.
 const U=pivot(-39.48,-55.83,.587),G=pivot(-33.39,-59.877,.587),V=pivot(-27.56,-63.753,.587);
 for(let [f,ww,h] of [[U,5.702,7.36],[G,8.593,7.14],[V,5.03,9.76]]){
  scaff(f,ww,26.316,h+9.986,-.82,4,'#282933');
  b.box(f,0,31.36,-1.236,ww-.12,10.217,.57,'#10111c');
  for(let j=0;j<3;j++)b.box(f,0,27.292+j*2.97,-.623,ww,.11,.117,'#39394a');
  b.box(f,0,36.41+h*.5,-.493,ww,h-.43,.613,ink);
  for(let j of [-1,1])b.box(f,j*(ww*.5-.09),35.88+h*.5,-.47,.18,h,.27,'#67717e')
 }
 q.panels?.panel(b,U,16,0,41.882,.196,5.569,6.38);
 q.panels?.panel(b,G,17,0,41.327,.421,8.534,5.953);
 q.panels?.panel(b,V,18,0,41.121,.188,4.96,8.38);
 label(U,0,42.66,.11,5.61,4.765,'UC','#f5f9ff','#2c4cb7');
 label(U,0,39.343,.14,5.61,1.633,'VISA','#153688','#edf1ff');
 for(let k of [-1,1])label(G,2.164*k,41.327,.36,4.224,5.953,'損保|ダイレクト',white,k<0?'#14bcd8':'#e479a6');
 label(V,0,43.265,.117,4.97,4.393,'Hisamitsu',white,'#1b9fdd','serif');
 label(V,0,38.958,.117,4.97,4.061,'サロンパス',white,'#18bf8a');
 // Bookshop, brass base, sign supports and small rounded billboard head.
 const blades=fruit.at(wingX,0);
 b.box(blades,0,14.971,-.342,wingW+.222,20.637,.876,'#171d28');
 for(let j=0;j<5;j++){
  const y=5.223+j*4.86;
  b.bar(blades.p(0,y,-.73),F.p(12.07,y,.47),.146,'#333847',5);
 }
 for(let [y,h,s,fg,bg] of [[9.99,10.403,'もんじゃ焼',white,'#b70056'],[16.919,3.289,'お好み焼',paper,'#ab003e'],[21.938,6.513,'もんじゃ','#0e1529','#ebebea']]){
  label(blades,0,y,.163,wingW,h,s,fg,bg)
 }
 for(let u of [-1,1])b.box(blades,u*(wingW+.105)*.5,14.99,.185,.081,20.544,.137,'#495366');
 const P=E.at(-.36,.893,-.018),W=9.92;
 b.box(P,0,15.03,-1.35,W+.36,24.475,2.38,'#121622');
 for(let k of [-1,1]){
  b.box(P,k*(W*.5+.15),15.03,0,.195,24.52,.508,'#374655');
  b.face(P,k*(W*.5+.136),15.03,.265,.047,24.49,'#7d858c')
 }
 label(E,0,4.64,1.21,ew+.36,1.88,'大 盛 堂 書 店','#34405a','#f3f3df','serif');
 label(E,0,3.46,1.22,ew+.38,.464,'T A I S E I D O','#f9f2ec','#0a1223','fine');
 for(let i=-2;i<=2;i++)b.box(E,i*ew/4,1.76,.734,.081,3.32,.14,'#4a4043');
 label(P,0,6.822,.254,9.24,1.989,'DMM','#e4eafe','#080918');
 poster(P,0,11.073,.27,9.124,5.396,1);
 label(P,0,14.28,.301,9.156,.733,'TOKYO    /    35°39′ N',white,'#111523','fine');
 for(let j=0;j<5;j++)b.box(P,0,14.99+j*.286,.14,W+.12,.068,.16,'#222838');
 q.panels?.letters.panel(b,P,0,0,15.689,.37,9.65,1.769);
 poster(P,0,20.67,.316,W,5.6,2);
 q.panels?.panel(b,P,1,0,20.67,.373,W,5.6);
 q.panels?.panel(b,P,2,0,11.073,.317,9.124,5.396);
 q.panels?.panel(b,fruit,3,0,21.522,.165,10.463,7.051);
 // The takeover stitches the two narrow vision units across the fascia.
 q.panels?.panel(b,P,9,0,15.69,.511,9.86,15.57);
 q.panels?.panel(b,fruit,11,0,19.64,.205,10.374,10.719);
 label(P,0,24.368,.345,W,1.789,'Rakuten','#eee6f6','#97134d');
 label(P,0,17.329,.34,W,1.053,'Rakuten   Vision',white,'#7f132f','fine');
 lamp(P,0,24.433,.66,'#c82155',7.23,.107);
 lamp(P,0,19.8,.63,'#53b9f9',7.59,.132);
 // Entrance to Center-Gai, set back behind Inokashira-dori.
 const gate=frame([-17.8,-56.4],[-7.02,-58.2]).f;
 for(let k of [-1,1]){
  b.bar(gate.p(k*5.4,.18),gate.p(k*5.4,7.2),.125,metal,8);
  b.box(gate,k*5.4,5.67,0,.34,2.05,.31,red)
 }
 label(gate,0,6.64,.15,10.97,.98,'渋谷センター街','#ffdcc5','#28323e');
 // West department store and layered, receding office fins behind QFRONT.
 const {f:S,width:ws}=facing([27.1,-43.9],[58.65,-75.73]);
 b.face(S,0,17.6,.1,ws,27.8,'#a2aeb8',glass,glassUV(3));
 grid(S,ws,18.8,26.34,.26,1.06,'#657381',3.88);
 for(let k=0;k<6;k++)shop(S,((k+.5)/6-.5)*ws,.25,ws/6,5.92,k%4,'#c5dbea');
 label(S,-ws*.37,29.32,.39,8.51,3.8,'SEIBU','#f4f9ff','#12577f','fine');
 label(S,-ws*.39,16.41,.441,6.82,16.39,'西武渋谷店','#def7ff','#246f95','serif');
}


function station(q,tools){
 const {b,signs,glass,store,retail,poster,line,glassUV,shop,block,lamp}=q;
 const {label,grid,scaff,obstruction,beam}=tools;
 // Narrow black glazed block on the point, with a separate white return
 // facing Inokashira-dori. The small radius down the corner belongs to this wing.
 const {f:M,width:mw}=facing([27.76,-7.31],[60.94,-40.45]);
 const {f:C,width:cw}=facing([29.98,3.72],[27.76,-7.31]);
 const {f:L,width:lw}=facing([29.98,3.72],[42.31,13.49]);
 const soft='#747582',soot='#0b111c',dark='#1a202a',bright='#ffd577';
 b.face(M,0,16.22,.25,mw,32.41,'#77767c');
 const x0=mw*.5;
 for(let i=0;i<23;i++){
  const u=mw/23,x=(i-11)*u;
  let t=.181+.088*Math.sin(i*.42)+.011*Math.sin(i*15.1);
  for(let j=0;j<12;j++){
   let intensity=t*(1.13-.24*Math.cos(j*.611))+.006*Math.sin(i*j);
   b.face(M,x,6.51+2.234*j,.284,u-.034,2.206,new T.Color(intensity*.94,intensity,intensity*1.11))
  }
 }
 for(let y of [19.51,23.66,27.8]){
  const w=mw*.716,x=x0-.52*w;
  b.box(M,x,y,.372,w,.976,.23,soot);
  for(let j=-8;j<=8;j++){
   b.box(M,x+j*w/17,y,.498,.028,.968,.057,soft);
   if((j+Math.round(y))%4===0)b.face(M,x+(j-.5)*w/17,y,.493,w/17-.09,.805,'#444659')
  }
  b.face(M,x,y-.511,.503,w,.076,'#a5a0a0')
 }
 // Shaft, louvres and shop windows at the back of the white wing.
 for(let i=0;i<7;i++){
  let y=6.87+i*3.61;
  b.face(M,-x0+11.49,y,.41,2.71,1.39,'#12192a');
  for(let j=0;j<8;j++)b.box(M,-x0+11.49,y-.61+.176*j,.436,2.7,.046,.089,'#53515e');
 }
 for(let j=0;j<4;j++){
  const x=-x0+(j+.5)*2.37;
  b.face(M,x,16.5,.44,2.23,29.4,'#abb4c5',glass,glassUV(j%2));
  b.box(M,x-1.153,16.42,.55,.181,30.4,.42,soft);
 }
 for(let i=0;i<9;i++){
  let x=((i+.5)/9-.5)*mw;
  shop(M,x,.49,mw/9,4.56,[3,1,0,0,1,3,4,2,0][i],'#d5dceb');
 }
 const doors=M.at(x0-20.3,.67);
 b.box(doors,0,8.16,0,12.9,11.11,.63,'#161e2b');
 for(let k=0;k<3;k++){
  b.face(doors,(k-1)*4.15,6.01,.341,4.03,11.83,'#8692b3',store,retail[k===0?4:k]);
  b.box(doors,(k-1)*4.15-2.039,6.69,.453,.21,12.89,.53,'#364459');
 }
 label(doors,0,11.941,.59,12.692,1.45,'M A G N E T',white,'#0b1018');
 b.box(doors,0,5.56,1.43,13.81,.33,2.47,'#192333');
 b.box(doors,0,5.36,2.48,13.57,.071,.074,white);
 for(let j=0;j<8;j++)lamp(doors,j*1.643-5.76,5.26,2.49,'#a2dfff',2.23,.204);
 for(let j=0;j<4;j++){
  const x=x0-12.06+2.78*j;
  b.box(M,x,5.594,.768,.21,10.89,.47,'#70757c');beam(M,x,3.62,x+2.733,8.57,.884,.063,'#949396');
  beam(M,x,8.57,x+2.733,3.62,.879,.058,'#949396')
 }
 b.box(M,x0-7.8,8.52,1.72,10.29,.37,2.84,'#333441');
 label(M,x0-8.03,9.44,1.02,6.4,1.47,'MAGNET',bright,'#262029');
 // Vertical fabric banner suspended between projecting service rails.
 const banner=M.at(x0-7.47,.896);
 b.box(banner,0,20.05,0,3.804,18.483,.14,soot);
 label(banner,0,20.053,.095,3.71,18.25,'渋 谷 音 楽 祭',paper,'#28518a','serif',false);
 for(let j of [-1,1]){
  b.bar(banner.p(2.061*j,10.726,.101),banner.p(2.061*j,29.414,.101),.046,'#9b938b');
  b.box(banner,0,20.07+9.21*j,.18,4.25,.154,.256,metal)
 }
 for(let [f,w] of [[C,cw],[L,lw]]){
  b.box(f,0,17.295,-.173,w,34.59,.912,soot);
  for(let j=0;j<2;j++)b.face(f,0,9.28+16.67*j,.33,w,16.83,'#737d9b',glass,glassUV(0));
  grid(f,w,17.76,33.601,.454,1.74,'#39414d',1.91);
  for(let j=0;j<3;j++){
   let x=w*(j-1)/3;shop(f,x,.53,w/3,4.22,j===1?4:2,'#ece4d8');
   lamp(f,x,4.31,.878,'#ffc3ab',2.26,.182)
  }
  b.box(f,0,5.146,.827,w,.313,1.35,soot);
  for(let j of [5.135,6.52,7.92])b.box(f,0,j,1.54,w,.056,.171,'#a2b3b7');
  label(f,0,5.97,1.57,w*.79,.899,'MAGNET   by SHIBUYA109',white,soot,'fine');
 }
 const mid=C.at(.111,.73);
 b.box(mid,0,20.637,.178,9.975,19.22,1.22,'#1a1a21','#44404a');
 b.face(mid,0,20.72,.798,8.72,16.954,'#0b0e14');
 for(let x of [-4.73,4.73])b.box(mid,x,20.64,.88,.522,19.24,.313,'#2f3039');
 poster(mid,0,18.18,1.018,8.64,4.8,6,'#161b22');
 q.panels?.panel(b,mid,7,0,18.18,1.083,8.64,4.8);
 q.panels?.panel(b,mid,10,0,20.606,1.21,8.854,18.712);
 q.panels?.panel(b,banner,12,0,20.053,.17,3.717,18.25);
 q.panels?.panel(b,M,20,x0-19.44,22.72,.787,16.1,17.53);
 label(mid,0,14.533,1.029,7.52,.582,'109   FORUM   VISION','#eae9ff','#121622','fine',false);
 label(mid,0,25.494,1.047,8.354,1.924,'MAGNET','#ffe4a0','#131619','serif',false);
 label(mid,0,24.03,1.036,4.118,.568,'by SHIBUYA109','#f5c48b','#151419','fine',false);
 for(let j of [-1,1]){
  for(let k of [0,1,2])beam(mid,j*(.403+.16*k),27.1+k*.38,j*(1.422+.16*k),28.063+k*.38,1.09,.128,bright);
  lamp(mid,j*1.615,25.54,1.22,'#ffad51',3.97,.25)
 }
 const wing=L.at(-lw*.5+1.93,.813);
 for(let j=0;j<5;j++){
  let h=30.26-j*3.4;
  label(wing,0,h,0,3.68,3.18,['レイク','アイフル','PROMISE','渋谷店','Café'][j],white,['#268556','#b22631','#cd773b','#254f83','#66191d'][j]);
 }
 const drum=pivot(30.127,-7.878,-2.192),r=2.723;
 const curve=(y,h,d,tint,mat=b.solid,uv,a=2.32)=>b.arc(drum,r+d,a,y,h,tint,mat,uv,32);
 curve(19.914,22.37,.061,'#939094');
 curve(26.607,1.232,.097,'#1b2437');
 for(let j=-4;j<=4;j++){
  const a=j*.233,f=drum.at(Math.sin(a)*(r+.133),Math.cos(a)*(r+.133),a);
  b.box(f,0,26.64,0,.073,1.29,.097,'#656465');
  if(j%3===0){b.box(f,0,26.909,.015,.295,.167,.064,'#ffd995');lamp(f,0,26.829,.233,'#ffb85d',1.34,.284)}
  b.box(f,0,31.999,.04,.066,2.08,.068,metal)
 }
 curve(17.737,15.099,.184,'#26344f');
 curve(20.576,9.132,.21,'#fff3db',signs.mat,signs.label('ＴＯＫＹＯ',.51,'#eadebb','#193e54','fine'),1.844);
 q.panels?.arc(b,drum,13,r+.274,2.03,17.737,15.042);
 curve(12.995,5.362,.212,'#e6b9b9',q.posters[4],undefined,2.039);
 for(let y of [10.19,25.54,28.12,31.12,32.29,33])curve(y,.143,.307,'#757982');
 const ad=pivot(27.99,-9.04,-2.06);
 b.box(ad,0,6.481,-.169,7.69,5.899,.749,'#882d3a');
 label(ad,0,8.942,.333,7.381,.893,'Glico',white,'#ba2434','serif',false);
 b.face(ad,0,6.419,.287,6.457,3.713,'#eac6d5',q.posters[2]);
 q.panels?.panel(b,ad,8,0,6.419,.317,6.457,3.713);
 label(ad,0,3.357,.511,6.858,.673,'渋谷駅前','#073b5e','#d9d6b6','fine');
 for(let j=0;j<4;j++){
  b.box(ad,(j-1.5)*1.612,9.7,.947,.464,.105,.67,metal);
  lamp(ad,(j-1.5)*1.612,9.8,.966,bright,1.513,.289)
 }
 scaff(M,mw,32.49,1.34,.1,31);
 for(let j=0;j<7;j++){
  let x=mw*(j/7-.5);
  b.bar(M.p(x,32.6),M.p(x,35.3),.051,metal);
  b.box(M,x,35.186,.085,.49,.34,.269,metal)
 }
 obstruction(C,-cw*.47,35.18,-.31);

 dogenzaka(q);
 concourse(q,tools);
}
