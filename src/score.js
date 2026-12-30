import {copyFor,linesFor} from './dedication.js';
import {Ambience} from './fireworks/sound.js';
import {SILENCE} from './sequence.js';
import {$,clamp} from './util.js';

// The sound cut is made on the Web Audio clock. No HTML timers are involved.
export const BREATH=1.285;
export const DURATION=45.02;
const decode=async(ctx,b64)=>{
 const str=atob(b64.slice(b64.indexOf(',')+1));
 const bytes=new Uint8Array(str.length);
 for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);
 return ctx.decodeAudioData(bytes.buffer)
};
export async function soundtrack(data){
 const result={};
 try{
  const AC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const ctx=new AC(2,1,44100),bank=JSON.parse($('soundbank').textContent);
  await Promise.all(Object.entries(bank).map(async([k,raw])=>{
   try{result[k]=await decode(ctx,raw)}catch{}
  }));
  if(data.audio){
   try{result.personal=await decode(ctx,data.audio)}catch{}
  }
 }catch{}
 return result
}
function bus(ctx,target,vol=1){
 const v=ctx.createGain();v.gain.value=vol;v.connect(target);return v
}
// A shop on the west side of the crossing. Keep its sound in the street
// when the listener turns. Distances, like the scene, are in metres.
export function shopAt(x,z,yaw){
 const dx=x+27.6,dz=z+5.3,d=Math.hypot(dx,dz);
 const relative=yaw-Math.atan2(dx,dz),front=.5+.5*Math.cos(relative);
 const near=clamp(25/Math.max(1,d),.4,1.56);
 return {pan:.86*Math.sin(relative),gain:.538*near*(.72+.28*front),hz:510+near*(365+710*front)}
}
export class Score extends Ambience{
 constructor(bank){super();this.bank=bank;this.nodes=[];this.live=false;this.epoch=0;this.aim=[];this.instrumental=!!bank.song}
 connect(ctx){
  const master=this.master=ctx.createGain();master.gain.value=this.muted?0:1;master.connect(ctx.destination);
  const limit=this.limit=ctx.createDynamicsCompressor();
  limit.threshold.value=-6;limit.ratio.value=4;limit.attack.value=.003;limit.release.value=.19;limit.knee.value=7;
  limit.connect(master);
  this.output=limit;super.connect(ctx);this.sfxGain.gain.value=.497;this._lastBoomTime=this._lastLaunchTime=-5
 }
 enable(){
  try{
   const AC=window.AudioContext||window.webkitAudioContext;
   if(!this.ctx)this.connect(new AC({latencyHint:'interactive'}));
   if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{});
   this.isPlaying=true;
  }catch{}
 }
 setMute(flag){
  this.muted=flag;
  if(this.master)this.master.gain.setTargetAtTime(flag?0:1,this.ctx.currentTime,.019)
 }
 reset(){
  for(const n of this.nodes){try{n.stop()}catch{}}
  this.nodes=[];this.aim=[];this.shop=null;this.live=false;this.isPlaying=false;
  if(this.ctx){
   this.sfxGain.gain.cancelScheduledValues(this.ctx.currentTime);
   this.sfxGain.gain.setTargetAtTime(.0,this.ctx.currentTime,.012)
  }
 }
 async custom(audio){this.bank.personal=audio?await decode(this.ctx||new OfflineAudioContext(2,1,44100),audio):null}
 layer(which,at,vol,{seek=0,from=0,to=0,repeat=false,angle=null,high=0,low=0,target=this.town,duration=0,rate=1}={}){
  const ctx=this.ctx;if(!ctx||!this.bank[which])return;
  let node=ctx.createBufferSource();node.buffer=this.bank[which];node.playbackRate.value=rate;
  node.loop=repeat;
  if(to){node.loopStart=from;node.loopEnd=to}
  let out=target;
  if(angle!==null&&ctx.createStereoPanner){
   const pan=ctx.createStereoPanner();pan.connect(out);out=pan;
   this.aim.push({angle,knob:pan.pan})
  }
  for(let freq of [high,-low])if(freq){
   const f=ctx.createBiquadFilter();f.type=freq>0?'highpass':'lowpass';f.frequency.value=Math.abs(freq);f.Q.value=.31;f.connect(out);out=f
  }
  let gain=bus(ctx,out,vol);node.connect(gain);
  if(duration>0)node.start(at,seek,duration);else node.start(at,seek);
  this.nodes.push(node);return gain.gain
 }
 street(at=this.ctx?.currentTime||0){
  this.reset();this.isPlaying=true;
  if(!this.ctx)return;
  this.epoch=at;this.live=true;this.recognised=false;
  const filter=this.canopy=this.ctx.createBiquadFilter();
  filter.type='lowpass';filter.Q.value=.2;filter.frequency.value=19700;filter.connect(this.output);
  const g=this.town=bus(this.ctx,filter,.01);g.gain.setValueAtTime(.01,at);g.gain.linearRampToValueAtTime(.999,at+.285);
  this.layer('street',at,10.83,{repeat:true,high:83});
  this.layer('metro',at,1.372,{repeat:true,angle:-.087});
  // Two stores are on opposite ends of the road. Their commercials alternate.
  const advert=this.layer('jingle',at,.346,{seek:.155,repeat:true,high:261,low:5840,angle:1.09});
  if(advert){
   // Leave the doorway audible between two short ads.
   advert.setValueAtTime(.346,at+5.55);
   advert.linearRampToValueAtTime(.169,at+7.22);
   advert.setValueAtTime(.169,at+10.97);
   advert.linearRampToValueAtTime(.32,at+12.37)
  }
  this.layer('jingle',at+.89,.122,{seek:8.234,repeat:true,high:472,low:5010,angle:-.676,rate:.997});
  if(this.bank.shop){
   const ctx=this.ctx,door=bus(ctx,g,1),pan=ctx.createStereoPanner?.();
   if(pan)pan.connect(door);
   const glass=ctx.createBiquadFilter();
   glass.type='lowpass';glass.Q.value=.38;glass.frequency.value=1200;
   glass.connect(pan||door);
   // One much quieter return off the opposite facade, 31 metres farther.
   const delay=ctx.createDelay(.2);delay.delayTime.value=.091;
   const wall=ctx.createStereoPanner?.();
   if(wall){wall.pan.value=.37;wall.connect(door)}
   glass.connect(delay);delay.connect(bus(ctx,wall||door,.143));
   const gain=this.layer('shop',at,.001,{target:glass,repeat:true,seek:2.04,high:91});
   this.shop={knob:pan?.pan,gain,filter:glass.frequency,door:door.gain}
  }
  this.orient(.45,at);
 }
 orient(yaw,at=this.ctx?.currentTime||0,x=-3.674,z=18.44){
  if(!this.live)return;
  if(this.shop){
   const s=this.shop,pose=shopAt(x,z,yaw);
   if(!s.last||Math.abs(pose.pan-s.last.pan)>.002||Math.abs(pose.hz-s.last.hz)>2||Math.abs(pose.gain-s.last.gain)>.001){
    s.knob?.setTargetAtTime(pose.pan,at,.115);
    s.gain.setTargetAtTime(pose.gain,at,.204);
    s.filter.setTargetAtTime(pose.hz,at,.24);s.last=pose
   }
  }
  for(const {angle,knob} of this.aim){
   const value=.776*Math.sin(yaw-angle);
   knob.setTargetAtTime(value,at,.11)
  }
 }
 recognition(at=this.ctx?.currentTime||0){
  if(!this.live||!this.ctx||!this.canopy||!this.town)return;
  this.recognised=true;
  if(this.shop){
   const door=this.shop.door;
   door.setValueAtTime(1,at+.16);door.linearRampToValueAtTime(0,at+2.44)
  }
  const f=this.canopy.frequency,g=this.town.gain;
  f.setValueAtTime(19700,at+.94);f.exponentialRampToValueAtTime(5810,at+2.22);
  g.setValueAtTime(.999,at+1.02);g.linearRampToValueAtTime(.811,at+2.3)
 }
 performance(data,when=this.ctx?.currentTime||0){
  this.live=false;
  this.downbeat=when+BREATH;
  this.tracking=this.ctx?.state==='running';
  this.isPlaying=true;
  if(!this.ctx)return;
  this._lastBoomTime=this._lastLaunchTime=-5;
  if(this.town){
   // Occlude the busy high end first. The city stops at the same time
   // as the canopy crosses the lens. Leave clear air before the piano.
   const cut=this.downbeat+SILENCE,begin=cut-.106;
   const g=this.town.gain;
   g.cancelScheduledValues(begin);g.setValueAtTime(this.recognised?.811:1,begin);
   g.linearRampToValueAtTime(.65,cut-.052);g.linearRampToValueAtTime(0,cut);
   if(this.canopy){
    const f=this.canopy.frequency;
    f.setValueAtTime(this.recognised?5810:19700,cut-.254);f.exponentialRampToValueAtTime(560,cut-.016);
    this.canopy=null
   }
   for(let n of this.nodes)try{n.stop(cut+.016)}catch{}
   this.town=null
  }
  this.sfxGain.gain.setValueAtTime(.79,this.downbeat+27);
  this.canyon();
  const useCustom=data.audio&&this.bank.personal;
  const song=this.layer(useCustom?'personal':'song',this.downbeat,useCustom?.742:1.042,{target:this.output,seek:useCustom?Math.max(0,Number(data.cue)||0):0,duration:DURATION});
  if(song){
   if(!useCustom){
    // A single, quieter reply from the second wall, with the piano tail
    // out of the way before the main rhythm enters. Personal music passes
    // through untouched.
    let target=this.output;
    if(this.ctx.createStereoPanner){
     const pan=this.ctx.createStereoPanner();pan.pan.value=-.318;pan.connect(target);target=pan
    }
    const answer=this.downbeat+2.927;
    const echo=this.layer('song',answer,.529,{target,duration:1.967,high:107,low:6110});
    echo.setValueAtTime(.529,answer+.753);
    echo.linearRampToValueAtTime(0,answer+1.931);
    song.setValueAtTime(1.042,this.downbeat+29.956);
    song.linearRampToValueAtTime(.782,this.downbeat+30.067);
    song.setValueAtTime(.782,this.downbeat+30.343);
    song.linearRampToValueAtTime(.896,this.downbeat+30.647);
    song.setValueAtTime(.896,this.downbeat+38.9)
   }
   song.setValueAtTime(useCustom?.742:1.042,this.downbeat+42);
   song.linearRampToValueAtTime(0,this.downbeat+45)
  }
 }
 // The direct sound is driven by each shell. Add only three distant returns,
 // behind the three fanfares. The last one dies away into the piano decay.
 canyon(){
  if(!this.bank.air)return;
  const room=(delay,seek,span,rate,gain,high,low)=>{
   const at=this.downbeat+delay;
   const env=this.layer('air',at,gain,{seek,rate,high,low,target:this.output,duration:span});
   const end=at+span/rate;
   env.setValueAtTime(0,at);env.linearRampToValueAtTime(gain,at+.073);
   env.setValueAtTime(gain,end-Math.min(.63,span*.3));
   env.linearRampToValueAtTime(0,end-.018)
  };
  room(27.938,.414,2.729,1.127,5.48,126,5360);
  room(29.914,5.56,1.55,1.056,1.68,90,8710);
  room(32.428,7.067,1.896,1.047,.719,51,5920);
  room(34.891,7.04,5.816,.868,.871,41,6240)
 }
 finish(at=this.ctx?.currentTime||0){
  if(!this.ctx)return;
  // After the last piano decay, let the street be heard at a distance again.
  this.sfxGain.gain.setTargetAtTime(.483,at,.18);
  this.town=bus(this.ctx,this.output,0);this.town.gain.setValueAtTime(0,at);
  this.town.gain.linearRampToValueAtTime(.434,at+5);
  this.layer('street',at,8.3,{repeat:true,seek:10.19,low:2830})
 }
 time(fallback){
  if(QA&&window.qa?.pause)return fallback;
  // An autoplay-blocked context must not strand a silent visit. Once
  // playback starts its clock also owns short OS / device interruptions.
  const ctx=this.ctx;
  if(!ctx||ctx.state==='closed')return fallback;
  if(ctx.state==='running')this.tracking=true;
  return this.tracking?ctx.currentTime-this.downbeat:fallback
 }
 pause(flag){
  if(!this.isPlaying||!this.ctx)return;
  if(flag)this.ctx.suspend().catch(()=>{});
  else this.ctx.resume().catch(()=>{})
 }
 // The reference movie runs the identical mix against an offline audio clock.
 async print(tail,cut,directions,fx,data){
  let ctx=new OfflineAudioContext(2,Math.ceil(tail*48000),48000),track=new Score(this.bank);
  track.connect(ctx);track.street(0);
  for(const [time,angle,x,z]of directions)track.orient(angle,time,x,z);
  const title=copyFor(data).headline;
  if(title)track.recognition(Math.max(0,cut-5.64-2.4*Math.max(0,Math.ceil(linesFor(title).length/2)-1)));
  track.performance(data,cut);
  if(tail>track.downbeat+DURATION)track.finish(track.downbeat+DURATION);
  for(const [type,time,x,scale,kind]of fx){
   if(type==='launch')track.launch({x},time);
   else track.boom({x},scale,kind,time)
  }
  const audio=await ctx.startRendering(),pcm=new Int16Array(audio.length*2);
  for(let ch=0;ch<2;ch++){
   const row=audio.getChannelData(ch);
   for(let i=0;i<row.length;i++)pcm[2*i+ch]=Math.round(clamp(row[i],-1,1)*32767)
  }
  return pcm.buffer
 }
}
