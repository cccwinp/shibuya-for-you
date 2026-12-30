import {directLight} from './irradiance.js';
import {common,cues} from './light.js';
import {umbrellas} from './umbrellas.js';
import * as T from 'three';
import {TAU,random,clamp,ease,mix} from './util.js';
import {cross,blockers,ground} from './land.js';
import {stepPose,footWidth,hipReach} from './gait.js';

// The traffic controller shares this clock. The pedestrian wave has a head
// start so the first look across the road catches the diagonal in use.
export const cycle=56, arrival=t=>(t+12.23)%cycle;
export function interval(t){
 const p=arrival(t);
 return {p,walk:p<27,flash:p>23&&p<27&&p%.56>.31,
   road:p>=28.8&&p<40.1?0:p>=42.4&&p<53.7?1:-1,
   amber:(p>=38.41&&p<40.1)||(p>=52.01&&p<53.7)}
}

// Joined rings describe the contours of the outfit in local metres. One
// vertex attribute records the skeletal segment, side and fabric.
function cut(type,lite){
 const pts=[],tints=[],joints=[],norms=[],ix=[];
 const slim=[1,3,4,8,10].includes(type),long=type===1,
   bag=[2,3].includes(type),skirt=[3,8].includes(type);
 const w=slim?.887:1, panels=lite?7:15;
 function shell(lines,shade,bone=0,side=0,stack=0,n=panels,edge=1){
  if(!lite&&n>=7&&bone<4)n=Math.ceil(n*1.38);
  // Remote meshes preserve the knee and shoulder pivots. At street scale
  // fine rings at seams can be combined without changing the stride.
  if(lite){
   n=Math.min(n,bone===4?7:bone===3?(side===1?12:8):6);
   if(lines.length===9)lines=[0,2,4,6,7,8].map(i=>lines[i]);
   else if(lines.length===8&&bone===1)lines=[0,3,4,6,7].map(i=>lines[i]);
   else if(lines.length===7&&bone===2)lines=[0,2,3,5,6].map(i=>lines[i]);
   else if(lines.length===5)lines=[lines[0],lines[2],lines[4]]
  }
  const color=new T.Color(shade);
  for(let j=0;j<lines.length;j++){
   let [y,x,z,rx,rz,power=1]=lines[j];
   for(let k=0;k<n;k++){
    let a=k*TAU/n,s=Math.sin(a),c=Math.cos(a),i=pts.length/3;
    let t=power*(.69+.31*Math.abs(s)-.027*c);
    let ripple=1,lift=0;
    if(!lite&&stack!==5&&(bone===3||bone===2)&&rx>.046){
     // Interrupt the perfect cross-section of a garment along real folds.
     const pleat=Math.sin(7*a+type+y*3.42)+.61*Math.sin(12*a-y*7.8+side);
     const elbow=bone===2?Math.exp(-18*Math.abs(y-1.099)):0;
     ripple+=pleat*(.024+elbow*.082);
     lift=.0046*pleat+.0069*Math.sin(a*3+y*4.1+type)
    }
    let relief=0;
    if(stack===5&&bone===4&&n>=9&&c>0){
     // Form the nose bridge, upper lip, cheek and brow on the same skin.
     const bump=(a,b,r,t)=>Math.exp(-(((Math.abs(rx*s)-a)/r)**2+((y-b)/t)**2));
     relief=(.019*bump(0,1.555,.013,.011)+.014*bump(0,1.573,.009,.024)
      +.005*bump(0,1.526,.019,.008)+.005*bump(.042,1.566,.023,.016)
      -.006*bump(.034,1.586,.018,.013)+.004*bump(.036,1.603,.031,.009))*c;
     lift+=Math.max(.0,1.548-y)*.563*(1.-c)
    }
    pts.push(x+rx*s*ripple,y+lift,z+rz*c*ripple+relief);norms.push(s*edge,c*edge);
    tints.push(color.r*t,color.g*t,color.b*t);joints.push(bone,side,stack);
    if(j){
     let next=k===n-1?i+1-n:i+1;
     ix.push(i-n,next-n,next,i-n,next,i)
    }
   }
  }
 }
 const skin='#d2a088',hair=['#2c2631','#593b34','#231f28','#513737','#493933','#292331','#201f29','#4a342d','#34262d','#231f24','#65473e'][type];
 const dot=(x,y,z,rx,ry,rz,c,b=0,s=0,r=0,n=6)=>shell([[y-ry,x,z,rx*.31,rz*.31,.57],[y,x,z,rx,rz],[y+ry,x,z,rx*.46,rz*.43,1.29]],c,b,s,r,n);
 for(let s of [-1,1]){
  let x=s*.102*w;
  // Heel, sole, toe, tapered ankles and trouser creases.
  shell([[.014,x,.04,.057,.121,.21],[.039,x,.04,.063,.124,1.4],[.069,x,.041,.061,.117],[.101,x,-.004,.056,.078],[.145,x,-.022,.049,.05]],type===2||type===3||type===7?'#a2a1a0':'#514d52',1,s,0,8);
  const denim=type===2||type===4?'#52607b':skirt?'#73616a':'#343746';
  shell([[.099,x,0,.055,.068,.57],[.15,x,0,.064,.077],[.19,x,-.004,.062,.071,.77],
   [.336,x,-.013,.076,.079],[.471,x,.018,.067,.071],[.515,x,.022,.073,.077,1.16],[.733,x*.94,.003,.086,.096],[.934,x*.89,-.012,.105,.11]],denim,1,s,skirt?0:2,lite?6:8);
  {
   const t=s*w,shirt=type===9||type===10;
   shell([[.839,.253*t,.068,.031,.04,.58],[.884,.255*t,.048,.045,.054],[.938,.253*t,.035,.043,.051]],skin,2,s,5,6);
   shell([[.914,.252*t,.037,.05,.053,.7],[.941,.25*t,.032,.058,.066,1.04],[1.077,.242*t,-.004,.057,.067,.88],[1.13,.235*t,-.014,.062,.074],[1.3,.212*t,-.019,.066,.092],
    ...(!lite?[[1.351,.209*t,-.016,.071,.096,1.02]]:[]),
    [1.383,.197*t,-.012,.071,.094],
    ...(!lite?[[1.403,.184*t,-.007,.065,.086,1.05]]:[]),
    [1.427,.145*t,-.003,.039,.062,1.07]],type===9?'#afb9c8':type===10?'#b79f99':'#d6dde9',2,s,shirt?0:1,lite?6:8);
   if(type===4&&s===-1){
    shell([[.49,-.28,.05,.067,.195],[.537,-.28,.05,.084,.207],[.727,-.28,.046,.083,.205],[.746,-.27,.05,.062,.176]],'#a78059',2,s,6,8);
    if(!lite){
     for(let a of [-1,1]){
      shell([[.503,-.28,.05+.189*a,.043,.008],[.531,-.28,.05+.2*a,.05,.008],[.723,-.28,.05+.2*a,.048,.008]],'#765244',2,s,6,5);
     }
     shell([[.724,-.28,.047,.086,.205,.76],[.743,-.28,.05,.085,.201,1.23]],'#b8926b',2,s,6,9)
    }
    for(let z of [-1,1])shell([[.735,-.275,.05+.12*z,.013,.016],[.877,-.263,.052,.011,.024]],'#875843',2,s,0,4)
   }
  }
 }
 if(skirt)shell([[type===8?.39:.603,0,-.012,.253,type===8?.253:.215,.65],
  ...(type===8?[[.592,0,.003,.243,.201,.87]]:[]),
  [.758,0,.005,.216,.174],[.965,0,0,.192,.146]],'#32354b',3,1,0,12);
 const base=long?.551:slim?.872:type===0?.787:.956;
 const coat=type===0;
 shell([[base,0,-.045,w*(long?.263:.221),long?.211:.173,.53],[base+.042,0,-.041,w*(long?.257:.225),long?.208:.164,.85],
  ...(long?[[.743,0,-.018,.224,.196,.93]]:[]),
  [Math.max(base+.081,.937),0,-.015,long?.197:.193*w,.147],[1.046,0,-.013,.18*w,.131,.82],[1.204,0,0,.2*w,.147],[1.348,0,.001,.223*w,.131],
  [1.398,0,-.004,.223*w,.113,1.14],[1.428,0,-.003,.169*w,.098,1.21],[1.462,0,.005,.066,.076,1.09]],type===9?'#a2adbd':type===10?'#b79f99':'#ffffff',3,long?1:0,type===9||type===10?0:1,lite&&!long?8:12);
 if(type!==9&&type!==10&&(!lite||long)){
  shell([[base+.036,0,.134,.007,.005],[1.001,0,.126,.007,.006],[1.192,0,.147,.007,.006],[1.342,0,.134,.007,.006]],'#575667',3,long?1:0,1,4);
  if(!coat)for(let j=0;j<4;j++)dot(.023,1.031+j*.091,.14,.01,.011,.007,'#8c8882',0,0,0,4)
 }
 if(!lite){
  const cloth=type===9?'#7b8599':type===10?'#886052':'#b5b6cf';
  const band=type===9||type===10?0:1;
  // Ribbing, seams and a raised collar cast small tonal breaks.
  shell([[1.384,0,.012,.084,.08,.74],[1.424,0,.019,.102,.091,.67],
   [1.457,0,.015,.081,.073,1.32],[1.469,0,.022,.069,.073]],cloth,0,0,band,9);
  for(let s of [-1,1]){
   const a=s*w;
   shell([[.921,.251*a,.033,.056,.058],[.948,.25*a,.03,.059,.069,1.32],[.958,.249*a,.029,.056,.062]],cloth,2,s,band,7);
   if(coat||type===4||type===10){
    shell([[1.156,.023*a,.148,.002,.01],[1.34,.094*a,.127,.034,.016,1.12],
     [1.359,.081*a,.113,.018,.012,.93],[1.4,.112*a,.094,.036,.023,1.21],
     [1.445,.064*a,.069,.024,.031,1.36]],cloth,0,0,band,5);
    shell([[1.044,.127*a,.085,.049,.021,.61],[1.054,.131*a,.094,.052,.024,1.08]],cloth,0,0,band,6)
   }
  }
  if((coat||long||type===4||type===7)&&!bag){
   // The folded collar and shoulder yoke have their own shallow profile.
   shell([[1.342,0,-.058,.109,.081,.44],[1.379,0,-.046,.153,.116,.78],
    [1.419,0,-.035,.145,.097,1.24],[1.471,0,-.004,.104,.102,1.08],
    [1.477,0,-.004,.077,.082,.47]],'#d6cfca',3,0,1,13);
   for(const s of [-1,1]){
    shell([[1.286,.175*s*w,-.081,.017,.007,.41],[1.317,.128*s*w,-.106,.059,.012,.78],
     [1.361,.063*s*w,-.128,.065,.016,.98],[1.406,.049*s*w,-.114,.043,.012,1.08]],'#e2e3ee',3,0,1,8)
   }
  }
  if(type===2||type===9){
   const ink=type===9?'#8f9bb1':'#ababbe';
   shell([[base-.036,0,-.027,.218,.151,.72],[base+.031,0,-.028,.23,.163,1.22],[base+.07,0,-.022,.211,.143]],ink,3,0,band,12);
   for(let s of [-1,1]){
    shell([[1.255,.042*s,.154,.0036,.004],[1.323,.048*s,.141,.0036,.003],[1.436,.046*s,.108,.004,.004]],'#b6b3b2',0,0,0,4);
    dot(.043*s,1.259,.154,.005,.013,.004,'#555567',0,0,0,4)
   }
  }
 }
 if(coat){
  shell([[1.19,0,.147,.012,.011],[1.382,0,.095,.082,.03],[1.444,0,.067,.091,.031]],'#ceedeb',0,0,0,7);
  shell([[1.233,0,.155,.009,.004],[1.38,0,.133,.026,.01],[1.431,0,.099,.019,.008]],type===7?'#335b71':'#78334a',0,0,0,5)
 }
 if(type===9||type===10){
  const fade=type===9?'#241f30':'#503231';
  // A continuous webbing strap follows the surface of the jacket.
  shell([[.849,-.216,.093,.02,.009],[.95,-.155,.112,.02,.011],
   [1.05,-.09,.122,.019,.011],[1.202,.001,.156,.018,.013],
   [1.342,.094,.136,.019,.011],[1.405,.131,.098,.018,.012],[1.439,.145,.012,.02,.041]],fade,0,0,0,5);
  // The lower strap wraps the side seam and meets the bag at the hip.
  shell([[.884,-.252,.099,.018,.012],[.893,-.246,-.026,.02,.012],
   [.94,-.209,-.104,.02,.013],[1.033,-.143,-.134,.018,.016],
   [1.229,0,-.164,.02,.011],[1.408,.131,-.104,.02,.011],[1.439,.145,.012,.02,.041]],fade,0,0,0,5);
  shell([[.72,-.179,.107,.093,.047],[.752,-.179,.114,.121,.051],[.912,-.179,.117,.124,.054],[.964,-.179,.118,.091,.051]],fade,3);
  shell([[.853,-.179,.162,.113,.017],[.947,-.179,.168,.1,.011]],'#6f5343',3)
 }
 if(bag){
  shell([[.83,0,-.194,.131,.069,.41],[.908,0,-.193,.168,.107],[1.162,0,-.198,.17,.129],[1.307,0,-.176,.126,.103,1.13],[1.348,0,-.124,.093,.055]],type===3?'#8a5f4f':'#242b34',0,0,0,9);
  shell([[.927,0,-.283,.122,.06],[1.089,0,-.291,.139,.043],[1.123,0,-.286,.126,.054,1.29]],'#343743',0,0,0,8);
  for(let s of [-1,1])shell([[1.073,.174*s,.067,.04,.029],[1.264,.145*s,.092,.032,.037],[1.408,.145*s,.074,.034,.055],[1.445,.134*s,-.017,.033,.099]],'#272837',0,0,0,6)
 }
 // Neck, collar, jaw, temples, ears and varied haircuts.
 shell([[1.409,0,.019,.061,.069,.64],[1.469,0,.018,.055,.063,.82],[1.525,0,.027,.051,.067,.73],[1.566,0,.039,.048,.054,.65]],skin,0,0,5);
 if(long||type===3){
  shell([[1.35,0,.008,.124,.13,.67],[1.413,0,.029,.137,.137,1.21],[1.463,0,.02,.121,.111],[1.497,0,.013,.098,.097]],'#d7b4a9',0,0,3);
  shell([[1.136,-.083,.155,.052,.024],[1.33,-.071,.134,.06,.033],[1.446,-.06,.122,.06,.032]],'#e8cabb',0,0,3,6)
 }else if(type===2||type===8)dot(0,1.407,-.09,.171,.104,.143,'#bbc3cc',0,0,1,10);
 // A contoured head with a receding jaw. Hair starts higher over the brow
 // and curls down behind the ears. The hairline varies with the character.
 const H=lite?9:38,mask=type===2||type===10;
 const jaw=slim?.96:1.022;
 const face=[[1.481,0,.088,.019*jaw,.025,.69],[1.489,0,.074,.039*jaw,.043,.88],
  [1.501,0,.054,.052*jaw,.069,.97],[1.519,0,.043,.063*jaw,.083,.94],[1.526,0,.041,.067*jaw,.085,1.01],
  [1.538,0,.039,.073*jaw,.088,1.02],[1.548,0,.038,.077,.092,.95],[1.555,0,.037,.079,.093,1.],
  [1.564,0,.035,.081,.096,1.04],[1.576,0,.031,.084,.098,1.02],[1.586,0,.029,.085,.101,.96],
  [1.601,0,.028,.087,.103,1.03],[1.615,0,.025,.088,.105,1.02],[1.643,0,.021,.089,.1,.95],[1.688,0,.015,.071,.08,.82]];
 shell(lite?[0,2,5,8,10,12,14].map(i=>face[i]):face,skin,4,0,5,H);
 if(mask){
  shell([[1.495,0,.095,.048,.034,.57],[1.513,0,.083,.077,.073,.86],[1.553,0,.083,.091,.076,1.09],[1.571,0,.082,.076,.074]],type===2?'#abb9c8':'#cbc7bb',4,0,0,10);
  if(!lite)for(let y of [1.519,1.534,1.546])dot(0,y,.157,.047,.0017,.002,'#888997',4,0,0,6);
 }
 if(!lite){
  for(let s of [-1,1]){
   dot(s*.088,1.568,.023,.014,.025,.017,skin,4,0,5,7);
   dot(s*.095,1.569,.026,.006,.014,.012,'#ae775f',4);
   if(slim)dot(s*.095,1.543,.027,.0046,.006,.0045,'#d9ac66',4);
   if(type===0||type===4){
    const ink=type===0?'#252332':'#866356';
    shell([[1.566,s*.039,.135,.025,.003],[1.57,s*.039,.135,.027,.0033]],ink,4,0,0,6);
    shell([[1.598,s*.039,.135,.027,.003],[1.602,s*.039,.135,.025,.0036]],ink,4,0,0,6);
    for(let u of [.013,.065])shell([[1.569,s*u,.135,.0023,.0025],[1.599,s*u,.135,.0024,.0025]],ink,4,0,0,4);
    dot(0,1.593,.145,.015,.0025,.004,ink,4)
   }
  }
 }
 let length=type===8?.281:type===3?.137:type===10?.192:0;
 const layers=lite?4:14,m=lite?9:54,part=type===4?-1:1,slant=type===9?.032:slim?.011:.016;
 // A few intermediate rows let longer hair follow the hood and collar.
 const drape=length?(lite?2:3):0;
 for(let j=-drape;j<=layers;j++){
  const f=Math.max(0,j)/layers,drop=(j+drape)/(1+drape);
  for(let k=0;k<m;k++){
   const a=k/m*TAU,u=Math.sin(a),v=Math.cos(a);
   let fringe=1.565+.074*Math.max(0,v)-.061*Math.max(0,-v)+.011*Math.sin(type*.71)*Math.abs(v)-.01*Math.abs(u)-.003*Math.sin(a*9);
   const wave=Math.sin(13*a+type)+.58*Math.sin(a*7-type*.51)+.37*Math.cos(a*4+type);
   const longTip=length?(.014*Math.sin(5*a+type)+.009*Math.cos(11*a-type)):0;
   const start=fringe-(length+longTip)*Math.max(0,1-1.53*Math.max(0,v))+.0048*wave;
   let angle=Math.max(0,(j-1)/(layers-1))*Math.PI*.5;
   const anchor=Math.max(1.62,fringe+.016),crown=1.736+.007*Math.cos(3.87*type);
   let y=j<=0?mix(start,anchor,drop):anchor+Math.sin(angle)*(crown-anchor);
   let rr=(1.+.024*Math.sin(a*6+type)+.016*Math.cos(9*a))*Math.cos(angle);
   if(j<=0)rr=mix(((length>.07&&v<.44)?1.038:(v<0?.758:.903))+.027*wave,rr,drop);
   if(j>0)rr*=1.+.034*Math.sin(a*13.-.62*f+type)*Math.sin(Math.PI*f);
   const edge=pts.length/3;
   const asym=(.004+.004*Math.sin(3*a+type))*Math.sin(2.66*f);
   pts.push(u*(.108*rr+asym)+slant*part*f*f,y+.004*wave*Math.sin(f*Math.PI),.015+(.137*rr+asym)*v+.009*f);
   norms.push(u,v);
   const tint=new T.Color(hair),light=(.51+1.02*f)*(1.+.18*Math.sin(8.*a+type));
   tints.push(tint.r*light,tint.g*light,tint.b*light);joints.push(4,0,4);
   if(j>-drape){const next=k===m-1?edge+1-m:edge+1;ix.push(edge-m,next-m,next,edge-m,next,edge)}
  }
 }
 // Individual locks break the edge of the silhouettes.
 if(type!==2&&!lite){
  // Tapered locks sit over the nape and temples. The tips vary in length
  // across the part and are only needed on the near set of instances.
  if(type!==6){
   const count=length>0?20:17;
   for(let i=0;i<count;i++){
    const a=1.21+3.86*((i+.39+.18*Math.sin(2.53*i+type))/count);
    const y0=1.545-.058*Math.max(0,-Math.cos(a))-.016*Math.abs(Math.sin(a))-length
      +.014*Math.sin(4.36*i+type)+.008*Math.cos(i*8.317+type);
    const bend=.129*Math.cos(i*1.41+type)+.063*part;
    function lock(y,b,r,w,tone){
     return [y,.11*Math.sin(b)*r,.015+.139*Math.cos(b)*r,w,w*1.21,tone]
    }
    const w=.0095+.0037*Math.sin(i*4.61);
    const curve=length?1.027:.806+.07*Math.cos(i*6.581);
    shell([lock(y0+.018,a+bend,curve,.0007,.53),
     lock(y0+.047+length*.17,a+.68*bend,curve+.069,w*.657,.9),
     ...(type===8?[lock(1.389,a+.41*bend,1.061,w*.84,.92),lock(1.493,a+.22*bend,1.013,w*.93,.96)]:[]),
     lock(1.602+.017*Math.cos(i+type),a,.964,w,1.04),
     lock(1.656+.008*Math.sin(i),a-.054*part,.909,w*1.13,1.19),
     lock(1.682,a-.096*part,.791,w*1.16,1.05),
     lock(1.71,a-.151*part,.582,w*.83,1.01),
     lock(1.726,a-.237*part,.258,.004,.93)],hair,4,0,4,5)
   }
  }
  let n=slim?8:5;
  for(let j=0;j<n;j++){
   const f=(j+.43)/n-.5,stem=f*.158;
   let front=type===8?.026:type===3?.018:.005;
   const y=1.65-.036*Math.abs(f)-front+.012*Math.cos(1.623*j+type);
   const x=stem-.016*part+.007*Math.sin(.717*j+type);
   shell([[y,x,.146-.052*Math.abs(f),.001,.003],
    [y+.038,stem-.012*part,.125-.058*Math.abs(f),.014,.016,1.17],
    [1.697,stem+.019*part,.076-.058*Math.abs(f),.023,.029]],hair,4,0,4,5)
  }
  for(let s of [-1,1])shell([[slim?1.473:1.562,s*.093,.047,.014,.015],[1.612,s*.092,.039,.018,.059],[1.665,s*.072,.021,.034,.089]],hair,4,0,4,lite?5:8)
 }
 if(type===4){
  dot(-.017,1.721,-.085,.074,.066,.067,hair,4,0,4,10);
  dot(-.008,1.683,-.091,.071,.043,.065,'#8b6565',4,0,0,9)
 }
 if(type===1){
  shell([[1.27,-.038,-.171,.022,.037,.86],[1.366,-.028,-.149,.048,.061,1.19],
   [1.531,.011,-.116,.048,.062],[1.626,0,-.084,.054,.042]],hair,4,0,4,8);
  dot(0,1.57,-.107,.052,.019,.061,'#813934',4)
 }
 if(type===2){
  shell([[1.64,0,.012,.121,.139,.79],[1.708,0,.012,.112,.137],[1.75,0,.014,.069,.097,1.27],[1.77,0,.007,.012,.018]],'#40465a',4,0,2,11);
  dot(0,1.641,.118,.123,.012,.101,'#323a51',4,0,2,10);
  dot(0,1.684,.144,.016,.022,.004,'#cccacc',4)
 }
  // Garment edges are modelled independently of the animated body.
 if(!lite){
  for(let sign of [-1,1]){
   let leg=.102*sign*w;
   for(let d of [0,1,2]){
    const h=.137+d*.021,z=.043-.012*d;
    shell([[h,leg,z,.03,.024,.43],[h+.005,leg,z+.001,.037,.023,1.04]],type===2||type===3||type===7?'#c2c6cb':'#383842',1,sign,0,7)
   }
   // Rolled cuffs and a thin vertical trouser seam.
   shell([[.16,leg*1.55,-.007,.004,.014],[.302,leg*1.694,-.009,.003,.009],[.479,leg*1.644,.013,.004,.012],[.708,leg*1.763,.004,.004,.012]],'#515163',1,sign,2,4);
   // Individual curled fingers and a thumb.
   for(let j=0;j<4;j++){
    const bend=(j-1.5)*.017;
    shell([[.819+.006*Math.abs(j-1),sign*.253*w,.061+bend,.006,.007,.71],[.845,sign*.253*w,.062+bend,.014,.01,.98],[.871,sign*.256*w,.051+bend,.013,.01,1.08]],skin,2,sign,5,6)
   }
   dot(sign*.232*w,.877,.088,.016,.031,.015,skin,2,sign,5,7)
  }
 }
 if(type===7||type===5||type===6){
  let collar=type===5?'#b0b3c8':type===6?'#8791a1':'#cacadb';
  // High neck with contrasting piping.
  shell([[1.374,0,-.023,.147,.111,.58],[1.408,0,-.002,.16,.119],[1.475,0,.0,.098,.085,1.13],[1.484,0,.012,.083,.081,.86]],collar,0,0,1,13);
  if(type===5||type===6){
   for(let y of [1.065,1.146,1.232,1.313]){
    let k=1.002+(.168*(y-1.04)/.279);
    shell([[y-.039,0,-.007,.188*k,.148,.57],[y+.012,0,-.007,.194*k,.159,1.11],[y+.04,0,-.007,.191*k,.15,.81]],'#ebedf2',3,0,1,lite?7:13);
   }
   // A dark-cased phone. The hand and device share elbow flexion.
   shell([[.728,.247,.046,.012,.035],[.74,.247,.047,.013,.048],[.906,.247,.04,.013,.047],[.916,.247,.04,.008,.032]],'#1a1e29',2,1,0,7);
   shell([[.743,.235,.051,.004,.037],[.873,.235,.046,.005,.039]],'#a4c8f6',2,1,0,5)
  }
 }
 if(type===6){
   shell([[1.602,0,.011,.112,.137,.62],[1.629,0,.009,.124,.142],[1.669,0,.014,.124,.135,1.17],[1.677,0,.01,.11,.129,.61],
    [1.717,0,.01,.099,.109,.93],[1.778,.005,-.025,.063,.072,1.21],[1.802,.016,-.031,.017,.011]],'#a7adb9',4,0,3,17)
 }
 // Make the nape, part, hair crown and coat tracing agree on both
 // meshes. Tailor once in object space, before computing normals.
 const sweep=[-.46,.21,0,-.3,.04,1,0,-.62,.35,-.78,-.58][type];
 const short=type===0||type===5||type===9||type===7;
 const slope=[.033,.024,.017,.031,.018,.036,.028,.022,.038,.012,.029][type];
 for(let j=0;j<pts.length;j+=3){
  const x=pts[j],y=pts[j+1],z=pts[j+2],bone=joints[j],material=joints[j+2];
  if(bone===1&&(long||skirt)&&y>.551){
   // Allow room for the lining at the hip. The knee, lower trouser leg,
   // shoe and their gait anchors retain their original dimensions.
   const tuck=ease((y-.551)/.379);
   pts[j]*=1.-.14*tuck;
   pts[j+2]=z*(1.-.254*tuck)+.007*tuck
  }
  if(bone===4&&material===4&&(type===6||type===2)){
   // The hair under a beanie or a cap is pressed flat. Keep the locks
   // below the rim, including in the distant and reflected silhouette.
   const brim=type===6?1.602:1.64;
   const tuck=ease((y-brim+.038)/.039);
   pts[j]=x*(1-.29*tuck);
   pts[j+1]=y-.28*tuck*Math.max(0,y-brim);
   pts[j+2]=.012+(z-.012)*(1-.285*tuck);
   joints[j+2]=4.25
  }else if(bone===4&&material===4&&sweep){
   const top=ease((y-1.593)/.147),low=1-ease((y-1.481)/.135);
   const front=ease((z+.007)/.139),side=clamp(x/.103,-1,1);
   const lift=sweep*side,shade=(.4+.6*Math.abs(side))*front;
   const fold=top*(1-top)*4;
   pts[j]=x*(short?.947:1.016)+sweep*(.008*top+.009*fold);
   pts[j+1]=y+(short?.03*low:0)+sweep*.006*top-.015*lift*fold+
     (short?.029:.013)*shade*(1-top)*(.48-lift)+.009*Math.sin(x*58+type)*shade*(1-top);
   pts[j+2]=z-(short?.012*top:0)+.013*front*lift*fold;
  }
  if(bone===4&&material===4&&y<1.59&&(length||long)){
   // At the nape the locks still follow the head. Below it they drape
   // over the hood, with just the free tips responding to the stride.
   const fall=ease((1.59-y)/.153),back=ease((.045-z)/.132);
   joints[j+1]=fall*.968;
   if(type===8){
    const hood=Math.exp(-(((y-1.407)/.131)**2));
    const support=-.188-.085*hood+.018*Math.sin(73*x+12*y);
    pts[j+2]+=fall*back*Math.min(0,support-pts[j+2]);
    pts[j]*=1.+fall*(.155+.422*hood*4*back*(1-back));
   }else if(z<0){
    pts[j+2]-=back*fall*(long?.079:.056);
   }
  }
  if(bone!==4&&bone!==1&&y>1.06){
   const outside=ease((Math.abs(x)-.076)/.217),upper=ease((y-1.066)/.285);
   pts[j+1]=y-slope*outside*upper;
   pts[j]*=1-.039*upper*outside;
  }
 }
 const g=new T.InstancedBufferGeometry();
 for(let [key,data,size] of [['position',pts,3],['albedo',tints,3],['segment',joints,3],['outward',norms,2]])
  g.setAttribute(key,new T.Float32BufferAttribute(data,size));
 g.setIndex(ix);g.computeVertexNormals();g.setAttribute("normalLocal",g.getAttribute("normal"));return g
}

