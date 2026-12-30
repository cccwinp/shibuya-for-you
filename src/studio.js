import {$,download,canvas} from './util.js';
import {copyFor} from './dedication.js';
import {prepareAlbum} from './display.js';

// Take the two static segments before startup mutates the DOM. Replacing the
// sole JSON payload on export never carries an old image, name or track.
let head='',tail='';
// A recipient never exports. Avoid duplicating the whole page in memory
// on a phone, while still supporting portable pages from the editor.
if(SHOW&&!$('slides').textContent.includes('"portable":true')){
 const src=document.documentElement.outerHTML;
 const marker=$('slides').textContent;
 const start=src.indexOf(marker,src.indexOf('id="slides"'));
 if(start<0)throw Error('Album boundary unavailable');
 head='<!doctype html>\n'+src.slice(0,start)
  .replace(/<title>[^<]*<\/title>/,'<title>涩谷烟火 · Shibuya for You</title>')
  .replace(/<meta name="description"[^>]*>/,'<meta name="description" content="雨夜的涩谷街头，有一场为你准备的烟花。">');
 tail=src.slice(start+marker.length).replace(/(<script[^>]+id="guideFrames"[^>]*>)[^<]*(<\/script>)/,'$1null$2')
}
export function packGift(draft){
 const {demo,sample,...personal}=draft;
 const json=JSON.stringify({...personal,portable:true}).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 // A short album uses only the house prints. The travel photographs are
 // not part of the recipient's file, including the compact export.
 const end=personal.items.length<14?tail.replace(/"commercials":\[[^\]]*\]/,'"commercials":[]'):tail;
 return new Blob([personal.items.length<14?head.replace(/<p>街头旅行广告[^\n]+<\/p>/,''):head,json,end],{type:'text/html;charset=utf-8'})
}
function localAudio(file){
 return new Promise((ok,fail)=>{
  const reader=new FileReader();
  reader.onerror=()=>fail(new Error('音频读取失败'));
  reader.onload=()=>{
   const row=reader.result;
   const player=new Audio();
   const timer=setTimeout(()=>{player.removeAttribute('src');fail(new Error('音频无法解码，请换成 MP3'))},9200);
   player.onloadedmetadata=()=>{
    clearTimeout(timer);
    if(!Number.isFinite(player.duration)||player.duration<.22){fail(new Error('音频时长无效'));return}
    ok({audio:row,duration:player.duration})
   };
   player.onerror=()=>{clearTimeout(timer);fail(new Error('这个浏览器无法播放该音频，请选 MP3'))};
   player.src=row;player.preload='metadata'
  };
  reader.readAsDataURL(file)
 })
}
async function jpeg(file){
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.decoding='async';img.src=url;
  await img.decode();
  let s=Math.min(1,1480/Math.max(img.naturalWidth,img.naturalHeight));
  const c=canvas(Math.max(1,Math.round(img.naturalWidth*s)),Math.max(1,Math.round(img.naturalHeight*s)));
  c.fillStyle='#171b26';c.fillRect(0,0,c.canvas.width,c.canvas.height);
  c.imageSmoothingQuality='high';c.drawImage(img,0,0,c.canvas.width,c.canvas.height);
  const src=c.canvas.toDataURL('image/jpeg',.921);
  if(src.length<24)throw new Error('无法读取这张照片');return src
 }finally{URL.revokeObjectURL(url)}
}
// Re-encode only the outgoing copy, one at a time. The working album and
// its framing stay untouched. The last, longest-held picture gets more pixels.
async function forSharing(src,final){
 const img=new Image();img.src=src;
 await img.decode();
 const k=Math.min(1,(final?1440:1160)/Math.max(img.naturalWidth,img.naturalHeight));
 const c=canvas(Math.max(1,Math.round(k*img.naturalWidth)),Math.max(1,Math.round(k*img.naturalHeight)));
 try{
  c.imageSmoothingQuality='high';c.drawImage(img,0,0,c.canvas.width,c.canvas.height);
  const blob=await new Promise(ok=>c.canvas.toBlob(ok,'image/webp',final?.9:.846));
  if(!blob||blob.type!=='image/webp'||blob.size<128||blob.size*4/3+32>=src.length)return src;
  return await new Promise((ok,fail)=>{
   const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;
   reader.readAsDataURL(blob)
  })
 }finally{c.canvas.width=c.canvas.height=1}
}
export function studio(show){
 const defaults={...show.data,items:show.data.items.slice(),focus:show.data.focus?.slice()};
 const photos=$('pictures'),frames=$('frames'),panel=$('editor');
 const messages=[0,1,2].map(i=>$('sign'+i));
 const status=msg=>{$('feedback').textContent=msg};
 let boardId=-1;
 let data,remember,mode='replace',busy=false;
 function lock(value){
  busy=value;panel.setAttribute('aria-busy',String(value));
  for(let btn of panel.querySelectorAll('button'))btn.disabled=value;
  for(const field of messages)field.disabled=value;
  $('note').disabled=$('cue').disabled=value;
  $('noteOnly').disabled=$('compactExport').disabled=value;
  if(!value){
   refreshPreview();
   $('more').disabled=data.items.length>=16;
   for(let b of frames.querySelectorAll('.drop'))b.disabled=data.items.length===1
  }
 }
 function render(){
  frames.replaceChildren();
  const n=data.items.length;
  $('albumTip').textContent=n?(n+' / 16 张　'+(n<14?'其余镜头沿用街头广告。':'')+'点选一张作为压轴。'):'选择 1–16 张照片。留空或不足 14 张时，其余镜头播放街头广告。';
  data.items.forEach((src,i)=>{
   const slot=document.createElement('div'),pick=document.createElement('button'),drop=document.createElement('button');
   const photo=new Image();photo.src=src;photo.alt='照片 '+(i+1);
   pick.className='chooseHero';pick.title='设为压轴';pick.setAttribute('aria-pressed',String(i===data.items.length-1));
   const label=document.createElement('span');label.textContent=i===data.items.length-1?'压轴':String(i+1).padStart(2,'0');
   pick.append(photo,label);
   pick.onclick=()=>{
    if(i!==data.items.length-1){data.items.push(data.items.splice(i,1)[0]);if(data.focus)data.focus.push(data.focus.splice(i,1)[0]);render();status('已设为压轴照片')}
   };
   drop.className='drop';drop.setAttribute('aria-label','移除照片 '+(i+1));drop.textContent='×';drop.disabled=data.items.length===1;
   drop.onclick=()=>{if(data.items.length>1){data.items.splice(i,1);data.focus?.splice(i,1);render();status('')}};
   slot.append(pick,drop);frames.append(slot)
  });
  $('audioInfo').textContent=data.audio?'已选择 · '+Math.floor(data.duration)+' 秒':'';
  $('noAudio').hidden=!data.audio;
  $('cue').max=Math.max(0,(data.duration||0)-.12);
  $('more').disabled=data.items.length>=16
 }
 function open(){
  remember=show.state;
  show.stop();show.explore.release();
  data={...show.data,items:show.data.items.slice(),focus:show.data.focus?.slice()};
  // A fictional display name in the public tour must not travel to a gift.
  if(data.demo){delete data.demo;data.keepFull=true;data.messages=['','','']}
  show.state='edit';show.player.hold(true);show.stateUI();status('');
  messages.forEach((field,i)=>{field.value=data.messages?.[i]||'';field.onfocus=()=>field.select()});
  $('signEdit').open=true;$('noteOnly').checked=!!data.noteOnly;
  $('track').open=false;$('note').value=data.note||'';$('cue').value=data.cue||0;
  $('roll').scrollTop=0;render();lock(false);
  if(boardId>=0){messages[boardId].focus({preventScroll:true});messages[boardId].scrollIntoView({block:'nearest'});boardId=-1}
  else $('signEdit').querySelector('summary').focus({preventScroll:true})
 }
 function close(){
  if(busy)return;
  show.state=remember;show.player.hold(remember==='entry');show.stateUI();$('edit').focus({preventScroll:true})
 }
 function draft(){
  return {...data,noteOnly:$('noteOnly').checked,messages:messages.map(field=>field.value.trim()),note:$('note').value.trim(),cue:data.audio?Math.min(Math.max(0,Number($('cue').value)||0),Math.max(0,data.duration-.12)):0}
 }
 function refreshPreview(){
  const available=!!copyFor(draft()).headline;
  $('quickSign').disabled=busy||!available;
  $('quickSign').textContent=available?'预览换屏瞬间':'填入名字或祝福后可预览'
 }
 for(const field of [...messages,$('note'),$('noteOnly')])field.addEventListener('input',refreshPreview);
 $('edit').onclick=open;$('cancelEdit').onclick=close;
 panel.addEventListener('click',e=>{if(e.target===panel)close()});
 document.addEventListener('keydown',e=>{
  if(show.state!=='edit')return;
  if(e.key==='Escape'){e.stopImmediatePropagation();close()}
  if(e.key==='Tab'){
   const fields=[...panel.querySelectorAll('input,button,summary')].filter(el=>!el.hidden&&!el.disabled&&el.offsetWidth);
   let i=fields.indexOf(document.activeElement);
   if(i===-1||i===0&&e.shiftKey||i===fields.length-1&&!e.shiftKey){
    e.preventDefault();fields[e.shiftKey?fields.length-1:0]?.focus()
   }
  }
 },true);
 $('choose').onclick=()=>{mode='replace';photos.click()};
 $('more').onclick=()=>{mode='more';photos.click()};
 $('resetAlbum').onclick=()=>{data.items=defaults.items.slice();data.keepFull=defaults.keepFull;data.focus=defaults.focus?.slice();render();status('已恢复初始照片')};
 photos.onchange=async()=>{
  const chosen=Array.from(photos.files);photos.value='';
  if(!chosen.length)return;
  const rows=mode==='more'?data.items.slice():[];
  lock(true);
  let read=0,repeated=0,failed=0;
  try{
   for(const [i,file]of chosen.entries()){
    if(rows.length===16)break;
    status('正在处理 '+(i+1)+' / '+chosen.length);
    try{
     const photo=await jpeg(file);
     if(rows.includes(photo)){repeated++;continue}
     rows.push(photo);read++
    }catch{failed++}
   }
   if(read){data.items=rows;data.keepFull=true;delete data.focus;render()}
   const messages=[];
   if(read)messages.push('已选择 '+rows.length+' 张');
   if(repeated)messages.push('已跳过 '+repeated+' 张重复照片');
   if(failed)messages.push(failed+' 张无法读取，请选 JPG 或 PNG');
   if(read+repeated+failed<chosen.length)messages.push('最多 16 张，超出的照片没有加入');
   status(messages.join('　'))
  }finally{lock(false)}
 };
 $('pickAudio').onclick=()=>$('audioFile').click();
 $('noAudio').onclick=()=>{data.audio='';data.duration=0;$('cue').value=0;render();status('已恢复原曲')};
 $('audioFile').onchange=async e=>{
  const f=e.target.files?.[0];e.target.value='';if(!f)return;
  lock(true);status('正在读取音频…');
  try{let out=await localAudio(f);Object.assign(data,out);$('cue').value=0;render();status('已加入配乐')}
  catch(error){status(error.message)}finally{lock(false)}
 };
 async function apply(visit=-1){
  const album=draft();lock(true);status('准备预览…');
  if(!show.sound.muted)show.sound.enable();
  try{
   const reuse=!show.data.demo&&album.items.length===show.data.items.length&&album.items.every((file,i)=>file===show.data.items[i]);
   const cache=new Map([...show.panels.commercials,...show.panels.frames].map(f=>[f.src,{fit:f.fit,ready:f}]));
   const loaded=reuse?show.panels.frames:await prepareAlbum(album.items,show.small,cache);
   await show.sound.custom(album.audio);
   show.panels.gift.set(album);
   show.panels.replace(loaded,album.keepFull,album.focus);show.data=album;
   show.panels.letters.set(show.panels.gift.copy.lines);show.preload?.();
   boardId=visit;
   lock(false);show.street();
   if(visit>=0)show.explore.visit(visit,true);
   if(visit===-2)show.previewGreeting()
  }catch{lock(false);status('预览未能载入，请换一组较小的照片再试')}
 };
 $('try').onclick=()=>apply();
 $('quickSign').onclick=()=>apply(-2);
 for(const btn of panel.querySelectorAll('[data-visit]'))btn.onclick=()=>apply(+btn.dataset.visit);
 $('export').onclick=async()=>{
  if(busy)return;
  const album=draft(),compact=$('compactExport').checked;
  lock(true);
  try{
   let saved=0;
   if(compact){
    const photos=[];
    for(const [i,src] of album.items.entries()){
     status('在本机精简照片　'+(i+1)+' / '+album.items.length);
     const smaller=await forSharing(src,i===album.items.length-1).catch(()=>src);
     photos.push(smaller);saved+=src.length-smaller.length
    }
    album.items=photos
   }
   const page=packGift(album);
   download(page,saved?'涩谷烟火_精简.html':'涩谷烟火.html');
   status('已生成 '+(page.size/1e6).toFixed(1)+' MB 网页'+(saved?'，节省 '+(saved/1e6).toFixed(1)+' MB':compact?'，已保留原图':''))
  }catch{status('生成失败，请减少照片数量或换用较小的音频')}
  finally{lock(false)}
 }
}
