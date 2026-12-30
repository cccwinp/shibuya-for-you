// Editorial photo slates for the public walk. Build them once. They live in
// the replaceable JSON block, outside the visitor's roll and the app bundle.
export const sampleText=['YOUR NAME','YOUR MESSAGE','YOUR SIGNATURE'];
const cards=[
 // title             trim   ground     lit edge    centre    accent      rotation
 ['YOUR','PHOTO',     680,'#160c2a','#fa305c','#611039','#ffab63',-32],
 ['YOUR','STORY',     880,'#091932','#1ab8d0','#1c537b','#d5f9fb', 16],
 ['YOUR','PORTRAIT',  800,'#060c31','#35c2fa','#203896','#c5edff', 35],
 ['ADD A','PHOTO',    790,'#321327','#fa6946','#9d303d','#ffdc98',-26],
 ['YOUR','STORY',     780,'#001c32','#12c1b1','#115a71','#9cffea', 17],
 ['ADD A','PHOTO',    510,'#151030','#fa7494','#943053','#ffdfa1',-57],
 ['YOUR','STORY',     810,'#011e2e','#15c8c9','#12626c','#a5eff4',-13],
 ['YOUR','PHOTO',     810,'#1f1029','#f6a259','#91365b','#ffe4bc', 37],
 ['YOUR','SMILE',     810,'#090e29','#6278ee','#263882','#f3bdff',-18],
 ['YOUR','PHOTO',     810,'#290b21','#ed4a55','#872443','#ffc574', 32],
 ['YOUR','STORY',     640,'#17132e','#ec649e','#72275a','#ffdbb0',-24],
 ['ADD A','PHOTO',    936,'#02162f','#3690f2','#1c338c','#a0e3ff', 20],
 ['YOUR','MOMENT',    510,'#171339','#897af6','#442678','#f9a3c8', 54],
 ['YOUR','PORTRAIT',  510,'#290f2a','#ff595a','#93374a','#ffe0a4',-26],
 ['ADD A','PHOTO',    810,'#02132e','#2d87ed','#213b9e','#77faf5',-17],
 ['YOUR','PHOTO',     810,'#1e0d21','#fe593b','#732734','#ffcc83',-43]
];
export function sampleCards(){
 return cards.map(([top,bottom,w,base,hot,middle,edge,angle],i)=>{
  const x=w/2,number=String(i+1).padStart(2,'0');
  const ribbon=(r,dy,alpha)=>`<ellipse cx="0" cy="${dy}" rx="830" ry="${r}" stroke="url(#line)" stroke-width="2" opacity="${alpha}"/>`;
  const rings=Array.from({length:20},(_,j)=>ribbon(272+j*j*.44,26-j*5,.9-j*.035)).join('');
  const stroke=`M74 184v-53h53 M${w-127} 131h53v53 M74 896v53h53 M${w-127} 949h53v-53`;
  const size=Math.round(w*(bottom.length>6?.137:bottom.length===6?.165:.191));
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w*1.6)}" height="1728" viewBox="0 0 ${w} 1080">
<defs>
<linearGradient id="paper" x1="0" y1="0" x2=".36" y2="1"><stop stop-color="${middle}"/><stop offset=".68" stop-color="${base}"/><stop offset="1" stop-color="${middle}"/></linearGradient>
<radialGradient id="halo"><stop stop-color="${middle}" stop-opacity="0"/><stop offset=".57" stop-color="${middle}" stop-opacity="0"/><stop offset=".82" stop-color="${hot}"/><stop offset=".835" stop-color="${edge}"/><stop offset=".84" stop-color="${hot}"/><stop offset="1" stop-color="${hot}" stop-opacity="0"/></radialGradient>
<linearGradient id="line"><stop stop-color="${hot}" stop-opacity="0"/><stop offset=".59" stop-color="${edge}"/><stop offset="1" stop-color="${hot}" stop-opacity="0"/></linearGradient>
</defs>
<rect width="100%" height="100%" fill="url(#paper)"/>
<g transform="translate(${x} 540) rotate(${angle})" fill="none">
<ellipse rx="1020" ry="481" fill="url(#halo)"/>${rings}
</g>
<g text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#fff8e8">
<path d="${stroke}" fill="none" stroke="#fff8e8" stroke-width="3"/>
<text x="${x}" y="171" font-weight="bold" font-size="24" letter-spacing="6">FRAME ${number}</text>
<g transform="translate(${x} 331) rotate(-6)" fill="none" stroke="#fff8e8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
<rect x="-57" y="-47" width="114" height="94" rx="8"/><path d="M-56 24L-20 -11 15 20 33 1 56 25"/><circle cx="21" cy="-20" r="8" fill="#fff8e8" stroke="none"/>
<circle cx="54" cy="-40" r="27" fill="${base}" stroke-width="4"/><path d="M41 -40h26M54 -53v26" stroke-width="5"/>
</g>
<text x="${x}" y="519" font-size="${Math.round(w*.11)}" font-weight="bold" letter-spacing="8">${top}</text>
<text x="${x}" y="${536+size*.81}" font-size="${size}" font-family="Georgia, Times New Roman, serif" font-weight="bold" letter-spacing="-3">${bottom}</text>
<text x="${x}" y="780" font-weight="bold" font-size="${Math.min(31,Math.round(w*.047))}" letter-spacing="4">替换为你的照片</text>
<text x="${x}" y="930" font-size="21" letter-spacing="5">SHIBUYA</text>
</g></svg>`;
  return 'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
 })
}
