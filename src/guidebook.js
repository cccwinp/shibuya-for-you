import {$} from './util.js';

// The guide is carried by the public sample alone. Every image comes from
// that build of the renderer. Marks use the actual 960 × 600 frame space.
export const chapters=[
 ['写名字，换照片','带相片图标的大屏可以换成你的照片。点「换照片」写名字、选照片，点一张作压轴。','本地编辑面板中的名字、祝福和相册'],
 ['等绿灯，跟人群走','站在路边等绿灯，镜头会跟着人群过街。想自己走，可以用方向键或摇杆，拖动环顾。','过街信号灯亮起，伞下的行人开始穿过斑马线'],
 ['走到一半，抬头看','灯带会先滚出名字，接着是祝福。留意那把从眼前经过的伞。','大屏下方的电子灯带亮出示例名字'],
 ['最后，点一下夜空','点天空放一朵，点「放烟花」看齐射。点楼上的照片可以翻看，双击空处回正视角。','夜空中的烟花和可点击回看的楼面照片']
];
// Draw the pointers in SVG so the targets stay legible on small displays.
export function pointers(i){
 const tag=(x,y,title)=>{
  const w=title.length*28+50;
  return '<g transform="translate('+x+' '+y+')"><rect width="'+w+'" height="56" x="'+(-w/2)+'" y="-28" rx="28" fill="#ffedc3" stroke="none"/><text text-anchor="middle" fill="#211d19" stroke="none" y="10" font-size="28" font-weight="700">'+title+'</text></g>'
 };
 const ink=[
  '<rect x="715" y="115" width="185" height="84" rx="8"/><path d="M519 157H715"/><rect x="715" y="290" width="76" height="34" rx="8"/><path d="M520 307H715"/>'+tag(490,157,'填名字和祝福')+tag(490,307,'选一组照片'),
  '<circle cx="746" cy="376" r="23"/><path d="M746 353V177L643 116H530"/><path d="M452 485H642L738 432"/><circle cx="745" cy="428" r="8" fill="#ffedc3"/>'+tag(486,116,'看行人绿灯')+tag(452,485,'跟人群过街'),
  '<ellipse cx="729" cy="199" rx="123" ry="30" transform="rotate(-12 729 199)"/><path d="M670 182L591 84H535"/><path d="M359 247H279L208 175"/><ellipse cx="418" cy="247" rx="59" ry="23" transform="rotate(7 418 247)"/>'+tag(500,84,'这里是祝福')+tag(166,167,'这里是名字'),
  '<circle cx="164" cy="225" r="25"/><circle cx="164" cy="225" r="8" fill="#ffedc3"/><path d="M164 200V142L219 76"/><circle cx="628" cy="406" r="26"/><circle cx="628" cy="406" r="8" fill="#ffedc3"/><path d="M654 406H706L779 315"/>'+tag(217,74,'点天空放烟花')+tag(793,312,'点照片回看')
 ];
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600" style="stroke:#ffedc3;stroke-width:3;fill:none;stroke-linecap:round;stroke-linejoin:round">'+ink[i]+'</svg>'
}
export function guidebook(show){
 const manual=$('manual'),photos=JSON.parse($('guideFrames').textContent);
 if(!photos?.length)return;
 const tabs=$('stepTabs'),trigger=$('how'),first=$('howEdit'),next=$('howNext'),dismiss=$('hideManual');
 const others=Array.from(manual.parentElement.children).filter(o=>o!==manual);
 let index=0,prevFocus=null;
 function page(step){
  index=(step+chapters.length)%chapters.length;
  const [title,body,alt]=chapters[index];
  $('manualTitle').textContent=title;$('instruction').textContent=body;
  $('marks').innerHTML=pointers(index);
  $('guidePhoto').src=photos[index];$('guidePhoto').alt=alt;
  $('stepCount').textContent='0'+(index+1)+'  /  0'+chapters.length;
  next.textContent=index===chapters.length-1?'走进街头':'下一张';
  Array.from(tabs.children).forEach((b,i)=>b.setAttribute('aria-current',String(i===index)));
 }
 function close(){
  if(manual.hidden)return;
  manual.hidden=true;
  for(const o of others)o.inert=false;
  prevFocus?.focus({preventScroll:true})
 }
 for(const [i,[label]]of chapters.entries()){
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','第 '+(i+1)+' 张，'+label);
  b.onclick=()=>page(i);tabs.append(b)
 }
 trigger.onclick=()=>{
  if(show.state!=='entry')return;
  prevFocus=document.activeElement;page(0);
  manual.hidden=false;for(const o of others)o.inert=true;
  next.focus({preventScroll:true});manual.querySelector('.pages').scrollTop=0
 };
 first.onclick=()=>{close();$('edit').click()};
 dismiss.onclick=close;
 next.onclick=()=>{if(index+1<chapters.length)page(index+1);else{close();show.street()}};
 manual.onclick=e=>{if(e.target===manual)close()};
 manual.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.code==='Escape')close();
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();page(index+(e.code==='ArrowLeft'?-1:1))}
  if(e.code==='Tab'&&((e.target===dismiss&&!e.shiftKey)||(e.target===tabs.firstElementChild&&e.shiftKey))){
   e.preventDefault();(e.shiftKey?dismiss:tabs.firstElementChild).focus()
  }
 });
 return {close}
}