// Each instance supplies one transform, phase, two fabric samples and a build.
// Hip flexion is opposed by the arms. Knee flexion happens on the swing leg.
const vertexShader=common+`
 attribute vec3 normalLocal;
 uniform float scoreTime,pavement;
 varying vec3 wNorm,pt;varying vec4 anchors,info;
 attribute vec3 albedo,segment,coat,accent,headWash;
 attribute vec4 footfall;
 attribute vec2 outward;
 attribute vec4 loc,stepData;
 varying vec3 rgb;
 mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
 void main(){
  vec3 v=position;
  float seg=segment.x,side=segment.y,cl=segment.z;
  float phase=stepData.x,weight=stepData.y,body=stepData.z,mood=stepData.w;
  float idle=(1.-weight)*sin(.819*streetTime+11.*mood);
  float st=footfall.y,swing=st*side+(1.-weight)*.104*sin(3.48*mood+.628*streetTime);
  float lean=abs(st)*.033;
  float ankle=1.,bend=0.;
  vec3 posedNormal=normalLocal;
  if(seg==1.){
   float lift=max(0.,side*footfall.z);
   float knee=lift*(.57+.16*mood);
   if(v.y<.47)v.yz=vec2(.481,.019)+rot(knee)*(v.yz-vec2(.481,.019));
   float a=-swing*(.337+.06*mood)-lift*.29;
   bend=a+(position.y<.47?knee:0.);
   v.yz=vec2(.912,.0)+rot(a)*(v.yz-vec2(.912,.0));
   // Blend the boot into the bent knee. Give the planted sole a 1 mm
   // clearance; pitch only the free shoe, from toe-off to heel strike.
   ankle=smoothstep(.104,.468,position.y);
   v.x+=footfall.w*(1.-smoothstep(.11,.74,position.y));
   float pitch=lift*(.289*swing-.093);
   vec2 foot=vec2(.068,.04)+rot(-pitch)*(position.yz-vec2(.068,.04));
   foot.y+=mix(side*footfall.x,swing*(.297+.048*mood),lift);
   foot.x+=lift*(.103+.018*mood)-.013-(.004-lean+.005*weight);
   v.yz=mix(foot,v.yz,ankle);
   bend=mix(-pitch,bend,ankle);
  }
  if(seg==2.){
   float a=swing*(.142+.163*mood)-.062*(.36+.61*mood);
   
   if((PHONE==1||RAIN==1)&&side>0.){
    float hold=RAIN==1?1.108:1.559;
    float elbow=(1.-smoothstep(1.074,1.167,v.y));
    bend=-hold*elbow;
    v.yz=vec2(1.122,-.011)+rot(-hold*elbow)*(v.yz-vec2(1.122,-.011));
    v.x-=elbow*(RAIN==1?.077:.132);
    a=(RAIN==1?.142:-.182)+idle*.047-swing*.033;
   }else{
    float wave=-(.105+.169*mood+.154*max(swing,0.))*(1.-smoothstep(1.04,1.154,v.y));
    bend=wave;
    v.yz=vec2(1.108,0.)+rot(wave)*(v.yz-vec2(1.108,0.));
    v.x+=side*.013*mood;
   }
   bend+=a;
   v.yz=vec2(1.385,0.)+rot(a)*(v.yz-vec2(1.385,0.));
  }
  if(seg==3.){
   // Leave room for the leading shin inside a long coat or skirt.
   // Smooth the centre fold, keeping the waist and straps anchored.
   float hem=1.-smoothstep(.516,.932,v.y);
   float spread=abs(st)*hem;
   if(side>0.){
    // The swinging knee bends even when the two ankles pass each other.
    // Match that forward arc across both sides of a long coat or skirt.
    float leg=clamp(v.x/.103,-1.,1.);
    float knee=max(0.,leg*footfall.z);
    float fall=clamp(.929-v.y,0.,.462);
    float push=.355*st*leg+.292*knee;
    v.z+=fall*(.079+push)+.036*spread*clamp(position.z/.106,-1.,1.);
    v.x*=1.+.091*spread;
   }else{
    v.z+=hem*(.028+.189*st*clamp(v.x/.123,-1.,1.));
    v.z+=.048*spread*clamp(position.z/.114,-1.,1.);
    v.x*=1.+.103*spread;
   }
  }
  if(seg==1.||seg==2.)posedNormal.yz=rot(bend)*posedNormal.yz;
  if(seg==4.){
   if(cl==4.){
    float fall=1.-smoothstep(1.32,1.625,v.y);
    v.x+=fall*(.012*sin(streetTime*2.33+47.*mood)+.012*st)+smoothstep(1.61,1.735,v.y)*.022*(mood-.5);
    v.z-=fall*.012*weight;
    float loose=sin(35.*mood+v.y*18.)*.005;
    v.x+=loose*fall;
    v.y+=(.027*fract(39.42*mood)-.011)*smoothstep(1.62,1.733,v.y);
   }
   float a=(mood-.5)*.61-.089*st+.133*idle+.122*sin(phase*.113+body*15.)*(1.-weight);
   float nod=(.52-mood)*.29+.041*st+(PHONE==1?.354:.0)+.055*idle;
   if(scoreTime>28.32&&scoreTime<43.02){
    // A few spectators follow the ascending shells once time has resumed.
    // Leave the opposing stream walking and never rotate a neck backwards.
    vec2 towards=vec2(-.7,-54.)-loc.xy;
    float delta=atan(towards.x,towards.y)-loc.z;
    delta=atan(sin(delta),cos(delta));
    float lag=fract(111.9*mood)*1.82;
    float response=(smoothstep(28.32+lag,29.71+lag,scoreTime)-
      smoothstep(39.18+lag,41.18+lag,scoreTime))*(1.-smoothstep(1.31,2.32,abs(delta)));
    response*=.31+.69*smoothstep(.11,.67,fract(4.179*body+31.4*mood));
    a=mix(a,-clamp(delta,-.722,.722),response);
    nod=mix(nod,-.44-.26*fract(19.8*mood),response*(RAIN==1?.56:1.));
   }
   nod*=1.-side;a*=1.-side;
   v.yz=vec2(1.518,0.)+rot(nod)*(v.yz-vec2(1.518,0.));
   v.xz=rot(a)*v.xz;
   posedNormal.yz=rot(nod)*posedNormal.yz;
   posedNormal.xz=rot(a)*posedNormal.xz;
  }
  v.y+=.004-lean+.005*stepData.y;
  if(seg==1.)v.y=max(v.y,.015*ankle);
  v.x+=(.025*footfall.z+.017*(mood-.5))*smoothstep(.3,1.45,v.y);
  // Shift the load to the bag side as a shoulder advances. Anchor the
  // fall at the neck and apply it across straps and coat seams together.
  if(seg<3.5&&v.y>1.036){
   float neck=smoothstep(1.036,1.31,v.y);
   float fit=fract(23.13*mood)-.5;
   v.y+=v.x*neck*(.142*fit+.055*st);
   v.x*=1.+neck*.096*fit
    *(1.-smoothstep(1.42,1.49,v.y));
  }
  v.xz*=1.+(body-1.)*(1.-smoothstep(1.43,1.52,v.y));
  v.z+=.05*smoothstep(.8,1.57,v.y)*weight;
  float breath=(.003+.004*(1.-weight))*sin(streetTime*1.927+mood*73.);
  float upper=smoothstep(.7,1.241,v.y);
  v.z+=(.041*(mood-.41)+.016*idle)*upper;
  v.y+=breath*upper;
  mat2 shoulderTurn=rot(-loc.z+upper*(.112*st+idle*.051));
  v.xz=shoulderTurn*v.xz;
  #if RAIN == 1
   // Match the clear umbrella's handle after applying body width and
   // shoulder twist. Keep the sleeve attached to the original elbow.
   if(seg==2.&&side>0.&&position.y<1.105){
    float grip=1.-smoothstep(.919,1.105,position.y);
    vec3 hand=position-vec3(.255,.884,.048);
    hand.yz=rot(bend)*hand.yz;
    hand.xz=rot(-loc.z)*(vec2(.175,.194)+hand.xz);
    hand.y+=1.093+(-.022-.022*abs(st))*mix(.995,loc.w,.548)/loc.w;
    v=mix(v,hand,grip);
   }
  #endif
  vec2 normal=shoulderTurn*outward;
  v*=loc.w;v.xz+=loc.xy;
  #if RAIN == 1
   v.y+=pavement;
  #endif
  vec3 al=albedo;
  if(cl==1.)al*=coat;
  if(cl==2.)al*=vec3(.39+.73*mood,.48+.66*mood,.55+.63*mood);
  if(cl==3.)al*=accent;
  if(seg==4.)al*=.54+.31*mood;
  if((seg==3.||seg==2.)&&cl==0.&&position.y>.921){
   float pigment=fract(mood*24.7);
   // Overcoats, linen and oxide red cycle independently of the walk.
   vec3 wool=mix(vec3(.114,.179,.271),vec3(.521,.331,.245),smoothstep(.31,.72,fract(mood*7.471)));
   vec3 dye=mix(wool,vec3(.954,.896,.819),smoothstep(.286,.934,pigment));
   al*=dye;
  }
  if(cl==4.)al*=vec3(.76+1.41*fract(mood*16.7),.71+1.18*fract(mood*16.7),.88+.93*fract(mood*16.7));
  if(cl==6.)al*=mix(vec3(.141,.202,.27),vec3(1.21,1.29,1.52),step(.51,fract(mood*13.3)));
  if(cl==5.)al*=vec3(.89+.27*body,.82+.24*body,.84+.23*body);
  // Warm rim facing the restaurants and a colder bank across the street.
  vec2 eye=normalize(cameraPosition.xz-v.xz);
  float rim=pow(1.-min(1.,abs(dot(normal,eye))),3.8);
  float L=clamp(dot(normal,vec2(-.81,-.58)),.0,1.);
  float R=clamp(dot(normal,vec2(.731,-.68)),.0,1.);
  float d=length(cameraPosition.xz-v.xz);
  float key=.74+.18*sin(v.x*.63+v.z*.48)+.137*cos(v.x*.306-v.z*.3);
  vec3 lamps=vec3(.42,.457,.579)+L*vec3(.624,.372,.193)+R*vec3(.138,.214,.39);
  float f=smoothstep(.09,1.62,v.y);
  if(seg==2.||seg==3.){
   float folds=sin(position.y*83.1+position.x*(15.+mood*16.)+position.z*28.);
   float cuff=1.-smoothstep(.0,.145,abs(position.y-1.083));
   al*=1.+folds*(.023+.068*cuff);
  }
  if(cl==5.)al*=vec3(1.23,1.22,1.21);
  rgb=al*lamps*(.178+f*.307)*key*vec3(.958,.938,1.08);
  rgb+=vec3(.00049,.00068,.00113)*(1.+f*1.4);
  rgb+=(rim*.131+.004)*(.12+.88*f)*key*(vec3(.083,.051,.039)*L+vec3(.047,.095,.164)*R);
  // A moving, low source. A passing taxi lights the seams first
  // and reaches the shoulder only as its beam approaches the kerb.
  float beam=max(0.,dot(normal,headWash.xy));
  float fall=1.-smoothstep(.95,2.22,v.y);
  vec3 sweep=vec3(1.,.636,.338)*(.11+.89*fall);
  rgb+=sweep*(.038+.59*al)*(.85*beam+.12*headWash.z+.19*rim*headWash.z);
  rgb=mix(rgb,vec3(.019,.023,.049),smoothstep(21.,112.,d)*.7);
  vec2 axis=shoulderTurn*posedNormal.xz;
  wNorm=vec3(axis.x,posedNormal.y,axis.y);
  anchors=vec4(position,cl);
  pt=v;
  info=vec4(d,mood,seg,body);
  gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
 }`;
