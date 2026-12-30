import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {trafficPlan,placeCar,traffic} from '../src/cabs.js';
import {cues,beams} from '../src/light.js';
import {arrival,cycle} from '../src/walkers.js';
import {blocked,blockers,ground,inside,survey} from '../src/land.js';
const {abs,sin,cos,hypot,min,max,atan2}=Math;
const curb={x:-3.674,z:18.44},start=37.893;
const wrap=a=>atan2(sin(a),cos(a));

test('eight lanes stay on surveyed asphalt and roll forward on both sides',t=>{
 const tracks=new Set(trafficPlan(false).flat().map(c=>c.follow));
 assert.equal(tracks.size,8);
 const blocks=survey.buildings.map(([id,,,,pts])=>{
  const x=pts.map(p=>p[0]),z=pts.map(p=>p[1]);
  return {id,pts,x0:min(...x),x1:max(...x),z0:min(...z),z1:max(...z)}
 });
 let error=0,peakCurve=0;
 for(const follow of tracks){
  let prev=null;
  for(let k=-920;k<=1360;k++){
   const p={};follow(k/10,p);
   const u=sin(p.yaw),v=cos(p.yaw);
   // Padded footprint, including the corners and the centre of each edge.
   for(const across of [-1.23,0,1.23])for(const along of [-2.46,0,2.46]){
    const x=p.x+across*v+along*u,z=p.z-across*u+along*v;
    assert.equal(ground(x,z),0);
    const hit=blocks.find(b=>x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1&&inside(x,z,b.pts));
    assert.equal(hit?.id,undefined)
   }
   if(prev){
    const h=(p.yaw+prev.yaw)/2,turn=wrap(p.yaw-prev.yaw);
    const ds=(p.x-prev.x)*sin(h)+(p.z-prev.z)*cos(h);
    assert.ok(abs(ds-.1)<.00001);
    peakCurve=max(peakCurve,abs(turn)*10);
    for(const [side,key] of [[-1,'left'],[1,'right']]){
     const forward=ds-side*.787*2*sin(turn/2);
     const roll=.341*wrap(p[key]-prev[key]);
     assert.ok(roll>0);
     error=max(error,abs(roll/forward-1))
    }
   }
   prev=p
  }
 }
 assert.ok(error<.0001&&peakCurve<.04);
 t.diagnostic('Max projected wheel error '+(error*100).toFixed(5)+'%, curvature '+peakCurve.toFixed(5)+' /m')
});

function separation(a,b){
 const dx=a.x-b.x,dz=a.z-b.z,along=abs(a.u*b.u+a.v*b.v),cross=abs(a.u*b.v-a.v*b.u);
 const halfWidth=.94;
 let gap=-Infinity;
 for(const [x,y] of [[a,b],[b,a]]){
  const length=abs(dx*x.u+dz*x.v),width=abs(dx*x.v-dz*x.u);
  gap=max(gap,length-x.half-y.half*along-halfWidth*cross,
          width-halfWidth*(1+along)-y.half*cross)
 }
 return gap
}

for(const small of [false,true])test('complete signal cycle, small='+small,t=>{
 const cars=trafficPlan(small).flatMap((list,i)=>list.map(c=>({...c,half:i===3?2.211:2.42,
  last:null,meters:0,entries:0,exits:0})));
 assert.equal(cars.length,small?16:26);assert.equal(cycle,56);
 let peak=0,edge=0,gap=Infinity,acceleration=0;
 for(let k=0;k<=cycle*60;k++){
  const p=arrival(start+k/60),visible=[];
  for(const car of cars){
   const old=car.last,active=placeCar(car,p,curb);
   let speed;
   if(old&&active!==old.active){
    edge=max(edge,old.depth,car.depth);
    if(active)car.entries++;else car.exits++
   }
   if(active&&old?.active){
    const ds=hypot(car.x-old.x,car.z-old.z);
    car.meters+=ds;speed=60*ds;peak=max(peak,speed);
    if(old.speed!==undefined)acceleration=max(acceleration,abs(speed-old.speed)*60)
   }
   car.last={active,depth:car.depth,x:car.x,z:car.z,speed};
   if(!active)continue;
   for(const other of visible)if(abs(car.x-other.x)<8&&abs(car.z-other.z)<8)
    gap=min(gap,separation(car,other));
   visible.push(car)
  }
 }
 for(const c of cars){
  assert.equal(c.exits,1);assert.equal(c.entries,1);
  assert.ok(c.meters>227.6&&c.meters<=228.001)
 }
 assert.ok(edge<.001&&gap>.3&&peak<10.841&&acceleration<3.8);
 t.diagnostic('Peak '+peak.toFixed(3)+' m/s, '+acceleration.toFixed(3)+' m/s², min gap '+gap.toFixed(3)+' m, reset coverage '+edge.toFixed(6))
});

