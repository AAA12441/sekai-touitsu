// 新聞の紙面の自動テスト。使い方: node tools/newstest.js [幅x高さ,…] [号,…] [写真を置くフォルダ]
// Playwright と Chromium が要る。毎回まっさらなブラウザで開くので、ふだんのセーブには触れない。号の見本は newsfix.js
// 書体は、1つも届かないとき・あとから全部届いたときの両方で組んで調べる。WebKit があるときは NEWS_BROWSER=webkit で切りかえる
const http=require('http'),fs=require('fs'),path=require('path'),PW=require('playwright');
const ROOT=path.join(__dirname,'..'),MIME={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',png:'image/png',webp:'image/webp'};
const SIZES=(process.argv[2]||'320x568,360x640,375x667,390x844,393x852,414x896,430x932,768x1024,1366x768,1920x1080,844x390,667x375').split(',');
const KINDS=(process.argv[3]||'open,defend,long,join,won,peace,short,lost,many,ww,wwend,bf,year,calm,pol,uni,past').split(','),SHOT=process.argv[4],bad=[],rows=[];
const serve=()=>new Promise(r=>{const s=http.createServer((q,a)=>fs.readFile(path.join(ROOT,decodeURIComponent(q.url.split('?')[0])),(e,d)=>{a.writeHead(e?404:200,{'content-type':MIME[q.url.split('?')[0].split('.').pop()]||'application/octet-stream'});a.end(e?'':d)})).listen(0,'127.0.0.1',()=>r(s))});

// 画面の中で走る点検。組み上がった全部の面を調べる
function audit(){
 const A=document.querySelector('#modal .np'),P=[...A.querySelectorAll(':scope>.pg')],out=[],E=1.6,name=e=>(e.textContent||e.className||'').trim().slice(0,14),R=e=>e.getBoundingClientRect(),N=WU.news;
 // 面の番号と印が、紙の外へ出ていないか
 {const n=document.querySelector('#modal .pgno'),b=R(n);for(const e of n.children){const r=R(e);if(r.width&&(r.left<b.left-1||r.right>b.right+1))out.push(`面の番号がはみ出す ${name(e)}`)}}
 const box=A.getBoundingClientRect(),hit=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>E&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>E,inn=(a,b,m=E)=>a.left>=b.left-m&&a.right<=b.right+m&&a.top>=b.top-m&&a.bottom<=b.bottom+m;
 if(A.classList.contains('raw')||!P.length)return{out:['組めなかった'],n:0,blank:[]};
 // 文字そのものの範囲。箱の大きさではなく、描かれる字の位置で調べる
 const ink=e=>{const g=document.createRange(),T=[],w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();){g.selectNodeContents(n);const c=getComputedStyle(n.parentElement),f=parseFloat(c.fontSize),v=c.writingMode!=='horizontal-tb';for(const r of g.getClientRects()){if(v&&r.width>f){const m=(r.left+r.right)/2;T.push({left:m-f/2,right:m+f/2,top:r.top,bottom:r.bottom,width:f,height:r.height})}else T.push(r)}}const L=[...T,...[...e.querySelectorAll('.em')].map(R)].filter(r=>r.width>.5&&r.height>.5);return L.length?{left:Math.min(...L.map(r=>r.left)),right:Math.max(...L.map(r=>r.right)),top:Math.min(...L.map(r=>r.top)),bottom:Math.max(...L.map(r=>r.bottom))}:null};
 P.forEach((p,k)=>{const sh=p.querySelector('.sh'),B=R(sh),say=t=>out.push(`${k+1}面 ${t}`);
  // 紙面からのはみ出し
  for(const e of sh.querySelectorAll('.tx>p>span,.vh>span,.npn span,.npt span,.slab span,.slab strong,.nbar h2,.fg,.fg *,figure,figcaption span,.nfc,.idx>*,.npd>*')){if(e.closest('svg')&&e.tagName!=='text')continue;const r=e.closest('.tx>p,.vh')?ink(e):R(e),q=r&&{...{left:r.left,right:r.right,top:r.top,bottom:r.bottom}};if(q&&e.closest('.tx>p')&&/[、。」』）】]$/.test(e.textContent))q.bottom-=parseFloat(getComputedStyle(e).fontSize)*.5;if(q&&(r.right-r.left)&&!inn(q,B,e.closest('.tx>p')?3:E))say(`はみ出し ${name(e)} [${[r.left-B.left,B.right-r.right,r.top-B.top,B.bottom-r.bottom].map(Math.round)}]`)}
  // 文字切れ。1行は、入れものの段の高さに収まる(行の終わりの句読点とかっこは、空いている半分だけ下へ出てよい)
  for(const q of sh.querySelectorAll('.tx>p')){const b=R(q);for(const s of q.children){const r=ink(s);const hang=/[、。」』）】]$/.test(s.textContent)?parseFloat(getComputedStyle(q).fontSize)*.5:0;if(r&&(r.bottom>b.bottom+E+hang||r.top<b.top-E))say(`段からはみ出し ${name(s)} ${Math.round(r.bottom-b.bottom)}`);if(r&&(r.left<b.left-4||r.right>b.right+4))say(`行のはみ出し ${name(s)}`)}
   for(const s of q.querySelectorAll('span[style*="letter-spacing"]'))if(parseFloat(s.style.letterSpacing)>.4)say(`字間が広すぎる ${name(s)} ${s.style.letterSpacing}`)}
  // 行の並び。書体の違いで行の幅が変わると、少しずつずれていく
  for(const q of sh.querySelectorAll('.tx>p')){const b=R(q),n=q.children.length,l=n&&q.lastElementChild.getBoundingClientRect();if(n&&l.left<b.left-1)say(`行がずれて左へ出る ${name(q.lastElementChild)} ${Math.round(b.left-l.left)}`)}
  for(const h of sh.querySelectorAll('.nhd')){const b=R(h);for(const s of h.querySelectorAll('.vh>span')){const r=ink(s);if(r&&!inn(r,b,3))say(`見出しのはみ出し ${name(s)} [${[r.left-b.left,b.right-r.right,r.top-b.top,b.bottom-r.bottom].map(Math.round)}]`)}}
  for(const e of sh.querySelectorAll('.fg,.fg td,.fg th,.fg .kv,.fg h3,.ads>div,.roll span,figcaption span'))if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline')say(`横の文字切れ ${name(e)} ${e.scrollWidth}>${e.clientWidth}`);
  for(const f of sh.querySelectorAll('.fg')){const r=R(f),last=Math.max(...[...f.children].map(c=>R(c).bottom));if(last>r.bottom+E)say(`表の下がはみ出す ${name(f)} ${Math.round(last-r.bottom)}`)}
  // 重なり。記事どうしと、記事の中の見出し・本文・写真
  const S=[...sh.children].filter(e=>e.matches('section,figure,.slab,.fx,.crown,.nbar,.idx'));S.forEach((a,i)=>S.slice(i+1).forEach(b=>{if(hit(R(a),R(b)))say(`記事が重なる ${name(a)} / ${name(b)}`)}));
  for(const s of sh.querySelectorAll('section.tx')){const parts=[...s.querySelectorAll(':scope>p>span,.vh>span,:scope>figure,:scope>.nfc,.edl,.mast')].map(e=>[e,e.matches('.vh>span,p>span')?ink(e):R(e)]).filter(x=>x[1]);parts.forEach(([a,r],i)=>{for(const[b,q]of parts.slice(i+1)){if(a.parentNode===b.parentNode&&a.closest('p'))continue;const w=Math.min(r.right,q.right)-Math.max(r.left,q.left),h=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top);if(w>3&&h>3)say(`文字が重なる ${name(a)} / ${name(b)} ${Math.round(w)}×${Math.round(h)}`)}});
   // 見出しだけの記事、写真だけ離れた記事
   if(s.querySelector('.vh')&&![...s.querySelectorAll(':scope>p')].some(q=>q.textContent.trim()))say(`見出しだけ ${name(s)}`)}
  for(const f of sh.querySelectorAll('figure')){const c=f.querySelector('canvas');if(!f.querySelector('figcaption').textContent.trim())say('写真の説明がない');if(R(c).height<60||R(c).width<100)say(`写真が小さい ${Math.round(R(c).width)}×${Math.round(R(c).height)}`);
   const x=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let lo=255,hi=0;for(let i=0;i<x.length;i+=404){if(!x[i+3|0]&&0)continue;lo=Math.min(lo,x[i]);hi=Math.max(hi,x[i])}if(!c.width||hi-lo<60)say(`写真か地図が描けていない ${f.textContent}`)}
  for(const e of sh.querySelectorAll('*'))if([...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&!e.closest('svg,.no,.tcy')&&parseFloat(getComputedStyle(e).fontSize)<12)say(`小さい字 ${name(e)} ${getComputedStyle(e).fontSize}`);
 });
 // 記事の抜けと重なり。元の記事の文を、紙面の文字と1文ずつ突き合わせる
 const a=globalThis.__issue,plain=x=>N.tate(String(x)).replace(/[\uE000-\uE0FF]/g,c=>String(c.charCodeAt(0)-0xE000).padStart(2,'0')).replace(/[\s　]/g,'');
 const flow=e=>[...e.querySelectorAll('h2,h3,p,.idx,figcaption,td,th,.kv,small,strong,.ads span,.roll span,.fh span,.ww span')].filter(x=>!x.closest('.idx')).map(x=>x.textContent).join('');
 const body=P.map(p=>[...p.querySelectorAll('section.tx')].map(s=>[...s.querySelectorAll(':scope>p')].map(q=>[...q.children].map(l=>l.textContent).join('')).join('')).join('￭')).join('￭').replace(/[\s　]/g,''),figs=P.map(p=>[...p.querySelectorAll('.fg,figcaption,.nhd,.slab,.nbar,.crown')].map(e=>e.textContent).join('￭')).join('￭').replace(/[\s　]/g,'');
 const count=(h,x)=>x?h.split(x).length-1:1,W=[],say=t=>out.push(t),want=(h,x,w,src)=>{const k=plain(x);if(k.length<2)return;const n=count(h,k);W.push([k,n]);if(!n)say(`記事が抜けた(${w}) ${x.slice(0,24)}`);else if(src&&n>src.split(k).length-1&&k.length>7)say(`記事が重複(${w}) ${x.slice(0,24)} ×${n}`)};
 const src=[a.x,...a.L.flatMap(l=>[l.x,...(l.k==='terms'?l.L:l.k==='vox'?l.L.flat():l.k==='voice'?l.L.map(q=>q[1]):l.k==='time'?l.L.map(q=>q[1]):[])])].filter(x=>typeof x==='string').map(plain).join('￭'),st=x=>x.match(/[^。]*。?/g).map(t=>t.replace(/。$/,'')).filter(Boolean);
 for(const x of st(a.x))want(body,x,'前文',src);
 for(const l of a.L){if(['art','col','note','talk'].includes(l.k)){for(const x of st(l.x))want(body,x,l.k,src);want(figs,[].concat(l.h).join(''),'見出し','')}
  else if(l.k==='vox'||l.k==='voice'){for(const q of l.L)want(body,q[l.k==='vox'?0:1].replace(/。$/,''),l.k,src)}
  else if(l.k==='time'){for(const q of l.L)want(body,q[1],l.k,src)}else if(l.k==='terms'){for(const q of l.L)want(body,q,l.k,src)}
  else if(l.k==='photo'){if(!figs.includes(l.c.replace(/\s/g,'')))say(`写真の説明が抜けた ${l.c}`)}}
 // 順番。読む順(面→上から→右から)で、記事の頭の文が元の順にならぶ
 const lead=a.L.filter(l=>['art','note','talk'].includes(l.k)).map(l=>body.indexOf(plain(st(l.x)[0])));if(lead.some((x,i)=>i&&x<lead[i-1]))say('記事の順番が変わった');
 const pics=P.reduce((n,p)=>n+p.querySelectorAll('.pic').length,0),wantP=(a.p?1:0)+a.L.filter(l=>l.k==='photo').length;if(pics!==wantP)say(`写真の数 ${pics}≠${wantP}`);if(P.reduce((n,p)=>n+p.querySelectorAll('.mapc').length,0)!==(a.map&&a.L.some(l=>l.k==='map')?1:0))say('地図の数が合わない');
 // 余白。面の下に残った高さの割合
 const blank=P.map(p=>+p.dataset.e/box.height);blank.forEach((b,i)=>{if(b>(box.height<330?(i===P.length-1?.55:.36):box.height<560?.26:.2))say(`${i+1}面 下の余白 ${Math.round(b*100)}%`)});if(blank.reduce((x,y)=>x+y,0)/P.length>(box.height<330?.15:.12))say(`余白の平均 ${Math.round(blank.reduce((x,y)=>x+y,0)/P.length*100)}%`);
 const M=document.querySelector('#modal>div'),mr=R(M);if(mr.left<-.5||mr.right>innerWidth+.5||mr.top<-.5||mr.bottom>innerHeight+.5)say('新聞が画面からはみ出す');if(document.documentElement.scrollWidth>innerWidth)say('ページが横にはみ出す');
 for(const b of document.querySelectorAll('#modal button')){const r=R(b);if(r.width&&(r.width<43.5||r.height<43.5))say(`ボタンが小さい ${name(b)}`);if(r.bottom>innerHeight)say(`ボタンが画面の外 ${name(b)}`)}
 return{out:[...new Set(out)],n:P.length,blank}}

