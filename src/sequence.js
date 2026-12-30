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
export function runningOrder(n,side=9){
 const reel=sheet(n),events=Array.from({length:24},()=>[]);
 const place=(id,at,frame,hero=false)=>events[id].push({at,frame,hero,cut:edits.has(at)});
 const lookup=k=>reel.find(r=>r[0]===cuesheet[k][0])[1];
 // Start with the real corner that received the last look.
 if(side!==9){
  const next=({4:22,5:4,10:10,19:9})[side];
  reel[0][2]=side;reel[1][2]=next;
  if(side===10){place(13,2.942,lookup(0));place(8,3.309,lookup(1))}
  if(side===19)place(11,4.464,lookup(0));
  for(let id of [9,11])if(id!==next)place(id,6.421+id*.118,lookup(id===9?0:1))
 }
 // In the first movement every light arrives independently.
 for(const [t,j,id]of reel)place(id,t,j,true);
 // All five bays share a roof. Land as one on the cut, then let the
 // reply move around the curve, from the flank to the opposite edge.
 const roof=(at,rows)=>rows.forEach(([id,dt,j])=>place(id,at+dt,lookup(j)));
 roof(cuts.corner,[[23,0,0],[22,0,1],[5,0,0],[21,0,2]]);
 roof(cuts.reply,[[21,-.111,1],[5,-.071,2],[22,-.037,0],[23,.046,2]]);
 place(6,5.622,lookup(0));
 [16,17,18].forEach((id,k)=>place(id,7.812+k*.052,lookup(k)));
 place(13,10.034,lookup(2));place(8,10.14,lookup(0));
 place(12,10.079,lookup(1));place(20,10.194,lookup(3));
 place(14,11.289,lookup(4));place(15,11.351,lookup(5));
 place(9,12.809,lookup(5));place(11,13.121,lookup(6));
 place(4,14.061,lookup(7));place(5,14.132,lookup(6));
 // The downbeat sends the earlier photographs back across the whole street.
 [9,11,15,14,13,10,20,12,6,4,5,16,17,18,8].forEach((id,k)=>
  place(id,15.047+.034*k,lookup([7,6,5,2,3,0,1,4,0,8,1,0,1,2,8][k])));
 place(21,14.365,lookup(5));place(22,15.412,lookup(8));place(23,15.458,lookup(6));
 place(4,17.521,lookup(9));place(19,17.805,lookup(9));
 place(13,20.011,lookup(2));place(20,20.087,lookup(9));
 place(9,20.613,lookup(11));place(4,20.925,lookup(11));
 place(14,21.233,lookup(11));place(11,21.553,lookup(5));place(5,22.563,lookup(12));
 // Warm-to-blue sweep, followed by one still face held through the lift.
 [16,17,18,15,14,8,12,20,10,4,6,11,9].forEach((id,k)=>
  place(id,22.542+k*.043,lookup([6,7,8,2,4,0,10,9,12,12,5,11,12][k])));
 [15,14,9,4,10,17].forEach((id,k)=>
  place(id,25.008+.0625*k,lookup(13)));
 // The panorama resolves into the album, with the last portrait on QFRONT.
 const wall=[9,11,15,14,10,13,4,5,16,17,18,20,12,6,8];
 wall.forEach((id,k)=>{
  const frame=lookup([12,11,8,6,4,5,2,3,0,1,9,10,7,0,1][k]);
  // Hold a person across the square even with a single-photo gift.
  place(id,36.51+k*.108,n&&n<14&&frame>=HOUSE&&[9,10,4].includes(id)?k%n:frame)
 });
 for(const list of events){
  list.sort((a,b)=>a.at-b.at);
  for(let i=list.length-1;i>0;i--){
   // A repeated picture is a hold. Restarting its crop looks like a jump.
   if(list[i].frame===list[i-1].frame)list.splice(i,1)
  }
  for(let i=0;i<list.length;i++){
   const a=list[i];
   // A cabinet refresh has a short local exposure on both sides of
   // its beat. On the first piano note nothing is disclosed in advance.
   a.span=a.cut?0:a.at>35?.18:a.hero?.069:.094;
   a.start=a.at-(i||a.hero&&a.at>0?a.span*.5:0)
  }
 }
 return {events,reel,side}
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