// Geometry and instance matrices only. No renderer, image, canvas or GPU.
function buildFleet(small){
 const scene=new T.Scene(),noop=()=>{},original=globalThis.document;
 const ctx=new Proxy({canvas:{},createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{return {scene,update:traffic(scene,small)}}
 finally{if(original===undefined)delete globalThis.document;else globalThis.document=original}
}

for(const small of [false,true])test('loaded tread, axle shadow, handedness and lamp transfers, small='+small,t=>{
 const {scene,update}=buildFleet(small);
 const wheels=scene.children.filter(m=>m.material.userData.axles);
 const shadows=scene.children.filter(m=>m.material.uniforms?.contactAxles);
 assert.equal(wheels.length,4);assert.equal(shadows.length,4);
 for(const [i,mesh] of wheels.entries()){
  const {position,uv,wheelTurn}=mesh.geometry.attributes;
  assert.equal(wheelTurn.itemSize,2);
  assert.deepEqual(shadows[i].material.uniforms.contactAxles.value.toArray(),mesh.material.userData.axles);
  const shader={...T.ShaderLib.basic};mesh.material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/mat2\(ca,sa,-sa,ca\)/);
  assert.match(shader.vertexShader,/position.x<0.\?wheelTurn.x:wheelTurn.y/);
  const contacts=new Set();
  for(let k=0;k<position.count;k++){
   const x=position.getX(k),y=position.getY(k),z=position.getZ(k);
   const axle=mesh.material.userData.axles[z<0?0:1];
   if(uv.getX(k)>.5)assert.ok(hypot(y-.341,z-axle)<.24);
   else{
    assert.ok(y>=0);
    if(y===0)contacts.add([Math.sign(x),Math.sign(z),Math.sign(z-axle)].join())
   }
  }
  assert.equal(contacts.size,8)
 }
 assert.match(beams,/headlampGain\[i\]\*/);
 let swaps=0,maxStep=0,maxSlip=0,rolling=0;
 const previousPose=new Map();
 const prev=[],lamps=cues.headlamps.value,gain=cues.headlampGain.value;
 assert.equal(lamps.length,8);assert.equal(gain.length,8);
 for(let k=0;k<=cycle*60;k++){
  update(start+k/60,curb);
  for(const mesh of wheels){
   const a=mesh.instanceMatrix.array,turn=mesh.geometry.attributes.wheelTurn;
   const before=previousPose.get(mesh)||[],now=[];
   for(let j=0;j<mesh.count;j++){
    const o=j*16,x=a[o+12],z=a[o+14],u=a[o+8],v=a[o+10],old=before[j];
    now.push({x,z,u,v,left:turn.getX(j),right:turn.getY(j)});
    if(!old)continue;
    const ds=hypot(x-old.x,z-old.z);
    if(ds<.01||ds>.181)continue; // stationary, or instance index recycled
    const norm=hypot(u+old.u,v+old.v);
    for(const [side,key] of [[-1,'left'],[1,'right']]){
     const dx=x-old.x+.787*side*(v-old.v),dz=z-old.z-.787*side*(u-old.u);
     const forward=(dx*(u+old.u)+dz*(v+old.v))/norm;
     // Column-major mat2(ca,sa,-sa,ca) sends local -Y toward -Z.
     // The signed bottom arc must cancel the axle's forward travel.
     const bottom=-.341*wrap(now[j][key]-old[key]);
     assert.ok(forward>0&&bottom<0);
     maxSlip=max(maxSlip,abs(forward+bottom));rolling++
    }
   }
   previousPose.set(mesh,now)
  }
  for(const [i,h] of lamps.entries()){
   if(prev[i]){
    const p=prev[i],d=hypot(h.x-p.x,h.y-p.y);
    maxStep=max(maxStep,abs(gain[i]-p.g));
    if(d>.181){swaps++;assert.equal(gain[i],0);assert.ok(p.g<.01)}
   }
   prev[i]={x:h.x,y:h.y,g:gain[i]};
   if(!gain[i])continue;
   // Every lit position and heading must come from one real instance.
   let match=false;
   for(const m of wheels)for(let j=0;j<m.count;j++){
    const a=m.instanceMatrix.array,o=16*j;
    if(hypot(h.x-a[o+12],h.y-a[o+14],h.z-a[o+8],h.w-a[o+10])<.00002)match=true
   }
   assert.ok(match)
  }
 }
 assert.ok(rolling>1000&&maxSlip<.000025);
 assert.ok(swaps>0&&maxStep<.12);
 t.diagnostic('Max axle/rotation residual on actual instances '+(maxSlip*1000).toFixed(4)+' mm');
 t.diagnostic(swaps+' ownership swaps at zero gain, peak per-frame gain change '+maxStep.toFixed(4))
});

const geometry=mesh=>{
 const g=mesh.geometry,attrs=g.attributes,index=g.index.array,triangles=[];
 const p=k=>new T.Vector3().fromBufferAttribute(attrs.position,index[k]);
 for(let j=0;j<index.length;j+=3){
  const t=new T.Triangle(p(j),p(j+1),p(j+2));
  // A sprite's four positions intentionally coincide before its shader.
  if(!attrs.tint)assert.ok(t.getArea()>1e-9);
  if(attrs.color)t.ink=new T.Color().fromBufferAttribute(attrs.color,index[j]).getHex();
  triangles.push(t)
 }
 return triangles
};
function nearest(tris,point,dir){
 const ray=new T.Ray(point,dir),hit=new T.Vector3();
 let near=Infinity,pick;
 for(const tri of tris){
  if(!ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit))continue;
  const d=point.distanceTo(hit);
  if(d<near){near=d;pick=tri}
 }
 return pick?.ink
}
test('the actual side panels expose all three joints and both lamp housings',t=>{
 const meshes=buildFleet(false).scene.children;assert.equal(meshes.length,24);
 let seamPoints=0;
 const paint=[0x192339,0xd7a454,0xc1c8d6,0x132937];
 for(let i=0;i<4;i++){
  const body=geometry(meshes[i*6]),van=i===3;
  const seam=new T.Color(paint[i]).multiplyScalar(.33).getHex();
  const joints=body.filter(tri=>{
   if(tri.ink!==seam)return false;
   const {a,b,c}=tri;
   return Math.abs(a.x)>.75&&Math.min(a.y,b.y,c.y)>.221&&
      Math.max(a.y,b.y,c.y)<.92&&Math.abs(a.z-b.z)<.011&&
      Math.abs(a.z-b.z)>.009&&Math.abs(a.y-b.y)<1e-6
  });
  assert.equal(joints.length,54);
  for(const {a,b,c} of joints)for(const u of [.12,.43,.87]){
   const y=a.y+(c.y-a.y)*u,z=(a.z+b.z)/2+(c.z-b.z)*u;
   if(y>.861-z*(van?.013:.025)-.013)continue;
   const s=Math.sign(a.x);
   assert.equal(nearest(body,new T.Vector3(3*s,y,z),new T.Vector3(-s,0,0)),seam);
   seamPoints++
  }
  for(const s of [-1,1]){
   const front=(x,y)=>nearest(body,new T.Vector3(x*s,y,3),new T.Vector3(0,0,-1));
   assert.equal(front(.504,.623),0xffffff);
   assert.equal(front(.644,.623),0xfff8cc);
   assert.equal(front(.801,.623),0xe29131);
   for(let j=-3;j<=3;j++)assert.equal(front(.208,.626+j*.032),j%2?0x4e5661:0x818a9b);
   for(const d of [-1,1])assert.equal(nearest(body,new T.Vector3(s*.584,.63+d*.044,-3),new T.Vector3(0,0,1)),0xfe3224)
  }
 }
 t.diagnostic(seamPoints+' side seam probes outside the chrome sill')
});

