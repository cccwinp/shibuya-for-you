import {clamp,mix,ease} from './util.js';
import {cuts as cut} from './sequence.js';

const rad=Math.PI/180,delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Interpolate positions and field of view; blend rotations on their shortest arc.
export function between(a,b,k){
 return a.map((n,i)=>i===2?n+delta(b[i]-n)*k:mix(n,b[i]??0,k))
}
export function sight(site,x,z,height,fov,u=0,v=0,roll=0){
 const [X,Y,Z]=site.pos,dist=Math.hypot(Z-z,X-x);
 const pitch=Math.atan2(Y-height,dist);
 const yaw=Math.atan2(x-X,z-Z);
 return [x,z,yaw+fov*rad*u/Math.max(.423,Math.cos(pitch)),pitch+fov*rad*v,fov,height,roll*rad]
}
// A Hermite rail for the last part. Horizontal geography stays fixed as
// the shells rise above the opposite façades. End at a walkable eye height.
const crane=[
 [25.65,-5.67,.224,-.303,.617,33,2.73,-.006],
 [26.76,-5.94,.42,-.154,.53,47.45,2.122,.008],
 [27.98,-6.744,1.477,-.046,.478,59.8,1.671,.004],
 [28.77,-6.71,1.66,-.026,.624,62.2,1.73,-.015],
 [29.94,-6.377,1.82,-.017,.911,62.44,1.819,-.011],
 [31.44,-5.991,2.1,-.041,.941,63.51,2.06,.008],
 [32.59,-5.61,2.55,-.007,.955,64.57,2.23,.011],
 [34.97,-4.165,4.106,.052,.975,65.24,2.416,.002],
 [36.28,-3.978,4.53,.023,.979,65.63,2.43,-.006],
 [37.78,-3.735,4.994,-.018,.979,65.74,2.43,-.003],
 // The street lens varies with the aspect ratio. The view blends to
 // that measured angle over the descent, starting from this wide shot.
 [39.91,-3.53,5.429,-.084,.788,65.74,2.19,.004],
 [42.26,-3.432,5.86,-.078,.486,65.74,1.927,.002],
 [45,-3.38,6.116,-.061,.338,65.74,1.667,0]
];
// Limit pitch on the ascent. A steep tilt out of the street shot used
// to overshoot the next key, even with the detour to the crowd removed.
function slope(a,b,c,j){
 if(a[j]===b[j]||b[j]===c[j])return 0;
 if(j!==4)return (c[j]-a[j])/(c[0]-a[0]);
 const u=(b[j]-a[j])/(b[0]-a[0]),v=(c[j]-b[j])/(c[0]-b[0]);
 return u*v>0?2*u*v/(u+v):0
}
function rail(t){
 let k=1;while(k<crane.length-1&&t>crane[k][0])k++;
 const a=crane[Math.max(0,k-2)],b=crane[k-1],c=crane[k],d=crane[Math.min(k+1,crane.length-1)];
 const dur=c[0]-b[0],s=clamp((t-b[0])/dur);
 let vector=[];
 for(let j=1;j<8;j++){
  const p=slope(a,b,c,j)*dur,q=slope(b,c,d,j)*dur;
  vector.push(mix(b[j],c[j],ease(s))+p*s*(s-1)**2+q*s*s*(s-1))
 }
 return vector
}
export function opening(sites,p){
 const [x,z,yaw]=p;
 let best=9,distance=Infinity;
 for(let id of [9,19,4,5,10]){
  const [a,,b]=sites[id].pos;
  const bias=id===9?-.086:id===5?.13:0;
  const turn=Math.abs(delta(yaw-Math.atan2(x-a,z-b)))+bias;
  if(turn<distance){distance=turn;best=id}
 }
 return best
}
export function direct(t,origin,sites,u,reduced=false,side=9,stepLift=0){
 const T=(a,b)=>clamp((t-a)/(b-a));
 const S=(a,b)=>ease(T(a,b));
 // A short acceleration with a long, quiet landing. Zero velocity at both
 // ends, independent of how many frames the browser can present.
 const impulse=(a,b)=>{const s=T(a,b);return 1.-(1.-s)**4*(1.+4.*s)};
 // Keep the close pass through the first portrait. Meet the existing
 // portrait track at rest, before the first change of billboard.
 const join=S(1.39,2.248);
 const eye=origin[5]-stepLift*join;
 const approach=.067*impulse(0,.626)+.933*S(.056,1.923);
 const pushIn=(a,b)=>reduced?S(a,b):mix(S(a,b),approach,join);
 const reply=reduced?S(2.55,4.98):.82*S(cut.echo-.298,cut.echo+.346)+.18*S(2.384,cut.corner);
 const frame=(id,...args)=>sight(sites[id],...args);
 let a,dist=49;
 u.dream.value=S(-1.14,7.55)*(1.-.59*S(39.91,45));
 u.soften.value=reduced?0:(S(-.588,-.32)-S(-.179,.42))*.22;
 const quiet=reduced?S(-.409,-.292):S(-.409,-.264);
 u.exposure.value=.998-.211*quiet+.188*S(reduced?0:-.044,1.164)-.036*S(15,25)+.058*S(38,44);
 if(t<cut.corner&&side!==9){
  // Optional look from another approach. All four routes share the first
  // piano onset and meet at the next bar without resetting the visitor.
  const h=S(-1.285,5.12),push=pushIn(-.64,2.337),left=reply;
  const [endX,endZ,endY,fa,fb,next,d]=({
   19:[-6.82,-.939,4.65,36.8,24.5,9,41],
   10:[-2.31,6.81,3.29,34.7,31.67,10,33],
   4:[-4.82,-.188,6.55,23.1,21.1,22,54],
   5:[-4.77,1.81,7.08,21.25,25,4,60]
  })[side];
  const x=mix(origin[0],endX,h),z=mix(origin[1],endZ,h),y=mix(eye,endY,h);
  const target=mix(fa,fb,left),fov=mix(origin[4],target,push);
  const one=frame(side,x,z,y,fov,side===10?.102:-.063,-.006,-.68);
  const two=frame(next,x,z,y,fov,side===10?-.072:.043,-.013,1.063);
  a=between([...origin.slice(0,6),0],between(one,two,left),S(-1.262,.753));
  a[0]=x;a[1]=z;a[4]=fov;a[5]=y;dist=mix(14,d,S(-.88,.717))
 }else if(t<cut.corner){
  // Keep the ground, horizon and peripheral lights continuous through the
  // sound cut. A small sign is legible before it expands to fill the tower.
  const h=S(-1.28,cut.corner),push=pushIn(-.409,2.248);
  const start=[...origin.slice(0,6),0];
  let x=mix(origin[0],-4.71,h),z=mix(origin[1],-1.179,h);
  let y=mix(eye,3.971,h)+.97*S(.642,2.246)*(1.-S(2.387,3.712));
  const left=reply,rise=S(-.99,.711);
  const fov=mix(origin[4],19.96,push)-2.26*left;
  const gazeA=frame(9,x,z,y,fov,-.017+.066*push,.023,-.81*push);
  const gazeB=frame(11,x,z,y,fov,-.074,.012,1.41);
  const look=between(gazeA,gazeB,left);
  const lookIn=rise*.863+push*.137;
  a=between(start,look,lookIn);a[0]=x;a[1]=z;a[5]=y;a[4]=fov;
  a[3]-=(1.-S(-.91,.425))*.03*S(-1.28,-.919);
  dist=mix(12,51,S(-.82,.95));
 }else if(t<cut.east){
  // Carry the pan around the curved rooftop, pass the seam on the reply,
  // then leave clear time to read the new picture before the next cut.
  const phase=T(cut.corner,cut.east);
  const hit=S(cut.reply-.337,cut.reply+.336);
  const step=reduced?phase:.55*phase+.16*impulse(cut.corner,5.986)+.29*hit;
  const x=mix(-9.92,-2.12,step),z=mix(.74,-5.135,step);
  const widen=reduced?0:1.358*(S(7.134,7.447)-S(7.447,7.951));
  a=frame(4,x,z,mix(10.87,8.44,step),mix(23.56,20.46,step)+widen,mix(.019,.077,step),.012,2.24-3.757*step);
  dist=49;
 }else if(t<cut.glass){
  const s=T(cut.east,cut.glass);
  a=frame(10,-.465+2.983*s,7.164-3.172*s,2.59-.708*s,35.754-3.623*s,.134-.171*s,-.013,1.558-1.94*s);
  dist=33;
 }else if(t<cut.water){
  // A single truck across the convex glass. Carry the same direction
  // through both changes of subject, easing slightly between the beats.
  const travel=T(cut.glass,cut.water);
  const s=reduced?travel:.55*travel+.225*S(cut.double-.367,cut.double+.367)+.225*S(cut.triple-.39,cut.triple+.39);
  const x=mix(-12.27,2.183,s),z=mix(-.836,6.145,s),y=mix(6.6,2.125,s);
  const dip=reduced?0:S(14.803,cut.water);
  a=frame(19,x,z,y,mix(34.483,30.25,s)+dip*.94,.074-.144*s,-.028-.051*dip,2.17-4.602*s);
  dist=43;
 }else if(t<cut.return){
  if(reduced){
   // Keep the established wide view for reduced motion.
   const v=T(cut.street,cut.return),h=.26*v+.74*ease(v);
   a=between([-6.392,5.074,-.259,.375,67.64,1.267,-.019],[-4.785,5.757,.117,.286,67.36,1.161,.018],h);
   a[3]-=.037*Math.sin(v*Math.PI);dist=30
  }else{
   // One shot from the reflection to the actual portrait on QFRONT.
   // The street beat is inside the tilt. Keep the two images on the
   // same vertical until the crowd has passed through the centre.
   const beat=cut.street,low=S(cut.water,beat+.075);
   const lift=S(beat-.354,beat+.686),back=S(cut.water+.13,beat+.926);
   const pan=S(beat+.202,cut.return);
   const x=-5.354-.61*back+1.179*pan,z=4.202+1.15*back+.405*pan;
   const y=1.481-.32*low;
   const pitch=-.632+.05*low+.917*lift-.049*pan;
   const yaw=-.304+.045*back+.376*pan;
   const fov=mix(48.02,67.36,S(cut.water+.075,beat+.757));
   a=[x,z,yaw,pitch,fov,y,.047-.066*lift+.037*pan];
   // Ease in dioptres so focus passes over the paint and umbrellas
   // before the face on the glass becomes sharp.
   dist=1/mix(1/2.577,1/30,S(beat-.311,beat+.415))
  }
 }else if(t<cut.reverse){
  const s=T(cut.return,cut.reverse),j=reduced?S(18.424,19.179):.862*S(cut.pair-.218,cut.pair+.241)+.138*s;
  let av=[m(-5.613,-13.67),m(-4.567,-8.716),m(7.62,12.274),m(21.942,19.892)];
  function m(a,b){return mix(a,b,s)}
  a=between(frame(9,...av,.105,-.047,-1.314),frame(11,...av,-.122,.024,1.617),j);
  dist=45;
 }else if(t<cut.home){
  const s=T(cut.reverse,cut.home);
  a=frame(10,mix(6.473,-3.622,s),mix(9.28,4.17,s),mix(5.703,2.678,s),mix(37.96,31.856,s),.08+.069*s,-.038,mix(-1.022,2.26,s));
  dist=32;
 }else if(t<25.65){
  const s=T(cut.home,25.65),stop=S(24.291,25.65);
  const x=mix(7.69,-5.67,s),z=mix(2.286,.224,s),y=mix(4.612,2.73,s);
  a=frame(19,x,z,y,35.391-3.53*s,-.071+.094*s,-.041,-1.53+1.53*s);
  a=between(a,rail(25.65),stop);dist=mix(41,43,stop);
 }else{
  a=rail(t);dist=43+148*(S(28.63,30.719)-S(37.78,41.32));
 }
 if(!reduced&&t<2.172){
  const turn=S(-.331,.741),yaw=origin[2];
  const start=[origin[0]-.126*turn*Math.cos(yaw)-.077*turn*Math.sin(yaw),
   origin[1]+.126*turn*Math.sin(yaw)-.077*turn*Math.cos(yaw),yaw+.008*turn,
   origin[3]+.013*turn,origin[4]-.98*turn,origin[5]+.019*turn,-.007*turn];
  // Carry the street across the cut, then rack from the water to the face.
  const focus=frame(side,origin[0],origin[1],origin[5],origin[4]);
  const rotate=side!==9||Math.abs(delta(yaw-focus[2]))>.285||Math.abs(origin[3]-focus[3])>.219;
  const lead=rotate?S(-.267,1.327):S(.195,2.172);
  a=between(start,a,lead);
  const macro=S(-.586,-.19)*(1.-S(.085,.857));
  dist=1./mix(1./dist,1./.721,macro);
 }
 if(!reduced){
  // Continue the lateral motion for a few frames on both sides of the
  // match cut. Camera motion blurs in the optical pass, never the face.
  const sweep=S(4.823,cut.corner)-S(cut.corner,5.162);
  a[2]+=sweep*(t<cut.corner?.052:-.055);
  a[6]-=sweep*.013;
  u.soften.value+=sweep*sweep*.213;
 }
 if(reduced){
  a[6]=0;u.soften.value=0;
 }
 u.focusM.value=dist;
 return a
}
