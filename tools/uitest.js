// 画面の自動テスト。使い方: node tools/uitest.js [幅x高さ,…]
// Playwright と Chromium が要る(ゲーム本体は使わない)。毎回まっさらなブラウザで開くので、ふだんのセーブには触れない。
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),MIME={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',png:'image/png',webp:'image/webp'};
const SIZES=(process.argv[2]||'320x568,360x800,375x667,390x844,393x852,412x915,430x932,844x390,768x1024,1366x768,1920x1080').split(',');
const bad=[],ng=(w,t)=>{bad.push(`${w}: ${t}`)};
const serve=()=>new Promise(r=>{const s=http.createServer((q,a)=>fs.readFile(path.join(ROOT,decodeURIComponent(q.url.split('?')[0])),(e,d)=>{a.writeHead(e?404:200,{'content-type':MIME[q.url.split('?')[0].split('.').pop()]||'application/octet-stream'});a.end(e?'':d)})).listen(0,'127.0.0.1',()=>r(s))});

// 画面の中で走る点検。はみ出し・文字切れ・押せる大きさ・文字の濃さ・名前のないボタン
function audit(){
 const out=[],vis=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'},name=e=>(e.className&&e.className.baseVal===undefined?'.'+e.className:'')+' '+(e.textContent||'').trim().slice(0,16);
 if(document.documentElement.scrollWidth>innerWidth)out.push('ページが横にはみ出す');
 const root=['#title','#battle','#modal','#panel','#sheet'].map(s=>document.querySelector(s)).find(e=>!e.hidden)||document.querySelector('#nav'),paper=!!document.querySelector('#modal:not([hidden]) .np');
 for(const c of document.querySelectorAll('#panel,#sheet,#modal>div,#title,.bb'))if(vis(c)&&c.scrollWidth>c.clientWidth+1)out.push(`横スクロール ${c.id||c.className} ${c.scrollWidth}>${c.clientWidth}`);
 const px=s=>{const m=s.match(/[\d.]+/g).map(Number);return s.startsWith('color(')?[m[0]*255,m[1]*255,m[2]*255,m[3]??1]:[m[0],m[1],m[2],m[3]??1]},lum=c=>{const f=c.slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return f[0]*.2126+f[1]*.7152+f[2]*.0722};
 // 文字の下の地の色。質感の画像は薄いので無視し、不透明なグラデーションは、端の色をすべて候補にして一番読みにくい色で測る
 const bgs=e=>{let s=[],E=null;for(;e;e=e.parentElement){const c=getComputedStyle(e),g=(c.backgroundImage.match(/rgba?\([^)]+\)/g)||[]).map(px).filter(k=>k[3]===1);if(g.length&&/linear-gradient/.test(c.backgroundImage)){E=g;break}const k=px(c.backgroundColor);if(k[3]>0)s.push(k);if(k[3]===1)break}return(E||[[23,26,25]]).map(o=>{for(const k of s.slice().reverse())o=[0,1,2].map(i=>o[i]*(1-k[3])+k[i]*k[3]);return o})};
 const ratio=(f,b)=>{const L=[lum(f.map((v,i)=>i<3?v*f[3]+b[i]*(1-f[3]):v)),lum(b)].sort((x,y)=>y-x);return(L[0]+.05)/(L[1]+.05)};
 for(const b of document.querySelectorAll('button,input,select,summary')){
  const box=['#nav','#tools','#hint'].some(s=>b.closest(s));if(!vis(b)||!(root.contains(b)||box&&root.id==='nav'))continue;const r=b.getBoundingClientRect();
  if(b.type!=='range'&&(r.width<43.5||r.height<43.5)&&!b.closest('.pyr,svg,.grip'))out.push(`小さい ${Math.round(r.width)}×${Math.round(r.height)} ${name(b)}`);
  if(b.tagName==='BUTTON'&&b.scrollWidth>b.clientWidth+2)out.push(`文字切れ ${name(b)}`);
  if(!(b.getAttribute('aria-label')||b.textContent.trim()||b.labels&&b.labels.length||b.getAttribute('aria-labelledby')||b.placeholder))out.push(`名前がない ${b.outerHTML.slice(0,80)}`)}
 if(!paper)for(const e of root.querySelectorAll('*')){if(e.closest('svg,canvas,:disabled,.off')||!vis(e)||![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))continue;const c=getComputedStyle(e),f=px(c.color),k=Math.min(...bgs(e).map(b=>ratio(f,b))),big=parseFloat(c.fontSize)>=24||parseFloat(c.fontSize)>=18.6&&c.fontWeight>=700;if(k<(big?3:4.5))out.push(`薄い ${k.toFixed(2)} ${name(e)}`);if(parseFloat(c.fontSize)<12)out.push(`小さい字 ${c.fontSize} ${name(e)}`)}
 return[...new Set(out)]}

