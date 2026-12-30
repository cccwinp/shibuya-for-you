// The only inputs to the façade atlases are line work, typography and a
// repeatable stream of small variations. Each material is baked just once.
import {backdrop,random,TAU,font,tex} from './util.js';

function design(c,seed){
 const r=random(seed),any=items=>items[Math.floor(r()*items.length)];
 function box(x,y,w,h,s){c.fillStyle=s;c.fillRect(x,y,w,h)}
 function line(x,y,u,v,d,s){c.strokeStyle=s;c.lineWidth=d;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 function oval(x,y,w,h,color,turn=0){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,turn,0,TAU);c.fill()}
 function fill(x,y,w,h,colors,vertical=true){
  const g=c.createLinearGradient(x,y,vertical?x:x+w,vertical?y+h:y);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));box(x,y,w,h,g)
 }
 function glow(x,y,rx,ry,hue,power=1){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,hue+'ff');g.addColorStop(.21,hue+'8a');g.addColorStop(.58,hue+'25');g.addColorStop(1,hue+'00');
  c.globalCompositeOperation='lighter';c.globalAlpha=power;
  box(-1,-1,2,2,g);c.restore()
 }
 function type(text,x,y,h,space,color,weight=600){
  c.font=weight+' '+h+'px Arial,'+font;
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(text,x,y,space)
 }
 function clip(x,y,w,h,fn){
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();fn(w,h);c.restore()
 }
 function streaks(W,H,tint,count=31){
  for(let j=0;j<count;j++){
   let x=r()*W,dx=2+r()*79;
   const color=any([tint,'#668fc3','#bf839c','#75c6cb','#d89e75']);
   fill(x,0,dx,H,[color+'00',color+(j%2?'0d':'08'),color+'00'],false)
  }
  for(let j=0;j<18;j++){
   const x=r()*W;
   box(x,0,r()*1.1,H,'#d3ced908');box(x+1,r()*H,1,r()*H,'#02051227')
  }
 }
 function pedestrian(x,y,h,side=1,dim=1){
  c.save();c.translate(x,y);c.scale(side*h/172,h/172);c.globalAlpha=dim;
  let jacket=any(['#1e1b28','#3b3c49','#43373b','#241d21','#524351','#333141','#312c38']),skin='#8d6352';
  const hair=any(['#171828','#39262b','#241923']);
  oval(1,-157,9.5,12,skin);oval(-1,-161,10.2,10.54,hair,.2);oval(-7,-156,4.6,9.11,hair,.14);
  if(r()>.48)oval(-9,-141,6,21,hair,-.13);
  box(-4,-155,8,17,skin);
  for(let i of [-1,1]){
   line(i*7,-88,i*11,-39,13,'#222435');line(i*11,-40,i*14,-7,10,'#252334');
   oval(i*14+2,-4,11,4,'#171422')
  }
  oval(1,-112,17+r()*5,35,jacket,-.085);box(-16,-112,34,26,jacket);
  line(-7,-135,8,-106,11,jacket);line(7,-106,31,-114,9,jacket);
  oval(31,-114,5,4,skin);box(29,-123,6,11,'#201f2c');
  if(r()<.4)box(-21,-118,14,29,'#141627');
  c.restore()
 }
 function plant(x,y,h){
  fill(x-h*.104,y-h*.235,h*.208,h*.23,['#433742','#2a242f','#433444'],false);
  box(x-h*.125,y-h*.246,h*.25,h*.034,'#966f58');
  for(let n=0;n<33;n++){
   const d=any([1,-1]),k=.35+r()*.65;
   let u=x+d*h*(.034+.255*r())*k,v=y-(.24+.67*k)*h;
   line(x,y-h*.252,u,v,1.23,'#514d3b');
   oval(u,v,h*(.013+r()*.016),h*(.055+r()*.062),any(['#222d2e','#7d7446','#435344','#283531','#667043']),d*(.33+r()*.92))
  }
 }
 return {c,r,any,box,line,oval,fill,glow,type,clip,streaks,pedestrian,plant}
}

