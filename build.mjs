import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {skyView} from './src/horizon.js';
import {sampleCards,sampleText} from './sample.mjs';
process.chdir(path.dirname(fileURLToPath(import.meta.url)));
const dst=process.argv[2]||'dist/index.html';
const read=p=>fs.readFileSync(p,'utf8');
const lib=fs.existsSync('node_modules/three/LICENSE')?'node_modules/three':'../node_modules/three';
const requested=['--street','--public','--sample','--gift','--studio'].filter(key=>process.argv.includes(key));
if(requested.length>1)throw Error('Choose one build target. Public and personal builds must stay separate.');
const show=process.env.STREET!=='1'&&!process.argv.includes('--street');
const qa=process.env.QA==='1';
let bundle,style;
const builder=process.env.ESBUILD_BINARY_PATH;
if(builder){
 style=execFileSync(builder,['style.css','--minify','--target=es2020','--charset=utf8','--log-level=error'],{encoding:'utf8'});
 bundle=execFileSync(builder,['src/main.js','--bundle','--target=es2020','--minify','--format=iife','--legal-comments=none','--charset=utf8','--define:SHOW='+show,'--define:QA='+qa,'--log-level=error'],{encoding:'utf8',maxBuffer:16e6})
}else{
 const {buildSync}=await import('esbuild');
 style=buildSync({entryPoints:['style.css'],target:'es2020',minify:true,charset:'utf8',write:false}).outputFiles[0].text;
 bundle=buildSync({entryPoints:['src/main.js'],bundle:true,target:'es2020',minify:true,format:'iife',legalComments:'none',charset:'utf8',define:{QA:String(qa),SHOW:String(show)},write:false}).outputFiles[0].text
}
const asset=file=>'data:image/jpeg;base64,'+fs.readFileSync('assets/'+file+'.jpg').toString('base64');
const roofs=name=>JSON.parse(read('data/'+name+'.json')).buildings;
const pack={aggregate:asset('aggregate'),horizon:Buffer.from(skyView(roofs('survey'),roofs('skyline'))).toString('base64')};
// items are in edit order. UV focus is measured from the top-left in source pixels.
const cut=[11,1,5,10,6,7,2,3,4,13,9,8,14,12];
const focus=[[.535,.425],[.449,.488],[.57,.436],[.704,.431],[.592,.344],[.647,.388],[.61,.361],[.684,.373],[.637,.318],[.492,.276],[.655,.188],[.572,.414],[.448,.334],[.529,.422]];
const local=(process.argv.includes('--studio')||process.argv.includes('--gift'))&&fs.existsSync('assets/still1.jpg');
const demo=show&&!process.argv.includes('--gift')&&!process.argv.includes('--sample')&&(process.argv.includes('--public')||!local);
const stock=demo||process.argv.includes('--sample')||!show||!local;
// The four advertisements in the opening belong to the street. The album
// is independent and the guide's editable cards never travel with a gift.
const ads=['night-sakura','tokyo-tower','tide','enoden'];
const album=demo?{items:[],sample:sampleCards(),messages:sampleText,demo:true}:stock?{items:[],keepFull:true}:{items:cut.map(i=>asset('still'+i)),focus};
const slides=show?JSON.stringify({messages:['','',''],note:'',audio:'',cue:0,...album,portable:process.argv.includes('--gift')}):'{}';
const sound=show?Object.fromEntries(['street','metro','jingle','shop','song','air'].map(n=>[n,fs.readFileSync('assets/'+n+'.mp3').toString('base64')])):{};
if(show)pack.commercials=ads.map(id=>asset('ad-'+id));
const guide=demo?[1,2,3,4].map(i=>'data:image/webp;base64,'+fs.readFileSync('assets/walk'+i+'.webp').toString('base64')):null;
const tokens={GUIDE:JSON.stringify(guide),SOUND:JSON.stringify(sound),SLIDES:slides,STYLE:style,MEDIA:JSON.stringify(pack),APP:'/*! Three.js\n'+read(lib+'/LICENSE')+
 (show?'\n'+read('src/fireworks/LICENSE')+'\nFireworks adapted from the supplied flight-to-2027 by cccwinp.\n':'')+'\nSurvey geometry: 国土交通省 Project PLATEAU 渋谷区 2025年度, edited, CC BY 4.0. Street reference data © OpenStreetMap contributors, ODbL 1.0.\n*/\n'+bundle.replace(/<\/script/gi,'<\\/script')};
let shell=read('template.html').replace('/*SHOW*/',show?'1':'0');
if(demo)shell=shell.replace(' · Shibuya for You</title>',' · 2027 跨年烟花与照片贺卡 · Shibuya for You</title>')
 .replace('在雨夜的涩谷过一次马路。','吮指原味小p（cccwinp）制作的 2027 跨年互动网页。在涩谷的雨夜，用照片、烟花和音乐送一句新年祝福。');
if(!show)shell=shell.replace(/<p>街头旅行广告[^\n]+<\/p>/,'');
if(!show)shell=shell.replace(/<!-- performance -->[\s\S]*?<!-- \/performance -->/g,'').replaceAll('　·　点电子屏细看','');
const html=shell.replace(/\/\*(STYLE|MEDIA|APP|SLIDES|SOUND|GUIDE)\*\//g,(_,k)=>tokens[k]);
fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,html);
console.log(dst,(fs.statSync(dst).size/1048576).toFixed(2)+' MiB');
