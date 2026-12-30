// Keep this signed-distance sculpture self-contained. Its body is also the
// inline worker's source, so the portable file doesn't need a mesh payload.
export function sculpture(){
 const dx=.009, nx=72,ny=124,nz=133,n=nx*ny*nz;
 const field=new Float32Array(n);field.fill(10);
 const sx=-.324,sy=-.046,sz=-.678;
 const index=(x,y,z)=>x+nx*(y+ny*z);
 // The local Z axis points along the muzzle. Rotate the component in the
 // sagittal plane and smooth just its contact with the previous mass.
 function form(x,y,z,w,h,d,tilt=0,k=.015,bank=0,subtract=false){
  let c=Math.cos(tilt),s=Math.sin(tilt),C=Math.cos(bank),S=Math.sin(bank);
  let rmax=Math.max(w,h,d)+.055+k;
  let lo=(v)=>Math.max(0,Math.floor((v-rmax)/dx)),hi=(v,n)=>Math.min(n,Math.ceil((v+rmax)/dx));
  const minX=lo(x-sx),maxX=hi(x-sx,nx),minY=lo(y-sy),maxY=hi(y-sy,ny),minZ=lo(z-sz),maxZ=hi(z-sz,nz);
  let m=Math.min(w,h,d);
  for(let v=minZ;v<maxZ;v++)for(let u=minY;u<maxY;u++)for(let t=minX;t<maxX;t++){
   const X=sx+t*dx-x,Y=sy+u*dx-y,Z=sz+v*dx-z;
   let xx=(X*C+Y*S)/w,yy=Y*C-X*S;
   let ax=(yy*c+Z*s)/h,az=(-yy*s+Z*c)/d;
   let b=m*(Math.sqrt(xx*xx+ax*ax+az*az)-1.);
   let i=index(t,u,v),a=(subtract?-1:1)*field[i];
   let blend=Math.max(0,k-Math.abs(a-b));
   field[i]=(subtract?-1:1)*(Math.min(a,b)-blend*blend*.25/k)
  }
 }
 // Rump, back, sternum, ruff and arched neck.
 form(0,.215,-.164,.154,.238,.203,.306,.043);
 form(0,.363,-.039,.159,.351,.173,.473,.047);
 form(0,.514,.036,.178,.235,.186,.288,.061);
 form(0,.623,.087,.152,.219,.172,.233,.043);
 form(0,.733,.128,.132,.19,.153,.331,.047);
 form(0,.526,.058,.185,.042,.187,-.069,.008);
 form(0,.613,.199,.11,.121,.064,-.19,.019);
 for(let side of [-1,1]){
  // Front shoulders and the taper on the wrists.
  form(.118*side,.436,.132,.076,.119,.102,.058,.042);
  form(.118*side,.321,.152,.056,.144,.068,-.102,.029);
  form(.126*side,.178,.181,.037,.159,.038,-.166,.022);
  form(.128*side,.079,.201,.033,.072,.038,-.225,.016);
  form(.128*side,.037,.233,.055,.041,.074,.026,.011);
  for(let toe of [-1,0,1])form(.126*side+toe*.031,.029,.283,.018,.028,.03,.141,.006);
  // Folded hind legs.
  form(.135*side,.187,-.137,.08,.15,.111,-.254,.046);
  form(.133*side,.089,-.186,.071,.071,.132,.19,.033);
  form(.144*side,.041,-.063,.046,.044,.092,.0,.013);
  for(let j of [-1,0,1])form(.145*side+.029*j,.025,.014,.018,.026,.035,0,.006)
 }
 form(.032,.066,-.384,.096,.057,.173,.176,.034);
 form(.101,.046,-.523,.092,.041,.071,.087,.012);
 // Skull, cheekbones, eyebrows and projecting snout.
 form(0,.848,.163,.151,.151,.143,-.074,.043);
 form(0,.817,.213,.123,.106,.114,.059,.023);
 form(0,.837,.301,.084,.066,.109,-.167,.022);
 form(0,.797,.297,.073,.04,.096,-.158,.012);
 form(0,.869,.366,.055,.034,.043,-.166,.008);
 for(let side of [-1,1]){
  form(.08*side,.811,.205,.061,.068,.094,-.174,.011);
  form(.066*side,.912,.253,.066,.034,.041,-.144,.017,side*.221);
  // Ear base and the characteristic folded tip on one side.
  form(.112*side,.938,.166,.054,.08,.059,.073,.016,-side*.739);
  if(side>0){
   form(.152,.966,.194,.041,.051,.035,-.273,.014,-.863);
   form(.165,.947,.217,.033,.042,.029,.32,.01,.1)
  }else{
   form(-.154,.984,.175,.032,.068,.042,.148,.013,.509);
   form(-.154,.987,.209,.018,.047,.018,.221,.008,.503,true)
  }
  form(.061*side,.885,.289,.031,.016,.026,.003,.006,.145*side,true);
  form(.06*side,.883,.279,.018,.011,.015,0,.005);
  form(.024*side,.874,.405,.011,.006,.009,0,.002,0,true)
 }
 form(0,.81,.378,.086,.004,.039,-.09,.001,0,true);
 // A single shared vertex per cut cell keeps the normals continuous.
 const P=[],tri=[],cells=new Int32Array(n).fill(-1);
 const step=[1,nx,nx*ny],offs=[0,1,nx,nx+1,nx*ny,nx*ny+1,nx*ny+nx,nx*ny+nx+1];
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const i=index(x,y,z);
  let mask=0;
  for(let k=0;k<8;k++)if(field[i+offs[k]]<0)mask|=1<<k;
  if(mask===255||mask===0)continue;
  let tx=0,ty=0,tz=0,sum=0;
  for(let a=0;a<3;a++)for(let k=0;k<8;k++){
   const edge=1<<a;if(k&edge)continue;
   const p=field[i+offs[k]],q=field[i+offs[k|edge]];
   if((p<0)===(q<0))continue;
   const t=p/(p-q);
   tx+=(k&1)+(a===0?t:0);ty+=((k&2)>>1)+(a===1?t:0);tz+=((k&4)>>2)+(a===2?t:0);sum++
  }
  let C=P.length/3;cells[i]=C;
  P.push((sx+(x+tx/sum)*dx)*29000,(sy+(y+ty/sum)*dx)*29000,(sz+(z+tz/sum)*dx)*29000);
  for(let a=0;a<3;a++){
   if((field[i]<0)===(field[i+step[a]]<0))continue;
   const u=step[(a+1)%3],v=step[(a+2)%3];
   let A=cells[i-u],B=cells[i-u-v],D=cells[i-v];if(A<0||B<0||D<0)continue;
   if(field[i]<0)tri.push(C,A,B,C,B,D);else tri.push(C,D,B,C,B,A)
  }
 }
 if(P.length/3>65534)throw Error('Sculpture vertex budget exceeded');
 return [new Int16Array(P),new Uint16Array(tri)]
}

// Run in parallel with the image loads. Embedded browsers may restrict blob
// workers. The fallback uses the very same grid, edge crossings and indices.
export async function buildBronze(){
 let url,worker;
 try{
  const src='const mesh=('+sculpture.toString()+')();postMessage(mesh,mesh.map(a=>a.buffer))';
  url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
  worker=new Worker(url);
  return await new Promise((resolve,reject)=>{
   worker.onmessage=e=>resolve(e.data);
   worker.onerror=e=>{e.preventDefault();reject(e)};
   worker.onmessageerror=reject
  })
 }catch{return sculpture()}
 finally{worker?.terminate();if(url)URL.revokeObjectURL(url)}
}