const fragmentShader=common+directLight+`uniform float invitation,cinema;varying vec3 rgb,wNorm,pt;
 varying vec4 info,anchors;
 void main(){
  vec3 n=normalize(wNorm),v=normalize(cameraPosition-pt),color=rgb;
  if(dot(v,n)<.0)n=-n;
  vec3 local=anchors.xyz;
  float x=local.x,y=local.y,z=local.z,kind=anchors.w;
  float d=info.x,k=info.y,bone=info.z;
  float facing=abs(dot(n,v));
  float f=pow(1.-min(1.,facing),3.15);
  vec3 screen=normalize(vec3(6.,18.,-32.)-pt);
  float q=clamp(.094+dot(n,screen),0.,1.);
  float above=smoothstep(.071,1.66,y);
  float close=1.-smoothstep(8.,26.,d);
  float rimL=max(.0,dot(n,vec3(-.86,.37,-.28)));
  float rimR=max(.0,dot(n,vec3(.651,.277,-.65)));
  vec3 edge=vec3(.267,.123,.063)*rimL+vec3(.122,.196,.342)*rimR;
  float gleam=pow(max(.0,dot(n,normalize(v+screen))),22.);
  float shadow=.85+.285*n.y;
  float hair=step(3.7,kind)*(1.-step(4.4,kind));
  float skin=step(4.65,kind)*(1.-step(5.5,kind));
  float nap=1.;
  if(close>.001){
   if(hair>.4){
    // Follow the hair around the part. Filter the smallest fibres to keep
    // them still under moving street lamps and on smaller screens.
    float az=atan(x+.00001,z-.018);
    float root=sin(y*26.+k*87.+az*3.);
    float locks=az*28.+y*11.7+1.39*root+31.3*k;
    float thread=az*142.+3.7*root+27.*y+k*27.;
    float fine=(sin(thread)+.47*sin(2.*thread+.23*locks))*(1.-smoothstep(.96,3.7,fwidth(thread)));
    float broad=(sin(locks)+.53*cos(az*9.-2.1*root))*(1.-smoothstep(1.64,4.55,fwidth(locks)));
    nap=1.+close*(.164*fine+.209*broad);
    // The highlight runs across the fall of a lock. It should move
    // with the viewer rather than forming a plastic cap on every head.
    vec3 halfWay=normalize(v+vec3(-.66,.721,-.27));
    vec3 axis=normalize(vec3(.096*sin(2.*az+k),1.,.042));
    vec3 tangent=normalize(axis-n*dot(axis,n)+vec3(.0001,0.,0.));
    float tilt=dot(halfWay,tangent)-.216-.049*broad;
    float sheen=exp(-29.*tilt*tilt)*max(0.,dot(halfWay,n));
    color*=mix(1.,.688+.239*smoothstep(1.497,1.68,y),close);
    color+=(vec3(.024,.017,.015)*sheen+vec3(.009,.013,.027)*gleam)*close;
   }else if(bone>3.5&&kind==3.){
    // Knitted cuff. Fade stitches before the thread spacing falls below a pixel.
    float rib=atan(x+.00001,z-.011)*63.+sin(y*87.)*.15;
    float thread=(1.-smoothstep(1.27,3.74,fwidth(rib)))*cos(rib);
    float cuff=1.-smoothstep(1.667,1.682,y);
    nap=1.+(.135+.176*cuff)*thread-.28*exp(-abs(y-1.675)*414.);
    color+=vec3(.009,.011,.016)*max(0.,thread)*cuff;
   }else if(skin>.45){
    float cheek=exp(-pow(abs(y-1.565)*69.,2.))*smoothstep(.026,.064,abs(x));
    color*=mix(vec3(1.),vec3(1.08,.93,.887),cheek);
    if(bone>3.5){
     color*=.866+.101*smoothstep(1.524,1.565,y)+.091*max(0.,n.y);
     if(z>.083){
      // On the near mesh, draw lids, lashes and lip colour on the moving
      // face. Coverage is softened as the eye approaches a pixel in size.
      float aa=clamp(.51*(fwidth(x)+fwidth(y)),.0005,.0065);
      float span=abs(x)-.033;
      float eyeLine=1.583+.002*cos(17.6*k)+span*(.084+.026*sin(23.*k));
      float lid=clamp(abs(fract(.229*streetTime+47.39*k)-.5)*51.,.07,1.);
      float h=(y-eyeLine)/max(.14,lid);
      float arc=1.-min(1.,pow(abs(span/.0162),1.77));
      float white=(1.-smoothstep(.016-aa,.016+aa,abs(span)))*(1.-smoothstep(.0047*arc-aa,.0047*arc+aa,abs(h)));
      vec2 iris=vec2(span+.0015,h);
      vec3 eye=mix(min(color*1.64+vec3(.009),vec3(.066,.056,.049)),vec3(.003,.002,.003),1.-smoothstep(.005-aa,.005+aa,length(iris)));
      eye+=.037*exp(-dot(iris-vec2(-.002,.0018),iris-vec2(-.002,.0018))*487000.);
      float lash=(1.-smoothstep(.001-aa,.0017+aa,abs(y-eyeLine-.0053*arc*lid)))*(1.-smoothstep(.014,.019,abs(span)));
      float brow=(1.-smoothstep(.0011-aa,.0023+aa,abs(y-1.601+.006*pow(abs((span-.003)/.026),2.))))*(1.-smoothstep(.012,.024,abs(span)));
      float lips=1.-smoothstep(.003-aa,.005+aa,abs(y-1.524-x*x*4.96)+.0028*x*x/.000357);
      float mouth=1.-smoothstep(.0002,.0017+aa,abs(y-1.525-x*x*7.3)+.0013*x*x/.000294);
      float detail=close*(1.-smoothstep(.0038,.0065,aa));
      color=mix(color,eye,white*detail*.88);
      color=mix(color,vec3(.007,.004,.006),max(lash,.761*brow)*detail);
      color=mix(color,color*vec3(1.,.427,.461),lips*detail);
      color*=1.-.68*detail*mouth;
     }
    }
    color*=1.-.53*smoothstep(1.602,1.638,y);
    if(bone<.5)color*=1.-.32*smoothstep(1.461,1.506,y);
    vec2 socket=vec2((abs(x)-.033)*43.,(y-1.589)*82.);
    color*=1.-.237*exp(-dot(socket,socket))*smoothstep(.057,.094,z);
    color+=vec3(.003,.0018,.0015)*gleam;
    if(PHONE==1&&bone>3.5)color+=vec3(.015,.032,.059)*(1.-smoothstep(1.51,1.64,y))*smoothstep(.03,.146,z);
   }else if(bone<3.5){
    float bias=fract(k*15.15);
    // Tension changes direction across the elbow or knee. Between
    // joints the folds follow gravity, leaving the large light shapes intact.
    float joint=bone<1.5?.496:1.094;
    float across=(x+z*.68)*(x<0.?-1.:1.);
    float a=(y-joint)*(71.+19.*bias)+(across*47.+k*27.)*sin(k*9.41+y*4.4)+.69*sin(x*53.+y*21.);
    float cuff=exp(-17.*abs(y-joint))+exp(-32.*abs(y-.181));
    float drape=x*71.+z*43.+k*37.+sin(y*13.+k*21.)*1.45;
    float fold=sin(drape)*.516+.25*cos(drape*1.73+sin(y*27.+x*30.));
    float wrinkles=sin(a)*.53+cos(2.11*a+z*41.)*.238;
    float warp=x*88.+y*19.+z*57.+sin(37.*y+x*17.)*.752;
    float thread=(x+z)*377.+y*53.+sin(y*41.+x*7.);
    float grain=sin(warp)*.31+sin(2.1*warp+.33*wrinkles)*.152;
    float twill=sin(thread)*sin(y*368.-z*215.)*(1.-smoothstep(1.,3.3,fwidth(thread)));
    nap+=close*((.046+.272*cuff)*wrinkles+.148*fold+grain*(.218-.089*bias)+.069*twill);
    if((bone>1.5||kind==1.)&&kind<1.5&&y>.87&&bias>.829){
     float sett=smoothstep(.78,.966,sin(119.*y+z*7.13))*.045+smoothstep(.86,.98,cos(122.*x+147.*z+y*7.1))*.063;
     color+=vec3(.12,.102,.081)*sett*close;
    }
    if(bone>2.5){
     float underArm=smoothstep(.136,.196,abs(x))*(1.-smoothstep(.033,.091,abs(z)))*(1.-smoothstep(1.33,1.42,y));
     float pleat=(abs(x)-.102)*84.+y*4.8+2.7*sin(y*6.3+k*18.);
     float tension=smoothstep(.02,.16,abs(x))*(1.-smoothstep(1.29,1.406,y));
     nap*=1.-.39*underArm+close*.113*tension*sin(pleat);
     float back=smoothstep(.061,.11,-z);
     float line=y-1.317+.445*abs(x);
     float seam=1.-smoothstep(.001,.005,abs(line));
     float piping=1.-smoothstep(.001,.004,abs(line-.007));
     nap*=1.+back*close*(.24*piping-.47*seam);
    }
   }
  }
  color*=mix(.977,clamp(shadow,.39,1.24),close);
  if(bone==1.&&local.y<.112){
   float welt=1.-smoothstep(.004,.016,abs(local.y-.042));
   color+=vec3(.028,.033,.041)*welt*(.513+.72*abs(n.x));
  }
  float under=exp(-abs(y-1.46)*23.)*(1.-smoothstep(.05,.117,abs(x)));
  color*=1.-under*.47;
  color+=(.093+.921*above)*f*edge*(.178+.107*hair);
  color+=above*vec3(.0021,.0025,.0041)*(.45+.55*max(n.y,0.));
  color+=screenCast*(.007+q*.025)*above;
  color+=vec3(.115,.132,.166)*pow(max(n.y,0.),4.5)*above*(.047+.022*hair);
  color*=1.-quiet*.677;
  // The strongest response belongs to silhouettes facing a lit wall, with
  // broad fabric scatter on shoulders and a tighter grazing lobe in hair.
  float fabric=clamp(dot(rgb,vec3(.227,.651,.122))*3.7,0.,1.);
  float gloss=(.008+.039*f+.021*hair)*(1.-.77*skin);
  float up=smoothstep(.18,.76,n.y);
  float coverage=.23+.77*above;
  #if RAIN==1
   coverage*=.83;
  #endif
  float scatter=(.058+.604*fabric+.164*f+.061*up)*(1.-.51*hair-.43*skin);
  vec3 direct=incident(pt,n,v,scatter,gloss);
  color+=direct*coverage*(.73+.31*above)*(.76+min(vec3(.74),sqrt(max(vec3(.0),rgb))));
  // Trace the upper silhouette, not the whole coat. The amber band is
  // on the east façade. The opposite kerb keeps its petrol-blue edge.
  float shoulder=above*(.065+.935*up)*smoothstep(.79,1.38,y)*(1.-skin*.64);
  float border=(.645*f+.59*shoulder)*coverage;
  float wet=(.69+.31*k)*(1.-quiet*.8);
  color+=wet*border*(rimL*vec3(.014,.055,.079)+rimR*vec3(.089,.041,.017));
  float edgeGlow=max(0.,dot(n,vec3(.367,.383,-.844)));
  color+=vec3(.371,.142,.038)*border*invitation*(.25+.75*edgeGlow);
  float reflectance=1.-.52*skin-.385*hair;
  color+=flare*(.021+.142*up+.106*f)*coverage*reflectance;
  color+=firePower*vec3(.125,.061,.019)*border*reflectance;
  color+=vec3(.005,.013,.031)*held*above*(.17+.59*f);
  if(cinema>.5&&close>.001){
   // Lights skim the fibres along the silhouette. The nearest figures
   // pick up the ground return under the sleeves, never across the face.
   float velvet=(1.-skin)*(1.-.83*hair)*close;
   float weave=smoothstep(.83,1.16,nap);
   vec3 hem=vec3(.014,.022,.031)+screenCast*.16+.047*flare;
   color+=velvet*hem*(1.-smoothstep(-.55,.1,n.y))*(.21+.31*weave);
   vec3 rim=vec3(0.);
   for(int i=0;i<4;i++){
    vec3 light=normalize(keyPos[i].xyz-pt);
    float front=max(.0,dot(n,light));
    float back=smoothstep(.13,.875,dot(-v,light));
    rim+=keyEnergy[i].rgb*back*front;
   }
   float lining=pow(max(0.,1.-facing),1.67)*above*close;
   color+=rim*lining*(.128+.39*weave+.14*hair)*(.98-.73*skin);
   color*=1.-.083*(1.-weave)*velvet;
  }
  if(skin>.5&&close>.01){
   // Keep the jaw and eye sockets legible at night. A small amount
   // of warm transmitted light is confined to the edges facing away.
   float transmission=smoothstep(.08,.96,1.-facing)*max(0.,dot(-n,screen));
   float warmth=(.003+.127*power+.092*firePower)*transmission*above;
   color+=vec3(1.,.304,.166)*warmth*close;
   if(bone>3.5){
    float shade=smoothstep(1.591,1.639,y)*(.31+.29*abs(x)*8.);
    color*=1.-shade*close;
   }
  }
  gl_FragColor=vec4(color*clamp(nap,.438,1.656),1.);
  #include <colorspace_fragment>
 }`;
