// Time in seconds from the first piano onset. The boards are distinct meshes.
// A cue can leave a picture on a building long after the camera has moved on.
import {ease} from './util.js';

// The running street falls silent and stops on the same audio sample.
export const STILL=-.288;

// One clock for the lens, walls and lighting. A new camera angle must
// already have the right photograph on its very first rendered frame.
export const cuts=Object.freeze({
 echo:2.927,corner:4.988,reply:7.509,east:9.989,glass:11.241,
 double:12.489,triple:13.741,water:14.985,street:15.613,
 return:17.485,pair:18.737,reverse:19.981,home:22.485,portrait:24.985
});
const edits=new Set([cuts.corner,cuts.east,cuts.glass,cuts.water,cuts.return,cuts.reverse,cuts.home]);

export const cuesheet=[
 // musical entry, featured programme position, physical screen
 [0,0,9],[cuts.echo,1,11],[cuts.corner,2,4],[cuts.reply,3,4],
 [cuts.east,4,10],[cuts.glass,5,19],[cuts.double,6,19],[cuts.triple,7,19],
 [cuts.water,8,19],[cuts.return,9,9],[cuts.pair,10,11],
 [cuts.reverse,11,10],[cuts.home,12,19],[cuts.portrait,13,19]
];
// The first sixteen channels belong to the visitor. House programmes are
// separate from the album, including while the displays crossfade.
export const HOUSE=16;
// Music, fashion, night walk, fruit parlour and local radio.
const onAir=[0,1,2,3,4,1,0,2,4,3,1,0,1,2];
// Keep the piano, the reflection and the final portrait. Fill in the other
// angles between them in reading order as more photographs are selected.
const priority=[0,8,5,11,2,12,4,9,3,7,10,6,1];
export function sheet(n){
 if(n>=14){
  // Give the extra photos their own beats on the roof and eastern stack.
  // Never change the subject halfway through the water-to-glass lift.
  const reel=cuesheet.slice();
  if(n>14)reel.push([6.238,0,4]);
  if(n>15)reel.push([21.215,0,10]);
  return reel.sort((a,b)=>a[0]-b[0]).map(([at,,id],i)=>[at,i,id])
 }
 const picked=new Set(priority.slice(0,Math.max(2,n-1)));
 let next=0;
 return cuesheet.map(([at,i,id])=>{
  let frame=HOUSE+onAir[i];
  if(n&&i===13)frame=n-1;
  else if(n&&picked.has(i))frame=n<=2?0:next++;
  return [at,frame,id]
 })
}
// Each photograph has a premiere. A few seconds later it may settle in
// one other cabinet. The surrounding posters keep their own typography.
// [cabinet, switch on, house print, earlier solo, move to the gallery]
const wings=[
 [23,cuts.corner,4,0,21.444], [22,cuts.corner,0,cuts.echo,22.542],
 [5,cuts.corner,2,cuts.water,25.096], [21,cuts.corner,3,cuts.east,22.647],
 [16,7.812,1,cuts.glass,15.105], [17,7.864,3,cuts.double,16.836],
 [18,7.916,0,cuts.triple,17.625], [20,10.194,0,6.238,10.194],
 [15,11.351,2,cuts.corner,11.351], [14,11.289,4,cuts.home,28.151],
 [8,10.14,1,cuts.reverse,25.212],
 [6,5.622,2], [13,10.034,3], [12,10.079,2]
];
export function runningOrder(n,side=9){
 const reel=sheet(n),events=Array.from({length:24},()=>[]);
 // Only the first exchange follows the visitor's direction.
 if(side!==9){
  reel[0][2]=side;
  reel[1][2]=({4:22,5:4,10:10,19:9})[side]
 }
 const last=new Map(),plan=[],owners=new Map();
 for(const [at,frame,id]of reel){
  plan.push({at,frame,id,hero:true});
  if(frame<HOUSE)last.set(frame,at)
 }
 // A single-photo reprise still belongs to the main screen. Never send a
 // future portrait to the edges or move a photo off its final solo board.
 for(const [id,on,print,solo,move]of wings){
  const item=reel.find(r=>r[0]===solo);
  const transfer=item&&last.get(item[1])===solo&&item[2]!==id&&
   (solo!==cuts.reverse||n===16);
  if(!transfer||move!==on)plan.push({id,at:on,frame:HOUSE+print,fill:true});
  if(transfer)plan.push({id,at:move,frame:item[1]})
 }
 // At the second roof beat the fashion poster quietly takes the name.
 // Leave that bay alone if the visitor chose it as a solo screen.
 if(reel[1][2]!==22)plan.push({id:22,at:cuts.reply-.037,frame:HOUSE+1});
 for(const id of [9,11])plan.push({id,at:6.421+id*.118,frame:HOUSE+(id===9?0:1),fill:true});
 const show=(id,at,frame,hero=false)=>{
  const list=events[id],prior=list.at(-1)?.frame;
  if(prior===frame)return;
  if(prior<HOUSE)owners.delete(prior);
  if(frame<HOUSE)owners.set(frame,id);
  list.push({at,frame,hero,cut:edits.has(at)})
 };
 for(const {at,id,frame,hero,fill}of plan.sort((a,b)=>a.at-b.at)){
  if(fill&&events[id].length)continue;
  const old=owners.get(frame);
  if(old!==undefined&&old!==id)show(old,at-.21,HOUSE+(old%5));
  show(id,at,frame,hero)
 }
 for(const list of events)for(const [i,a]of list.entries()){
  a.span=a.cut?0:a.hero?.069:.094;
  a.start=a.at-(i||a.hero&&a.at>0?a.span*.5:0)
 }
 return {events,reel,side}
}

// After the fireworks the gallery advances as one ring. Cabinets occupied
// by street graphics stay put. The LED pulse belongs to the new photograph.
export function galleryProgram(list,t,n){
 const f=boxProgram(list,t);
 if(!f||t<46.578||n<2||f.num>=HOUSE)return f;
 const elapsed=t-46.578,turn=Math.floor(elapsed/5.288);
 const num=(f.num+turn+1)%n,age=elapsed-turn*5.288;
 return {num,prior:num,x:1,age,priorAge:age,first:false}
}

export function nowPlaying(score,t){
 let i=0;
 while(i<score.reel.length-1&&score.reel[i+1][0]<=t)i++;
 return score.reel[i]
}
export function boxProgram(list,t){
 let i=list.length-1;
 while(i>=0&&list[i].start>t)i--;
 if(i<0)return;
 let a=list[i],b=list[i-1];
 const age=Math.max(0,t-(b?a.at:a.start));
 return {num:a.frame,prior:b?.frame??a.frame,x:b&&a.span?ease((t-a.start)/a.span):1,
   age,priorAge:b?t-b.at:age,first:!b,cut:a.cut}
}