test('the four cab profiles carry continuous glass tangents, including the sloped rear screen',()=>{
 for(const small of [true,false]){
  const {children}=buildFleet(small).scene;
  for(let i=0;i<4;i++){
   const {position:p,uv}=children[6*i].geometry.attributes;
   const joins=new Map(),hits=[0,0];
   for(let j=0;j<uv.count;j++){
    const tag=uv.getX(j);
    if(tag<2)continue;
    assert.ok(tag===2||tag===3);
    assert.ok(Number.isFinite(uv.getY(j)));
    const point=[tag,p.getX(j),p.getY(j),p.getZ(j)].join(',');
    if(joins.has(point)){
     assert.equal(joins.get(point),uv.getY(j));
     hits[tag-2]++
    }else joins.set(point,uv.getY(j))
   }
   assert.ok(hits[0]>=16&&hits[1]>=8);
   const wind=children.slice(i*6,i*6+6).filter(o=>o.material.userData.screen);
   assert.equal(wind.length,1);
   const {x,y}=wind[0].material.userData.screen;
   assert.ok(x>0&&y>0&&x+y<3)
  }
 }
});
test('street polygon holes and building boundaries still agree with the surveyed map',t=>{
 const prior=survey.buildings.filter(([,,,,p])=>p.some(q=>Math.hypot(...q)<89)).map(o=>o[4]);
 const sample=(x,z)=>{
  const level=survey.streets.some(r=>inside(x,z,r[0])&&!r.slice(1).some(p=>inside(x,z,p)))?0:.106;
  const boundary=(x/17.4)**2+(z/15.51)**2>1&&!(z>11.37&&z<19.7&&Math.abs(x)<6.624);
  assert.equal(ground(x,z),level);
  assert.equal(ground(x,z),level);
  assert.equal(blocked(x,z),boundary||prior.some(b=>inside(x,z,b))||blockers.some(b=>inside(x,z,b)))
 };
 for(let i=-80;i<=80;i++)for(let j=-80;j<=80;j++)sample(i*.243,j*.261);
 for(const r of survey.streets)for(const p of r)for(const [x,z] of p)sample(x,z);
 const mark=blockers.length;
 try{
  blockers.push([[-.2,-.2],[.2,-.2],[.2,.2],[-.2,.2]]);sample(0,0);sample(0,.25);
  assert.equal(blocked(0,0),true)
 }finally{blockers.length=mark}
 t.diagnostic('25,921 street locations plus surveyed vertices and a temporary obstacle')
});

