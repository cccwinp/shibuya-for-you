import * as T from 'three';

// Record weight transfers in world coordinates. Once the shoe has lifted,
// the two short arcs stay in that puddle, even as the eye keeps walking.
// We keep only the last fraction of a second of the crowd's simulation.
const CAPACITY=768,SPAN=22,LIFE=.793;
const vertex=`
 attribute vec4 event;
 attribute vec2 axis;
 uniform vec3 tile;
 varying vec2 radius;
 flat varying vec4 fall;
 void main(){
   radius=.651*position.xy;
   fall=vec4(axis,event.zw);
   gl_Position=vec4((event.xy+radius-tile.xy)*tile.z*2.,0.,1.);
 }`;
const fragment=`
 varying vec2 radius;
 flat varying vec4 fall;
 void main(){
   vec2 axis=fall.xy;
   float t=fall.z,k=fall.w;
   float s=dot(radius,axis);
   // The sole is a short line, not a point. The trailing arc arrives a
   // little later than the front. Scatter at the ends of the shoe.
   vec2 v=radius-axis*clamp(.93*s,-.051,.124);
   float d=length(v);
   float r=.033+(.667-.126*t)*t;
   float edge=d-r+.021*s+.0084*sin(s*34.+k*16.);
   float slope=exp(-abs(edge)*59.)-.84*exp(-abs(edge+.049)*62.)+.39*exp(-abs(edge+.117)*48.);
   slope*=k*smoothstep(0.,.058,t)*(1.-smoothstep(.047,.741,t))*(.624+.37*abs(s)*2.);
   vec2 n=v/max(.008,d)*slope;
   // Positive and negative slopes accumulate independently.
   gl_FragColor=vec4(max(n,vec2(0.)),max(-n,vec2(0.)));
 }`;
export class FootWater{
 constructor(small){
  const size=small?416:704;
  this.unit=SPAN/size;
  this.tile={value:new T.Vector3(0,0,1/SPAN)};
  this.buffer=new T.WebGLRenderTarget(size,size,{depthBuffer:false,generateMipmaps:false});
  this.scene=new T.Scene();this.camera=new T.Camera();
  const g=this.geo=new T.InstancedBufferGeometry();
  const plane=new T.PlaneGeometry(2,2);
  g.setIndex(plane.index);g.setAttribute('position',plane.attributes.position);
  const part=(name,count)=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(CAPACITY*count),count);
    a.setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a
  };
  this.where=part('event',4);this.axis=part('axis',2);
  const material=new T.ShaderMaterial({
    uniforms:{tile:this.tile},vertexShader:vertex,fragmentShader:fragment,
    depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,
    blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor
  });
  const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;this.scene.add(mesh);
  this.spare=new T.Color();this.reset()
 }
 resize(size){
  if(this.buffer.width===size)return;
  this.unit=SPAN/size;this.buffer.setSize(size,size);this.empty=false
 }
 reset(){
  this.index=0;this.count=0;this.contacts=new Float32Array(CAPACITY*6);
  this.last=-1e6;this.empty=false
 }
 step(actors,time){
  const dt=time-this.last;
  if(dt===0)return;
  const continuous=dt>0&&dt<=.235;
  if(!continuous)this.count=0;
  this.last=time;
  const b=this.contacts;
  for(const a of actors){
   const phase=a.phase/Math.PI+.5;
   const from=a.stride;a.stride=phase;
   const half=Math.floor(phase);
   if(!continuous||!(from<half&&phase-from<.964)||a.gait<.3)continue;
   const k=(phase-half)/(phase-from),s=Math.sin(a.angle),c=Math.cos(a.angle);
   const side=half%2?1:-1;
   const x=(a.width*side+a.ankleX)*a.h*a.build;
   // At either heel strike, side * sin(phase) is positive. Only the
   // lateral offset changes sign. Project the same hip-to-sole swing
   // as the walking mesh, then leave the resulting wave in world space.
   const z=(.007+a.reach*a.gait)*a.h*a.build;
   const j=6*this.index;
   b[j]=a.X+c*x+s*z+((a.prevX??a.X)-a.X)*k;
   b[j+1]=a.Z-s*x+c*z+((a.prevZ??a.Z)-a.Z)*k;
   b[j+2]=time-k*dt;b[j+3]=a.gait*(.752+.287*a.mood);
   b[j+4]=s;b[j+5]=c;
   this.index=(this.index+1)%CAPACITY;this.count=Math.min(this.count+1,CAPACITY)
  }
 }
 paint(renderer,camera){
  const tile=this.tile.value,p=camera.position;
  const x=Math.round(p.x/this.unit)*this.unit,z=Math.round(p.z/this.unit)*this.unit;
  tile.set(x,z,1/SPAN);
  const b=this.contacts;
  let n=0;
  for(let i=1;i<=this.count;i++){
   const j=6*((this.index+CAPACITY-i)%CAPACITY),t=this.last-b[j+2];
   if(t>LIFE+.24)break;
   if(t>LIFE||Math.abs(b[j]-x)>12||Math.abs(b[j+1]-z)>12)continue;
   this.where.setXYZW(n,b[j],b[j+1],t,b[j+3]);this.axis.setXY(n++,b[j+4],b[j+5])
  }
  if(this.empty&&!n)return;
  this.empty=!n;this.geo.instanceCount=n;
  this.where.needsUpdate=this.axis.needsUpdate=true;
  const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
  renderer.getClearColor(this.spare);renderer.setClearColor(0,0);
  try{renderer.setRenderTarget(this.buffer);renderer.render(this.scene,this.camera)}
  finally{renderer.setRenderTarget(old);renderer.setClearColor(this.spare,alpha)}
 }
}