// 号を開く。セーブに触れないように、保存の関数は止めない代わりに、まっさらなブラウザの中だけで使う
const show=(p,k)=>p.evaluate(k=>{const T=document.querySelector('#title');T.hidden=true;NEWSFIX[k][1]();const f=WU.news.fit;globalThis.__ms=[];WU.news.fit=(el,a,...x)=>{globalThis.__issue=a;const t=performance.now(),r=f(el,a,...x);__ms.push(performance.now()-t);return r};
 try{if(k==='pol'||k==='past'){const e=document.createElement('button');e.dataset.a=k==='pol'?'gpress':'oldnp';e.dataset.v=0;document.querySelector('#app').append(e);e.click();e.remove()}else WU.paper(()=>{globalThis.__closed=(globalThis.__closed||0)+1})}finally{WU.news.fit=f}},k);
const now=p=>p.evaluate(()=>{const P=[...document.querySelectorAll('#modal .np>.pg')];return P.findIndex(q=>!q.inert)});
const close=p=>p.evaluate(()=>{const b=[...document.querySelectorAll('#modal button')].find(b=>/^閉じる/.test(b.textContent));b.click();return document.querySelector('#modal').hidden||!document.querySelector('#modal .np')});

// めくる操作。ボタン・左右のタップ・指・キーを、全部の面で試す
async function flip(p,n,say){const at=()=>now(p),wait=()=>p.waitForFunction(()=>!document.querySelector('#modal .fl'),null,{timeout:4000}),ok=async(want,t)=>{await wait();const v=await at();if(v!==want)say(`${t}: ${v+1}面(正しくは${want+1}面)`)};
 const r=await p.evaluate(()=>{const b=document.querySelector('#modal .np').getBoundingClientRect();return[b.left,b.top,b.width,b.height]}),X=k=>r[0]+r[2]*k,Y=r[1]+r[3]*.7,dis=()=>p.evaluate(()=>['1','-1'].map(d=>document.querySelector(`#modal .pgn [data-p="${d}"]`).disabled).join());
 if(await dis()!=='false,true')say('1面のボタンの状態');for(let i=1;i<n;i++){await p.click('#modal .pgn [data-p="1"]');await ok(i,'めくるボタン');const t=await p.textContent('#modal .pgno');if(!t.startsWith(`${i+1}面/全${n}面`))say(`面の番号 ${t}`)}if(await dis()!=='true,false')say('最後の面のボタンの状態');
 await p.click('#modal .pgn [data-p="-1"]');await ok(n-2,'戻るボタン');await p.mouse.click(X(.2),Y);await ok(n-1,'左のタップで次へ');await p.mouse.click(X(.8),Y);await ok(n-2,'右のタップで前へ');
 const drag=async(a,b)=>{await p.mouse.move(X(a),Y);await p.mouse.down();for(let k=1;k<=8;k++)await p.mouse.move(X(a+(b-a)*k/8),Y);await p.waitForTimeout(120);await p.mouse.up()};
 await drag(.1,.7);await ok(n-1,'右へ引いて次へ');await drag(.9,.2);await ok(n-2,'左へ引いて前へ');await drag(.1,.2);await ok(n-2,'少しだけ引いたら戻る');await p.mouse.move(X(.5),Y);await p.mouse.down();await p.mouse.move(X(.5)+3,Y-60);await p.mouse.move(X(.5)+4,Y-120);await p.mouse.up();await ok(n-2,'上下に動かしてもめくれない');
 await p.focus('#modal .pgn [data-p="1"]');await p.keyboard.press('ArrowLeft');await ok(n-1,'←キーで次へ');await p.keyboard.press('ArrowRight');await ok(n-2,'→キーで前へ')}

