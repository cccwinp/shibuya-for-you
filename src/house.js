import {backdrop,tex,font,TAU} from './util.js';
import {print} from './print.js';
import {HOUSE,runningOrder} from './sequence.js';

// These are the actual house identities used on the neighbouring buildings.
// Desktop and narrow strips need different placements of the same headline.
const art=[2,7,5,3];
const lines=[
 ['音と光の都市','SHIBUYA MUSIC FESTIVAL','東 京　渋 谷'],
 ['MODE','PRÊT À PORTER','SHIBUYA   /   TOKYO'],
 ['夜をあるく','SHIBUYA AT NIGHT','渋 谷 駅 前'],
 ['旬の果実','N I S H I M U R A','渋谷西村果実店'],
 ['CITY FM','SHIBUYA NIGHT WAVE','夜 の ラ ジ オ']
];
export const channels=lines.length;
const shapes=[[216,1080],[496,1080],[810,1080],[1120,630]];
const shape=k=>k<.31?0:k<.54?1:k<1.25?2:3;
const serif='"Bodoni Bk BT",Georgia,"Times New Roman",serif';
const mincho='"Yu Mincho","Songti SC",SimSun,serif';
// Keep the public opening untouched. Only the roof's fashion placement
// may carry a personal masthead once the reveal is already underway.
const keyFor=(id,code,layout,name)=>id===22&&code===1&&name?'masthead:'+name:code*4+layout;
function plate(code,layout,small,artwork,name){
 const [w,h]=shapes[layout],c=backdrop(w,h,small,true),vertical=!layout;
 const [headline,slug,label]=lines[code],x=w/2;
 const type=(s,y,size,face='Arial',weight=500,m=.74)=>{
  c.font=weight+' '+size+'px '+face;c.fillText(s,x,h*y,w*m)
 };
 if(code===4){
  const g=c.createLinearGradient(0,0,w,h);
  for(const [p,v]of [[0,'#150e28'],[.4,'#1e254e'],[.71,'#13496d'],[1,'#007f8c']])g.addColorStop(p,v);
  c.fillStyle=g;c.fillRect(0,0,w,h);
  c.save();c.translate(.66*w,.63*h);c.rotate(-.26);
  const r=h*.424;
  const disc=c.createRadialGradient(0,0,0,0,0,r);
  for(const [p,v]of [[0,'#ff967a'],[.251,'#e34768'],[.255,'#161122'],[.73,'#200e42'],[1,'#221637']])disc.addColorStop(p,v);
  const circle=radius=>{c.beginPath();c.arc(0,0,radius,0,TAU)};
  circle(r);c.fillStyle=disc;c.fill();
  for(let i=0;i<84;i++){
   circle(r*(.295+i*.00839));c.lineWidth=i%15===0?2:.88;
   c.strokeStyle=i%15===0?'#d2c5ff78':'#b39afc4a';c.stroke()
  }
  c.fillStyle='#121722';circle(r*.033);c.fill();c.restore()
 }else{
  const img=artwork(code);
  const scale=Math.max(w/img.width,h/img.height),W=img.width*scale,H=img.height*scale;
  // Keep the citrus cluster at the edge. The other patterns bleed across the full sign.
  c.drawImage(img,(w-W)*(code===3?.316:.5),(h-H)*.5,W,H)
 }
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fffaf1';
 c.shadowBlur=code===0?9:4;c.shadowColor='#0908286e';c.shadowOffsetY=2;
 if(vertical){
  const word=['音と光の都市','MODE','夜をあるく','旬の果実','CITY FM'][code].replace(' ','');
  [...word].forEach((l,i)=>type(l,.5+.123*(i-(word.length-1)/2),95,code===1?serif:font,500));
 }else if(code===1){
  type(name?'S H I B U Y A    /    M O D E':slug,.247,23,'Arial',500,.61);
  type(name||headline,.50,Math.min(w*.255,h*.264),serif,400,name?.798:.702);
  type(label,.782,19,'Arial',600,.57)
 }else if(code===2){
  type('渋　谷',.225,24,font,400);
  type('夜 を あ る く',.593,w*.123,mincho,600,.695);
  type(slug,.689,Math.min(24,w*.051),'Arial',500,.59)
 }else if(code===3){
  type(slug,.236,23,'Arial',500,.58);type(headline,.399,w*.18,mincho,500,.698);
  c.fillRect(w*.29,h*.49,w*.42,1.7);type(label,.548,31,font,500,.59)
 }else if(code===4){
  type(slug,.212,24,'Arial',700,.66);
  type(headline,.345,w*.191,'Arial',900,.692);
  type(label,.79,28,font,600,.561)
 }else{
  type(label,.19,23,font,600);
  type(headline,.388,w*.134,font,700,.692);
  type(slug,.462,22,'Arial',600,.592)
 }
 return tex(c.canvas)
}

export class HouseAds{
 constructor(posters,small,measure){
  this.posters=posters;this.small=small;this.measure=measure;this.cache=new Map()
 }
 frame(code,ratio,id){
  return this.cache.get(keyFor(id,code-HOUSE,shape(ratio),this.name))
 }
 // Prepare once per album edit. Only cache layouts that can actually be seen.
 // Reuse the street's native wide prints; do not release those on a new edit.
 prepare(sites,events,n,graphic,name){
  this.name=name&&Array.from(name).length<=14?name:'';
  const buffers=[],next=new Map();
  const artwork=i=>buffers[i]??=print(art[i],false,true);
  const need=(id,frame)=>{
   if(frame<HOUSE)return;
   const {w,h}=sites[id],layout=shape(w/h),code=frame-HOUSE,key=keyFor(id,code,layout,this.name);
   if(next.has(key))return;
   if(this.cache.has(key)){next.set(key,this.cache.get(key));return}
   const shared=layout===3&&code!==4;
   const texture=shared?this.posters[art[code]].map:plate(code,layout,this.small,artwork,typeof key==='string'?this.name:'');
   const img=texture.image;
   next.set(key,{campaign:lines[code][0],shared,texture,aspect:img.width/img.height,...this.measure(img)})
  };
  if(graphic)for(const id of [0,1,2,7])for(let i=0;i<4;i++)need(id,HOUSE+i);
  // A look at a different corner can redirect the first two beats. Use the
  // same score as the player so editing or replaying never needs a new texture.
  const prepareScore=lists=>{
   for(const [id,list]of lists.entries())for(const e of list)need(id,e.frame)
  };
  if(!n){
   for(const [id,list]of events.entries())if(list.length)
    for(let i=0;i<channels;i++)need(id,HOUSE+i)
  }else{
   prepareScore(events);
   for(const side of [4,5,10,19])prepareScore(runningOrder(n,side).events)
  }
  for(const [key,old]of this.cache)if(!next.has(key)&&!old.shared)old.texture.dispose();
  this.cache=next;
  for(const c of buffers)if(c)c.width=c.height=1
 }
}
