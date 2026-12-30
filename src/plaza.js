import * as T from 'three';
import {pivot} from './geometry.js';
import {random,tex,canvas,TAU} from './util.js';
import {perimeter,map} from './land.js';

function bronze(scene,[coords,triangles],f){
 const meshData=new T.BufferGeometry();
 meshData.setAttribute('position',new T.BufferAttribute(Float32Array.from(coords,v=>v/29000),3));
 meshData.setIndex(new T.BufferAttribute(triangles,1));
 meshData.computeVertexNormals();
 const mesh=new T.Mesh(meshData,new T.ShaderMaterial({
  vertexShader:`varying vec3 v,N,p;
  void main(){
   v=position;N=mat3(modelMatrix)*normal;
   p=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
  fragmentShader:`varying vec3 v,N,p;
   float hash(vec3 x){
    x=fract(x*vec3(.1491,.1937,.1597));
    x+=dot(x,x.zxy+23.86);
    return fract((x.x+x.y)*x.z);
   }
   float grain(vec3 x){
    vec3 i=floor(x),s=fract(x);s=s*s*(3.-2.*s);
    vec2 q=vec2(0.,1.);
    return mix(
     mix(mix(hash(i),hash(i+q.yxx),s.x),mix(hash(i+q.xyx),hash(i+q.yyx),s.x),s.y),
     mix(mix(hash(i+q.xxy),hash(i+q.yxy),s.x),mix(hash(i+q.xyy),hash(i+q.yyy),s.x),s.y),
     s.z);
   }
   void main(){
    vec3 E=normalize(cameraPosition-p);
    float oxide=grain(18.*v)+.36*grain(v*81.);
    vec3 rough=vec3(grain(v*103.),grain(v*144.+10.),grain(v*164.+30.))-.5;
    vec3 n=normalize(N+.27*rough);
    vec3 k=normalize(vec3(.65,.77,-.47)),w=normalize(vec3(-.79,.36,.33));
    vec3 h=normalize(k+E),s=normalize(w+E);
    float glint=pow(max(.0,dot(n,h)),13.);
    float rim=pow(1.-max(.0,dot(E,n)),3.1);
    float polish=(1.-smoothstep(.144,.332,v.y))*smoothstep(.09,.2,v.z);
    float collar=1.-smoothstep(.004,.022,abs(v.y-.523+.079*(v.z-.05)));
    vec3 al=mix(vec3(.064,.048,.049),vec3(.056,.092,.108),smoothstep(.55,1.13,oxide));
    al=mix(al,vec3(.224,.125,.071),polish+.27*collar);
    al*=.39+.27*oxide+.47*max(0.,dot(n,k))+.18*max(.0,n.y);
    al+=vec3(.55,.36,.19)*glint+vec3(.19,.344,.435)*pow(max(0.,dot(s,n)),21.);
    al+=rim*vec3(.25,.418,.59)*(.43+.41*n.y+.21*oxide);
    al*=.75+.36*smoothstep(.032,.082,v.y);
    gl_FragColor=vec4(al,1.);
    #include <colorspace_fragment>
   }`
 }));
 mesh.rotation.y=f.yaw;mesh.position.set(...f.p(0,1.304,.034));
 scene.add(mesh)
}
function granite(){
 const c=canvas(512,512),g=c.createImageData(512,512),rnd=random(131);
 for(let i=0;i<g.data.length;i+=4){
  let value=96+rnd()*46+28*Math.sin(i/512)*Math.cos(i/17)+54*(rnd()-.5);
  g.data[i]=value;g.data[i+1]=value*.971;g.data[i+2]=value*.967;g.data[i+3]=255
 }
 c.putImageData(g,0,0);
 for(let k=0;k<5000;k++){
  c.fillStyle=k%4===1?'#e3d3be8c':'#26263372';c.fillRect(rnd()*512,rnd()*512,1+rnd()*4,1+rnd()*3)
 }
 return tex(c.canvas)
}
export function square(scene,q,data){
 const {b,signs,lamp}=q;
 const [,x,z]=map.plaza.find(t=>t[0].includes('忠犬'));
 const f=pivot(x,z,2.126);
 let stone=b.use(granite());
 b.box(f,0,.082,0,1.441,.154,1.664,'#403f47','#817773');
 b.box(f,0,.629,0,.974,1.064,1.361,'#494445','#797979');
 b.box(f,0,1.157,0,.995,.043,1.386,'#847865','#989089');
 for(let k of [-1,1]){
  let side=f.at(0,0,k*Math.PI*.5);
  b.face(side,0,.64,.489,1.352,1.018,k===1?'#928c9c':'#999196',stone);
  b.face(f.at(0,0,k===1?0:Math.PI),0,.64,.684,.95,1.019,'#b6ab9d',stone);
 }
 b.box(f,0,1.24,0,.672,.154,1.066,'#484245','#6b655f');
 b.box(f,0,1.302,0,.657,.044,1.04,'#5e615f','#717069');
 b.face(f,0,.75,.696,.188,.629,'#1f1c23');
 signs.sign(f,0,.751,.682,.161,.589,'忠犬ハチ公','#c6a36c','#232029','serif',false);
 perimeter(f,1.53,1.699);
 bronze(scene,data,f);
 // Curved stone seat around the trees, lit from the ground.
 for(let row=0;row<13;row++){
  let a=-1.11+row*.188,seat=f.at(Math.sin(a)*3.125,-Math.cos(a)*3.125,-a);
  b.box(seat,0,.263,0,.609,.488,.537,'#44404a','#85858a');
  b.box(seat,0,.519,0,.594,.067,.636,'#5c606a','#8b847c');
  b.face(seat,0,.278,.277,.479,.344,'#756f72',stone);
  perimeter(seat,.62,.602);
  if(row%4===0){
   b.box(seat,0,.471,.288,.462,.034,.032,'#edb069');
   lamp(seat,0,.412,.41,'#ffa357',.873,.313)
  }
 }
 for(let side of [-1,1]){
  b.box(f,.573*side,.194,.71,.136,.086,.119,'#1d1d21','#f4dfbc');
  lamp(f,.573*side,.247,.71,'#ffbe72',.771,.307)
 }
 const post=f.at(-1.623,-.838,.441);
 b.bar(post.p(0,.05),post.p(0,2.36),.042,'#3d444f');
 b.box(post,0,1.707,0,.612,.91,.116,'#253241');
 signs.sign(post,0,1.839,.054,.599,.526,'忠犬ハチ公像|HACHIKO','#ddd7bb','#2c3744','fine',false);
 b.face(post,0,1.429,.069,.53,.173,'#757677',stone);
 perimeter(post,.723,.282)
}

