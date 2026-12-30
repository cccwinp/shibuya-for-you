// The same logical stage drives CSS size, the perspective projection and
// pointer deltas. This also works in a file URL and in a WebView without an
// orientation-lock API. Turning a portrait phone left makes the UI upright.
export function landscape(touch){
 const root=document.documentElement,stage=document.querySelector('main');
 let rotated=false,landWidth=1,landHeight=1;
 function fit(){
  const w=innerWidth,h=innerHeight;
  const turn=touch&&h>w;
  const framed=!touch&&h>w*.692;
  const changed=rotated!==turn;
  rotated=turn;landWidth=turn?h:w;landHeight=turn?w:framed?Math.round(w*9/16):h;
  root.classList.toggle('framed',framed);
  root.classList.toggle('rails',framed&&h-landHeight>=138);
  root.classList.toggle('turned',turn);
  root.classList.toggle('phone',touch||Math.min(w,h)<520);
  root.classList.toggle('compact',landHeight<552);
  root.classList.toggle('narrow',landWidth<849);
  root.classList.toggle('tiny',landWidth<658);
  root.classList.toggle('pocket',landWidth<505);
  root.style.setProperty('--scene-w',landWidth+'px');
  root.style.setProperty('--scene-h',landHeight+'px');
  return changed
 }
 fit();
 function vector(dx,dy){return rotated?[dy,-dx]:[dx,dy]}
 async function expand(){
  if(document.fullscreenElement){await document.exitFullscreen();return}
  await root.requestFullscreen();
  if(touch&&screen.orientation?.lock){
   try{await screen.orientation.lock('landscape')}catch{/* The rotated DOM remains usable. */}
  }
 }
 function observe(fn){
  let resizeFrame;
  function resize(){cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(fn)}
  addEventListener('resize',resize);
  window.visualViewport?.addEventListener('resize',resize);
  screen.orientation?.addEventListener?.('change',resize);
  addEventListener('orientationchange',resize);
  document.addEventListener('fullscreenchange',resize);
  addEventListener('pageshow',resize)
 }
 return {fit,vector,expand,observe,get width(){return landWidth},get height(){return landHeight},get rotated(){return rotated}}
}