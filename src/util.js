import * as T from 'three';
export const $=id=>document.getElementById(id), TAU=Math.PI*2;
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const mix=(a,b,t)=>a+(b-a)*t;
export const ease=x=>(x=clamp(x),x*x*(3-2*x));
// Cross the wet zebra along its west edge, then drift towards its middle.
export const crossingBend=d=>-.174*ease((18.784-d)/6.944)*ease((d-3.174)/6.47);
export const damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt));
export function random(key=61){return ()=>{key=(Math.imul(key,1664525)+1013904223)>>>0;return key/4294967296}}
export function canvas(w,h,read=false){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',read?{willReadFrequently:true}:undefined)}
// Some mobile browsers give an approximate RAM tier. An absent hint
// never opts a device into a smaller album. No device information is sent.
export function tightMemory(handheld,gb=globalThis.navigator?.deviceMemory){
 return Boolean(handheld&&gb>0&&gb<=4)
}
// Painted background elements have fixed design coordinates, but no
// need for an intermediate full-size canvas on the phone.
export function backdrop(w,h,compact=false,art=false){
 const k=tightMemory(compact) ? (art ? .625 : .5)
          : compact ? (art ? .742 : .625) : (art ? 1 : .84375);
 const c=canvas(Math.round(w*k),Math.round(h*k),compact);
 c.scale(c.canvas.width/w,c.canvas.height/h);
 return c
}
export function tex(el,srgb=true){let t=new T.Texture(el);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;return t}
// A sign only needs ink coverage. A second channel on the tickers holds
// the small coloured end stops. Keep all the original glyph pixels.
export function signInk(c,dual=false){
 const {width:w,height:h}=c.canvas,src=c.getImageData(0,0,w,h).data;
 const count=dual?2:1,pixels=new Uint8Array(w*h*count);
 for(let y=h-1,i=0;y>=0;y--){
  let j=y*w*4;
  if(dual)for(let x=0;x<w;x++,j+=4){pixels[i++]=src[j];pixels[i++]=src[j+1]}
  else for(let x=0;x<w;x++,j+=4)pixels[i++]=src[j+3]
 }
 if(c.canvas.getContext)c.canvas.width=c.canvas.height=1;
 const t=new T.DataTexture(pixels,w,h,dual?T.RGFormat:T.RedFormat);
 t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
 t.anisotropy=4;t.needsUpdate=true;return t
}
export function fitText(c,msg,w,size,family='system-ui, sans-serif',weight=700){
 c.font=weight+' '+size+'px '+family;let m=c.measureText(msg).width;
 if(m>w)c.font=weight+' '+(size*w/m)+'px '+family;
}
export function download(blob,file){
 const link=document.createElement('a'),url=URL.createObjectURL(blob);link.href=url;link.download=file;
 document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
export const font='"Microsoft YaHei","PingFang SC","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';