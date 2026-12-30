// Sky visible to a horizontal patch. Bake once when building the offline
// page, from the same roofs as the façades. No 3D meshes or GL pass at run time.
const correction={0:33.17,1:39.61,4:10.56,5:31.58,6:21.05};
export const roofHeight=(index,h,base)=>correction[index]??h+Math.max(0,base);

export function skyView(near,far,res=128){
 const span=96,width=1024,h=width>>1;
 const height=new Float32Array(width*width);
 // Scan the footprint, not its bounding box. Oblique street corners
 // and sight lines down a side street must stay open.
 function stamp(pts,high){
  const rows=pts.map(([x,z])=>[h+2*x,h+2*z]),hits=[];
  const ys=rows.map(p=>p[1]);
  const end=Math.min(width,Math.ceil(Math.max(...ys)));
  for(let y=Math.max(0,Math.ceil(Math.min(...ys)));y<end;y++){
   hits.length=0;
   let [px,py]=rows.at(-1);
   for(const [x1,y1] of rows){
    if((py>y)!==(y1>y))hits.push(px+(x1-px)*(y-py)/(y1-py));
    px=x1;py=y1
   }
   hits.sort((a,b)=>a-b);
   for(let k=0;k<hits.length;k+=2){
    const edge=Math.min(width,hits[k+1]);
    for(let x=Math.max(0,Math.ceil(hits[k]));x<edge;x++){
     const i=y*width+x;height[i]=Math.max(high,height[i])
    }
   }
  }
 }
 for(const [id,,top,base,pts] of near){
  if(pts.some(([x,z])=>x*x+z*z<=208*208))stamp(pts,roofHeight(id,top,base))
 }
 for(const [,top,base,pts] of far)stamp(pts,top+base);
 // For a horizon of slope s, integral(cos(theta) dOmega) over the
 // open part of the hemisphere is proportional to 1 / (1 + s²).
 const out=new Uint8Array(res*res),count=72,step=2*span/res;
 const rays=Array.from({length:count},(_,j)=>{
  const a=(j+.5)*Math.PI*2/count,offset=[],weight=[];
  for(let r=1;r<405;r+=Math.max(1,Math.floor(r*.054))){
   const x=Math.round(Math.cos(a)*r),z=Math.round(Math.sin(a)*r);
   offset.push(z*width+x);weight.push(2/Math.hypot(x,z))
  }
  return {offset,weight}
 });
 for(let y=0;y<res;y++)for(let x=0;x<res;x++){
  const px=Math.round(h-span+(x+.5)*step),pz=Math.round(h-span+(y+.5)*step),i=pz*width+px;
  if(height[i]>.5)continue;
  let v=0;
  for(const {offset,weight} of rays){
   let slope=0;
   for(let k=0;k<offset.length;k++)slope=Math.max(slope,height[i+offset[k]]*weight[k]);
   v+=1/(1+slope*slope)
  }
  out[y*res+x]=Math.round(255*v/count)
 }
 return out
}
