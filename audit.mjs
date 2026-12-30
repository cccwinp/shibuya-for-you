// Checks a public single-file release without loading a photo or contacting a server.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {sampleCards,sampleText} from './sample.mjs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const section=id=>JSON.parse(html.split('id="'+id+'">')[1].split('</script>')[0]);
const slides=section('slides'),pack=section('media'),guide=section('guideFrames'),audio=section('soundbank');
const fromAsset=(file,type='image/jpeg')=>'data:'+type+';base64,'+fs.readFileSync('assets/'+file).toString('base64');
assert.equal(slides.demo,true,'Build with --public');
assert.equal(slides.portable,false);
assert.deepEqual(slides.messages,sampleText);
assert.deepEqual(slides.sample,sampleCards());
assert.equal(new Set(slides.sample).size,16,'The public walk uses all 16 distinct slots');
assert.match(html,/<title>涩谷烟火 · 2027 跨年烟花与照片贺卡 · Shibuya for You<\/title>/);
assert.equal((html.match(/data:image\/svg\+xml;base64,/g)||[]).length,slides.sample.length);
assert.deepEqual(Object.keys(slides).sort(),['audio','cue','demo','items','messages','note','portable','sample']);
assert.equal(slides.audio,'');assert.equal(slides.note,'');
const campaigns=['night-sakura','tokyo-tower','tide','enoden'];
assert.deepEqual(pack.commercials,campaigns.map(id=>fromAsset('ad-'+id+'.jpg')));
assert.equal(pack.aggregate,fromAsset('aggregate.jpg'));
assert.deepEqual(slides.items,[]);
assert.deepEqual(guide,[1,2,3,4].map(i=>fromAsset('walk'+i+'.webp','image/webp')));
assert.deepEqual(Object.keys(audio).sort(),['air','jingle','metro','shop','song','street']);
for(const [key,value]of Object.entries(audio))assert.equal(value,fs.readFileSync('assets/'+key+'.mp3').toString('base64'));
assert.equal((html.match(/data:image\/jpeg;base64,/g)||[]).length,1+campaigns.length);
assert.equal((html.match(/data:image\/webp;base64,/g)||[]).length,4);
assert.ok(!html.includes('window.qa=')&&!html.includes('window.qa ='),'Disable QA mode');
assert.ok(!/<(?:script|link|img)\b[^>]*(?:src|href)=["']https?:/i.test(html),'Remote dependency');
assert.ok(!/getUserMedia\(|sendBeacon\(|new XMLHttpRequest|new WebSocket/.test(html),'Unexpected device or network API');
for(const id of ['how','manual','lights','savePrint','edit','cruise','salute','city','listen','sign0','sign1','guideFrames']){
 assert.equal(html.split('<script id="app">')[0].split('id="'+id+'"').length,2,'Missing or duplicate '+id)
}
const controls=html.split('id="qualities"')[1].split('id="stageSize"')[0];
assert.deepEqual([...controls.matchAll(/data-mode="(\w+)"/g)].map(m=>m[1]),['auto','cinema','high','low']);
assert.match(controls,/data-mode="auto" aria-pressed="true"/);
for(const credit of ['CC BY-NC-SA 4.0','吮指原味小p','OpenStreetMap contributors','PLATEAU','The MIT License'])assert.ok(html.includes(credit),'Credit missing: '+credit);
const digest=createHash('sha256').update(html).digest('hex');
console.log('OK · 16 editable slates · 4 opening campaigns · house prints · 4 guide plates · 6 sound assets · no external scripts');
console.log('index.html',Buffer.byteLength(html),'bytes   SHA-256',digest);
