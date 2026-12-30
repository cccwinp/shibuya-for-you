import {Explore} from './explore.js';
import {freeTime,stopTime,rainTravel,streetTravel} from './suspended.js';
import {$,ease,clamp,download,canvas,fitText} from './util.js';
import {Afterglow} from './afterglow.js';
import {Hanabi} from './hanabi.js';
import {Score,BREATH,DURATION} from './score.js';
import {guidebook} from './guidebook.js';
import {studio} from './studio.js';
import {direct,opening} from './director.js';
import {enableTilt,Reprise} from './gaze.js';
import {cycle,interval} from './walkers.js';

const START=37.893,FOLLOW_DELAY=.792,GIFT_DISTANCE=9.857;
function fade(id){
 const classes=$(id).classList;
 if(!classes.contains('fade'))classes.add('fade')
}
export class Concert{
 constructor(scene,small,panels,player,data,lens,bank){
  Object.assign(this,{data,panels,player,lens,small,world:START,state:'entry',t:0,elapsed:0,enabled:true});
  this.sound=new Score(bank);
  this.pyro=new Hanabi(scene,small,this.sound);this.roll=new Reprise(this,scene);
  this.explore=new Explore(this,scene);
  this.tilt=enableTilt(player);
  this.reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  // Reuse the opaque window and fascia batches. The detailed street mesh
  // (benches, kerbs and railings) is never ray-tested on a sky tap.
  const facades=[];
  scene.traverse(o=>{if(o.isMesh&&o.material?.userData.surface>0)facades.push(o)});
  this.sky=new Afterglow(this.pyro,player,facades,small,this.reduced,on=>{
   const b=$('cruise');b.setAttribute('aria-pressed',String(on));
   b.title=on?'停止巡航（V）':'巡航看烟花（V）';
   b.querySelector('span').textContent=on?'巡航':'自由'
  });
  this.player.hold(true);this.panels.outside(0);freeTime(this.world);
  if(!bank.song)$('phones').textContent='点击进入';
  const touchHint=()=>{
   if(this.state!=='run')return;
   document.body.classList.add('hud');
   clearTimeout(this.hideTimer);this.hideTimer=setTimeout(()=>document.body.classList.remove('hud'),1811)
  };
  $('enterStreet').onclick=()=>this.street();
  $('lights').onclick=()=>this.play();
  $('walk').onclick=()=>this.street();
  $('listen').onclick=()=>{
   const m=!this.sound.muted;
   if(!m)this.sound.enable();this.sound.setMute(m);
   $('listen').classList.toggle('silent',m);$('listen').setAttribute('aria-pressed',String(!m));
   $('listen').title=m?'开启声音':'静音';$('listen').setAttribute('aria-label',$('listen').title)
  };
  $('cancelShow').onclick=()=>this.street();
  $('salute').onclick=()=>this.salute();
  $('cruise').onclick=()=>{
   if(this.state!=='after')return;
   this.tilt?.off();this.sky.mode()
  };
  $('savePrint').onclick=()=>this.save();
  const hooks=player.hooks;
  hooks.start=touchHint;
  hooks.reset=()=>{this.sky.steering();this.sky.pending=null;if(this.onFoot){this.stop();this.explore.release();this.awaitGreen=true}};
  hooks.pan=()=>{
   if(this.state==='after'){this.sky.steering();this.sky.pending=null;return}
   if(!this.onFoot)return;
   this.explore.release(true);this.pauseFlow()
  };
  hooks.waitAtCurb=()=>{
   if(!this.onFoot)return false;
   const signal=interval(this.world);
   return !signal.walk||signal.p<.6
  };
  hooks.peek=(dyaw,dpitch,mouse,x,y)=>{
   if(this.state!=='run'||this.t<0)return;
   this.peekYaw=clamp(this.peekYaw+(mouse?dyaw/.88:x/player.layout.height),-.244,.244);
   this.peekPitch=clamp(this.peekPitch+(mouse?dpitch/.88:y/player.layout.height),-.131,.131)
  };
  hooks.cleanTap=(x,y)=>{
   if(this.state!=='after')return false;
   const sky=this.sky.tap(x,y,$('city').getBoundingClientRect());
   if(!sky)this.sky.pending=null;
   return sky
  };
  hooks.tap=(x,y,mouse)=>{
   if(this.onFoot)this.explore.hit(x,y,mouse);
   else if(this.state==='after'){
    if(!this.roll.select(x,y))this.sky.tap(x,y,$('city').getBoundingClientRect());
    else this.sky.pending=null
   }
   else if(this.state==='inspect')this.roll.close()
  };
  addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||$('about').open||!$('manual').hidden||e.repeat||this.state==='edit')return;
   if(e.target.closest?.('input,textarea,[contenteditable=true]'))return;
   if(e.code==='KeyM'&&['street','overture','run','after','inspect'].includes(this.state)){$('listen').click();return}
   if(this.state==='after'){
    if(e.code==='KeyF'){this.salute();return}
    if(e.code==='KeyV'){$('cruise').click();return}
   }
   if(this.state==='entry'&&(e.code==='Enter'||e.code==='Space')&&!e.target.closest?.('button')){
    e.preventDefault();this.street();return
   }
   if(this.onFoot&&e.code==='Escape'&&(this.state==='street'||this.explore.active)){
    if(this.explore.active)this.explore.close();else{this.stop();this.awaitGreen=false}
    return
   }
   if(this.state==='inspect'){
    if(e.code==='ArrowLeft'||e.code==='ArrowRight')this.roll.step(e.code==='ArrowLeft'?-1:1);
    if(e.code==='Escape')this.roll.close();return
   }
   if(e.code==='Space'&&!e.target.closest?.('input,textarea,button')){
    e.preventDefault();if(this.state==='street'||this.state==='after')this.play();else touchHint()
   }
   if(e.code==='Escape'&&(this.state==='run'||this.state==='overture'))this.street();
   if(e.code==='Tab'&&this.state==='run')touchHint()
  });

  if(!data.portable)studio(this);
  if(data.demo)this.guide=guidebook(this);
  this.stateUI()
 }
 salute(){
  if(this.state!=='after'||!this.sky.salute())return;
  $('salute').classList.add('rising');
  fade('hintAfter')
 }
 resize(w,h,options){this.pyro.resize(w,h,options)}
 get onFoot(){return this.state==='street'||this.state==='overture'}
 get browsing(){return this.player.zoomed||this.explore.active||$('about').open||!$('qualities').hidden||!$('mousePrefs').hidden}
 stateUI(){
  // A running pointer gesture must keep its original DOM state when
  // the first name appears, including a touch on the walking stick.
  const s=this.onFoot?'street':this.state,b=document.body;b.dataset.state=s;
  $('gate').hidden=s!=='entry';$('guide').hidden=s!=='street'&&s!=='after';
  $('savePrint').hidden=s!=='after'||!this.moment;
  $('cruise').hidden=$('salute').hidden=$('walk').hidden=$('lights').hidden=s!=='after';
  if(s!=='after')$('salute').classList.remove('rising');
  $('how').hidden=s!=='entry'||!this.guide;
  $('editor').hidden=s!=='edit';$('inspect').hidden=s!=='inspect';
  $('cancelShow').hidden=s!=='run';
  $('edit').hidden=!['entry','street','after'].includes(s)||this.data.portable;
  this.explore.control.hidden=s!=='street'||!this.explore.active;
  $('lights').disabled=!this.enabled;
  $('listen').hidden=!['street','after','run'].includes(s);
  $('stick').style.visibility=['entry','street','after'].includes(s)?'':'hidden';
  $('city').tabIndex=s==='entry'?-1:0;
  if(s==='entry'||s==='run'||s==='edit'||s==='inspect')b.classList.remove('clean');
  if(s==='run')b.classList.remove('hud')
 }
 street(){
  this.guide?.close();this.tilt?.off();
  this.explore.release();this.panels.letters.reset();this.panels.gift.reset();
  this.state='street';this.elapsed=0;this.world=START;this.lastLook=-8;
  this.auto=false;this.awaitGreen=true;this.armed=false;
  this.panels.outside(0);this.sky.reset();this.pyro.clear();freeTime(this.world);
  const u=this.lens.film.uniforms;
  u.blind.value=u.dream.value=u.soften.value=0;u.focusM.value=24;u.exposure.value=1;
  this.player.resume();this.player.reset(1);this.stateUI();$('city').focus({preventScroll:true});
  $('guide').classList.remove('fade');$('hintAfter').classList.remove('fade');
  this.sound.enable();this.sound.street()
 }
 previewGreeting(){
  // The editor skips the wait, not the last footsteps. Seek along the
  // same crossing before rendering so the crowd and umbrella stay in time.
  const p=this.player,hz=30;
  this.elapsed=Math.floor((cycle-interval(START).p+FOLLOW_DELAY)*hz)/hz;
  for(let i=0;i<hz*6&&Math.hypot(p.x,p.z)>=GIFT_DISTANCE;i++){
   this.elapsed+=1/hz;
   p.glide(1/hz,this.elapsed)
  }
  this.world=START+this.elapsed;freeTime(this.world);
  this.panels.outside(this.elapsed);this.play(true)
 }
 play(travel=false){
  if(!this.enabled||['run','overture','edit'].includes(this.state))return;
  this.moment=null;this.sky.reset();this.pyro.clear();
  const p=this.player;
  if(this.state==='entry'||this.state==='after'){
   this.panels.letters.reset();this.panels.gift.reset();
   p.resume();p.reset(1,[-.613,3.082,.31,.197]);this.world=START+13.902;
   this.elapsed=13.902;
   this.panels.outside(13.902)
  }
  this.explore.release(true);this.auto=this.awaitGreen=false;
  const gift=this.panels.gift;
  if(!gift.active&&!p.zoomed){this.beginFilm();return}
  // After leaving a close-up by dragging, allow the street lens to
  // reopen even if the sender left every line of the dedication empty.
  if(gift.active){
   this.panels.letters.reset();gift.begin(this.elapsed);
   this.sound.enable();if(this.state!=='street')this.sound.street();
   this.sound.recognition();this.auto=travel&&!this.reduced
  }
  this.state='overture';this.stateUI();fade('guide')
 }
 beginFilm(){
  const p=this.player;
  this.tilt?.off();this.auto=false;this.explore.release(true);
  this.origin=p.framing;this.baseRain=this.world;
  this.stepLift=this.state==='overture'?(this.stepLift||0):0;
  this.side=opening(this.panels.sites,this.origin);
  this.panels.route(this.side);
  $('qualities').hidden=true;$('quality').setAttribute('aria-expanded','false');
  this.peekYaw=0;this.peekPitch=0;
  p.hold(true);this.t=-BREATH;this.state='run';
  this.sound.enable();this.sound.performance(this.data);
  this.stateUI();fade('guide');$('city').focus({preventScroll:true})
 }
 join(){
  if(this.state!=='street'||this.auto||this.explore.active)return;
  this.walkAt=0;this.auto=true;this.awaitGreen=false;this.resumeAt=0;
  this.player.clear();fade('guide')
 }
 pauseFlow(){
  // Looking around can pause an assisted walk. Moving independently always
  // takes control back and cancels that walk, even between two adverts.
  if(this.state==='overture')this.auto=false;
  else if(this.auto)this.resumeAt=this.elapsed+2.45;
  this.lastLook=this.elapsed
 }
 stop(){
  this.auto=false;this.resumeAt=0;
  this.lastLook=this.elapsed
 }
 cross(dt,moving){
  const p=this.player,read=this.explore,u=this.lens.film.uniforms;
  this.elapsed+=dt;this.world+=dt;
  const t=this.elapsed,r=Math.hypot(p.x,p.z);
  if(p.walking||moving&&!p.looking){
   this.stop();read.release(true);
   this.awaitGreen=p.z>13.74&&Math.abs(p.x)<6.29
  }
  if(p.looking||moving)this.lastLook=t;
  freeTime(this.world);
  const signal=interval(this.world);
  const ready=signal.walk&&signal.p>FOLLOW_DELAY&&signal.p<19.5;
  const held=p.engaged||this.browsing;
  // The first row starts ahead of the observer. Browsing never times out.
  // When the visitor is still at the curb, join the crossing on green.
  if(this.awaitGreen&&p.z>13.74&&Math.abs(p.x)<6.29&&ready&&!held&&t-this.lastLook>1.44)this.join();
  if(this.auto&&!this.walkAt&&(ready||r<11.708))this.walkAt=t;
  const go=this.auto&&!!this.walkAt&&!held&&t>=this.resumeAt;
  if(go)p.glide(dt,t);
  if(t>3.9||moving||this.auto)fade('guide');
  u.focusM.value=16+14*ease((t-3.56)/2.78);u.clock.value=t;
  if(read.active)read.inspect(dt);
  this.sound.orient(p.camera.rotation.y,undefined,p.x,p.z);
  const dist=Math.hypot(p.x,p.z);
  this.panels.outside(t,read.active?.preview?read.active.id:-1);
  if(dist>10.35)this.armed=true;
  if(!read.active&&this.armed&&(go||p.walking||moving&&!p.looking)){
   const inside=this.panels.gift.active?(go?GIFT_DISTANCE:7.18):3.177;
   if(dist<inside){this.play(go);return true}
  }
  return go||!!moving||!!read.active
 }
 overture(dt,moving){
  const p=this.player,read=this.explore;
  this.world+=dt;this.elapsed+=dt;
  freeTime(this.world);
  this.panels.outside(this.elapsed);
  const gift=this.panels.gift,left=gift.active?gift.duration-gift.age:0;
  // This cue belongs to the façades. A hand on the controls supersedes
  // the assisted footsteps, without clearing the key or pointer itself.
  if(p.engaged||moving)this.auto=false;
  if(p.walking||moving)read.release(true);
  // Rise slightly on the last assisted step, in time with the approaching
  // rim. A visitor steering by hand keeps their own height and heading.
  this.stepLift=0;
  if(this.auto){
   p.glide(dt,this.elapsed,left);
   this.stepLift=.025*ease((1.52-left)/1.32);
   p.camera.position.y+=this.stepLift
  }
  const u=this.lens.film.uniforms;
  u.clock.value=this.elapsed;u.focusM.value=30;
  if(read.active)read.inspect(dt);
  this.sound.orient(p.camera.rotation.y,undefined,p.x,p.z);
  if(left<=0&&!this.browsing)this.beginFilm();
  return true
 }
 update(dt,moving){
  dt=Math.max(0,dt);
  const s=this.state,p=this.player,u=this.lens.film.uniforms;
  if(s==='entry'){
   u.focusM.value=27;u.clock.value=.01;this.panels.outside(0);return false
  }
  if(s==='street')return this.cross(dt,moving);
  if(s==='overture')return this.overture(dt,moving);
  if(s==='edit')return false;
  if(s==='inspect'){this.sky.tick(dt,true);this.roll.update(dt);return true}
  if(s==='run'){
   this.t=Math.max(this.t,this.sound.time(this.t+dt));
   const t=this.t;
   // Integrate the braking motion analytically so the rain, signals and
   // walk cycles reach the same hold on a low frame rate phone.
   stopTime(t,this.origin,this.baseRain,this.reduced);
   this.world=this.baseRain+streetTravel(t)-rainTravel(-BREATH);
   u.clock.value=t+14;
   let pose=direct(t,this.origin,this.panels.sites,u,this.reduced,this.side,this.stepLift);
   if(!p.looking){this.peekYaw*=Math.exp(-3.316*dt);this.peekPitch*=Math.exp(-3.316*dt)}
   const drift=pose[4]*Math.PI/180*(1.-ease((t-43.933)/1.044));
   pose[2]+=this.peekYaw*drift;pose[3]+=this.peekPitch*drift;
   p.frame(pose,ease(t/1.84),ease((t-37.78)/7.22));
   this.panels.cue(t);this.pyro.update(t);
   if(t>=DURATION){
    this.fallOffset=this.baseRain+rainTravel(t)-rainTravel(-BREATH)-this.world;
    this.state='after';p.locate(0);p.resume();this.sky.enter(t);this.sound.finish();this.stateUI();u.focusM.value=29;
    $('hintAfter').classList.remove('fade')
   }
   return true
  }
  this.world+=dt;this.t+=dt;freeTime(this.world+(this.fallOffset||0));
  u.clock.value=this.t+14;this.panels.cue(this.t);
  if(this.tilt?.on)this.sky.steering();
  this.sky.tick(dt);
  if(this.sky.time-this.sky.fanAt>=2.65&&$('salute').classList.contains('rising'))$('salute').classList.remove('rising');
  if(this.t>52.448||moving)fade('hintAfter');
  return !!this.sky.returning||this.sky.cruise
 }
 capture(screen){
  if(this.t<37.772||this.state!=='run'||this.moment)return;
  const w=screen.width,h=screen.height,c=canvas(w,h);c.drawImage(screen,0,0);
  this.moment=c.canvas;this.when=new Date()
 }
 save(){
  if(!this.moment)return;
  const a=this.moment,w=Math.max(1584,a.width),border=Math.round(w*.025),iw=w-2*border,h=Math.round(a.height*iw/a.width);
  const c=canvas(w,h+Math.round(w*.116)+border),P=c.canvas;
  c.fillStyle='#f3f0e9';c.fillRect(0,0,w,P.height);c.drawImage(a,border,border,iw,h);
  const date=new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit'}).format(this.when).replace(/-/g,'  /  ');
  const y=h+border+.044*w;
  c.fillStyle='#181f22';c.textBaseline='middle';c.textAlign='left';
  const [name,message]=this.data.messages??[];
  const note=this.data.note?.trim()||(!this.data.demo&&(message?.trim()||name?.trim()))||'渋谷駅前';
  fitText(c,note,w*.655,w*.024,'"Hiragino Mincho ProN","Songti SC","SimSun",serif',500);
  c.fillText(note,border,y,w*.667);
  c.textAlign='right';c.font='500 '+w*.016+'px Arial';c.fillText(date,w-border,y);
  c.fillStyle='#545a5e';c.textAlign='left';c.font='500 '+w*.009+'px Arial';c.fillText('S H I B U Y A      /      T O K Y O',border,y+w*.039);
  c.textAlign='right';c.font=w*.0083+'px Arial';
  c.fillText('PLATEAU / MLIT Japan     © OpenStreetMap contributors     花火  吮指原味小p',w-border,y+w*.039);
  P.toBlob(blob=>{if(blob)download(blob,'渋谷-'+date.replace(/  \/  /g,'-')+'.jpg')},'image/jpeg',.964)
 }
}
