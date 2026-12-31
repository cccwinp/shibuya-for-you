import {runningOrder,HOUSE} from './sequence.js';

// Minimum-cost one-to-one matching. A row is a cue, a column is a photo.
// The largest case is 16 x 16. Only run this when editing the album.
function assign(cost){
 const n=cost.length,u=Array(n+1).fill(0),v=u.slice(),p=u.slice(),back=u.slice();
 for(let i=1;i<=n;i++){
  p[0]=i;
  const seen=[],best=Array(n+1).fill(Infinity);
  let j=0;
  do{
   seen[j]=true;
   const row=p[j];
   let step=Infinity,next=0;
   for(let k=1;k<=n;k++)if(!seen[k]){
    const d=cost[row-1][k-1]-u[row]-v[k];
    if(d<best[k]){best[k]=d;back[k]=j}
    if(best[k]<step){step=best[k];next=k}
   }
   for(let k=0;k<=n;k++){
    if(seen[k]){u[p[k]]+=step;v[k]-=step}
    else best[k]-=step
   }
   j=next
  }while(p[j]);
  do{const k=back[j];p[j]=p[k];j=k}while(j)
 }
 const order=[];
 for(let j=1;j<=n;j++)order[p[j]-1]=j-1;
 return order
}

export const panelName=id=>({4:'楼顶弧屏',9:'街口竖屏',10:'东侧长屏',11:'街角方屏',19:'主巨幕'})[id]||'街头屏';
export function slots(n,sites){
 const out=[];
 for(const [,k,id] of runningOrder(n).reel)if(k<HOUSE){
  const {w,h}=sites[id];
  out[k]={id,ratio:w/h}
 }
 return out
}
export const coverage=(a,b)=>Math.min(a/b,b/a);
export function arrange(info,sites,pin,manual=false){
 const n=info.length,indices=info.map((_,i)=>i);
 const fixed=indices.find(i=>info[i].order===pin);
 const free=indices.filter(i=>i!==fixed).sort((a,b)=>info[a].order-info[b].order);
 const targets=slots(n,sites);
 const order=manual?free:assign(targets.slice(0,free.length).map(({ratio,id},slot)=>free.map((i,col)=>{
  const photo=info[i],w=photo.w*(photo.rect?.[2]??1),h=photo.h*(photo.rect?.[3]??1),last=slot===n-1;
  // A small original should not spend the entire finale on the hero wall.
  const pixels=last?1200:id===19?1000:id===4?730:810;
  const gap=Math.max(0,1-Math.max(w,h)/pixels);
  // A linear loss saturates on panoramas and can strand the widest one
  // on the narrowest sign. Compare stops of aspect mismatch instead.
  const miss=Math.abs(Math.log(w/h/ratio));
  return miss*miss+miss*(last?2.45:id===19?1.3:1)+gap*gap*(last?4:id===19?2:1)
        +Math.abs(slot-col)*.003+(last&&col!==n-1 ? .105 : 0)
 }))).map(k=>free[k]);
 if(fixed!==undefined)order.push(fixed);
 return order
}

// Zoom starts at contain. Store the chosen source rectangle as fractions
// so a reduced-size export and a full-resolution preview use the same crop.
export function framing(w,h,ratio,zoom,x=.5,y=.5){
 if(zoom<=1)return [0,0,1,1];
 const scale=Math.min(ratio/w,1/h)*zoom;
 const width=Math.min(1,ratio/(w*scale)),height=Math.min(1,1/(h*scale));
 return [Math.min(1-width,Math.max(0,x-width/2)),Math.min(1-height,Math.max(0,y-height/2)),width,height]
}

// Only use a second picture when both fit at almost their original projected
// size. This is a supplement to solo shots, never a replacement for a cue.
export function diptych(ratio,a,b){
 const row=ratio>a;
 const combined=row?a+b:1/(1/a+1/b);
 const fill=coverage(combined,ratio);
 if(coverage(a,ratio)>.63||fill<.79||Math.min(a/b,b/a)<.48)return;
 return {row,fill,combined}
}
