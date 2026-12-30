// 地域のシートの高さを指で変える試験。使い方: node tools/sheet.browser.js [幅x高さ,…](Playwright と Chromium が要る)
// SHOT=フォルダ で画像も残す
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),MIME={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',png:'image/png',webp:'image/webp'};
const SIZES=(process.argv[2]||'320x568,360x640,393x852,430x932').split(',');
const serve=()=>new Promise(r=>{const s=http.createServer((q,a)=>fs.readFile(path.join(ROOT,decodeURIComponent(q.url.split('?')[0])),(e,d)=>{a.writeHead(e?404:200,{'content-type':MIME[q.url.split('?')[0].split('.').pop()]||'application/octet-stream'});a.end(e?'':d)})).listen(0,'127.0.0.1',()=>r(s))});
(async()=>{const sv=await serve(),url=`http://127.0.0.1:${sv.address().port}/game/index.html`,b=await chromium.launch(),bad=[];
 await Promise.all(SIZES.map(async size=>{const[W,H]=size.split('x').map(Number),c=await b.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true,deviceScaleFactor:process.env.SHOT?2:1}),p=await c.newPage(),t=await c.newCDPSession(p);
  const ok=(x,m)=>{if(!x)bad.push(`${size}: ${m}`)},ev=(f,a)=>p.evaluate(f,a),w=n=>p.waitForTimeout(n),near=(a,b)=>Math.abs(a-b)<=3,pic=n=>process.env.SHOT&&p.screenshot({path:`${process.env.SHOT}/${n}-${size}.png`});
  p.on('pageerror',e=>ok(false,'JSエラー '+e.message));
  const box=s=>ev(s=>{const e=document.querySelector(s);if(!e||!e.offsetWidth)return null;const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom}},s),sheet=()=>box('#sheet');
  // 本物の指と同じ順番の出来事を送る
  const touch=(type,x,y)=>t.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  const drag=async(s,dy,hold)=>{const r=await box(s),x=r.x+r.w/2,y=r.y+Math.min(r.h/2,12);await touch('touchStart',x,y);for(let k=1;k<=8;k++){await touch('touchMove',x,y+dy*k/8);await w(16)}if(hold){await w(60);await hold()}await touch('touchEnd');await w(150)};
  const open=async n=>{await ev(n=>{const i=WU.M.findIndex(m=>m.n===n),b=document.createElement('button');b.dataset.a='jump';b.dataset.v=i;document.querySelector('#app').append(b);b.click();b.remove()},n);await w(500)};
  const ready=()=>p.waitForFunction(()=>window.WU&&document.querySelector('#title').innerHTML);
  try{
   await p.goto(url);await ready();await ev(()=>localStorage.setItem('sekai2027ui',JSON.stringify({on:0})));await p.reload();await ready();
   await p.tap('[data-a=pn][data-v=JPN]');await p.locator('[data-a=start]').first().tap();await w(900);
   for(let k=0;k<12&&await ev(()=>!document.querySelector('#modal').hidden);k++){await ev(()=>[...document.querySelectorAll('#modal button')].at(-1).click());await w(120)}
   await open('江原道(北)');const h0=(await sheet()).h,top=await box('#top'),nav=await box('#nav');await pic('0-default');
   // 指を離す前から、指の動いた分だけ高さが変わる
   await drag('#sheet .grip',80,async()=>ok(near((await sheet()).h,h0-80),`下へ80動かしている途中の高さ ${h0}→${(await sheet()).h}`));
   let s=await sheet();ok(s&&near(s.h,h0-80),`下へ動かして離すと高さが残らない ${h0}→${s&&s.h}`);ok(s&&near(s.b,nav.y),'下の端がメニューから離れる');await pic('1-small');
   // 見出しを持っても動く
   await drag('#sheet .head h2',-50);s=await sheet();ok(near(s.h,h0-30),`見出しを上へ動かしても変わらない ${s.h}`);
   // 上は、地図が少し残る所まで
   await drag('#sheet .grip',-H);s=await sheet();ok(s.y>=top.b+40&&s.y<=top.b+60,`上の限りが違う ${s.y} 帯の下は${top.b}`);const hi=s.h;
   const bar=await box('#sheet .sbar');ok(near(bar.b,s.b),`大きくすると、操作のボタンの下が空く ${bar.b} ${s.b}`);ok(await ev(()=>document.querySelector('#sheet [data-f=reg]').open),'大きくしても、くわしい情報が開かない');await pic('2-large');
   // ほかの地域でも、開き直しても同じ高さ
   await open('大阪府');ok(near((await sheet()).h,hi),'ほかの地域で高さが戻る');
   await drag('#sheet .grip',150);const h1=(await sheet()).h;ok(near(h1,hi-150),`自国の地域で動かない ${h1}`);
   await p.reload();await ready();await p.locator('[data-a=cont]').first().tap();await w(900);await open('江原道(北)');ok(near((await sheet()).h,h1),`開き直すと高さが戻る ${h1}→${(await sheet()).h}`);
   // ほかの画面(徴兵など)の高さは変えない
   await open('大阪府');await p.locator('[data-a=draft]:visible').first().tap();await w(200);ok(await ev(()=>getComputedStyle(document.querySelector('#sheet')).height!==''&&!document.querySelector('#sheet').matches('.sz:has(>.grip)')),'徴兵の画面まで高さが決まる');
   // いちばん小さくすると見出しが残り、さらに下まで引くと閉じる
   await open('江原道(北)');let r=await box('#sheet .head');s=await sheet();await drag('#sheet .grip',s.h-r.h-10);s=await sheet();ok(s&&s.h>=r.h-3&&s.h<=r.h+20,`見出しだけの大きさにできない ${s&&s.h} 見出し${r.h}`);await pic('3-min');
   await ev(()=>document.elementFromPoint(innerWidth/2,document.querySelector('#sheet').getBoundingClientRect().y+40).closest('.sbar'))&&ok(false,'小さくすると、ボタンが見出しに重なる');
   await drag('#sheet .grip',H);ok(!await sheet(),'下まで引いても閉じない');
   // 閉じても、その前の高さを覚えている。押すと、もとの大きさに戻る
   await open('江原道(北)');s=await sheet();ok(s&&s.h>=r.h-3,'閉じたあと、つぶれた大きさで開く');
   // Chromium は、勢いよく払った直後の1回を「払いを止めた指」とみなして押したことにしないので、間を空ける
   await w(1500);await p.tap('#sheet .grip');await w(150);s=await sheet();ok(s.h>r.h+100,`つまみを押しても、もとの大きさに戻らない ${s.h}`);ok(await ev(()=>!document.querySelector('#sheet').classList.contains('sz')),'つまみを押しても、決めた高さが残る');
   // × は、これまでどおり閉じる
   await p.locator('#sheet [data-a=unsel]').tap();await w(150);ok(!await sheet(),'×で閉じない');
  }catch(e){ok(false,'途中で止まった '+e.message.split('\n').slice(0,2).join(' '))}
  await c.close();console.log(size+' 済み')}));
 await b.close();sv.close();console.log(bad.length?`NG ${bad.length}件\n`+bad.join('\n'):`OK ${SIZES.length}サイズ`);process.exitCode=bad.length?1:0})();
