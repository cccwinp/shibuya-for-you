import * as T from 'three';
import {random,backdrop,tex,TAU} from './util.js';
import {facing} from './land.js';
import {pivot} from './geometry.js';
import {Signs} from './marquees.js';
const iron='#151d25',bone='#fff0d0';
function dining(room,level,compact){
 const c=backdrop(1368,234,compact),rnd=random(537+room+level*247),cold=room===2,lit=room===1;
 const sky=c.createLinearGradient(0,0,0,234);
 let hues=cold?['#17202d','#424558','#363d55','#171d2d']:lit?['#261f21','#705a50','#a78869','#242334']:['#121c2e','#373342','#685951','#1c2130'];
 hues.forEach((color,k)=>sky.addColorStop([0,.34,.66,1][k],color));
 c.fillStyle=sky;c.fillRect(0,0,1368,234);
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function oval(x,y,w,h,col,rad=0){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,rad,0,TAU);c.fill()}
 for(let x=0;x<1412;x+=98){
  rect(x,0,3,234,'#10172280');
  for(let k=0;k<6;k++){let t=x+8+k*13;rect(t,50,2,112,'#1a222752');rect(t+1,57,1,108,'#c6b89826')}
  if(rnd()>.48){
   rect(x+6,42,76,102,'#1a19255c');
   for(let y=0;y<4;y++){
    rect(x+5,68+y*22,88,3,'#261b235d');
    for(let j=0;j<14;j++)rect(x+6+j*6,58+y*22,2+rnd()*4,6+rnd()*9,rnd()>.5?'#d7a56960':'#4c3734b7')
   }
  }
  if(cold){
   if(rnd()>.43)rect(x+13,27,62,3,'#f3e4ff94');
   rect(x+4,0,88,224,rnd()>.38?'#06112779':'#2e427328');
   if(rnd()>.71)for(let y=12;y<221;y+=6)rect(x+4,y,87,2.6,'#9fbcee42');
   continue
  }
  let h=37+rnd()*37;rect(x+44,0,1.8,h,'#38282b');
  let spot=c.createRadialGradient(x+45,h+2,0,x+45,h+2,73);
  spot.addColorStop(0,lit?'#ffdf9be1':'#e0c492b0');spot.addColorStop(.12,'#ffd48d54');spot.addColorStop(1,'#ff8c4300');rect(x-35,h-82,160,169,spot);
  oval(x+45,h,8.2,4.2,'#ceaa79');oval(x+45,h+2,6.45,2.6,'#fff3c6')
 }
 // Figures seated behind the curved glass.
 for(let x=-5;x<1380;x+=34+rnd()*39){
  let y=109+rnd()*28,k=.88+(rnd()-.5)*.29;
  let skin=rnd()>.48?'#513d3c':'#28242b',body=['#22202b','#312936','#222a33','#302c38','#28232d','#181a26'][Math.floor(rnd()*6)];
  if(cold&&rnd()>.16)continue;
  if(rnd()>(level===3?.71:.93))continue;
  let face=rnd()<.5?1:-1;
  oval(x,y,10*k,13*k,skin,-.14*face);oval(x-3*face,y-4,11*k,(11+rnd()*8)*k,'#191921');
  rect(x-6,y+5,11,21,skin);oval(x,y+47,20*k,32*k,body,.12*face);
  oval(x+16*face,y+44,8,24,body,-.89*face);
  if(rnd()>.69)rect(x+18*face,y+19,7,13,'#b8d4da9e');
  rect(x-22,y+51,43,39,'#121724ba')
 }
 rect(0,182,1368,7,'#121523');rect(0,182,1368,1.6,'#b1976f');
 for(let x=0;x<1368;x+=42)if(rnd()<.62){rect(x,173,7,9,'#dfc4a066');rect(x-2,172,11,2,'#e6dcc58e')}
 rect(0,197,1368,37,'#1f2637c8');
 for(let j=0;j<8;j++){
  let x=rnd()*1368,grad=c.createLinearGradient(x-53,0,x+67,0);
  grad.addColorStop(0,'#799bff00');grad.addColorStop(.47,j%2?'#81bfff25':'#ed779922');grad.addColorStop(1,'#799bff00');rect(x-60,0,140,234,grad)
 }
 if(cold){
  for(let j=0;j<3;j++){
   const x=156+rnd()*1150,beam=c.createLinearGradient(x-107,0,x+72,0);
   beam.addColorStop(0,'#729eff00');beam.addColorStop(.472,'#9fb9fd57');beam.addColorStop(1,'#8daaff00');
   rect(x-107,0,197,234,beam)
  }
  for(let j=0;j<18;j++){
   const x=rnd()*1358,y=46+rnd()*63;
   rect(x,y,7+rnd()*41,1.8,'#ffeec671')
  }
 }
 for(let k=0;k<28;k++){
  let x=k*49;rect(x,0,5,234,'#101c26');rect(x+4,0,1,234,'#9eb0ba60');rect(x+6,0,36,234,'#34549b0a')
 }
 return tex(c.canvas)
}