function footprint(scene,n){
 const g=new T.InstancedBufferGeometry(),base=new T.PlaneGeometry(2,2);
 g.index=base.index;g.attributes=base.attributes;g.instanceCount=n;
 const at=new T.InstancedBufferAttribute(new Float32Array(n*4),4);
 const motion=new T.InstancedBufferAttribute(new Float32Array(n*4),4);
 motion.setUsage(T.DynamicDrawUsage);
 g.setAttribute('motion',motion);
 g.setAttribute('at',at);
 const m=new T.ShaderMaterial({depthWrite:false,transparent:true,side:T.DoubleSide,
  vertexShader:`attribute vec4 at,motion;varying vec2 st;varying vec4 stepInfo;varying float width;
   void main(){
    st=position.xy;
    vec2 p=vec2(st.x*.55+st.y*.196,st.y*.733)*at.z;
    float ca=cos(at.w),sa=sin(at.w);
    vec2 local=mat2(ca,sa,-sa,ca)*p/at.z;
    width=motion.z;
    stepInfo=vec4(local.x/motion.w,local.y/motion.w-.04,motion.x,motion.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(at.x+p.x,.009,at.y+p.y,1.);
   }`,
  fragmentShader:`varying vec2 st;varying vec4 stepInfo;varying float width;
   void main(){
    vec2 leg=vec2(width,stepInfo.z);
    vec2 a=stepInfo.xy-leg,b=stepInfo.xy+leg;
    vec2 lift=max(vec2(0.),vec2(stepInfo.w,-stepInfo.w));
    // A flat sole has a narrow dark core. When lifted, the shadow
    // recedes and the patch of wet pavement underneath shows through.
    vec2 heel=vec2(a.y,b.y);
    heel-=clamp(heel,-.046,.061);
    vec2 across=vec2(a.x,b.x);
    vec2 d=(across*across*144.+heel*heel*89.)/(1.+lift*1.72);
    float contact=dot(exp(-d),1.-lift*.84);
    float occlusion=.418*exp(-dot(st,st)*2.38);
    gl_FragColor=vec4(.002,.003,.007,min(.976,occlusion+.873*contact));
  }`});
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=2;scene.add(mesh);
 at.setUsage(T.DynamicDrawUsage);return {at,motion,g}
}
function sew(scene,index,lst,rnd,lite,lead=false){
 const g=cut(index,lite),n=lst.length;
 const buffer=(name,k)=>{let a=new T.InstancedBufferAttribute(new Float32Array(n*k),k);g.setAttribute(name,a);return a};
 const pos=buffer('loc',4),act=buffer('stepData',4),tint=buffer('coat',3),trim=buffer('accent',3),wash=buffer('headWash',3),feet=buffer('footfall',4);
 const coats=['#23242f','#443d4b','#252a38','#a99990','#c2ada8','#416181','#363851','#352c34','#353e45','#965d52','#223340','#2d3546','#515269','#867574','#b6b9c1','#604952','#727e87','#243143','#445357','#526772'];
 const accents=['#863142','#a5bccd','#ceb592','#607f9a','#255073','#ccd6ed','#31283a','#494967','#243445','#353c45','#54303d','#a29b88'];
 const sample=a=>new T.Color(a[Math.floor(rnd()*a.length)]).toArray();
 const pavement={value:0};
 const slot={pos,act,tint,trim,wash,feet,g,pavement,canopy:index===7?umbrellas(scene,g,lite,lead,pavement):null};
 for(let a of lst){
  if(lite)a.far=slot;else{a.color=sample(coats);a.accent=sample(accents);a.group=slot}
 }
 for(let a of [pos,act,tint,trim,feet,wash])a.setUsage(T.DynamicDrawUsage);
 g.instanceCount=n;
 const people=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...cues,pavement},defines:{PHONE:index===5||index===6?1:0,RAIN:index===7?1:0},vertexShader,fragmentShader,side:T.DoubleSide}));people.frustumCulled=false;
 if(!lead)people.layers.set(1);
 slot.material=people.material;
 scene.add(people);
 return slot
}


