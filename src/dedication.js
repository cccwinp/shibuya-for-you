import {canvas,signInk,font,fitText,ease} from './util.js';

// The first line the visitor discovers and the full-size billboard must
// agree even if the sender only typed a note in the old postcard field.
export function copyFor(data={}){
 const [name,line,sign]=[0,1,2].map(i=>(data.messages?.[i]||'').trim());
 const note=data.noteOnly?'':(data.note||'').trim();
 const headline=line||note||name||sign;
 // In a one-line entry such as “小满，新年快乐”, let the address arrive
 // alone on the ticker. Never rewrite the full greeting or a supplied name.
 let first=name;
 if(!name||(!line&&!note)){
  const address=headline.match(/^([\p{L}\p{N}·]{1,8}?)[，、,！! ]*(?:新年快乐|生日快乐|跨年快乐|元旦快乐|新春快乐|新年好|圣诞快乐|节日快乐|情人节快乐|周年快乐|平安夜快乐)[呀啊啦哟哦噢！!。~～\s\p{P}\p{S}\uFE0F]*$/u);
  if(address&&!/^(?:祝|愿|希望|大家|你|我|我们|你们|所有人|提前)/u.test(address[1]))first=address[1];
 }
 const sub=first&&headline!==first&&!headline.includes(first)?first:'';
 return {name:first,headline,sub,lines:[first,line||note,sign]}
}

// Give long messages another beat. Break on punctuation when possible,
// preserving complete graphemes for emoji or combining marks.
export function linesFor(text){
 const chars=typeof Intl!=='undefined'&&Intl.Segmenter?
  [...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].map(g=>g.segment):Array.from(text);
 const run=[];
 let costs=chars.map(c=>/^[\x00-\x7F]$/.test(c)?.59:1);
 while(chars.length){
  const units=costs.reduce((a,b)=>a+b,0);
  if(units<=9.3){run.push(chars.join(''));break}
  const goal=units/Math.ceil(units/9.3);
  let best=1,bias=1e3,seen=0;
  for(let i=1;i<chars.length;i++){
   seen+=costs[i-1];if(seen>10)break;
   const bad=/^[、。！？；：\.，!?）,.…]$/.test(chars[i]);
   const stop=/^[、。！？；：\.，!?）,.… ]$/.test(chars[i-1]);
   const word=/[a-zA-Z0-9]/.test(chars[i-1])&&/[a-zA-Z0-9]/.test(chars[i]);
   const score=Math.abs(seen-goal)+(bad?5:stop?-2.66:word?2.5:0);
   if(score<bias){best=i;bias=score}
  }
  const row=chars.splice(0,best).join('').trim();
  if(row)run.push(row);costs.splice(0,best)
 }
 return run
}

function plate(lines,name){
 const c=canvas(1536,864,true);
 c.fillStyle='white';c.textAlign='left';c.textBaseline='alphabetic';
 c.font='600 40px Arial';c.fillText('S H I B U Y A    /    N I G H T   W A V E',76,96);
 c.textAlign='right';c.font='800 46px Arial';c.fillText('CITY FM',1460,97);
 c.globalAlpha=.68;c.fillRect(76,131,1384,3);c.globalAlpha=1;
 c.textAlign='center';c.textBaseline='middle';
 if(name){
  fitText(c,name,1240,80,font,600);c.fillText(name,768,216)
 }
 const y=name?488:412,len=lines.length;
 const largest=Math.max(...lines.map(line=>Array.from(line).length));
 let size=Math.min(len===1?265:name?171:187,1326/Math.max(1,largest));
 for(let i=0;i<len;i++){
  fitText(c,lines[i],1360,size,font,700);c.fillText(lines[i],768,y+(i-(len-1)*.5)*Math.min(201,size*1.32))
 }
 return signInk(c)
}

export class Dedication{
 constructor(data){this.pages=[];this.set(data)}
 set(data){
  const copy=copyFor(data),rows=linesFor(copy.headline);
  this.pages.forEach(p=>p.dispose());this.pages=[];this.copy=copy;
  // Two balanced lines are easier to read across the whole intersection.
  for(let i=0;i<rows.length;i+=2)this.pages.push(plate(rows.slice(i,i+2),copy.sub));
  this.duration=5.64+Math.max(0,this.pages.length-1)*2.4;
  this.reset()
 }
 reset(){this.age=-1;this.base=0}
 get active(){return this.pages.length>0}
 begin(time){this.base=time;this.age=0}
 update(time){if(this.age>=0)this.age=Math.max(0,time-this.base)}
 get revealAt(){return this.copy.name?2.78:2.15}
 get addressAge(){return this.copy.name?this.age-1.376:-1}
 get invitation(){return this.active?ease((this.age-.87)/.95):0}
 get litRibbons(){
  // Let the near strip repeat the greeting without pulling the lens to the tower.
  return this.age>this.revealAt+.34?2:this.age>1.065?1:0
 }
 show(u,dim){
  const revealAt=this.revealAt;
  if(!this.active||this.age<revealAt)return;
  const t=this.age-revealAt,i=Math.min(this.pages.length-1,Math.floor(t/2.4));
  const fade=ease((t-2.4*i)/.27)*(i===this.pages.length-1?1.:1.-ease((t-2.4*i-2.21)/.19));
  u.copyPlate.value=this.pages[i];u.ad.value=3;
  u.progress.value=fade;
  u.drive.value=(.57+.512*fade)*(1.-dim*.91)
 }
}
