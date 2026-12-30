import {backdrop,tex,TAU,font,random} from './util.js';

// Flat printed shop identities. Type, colour separations and line work are
// native to the street. The album is a separate layer above the house artwork.
export function print(i,compact,bare=false){
 const W=896,H=504,c=backdrop(W,H,compact,true),rnd=random(1001+i);
 const ramp=(x0,y0,x1,y1,stops)=>{
  let g=c.createLinearGradient(x0,y0,x1,y1);
  stops.forEach(([p,t])=>g.addColorStop(p,t));return g
 };
 const fill=(color,x=0,y=0,w=W,h=H)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 function word(s,x,y,size,max,weight,col='#fff',family=font,align='center'){
  if(bare)return;
  c.font=weight+' '+size+'px '+family;c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';
  c.fillText(s,x,y,max)
 }
 const poly=(a,k)=>{c.fillStyle=k;c.beginPath();c.moveTo(...a[0]);for(let p of a.slice(1))c.lineTo(...p);c.closePath();c.fill()};
 function line(a,k,w=1){
  c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.moveTo(...a[0]);for(let p of a.slice(1))c.lineTo(...p);c.stroke()
 }
 const navy='#0c163a',lav='#dce3fb',ice='#f0ffff';
 if(i===0){
  // A dark glass return with a reflection of adjoining vertical lights.
  fill(ramp(0,-40,W,H,[[0,'#0c1221'],[.42,'#19192b'],[.62,'#0d1328'],[1,'#192739']]));
  for(let j=0;j<6;j++){
   let x=120+98*j;
   poly([[x+71,0],[x+193,0],[x+127,H],[x-12,H]],j%3===0?'#b5194c28':'#6265ac15')
  }
 }else if(i===1){
  // Geometric print. A bundle of folded paper strips above a film horizon.
  fill(ramp(0,0,0,H,[[0,'#0c0e24'],[.315,'#272e63'],[.515,'#9ba6d6'],[.582,'#f6c398'],[.72,'#dc735a'],[1,'#241933']]));
  for(let j=0;j<54;j++){
   let y=287+rnd()*79;line([[0,y],[W,y+4*rnd()]],'#d0c7ea46',.6+rnd()*2)
  }
  for(let j=0;j<21;j++){
   let a=22*Math.cos(j*1.372),x=60+rnd()*160,y=392+58*rnd();
   const u=828+rnd()*88,v=133+a;
   poly([[x,y],[586,217+a],[u,v],[513,304+a]],j%3===1?'#ffffffab':'#162547bc')
  }
  for(let j=0;j<13;j++){
   let d=j*7.39;
   poly([[733-d*.62,153+d],[W,96+d],[W,248+d],[538+d*.2,266+d*.47]],j%2?'#f9e7e86e':'#192140d6')
  }
  poly([[22,466],[500,296],[337,388],[818,488]],'#180f2bdd');
  poly([[234,381],[458,261],[422,307],[693,394],[509,372]],'#121830');
  poly([[422,306],[458,261],[704,382]],'#fff0e0cb');
  word('東　京　芸　術　週　間',W/2,55,26,619,600,lav);
  word('TOKYO  ART  WEEK',62,472,14,300,600,ice,'Arial','left');
  word('SHIBUYA    /    JAPAN',853,473,13,260,500,lav,'Arial','right')
 }else if(i===2){
  fill(ramp(43,476,784,20,[[0,'#071146'],[.28,'#1345b1'],[.52,'#10a7c7'],[.84,'#5e41ac'],[1,'#ad489e']]));
  let g=c.createRadialGradient(506,215,1,506,215,299);
  g.addColorStop(0,'#66fffeee');g.addColorStop(.36,'#1deeff99');g.addColorStop(1,'#236ef500');fill(g);
  c.globalCompositeOperation='screen';
  for(let j=0;j<88;j++){
   c.beginPath();let y=(j-43);
   c.moveTo(-20,305+2.97*y);c.bezierCurveTo(236,816-4.1*y,390,-225+3.1*y,658,218-.84*y);
   c.quadraticCurveTo(746,375,925,421+2.37*y);
   c.strokeStyle=j%12===0?'#b6f9ffdf':j%2===1?'#b6f9ff55':'#968dfa30';c.lineWidth=j%12===0?1.64:.709;c.stroke()
  }
  for(let j=0;j<182;j++){
   let x=rnd()*W,y=rnd()*H;
   c.fillStyle='#b5ffff9a';c.beginPath();c.arc(x,y,.23+rnd()*1.31,0,TAU);c.fill()
  }
  c.globalCompositeOperation='source-over';
  c.shadowColor='#114590';c.shadowBlur=6;
  word('音  と  光  の  都  市',W/2,154,58,718,600,'white');
  word('S H I B U Y A    M U S I C    F E S T I V A L',W/2,218,16,578,400,'#edffff','Arial');
  word('東 京　 渋 谷',W/2,445,22,282,600,ice)
 }else if(i===3){
  // The fruit shop has its own two-plate citrus print, with fine pith, pulp
  // and a letterpress mark. It is only seen before the switch to photographs.
  fill(ramp(0,0,731,H,[[0,'#054958'],[.52,'#0d776c'],[1,'#123437']]));
  const slice=(x,y,r,angle,tone,kernel)=>{
   c.save();c.translate(x,y);c.rotate(angle);
   for(let [radius,t] of [[r,tone],[r*.964,'#fff3ca'],[r*.918,'#ffebc1']]){
    c.fillStyle=t;c.beginPath();c.arc(0,0,radius,0,TAU);c.fill()
   }
   for(let j=0;j<10;j++){
    let a=j*TAU*.1,b=a+.583+rnd()*.019;
    c.fillStyle=kernel[j%3];
    c.beginPath();c.arc(0,0,r*.914,a,b);c.arc(0,0,r*.097,b,a,true);c.closePath();c.fill();
    for(let v=0;v<116;v++){
     let q=a+rnd()*(b-a),d=(.11+.736*Math.sqrt(rnd()))*r;
     c.fillStyle=rnd()>.4?'#ffdf9d36':'#9b322e22';c.beginPath();
     c.ellipse(Math.cos(q)*d,Math.sin(q)*d,r*.069,r*.007,q,0,TAU);c.fill()
    }
   }
   c.restore()
  };
  slice(713,429,286,-.3,'#f88e25',['#fa7c19','#fda52d','#ffad3b']);
  slice(856,30,209,.74,'#bd3131',['#eb705c','#e96643','#f78176']);
  slice(-69,-47,173,.2,'#ddb329',['#fab927','#ffc72e','#ffb425']);
  word('N I S H I M U R A',238,102,23,383,500,'#eaf8db','Arial');
  word('旬の果実',235,239,93,393,540,'#f5fff4','"Yu Mincho","Songti SC",serif');
  if(!bare)line([[67,340],[399,340]],'#ede9c1aa',1.8);
  word('渋 谷 西 村 果 実 店',236,398,32,403,550,'#e9edd6');
 }else if(i===6){
  fill(ramp(0,0,265,504,[[0,'#2f77dd'],[.39,'#79d7eb'],[.75,'#6541a3'],[1,'#071e52']]));
  let ball=ramp(396,65,526,414,[[0,'#f68f97'],[.412,'#f9b2af'],[.45,'#ffc193'],[.781,'#2e67cb'],[1,'#153e9d']]);
  c.fillStyle=ball;c.beginPath();c.arc(462,232,173,0,TAU);c.fill();
  for(let j=0;j<27;j++){
   c.strokeStyle=j%2?'#fffbeea2':'#ffeac283';c.lineWidth=1.091;
   c.beginPath();c.ellipse(457,241,221+j*2.861,32+j*.413,-.37,0,TAU*.85);c.stroke()
  }
  poly([[0,454],[84,388],[164,403],[372,334],[412,370],[498,296],[599,353],[732,316],[818,351],[W,299],[W,H],[0,H]],'#14226595');
  word('SHIBUYA  /  TOKYO',W/2,452,33,713,600,ice,'Arial')
 }else if(i===4||i===5){
  if(i===4){
   // A layered two-colour paper landscape, deliberately graphic at street scale.
   fill(ramp(0,0,0,H,[[0,'#1751ab'],[.254,'#6db1f0'],[.499,'#dbeaff'],[.603,'#ffd4df'],[.845,'#ffab87']]));
   for(let i=0;i<114;i++){
    const y=166+rnd()*137,x=rnd()*W;
    line([[x,y],[x+21+rnd()*144,y-3*rnd()]],'#fff7ff24',.65+rnd()*1.95)
   }
   for(let j=0;j<5;j++){
    const pts=[[0,H]],base=282+j*43;
    let n=0;
    for(let x=0;x<=W;x+=2){
     let h=base+Math.sin(x*.0075+j*.9)*26+Math.cos(x*.024+j*1.34)*12+Math.sin(x*.053+j)*4;
     h-=Math.max(0,73-Math.abs(x-(661-41*j))*((j===2)?.438:.31));
     h+=Math.cos(4*x)*1.29+2.1*rnd();
     n=.923*n+1.884*(rnd()-.5);pts.push([x,h+n])
    }
    pts.push([W,H]);poly(pts,['#79c7f5','#419dd4','#3276c3','#14459d','#101956'][j])
   }
  }else{
   fill('#0a0e1d');
   for(let j=0;j<51;j++){
    c.strokeStyle=j%2?'#beccffdf':'#4f78e6ae';c.lineWidth=2.432;
    c.beginPath();c.moveTo(-38,235-j*3.7);c.bezierCurveTo(319,332-j*4.62,570,-26+j*.77,W,257-j*2.02);c.stroke()
   }
   word('夜 を あ る く',W/2,337,54,503,700,'#fafaff');
   word('S H I B U Y A    A T    N I G H T',W/2,412,19,492,400,'#e4e3f6','Arial')
  }
 }else{
  fill(ramp(0,0,140,H,[[0,'#141628'],[.34,'#322b4b'],[.67,'#311340'],[1,'#110921']]));
  // A textile campaign on the cylindrical return at the end of the fork.
  for(let k=0;k<570;k++){
   let t=k/569;
   c.beginPath();c.moveTo(0,81+773*t*t);
   c.bezierCurveTo(407,491-500*t,649,-314+520*t*t,930,237-560*t);
   c.strokeStyle='hsla('+(326+26*t)+',87%,'+(31+32*t+9*Math.sin(15*t)+8*Math.cos(4*t))+ '%,.68)';
   c.lineWidth=1.62;c.stroke()
  }
  word('MODE',464,243,156,650,500,'#fff3ef','Georgia,serif');
  word('P R Ê T   À   P O R T E R',454,382,23,583,600,lav,'Arial')
 }
 return bare?c.canvas:tex(c.canvas)
}