export function offices(compact){
 const c=backdrop(2048,928,compact);
 const {r,any,box,line,oval,fill,glow,clip,streaks}=design(c,771);
 function inside(w,h,lit,cool){
  const light=cool?'#cfdcff':'#ffdaae',tone=cool?'#747ca1':'#a47b5a';
  fill(0,0,w,h,lit?['#1e1b26',tone,'#3b3441','#191622']:['#0c1123','#222738','#202536','#111625']);
  let k=lit?light+'93':'#47475944';
  if(r()>.4){
   box(0,h*.41,w,h*.44,'#11152767');
   for(let x=0;x<w;x+=3.12){
    let a=4+15*r();
    box(x,h*.73-a,2.6,a,any(['#d3cab331','#2f3843ad','#8a797d7e']))
   }
  }
  for(let j=0;j<3;j++)box(0,h*(.18+.36*r()),w,1.24,'#151a253f');
  for(let j=0;j<2;j++){
   let x=r()*w*.7,y=h*(.11+.15*j);
   box(x,y,w*.37,1.72,k);
   if(lit){box(x+1,y-1.1,w*.32,1.6,light);glow(x+w*.16,y,w*.53,h*.28,light,.425)}
  }
  if(lit&&r()>.52){
   let ox=w*.53;
   box(ox-3,h*.78,6,h*.11,'#272134');box(ox-w*.18,h*.61,w*.35,h*.176,'#292633');
   box(ox-w*.16,h*.625,w*.32,h*.14,'#70879c')
  }
  if(r()>.72)for(let y=3;y<h*.671;y+=3.6)box(0,y,w,1.6,lit?'#1f294539':'#8396bd17');
  box(0,h*.88,w,h*.12,'#121423a7');box(0,h*.87,w,1.1,'#b2a3b333');
  box(0,0,w,5,'#0709196e');box(1,0,3,h,'#050b1974')
 }
 for(let k=0;k<4;k++)clip(k*512,0,512,928,(w,h)=>{
  const N=[9,6,5,8][k],floors=[8,7,7,7][k],W=w/N,H=h/floors;
  fill(0,0,w,h,['#1a202d','#262836','#141824','#212636']);
  for(let row=0;row<floors;row++){
   let y=row*H,occupied=r()>.83;
   for(let j=0;j<N;j++){
    const x=j*W;
    let left=[2.8,2.4,8,9.2][k],lo=[2.9,25,15,21][k],height=H-[6,45,31,38][k];
    clip(x+left,y+lo,W-left*2,height,(a,b)=>inside(a,b,occupied?r()<.615:r()<.11,k===0?r()<.81:r()<.27));
    box(x+left,y+lo+height*.512,W-2*left,1.58,'#101a25b4');
    box(x+W*.5,y+lo,1.813,height,'#081324e5');
    box(x+W*.5+1,y+lo,.83,height,k===2?'#495158':'#817b8a7d');
    box(x+left,y+lo+height,W-left*2,1.43,k===0?'#345269':'#556073');
    if(k===2&&j<2&&row%3!==1){
     box(x+11,y+H*.72,48,34,'#474855');box(x+16,y+H*.753,27,27,'#1c1e2b');
     for(let l=0;l<6;l++)box(x+19,y+H*.774+l*3.72,26,1.3,'#5a6273');
     oval(x+49,y+H*.797,2.3,2.3,'#d9aa73');
     line(x+52,y+H*.808,x+79,y+H*.797,3.4,'#535760')
    }
   }
   const y0=y+H-3;
   box(0,y0,w,4.41,'#10141e');box(0,y0-.5,w,1.17,k===3?'#858077':'#515563');
   if(k===1||k===2){
    box(0,y+4,w,5,'#0d131e8b');
    for(let x=0;x<512;x+=17.71)box(x,y+4,1.61,16,'#070e1c54')
   }
   if(k===2){
    let d=row%2,n=(d===1?1:-1),x=d?264:481;
    line(x,y+6,x+216*n,y+H,8,'#171b29');
    for(let step=0;step<21;step++){
     const u=x+n*step*10.27,v=y+H*step/21;
     line(u,v,u,v-37,2,'#474554');line(u,v,u+n*11,v,3.11,'#5a5461')
    }
    line(x,y-35,x+n*216,y+H-35,4,'#64626a')
   }
  }
  for(let j=0;j<=N;j++){
   let x=W*j;
   box(x-2,0,4,h,'#10111f');
   box(x,0,1.64,h,k===3?'#685863':'#454b5a');
   if(k===3)fill(x-9,0,18,h,['#272637','#76645c','#463c36','#131927'],false);
   if(k===0&&j%2===0)box(x-2.9,0,.74,h,'#7d91a8')
  }
  streaks(w,h,'#89b7ca',56);
  if(k===0)fill(0,0,w,h,['#18293135','#0828372b','#0c17242b','#1f32533a'],false)
 });
 return tex(c.canvas)
}