// The pavement never resolves eyelids or individual strands. Reuse the
// distant silhouette and share the near actor's actual transform, gait,
// coat, timing and lighting, exclusively on the mirror camera.
function mirrorCrowd(scene,near,far){
 const g=new T.InstancedBufferGeometry();
 g.index=far.g.index;g.instanceCount=0;
 for(const [name,a] of Object.entries(far.g.attributes))
  g.setAttribute(name,a.isInstancedBufferAttribute?near.g.attributes[name]:a);
 near.reflection=g;
 const image=new T.Mesh(g,near.material);
 image.frustumCulled=false;image.layers.set(3);scene.add(image)
}
// One projection per actor against the existing dipped-beam positions,
// rather than eight light calculations for every strand and coat vertex.
function passingLight(target,k,x,z){
 let rx=0,rz=0,best=0;
 const beams=cues.headlamps.value,levels=cues.headlampGain.value;
 for(let j=0;j<beams.length;j++){
  const h=beams[j];
  if(!levels[j])continue;
  const dx=x-h.x,dz=z-h.y;
  if(dx*dx+dz*dz>420)continue;
  const q=dx*h.z+dz*h.w-1.83;
  if(q<-.4||q>18)continue;
  const across=Math.abs(dx*h.w-dz*h.z),radius=.863+.29*q;
  const side=across/radius;
  const energy=levels[j]*ease((q+.4)/2.6)*ease((18-q)/10.2)/(1+.018*q*q+side*side*1.21);
  if(energy>best){
   best=energy;const scale=-energy/Math.sqrt(dx*dx+dz*dz+.01);
   rx=scale*dx;rz=scale*dz
  }
 }
 target.setXYZ(k,rx,rz,best)
}
export function walkers(scene,small,camera){
 const rnd=random(8122),actors=[],sets=Array.from({length:11},()=>[]);
 function add(data){
  // Alternate nearby silhouettes. The original umbrella lanes, trajectories
  // and random stream are independent of this wardrobe decision.
  let type=[0,1,2,3,4,8,9,1,8,10,9,3,2,4,8,10,7,5,6,0,2,1,7,3,4,5][Math.floor(rnd()*26)];
  if(!data.stroll&&type!==7){
   const recent=actors.slice(-6);
   if(recent.some(a=>a.kind===type)){
    const choices=[8,2,0,9,3,6,10,1,5,4];
    const base=actors.length%choices.length;
    for(let i=0;i<choices.length;i++){
     const k=choices[(base+i*3)%choices.length];
     if(!recent.some(a=>a.kind===k)){type=k;break}
    }
   }
  }
  const slim=[1,3,4,8,10].includes(type);
  let a={...data,seed:rnd()*TAU,build:.882+.239*rnd(),h:(slim?.884:.929)+.118*rnd(),mood:rnd(),kind:type};
  a.reach=hipReach(a.mood)*(.972+.056*rnd());
  a.pace=Math.PI/(2*a.reach*a.h*a.build);
  a.width=footWidth(type);
  actors.push(a);sets[type].push(a)
 }
 // Each curb has two directional streams. Row order is reversed on arrival,
 // keeping people separated when the next walk phase begins.
 for(let {id,from,to,w,width:len} of cross){
  let major=id===754454449,minor=id===977916824;
  const lanes=major?4:minor?1:3,N=major?9:minor?3:6;
  let rowStep=major?.855:minor?.88:.946;
  const yaw=Math.atan2(to[0]-from[0],to[1]-from[1]),u=Math.sin(yaw),v=Math.cos(yaw);
  for(let d of [-1,1])for(let j=0;j<lanes;j++){
   const speed=major?1.6+.133*rnd():1.235+.33*rnd();
   for(let k=0;k<N;k++){
    if(small&&k>1&&(k+j*5+d)%4===0)continue;
    if(rnd()<(major?.192:.189))continue;
    const right=d*((j+.54)*w/(2*lanes)+.497*(rnd()-.5));
    const start=-(.66+rowStep*k+rnd()*.269),goal=len+.54+rowStep*(N-k-1)+rnd()*.337;
    const delay=(major?.085:.516)*k+2.04*rnd();
    const duration=Math.min(27.25-delay,(goal-start)/(speed+.15*rnd()-.003*k));
    add({x:from[0],z:from[1],start,goal,len,u,v,yaw,d,right,delay,duration})
   }
  }
 }
 // Sidewalk trajectories stay separate from the signal-controlled lanes.
 function side(a,b,n,w){
  const l=Math.hypot(a[0]-b[0],a[1]-b[1]),u=(b[0]-a[0])/l,v=(b[1]-a[1])/l;
  for(let i=0;i<n;i++)add({stroll:true,x:a[0],z:a[1],u,v,len:l,yaw:Math.atan2(u,v),d:i%2?1:-1,rate:.71+rnd()*.66,shift:(i+rnd()*.73)/n,right:w*(rnd()-.5)})
 }
 side([-18.6,30.4],[16.87,29.12],17,4.52);
 side([-23.9,36.4],[14.49,40.22],13,3.86);
 side([-2.31,-29.48],[1.18,-22.79],5,1.67);
 side([9.39,-25.16],[27.32,-40.28],12,1.95);
 side([-41.6,-22.43],[-29.11,-15.26],6,1.51);
 side([-44.26,-8.51],[-33.33,-14.36],8,2.83);
 side([-33.92,-47.55],[-19.96,-41.99],11,2.75);
 side([-12.9,-40.72],[-10.3,-29.1],9,1.86);
 side([25.41,-4.08],[26.31,4.82],7,1.55);
 side([23.736,-7.992],[41.16,-25.37],11,1.12);
 side([-61.53,4.8],[-49.71,-7.66],8,2.56);
 // Small clusters in the forecourts break up the very regular zebra lanes.
 function groups(x,z,yaw,w,h,count){
  for(let j=0;j<count;j++){
   if(small&&j%3===1)continue;
   const a=(rnd()-.5)*w,b=(rnd()-.5)*h;
   add({stroll:true,x:x+a*Math.cos(yaw)+b*Math.sin(yaw),z:z-a*Math.sin(yaw)+b*Math.cos(yaw),u:Math.sin(yaw),v:Math.cos(yaw),yaw:yaw+(rnd()-.5)*1.984,d:j%2?1:-1,len:.721+rnd()*.652,shift:rnd(),rate:.022+rnd()*.047,right:0,stationary:true})
  }
 }
 groups(-31.83,-12.187,1.26,8.33,4.13,26);
 groups(-26.867,-1.936,1.071,6.3,3.65,14);
 groups(-38.47,-18.87,1.12,4.25,3.49,12);
 groups(-6.56,-24.638,-.675,5.79,3.3,16);
 groups(-1.15,-20.81,.013,8.78,2.87,16);
 groups(9.374,-21.22,-.428,5.885,2.141,11);
 groups(15.103,-26.843,-.736,5.457,3.267,18);
 groups(-15.764,-41.519,.117,7.2,3.069,21);
 groups(-18.38,-30.997,.584,4.76,2.317,9);
 groups(-7.84,19.475,2.619,6.369,3.135,12);
 groups(4.875,18.569,-2.889,6.752,3.417,16);
 groups(23.121,-6.461,-1.354,2.658,3.192,9);
 // A few people walk two abreast at the front of each wave. Unlike the
 // slower groups at the back these already cross our line of vision mid-road.
 const lane=cross.find(e=>e.id===754454449);
 for(const d of [-1,1])for(let j=0;j<(small?7:12);j++){
  const row=Math.floor(j/6),col=j%6,w=(col-2.566)*1.317+.31*(rnd()-.5);
  const span=lane.width,yaw=Math.atan2(lane.to[0]-lane.from[0],lane.to[1]-lane.from[1]);
  const start=-1.18-.674*row,goal=span+.341+.761*row;
  add({x:lane.from[0],z:lane.from[1],u:Math.sin(yaw),v:Math.cos(yaw),yaw,d,len:span,
   start,goal,right:w,delay:.079+.512*rnd()+.545*row,duration:(goal-start)/(1.93+.307*rnd())})
 }
 const firstBatch=scene.children.length;
 const slots=sets.flatMap((a,i)=>a.length?[sew(scene,i,a,rnd,false),sew(scene,i,a,rnd,true)]:[]),shadows=footprint(scene,actors.length);
 for(let j=0;j<slots.length;j+=2)mirrorCrowd(scene,slots[j],slots[j+1]);
 const lead=SHOW?sew(scene,7,[{}],random(1144),false,true):null;
 if(lead)lead.canopy.instanceCount=lead.g.instanceCount=0;
 // These meshes move through attributes, not object transforms. An empty
 // near or far group has no uniforms or vertex bindings to submit.
 const batches=scene.children.slice(firstBatch).filter(o=>o.geometry?.isInstancedBufferGeometry);
 for(const m of batches)m.matrixAutoUpdate=false;
 function wipe(){
  if(!lead)return;
  const {g,canopy,pos,act,tint,trim}=lead;
  g.instanceCount=canopy.instanceCount=cues.transition.value>0?1:0;
  if(!g.instanceCount)return;
  // The binding passes to the edge of frame before the first note.
  // Use the same integrated time as the street: neither the umbrella nor
  // its owner drifts through the stopped rain. The camera passes them.
  const e=cues.eyeLine.value,t=.009+1.203*Math.min(0,cues.flight.value),c=Math.cos(e.w),s=Math.sin(e.w);
  // Looking up at a roof puts the passing umbrella closer overhead.
  // Choose one lane from the last free look, then stay on that lane
  // through the hold and push. Keep the hand and handle on the same kerb.
  const x=.18-(t+.423)*2.57,z=1.063-.416*ease((cues.cant.value-.21)/.667);
  lead.pavement.value=ground(e.x,e.z);
  pos.setXYZW(0,e.x+c*x-s*z,e.z-s*x-c*z,e.w-Math.PI/2,1.009);
  act.setXYZW(0,2.71+t*7.381,1.,1.072,.71);
  const phase=2.71+t*7.381;
  lead.feet.setXYZW(0,.89*Math.sin(.3796*Math.sin(phase)),Math.sin(phase),Math.cos(phase),0);
  lead.feet.needsUpdate=true;
  tint.setXYZ(0,.058,.063,.102);trim.setXYZ(0,.257,.283,.261);
  for(const v of [pos,act,tint,trim])v.needsUpdate=true
 }
 // Build a small sidewalk index just once. The simulation also uses it for
 // the metro stairs, tree pits and street poles. Lines remain passable where
 // a crosswalk cuts the kerb.
 const stride=192,cell=1.37,at=(x,z)=>Math.floor(x/cell+96)+stride*Math.floor(z/cell+96);
 const blocks=new Array(stride*stride);
 for(let [a,b,c,d]of blockers){
  const mx=(a[0]+c[0])*.5,mz=(a[1]+c[1])*.5;
  const size=Math.hypot(b[0]-a[0],b[1]-a[1]),w=size*.5,h=.5*Math.hypot(c[0]-b[0],c[1]-b[1]);
  if(size<.001)continue;
  const u=(b[0]-a[0])/size,v=(b[1]-a[1])/size;
  let obj={mx,mz,w,h,u,v};
  let dx=w*Math.abs(u)+h*Math.abs(v)+1.06,dz=w*Math.abs(v)+h*Math.abs(u)+1.06;
  for(let x=mx-dx;x<=mx+dx+cell;x+=cell)for(let z=mz-dz;z<=mz+dz+cell;z+=cell){
   let key=at(x,z);
   (blocks[key]??=[]).push(obj)
  }
 }
 const heads=new Int16Array(stride*stride),next=new Int16Array(actors.length);
 // Keep all six ordered clearance sweeps in contiguous double precision
 // buffers. Contact order, neighbour order and rounding remain unchanged.
 const X=new Float64Array(actors.length),Z=new Float64Array(actors.length);
 const widths=Float64Array.from(actors,a=>a.build),umbrellas=Uint8Array.from(actors,a=>+(a.kind===7));
 const clearance=[.57,.859,1.263];
 function settle(contact=false){
  const passes=contact?2:4;
  for(let i=0;i<actors.length;i++){X[i]=actors[i].X;Z[i]=actors[i].Z}
  for(let loop=0;loop<passes;loop++){
   heads.fill(-1);
   for(let i=0;i<actors.length;i++){
    let ax=X[i],az=Z[i];const index=at(ax,az);
    for(let iz=-stride;iz<=stride;iz+=stride)for(let ix=-1;ix<=1;ix++){
     for(let j=heads[index+iz+ix];j>=0;j=next[j]){
      let dx=ax-X[j],dz=az-Z[j],sq=dx*dx+dz*dz;
      const gap=clearance[umbrellas[i]+umbrellas[j]]+(widths[i]+widths[j]-2)*.16-(contact?.049:.0);
      if(sq>=gap*gap)continue;
      let delta=Math.sqrt(sq)||.001,spread=.495*(gap-delta)/delta;
      dx*=spread;dz*=spread;ax+=dx;az+=dz;X[j]-=dx;Z[j]-=dz
     }
    }
    const rails=!contact&&blocks[index];
    if(rails)for(let {mx,mz,w,h,u,v}of rails){
     let dx=ax-mx,dz=az-mz,x=u*dx+v*dz,z=-v*dx+u*dz;
     let left=w+.294-Math.abs(x),right=h+.299-Math.abs(z);
     if(left>0&&right>0){
      if(left<right){ax+=Math.sign(x)*u*left;az+=Math.sign(x)*v*left}
      else {ax-=Math.sign(z)*v*right;az+=Math.sign(z)*u*right}
     }
    }
    X[i]=ax;Z[i]=az;next[i]=heads[index];heads[index]=i
   }
  }
  for(let i=0;i<actors.length;i++){actors[i].X=X[i];actors[i].Z=Z[i]}
 }
 function cycleAt(t){
  const p=arrival(t),flip=Math.floor((t+12.23)/cycle)%2? -1:1;
  return {p,flip}
 }
 let lastTime=Number.NaN,lastX=0,lastZ=0;
 // A soft personal space around the viewer also keeps faces out of the near plane.
 function place(t,player){
  wipe();
  let i=0;const {p,flip}=cycleAt(t);
  const dt=t-lastTime;
  // The visitor stays on the crossing while the lens is away. A crane,
  // a cut or a fast pan cannot make a walker dodge or reset their stride.
  // Reunite them while looking up at the final volley, before the
  // camera lowers to a walkable eye height.
  const film=cues.scoreTime.value,eye=cues.eyeLine.value;
  const join=film<0?1:ease((film-34.92)/4.36);
  const px=mix(eye.x,player.x,join),pz=mix(eye.z,player.z,join);
  const step=Math.hypot(px-lastX,pz-lastZ);
  const follow=dt>=0&&dt<=.217&&(film>=0||step<.055+dt*6.24);
  lastTime=t;lastX=px;lastZ=pz;
  if(dt!==0||cues.held.value<.99999){
  for(let a of actors){
   if(follow){a.prevX=a.X;a.prevZ=a.Z;a.prevAngle=a.angle}else a.passOn=0;
   const phase=Math.sin(t*.71+a.seed),drift=.18*phase;
   let w=a.right,walk=0,turn=0,L,meters;
   if(a.stationary){
    L=.19*Math.sin(t*.334+a.seed);w=.1*Math.sin(t*.28+a.seed*.7);meters=t*a.rate
   }else if(a.stroll){
    let k=(a.shift*2+t*a.rate/a.len)%2;
    L=a.len*(k>1?2-k:k);
    turn=k>1?Math.PI:0;w+=.35*(k>1?-1:1);
    walk=ease(Math.min(L,a.len-L)*1.52);meters=t*a.rate;
   }else{
    const d=flip*a.d;
    const h=clamp((p-a.delay)/a.duration),arc=Math.sin(h*Math.PI);
    let traveled=flip===1?mix(a.start,a.goal,h):mix(a.len-a.goal,a.len-a.start,h);
    traveled+=arc*(.87*Math.sin(a.seed*1.7)+.3*phase);
    L=d===1?traveled:a.len-traveled;
    const turnback=ease((p-a.delay-a.duration-1.31-a.seed*.42)/1.81);
    turn=(d===1?0:Math.PI)+Math.PI*turnback;
    meters=traveled-(flip===1?a.start:a.len-a.goal);
    walk=ease(Math.min(h,1-h)*a.duration*2.61);
    w+=.055*Math.sin(a.seed+p*.44)+(turnback-.5)*.079;
    w+=walk*.149*Math.sin(.72*t+a.seed*2.9)*arc;
   }
   let x=a.x+a.u*L+a.v*(w+drift),z=a.z+a.v*L-a.u*(w+drift);
   let dx=x-px,dz=z-pz;
   const r=Math.hypot(dx,dz),space=1.375;
   if(r<space+1.59){
    // Select a side before somebody is immediately in front of the visitor.
    const gap=dx*a.v-dz*a.u;
    // Commit to a side before the closest approach. Hold that choice while
    // the two trajectories cross instead of toggling at a zero lateral gap.
    if(!a.passOn||gap*a.passOn< -1.51)a.passOn=Math.sign(gap||.01);
    let push=a.passOn*Math.max(0,space-a.passOn*gap)*ease((space+1.59-r)/1.42);
    x+=push*a.v;z-=push*a.u;
    // Turn one shoulder to pass. Keep the step direction on the same
    // lane, and let the original gait return after personal space clears.
    const aside=ease((space+1.59-r)/1.27)*walk;
    turn+=a.passOn*aside*Math.cos(turn)*(.133+.207*a.mood);
   }else a.passOn=0;
   a.X=x;a.Z=z;a.gait=walk;a.dist=meters;a.angle=a.yaw+turn+(.04+.28*(1-walk))*Math.sin(.9*t+a.seed*3);
  }
  settle();
  if(follow){
   // The crowd solver computes clearance. A finite stride connects its
   // successive solutions even when two pedestrians exchange priority.
   for(let a of actors){
    let dx=a.X-a.prevX,dz=a.Z-a.prevZ;
    let maxStep=dt*(1.25+1.41*a.gait),q=dx*dx+dz*dz;
    if(q>maxStep*maxStep){
     const k=maxStep/Math.sqrt(q);a.X=a.prevX+dx*k;a.Z=a.prevZ+dz*k;
    }
    let rx=a.X-px,rz=a.Z-pz,r2=rx*rx+rz*rz;
    if(r2<1.04*1.04&&r2>.0001){
     const radius=Math.sqrt(r2);
     const adv=Math.min(1.04-radius,step+dt*1.78);
     a.X+=rx*adv/radius;a.Z+=rz*adv/radius
    }
    let turn=a.angle-a.prevAngle;
    if(Math.abs(turn)>dt*2.19){
     turn=Math.atan2(Math.sin(turn),Math.cos(turn));
     a.angle=a.prevAngle+clamp(turn,-2.19*dt,2.19*dt)
    }
   }
   if(dt>0){
    settle(true);
    for(let a of actors){
     let x=a.X-a.prevX,z=a.Z-a.prevZ,r=x*x+z*z,limit=dt*3.419;
     if(r>limit*limit){
      let w=limit/Math.sqrt(r);a.X=a.prevX+x*w;a.Z=a.prevZ+z*w
     }
    }
   }
  }
  for(const a of actors)stepPose(a,follow,dt);
  }
  // Keep the whole crossing simulated. Submit a packed visible subset for
  // the camera and the pavement reflection, with padding for foot shadows.
  let c=Math.cos(camera.rotation.y),s=Math.sin(camera.rotation.y);
  const cosPitch=Math.cos(camera.rotation.x),margin=4.182*Math.abs(Math.sin(camera.rotation.x))+1.29;
  const span=Math.tan(camera.fov*Math.PI/360)*camera.aspect;
  // Bound the cast using the lowest visible ray. Check only when the
  // ground (and its reflection) is completely out of shot.
  const bottom=camera.rotation.x-Math.atan(span*(1/camera.aspect+Math.abs(Math.sin(camera.rotation.z))))-.094;
  const floorSlope=bottom>0?Math.tan(Math.min(1.45,bottom)):0;
  const height=camera.position.y;
  for(let row of slots)row.g.instanceCount=0;
  for(let a of actors){
   let x=a.X-player.x,z=a.Z-player.z,d=(-x*s-z*c)*cosPitch+margin;
   if(d<0||Math.abs(x*c-z*s)>d*span+1.45)continue;
   if(floorSlope>0&&height+floorSlope*(-x*s-z*c-1.11)>(a.kind===7?2.53:2.12))continue;
   let geometry=x*x+z*z<(small?81:196)?a.group:a.far;
   if(QA)a.visibleSlot=geometry;
   const {pos,act,trim,tint,g,wash}=geometry,k=g.instanceCount++;
   passingLight(wash,k,a.X,a.Z);
   tint.setXYZ(k,a.color[0],a.color[1],a.color[2]);
   trim.setXYZ(k,a.accent[0],a.accent[1],a.accent[2]);
   pos.setXYZW(k,a.X,a.Z,a.angle,a.h);
   act.setXYZW(k,a.phase,a.gait,a.build,a.mood);
   geometry.feet.setXYZW(k,a.plant,a.swing,a.lift,a.ankleX);
   shadows.motion.setXYZW(i,a.plant,a.lift,a.width,a.build);
   const lean=a.ankleX*a.h*a.build;
   shadows.at.setXYZW(i++,a.X+lean*Math.cos(a.angle),a.Z-lean*Math.sin(a.angle),a.h,a.angle)
  }
  for(let g of slots){
    if(g.g.instanceCount)g.feet.needsUpdate=g.wash.needsUpdate=g.tint.needsUpdate=g.trim.needsUpdate=g.pos.needsUpdate=g.act.needsUpdate=true;
    if(g.reflection)g.reflection.instanceCount=g.g.instanceCount;
    if(g.canopy)g.canopy.instanceCount=g.g.instanceCount;}
  shadows.g.instanceCount=i;shadows.motion.needsUpdate=shadows.at.needsUpdate=true;
  for(const m of batches)m.visible=m.geometry.instanceCount>0
 }
 place.casters=actors;
 if(QA)place.roster=actors;
 return place
}