async function run(b,url,size){
 const[W,H]=size.split('x').map(Number),ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:W<900}),p=await ctx.newPage(),say=t=>ng(size,t);
 p.setDefaultTimeout(8000);p.on('pageerror',e=>say('JSエラー '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|Failed to load/.test(m.text()))say('console '+m.text())});
 const w=t=>p.waitForTimeout(t),q=(a,v)=>`[data-a="${a}"]${v===undefined?'':`[data-v="${v}"]`}:visible >> nth=0`,tap=(a,v)=>p.tap(q(a,v)),ev=(f,a)=>p.evaluate(f,a),ok=(c,t)=>{if(!c)say(t)},look=async n=>{for(const x of await ev(audit))say(`[${n}] ${x}`)};
 const reg=n=>ev(n=>WU.M.findIndex(m=>m.n===n),n);
 // つまみ(.grip)は、同じ働きの「くわしい情報」があるので、大きさを問わない
 // 地図の上の地域を、本当に指で押す
 const pickR=async n=>{const i=await reg(n);await ev(()=>document.querySelector('#sheet:not([hidden]) [data-a=unsel]')?.click());await ev(i=>WU.map.focus(i),i);await w(520);const at=await ev(i=>{const[x,y]=WU.map.toScreen(i),r=document.querySelector('#map').getBoundingClientRect();for(let d=0;d<60;d+=6)for(let a=0;a<6.3;a+=.7){const u=x+d*Math.cos(a),v=y+d*Math.sin(a);if(WU.map.at(u,v)===i&&document.elementFromPoint(u+r.x,v+r.y)?.id==='map')return[u+r.x,v+r.y]}},i);if(!at)return say(`${n}を押せる所がない`);await p.touchscreen.tap(...at);await w(560);
  ok(await ev(i=>{const[x,y]=WU.map.toScreen(i),e=document.elementFromPoint(x,y+document.querySelector('#map').getBoundingClientRect().y);return e&&e.id==='map'},i),`${n}を選ぶと、シートの下に隠れる`)};
 const paper=async()=>{for(let k=0;k<12&&await ev(()=>!document.querySelector('#modal').hidden);k++){await ev(()=>{const L=[...document.querySelectorAll('#modal button')];(L.find(b=>/^(閉じる|続ける|断る|やめる|あとで)/.test(b.textContent.trim()))||L.at(-1)).click()});await w(120)}};
 try{
  await p.goto(url);await p.waitForFunction(()=>window.WU&&document.querySelector('#title').innerHTML);await look('タイトル');
  await p.tap('[data-a=pn][data-v=JPN]');await tap('dif',0);ok((await p.textContent('#go')).includes('日本'),'開始ボタンに国名が出ない');await ev(()=>{const f=WU.newGame;WU.newGame=(n,d)=>f(n,d,7)});await tap('start');await w(900);
  await look('初めの案内');await paper();await ev(()=>{localStorage.setItem('sekai2027ui',JSON.stringify({on:0}))});await look('地図');
  await ev(()=>WU.S.N.JPN.mo=90000);
  // 地図:拡大・縮小と引きずり
  const z0=await ev(()=>WU.map.V?WU.map.V.z:0);await tap('zoom','1.6');await w(450);await tap('zoom','.625');await w(450);
  const c0=await ev(()=>WU.map.toScreen(0));const cx=W>=760?W*.4:W*.4,cy=H*.45;await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx+60,cy+30,{steps:5});await p.mouse.up();await w(300);const c1=await ev(()=>WU.map.toScreen(0));ok(Math.hypot(c1[0]-c0[0],c1[1]-c0[1])>20,'地図を引きずっても動かない');await ev(()=>document.querySelector('[data-a=unsel]')?.click());
  // 徴兵・開発・移動
  await pickR('大阪府');await look('地域');const osk=await reg('大阪府'),m0=await ev(i=>WU.S.R[i].m,osk);
  await tap('draft');await w(200);await look('徴兵');const n=await ev(()=>+document.querySelector('#dr').value);await p.locator('#sheet .sbar .btn').first().tap();await w(200);ok(await ev(([i,m,n])=>WU.S.R[i].m===m+n,[osk,m0,n]),'徴兵の人数が合わない');
  if(!await p.locator(q('devo')).count())await pickR('大阪府');await tap('devo');await w(200);await look('開発');for(const k of['産業','住宅']){const a=await ev(()=>WU.S.N.JPN.mo);await p.locator('#sheet .btn:visible',{hasText:k+'を開発'}).first().tap();await w(200);ok(await ev(a=>WU.S.N.JPN.mo<a,a),k+'を開発しても資金が減らない')}
  await p.locator('#sheet [data-a=back]:visible').first().tap();await w(150);ok(await p.locator(q('mv')).count(),'開発から地域へ戻れない');await pickR('京都府');const kyo=await reg('京都府'),k0=await ev(i=>WU.S.R[i].m,kyo);
  await tap('mv');await w(400);await look('移動先');await ev(()=>WU.onTap(WU.M.findIndex(m=>m.n==='福岡県')));await tap('mvq');await w(500);await look('移動の人数');await p.locator('#sheet .sbar .btn:visible').last().tap();await w(300);ok(await ev(([i,m])=>WU.S.R[i].m<m,[kyo,k0]),'移動が始まらない');
  // 海の上へ出す:海のマスを選び、人数を決めて送り、船団の画面が開くこと
  await pickR('大阪府');await tap('mv');await w(300);await ev(()=>WU.onTap(-1,null,[152.5,-32.5]));await w(200);await look('海の行き先');await tap('mvq');await w(500);await look('海へ送る人数');await tap('sgo');await w(400);await look('自国の船団');ok(await ev(()=>WU.S.mv.some(f=>f.n==='JPN'&&f.q)),'海の上へ出せない');
  await ev(()=>{const f=WU.S.mv.find(f=>f.q);f.t=WU.S.t;f.ht=-1;WU.onTap(-1,f)});await w(300);await look('待機中の船団');await tap('smv');await w(300);await look('船団の行き先');await ev(()=>WU.onTap(WU.ID['大阪府']));await tap('sok');await w(400);await tap('sgo');await w(300);ok(await ev(()=>!WU.S.mv.some(f=>f.q)),'海の上から領土へ戻せない');
  // 国勢と、その中の画面。毎回「戻る」で元に戻れること
  await tap('open','nation');await w(200);await look('国勢');
  for(const[a,v,t]of[['sec','econ','経済'],['sec','army','軍事'],['sec','pol','政策'],['sec','auto','自動'],['sec','coal','警戒'],['sec','set','設定'],['demo',undefined,'人口'],['man',undefined,'人的資源']]){await p.locator('#panel .tiles '+q(a,v)).tap();await w(180);await look(t);if(t==='政策'){const f=await ev(()=>JSON.stringify(WU.S.N.JPN.pol));await p.locator('#panel button.row:visible').first().tap();await w(100);ok(f!==await ev(()=>JSON.stringify(WU.S.N.JPN.pol)),'政策が変わらない');ok((await p.textContent('#panel h2')).includes('政策'),'政策を変えると別の画面へ飛ぶ')}await tap('pback');await w(120);ok((await p.textContent('#panel h2'))==='国勢',t+'から国勢へ戻れない')}
  // 遷都:一覧→確かめ→準備→取りやめ
  await p.locator('#panel .tiles '+q('sec','econ')).tap();await w(150);await tap('reloc');await w(200);await look('遷都の一覧');await p.locator('#rk [data-k=eco]').tap();await w(150);await p.locator('#rl .row').first().tap();await w(150);await look('遷都の確かめ');await p.tap('#modal [data-m="0"]');await w(200);ok(await ev(()=>!!WU.S.N.JPN.rl),'遷都の準備が始まらない');await look('遷都の準備中');await tap('reloc');await w(150);await look('遷都の取りやめ');await p.tap('#modal [data-m="1"]');await w(150);ok(await ev(()=>!WU.S.N.JPN.rl),'遷都を取りやめられない');
  // スキルと将軍
  await tap('open','skill');await w(200);await look('スキル');await p.locator('#panel .sbar .btn:visible').first().tap();await w(200);ok(await ev(()=>!!WU.nowOn('JPN')),'スキルを取れない');await tap('skb','ci');await w(100);await look('国の技術');
  await tap('open','gen');await w(200);await look('将軍');await tap('gone');await w(200);await look('将軍の詳細');await tap('pback');
  // 外交:探す→国を開く→戻ると、探した言葉が残っている
  await tap('open','dip');await w(200);await look('外交');await tap('df','all');await p.fill('#dq','韓');await w(100);ok(await p.locator('#dl0 .nrow').count()===1,'国名で探せない');await p.locator('#dl0 .nrow').tap();await w(200);await look('国の画面');await tap('pback');await w(150);ok(await p.inputValue('#dq')==='韓','戻ると、探した言葉が消える');await p.locator('#dl0 .nrow').tap();await w(150);
  // 政治:国の画面から政治情勢、政党、歴代政権、世界の一覧へ。半円図の点は議席の数だけあること
  await tap('gov');await w(250);await look('政治情勢');ok(await ev(()=>(document.querySelector('#panel .hemi').innerHTML.match(/h\.01/g)||[]).length===WU.pol.seatsN('KOR')),'議席の点の数が合わない');await ev(()=>document.querySelector('#panel .hemi').scrollIntoView());await look('議席の図');await p.locator('#plist .prow').first().tap();await w(200);await look('政党');await tap('pback');await w(150);await tap('govs');await w(150);await look('歴代政権');await tap('pback');await w(120);
  await ev(()=>{const c=WU.pol.C('KOR');WU.pol.vote('KOR',c,true,true)});await ev(()=>document.querySelector('#panel [data-a=pback]').click());await w(150);await tap('gov');await w(200);await tap('evote');await w(800);await look('選挙結果');await tap('evb',1);await w(150);await look('選挙前の議席');await tap('pback');await w(120);await tap('pback');await w(150);ok((await p.textContent('#panel h2')).includes('韓国'),'政治から国の画面へ戻れない');
  await tap('pback');await w(150);await p.fill('#dq','');await w(100);await tap('gvw');await w(250);await look('世界の政治情勢');for(const f of['near','exp','war'])await tap('gvf',f);await w(100);await look('政治の絞り込み');await tap('gvf','all');await p.locator('#panel .fold summary:visible').first().tap();await w(200);await look('政治の動き');await tap('gpress');await w(500);await look('政治特集');await paper();await tap('govm');await w(500);await look('地図 国家方針');await ev(()=>{document.querySelector('[data-a=modes],#modeb').click()});await w(150);await look('地図の表示');await tap('mset',0);
  await ev(()=>{const e=document.createElement('button');e.dataset.a='gov';e.dataset.v='JPN';document.querySelector('#app').append(e);e.click();e.remove()});await w(200);ok((await p.textContent('#panel')).includes('プレイヤー統治'),'自国の政治がプレイヤー統治になっていない');await look('自国の政治');
  await tap('open','dip');await w(200);await p.fill('#dq','韓');await w(100);await p.locator('#dl0 .nrow').tap();await w(150);
  await tap('act','war');await w(250);await look('宣戦の確認');await p.locator('#modal .red').first().tap();await w(400);ok(await ev(()=>!WU.war('JPN','KOR')&&WU.prepOf('JPN','KOR').left===3),'準備期間に入らない');await look('準備期間の国の画面');await tap('sneak');await w(250);await look('奇襲の確認');await p.locator('#modal .red').tap();await w(1300);ok(await ev(()=>WU.war('JPN','KOR')),'宣戦布告できない');ok(await p.locator('#modal .np').count(),'新聞が開かない');await look('新聞');await paper();
  // 攻撃→戦闘→結果
  await ev(()=>{const S=WU.S,f=n=>WU.M.findIndex(m=>m.n===n);S.R[f('福岡県')].m=260000;S.R[f('慶尚南道')].m=18000;document.querySelector('#panel').hidden||document.querySelector('#panel [data-a=shut]').click()});
  await pickR('福岡県');await pickR('慶尚南道');await tap('atk');await w(600);await look('攻撃');const kn=await reg('慶尚南道');await tap('doatk');await w(1500);await look('戦闘');await p.tap('#battle [data-s="0"]');await w(500);await look('戦いの結果');await p.locator('#battle [data-s=x]').tap();await w(700);ok(await ev(i=>WU.S.R[i].o==='JPN',kn),'占領できていない');await paper();
  await tap('open','wars');await w(200);await look('戦況');await tap('war');await w(200);await look('戦争の詳細');await tap('pback');await tap('open','log');await w(150);await look('記録');
  // Escape で閉じる。フォーカスは下のメニューに戻る
  await p.keyboard.press('Escape');await w(100);ok(await ev(()=>document.querySelector('#panel').hidden),'Escape で画面が閉じない');ok(await ev(()=>!!document.activeElement.closest('#nav')),'閉じたあと、フォーカスが消える');
  // ターン終了。守りは任せて、最後まで進むこと
  await ev(()=>{WU.S.auto.def=true});const t0=await ev(()=>WU.S.t);await p.tap('#end');for(let k=0;k<160&&await ev(t=>WU.S.t===t||document.querySelector('#end').disabled,t0);k++){await w(250);await ev(()=>document.querySelector('#battle:not([hidden]) [data-s]')?.click());if(await ev(()=>!document.querySelector('#modal').hidden))await paper()}
  await w(300);const t1=await ev(()=>WU.S.t);ok(t1===t0+1,`ターン終了で${t1-t0}か月進んだ`);await look('月のはじめ');await paper();
  // セーブと再開
  const sig=()=>ev(()=>{const S=WU.S;return JSON.stringify([S.t,S.me,Math.round(S.N.JPN.mo),S.R.map(r=>r.o+r.m).join()])}),s0=await sig();await p.reload();await p.waitForFunction(()=>document.querySelector('#title [data-a=cont],#title .row'));await look('続きのタイトル');await p.locator('#title .row:visible',{hasText:'続ける'}).first().tap();await w(700);await paper();ok(s0===await sig(),'再開すると中身が変わる');
 }catch(e){const f=path.join(require('os').tmpdir(),`uitest-${size}.png`);await p.screenshot({path:f}).catch(()=>{});say(`途中で止まった ${e.message.split('\n').slice(0,3).join(' ')} (${f})`)}
 await ctx.close();console.log(`${size} 済み`)}
(async()=>{const s=await serve(),b=await chromium.launch({proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1'}:undefined}),q=SIZES.slice(),url=`http://127.0.0.1:${s.address().port}/game/index.html`;await Promise.all([1,2,3].map(async()=>{for(let z;z=q.shift();)await run(b,url,z)}));await b.close();s.close();console.log(bad.length?`NG ${bad.length}件\n`+bad.join('\n'):`OK ${SIZES.length}サイズ`);process.exitCode=bad.length?1:0})();