// The full-width amber boutique and the entrance to the railway station
// have their own unshared layouts in the top row of the atlas.
const shelfLayout=[
 [0,684,512,340],[512,684,512,340],[1024,684,512,340],[1536,684,512,340],
 [0,301,1024,379],[0,0,1536,297],[1536,0,512,297],[1024,301,512,379],[1536,301,512,379]
];
export const shopUV=shelfLayout.map(([x,y,w,h])=>[(x+2)/2048,1-(y+h-2)/1024,(x+w-2)/2048,1-(y+2)/1024]);
export function boutiques(compact){
 const c=backdrop(2048,1024,compact),pen=design(c,13966);
 const {r,any,box,line,oval,fill,glow,type,clip,streaks,pedestrian,plant}=pen;
 function rack(x,y,w,h,n,k){
  const perfume=k===5,books=k===7||k===2,bar=k===0||k===4,hot=perfume||bar;
  let tubes=hot?'#ffe6a4':'#e6f1ff',shelf=perfume?'#ab6b2c':bar?'#654031':books?'#4e3e39':'#7a858b';
  fill(x-2,y,w+4,h,['#251d21',shelf,'#281d28'],false);
  for(let row=0;row<n;row++){
   const height=h/n,t=y+row*height,b=t+height;
   fill(x+3,t,w-6,height,hot?['#ffcf7a','#9a5630','#6e3b2b']:['#dacdcc','#867477','#3b3847']);
   let hue=any(['#ffe6b7','#974224','#cb7148','#a69554','#d59764','#cbad7a','#b5a5a0','#5d5d55']);
   for(let u=x+5;u<x+w-8;){
    let a=books?2.1+4*r():5.2+5*r(),s=(books?.52:bar?.26:.29)+r()*(books?.32:bar?.37:.26),H=height*s;
    let ink=books?any(['#58444d','#d7c9cd','#efe2c6','#986155','#554f5d','#8b6775','#d5aa88','#7393ab','#8d8b64']):hue;
    if(!books&&r()>.76)hue=any(['#eeb25e','#c15531','#665049','#e2d09d','#b59554','#8a502a','#e2bf93','#f7cf72']);
    let Y=b-H-3.4;
    if(books){
     box(u,Y,a,H,ink);box(u,Y,.7,H,'#392a337a');
     for(let j=0;j<3;j++)box(u+.58,b-6-j*1.62,a*.64,.78,'#fff0eea1')
    }else{
     fill(u,Y,a,H,[ink,'#fff0d779',ink,'#442835d1'],false);
     box(u+.59*a*.41,Y-H*.23,a*.51,H*.24,bar?'#451b18':ink);
     box(u+.28*a,Y-H*.35,a*.42,H*.146,bar?'#9d7f54':'#f3d983');
     box(u+.045*a,b-H*.77-3,a*.891,H*.44,bar?'#ddb879':'#f6ebd7');
     box(u+.27*a,b-H*.581-3,a*.44,1.2,ink)
    }
    u+=a+.62+r()*1.078
   }
   box(x+1,t,w-2,3.14,shelf);
   box(x+3,t+3,w-6,1.78,tubes);
   glow(x+w*.49,t+4,w*.57,height*.76,hot?'#ffbd71':'#c1d2fe',hot?.47:.32);
   box(x,b-3,w,3,'#362833');box(x,b-2.7,w,1.14,hot?'#fdc773':'#ced4eb');
   for(let l=0;l<4;l++)box(x+(l+.5)*w/4,b-4.2,6,3.4,'#e4dbc1ad')
  }
 }
 function cabinet(x,y,w,h,k){
  fill(x,y,w,h,['#3b2c32','#845236','#463336','#352934']);
  const n=Math.round(w/69);
  for(let i=0;i<n;i++){
   const u=x+w*i/n;
   box(u+3,y+6,w/n-6,h-10,'#37232988');
   box(u+4,y+6,w/n-7,1.32,'#eebe8d58');
   oval(u+w/n-16,y+11,2.56,1.73,'#e9ad78')
  }
  box(x-3,y-6,w+6,9,'#372c2d');box(x-2,y-6,w+4,2,'#f4c590');
  box(x+6,y-8,w-14,2.32,'#9c6e48');
  if(k)rack(x+12,y-49,w-24,42,2,k)
 }
 function shop(idx,W,H){
  let perfume=idx===5,station=idx===6,cold=[1,3,6,7,8].includes(idx),venue=idx===4,books=[2,7].includes(idx);
  let dark=cold?'#142033':'#251a23',wood=perfume?'#966231':'#6b4031',color=cold?'#afdaff':'#ffd097',ivory=cold?'#deeefe':'#fff3c9';
  let ceiling=H*.219,base=.823*H;
  const n=perfume?11:venue?8:5;
  // Ceiling rails, soffit beams and recessed lights in deep perspective.
  fill(0,0,W,H,[dark,cold?'#736f7f':wood,cold?'#7b7c8b':'#a26342',dark]);
  fill(0,base,W,H-base,cold?['#414859','#a3a7b0','#474a62']:['#402733','#946549','#382837']);
  for(let k=-3;k<=n+3;k++){
   const x=k*W/n;
   line(x,ceiling,W*.5+(x-W*.5)*1.23,-1,2.4,dark);
   line(x,base,W*.5+(x-W*.5)*1.42,H,1.41,'#1918294d')
  }
  for(let j=0;j<4;j++){
   let y=ceiling*(.31+j*.194);
   box(0,y,W,2.19,dark);box(0,y-1,W,.84,'#f3dcc2a6');
   box(0,H-(H-base)*Math.pow(.61,j),W,.8,'#ffe8ca34');
   for(let i=0;i<n;i++){
    let x=(i+.33+.13*j)*W/n;
    let led=(station||idx===3||idx===1)?25:4.813;
    oval(x,y,led+3,3.27,dark);oval(x,y+2,led,1.53,ivory);
    glow(x,y+3,.25*W/n,29,color,.76)
   }
  }
  for(let i=0;i<n;i++){
   let u=i*W/n,D=W/n;
   box(u-3,ceiling,D+2,base-ceiling,dark);
   let open=station||idx===1?i>0&&i<4:perfume?i===3||i===4||i===8:i===1;
   if(open){
    fill(u,ceiling,D,base-ceiling,[dark,cold?'#28384c':'#7b4f37','#211925']);
    for(let j=0;j<5;j++){
     let y=ceiling+8+j*8.54;
     box(u+6+3*j,y,D-12-6*j,2.42,ivory);glow(u+D*.5,y,D*.451,18,color,.32)
    }
    for(let j=0;j<3;j++){
     box(u+6+j*D*.313,ceiling+70,D*.29,25,cold?'#54688a':'#995737');
     box(u+7+j*D*.313,ceiling+70,D*.263,1.57,ivory)
    }
    box(u+2,base-41,D-2,41,'#4a4147');
    for(let j=0;j<3;j++)box(u+5,base-14+j*6,D-10,1,'#dfcca6');
    if(station||i%3)pedestrian(u+D*.51,base,110+r()*37,i%2?1:-1)
   }else{
    const head=ceiling+21;
    rack(u+7,head,D-14,base-head-38,books?6:4,idx);
    fill(u+4,base-42,D-8,42,[wood,'#302331']);
    box(u+6,base-39,D-12,2,'#f3c8a47f')
   }
   box(u+2,ceiling+1,D-4,17,perfume?'#d99438':cold?'#24394a':'#70342a');
   let s=station?['出口','山手線','渋谷駅','のりかえ','案内'][i]:perfume?['VERVEINE','SHEA','ROSE','EN PROVENCE','L’OCCITANE','AMANDЕ','LAVANDE','IMMORTELLE','SAVON','CÉDRAT','FLEURS'][i]:books?['文 芸','小 説','雑 誌','新 刊','コミック'][i]:venue?'CAFE  &  DINING':idx===0?'珈琲と洋菓子':idx===1?'INFORMATION':idx===8?'TICKETS':'FOOD   &   DRINK';
   type(s,u+D/2,ceiling+10,9,D-9,perfume?'#3e2630':ivory);
   if(i%3===0){
    const y=H*.21;
    line(u+D*.54,2,u+D*.54,y,1.34,'#242432');
    oval(u+D*.54,y,10,6,wood);oval(u+D*.54,y+3,8,3.01,ivory);
    glow(u+D*.54,y+4,37,51,color,.43)
   }
  }
  for(let i=0;i<n-1;i++){
   if((i+2)%3&&i%4)continue;
   let x=(i+.61)*W/n;
   if(idx===0||idx===4||idx===5||books){
    pedestrian(x-.13*W/n,base+11,H*(.43+.037*r()),-1);
    cabinet(x-W*.411/n,base-H*.176,W*.927/n,H*.233,idx)
   }else{
    fill(x-38,base-52,76,66,['#adbfce','#455670','#272b41']);
    box(x-29,base-72,38,21,'#111b2a');box(x-27,base-71,34,17,'#528096')
   }
  }
  for(let j=0;j<n;j++){
   let x=(j+.21)*W/n;
   if(j%3===0)plant(x,base+19,108+r()*41);
   if(j%4===2){
    const X=x+W*.49/n;
    box(X-4,ceiling+29,47,105,'#181425');box(X,ceiling+33,39,97,ivory);
    box(X+5,ceiling+39,29,54,perfume?'#ab7539':cold?'#2d6388':'#992b3a');
    for(let i=0;i<6;i++)box(X+6,ceiling+104+i*2.7,13+r()*13,.93,'#2a2123')
   }
  }
  // A reflective shop window. Narrow architectural details remain sharp
  // even where the printed material behind them has been mipmapped.
  box(0,0,W,H,cold?'#3557a02f':'#482e482a');
  for(let k=0;k<=n;k++){
   let x=k*W/n;
   fill(x-4,0,8,H,['#101526','#625d62','#211f2e','#0d0f19'],false);
   box(x+2.32,0,1.2,H,'#9496a0');
   if(k%2===1){
    let a=x-W/n*.163;
    box(a,H*.441,2,H*.297,'#262331');box(a+1.2,H*.481,1,H*.258,'#d5c1b7')
   }
   if(k<n&&k%2===0)fill(x+4,1,W/n-6,H,['#aac9ff12','#729dff07','#f8e0f210','#a389f108'],false);
  }
  streaks(W,H,color,11+n*2);
  for(let y of [1,H*.164,H-6]){
   box(0,y,W,4.57,'#141321');box(0,y+1,W,1.26,'#a8999461')
  }
 }
 shelfLayout.forEach((a,k)=>clip(...a,(W,H)=>shop(k,W,H)));
 return tex(c.canvas)
}