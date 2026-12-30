import {joinery} from './detail.js';
import {roofHeight} from './horizon.js';
import * as T from 'three';
import {random} from './util.js';
import {Batch,pivot,center} from './geometry.js';
import {Signs} from './marquees.js';
import {castIron} from './seal.js';
import {map,survey,curbs,frame,facing,perimeter} from './land.js';
import {landmarks} from './landmarks.js';
import {square} from './plaza.js';
import {zelkova} from './zelkova.js';
import {furniture} from './furniture.js';

const glassUV=n=>[n*.25+.002,.003,(n+1)*.25-.002,.996];
import {offices,boutiques,shopUV as retail} from './windows.js';
const steel='#344352',ink='#0a121b',silver='#77868c',warm='#f3c588';

import {print} from './print.js';
import skyline from '../data/skyline.json';

export function city(scene,small,bronze,panels){
 const b=new Batch(scene),signs=new Signs(b),farSigns=new Signs(b,true),rng=random(858);
 const glass=b.use(offices(small)),store=b.use(boutiques(small));
 b.solid.userData.surface=0;glass.userData.surface=1;store.userData.surface=2;
 const posters=Array.from({length:8},(_,i)=>{
  const m=b.use(print(i,small));if(i===2||i===6||i===7)m.userData.surface=5;return m
 });
 if(panels)panels.installPrints(posters,small);
 const lamp=(f,x,y,z,tint=warm,d=1,power=.2)=>b.glow(f.p(x,y,z),tint,d,power);
 const line=(f,x,y,z,w,c)=>b.box(f,x,y,z,w,.056,.093,c);
 function shop(f,x,z,w,h,index,tint='#e2e6ec',base=.14,mat=store){
  b.face(f,x,base+h*.5,z,w,h,tint,mat,retail[index]);
  b.box(f,x,base+h+.101,z+.09,w+.03,.215,.375,steel,silver);
  for(let side of [-1,1])b.box(f,x+side*w*.5,base+h*.5,z,.127,h,.23,ink);
  if(w>4){
   b.box(f,x,base+h,z+.16,w*.95,.059,.11,index===3?'#d7f9ff':'#ffdfa8');
   lamp(f,x,base+h-.3,z+.3,index===3?'#abcaff':'#ffc37c',w*.49,.12)
  }
 }
 function roof(pts,h){
  let p=pts.map(([x,z])=>new T.Vector2(x,z));
  const at=i=>[pts[i][0],h,pts[i][1]];
  for(let [i,j,k] of T.ShapeUtils.triangulateShape(p,[]))b.quad(at(i),at(j),at(k),at(i),'#24313d')
 }
 function poster(f,x,y,z,w,h,id,frameColor=ink,extra=.19){
  b.box(f,x,y,z-.18,w+extra,h+extra,.36,frameColor,silver);
  b.face(f,x,y,z+.015,w,h,'#fffaea',posters[id])
 }
 const block=(k)=>survey.buildings.find(q=>q[0]===k)[4];
 // The parcel itself remains the back and side walls for each detailed landmark.
 const custom=new Set([0,1,5,6,7,4,2,3]);
 for(let [index,id,top,ground,pts] of survey.buildings){
  const close=Math.min(...pts.map(p=>Math.hypot(...p)));
  if(close>208)continue;
  const facingFront=custom.has(index),h=roofHeight(index,top,ground);
  const k=({0:0,1:0,2:3,4:0,5:1,6:1,7:1})[index]??(index*13+3)%4;
  const storeys=Math.max(1,Math.round(h/24.6));
  for(let j=0;j<pts.length;j++){
   let a=pts[j],d=pts[(j+1)%pts.length],{f,width:w}=facing(a,d);
   if(w<.47||index===4&&j===9||index===5&&(j>=4&&j<=6))continue;
   if(index===1&&a[1]>-38&&d[1]>-38)continue;
   const n=Math.max(1,Math.round(w/(k===3?10.23:14.4)));
   let lit=(.68+.18*rng())*(close>97?.85:1);
   let coat=new T.Color(lit*.85,lit*.97,lit*1.072);
   for(let t=0;t<storeys;t++)for(let u=0;u<n;u++){
    b.face(f,w*((u+.5)/n-.5),h*(t+.5)/storeys,-.018,w/n+.03,h/storeys+.06,coat,glass,glassUV(k))
   }
   if(close<120){
    b.box(f,0,h-.12,.03,w,.32,.36,steel,silver);
    if(w>=6.4&&h>5&&!facingFront){
     const count=Math.max(1,Math.round(w/8.9));
     for(let m=0;m<count;m++){
      let x=((m+.5)/count-.5)*w;
      shop(f,x,.102,w/count,3.84,(index+2*j+m)%4,'#bcc4db');
      if(close<97){
       let words=['珈琲店','SHIBUYA BOOKS','カラオケ','Tokyo Music','マツモトキヨシ','松　川','寿 司','旅行センター','喫茶室','TOWER RECORDS','西村フルーツ','う な ぎ','清水薬局','渋谷横丁'];
       let scheme=[['#fff7db','#b13420'],['#d3f3ff','#11468a'],['#152231','#dbdbcf'],['#ffbe76','#101522']][(index+m+j*3)%4];
       farSigns.sign(f,x,4.71,.4,w/count-.15,1.26,words[(index+j+m)%words.length],...scheme,m%2?'serif':'bold')
      }
     }
     if(close<106&&w>7&&h>17){
      let words=['カラオケ','カフェ','書 店','東京信金','もんじゃ','渋 谷','居酒屋','眼 鏡'];
      farSigns.sign(f,-w*.36,11,.43,1.34,9,words[(index+j)%words.length],'#fff5db',j%3?'#105075':'#af3c24')
     }
    }
   }
  }
  if(index!==5)roof(pts,h);
  if(close<129&&h>17&&!facingFront){
   let a=pts.reduce((v,p)=>[v[0]+p[0]/pts.length,v[1]+p[1]/pts.length],[0,0]);
   let f=pivot(...a);
   b.box(f,0,h+1.85,0,4.7,3.62,5.14,'#202e39','#3d4c52');
   for(let j=0;j<4;j++)b.face(f,0,h+.55+j*.58,2.58,3.5,.24,'#0f1f26');
   if(h>30){
    b.bar(f.p(1.6,h+3),f.p(1.6,h+5.5),.051,'#4d5c68');
    b.box(f,1.6,h+5.64,0,.15,.224,.15,'#fd3a18');lamp(f,1.6,h+5.68,.098,'#ff2d17',1.21,.53)
   }
  }
 }
 // A second, low-detail ring retains tall buildings beyond the station.
 // The elevations are relative to the pedestrian crossing, including terrain.
 for(let [id,elevation,base,pts] of skyline.buildings){
  const h=elevation+base;
  roof(pts,h);
  const style=parseInt(id.slice(-3),16)%3,n=Math.max(1,Math.round(h/23));
  for(let i=0;i<pts.length;i++){
   const a=pts[i],d=pts[(i+1)%pts.length];
   if(Math.hypot(...a)>657&&Math.hypot(...d)>657)continue;
   let {f,width:w}=facing(a,d);
   const parts=Math.max(1,Math.round(w/18.68));
   for(let j=0;j<parts;j++)for(let k=0;k<n;k++){
    let x=w*((j+.5)/parts-.5);
    b.face(f,x,(k+.5)*h/n,0,w/parts+.058,h/n+.014,'#8391ae',glass,glassUV(style))
   }
   if(h>88&&i%4===0){
    b.box(f,0,h+.523,0,.173,1.26,.168,'#3d4558');
    b.glow(f.p(0,h+1.26,0),'#ff2a36',2.401,.38);
    b.box(f,0,h+1.21,0,.31,.24,.3,'#fb4b46')
   }
  }
 }
 // One extra draw for the folded roof caps and attachment hardware.
 // Keep the original silhouette on profiles without these subpixel parts.
 const trim=new Batch(scene);
 trim.solid.userData={surface:0,cinemaOnly:true};
 const pen={trim,panels,b,signs,glass,store,retail,posters,poster,line,glassUV,shop,block,roof,lamp,small};
 landmarks(pen);
 curbs(b);castIron(b);
 square(scene,pen,bronze);
 zelkova(pen);
 const update=furniture(scene,pen);
 joinery(pen);
 b.finish();trim.finish();
 return update
}
