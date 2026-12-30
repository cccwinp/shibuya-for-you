// Time in seconds from the first piano onset. The boards are distinct meshes.
// A cue can leave a picture on a building long after the camera has moved on.
import {ease} from './util.js';

// The street falls silent just before the last drops come to rest.
export const SILENCE=-.288, STILL=-.237;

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
export const FULL_ALBUM=cuesheet.length;
// Music, fashion, night walk, fruit parlour and local radio.
const onAir=[0,1,2,3,4,1,0,2,4,3,1,0,1,2];
// Keep the piano, the reflection and the final portrait. Fill in the other
// angles between them in reading order as more photographs are selected.
const priority=[0,8,5,11,2,12,4,9,3,7,10,6,1];
export function sheet(n){
 if(n>=FULL_ALBUM){
  // Give the extra photos their own beats on the roof and eastern stack.
  // Never change the subject halfway through the water-to-glass lift.
  const reel=cuesheet.slice();
  if(n>FULL_ALBUM)reel.push([6.238,0,4]);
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
// [cabinet, switch on, house print, earlier solo, move to the gallery]
const wings=[
 [23,cuts.corner,4], [22,cuts.corner,0,0,cuts.corner],
 [5,cuts.corner,2,cuts.water,25.096], [21,cuts.corner,3,cuts.east,22.647],
 [16,7.812,1,cuts.glass,15.105], [17,7.864,3,cuts.double,16.836],
 [18,7.916,0,cuts.triple,17.625], [20,10.194,0],
 [15,11.351,2,cuts.corner,11.351], [14,11.289,4,cuts.home,28.151],
 [8,10.14,1],
 [6,5.622,2], [13,10.034,3], [12,10.079,2]
];
// A full set covers the fourteen lead cues. Additional LED faces mirror
// signals from the far side of the intersection. With sixteen pictures the
// three pairs never share a view on the desktop or phone demonstration.
export function companions(n){
 if(n<FULL_ALBUM)return [];
 // Keep the large corner displays apart. In an ultra-wide view with a
 // shorter roll the slimmest edge strips can still share a picture.
 const pairs=[[6,10],[21,13],[5,n===16?8:9]];
 if(n<16)pairs.push([8,22]);
 if(n<15)pairs.push([12,18]);
 return pairs
}

function fillStreet(reel,n,add){
 // A permutation of cabinets, indexed by photo. Beginning at the roof cut
 // every one of the 19 displays stays photographic, including during swaps.
 const home=[23,22,15,4,20,16,17,18,13,9,11,10,14,19];
 if(n>14)home.splice(3,0,12);
 if(n>15)home.splice(12,0,8);
 const pairs=companions(n);
 const cue=t=>reel.find(row=>row[0]===t)[1];
 for(const [at,frame,id]of reel.slice(0,2))add(id,at,frame,true);
 // Clear the former lead from the front glass before sending it to the
 // adjoining panel. The last exchange takes place off the camera axis.
 const settle=cuts.portrait+.24;
 const steps=[...reel.slice(2),[settle,n-1,19]];
 for(const [t,photo,lead]of steps){
  const seats=home.slice();
  const put=(id,index)=>{
   const old=seats.indexOf(id);
   seats[old]=seats[index];seats[index]=id
  };
  if(t<cuts.return)put(9,0);
  if(t<cuts.pair)put(11,1);
  if(t<cuts.east){
   // The centre two faces read as a diptych with a fresh pair per beat.
   put(22,t===cuts.corner?n-3:t===cuts.reply?cue(cuts.pair):cue(cuts.glass));
  }else{
   if(t<cuts.portrait)put(22,n-1);
   if(t<cuts.reverse)put(10,cue(cuts.east));
   if(t>=cuts.glass&&t<cuts.water){
    // These three small roof panels can still be seen above the glass.
    // Hold them through the three changes of portrait, even on wide phones.
    put(16,cue(cuts.return));put(17,cue(cuts.pair));put(18,cue(cuts.reverse))
   }
   if(t>=cuts.water&&t<cuts.home)put(19,cue(cuts.water));
   if(t===cuts.portrait)put(14,1)
  }
  put(lead,photo);
  seats.forEach((id,i)=>add(id,t,i,id===lead));
  for(const [id,partner]of pairs)add(id,t,seats.indexOf(partner))
 }
}
// Sparse albums reserve the remaining spaces for normal storefront art.
function sparseStreet(reel,events,add){
 const last=new Map(),plan=[],owners=new Map();
 for(const [at,frame,id]of reel){
  plan.push({at,frame,id,hero:true});
  if(frame<HOUSE)last.set(frame,at)
 }
 // A single-photo reprise still belongs to the main screen. Never send a
 // future portrait to the edges or move a photo off its final solo board.
 for(const [id,on,print,solo,move]of wings){
  const item=reel.find(r=>r[0]===solo);
  const transfer=item&&last.get(item[1])===solo&&item[2]!==id;
  if(!transfer||move!==on)plan.push({id,at:on,frame:HOUSE+print,fill:true});
  if(transfer)plan.push({id,at:move,frame:item[1]})
 }
 for(const id of [9,11])plan.push({id,at:6.421+id*.118,frame:HOUSE+(id===9?0:1),fill:true});
 const show=(id,at,frame,hero=false)=>{
  const list=events[id],prior=list.at(-1)?.frame;
  if(prior===frame)return;
  if(prior<HOUSE)owners.delete(prior);
  if(frame<HOUSE)owners.set(frame,id);
  add(id,at,frame,hero)
 };
 for(const {at,id,frame,hero,fill}of plan.sort((a,b)=>a.at-b.at)){
  if(fill&&events[id].length)continue;
  const old=owners.get(frame);
  if(old!==undefined&&old!==id)show(old,edits.has(at)?at:at-.21,HOUSE+(old%5));
  show(id,at,frame,hero)
 }
}
export function runningOrder(n,side=9){
 const reel=sheet(n),events=Array.from({length:24},()=>[]);
 // Only the first exchange follows the visitor's direction.
 if(side!==9){
  reel[0][2]=side;
  reel[1][2]=({4:22,5:4,10:10,19:9})[side]
 }
 const add=(id,at,frame,hero=false)=>{
  const list=events[id];
  if(list.at(-1)?.frame!==frame)list.push({at,frame,hero,cut:edits.has(at)})
 };
 if(n>=FULL_ALBUM)fillStreet(reel,n,add);
 else sparseStreet(reel,events,add);
 for(const list of events)for(const [i,a]of list.entries()){
  a.span=a.cut ? 0 : (a.hero||n>=FULL_ALBUM) ? .069 : .094;
  a.start=a.at-(i||a.hero&&a.at>0?a.span*.5:0)
 }
 return {events,reel,side}
}

// After the fireworks the gallery advances as one ring. Cabinets occupied
// by street graphics stay put. The LED pulse belongs to the new photograph.
export function galleryProgram(list,t,n,out){
 const f=boxProgram(list,t,out);
 if(!f||t<46.578||n<2||f.num>=HOUSE)return f;
 const elapsed=t-46.578,turn=Math.floor(elapsed/5.288);
 const num=(f.num+turn+1)%n,age=elapsed-turn*5.288;
 f.num=f.prior=num;f.x=1;f.age=f.priorAge=age;f.first=f.cut=false;
 return f
}

export function nowPlaying(score,t){
 let i=0;
 while(i<score.reel.length-1&&score.reel[i+1][0]<=t)i++;
 return score.reel[i]
}
// The live wall passes one scratch object through all 19 cabinets. Queries
// from the editor and tests can still retain separate snapshots.
export function boxProgram(list,t,out={}){
 let i=list.length-1;
 while(i>=0&&list[i].start>t)i--;
 if(i<0)return;
 let a=list[i],b=list[i-1];
 const age=Math.max(0,t-(b?a.at:a.start));
 out.num=a.frame;out.prior=b?.frame??a.frame;
 out.x=b&&a.span?ease((t-a.start)/a.span):1;
 out.age=age;out.priorAge=b?t-b.at:age;out.first=!b;out.cut=a.cut;
 return out
}
