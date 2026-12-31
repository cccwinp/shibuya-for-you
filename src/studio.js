import {$,download,canvas} from './util.js';
import {copyFor} from './dedication.js';
import {prepareAlbum} from './display.js';
import {FULL_ALBUM} from './sequence.js';
import {arrange,slots,panelName} from './layout.js';
import {photoTool} from './photoTool.js';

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
 // Keep the same opening campaigns in the preview and both export sizes.
 return new Blob([head,json,tail],{type:'text/html;charset=utf-8'})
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
  if(src.length<24)throw new Error('无法读取这张照片');
  return {src,w:c.canvas.width,h:c.canvas.height}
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
 const sites=show.panels.sites;
 function orderBy(indices){
  for(const key of ['items','photos','focus'])if(data[key])data[key]=indices.map(i=>data[key][i])
 }
 function sortPhotos(){
  if(!data.photos?.length)return;
  if(data.layout==='manual'){
   const i=data.photos.findIndex(p=>p.order===data.pin);
   if(i>=0)move(i,data.items.length-1);
   return
  }
  orderBy(arrange(data.photos,sites,data.pin,data.layout==='source'))
 }
 function move(i,j){
  const list=data.items.map((_,k)=>k);
  list.splice(j,0,...list.splice(i,1));orderBy(list)
 }
 function setLayout(layout){
  data.layout=layout;sortPhotos();render();
  status(layout==='auto'?'已按屏幕比例安排照片':'已恢复选入顺序'+(data.pin!=null?'，保留指定压轴':''))
 }
 $('fitAuto').onclick=()=>setLayout('auto');
 $('fitSource').onclick=()=>setLayout('source');
 const tune=photoTool((save,i,j,hero,rect)=>{
  if(save){
   data.photos[i]={...data.photos[i],rect:rect||undefined};
   if(i!==j){
    move(i,j);data.layout='manual';data.pin=data.photos.at(-1).order
   }else if(hero)data.pin=data.photos[j].order;
   render();status('已保存调整')
  }
  frames.children[save?j:i]?.querySelector('.tune')?.focus()
 });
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
  const editable=!!(n&&data.photos?.length===n);
  const targets=editable?slots(n,sites):[];
  $('layoutTools').hidden=!editable;
  $('fitAuto').setAttribute('aria-pressed',data.layout==='auto');
  $('fitSource').setAttribute('aria-pressed',data.layout==='source');
  $('layoutHint').textContent=editable?({auto:'比例优先',source:'选入顺序',manual:'手动排序'})[data.layout]+
   (data.pin!=null?' · 已指定压轴，再点可解除':'')+'。点「调整」可换位或取景。':'';
  const placement=n>=FULL_ALBUM?'楼顶亮起后，19 块屏都放照片。':'空位保留街头广告。';
  $('albumTip').textContent=n?n+' / 16 张　'+placement+'点选一张作压轴。':
   '选 1–16 张，自动适配、默认不裁切。压轴推荐 3:4 竖图。满 '+FULL_ALBUM+' 张后，19 块屏都放照片。';
  data.items.forEach((src,i)=>{
   const slot=document.createElement('div'),pick=document.createElement('button'),drop=document.createElement('button');
   const photo=new Image();photo.src=src;photo.alt='照片 '+(i+1);
   const pinned=editable&&data.photos[i].order===data.pin;
   pick.className='chooseHero';pick.title=pinned?'解除指定压轴':'设为压轴';pick.setAttribute('aria-pressed',String(i===data.items.length-1));
   const label=document.createElement('span');label.textContent=i===data.items.length-1?'压轴':String(i+1).padStart(2,'0');
   if(editable&&data.photos[i].rect){
    const {w,h,rect:[x,y,a,b]}=data.photos[i];
    const clip=document.createElement('i'),r=w*a/(h*b);
    clip.style.cssText='position:absolute;overflow:hidden;inset:0;margin:auto;width:min(100%, '+r*100+'cqh);height:min(100%, '+100/r+'cqw)';
    photo.style.cssText='width:'+100/a+'%;height:'+100/b+'%;left:'+(-100*x/a)+'%;top:'+(-100*y/b)+'%';
    clip.append(photo);pick.append(clip)
   }else pick.append(photo);
   pick.append(label);
   pick.onclick=()=>{
    if(editable){data.pin=pinned?undefined:data.photos[i].order;sortPhotos()}else move(i,n-1);
    render();status(pinned?'已解除指定压轴':'已设为压轴照片')
   };
   drop.className='drop';drop.setAttribute('aria-label','移除照片 '+(i+1));drop.textContent='×';drop.disabled=data.items.length===1;
   drop.onclick=()=>{if(data.items.length>1){
    if(data.photos?.[i]?.order===data.pin)delete data.pin;
    data.items.splice(i,1);data.photos?.splice(i,1);data.focus?.splice(i,1);
    sortPhotos();render();status('')
   }};
   slot.append(pick,drop);
   if(editable){
    const edit=document.createElement('button'),tag=document.createElement('small');
    edit.className='tune';edit.textContent='调整';edit.setAttribute('aria-label','调整照片 '+(i+1));
    edit.onclick=()=>tune.open(src,data.photos[i],targets,i);
    tag.className='cueTag';tag.textContent=panelName(targets[i].id)+(data.photos[i].rect?' · 已调整':'');
    slot.append(edit,tag)
   }
   frames.append(slot)
  });
  $('audioInfo').textContent=data.audio?'已选择 · '+Math.floor(data.duration)+' 秒':'';
  $('noAudio').hidden=!data.audio;
  $('cue').max=Math.max(0,(data.duration||0)-.12);
  $('more').disabled=data.items.length>=16
 }
 function open(){
  remember=show.state;
  show.stop();show.explore.release();
  data={...show.data,items:show.data.items.slice(),focus:show.data.focus?.slice(),photos:show.data.photos?.slice()};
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
  if(!$('photoTool').hidden){tune.cancel();return}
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
 $('resetAlbum').onclick=()=>{data.items=defaults.items.slice();data.keepFull=defaults.keepFull;data.focus=defaults.focus?.slice();
  data.photos=defaults.photos?.slice();data.pin=defaults.pin;data.layout=defaults.layout;render();status('已恢复初始照片')};
 photos.onchange=async()=>{
  const chosen=Array.from(photos.files);photos.value='';
  if(!chosen.length)return;
  const rows=mode==='more'?data.items.slice():[];
  const info=rows.length?(data.photos?.slice()||show.panels.frames.map(({texture},order)=>({
   order,w:texture.image.width,h:texture.image.height
  }))):[];
  let order=Math.max(-1,...info.map(p=>p.order))+1;
  lock(true);
  let read=0,repeated=0,failed=0;
  try{
   for(const [i,file]of chosen.entries()){
    if(rows.length===16)break;
    status('正在处理 '+(i+1)+' / '+chosen.length);
    try{
     const {src,w,h}=await jpeg(file);
     if(rows.includes(src)){repeated++;continue}
     rows.push(src);info.push({w,h,order:order++});read++
    }catch{failed++}
   }
   if(read){
    if(mode==='replace'||!data.items.length||!data.layout){data.layout='auto';delete data.pin}
    data.items=rows;data.photos=info;data.keepFull=true;delete data.focus;sortPhotos();render()
   }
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
   const cache=new Map([...show.panels.commercials,...show.panels.frames].map(f=>[f.src,{fit:f.fit,key:f.key,ready:f}]));
   const loaded=await prepareAlbum(album.items,show.small,cache,album.photos);
   await show.sound.custom(album.audio);
   show.panels.gift.set(album);
   show.panels.replace(loaded,album.keepFull,album.focus,album.layout==='auto');show.data=album;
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