(async()=>{const srv=await serve(),url=`http://127.0.0.1:${srv.address().port}/game/index.html`,B=process.env.NEWS_BROWSER||'chromium',px=process.env.HTTPS_PROXY,b=await PW[B].launch(px?{proxy:{server:px,bypass:'127.0.0.1'}}:{}),fix=fs.readFileSync(path.join(__dirname,'newsfix.js'),'utf8'),t0=Date.now();if(SHOT)fs.mkdirSync(SHOT,{recursive:true});
 // font:false なら、書体の受け取りを止める
 const run=async(size,kinds,font,ops)=>{const[W,H]=size.split('x').map(Number),c=await b.newContext({viewport:{width:W,height:H},hasTouch:true,...(B==='chromium'?{isMobile:W<900}:{}),reducedMotion:ops?'no-preference':'reduce',deviceScaleFactor:SHOT?2:1}),p=await c.newPage();let cur='';const say=t=>bad.push(`${size} ${cur}${font?'(書体あり)':''}: ${t}`);p.setDefaultTimeout(15000);
  if(!font)await p.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());p.on('pageerror',e=>say('JSエラー '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|Failed to load/.test(m.text()))say('console '+m.text())});
  try{await p.goto(url);await p.waitForFunction(()=>window.WU&&WU.paper&&document.querySelector('#title').innerHTML);await p.addScriptTag({content:fix});if(font){await p.waitForFunction(()=>[...document.fonts].some(f=>/Shippori/.test(f.family)),null,{timeout:20000}).catch(()=>say('書体の一覧が届かない'))}
   for(const k of kinds){cur=k;await show(p,k);await p.waitForTimeout(font?500:60);if(font){await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(250)}
    const r=await p.evaluate(audit),ms=await p.evaluate(()=>Math.max(...__ms));for(const x of r.out)say(x);rows.push([size,k,r.n,Math.round(r.blank.reduce((a,x)=>a+x,0)/r.n*100),Math.round(ms)]);
    
    if(SHOT)for(let i=0;i<r.n;i++){await p.screenshot({path:path.join(SHOT,`${k}-${size}-${i+1}.png`)});if(i<r.n-1){await p.evaluate(()=>document.querySelector('.pgn [data-p="1"]').click());await p.waitForTimeout(40)}}
    if(ops&&r.n>1){await flip(p,r.n,say);
     // 画面の向きを変えても、同じ面のまま組み直す
     const i=await now(p);await p.setViewportSize({width:W+20,height:H-30});await p.waitForTimeout(150);if(await now(p)!==Math.min(i,await p.evaluate(()=>document.querySelectorAll('#modal .np>.pg').length-1)))say('大きさを変えると面が変わる');await p.setViewportSize({width:W,height:H});await p.waitForTimeout(100)}
    if(!await close(p))say('閉じられない')}}catch(e){say('止まった '+e.message.split('\n')[0])}await c.close().catch(()=>{})};
 const jobs=[];for(const s of SIZES)for(let i=0;i<KINDS.length;i+=5)jobs.push([s,KINDS.slice(i,i+5),false,false]);const late=[];
 if(px||process.env.NEWS_FONTS)for(const s of SIZES.filter(s=>/^(320|390|768)x/.test(s)))for(let i=0;i<KINDS.length;i+=5)late.push([s,KINDS.slice(i,i+5),true,false]);for(const s of SIZES.filter(s=>/^(320|390)x/.test(s)))late.push([s,KINDS.filter(k=>/^(open|calm)$/.test(k)),false,true]);
 for(const L of[SHOT?[]:jobs,SHOT?jobs.map(j=>[j[0],j[1],true,false]):late])await Promise.all([1,2,3,4].map(async()=>{for(let j;j=L.shift();)await run(...j)}));
 await b.close();srv.close();
 for(const s of SIZES){const L=rows.filter(r=>r[0]===s);if(L.length)console.log(s.padEnd(10),KINDS.map(k=>{const r=L.find(r=>r[1]===k);return r?`${k}:${r[2]}面/${r[3]}%`:''}).join(' '),`組むのに最長${Math.max(...L.map(r=>r[4]))}ms`)}
 console.log(bad.length?`\n問題 ${bad.length}件\n`+bad.join('\n'):`\nすべて合格(${rows.length}号 ${Math.round((Date.now()-t0)/1000)}秒)`);process.exit(bad.length?1:0)})();