// The visual cull may skip a cab only when neither the eye nor the full
// wet-road camera can see its body, spinning wheels or headlight footprint.
for(const small of [false,true])test('Cab visibility includes the entire mirrored beam, small='+small,t=>{
 const {scene,update}=buildFleet(small),parts=scene.children;
 const centre=new T.Vector3(0,0,2.639),hull=new T.Sphere(centre,6.51);
 const masks=parts.filter(m=>m.material.uniforms?.contactAxles),car=new T.Matrix4();
 const p=new T.Vector3();
 for(const m of parts){
  const {position,uv}=m.geometry.attributes;
  for(let i=0;i<position.count;i++){
   p.fromBufferAttribute(position,i);
   if(m.material.userData.axles&&uv.getX(i)>.5){
    const z=m.material.userData.axles[p.z<0?0:1];
    assert.ok(hypot(p.x,.341,z-centre.z)+hypot(p.y-.341,p.z-z)<hull.radius)
   }else assert.ok(hull.containsPoint(p))
  }
 }
 update(start,curb);
 for(const m of parts)m.computeBoundingSphere();
 const cam=new T.PerspectiveCamera(57,1.8,.089,768),mirror=cam.clone(),clip=new T.Matrix4();
 const frustum=c=>{
  c.updateProjectionMatrix();c.updateMatrixWorld();
  return new T.Frustum().setFromProjectionMatrix(clip.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
 };
 const poses=m=>Array.from({length:m.count},(_,i)=>{
  m.getMatrixAt(i,car);
  const c=centre.clone().applyMatrix4(car);
  return [c,car.elements.join(',')]
 });
 let clipped=0,kept=0,reflected=0;
 for(let k=0;k<96;k++){
  const a=k*.492;cam.fov=20+44*(.5+.5*sin(a*.31));cam.aspect=small?2.15:1.778;
  cam.position.set(10*cos(a*.221),1.65+.27*cos(a),14*sin(a*.143));
  cam.rotation.set(.74*sin(a*.64),a,.059*cos(a*.13),'YXZ');
  const band=1.113;mirror.copy(cam);mirror.zoom=cam.zoom/band;mirror.position.y*=-1;
  mirror.rotation.set(-cam.rotation.x,cam.rotation.y,-cam.rotation.z,'YXZ');
  const f=frustum(cam),r=frustum(mirror);
  update(start+cycle*k/96,curb);
  const full=masks.map(poses),lights=[...cues.headlampGain.value];
  update.submit(cam,band);
  assert.deepEqual([...cues.headlampGain.value],lights);
  for(const [j,m]of masks.entries()){
   const seen=new Set(poses(m).map(v=>v[1]));
   for(const [c,key]of full[j]){
    const box=new T.Sphere(c,6.51);
    if(!f.intersectsSphere(box)&&r.intersectsSphere(box))reflected++;
    if(f.intersectsSphere(box)||r.intersectsSphere(box))assert.ok(seen.has(key));
    if(seen.has(key))kept++;else clipped++
   }
  }
  for(const m of parts)assert.equal(m.visible,m.count>0)
 }
 assert.ok(clipped>kept&&reflected>0);
 t.diagnostic(kept+' retained, '+clipped+' out of frame, '+reflected+' require the reflection margin')
});
