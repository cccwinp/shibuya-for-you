import {canvas,tex,font,fitText} from './util.js';

// One atlas is populated at scene creation. UV margins prevent bleeding at distance.
export class Signs{
 constructor(b,far=false){
  this.far=far;this.shelves=[];
  this.b=b;this.c=canvas(far?1024:2048,far?1024:2048);this.map=tex(this.c.canvas);
  this.mat=b.use(this.map,{alphaTest:.2});this.mat.userData.surface=4;this.data=new Map();
  this.x=0;this.y=0;this.row=0
 }
 label(text,ratio,color='#fff6de',bg='#111c23',kind='bold'){
  const vertical=ratio<.65&&!text.includes('|'),c=this.c,key=[text,color,bg,kind,this.far?(vertical?'v':'h'):ratio.toFixed(1)].join('|');
  if(this.data.has(key))return this.data.get(key);
  let h=this.far?(vertical?215:64):vertical?373:ratio>8?83:ratio>3.3?112:158;
  let w=vertical?(this.far?52:95):Math.max(this.far?65:118,Math.min(this.far?286:870,Math.round(h*ratio)));
  let scale=this.far?.657:.735;w=Math.round(w*scale);h=Math.round(h*scale);
  let shelf=this.shelves.find(r=>r.h===h&&r.x+w+10<=c.canvas.width);
  if(!shelf){
   if(this.y+h+10>c.canvas.height)throw Error('Sign texture is full: '+text+' / '+this.far+' #'+this.data.size);
   shelf={x:0,y:this.y,h};this.shelves.push(shelf);this.y+=h+10
  }
  let x=shelf.x+5,y=shelf.y+5;shelf.x+=w+10;c.save();c.translate(x,y);
  c.beginPath();c.rect(0,0,w,h);c.clip();
  if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h);
   let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0002');g.addColorStop(.78,'#fff1');g.addColorStop(1,'#110f1526');c.fillStyle=g;c.fillRect(0,0,w,h)}
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
  const type=kind==='serif'?'Georgia,"Times New Roman","STSong",serif':'Arial,'+font;
  const weight=kind==='fine'?400:kind==='serif'?600:800;
  if(vertical){
   let chars=[...text],step=h*.88/chars.length;
   c.font=weight+' '+Math.min(step*.81,w*.78)+'px '+font;
   chars.forEach((s,k)=>c.fillText(s,w/2,h*.075+(k+.5)*step));
  }else{
   let lines=text.split('|'),dy=h/lines.length;
   lines.forEach((s,i)=>{
    if('letterSpacing' in c)c.letterSpacing=(kind==='fine'?'.09em':kind==='serif'?'.025em':'.012em');
    fitText(c,s,w*.935,dy*(kind==='fine'?.72:.86),type,weight);
    c.fillText(s,w/2,dy*(i+.535),w*.96)
   });
  }
  if(bg){
   c.fillStyle='rgba(0,0,0,.08)';for(let v=1;v<h;v+=4)c.fillRect(0,v,w,1);
   c.fillStyle='#f2f6df33';c.fillRect(0,0,w,2)
  }
  c.restore();this.map.needsUpdate=true;
  const uv=[(x+.7)/c.canvas.width,1-(y+h-.7)/c.canvas.height,(x+w-.7)/c.canvas.width,1-(y+.7)/c.canvas.height];
  this.data.set(key,uv);return uv
 }
 sign(f,x,y,z,w,h,text,fg,bg,style='bold',frame=true){
  if(frame)this.b.box(f,x,y,z-.124,w+.145,h+.15,.24,'#172028','#52606a');
  this.b.face(f,x,y,z+.032,w,h,'white',this.mat,this.label(text,w/h,fg,bg,style))
 }
}