export function dogenzaka(q){
 const {b,signs,store,lamp,poster,posters,retail}=q;
 const print=new Signs(b,true);
 const rooms=[0,1,2,1,2,2].map((m,i)=>b.use(dining(m,i,q.small)));
 rooms.forEach(m=>m.userData.surface=3);
 // Round glass between the two surveyed street faces.
 const R=10.65,F=pivot(-56.85,-17.35,1.866),span=1.866;
 const at=(s,d=0)=>F.at(Math.sin(s)*(R+d),Math.cos(s)*(R+d),s);
 const arc=(y,h,color,mat=null,rect,d=.1,sweep=span)=>b.arc(F,R+d,sweep,y,h,color,mat||b.solid,rect,56);
 const type=(y,h,w,s,fg,bg,kind='bold',d=.415)=>arc(y,h,'#fffaf0',signs.mat,signs.label(s,w/h,fg,bg,kind),d,w/(R+d));
 arc(15.92,31.84,iron);
 for(let j=0;j<9;j++){
  const y=2.05+j*3.42;
  if(!j)arc(y,3.65,'#fce2eb',store,retail[5],.153);
  else arc(y,3.41,['','#d1c5ca','#c6becd','#c3b6bf','#65758e','#7d83a1','#737d99','#778398','#8896ae'][j],rooms[[0,0,1,3,5,4,2,4,2][j]],undefined,.143);
  arc(y+1.635,.186,iron,null,undefined,.261);
  arc(y+1.54,.043,'#5c5a66',null,undefined,.269);
  arc(y-1.405,.043,'#4a4b52',null,undefined,.273)
 }
 for(let i=0;i<=22;i++){
  let f=at(span*(i/22-.5),.223);
  b.box(f,0,15.62,0,i%3?.058:.139,31.14,.157,'#222936');
  b.face(f,.015,15.62,.081,.017,31.14,'#6b687a');
  if(i%4===0)lamp(f,0,2.32,.21,'#efbb79',2.45,.158)
 }
 for(let j=0;j<7;j++){
  let f=at((j-3)*.254,.363);b.box(f,0,1.73,0,.267,3.46,.288,'#63534a');b.face(f,.086,1.73,.149,.056,3.46,'#bf9d61')
 }
 type(3.84,1.02,17.32,'L’OCCITANE    EN    PROVENCE','#e7ddcf','#2d222b','serif');
 type(6.91,.963,14.2,'Café　 L’OCCITANE　　／　2F',bone,'#261f22','fine');
 type(11.44,1.324,7.014,'焼 肉　Ushio',bone,'#181b21','serif');
 // Keep the last glyph on the street-facing half of this unusually tight radius.
 q.panels?.letters.arc(b,F.at(0,0,-.405),2,R+.471,.986,15.673,1.917);
 type(21.16,1.372,19.8,'Caféレストラン　ガスト　7F','#fff2bc','#181b23');
 type(19.906,.982,16.871,'7F　ガスト　　 ガスト 　Café','#c3bbae','#151823');
 type(23.659,.96,10.977,'コンタクト　 ８Ｆ','#e0cbb9','#181a23','fine');
 type(29.31,1.927,20.095,'9F　しゃぶ葉　 9F　しゃぶ葉','#311e25','#d6cdd3','serif');
 type(30.63,.684,16.916,'しゃぶしゃぶバイキング　　9F','#e45f76','#181822','fine');
 // Public Shibuya Ekimae Vision dimensions, independent of the roof slab.
 // Its developed width is measured around the rounded corner.
 const rise=16.32,bottom=31.186,top=bottom+rise,depth=21.6/span-R;
 arc(bottom+rise/2,rise+.342,'#10121b',null,undefined,depth-.09,span+.026);
 arc(bottom+rise/2,rise,'#f1f5ff',posters[5],undefined,depth);
 // The corner turns by more than 100 degrees. Follow the convex sign
 // with two independently framed exposures on its two readable faces.
 const visible=1.041;
 q.panels?.arc(b,F.at(0,0,-(span-visible)/2),4,R+depth+.031,visible,bottom+rise/2,rise);
 q.panels?.arc(b,F.at(0,0,visible/2),23,R+depth+.031,span-visible,bottom+rise/2,rise);
 for(let y of [top+.138,bottom-.15])arc(y,.179,'#464652',null,undefined,depth+.06,span+.022);
 // Return edges on the curved sign. The inner black lip must not
 // encroach on the visible pixels of either programme.
 const lip=(i,y,z)=>at((i/36-.5)*(span+.021),depth+z).p(0,y,0);
 for(let i=0;i<36;i++){
  q.trim.bar(lip(i,top+.229,.077),lip(i+1,top+.229,.077),.048,'#576475',8);
  q.trim.bar(lip(i,bottom-.21,.085),lip(i+1,bottom-.21,.085),.035,'#515867',6);
  if(i%2===0)q.trim.box(at((i/36-.5)*span,depth),0,top+.155,.091,.129,.159,.151,'#404955')
 }
 for(let k=0;k<19;k++){
  const f=at((k/18-.5)*span,depth);
  b.box(f,0,bottom+rise/2,-.68,k%3?.084:.138,rise+.33,1.246,'#202430');
  if(k===0||k===18)b.box(f,0,bottom+rise/2,.012,.129,rise+.38,.217,'#30333c')
 }
 for(let e of [-1,1])b.box(at(span*.5*e,depth),0,bottom+rise/2,-.979,.147,rise+.37,2.15,'#1c2332');
 for(let [end,d,wide]of [[at(-span*.5,.18),[-71.84,15.61],true],[at(span*.5,.18),[-62.14,-31.02],false]]){
  const v=end.p(0,0),{f,width:w}=facing([v[0],v[2]],d);
  b.face(f,0,15.8,.065,w,31.63,iron);
  for(let k=0;k<9;k++){
   const y=2.05+k*3.42,n=wide?2:1;
   for(let u=0;u<n;u++)b.face(f,((u+.5)/n-.5)*w,y,.105,w/n,3.32,k<5?'#6b6e85':'#697180',k===0?store:rooms[k===1?0:2],k===0?retail[0]:undefined);
   b.box(f,0,y+1.69,.177,w,.229,.26,'#454958');
  }
  for(let k=0;k<=Math.ceil(w/1.95);k++)b.box(f,w*(k/Math.ceil(w/1.95)-.5),15.64,.156,.16,31.24,.25,'#323442');
  if(wide){
   const tx=w/2-3.2;
   signs.sign(f,tx-.965,18.003,.621,1.978,16.892,'アイシティ','#f5f2e6','#197da0');
   signs.sign(f,tx+.965,18.003,.627,1.986,16.892,'コンタクト','#f9f6ee','#1f87ae');
   signs.sign(f,tx,28.046,.635,3.929,3.061,'eyecity','#174574','#b7daed','fine');
   signs.sign(f,tx,30.2,.64,3.927,1.184,'当ビル5F','#f2ffff','#9f3447');
   signs.sign(f,w/2-.417,22.52,.69,.867,8.624,'アイシティ','#ebfcff','#244ba3');
   signs.sign(f,w/2-.417,27.5,.69,.864,1.34,'5F','#181941','#f5f2ff');
   signs.sign(f,-w*.023,29.146,.49,w*.686,2.693,'美容スキンクリニック',bone,'#a44569');
   signs.sign(f,-w*.023,26.318,.494,w*.686,2.779,'美容外科','#f2c4df','#812457','serif');
   b.box(f,0,bottom+rise/2,-.188,w+.182,rise+.24,1.493,iron);
   b.face(f,0,bottom+rise/2,.578,w-.117,rise-.128,'#d5e2ee',posters[4],[.022,.023,.931,.98]);
   for(const [j,id] of [[-1,21],[0,5],[1,22]])
     q.panels?.panel(b,f,id,j*(w-.117)/3,bottom+rise/2,.619,(w-.127)/3,rise-.128);
   for(let k=0;k<12;k++){
    const x=w*((k+.5)/12-.5);
    b.box(f,x,bottom-.06,.985,.095,.087,.985,'#384450');
    b.box(f,x,bottom+.18,1.385,.387,.122,.194,'#6c7782');
    b.face(f,x,bottom+.194,1.493,.257,.073,'#cdedff');lamp(f,x,bottom+.206,1.524,'#d6f6ff',.847,.142)
   }
   for(let y of [top+.16,bottom-.112])b.box(f,0,y,.642,w+.09,.147,.284,'#1e2433');
  }else{
   signs.sign(f,.84,16.351,.72,4,25,'渋谷駅前ビル',bone,'#901938');
   b.box(f,0,bottom+rise/2,-.384,w,rise+.25,.94,'#151725');
   for(let k=0;k<7;k++)b.box(f,0,bottom+k*2.657,.113,w,.145,.123,'#373842');
   signs.sign(f,-.39,5.16,.54,w-.96,1.75,'L’OCCITANE','#f5e9d0','#182831','serif')
  }
 }


 // SHIBUYA109 sits in the fork, well beyond the front row.
 // Cylindrical, jointed brushed-metal front of 109.
 const core=pivot(-113.89,-85.26,.943),rad=7.412;
 const wrap=(y,h,tint,m=null,uv,width=3.87,d=.03)=>b.arc(core,rad+d,width,y,h,tint,m||b.solid,uv,64);
 const drum=backdrop(736,1024,q.small,true);
 let g=drum.createLinearGradient(0,0,736,0);
 for(let [a,c] of [[0,'#171621'],[.17,'#27232d'],[.5,'#393442'],[.69,'#453848'],[.79,'#393543'],[1,'#161724']])g.addColorStop(a,c);
 drum.fillStyle=g;drum.fillRect(0,0,736,1024);
 let ticks=random(12);
 for(let i=0;i<3600;i++){
  drum.fillStyle=ticks()>.49?'#7a6e851a':'#0e121820';
  drum.fillRect(ticks()*736,ticks()*1024,.3+ticks()*37,.31+ticks()*.87)
 }
 for(let x=14;x<736;x+=24.4){drum.fillStyle='#15182345';drum.fillRect(x,0,.56,1024)}
 for(let y of [14,213,465,696,817,935,1016]){
  drum.fillStyle='#1b1526';drum.fillRect(0,y,736,3.1);drum.fillStyle='#af95a649';drum.fillRect(0,y+4,736,1.81)
 }
 drum.textAlign='center';drum.fillStyle='#f243ff';drum.font='900 111px Arial';drum.shadowColor='#ff05ff';drum.shadowBlur=15;
 drum.fillText('109',368,132,196);drum.fillText('109',368,132,196);
 drum.font='bold 27px Arial';drum.shadowBlur=7;drum.fillStyle='#fff4ff';drum.fillText('S H I B U Y A',368,181,165);
 wrap(17.58,35.21,'#fafbff',b.use(tex(drum.canvas)));
 wrap(34.962,.169,'#5f5562',null,undefined,3.7,.132);
 wrap(14.16,9.286,'#d8cce4',posters[7],undefined,1.677,.148);
 q.panels?.arc(b,core,6,rad+.222,1.677,14.16,9.286);
 wrap(5.083,4.601,'#8593ba',store,retail[3],2.6,.15);
 wrap(7.717,.684,'#fff4fc',signs.mat,signs.label('S H I B U Y A    1 0 9',15.2,'#eadfea','#141622'),1.82,.161);
 b.glow(core.p(0,32.226,rad+.731),'#ec01ff',6.71,.137);

 const frames=[
  [[-67.8,-34],[-74.65,-38.4],12.6,'カラオケ','#fe514c'],
  [[-77.7,-40.47],[-88.83,-45.15],28.34,'ビックカメラ','#de3c31'],
  [[-89.42,-45.41],[-98.4,-48.84],17.82,'薬局','#03a9bb'],
  [[-99.1,-48.43],[-109.13,-51.48],14.63,'道玄坂','#f1b235'],
  [[-54.46,-61.93],[-70.18,-76.76],37.6,'西村フルーツ','#558659'],
  [[-67.87,-70.49],[-76.4,-80.21],22.36,'本店','#bc3f49'],
  [[-77.81,-82.66],[-87.89,-99.74],29.59,'道玄坂ビル','#be404a']
 ]; 
 let n=0;
 for(let [a,d,h,name,color] of frames){
  const {f,width:w}=facing(a,d);
  for(let j=0;j<3;j++){
   let x=(j-1)*w/3;
   print.sign(f,x,8.29+j*2.91,1.16,w*.305,7.03+j*2.17,j===0?name:j===1?'渋谷店':'カフェ',j%2?color:'#f4f4e9',j%2?'#ffeede':color);
   for(let k=0;k<3;k++){
    b.face(f,x,2.16+k*1.84,1.44,w*.32,1.08,k%2?'#ffe0bb':'#bac4ef');
    lamp(f,x,2.22+k*1.79,1.62,k%2?'#fa473b':'#c5efff',3.72,.39)
   }
  }
  print.sign(f,0,h-.67,.96,w,h>20?4.38:2.54,name,bone,color,'bold');
  if(h>20)poster(f,0,h-6.86,1.11,w*.917,7.85,[0,0,2,3,5,0,0][n]);
  n++
 }
 // Independent stacks of tiny projecting fascia signs. Each one stands on
 // a different frontage, converging on the fork rather than on the lens.
 const ads=new Signs(b,true),paint=random(755);
 const words=['B1   酒場','居酒屋','SHIBUYA','眼鏡','珈琲','新　星','喫茶店','貸会議室','神戸牛','カフェ','アイシティ','チケット','カメラ','旅行','1F　受付'];
 function stack(x,z,yaw,w,h,word,bg,tone,kind=0){
  const f=pivot(x,z,yaw),n=Math.ceil(h*.216);
  b.box(f,0,h*.5,-.589,w+.25,h,1.042,'#192031');
  let y0=3.21;
  for(let side of [-1,1])b.box(f,w*.506*side,h*.49,.028,.084,h*.99,.111,'#655b63');
  for(let k=0;k<n;k++){
   const dh=h*(kind?.064:.083);
   let col=['#ebfbff','#005593','#ec5a46','#ffffff','#ffcc54','#2983cf','#134476'][(k+kind*2)%7];
   ads.sign(f,0,y0+dh*.493,.087,w*.95,dh*.832,words[Math.floor(paint()*words.length)],k%2?'#eaf6ff':'#372137',col,'bold',false);
   y0+=dh
  }
  if(y0<h-2.146)ads.sign(f,0,(h+y0)*.5,.093,w*.921,h-y0,word,tone,bg,'bold',false);
  else ads.sign(f,0,h-1.12,.144,w*.93,2.23,word,tone,bg,'bold',false);
  for(let k=0;k<3;k++)b.face(f,(k-1)*w*.301,1.753,.205,w*.272,2.601,k===0?'#dfd8f4':'#ec9f98');
  lamp(f,0,h-4.1,.2,bg,w*1.94,.35);
  lamp(f,0,4.21,.436,'#a1c7ff',w*1.558,.42)
 }
 stack(-68.071,-35.353,1.283,2.42,19.23,'薬　局','#f2cb28','#1b3c8e',1);
 stack(-77.41,-43.14,1.202,2.51,20.712,'ビックカメラ','#bf2240','#fff7e4');
 stack(-91.91,-49.61,1.417,3.41,17.61,'サロン','#112851','#a0dcff',1);
 stack(-109.5,-54.136,1.32,3.85,24.7,'花    菱','#272038','#f4cb77',2);
 stack(-122.24,-77.21,.96,4.18,30.31,'花　菱','#221829','#eebf5b',2);
 stack(-129.04,-79.84,1.2,5.761,20.912,'アイフル','#cd143d','#fff5e6',0);
 stack(-109.631,-94.376,.347,4.498,29.38,'内　科','#204794','#edfdff',2);
 stack(-112.982,-99.87,.542,3.411,25.012,'コンタクト','#c24047','#fff5cd',0);
 stack(-78.129,-81.54,.601,3.19,26.822,'渋谷クリニック','#bf1236','#fffee7',1);
 stack(-73.71,-74.338,.56,2.458,29.214,'ビル','#a10737','#ffecfd');
 stack(-60.781,-67.782,.49,3.977,24.332,'眼科','#1563a7','#fdfcff',1);
 stack(-57.059,-63.423,.58,2.887,18.918,'薬局','#a9eaff','#112a6d',1);
 const rooftop=pivot(-78.416,-82.03,.746);
 b.box(rooftop,0,29.818,-1.983,11.296,10.718,4.923,'#171321');
 b.face(rooftop,0,32.041,.632,11.064,6.228,'#faebff',posters[6]);
 ads.sign(rooftop,0,27.756,.662,10.95,1.61,'S H I B U Y A','#fbf7fe','#172342');
 for(let i=0;i<6;i++){
  let x=-102.648-i*3.957,z=-91.757-i*3.298;
  const f=pivot(x,z,.653);b.box(f,0,15.619,-2.768,4.16,31.33,3.331,'#2a2535');
  for(let k=0;k<6;k++){
   const y=3.859+k*3.75;
   b.face(f,0,y,-1.07,3.261,3.366,k%2?'#9d94f4':'#f1b350',store,retail[(k+2)%4]);
   b.box(f,0,y+1.73,-.98,3.998,.134,.41,'#596081')
  }
  if(i%2===0)ads.sign(f,0,21.683,-.668,3.16,17.06,i===4?'カラオケ':'センター街','#f9fff8',i===0?'#b8104c':'#273f84')
 }
 // Real fork at the foot of 109. Recess the ground floor between the two roads.
 for(let [a,d,h,k]of [
  [[-114.72,-79.49],[-154.44,-92.94],32.57,0],
  [[-107.58,-84.21],[-118.23,-110.44],31.81,1]
 ]){
  const {f,width:w}=facing(a,d);
  let n=Math.ceil(w/3.24);
  for(let i=0;i<n;i++){
   let x=w*((i+.5)/n-.5);
   b.box(f,x,h/2,.5,w/n-.063,h,3.81,i%2?'#433748':'#483d49');
   b.face(f,x,3.75,2.48,w/n-.09,6.34,'#a5cef9',store,retail[(i+2*k)%4]);
   for(let y of [6.94,20.84,h-.127])b.box(f,x,y,2.54,w/n,.14,.22,'#a3888a');
   if(i%2!==0){b.face(f,x,11,2.41,w/n-.27,7.12,i%3?'#e6c36a':'#a33c59');lamp(f,x,10.82,2.57,'#efa763',4.71,.18)}
  }
  print.sign(f,(k?-1:1)*(w*.5-11.3),23.6,2.706,13.35,5.35,k?'H & M':'SHIBUYA 109','#ffffff',k?'#bd0059':'#5c3451');
  for(let j=0;j<6;j++)b.box(f,0,.89-j*.146,.6+j*.695,w,.161,.73,'#49505e');
 }
}
