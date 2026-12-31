import test from 'node:test';
import assert from 'node:assert/strict';
import {arrange,coverage,diptych,framing,slots} from '../src/layout.js';
import {runningOrder,HOUSE} from '../src/sequence.js';

const sites={4:{w:12.08,h:16.32},9:{w:9.86,h:15.57},10:{w:8.85,h:18.71},11:{w:10.37,h:10.72},19:{w:17.21,h:22.99}};
const mixed=[[360,175],[1120,1860],[560,511],[1250,1620],[980,2020],[700,1200],[400,120],[900,1200],[1280,720],[900,660],[1290,1290],[1040,1390],[600,900],[1230,1410],[660,890],[310,240]];
const info=mixed.map(([w,h],order)=>({w,h,order}));
test('Every photo can close a 1–16 picture show without losing any other cue',()=>{
 for(let n=1;n<=16;n++){
  const original=info.slice(0,n),targets=slots(n,sites);
  assert.equal(targets.length,n);
  assert.equal(targets[n-1].id,19);
  for(let pin=-1;pin<n;pin++){
   const out=arrange(original,sites,pin);
   assert.equal(new Set(out).size,n);
   assert.ok(out.every(i=>Number.isInteger(i)&&i>=0&&i<n));
   if(pin>=0)assert.equal(out.at(-1),pin);
   const sorted=out.map(i=>original[i]);
   assert.deepEqual(arrange(sorted,sites,pin).map(i=>sorted[i].order),out);
   for(const side of [4,5,9,10,19]){
    const score=runningOrder(n,side);
    const ids=score.reel.filter(([,k])=>k<HOUSE).map(([,k])=>out[k]);
    assert.equal(ids.at(-1),out.at(-1));assert.equal(new Set(ids).size,n)
   }
  }
 }
});
test('Place portraits on the arc, favour tall pictures in narrow cabinets and avoid a small finale',()=>{
 const order=arrange(info,sites),s=slots(info.length,sites);
 const fill=ids=>ids.reduce((sum,i,k)=>sum+coverage(info[i].w/info[i].h,s[k].ratio),0);
 assert.ok(fill(order)>fill(info.map(x=>x.order)));
 assert.ok(info[order.at(-1)].h>=1200);
 assert.ok(info[order.at(-1)].w<info[order.at(-1)].h);
 assert.ok(s.every(({id},k)=>id!==10||info[order[k]].w<info[order[k]].h));
 const shuffled=order.map(i=>info[i]);
 assert.deepEqual(arrange(shuffled,sites,undefined,true).map(i=>shuffled[i].order),info.map(x=>x.order));
 const alike=info.map((p,i)=>({...p,w:900,h:1200,order:i}));
 assert.deepEqual(arrange(alike,sites),info.map(x=>x.order))
});
test('At 100% the whole source is inside every cabinet. Manual drags clamp to the source',()=>{
 for(const {w,h} of info)for(const r of [.204,.473,.75,.968,1.434,1.739]){
  assert.deepEqual(framing(w,h,r,1,0,1),[0,0,1,1]);
  for(const z of [1.01,1.7,2,3])for(const x of [-9,.5,5]){
   const [left,top,width,height]=framing(w,h,r,z,x,1-x);
   assert.ok(width>0&&height>0&&left>=0&&top>=0&&left+width<=1&&top+height<=1);
   assert.ok(width===1||height===1||Math.abs(w*width/(h*height)-r)<1e-6)
  }
 }
});
test('Stack two wide prints, join two portraits, skip poor pairings',()=>{
 assert.equal(diptych(.97,2.38,1.71).row,false);
 assert.equal(diptych(1.44,.75,.75).row,true);
 assert.equal(diptych(.75,.75,.74),undefined);
 assert.equal(diptych(.75,3.6,.45),undefined)
});
