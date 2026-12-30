import * as T from 'three';
import {pivot} from './geometry.js';
import survey from '../data/survey.json' with {type:'json'};
import map from '../data/streets.json' with {type:'json'};
import {random,canvas,tex,clamp,tightMemory} from './util.js';
export {survey,map};
export const blockers=[];
export const frame=(a,b)=>{
 const dx=b[0]-a[0],dz=b[1]-a[1];
 return {f:pivot((a[0]+b[0])*.5,(a[1]+b[1])*.5,Math.atan2(-dz,dx)),width:Math.hypot(dx,dz)}
};
export const facing=(a,b)=>{
 const ob=frame(a,b),f=ob.f,p=f.p(0,0),n=f.p(0,0,1);
 return p[0]*(n[0]-p[0])+p[2]*(n[2]-p[2])>0?frame(b,a):ob
};
export function perimeter(f,w,d,offset=0){
 const arr=[];for(let [x,z]of [[-1,1],[1,1],[1,-1],[-1,-1]]){
  let p=f.p(x*w*.5,0,offset+z*d*.5);arr.push([p[0],p[2]])
 }blockers.push(arr)
}
// Export the oriented envelopes for both the stairs and the cut through
// the pavement. OSM entrance points select the upstream end of each stair.
export const exits=map.metro.map(([name,pts])=>{
 const point=map.exits.find(a=>a[0]===name);
 const edges=pts.map((q,k)=>frame(q,pts[(k+1)%pts.length])).sort((a,b)=>b.width-a.width);
 const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
 const x=(Math.min(...xs)+Math.max(...xs))*.5,z=(Math.min(...zs)+Math.max(...zs))*.5;
 let yaw=edges[0].f.yaw;
 if(point&&(point[1]-x)*Math.cos(yaw)-(point[2]-z)*Math.sin(yaw)<0)yaw+=Math.PI;
 return {x,z,name,w:edges[0].width,yaw,f:pivot(x,z,yaw)}
});
export const crossingWidth={355248078:6.75,355248080:6.58,355248081:6.25,754454449:9.75,1157451161:6.72,977916824:3.55};
export const cross=map.crossings.map(([id,v])=>({id,from:v[0],to:v.at(-1),w:crossingWidth[id],...frame(v[0],v.at(-1))}));
function path(c,xy){
 c.moveTo(xy[0][0],xy[0][1]);for(let j=1;j<xy.length;j++)c.lineTo(...xy[j]);c.closePath()
}
function stripe(c,a,b,col,width,dash=[]){
 c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.setLineDash(dash);c.moveTo(...a);c.lineTo(...b);c.stroke();c.setLineDash([])
}
// The map is rasterized once in site metres. Red is the pavement mask, green is
// white paint, blue is lane paint or directional tactile paving.
export function roadMap(small,near=false){
 const span=near?68:204;
 const px=tightMemory(small)?(near?1456:896):near?(small?1800:2304):(small?1056:1280);
 const c=canvas(px,px,true),rng=random(92);
 c.translate(px*.5,px*.5);c.scale(px/span,px/span);
 c.fillStyle='#ff0000';c.fillRect(-103,-103,206,206);
 c.fillStyle='black';c.strokeStyle='#e90000';c.lineWidth=.135;
 for(let poly of survey.streets){
  c.beginPath();for(let ring of poly)path(c,ring);
  c.fill('evenodd');c.stroke()
 }
 // Lane guides terminate before the zebra crossings.
 const approaches=[
  [[-83,-69],[-23.74,-21.26],3.55,2],
  [[74,-70],[15.44,-13.37],3.4,2],
  [[76,58],[14.1,10.95],3.4,2],
  [[-77,61],[-17.47,8.82],3.33,3]
 ];
 for(let [a,b,sw,n] of approaches){
  c.save();const {width,f}=frame(a,b);c.translate(...b);c.rotate(-f.yaw);
  stripe(c,[-width,0],[-6.55,0],'#0000d8',.12);
  for(let k of [-1,1]){
   for(let i=1;i<n;i++)stripe(c,[-width,k*i*sw],[-6.65,k*i*sw],'#00ba00',.119,[3.55,4.78]);
   stripe(c,[-width,k*(sw*n-.49)],[-7,k*(sw*n-.49)],'#00ae00',.133)
  }
  stripe(c,[-6.12,-sw*n+.7],[-6.12,0],'#00e100',.47);
  for(let i=0;i<n;i++){
   let y=-sw*(i+.5);c.save();c.translate(-13.9-i*1.1,y);
   c.fillStyle='#00c500';c.beginPath();path(c,[[-2.6,-.13],[.36,-.13],[.01,-.48],[1.97,0],[.01,.48],[.36,.13],[-2.6,.13]]);c.fill();c.restore()
  }
  c.restore()
 }
 // The long central diagonal is continuous, including at the centre.
 for(let {id,w,f,width} of cross){
  let [x,_,z]=f.p(0,0);
  c.save();c.translate(x,z);c.rotate(-f.yaw);
  let n=Math.round((width-.64)/.928),pitch=(width-.64)/n;
  let skip=.13;
  for(let j=0;j<n&&!near;j++){
   const tx=-width/2+.32+(j+.25)*pitch;
   c.fillStyle='rgb(0,'+Math.round(214+rng()*41)+',0)';c.fillRect(tx,-w/2,pitch*.51,w);
   c.fillStyle='#000';for(let i=0;i<7;i++)c.fillRect(tx+pitch*.48*rng(),(rng()-.5)*w,.095*rng()+.04,.15*rng());
  }
  if([355248078,355248080,355248081,1157451161].includes(id)){
   const side=id===355248078||id===355248080?-1:1;
   stripe(c,[-width*.5,side*(w/2+.64)],[width*.5,side*(w/2+.64)],'#00ca00',.128)
  }
  c.restore()
 }
 for(let pts of [
 [[-22,32],[-8,20],[.2,16.75],[5.6,19.52],[20,31.25]],
 [[-15,25.84],[1.5,32.77],[6.88,21.12]],[[1.5,32.77],[-3.6,44.54]],
 [[-41,-17],[-31,-29],[-18.8,-41]],
 [[-3.86,-24],[-1.14,-20.7],[7.5,-20.1],[12.86,-24.6],[16,-27.95]],
 [[19,-4.3],[18.36,-.07],[19.5,4.36],[27,9.5],[35.4,15.1]]
 ])for(let j=1;j<pts.length;j++)stripe(c,pts[j-1],pts[j],'#ff00ff',.325,[.297,.028]);
 for(let {w,x,z,yaw} of exits){
  c.save();c.translate(x,z);c.rotate(-yaw);
  c.clearRect(-w*.5+.195,-1.161,w-.44,2.322);c.restore()
 }
 const t=tex(c.canvas,false);t.anisotropy=8;return t
}
export function curbs(b){
 for(let poly of survey.streets)for(let pts of poly){
  for(let i=0;i<pts.length;i++){
   const {f,width}=frame(pts[i],pts[(i+1)%pts.length]);
   if(width<.1)continue;
   const [x,_,z]=f.p(0,0);let distance=Math.hypot(x,z);
   if(distance>98)continue;
   b.box(f,0,.046,0,width+.01,.102,.202,'#576062','#899097');
   if(distance>51)continue;
   const n=Math.max(1,Math.round(width/1.04));
   for(let k=0;k<n;k++)b.box(f,((k+.5)/n-.5)*width,.099,0,width/n-.024,.008,.203,'#83888a')
  }
 }
}
export function inside(x,z,arr){
 let result=false;
 for(let j=0,k=arr.length-1;j<arr.length;k=j++){
  let a=arr[j],b=arr[k];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])result=!result
 }
 return result
}
// Check a building only when its footprint bounds overlap the walking
// area. The obstacles created while assembling the street stay dynamic.
const close=survey.buildings.map(o=>o[4]).filter(p=>
 p.some(([x])=>x>=-17.4)&&p.some(([x])=>x<=17.4)&&
 p.some(([,z])=>z>=-15.51)&&p.some(([,z])=>z<=19.7));
export function blocked(x,z){
 if((x/17.4)**2+(z/15.51)**2>1&&!(z>11.37&&z<19.7&&Math.abs(x)<6.624))return true;
 return close.some(p=>inside(x,z,p))||blockers.some(p=>inside(x,z,p))
}
function level(x,z){
 road:for(const rings of survey.streets){
  if(!inside(x,z,rings[0]))continue;
  for(let i=1;i<rings.length;i++)if(inside(x,z,rings[i]))continue road;
  return 0
 }
 return .106
}
let gx,gz,gh;
export function ground(x,z){
 if(x!==gx||z!==gz){gx=x;gz=z;gh=level(x,z)}
 return gh
}
