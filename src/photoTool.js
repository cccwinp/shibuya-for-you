import {$,clamp} from './util.js';
import {framing,panelName} from './layout.js';

// A transaction on one source. Cancel must leave both framing and order alone.
export function photoTool(finish){
 const tool=$('photoTool'),box=$('cropBox'),proof=$('proof'),image=$('cropPhoto'),slider=$('photoZoom');
 let photo,targets,from,to,rect,drag,scale,zoom=1,turn=false,hero,changed;
 function render(){
  const {ratio,id}=targets[to],{w,h}=photo;
  const size=Math.min((proof.clientWidth-14)/ratio,proof.clientHeight-14);
  const [x,y,rw,rh]=rect;
  scale=Math.min(ratio/(w*rw),1/(h*rh))*size;
  box.style.width=size*ratio+'px';box.style.height=size+'px';
  Object.assign(image.style,{width:w*scale+'px',height:h*scale+'px',
   left:(size*ratio-w*scale*(2*x+rw))/2+'px',top:(size-h*scale*(2*y+rh))/2+'px'});
  $('zoomValue').textContent=slider.value+'%';
  $('cueLabel').textContent=panelName(id)+'　·　'+(to+1)+' / '+targets.length+'　·　'+w+' × '+h;
  $('earlier').disabled=to===0;$('later').disabled=to===targets.length-1;
  $('ending').setAttribute('aria-pressed',to===targets.length-1);
  $('ending').textContent=to===targets.length-1?'压轴':'设为压轴';
  $('fitReset').disabled=rw===1&&rh===1;
  box.style.cursor=zoom===1?'default':'grab'
 }
 function adjust(z,cx=rect[0]+rect[2]/2,cy=rect[1]+rect[3]/2){
  zoom=clamp(z,1,3);slider.value=Math.round(zoom*100);
  rect=framing(photo.w,photo.h,targets[to].ratio,zoom,cx,cy);
  changed=true;render()
 }
 function move(index){
  to=index;hero=index===targets.length-1;
  if(zoom===1)render();else adjust(zoom)
 }
 function close(save){
  if(tool.hidden)return;
  tool.hidden=true;$('pane').hidden=false;
  image.removeAttribute('src');$('cropGlow').removeAttribute('src');drag=null;
  finish(save,from,to,hero,changed?(zoom===1?null:rect):photo.rect)
 }
 $('earlier').onclick=()=>move(to-1);
 $('later').onclick=()=>move(to+1);
 $('ending').onclick=()=>move(targets.length-1);
 $('fitReset').onclick=()=>adjust(1);
 $('exitTune').onclick=()=>close(false);
 $('saveTune').onclick=()=>close(true);
 slider.oninput=()=>adjust(+slider.value/100);
 const point=e=>turn?[e.clientY,-e.clientX]:[e.clientX,e.clientY];
 box.onpointerdown=e=>{
  if(zoom<=1||!e.isPrimary||e.button!==0)return;
  e.preventDefault();box.setPointerCapture(e.pointerId);
  const [x,y]=point(e);
  drag={id:e.pointerId,x,y,cx:rect[0]+rect[2]/2,cy:rect[1]+rect[3]/2}
 };
 box.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const [x,y]=point(e);
  adjust(zoom,drag.cx-(x-drag.x)/(scale*photo.w),drag.cy-(y-drag.y)/(scale*photo.h))
 };
 box.onlostpointercapture=()=>{drag=null};
 box.onkeydown=e=>{
  const d={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
  if(!d||zoom===1)return;
  e.preventDefault();adjust(zoom,rect[0]+rect[2]*(.5+d[0]*.04),rect[1]+rect[3]*(.5+d[1]*.04))
 };
 function resize(){
  if(tool.hidden)return;
  turn=document.documentElement.classList.contains('turned');render()
 }
 new ResizeObserver(resize).observe(proof);
 return {cancel:()=>close(false),open(src,info,positions,index){
  from=to=index;photo=info;targets=positions;hero=changed=false;
  rect=photo.rect||[0,0,1,1];
  const {w,h}=photo,r=targets[to].ratio;
  zoom=clamp(Math.min(r/(w*rect[2]),1/(h*rect[3]))/Math.min(r/w,1/h),1,3);
  slider.value=Math.round(zoom*100);
  $('pane').hidden=true;tool.hidden=false;image.src=$('cropGlow').src=src;
  $('tuning').scrollTop=0;resize();slider.focus({preventScroll:true})
 }}
}
