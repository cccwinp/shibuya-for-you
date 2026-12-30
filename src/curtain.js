import {directLight} from './irradiance.js';
import {lamps,cast} from './bounce.js';
import {common,cues} from './light.js';
import {probe} from './enamel.js';
import * as T from 'three';
import {backdrop,tex,random,font,TAU} from './util.js';

// Site-specific curved glass. Reflections are tied to the incident view ray.
// The panes, fins, floor beams, luminous interior and street are separate layers.
export function veil(b,hub,upper=false,side=0){
 const [cx,,cz]=hub.p(0,0);
 return b.shader({
  uniforms:{...cues,...lamps,facadeMap:probe,origin:{value:new T.Vector2(cx,cz)},wall:{value:side},sealed:{value:upper?1:0}},
  transparent:!upper,depthWrite:upper,
  vertexShader:`varying vec2 st;varying vec3 world;
   void main(){
    world=position;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   ${common}
   ${cast}
   ${directLight}
   uniform samplerCube facadeMap;
   uniform vec2 origin;uniform float wall,sealed,invitation;
   varying vec2 st;varying vec3 world;
   float noise(float x){return fract(sin(floor(x)*71.593)*416.7317);}
   float pane(float u,float a,float w,float blur){return 1.-smoothstep(w,w+blur,abs(u-a));}
   void main(){
    vec2 normal=normalize(world.xz-origin);
    vec3 ray=normalize(world-cameraPosition);
    vec3 ref=reflect(ray,vec3(normal.x,0.,normal.y));
    float side=dot(ref.xz,vec2(normal.y,-normal.x));
    float g=st.x;float y=world.y;
    float sx=g*.672+side*.723+wall;
    float bend=sx+.032*sin(3.72*sx+y*.071);
    float cell=floor(g*19.);
    float reflectivity=pow(1.-abs(dot(normal,ray.xz)),3.);
    vec3 col=vec3(.032,.037,.072)+vec3(.021,.018,.042)*noise(cell*16.);
    col+=vec3(.057,.091,.159)*pane(bend,-.344,.038,.119);
    col+=vec3(.038,.047,.087)*pane(bend,.239,.023,.092);
    col+=vec3(.105,.123,.216)*pane(g-.078*side,.27,.003,.067);
    col+=vec3(.041,.051,.069)*pane(bend,.504,.005,.134);
    col+=vec3(.031,.017,.027)*sin(g*4.3+y*.138);
    // Soft return from the crimson corner sign. Break the reflection at
    // mullions and floor joints without adding another sign to the facade.
    float v=y+ray.y*4.+side*4.4;
    float stripe=.48+.48*smoothstep(.24,.375,abs(fract(v*.485)-.5));
    float beam=pane(g-.279*side,.635,.032,.12)*pane(v,21.,3.4,5.3);
    col+=stripe*beam*vec3(.357,.019,.112);
    float light=pane(fract(sx*6.+.52),.5,.008,.071)*(.19+.43*noise(cell+floor(v*.73)));
    col+=vec3(.17,.207,.325)*light*smoothstep(.28,.78,noise(cell));
    col+=vec3(.111,.153,.279)*reflectivity;
    vec3 bent=ref*53.+(world-vec3(0.,11.78,0.))*vec3(.18,1.,.18);
    bent+=vec3(.82,-.13,.176)*(noise(cell*7.)-.5)+vec3(.17,.25,.38)*sin(world.y*.74+world.x);
    vec3 alley=textureCube(facadeMap,bent,.65).rgb;
    if(sealed>.5)col*=vec3(.824,.801,.899);
    col+=sqrt(max(alley,vec3(.0)))*(.32+.16*noise(cell)+.14*reflectivity);
    col+=flare*.29+screenCast*.11;
    col*=1.-quiet*.472;
    if(sealed<.5){
     col+=vec3(.087,.104,.153)*(1.-smoothstep(8.,14.9,y));
     col+=vec3(.149,.187,.31)*pane(bend,.489,.022,.24);
     col+=vec3(.29,.11,.091)*pane(bend,-.199,.016,.236);
     col+=vec3(.401,.258,.603)*pane(g,.842,.027,.063)*(1.-smoothstep(7.,13.,y));
    }
    float alpha=sealed>.5?1.:.138+.102*noise(cell)+.154*reflectivity+.19*smoothstep(10.7,14.582,y);
    gl_FragColor=sRGBTransferEOTF(vec4(clamp(col,0.,1.),alpha));
    gl_FragColor.rgb+=wallLight(world)*(.568+.349*noise(cell));
    vec3 upright=vec3(normal.x,.009,normal.y);
    vec3 pickup=incident(world,upright,-ray,.098,.32);
    gl_FragColor.rgb+=pickup*(.55+.41*noise(cell))+.31*flare;
    gl_FragColor.rgb+=roofLight(world,upright,-ray)*(.086+.103*reflectivity)*(.68+.32*noise(cell));
    // Close panes borrow the warm light from the name strip, broken by
    // the actual 19 vertical panes and fading within one floor.
    float bank=pow(max(0.,1.-abs(y-13.417)/6.5),2.);
    gl_FragColor.rgb+=vec3(.346,.124,.033)*bank*invitation*(.55+noise(cell))*(1.-quiet);
    #include <colorspace_fragment>
   }`
 })
}
function lounge(kind,compact){
 const rnd=random(189+kind),c=backdrop(1800,450,compact),W=1800,H=450;
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const ellipse=(x,y,w,h,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()};
 const spot=(x,y,r,col,alpha)=>{
  let g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col+alpha);g.addColorStop(.33,col+'49');g.addColorStop(1,col+'00');
  rect(x-r,y-r,2*r,2*r,g)
 };
 let wall=c.createLinearGradient(0,0,0,H);
 const floor=kind===0,bar=kind===1;
 const tones=floor?['#26243a','#9e81af','#9e93c4','#42395f']:bar?['#191b2b','#685758','#a68776','#322637']:['#171623','#34374c','#565975','#232536'];
 for(let j=0;j<4;j++)wall.addColorStop([0,.261,.683,1][j],tones[j]);
 rect(0,0,W,H,wall);
 for(let x=0;x<W;x+=108){
  const f=x/108%7;
  rect(x,91,3,351,'#1c1c2d69');
  if(f<4||f>5){
   rect(x+7,99,94,243,bar?'#271823':'#191d35');
   rect(x+11,104,85,231,bar?'#5a473e':'#5a5871');
   if(floor){
    rect(x+17,112,72,208,f>5?'#8bc1de':'#e8deee');
    rect(x+27,130,52,151,f===0?'#345599':'#6c4667');
    for(let i=0;i<8;i++)rect(x+31,259-i*4,25+rnd()*16,1.4,'#ffe8f3');
    continue
   }
   for(let j=0;j<6;j++){
    let y=128+j*34;
    rect(x+7,y,94,5,'#1a1625');
    rect(x+8,y+1,94,1,'#ceab92');
    for(let z=0;z<17;z++){
     const k=x+13+z*4.83,h=8+rnd()*17;
     rect(k,y-h,3.29+rnd(),h,['#91746b','#383345','#b89d78','#e6c9bb','#775e53'][Math.floor(rnd()*5)])
    }
   }
  }
 }
 for(let k=0;k<16;k++){
  let x=(k+.4)*112;
  let y=44+5.37*k%29;
  spot(x,y,97,bar?'#ffcc94':'#ccd9ff','ad');
  ellipse(x,y,10.7,3.51,'#fff7dd');
  rect(x,72,2,21,'#454051');
  if(k%3===0&&bar){
   rect(x,83,2,49,'#221922');ellipse(x,133,14,5,'#d1a471');ellipse(x,136,12,2.3,'#ffeebd');
   spot(x,138,46,'#ffbd70','ab')
  }
 }
 for(let i=0;i<16;i++){
  let x=103+i*111.5;
  if(i%5===1||i%5===4){
   rect(x-15,43,32,386,bar?'#433843':'#535064');
   rect(x-12,43,4,383,'#f8ded552');rect(x+13,53,8,368,'#1618239e')
  }
 }
 if(!floor){
  rect(0,357,W,15,'#362332');rect(0,358,W,4,'#a0846b');
  for(let k=0;k<23;k++){
   let x=50+k*78,y=245+rnd()*46;if(rnd()<.35)continue;
   ellipse(x,y,12,16,'#4f3934');ellipse(x-2,y-4,12,14,'#201e2c');
   ellipse(x-3,y+57,25,41,['#252533','#453745','#685767'][k%3]);
   rect(x+23,333,12,19,'#b1b5c0');
   rect(x-24,323,45,54,'#211d2a')
  }
 }
 for(let i=0;i<7;i++){
  const x=i*296+17;
  rect(x,46,224,3,'#e2d4e6a3');rect(x,49,224,15,'#11112338')
 }
 return tex(c.canvas)
}

