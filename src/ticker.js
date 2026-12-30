import * as T from 'three';
import {canvas,signInk,font,ease,clamp} from './util.js';
import {cues} from './light.js';
import {probe} from './enamel.js';
import {diode} from './diode.js';

// Each line has its own print roll and time base. All lettering is rasterised
// once per edit. The electronic scan moves on the face, including in reflections.
const formats=[
 ['渋谷駅前    /    SHIBUYA CROSSING    ・    センター街入口', '#ff985c','#fff2d9',1.37],
 ['TOKYO    /    35°39′ N     ・     本と音楽のある場所     ・     渋谷センター街','#70ecff','#e5f6ff',1.61],
 ['道玄坂    ・    DOGENZAKA    /    渋谷駅ハチ公口    ・    SHIBUYA','#ff86a7','#fff1dc',1.48]
];
function roll(line,aspect,custom,address=false){
 const h=128,visible=aspect*h,c=canvas(8,h,true);
 let style='700 '+(address?108:custom?93:83)+'px '+font;
 if(address&&'letterSpacing' in c)c.letterSpacing='7px';
 c.font=style;
 const length=c.measureText(line).width;
 if(address&&length>visible*.89){
  style='700 '+Math.floor(108*visible*.87/length)+'px '+font;c.font=style
 }else if(custom&&length>visible*.83&&length<visible*1.097){
  style='700 '+Math.floor(91*visible*.83/length)+'px '+font;c.font=style
 }
 const advance=Math.ceil(c.measureText(line).width),fixed=address||custom&&advance<visible*.86;
 const period=fixed?visible:Math.max(visible,advance+h*2.36);
 const scale=Math.min(1,4096/period);
 c.canvas.width=Math.round(period*scale);c.canvas.height=h;
 c.scale(scale,1);c.fillStyle='#000';c.fillRect(0,0,period,h);
 if(address&&'letterSpacing' in c)c.letterSpacing='7px';
 c.font=style;c.textBaseline='middle';c.textAlign='center';
 c.fillStyle='#ff0000';c.fillText(line,period/2,h*.539);
 c.fillStyle='#00ff00';
 if(address){
  // Transit-style end rules on the same glass, clear of the swipe edge.
  const room=(period-advance)*.5;
  if(room>h*.51)for(const s of [-1,1]){
   const edge=period*.5+s*(advance*.5+.19*room);
   c.fillRect(edge,64,s*.59*room,2.7);
   c.fillRect(edge,58,s*4,14)
  }
 }else if(fixed){
  for(const d of [-1,1])for(let k=0;k<3;k++){
   const w=(period-advance)*.082;
   c.fillRect(period*.5+d*(advance*.5+(period-advance)*(.158+.104*k))-w*.5,62-k*5,w,6+k*10)
  }
 }else{
  for(let i=-1;i<=1;i++)c.fillRect(h*(.48+i*.078),h*(.434-.066*i),6,h*(.14+.132*i))
 }
 const texture=signInk(c,true);texture.wrapS=T.RepeatWrapping;
 // Distance to the last printed glyph, plus a small right margin.
 const stop=Math.max(0,(advance+(period-advance)*.5+h*.836-visible)/period);
 return {texture,span:visible/period,fixed,stop}
}

// A long greeting gets one clean pass before the umbrella. Pause with
// its punctuation inside the rim. Resume the usual loop during the show.
export function finishLine(age,seconds,line,pace,motion=true){
 const {span,stop}=line;
 if(age>seconds+1.34)return stop+(age-seconds-1.34)*pace;
 if(!motion){
  const pages=Math.max(1,Math.ceil(stop/(span*.755)));
  return stop*Math.min(pages,Math.floor(clamp(age/seconds)*(pages+1)))/pages
 }
 const edge=.123,s=clamp((age-.5)/Math.max(.45,seconds-1.17));
 const travel=s<edge?s*s/(2*edge):s>1-edge?1-edge-(1-s)*(1-s)/(2*edge):s-edge*.5;
 return stop*travel/(1-edge)
}
const fragmentShader=`
 varying vec2 board;
 uniform sampler2D service,letter;
 uniform vec2 serviceUV,letterUV;
 uniform vec3 accent,ink;
 uniform float reveal,drive;
 uniform vec2 panels;
 ${diode}
 void main(){
  vec2 uv=reconstruct(board);
  vec2 a=texture2D(service,vec2(uv.x*serviceUV.x+serviceUV.y,uv.y)).rg;
  float rollX=uv.x*letterUV.x+letterUV.y;
  vec2 b=texture2D(letter,vec2(rollX,uv.y)).rg;
  // During the entrance the leading edge of the name replaces the
  // service line. Don't wrap the tail on the opposite side just yet.
  float curtain=smoothstep(-.074,.074,reveal*1.18-(letterUV.y<0.?1.-uv.x:uv.x)-.09);
  if(rollX<.02)curtain*=smoothstep(-.061,.02,rollX);
  vec2 unit=mix(a,b,curtain);
  float pulse=fract(uv.x*.78-boardClock*.185);
  vec3 bright=mix(ink,accent,.21+.15*cos(uv.x*4.-boardClock));
  vec3 image=(bright*unit.x+accent*unit.y)*(1.02+.22*exp(-15.*pulse));
  float width=fwidth(uv.y)*pitchPx;
  float rail=(1.-smoothstep(.007-.5*width,.024+.5*width,abs(uv.y-.124)))*min(1.,.056/max(.001,width));
  image+=accent*(.009+.071*rail*(.36+.64*exp(-pulse*4.)));
  gl_FragColor=vec4(vision(image,accent*.103,board),0.);
  #include <colorspace_fragment>
 }`;

