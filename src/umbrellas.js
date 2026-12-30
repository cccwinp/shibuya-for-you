import {directLight} from './irradiance.js';
import * as T from 'three';
import {TAU} from './util.js';
import {cues,common} from './light.js';
import {probe} from './enamel.js';

// A clear vinyl umbrella over eight bowed gores. The same instance buffers
// drive the arm, grip, sliding ferrule and the surface without a position lag.
export function umbrellas(scene,g,lite,lead=false,pavement={value:0}){
 const geometry=new T.InstancedBufferGeometry();
 const xyz=[],indices=[],parameters=[],normals=[];
 const put=(p,m,r=0,a=0)=>{xyz.push(...p);parameters.push(m,r,a)};
 const [width,length,drop,fold,sx,sz]=lead?[.798,.804,.379,.017,.096,.088]:[.636,.625,.326,.011,.066,.052];
 const gore=(j,t,r,surface=false)=>{
  const a=(j+t)*TAU/8+.186,swag=4*t*(1-t),c=Math.cos(a),s=Math.sin(a);
  const arch=1.-.069*swag,u=r*arch*c,v=r*arch*s;
  if(surface){
   // Differentiate the bowed surface along a rib and around its arc.
   // The next gore has its own tangent at the seam. Shared radial rings
   // have identical normals, so a reflected light can cross them smoothly.
   const slope=(-2*drop*r+fold*swag)/arch;
   const side=32*(1-2*t)*(fold+.069*slope)/(TAU*arch);
   const x=(sx-slope*c+side*s)/width,z=(sz-slope*s-side*c)/length;
   const d=1/Math.hypot(x,1,z);
   normals.push(x*d,d,z*d)
  }
  return [.161+u*width,2.045-drop*r*r+fold*swag*r-sx*u-sz*v,.186+v*length]
 };
 const grey=1,steel=2,sole=3;
 function truss(a,b,r,kind){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
  const w=new T.Vector3(.2,.1,1.).cross(v).normalize().multiplyScalar(r);
  const u=v.clone().cross(w);
  let i=xyz.length/3,n=lite?3:4;
  for(let k=0;k<n;k++){
   let phi=k*TAU/n,offset=u.clone().multiplyScalar(Math.cos(phi)).addScaledVector(w,Math.sin(phi));
   for(let p of [a,b]){
    put(offset.clone().add(new T.Vector3(...p)).toArray(),kind);
    normals.push(offset.x/r,offset.y/r,offset.z/r)
   }
   let q=i+k*2,j=i+(k+1)%n*2;
   indices.push(q,q+1,j,q+1,j+1,j)
  }
 }
 const arcs=lite?3:8,N=lite?3:8;
 for(let j=0;j<8;j++){
  // A bowed gore is continuous up the radius. Reuse each ring's actual
  // vertices. Its neighbouring gore still needs its own seam tangent.
  const ring=k=>{
   const start=xyz.length/3,r=k/arcs;
   for(let x=0;x<=N;x++)put(gore(j,x/N,r,true),0,r,j+x/N);
   return start
  };
  let lower=ring(0);
  for(let k=0;k<arcs;k++){
   const upper=ring(k+1);
   for(let x=1;x<=N;x++){
    const a=lower+x,b=upper+x;
    indices.push(a-1,b-1,a,a,b-1,b)
   }
   lower=upper;
   truss(gore(j,0,k/arcs),gore(j,0,(k+1)/arcs),.0032,grey);
  }
  const pt=gore(j,0,1);truss(pt,[pt[0],pt[1]-.017,pt[2]],.006,steel);
  truss([.167,1.699,.189],gore(j,0,.604),.0027,steel);
 }
 truss([.182,.911,.194],[.161,2.076,.186],.0061,steel);
 truss([.174,1.01,.194],[.176,1.147,.194],.0151,sole);
 truss([.17,1.668,.192],[.17,1.717,.192],.019,sole);
 truss([.161,2.035,.186],[.161,2.116,.186],.01,sole);
 for(let i=0;i<10;i++){
  let arc=j=>[.18,1.028-.048*Math.sin(j*Math.PI/10),.242-.048*Math.cos(j*Math.PI/10)];
  truss(arc(i),arc(i+1),.0126,sole)
 }
 geometry.setIndex(indices);
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 geometry.setAttribute('panel',new T.Float32BufferAttribute(parameters,3));
 for(let a of ['loc','stepData'])geometry.setAttribute(a,g.getAttribute(a));
 const m=new T.ShaderMaterial({
   defines:{BLUE:lead?1:0},uniforms:{...cues,skyFold:probe,pavement},side:T.DoubleSide,transparent:!lead,depthWrite:lead,forceSinglePass:true,
   vertexShader:`attribute vec4 loc,stepData;
    attribute vec3 panel;
    uniform float pavement;
    varying vec3 xyz,mark,skin;
    void main(){
     mark=panel;
     vec3 p=position;
     float turn=loc.z,c=cos(turn),s=sin(turn);
     p.y-=.022*abs(sin(stepData.x))*stepData.y;
     float size=mix(.995,loc.w,.548);
     mat2 yaw=mat2(c,-s,s,c);
     skin=normal;
     skin.xz=yaw*normal.xz;
     skin.y*=loc.w/size;
     p.xz=yaw*p.xz*loc.w;
     xyz=vec3(p.x+loc.x,(p.y-1.093)*size+1.093*loc.w+pavement,p.z+loc.y);
     gl_Position=projectionMatrix*viewMatrix*vec4(xyz,1.);
    }`,
   fragmentShader:common+directLight+`
    varying vec3 xyz,mark,skin;
    uniform samplerCube skyFold;
    uniform float cinema,rainTime;
    // Droplets stick to the vinyl gores and creep towards their tips.
    // Both the frozen street and its mirror use the same canopy coordinates.
    vec3 dropsOnGore(vec2 panel,float scale){
     vec2 p=panel*scale;
     float col=floor(p.x);
     float rate=fract(sin(col*141.879)*1658.545);
     p.y-=rainTime*(.117+rate*rate*.774);
     vec2 bin=floor(p);
     vec3 seed=fract(sin(vec3(dot(bin,vec2(.72,5.4)),dot(bin,vec2(5.51,1.42)),dot(bin,vec2(8.1,3.07))))*1685.8);
     vec2 q=fract(p)-.5-.62*(seed.xy-.5);
     q.y*=.829-.284*rate;
     float d=length(q);
     float r=.039+.084*seed.z;
     float w=max(.013,.52*length(fwidth(panel*scale)));
     float bead=(1.-smoothstep(r-w,r+w,d))*smoothstep(.24,.66,seed.z)*(1.-smoothstep(.111,.291,w));
     return vec3(q/max(.001,r),1.)*bead;
    }
    void main(){
     vec3 ray=normalize(xyz-cameraPosition);
     vec3 n=normalize(skin);
     if(dot(n,ray)>0.)n=-n;
     float fres=pow(1.-abs(dot(n,ray)),2.34);
     float edge=fract(mark.z+.5)-.5;
     float seam=1.-smoothstep(.004,.029,abs(edge));
     float trim=smoothstep(.972,.984,mark.y);
     vec3 shine=textureCube(skyFold,reflect(ray,n),1.22).rgb;
     vec3 base=mix(vec3(.056,.084,.126),vec3(.17,.226,.331),fres);
     base+=shine*(.61+.52*fres);
     base+=vec3(.06,.037,.018)*step(.5,fract(mark.z*.125));
     float a=.181+.32*fres+seam*.09+trim*.42;
     #if BLUE
      // Dark blue silk and a single pale binding, close to the lens.
      float fold=.5+.5*cos(6.283*mark.z);
      float runoff=.5+.5*cos(67.2*mark.z+mark.y*13.);
      base=vec3(.006,.013,.027)*(.53+.38*fold+.088*runoff);
      base+=shine*(.011+.128*fres*fres+.056*seam);
      base+=vec3(.006,.017,.023)*(seam+.23*runoff);
      base=mix(base,vec3(.126,.153,.185)+.4*shine,trim*.813);a=1.;
     #endif
     if(mark.x>0.){base=mark.x<1.5?vec3(.069,.078,.113):mark.x>2.5?vec3(.031,.028,.055):vec3(.254,.248,.292);a=.9;}
     base*=1.-.6*quiet;
     vec3 lamps=incident(xyz,n,-ray,.212+.523*trim+.486*seam,1.34+1.06*fres);
     base+=lamps+flare*(.21+.81*trim)+screenCast*.035;
     // The close canopy fills the frame even on automatic quality.
     // Keep its wet surface at every setting. Distant vinyl uses the
     // individual bead shader only on the cinema preset.
     if((BLUE==1||cinema>.5)&&mark.x==0.&&mark.y>.09){
      float near=1.-smoothstep(3.,9.,length(cameraPosition-xyz));
      vec3 drop=dropsOnGore(vec2(mark.z*.624,mark.y),29.);
      float wet=drop.z*near*smoothstep(.13,.61,mark.y);
      float spec=pow(max(0.,1.-length(drop.xy-vec2(-.26,.39))),3.);
      vec3 reflected=textureCube(skyFold,reflect(ray,normalize(n+.41*vec3(drop.x,.21,drop.y))),.67).rgb;
      vec3 bead=(.24+1.46*spec)*(reflected+.721*lamps+vec3(.112,.157,.203)+flare);
      base+=wet*bead;
      a+=wet*.439;
     }
     #if !BLUE
      // The ribs sit just below the clear membrane. Keep a narrow
      // contact shadow and a broken wet glint on its illuminated side.
      if(mark.x==0.&&mark.y>.08&&cinema>.5){
       float w=clamp(fwidth(mark.z)*.69,.002,.11);
       float weight=smoothstep(.14,.49,mark.y)*(1.-smoothstep(.023,.102,w));
       float fold=(.5-.5*cos(6.28318*mark.z))*mark.y;
       float ridge=1.-smoothstep(.018,.044+w,abs(edge-.013));
       float wetEdge=1.-smoothstep(.003,.011+w,abs(edge+.013));
       vec3 bank=keyEnergy[1].rgb+keyEnergy[2].rgb+flare;
       base*=1.-weight*(.43*ridge+.073*fold);
       base+=(.037*shine+.234*bank)*weight*wetEdge;
       a+=weight*(.088*ridge-.041*fold);
      }
      base+=firePower*vec3(.229,.112,.046)*(.74*trim+.39*seam+.58*fres);
      base+=vec3(.011,.019,.023)*fres*trim;
     #endif
     a=clamp(a+dot(lamps,vec3(.133,.244,.066)),0.,1.);
     gl_FragColor=vec4(base,a);
     #include <colorspace_fragment>
    }`
 });
 const caps=new T.Mesh(geometry,m);
 caps.renderOrder=3;caps.frustumCulled=false;
 if(lite)caps.layers.set(1);
 scene.add(caps);return geometry
}