// The outer skin sits in front of both playback banks. The sky/plate
// reflections and the joined glass frames have independent perspective.
function coverGlass(b,H){
 const [x,,z]=H.p(0,0);
 return b.shader({depthWrite:false,transparent:true,forceSinglePass:true,side:T.DoubleSide,
  uniforms:{...cues,skyFold:probe,pole:{value:new T.Vector2(x,z)}},
  vertexShader:`varying vec2 st;varying vec3 world;
   void main(){st=uv;world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:common+directLight+`
   uniform vec2 pole;uniform samplerCube skyFold;
   uniform float festival,invitation;
   varying vec2 st;varying vec3 world;
   void main(){
    vec2 n2=normalize(world.xz-pole);
    vec3 view=normalize(cameraPosition-world);
    vec2 g=st*vec2(19.,5.);
    vec2 aa=max(fwidth(g),vec2(.00012)),d=abs(fract(g+.5)-.5);
    vec2 line=1.-smoothstep(vec2(.0),aa*.61+vec2(.024,.0073),d);
    float seam=max(line.x*min(.85,.037/aa.x),line.y*min(.87,.014/aa.y));
    // Backlit cabinets wash out the narrow joints when the portrait fills
    // the glass. Keep the structural perimeter and oblique reflections.
    vec2 side=min(st,1.-st);
    float lit=smoothstep(.30,.92,festival)*smoothstep(.005,.124,min(side.x,side.y));
    seam*=1.-.796*lit;
    vec2 perPane=floor(g);
    float slope=fract(sin(dot(perPane,vec2(42.41,93.24)))*261.1)-.5;
    vec3 n=normalize(vec3(n2.x+.006*slope,.01*slope,n2.y));
    float rim=pow(1.-abs(dot(view,n)),2.34);
    vec3 refl=textureCube(skyFold,reflect(-view,n),.8).rgb;
    vec3 varnish=vec3(.016,.027,.041)+refl*.81+incident(world,n,view,.104,.798);
    vec3 frame=vec3(.017,.027,.042)+refl*.081+flare*.133;
    float a=(.034+.072*rim+.018*slope)*(1.-.31*lit);
    float top=1.-smoothstep(.043,.281,st.y);
    float heat=exp(-max(0.,st.y)*27.);
    float plasma=.819-.493*quiet;
    vec3 sill=mix(vec3(.432,.037,.122),vec3(.994,.421,.096),clamp(invitation+firePower*.46,0.,1.));
    vec3 light=sill*heat*plasma+vec3(.033,.22,.271)*exp(-34.*(1.-st.y));
    vec3 color=mix(varnish,frame,seam)+light*2.76;
    // Keep the photograph clear. Only the top gasket, ends and actual
    // glass seams catch the flash.
    float lip=1.-smoothstep(.0,.034,min(side.x,1.-st.y));
    vec3 flash=roofLight(world,n,view);
    color+=flash*(.26*seam+.79*lip);
    gl_FragColor=vec4(color,min(.756,a+.617*seam+.067*top));
    #include <colorspace_fragment>
   }`
 })
}
function cove(b){
 return b.shader({
  uniforms:{...cues},vertexColors:true,
  vertexShader:`varying vec3 hue;varying vec2 uvRail;
  void main(){hue=color;uvRail=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:common+`
   uniform float power,invitation,firePower;varying vec3 hue;varying vec2 uvRail;
   void main(){
    float v=uvRail.y;
    float k=clamp(.008+fwidth(v),.0,1.);
    float edge=1.-smoothstep(.26-.22*k,.41+.19*k,abs(v-.5));
    vec3 tint=mix(hue,screenCast*1.36,clamp(power*.591,0.,1.));
    // The existing valance catches the colour of the address from
    // left to right. Its energy travels only while the strip comes on.
    float amber=invitation*smoothstep(.0,.24,invitation*1.25-uvRail.x);
    tint=mix(tint,vec3(1.32,.523,.116),clamp(amber+firePower*.37,0.,1.));
    vec3 light=tint*(.107+edge*.744)*(1.-.884*quiet)+flare*.183;
    gl_FragColor=vec4(light,1.);
    #include <colorspace_fragment>
   }`
 })
}

export function qfront(q,H,R,S,along,arc){
 const {b,store,retail,lamp,signs,posters}=q;
 const glaze=veil(b,H,false),black=veil(b,H,true);
 // At pedestrian height the store continues several metres behind the glass.
 // Treat the lower storeys as little rooms with a back wall, floor and posts.
 const levels=[.118,4.031,9.884,14.81];
 for(let j=0;j<3;j++){
  const lo=levels[j],hi=levels[j+1],h=hi-lo,z=-3.896;
  const room=b.use(lounge(j,q.small));room.userData.surface=3;
  arc(z,S+4,(lo+hi)*.5,h+.22,['#e1f3ff','#ffebee','#575767'][j],room);
  for(let k=0;k<14;k++){
   let x=(k-6.5)*S/14;
   const f=along(x,-1.923);
   b.box(f,0,lo,-.24,S/14+.177,.159,4.91,j?'#2b2736':'#c0b6c7','#9e818e');
   b.box(f,0,hi-.088,-.23,S/14+.169,.182,4.723,j===2?'#2f2a39':'#45445c');
   for(let m of [-1,0,1]){
    let y=hi-.27,z=m*1.229;
    if((j+k+m)%5===0)continue;
    b.box(f,0,y,z,.096,.041,.114,j===2?'#787282':m===-1?'#dae8ff':'#ffebc6');
    if(k%2===0&&j!==2)lamp(f,0,y-.047,z,'#ffe6c6',.469,.41)
   }
   if((k+j)%4===0){
    b.box(f,0,(lo+hi)*.5,-.378,.297,h,.439,j===2?'#4c4850':'#6d6266');
    b.box(f,.153,(lo+hi)*.5,-.178,.038,h,.063,j===2?'#826e70':'#aa8d8c')
   }
   if(j===1){
    b.box(f,0,lo+1.259,.071,S/14+.035,.118,.562,'#9b7b6b','#c19883');
    b.box(f,.293,lo+.612,.114,.039,1.23,.065,'#312638');
    b.box(f,0,lo+.974,.595,.496,.061,.429,'#6c5556');
    b.box(f,0,lo+1.281,.761,.496,.537,.062,'#6b5758')
   }
  }
  for(let s of [-1,1])b.box(along(s*S*.5,-1.9),0,lo+h/2,-.11,.3,h,4.48,'#3c344a')
 }
 // The foyer wall is set back. Shelf islands, cash desks and vestibule
 // door rails are actual solids so they separate when the visitor moves.
 for(let u of [-6.32,-3.34,3.09,6.21]){
  const f=along(u,-1.762),w=u<0?1.426:1.591;
  const hue=u<0?'#6baac7':'#d3a9cf';
  b.box(f,0,1.142,0,w,2.011,.385,'#30293b','#6c6178');
  b.face(f,0,1.197,.216,w-.129,1.726,'#e5e5ff',store,retail[7]);
  b.box(f,0,2.132,.191,w+.029,.06,.229,'#b6adbd');
  b.box(f,0,2.046,.262,w-.093,.05,.09,hue);
  for(let k=0;k<3;k++){
   b.box(f,-w*.44+.121*k,.379,.481,.139,.594,.136,'#52515d');
   b.box(f,0,.47+k*.535,.317,w-.117,.084,.326,'#45394f','#a49fb3');
   for(let j=0;j<5;j++){
    const x=(j-2)*.231,h=.29+.097*((k+j*5)%3)*.5,y=.5+k*.535+h*.5;
    let ink=['#926552','#dde3d8','#536382','#8f705d','#d29380','#a4adbd','#3a5a64'][(k*4+j)%7];
    b.box(f,x,y,.383,.186,h,.055,ink);
    b.face(f,x,y+.063,.417,.144,.025,'#eee5e2')
   }
  }
  b.box(f,0,.227,.295,w,.29,.528,'#302739');
  lamp(f,0,2.01,.73,hue,1.783,.161)
 }
 for(let u of [-6.156,5.014]){
  const f=along(u,-2.94);b.box(f,0,2.123,.014,2.281,3.98,.39,'#302b46');
  b.face(f,0,2.183,.221,2.032,3.53,'#dce7ff',signs.mat,signs.label('TSUTAYA',.557,'#e8e8ff',u<0?'#255b87':'#9a486e','fine'));
  for(let j of [-1,1]){
   b.box(f,j*1.033,1.961,.257,.029,3.638,.047,'#898ba7');
   b.face(f,j*.857,2.12,.27,.012,3.34,'#e8e6f9')
  }
 }
 for(let s of [-1,1]){
  const f=along(s*.948,-.27);
  b.box(f,0,2.93,.111,1.824,.24,.24,'#484457');
  b.face(f,0,2.919,.252,1.436,.196,'#f8fdff',signs.mat,signs.label('ENTRANCE　入口',7.327,'#f4eeec','#343143','fine'));
  b.box(f,0,.215,.078,1.801,.118,.094,'#8a8191');
  for(let j of [-1,1])b.box(f,j*.891,1.54,.116,.067,2.811,.111,'#5c5669');
  b.box(f,-s*.745,1.257,.184,.055,.757,.077,'#9f989b');
  b.face(f,0,1.229,.142,1.74,.113,'#827f90')
 }
 for(let u of [-7.74,-4.41,2.64,7.45]){
  const f=along(u,-.93);
  b.box(f,0,1.617,0,.239,3.147,.317,'#514f64');
  b.face(f,.079,1.677,.16,.046,2.937,'#dbccc8');
  b.box(f,0,3.353,-.341,2.821,.161,1.255,'#534d5a');
  b.box(f,0,3.253,-.13,2.58,.036,.06,'#d9d4e7');
 }
 // Recessed stair guides under the street-level doors.
 for(let j=0;j<3;j++)arc(.13+j*.219,5.267,.153-.046*j,.073,'#615766');
 arc(.101,S,7.462,14.781,'white',glaze);
 arc(.034,S,27.162,24.88,'white',black);
 for(let y of [4.012,9.913,14.836,19.41,24.21,28.98,33.44,37.89,39.61]){
  arc(.163,S+.017,y,y<14.9?.165:.086,y<14.9?'#333144':'#242329');
  arc(.183,S+.028,y+.059,.037,'#474654')
 }
 for(let i=0;i<=19;i++){
  const f=along((i/19-.5)*S,.175);
  b.box(f,0,19.954,0,.056,39.761,.128,i%4?'#515463':'#5a6173');
  b.face(f,.019,19.953,.087,.029,39.752,'#8c8e9e');
  if(i%4===0)lamp(f,0,6.019,.19,'#bfc3ff',1.507,.111);
  b.box(f,0,42.3,.009,.087,6.086,.141,'#45485b');
 }
 for(let y of [39.77,41.767,43.439,45.33])arc(.183,S,y,.056,'#5f6976');
 // The front rail follows the same 19 bays as the glass, including
 // the two end returns. Solid collars interrupt its reflected glints.
 const rail=(i,y,d)=>along((i/19-.5)*S,d).p(0,y,0);
 for(let i=0;i<=19;i++){
  const f=along((i/19-.5)*S,.231);
  for(const y of [39.783,43.432,45.26])q.trim.box(f,0,y,.023,.138,.125,.153,'#485467');
  if(i===19)continue;
  for(const [y,z,r] of [[45.369,.229,.047],[39.752,.253,.036],[38.138,.262,.029]]){
   q.trim.bar(rail(i,y,z),rail(i+1,y,z),r,'#556177',7);
  }
  if(i%3===0)q.trim.bar(rail(i,43.414,.116),rail(i+1,45.34,.108),.026,'#34404f',5)
 }
 for(let s of [-1,1]){
  const f=along(s*S/2,.104);
  b.box(f,0,22.74,.094,.197,45.48,.291,'#595c65');
  if(s>0){b.box(f,0,45.59,.31,.211,.328,.204,'#fe3927');lamp(f,0,45.73,.431,'#ff3e21',1.351,.476)}
 }
 const type=(x,y,w,h,s,color,bg)=>b.arc(H.at(0,0,x/R),R+.387,w/R,y,h,'white',signs.mat,signs.label(s,w/h,color,bg),36);
 arc(.273,S,3.886,.544,'#171725');
 type(-2.34,3.881,3.02,.456,'TSUTAYA','#fffaff','#161622');
 type(-1.835,5.652,9.161,1.117,'STARBUCKS','#eeebfe',null);
 type(-1.889,10.802,9.115,.859,'SHARE LOUNGE','#e5e5f8',null);
 for(let j=-5;j<=5;j++){
  let f=along(j*.898,.44);
  lamp(f,0,5.741,.022,'#d3daff',1.36,.074);
  lamp(f,0,10.877,.021,'#dbe2ff',1.29,.064)
 }
 // The two programmes switch on a single physical bank between the neon rails.
 // A small overlap behind each rail keeps the seam shut from oblique angles.
 q.panels?.letters.arc(b,H,1,R+.427,(S-.397)/R,13.417,1.83);
 const sill=14.941,lintel=37.93,centre=(sill+lintel)/2,screenHeight=lintel-sill;
 for(const id of [0,19])q.panels?.arc(b,H,id,R+.415,(S-.126)/R,centre,screenHeight);
 for(const y of [sill,lintel]){
  arc(.334,S-.116,y,.081,'#545264');
  arc(.324,S-.117,y,.144,'#282d36')
 }
 for(let k=-8;k<=8;k++){
  let f=along(k*.91,.117);
  b.box(f,0,15.006,.164,.088,.181,.216,'#656c78');
  b.box(f,0,lintel,.157,.13,.173,.219,'#333642');
  for(let y of [4.295,9.788,14.75,19.231,24.05,28.781,37.89])b.box(f,0,y,.029,.118,.099,.142,'#363747')
 }
 // Keep the reveal behind the glass. The coves and the side inspection
 // lights wind down with the other adverts instead of outlining the face.
 if(SHOW){
  const strip=cove(b);
  arc(.498,S,centre,screenHeight,'white',coverGlass(b,H));
  for(const [y,t,h] of [[4.148,'#73e5f6',.098],[9.858,'#ff8999',.069],[sill,'#ff5692',.114],[lintel,'#40e6ff',.13]]){
   arc(.5,S+.15,y,h+.081,'#313a52');
   arc(.548,S+.16,y,h,t,strip);
   for(let i=-10;i<=10;i++){
    let f=along(i*.821,.611);lamp(f,0,y,.08,t,1.404,y===sill?.183:.086)
   }
  }
  for(let s of [-1,1]){
   const f=along(s*(S*.5-.01),.361);
   b.box(f,0,26.39,.143,.138,23.616,.219,'#333546');
   b.face(f,s*.056,26.39,.269,.042,23.513,'#8bb1ba');
   b.box(f,s*.366,28.64,.407,.095,7.37,.119,'#22242b');
   for(let i=0;i<9;i++){
    const y=25.418+i*.789;
    b.box(f,s*.21,y,.382,.51,.069,.094,'#485166');
    b.box(f,s*.379,y,.521,.163,.409,.26,'#3c4253');
    b.face(f,s*.379,y,.668,.101,.212,'#e4f3ff',strip);
    lamp(f,s*.379,y,.752,'#dae9ff',.971,.411)
   }
  }
 }
 // Preserve an uninterrupted sheet of glass above the quiet marquee.
 for(let i=-10;i<=10;i++){
  const f=along(i*.796,.196);
  b.box(f,0,38.185,.016,.148,.133,.051,'#505b6a');
  b.box(f,0,38.108,.046,.119,.049,.074,'#b3bfde');
  if(i%3===0)lamp(f,0,38.06,.14,'#849fea',1.33,.17)
 }
 arc(.386,7.81,41.09,1.56,'#cdd2e9',signs.mat,signs.label('QFRONT',5.01,'#dde4f9','#101526','fine'));
}