export class Tickers{
 constructor(messages=[]){this.names=messages;this.rows=[];this.motion=!matchMedia('(prefers-reduced-motion:reduce)').matches}
 mount(b,f,id,r,theta,y,h,w){
  const [line,hot,ivory,pace]=formats[id],aspect=w/h;
  const stock=roll(line,aspect,false),wrap=x=>({value:x});
  const m=b.shader({uniforms:{
   pitchPx:cues.pitchPx,flare:cues.flare,facadeMap:probe,
   metres:wrap(new T.Vector2(w,h)),panels:wrap(new T.Vector2(Math.round(w/.42),4)),
   azimuth:wrap(new T.Vector3(Math.sin(f.yaw),Math.cos(f.yaw),theta)),
   service:wrap(stock.texture),letter:wrap(stock.texture),serviceUV:wrap(new T.Vector2(stock.span,0)),
   letterUV:wrap(new T.Vector2(stock.span,0)),drive:wrap(1),boardClock:wrap(0),
   reveal:wrap(0),ink:wrap(new T.Color(ivory)),accent:wrap(new T.Color(hot))
  },vertexShader:`varying vec2 board;
   varying vec3 wallPoint;
   void main(){board=uv;wallPoint=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader});
  m.userData.ticker=id;
  const entry={site:{pos:f.p(0,y,r),yaw:f.yaw,w,h},m,stock,aspect,pace,id};
  this.rows[id]=entry;this.change(entry);
  return m
 }
 panel(b,f,id,x,y,z,w,h){
  b.box(f,x,y,z-.079,w+.13,h+.13,.133,'#151c2c');
  b.face(f,x,y,z,w,h,'white',this.mount(b,f.at(x,z),id,0,0,y,h,w))
 }
 arc(b,f,id,r,angle,y,h){
  b.arc(f,r-.041,angle+.008,y,h+.122,'#151c2c',undefined,undefined,64);
  b.arc(f,r,angle,y,h,'white',this.mount(b,f,id,r,angle,y,h,r*angle),undefined,64)
 }
 change(row){
  const lead=row.id===1?this.names[0]?.trim()||'':'';
  const label=this.names[row.id]?.trim()||lead;
  if(row.id===1&&row.lead!==lead){
   row.lead=lead;row.intro?.texture.dispose();
   row.intro=lead?roll(lead,row.aspect,true,true):null;
   const u=row.m.uniforms;
   row.normal??=[u.ink.value,u.accent.value];
   row.warm??=[new T.Color('#fff1d3'),new T.Color('#ffb45f')]
  }
  if(row.label===label)return;
  row.label=label;row.start=null;row.custom?.texture.dispose();
  row.custom=label?roll(label,row.aspect,true):null;
  row.m.uniforms.letter.value=(row.custom||row.stock).texture
 }
 set(messages){this.names=messages;for(const row of this.rows)this.change(row)}
 reset(){for(const row of this.rows){row.start=null;row.window=0}}
 update(t,selected=-1,litRibbons=0,showTime=null,addressAge=-1,remaining=0){
  for(const row of this.rows){
   const {id,m,stock,custom,aspect,pace}=row,u=m.uniforms;
   const show=showTime!==null;
   const lit=id===selected||id<litRibbons||(show&&showTime>[-1.28,1.2,4.18][id]);
   if(lit&&custom&&row.start==null){
    row.start=t;
    row.window=id===1&&litRibbons>1?remaining:0
   }
   const age=row.start==null?-1:Math.max(0,t-row.start);
   const speed=this.motion?1:.43;
   u.reveal.value=row.start==null?0:ease(age/(id===0?.316:.563));
   u.boardClock.value=t;
   u.serviceUV.value.y=(t*speed*pace*stock.span/aspect+.156*id)%1;
   if(custom){
    // Short names hold in the centre between passes. A long sentence
    // starts at the left and loops without a blank screen or a jump cut.
    const k=(age*speed+.35)%6.9;
    // Set the short name in motion on its first appearance, then hold.
    const enter=this.motion&&id===0?1.-ease((age-.055)/1.178):0;
    const shift=custom.fixed?(this.motion?ease((k-4.72)/2.18):0)-enter*.76:
     row.window>0?finishLine(age,row.window,custom,speed*pace*custom.span/aspect,this.motion):
      (Math.max(0,age-1.12)*speed*pace/aspect-enter*.686)*custom.span;
    u.letterUV.value.set(custom.span,shift%1)
   }
   if(id===1&&row.normal){
    // The near fascia picks up just the name before the sentence. No new
    // overlay, tracking target, or second line of text floating in space.
    const name=row.intro;
    const reading=name&&addressAge>=0&&row.start==null;
    const passing=name&&showTime===null&&addressAge>=0&&age>=0&&age<.64;
    [u.ink.value,u.accent.value]=reading?row.warm:row.normal;
    u.service.value=passing?name.texture:stock.texture;
    if(passing)u.serviceUV.value.set(1,0);else u.serviceUV.value.x=stock.span;
    u.letter.value=reading?name.texture:(custom||stock).texture;
    if(reading){
     u.reveal.value=ease(addressAge/(this.motion?.38:.17));
     u.letterUV.value.set(1,this.motion?-.27*(1.-ease(addressAge/.59)):0)
    }
   }
   u.drive.value=(id===selected?1.14:row.start==null?.83:1.056)*(1.-.9*clamp(cues.quiet.value))
  }
 }
}
