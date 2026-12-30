import * as T from 'three';
import {TAU,canvas,tex,random,clamp} from './util.js';
import {map,perimeter} from './land.js';
import {pivot} from './geometry.js';
import {common,cues,nightAir} from './light.js';
import {directLight} from './irradiance.js';

// Tiny, overlapping, hand-built sprays of leaves. Three independent sprays
// share a single cutout texture, each tree has its own branching structure.
function sprays(){
 const w=384,c=canvas(w*3,w),rnd=random(8918);
 for(let n=0;n<3;n++){
  c.save();c.translate(n*w+w/2,w/2);
  for(let j=0;j<58;j++){
   // Small fans leave space between neighbouring twigs. Keep the original
   // number of leaves and the same atlas margins for the smaller mip levels.
   let a=j*2.39996,r=Math.sqrt(rnd())*132;
   a+=.155*Math.sin(4*a+n*2.37);
   const x=Math.cos(a)*r*(.918+.082*Math.sin(3*a+n)),y=Math.sin(a)*r;
   c.strokeStyle='#404349';c.lineWidth=rnd()*2.2+.8;c.beginPath();c.moveTo(x*.18,64+y*.19);c.quadraticCurveTo(x*.8,y*.46+18,x,y);c.stroke();
   const h=.58-.24*y/130+.22*(rnd()-.5);
   for(let i=0;i<21+rnd()*9;i++){
    let b=i*2.3214+j*.341,radius=(35+7*Math.sin(j*3.7+n))*Math.sqrt(rnd());
    let xx=x+radius*Math.cos(b),yy=y+radius*Math.sin(b),size=4.2+rnd()*8.4;
    let p=clamp(h*(.69+.58*rnd())*(i%9===0?1.51:1));
    c.fillStyle='rgb('+Math.floor(247*p)+' '+Math.floor(230*p+24)+' '+Math.floor(220*p+31)+')';
    c.save();c.translate(xx,yy);c.rotate(a+1.571+2.41*(rnd()-.5));
    c.beginPath();c.moveTo(0,-size);c.bezierCurveTo(size*.58,-size*.26,size*.77,size*.419,0,size);c.bezierCurveTo(-size*.72,size*.35,-size*.67,-size*.32,0,-size);c.fill();c.restore()
   }
  }
  c.restore()
 }
 return tex(c.canvas)
}
// One batch, one texture lookup. The batch's three colour components
// carry the world-space crown centre. A bent normal follows the branches,
// not the planes of the cards. Evaluate all seven lights at the vertices.
function foliage(b){
 const msaa={value:false};
 const leaves=b.shader({
  vertexColors:true,alphaToCoverage:true,
  uniforms:{...cues,atlas:{value:sprays()},msaa},
  vertexShader:`
   varying vec3 leafPoint;
   ${directLight}
   uniform float quiet;
   varying vec2 st;
   varying vec3 tone;
   float leafLight(vec3 n,vec3 l,vec3 eye){
    float facing=dot(n,l);
    // Thin sprays transmit light toward the eye at the backlit edge.
    float through=max(0.,dot(-eye,l));
    return max(0.,.11+.89*facing)+.32*through*through*max(0.,.68+facing);
   }
   void main(){
    st=uv;
    vec3 branch=position-color;
    vec3 n=normalize(branch+vec3(.0,.28,.0));
    vec3 eye=normalize(cameraPosition-position);
    float upper=smoothstep(-.93,1.87,branch.y*4.22/max(.1,color.y));
    vec3 banks=vec3(0.),sky=vec3(0.);
    if(power>.0001)for(int i=0;i<4;i++){
     vec3 l;
     vec3 source=reach(position,i,l);
     banks+=source*leafLight(n,l,eye);
    }
    if(firePower>.0001)for(int i=0;i<3;i++){
     vec3 l=normalize(183.*fireDir[i]-position);
     sky+=(fireLight[i].rgb+.32*fireFlash[i])*leafLight(n,l,eye);
    }
    vec3 base=mix(vec3(.012,.024,.027),vec3(.048,.077,.054),upper);
    vec3 lit=banks+1.58*sky;
    lit*=vec3(.098,.136,.072)*(.45+.55*upper)/(1.+.39*max(lit.r,max(lit.g,lit.b)));
    tone=base*(1.-.52*quiet)+lit;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mvPosition;
    leafPoint=position;
   }`,
  fragmentShader:`
   ${common}
   ${nightAir}
   varying vec3 leafPoint;
   uniform sampler2D atlas;
   uniform bool msaa;
   varying vec2 st;
   varying vec3 tone;
   void main(){
    vec4 ink=texture2D(atlas,st);
    float coverage=step(.393,ink.a);
    if(msaa){
     float width=clamp(.48*fwidth(ink.a),.021,.229);
     coverage=smoothstep(.393-width,.393+width,ink.a);
    }
    if(coverage<.01)discard;
    gl_FragColor=vec4(streetAir(ink.rgb*tone,leafPoint),coverage);
    #include <colorspace_fragment>
   }`
 });
 // Keep solid alpha for the single-sample street reflection and cube probe.
 leaves.onBeforeRender=renderer=>{msaa.value=renderer.getRenderTarget()?.samples>1};
 return leaves
}
export function zelkova(q){
 const {b,lamp}=q,leaves=foliage(b);
 const sheet=b.tables.get(leaves);
 const rnd=random(1851);
 function tree(x,z,size,boxed=0){
  const F=pivot(x,z,(x+z)*.063),fixed=boxed===2;
  perimeter(F,size*.59,size*.59);
  if(boxed){
   let w=fixed?2.71:1.46;
   b.box(F,0,.173,0,w,.339,w,'#434951','#757470');
   b.box(F,0,.374,0,w+.058,.106,w+.034,'#565559','#827d77');
   b.box(F,0,.429,0,w-.172,.038,w-.17,'#222726');
   perimeter(F,w+.19,w+.19)
  }else{
   b.box(F,0,.047,0,.96,.084,.9,'#3a3b3f','#55504a');
   for(let j=-4;j<=4;j++)b.box(F,j*.098,.097,0,.042,.018,.826,'#1c2327')
  }
  const p=(u,y,v)=>F.p(size*u,size*y,size*v);
  let twist=.172*(rnd()-.5);
  b.bar(p(0,.026,0),p(twist,1.75,.051),.139*size,'#413c3b',9);
  b.bar(p(twist,1.65,.046),p(-twist,3.295,.098),.111*size,'#353235',8);
  b.bar(p(-twist,3.2,.086),p(-.31,4.6,.23),.075*size,'#42373b',7);
  for(let y of [.97,1.065])b.bar(p(twist*.51,y,.014),p(twist*.51,y+.05,.014),.148*size,'#7a7871',8);
  const count=fixed?15:10;
  const axis=.314*x+.761*z;
  const centre=p(.0,fixed?4.71:4.22,.0);
  for(let j=0;j<count;j++){
   let a=j*TAU/count+rnd()*.7,h=3.16+j*.179+rnd()*.917,r=(.76+rnd()*.683)*(j>=count-2?.52:1);
   // A small asymmetric fan broadens just above the forks.
   const lean=.147*(h-3.14);
   let u=Math.sin(a)*r+Math.cos(axis)*lean,v=Math.cos(a)*r+Math.sin(axis)*lean;
   b.bar(p(-twist,2.31+j*.117,.042),p(.66*u,h-.68,.55*v),size*(.073-.0018*j),'#403c40',5);
   b.bar(p(.66*u,h-.68,.55*v),p(u,h+.17,v),.033*size,'#2f3337',5);
   const n=j<5?2:3;
   for(let k=0;k<n;k++){
    let theta=a+k*2.0654,spread=.79+.33*rnd();
    let x0=u+(rnd()-.5)*.711,z0=v+(rnd()-.5)*.721,y0=h+rnd()*.576,
       W=(1.954+rnd()*1.143)*.5*spread,H=W*(.611+.353*rnd()),tilt=(rnd()-.5)*.83;
    // Bend each spray around its twig, sharing all interior vertices.
    // A side view then sees the ends, even when it is parallel to the stem.
    const sin=Math.sin(theta),cos=Math.cos(theta),m=(j+k)%3;
    const rise=Math.max(0,y0-(fixed?5.39:4.66)),tip=clamp(rise*1.31);
    // Short terminal twigs fan out across the crown. Keep tall shoots
    // from ending in a single large vertical plane above the branches.
    y0+=rise/(1+1.9*rise)-rise;
    W*=1-.187*tip;H*=1-.391*tip;tilt*=1-.38*tip;
    const curl=(k===1?-.294:.281)*W;
    const roll=.286*Math.cos(axis+theta*3.12);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     const arch=tilt*dy+curl*(1.-dx*dx-.65*dy*dy);
     const along=W*(dx-.29*roll*dy);
     const i=sheet.pos.length/3;
     sheet.pos.push(...p(x0+cos*along+sin*arch,y0+H*(.856*dy+roll*dx-.185*dx*dx),z0-sin*along+cos*arch));
     sheet.col.push(...centre);sheet.uv.push((m+.501+.489*dx)/3,.5035+.4825*dy);
     if(dx>-1&&dy>-1)sheet.idx.push(i-4,i-3,i,i-4,i,i-1)
    }
   }
  }
  if(fixed)lamp(F,0,.45,.1,'#cc9b54',1.53,.18)
 }
 for(let [x,z] of map.trees)tree(x,z,.818+.29*rnd());
 for(let row of [
  [-35.42,-9.57,1.015,0],[-39.72,-15.45,1.02,0],[-44.61,-23.49,.877,0],
  [-2.78,-23.72,.774,0],[11.24,-23.14,.784,0],[-13.71,-29.14,.894,0],
  [23.98,-8.62,.928,0],[25.12,7.85,1.12,0],[29.3,19.28,1.08,0],
  [-14.43,26.36,.938,1],[-2.38,27.02,1.06,1],[6.34,26.76,1.24,1],
  [-23.33,35.4,1.26,2],[-16.23,38.68,1.474,2],[-24.19,44.41,1.33,2],
  [-12.27,46.18,1.252,2],[-7.62,43.83,1.5,2],[1.26,37.17,1.11,1],
  [-37.54,38.28,1.132,1],[-34.14,40.13,1.132,1],
  [31.96,-15.32,.836,0],[15.217,-22.86,.828,0]
 ])tree(...row)
}
