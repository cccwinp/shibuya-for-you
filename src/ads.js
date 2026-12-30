import {canvas,signInk,font,fitText} from './util.js';

// Only the type is rasterised on a 2D atlas. Lettering and scenery travel
// separately across each real sign. No off-site fonts or video requests.
export function lettering(){
 const descriptions=[
 ['夜桜','花のある街へ。','TOKYO   /   NAKAMEGURO','01   春'],
 ['東京','次の東京を、見に行こう。','TOKYO   /   SHIBA','02   都'],
 ['瀬戸内','海に、会いに。','KAGAWA   /   MITOYO','03   海'],
 ['鎌倉','海まで、各駅停車。','KAMAKURA   /   ENODEN','04   旅']
 ];
 const plates=descriptions.map(([city,line,en,tag],i)=>{
  const c=canvas(1024,1024,true);
  c.fillStyle='#fffefa';
  c.shadowColor='#17080784';c.shadowBlur=7;c.shadowOffsetY=2;
  c.textAlign='left';c.textBaseline='alphabetic';
  c.font='600 23px Arial';c.fillText('T R A V E L     J A P A N',61,85);
  c.textAlign='right';c.font='500 24px '+font;c.fillText(tag,960,85);
  if(i%2){
   c.textAlign='center';c.font='700 216px '+font;c.fillText(city,504,534);
   c.font='500 35px '+font;c.fillText(line,520,630);
   c.font='600 26px Arial';c.fillText(en,512,935)
  }else{
   c.textAlign='left';
   fitText(c,city,790,159,'"Yu Mincho","Hiragino Mincho ProN","SimSun",serif',600);c.fillText(city,51,724);
   c.font='600 38px '+font;c.fillText(line,67,808);
   c.fillRect(63,867,876,2);c.font='500 25px Arial';c.fillText(en,67,932)
  }
  return signInk(c)
 });
 const radio=canvas(1024,578,true);
 radio.fillStyle='#ffffff';radio.textAlign='left';radio.textBaseline='alphabetic';
 radio.font='700 35px Arial';radio.fillText('S H I B U Y A    /    N I G H T   W A V E',51,81);
 radio.font='900 187px Arial';radio.fillText('CITY FM',39,299);
 radio.font='700 28px '+font;radio.fillText('渋 谷   ｜   夜 の ラ ジ オ',56,365);
 plates.push(signInk(radio));
 return plates
}