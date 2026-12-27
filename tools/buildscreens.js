// 実際の画面を、動かない編集できるHTMLに書き出す。node tools/buildscreens.js
// docs/design/screens/<幅>x<高さ>.html … 8画面×5サイズ。文字も部品もそのまま残るので、Figmaへ取り込める
// docs/design/prototype.html … 390×844の画面をつないだ、押して動く試作
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),OUT=path.join(R,'docs/design');
const T={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',png:'image/png',webp:'image/webp'};
const SIZES=['390x844','375x667','320x568','430x932','1440x900'];
const MAIN=['title','pick','map','own','nation','atk','nat','demo'],MORE=['dip','far','declare','paper','result','skill','gen','gone','wars','log'];
const NAME={title:'タイトル',pick:'国家選択',map:'世界地図',own:'地域詳細',nation:'国勢',atk:'攻撃準備',nat:'外交(国の画面)',demo:'人口統計',dip:'外交',far:'他国の地域',declare:'宣戦の確認',paper:'新聞',result:'戦果報告',skill:'スキル',gen:'将軍',gone:'将軍の経歴書',wars:'戦況',log:'記録'};

// 各画面を開く手順。乱数の種を固定し、毎回同じ画面にする
const w=(p,t)=>p.waitForTimeout(t),a=(p,n,v)=>p.click(`[data-a="${n}"]${v!==undefined?`[data-v="${v}"]`:''}:visible >> nth=0`,{timeout:8000});
const start=async p=>{await p.evaluate(()=>{const f=WU.newGame;WU.newGame=(n,d)=>f(n,d,7)});await a(p,'start');await w(p,900)};
const tap=(p,name)=>p.evaluate(async n=>{const i=WU.M.findIndex(m=>m.n===n),z=()=>new Promise(r=>setTimeout(r,650));WU.map.focus(i);await z();WU.onTap(i);await z()},name);
const war=async p=>{await start(p);await p.evaluate(()=>{const S=WU.S;WU.declare('JPN','KOR');S.nw.length=0;S.N.JPN.mo=60000;S.R[WU.M.findIndex(m=>m.n==='福岡県')].m=260000;WU.M.forEach((m,j)=>{if(S.R[j].o==='KOR')S.R[j].m=18000})});await tap(p,'福岡県')};
const S={
 title:async p=>{await start(p);await p.reload();await w(p,600)},
 pick:async(p,W)=>{if(W<900)await p.evaluate(()=>{let e=document.querySelector('#ng');while(e.id!=='title'){for(let q=e.previousElementSibling;q;q=q.previousElementSibling)q.style.display='none';e=e.parentElement}});else await p.evaluate(()=>document.querySelector('[data-a=pn]:nth-of-type(5)').click())},
 map:start,
 own:async p=>{await start(p);await tap(p,'大阪府')},
 far:async p=>{await start(p);await tap(p,'慶尚南道')},
 nation:async p=>{await start(p);await a(p,'open','nation')},
 demo:async p=>{await S.nation(p);await a(p,'demo')},
 dip:async p=>{await start(p);await a(p,'open','dip')},
 nat:async p=>{await S.dip(p);await a(p,'nat')},
 declare:async p=>{await S.nat(p);await a(p,'act','war')},
 paper:async p=>{await S.declare(p);await p.click('#modal .red');await w(p,1500)},
 atk:async p=>{await war(p);await tap(p,'慶尚南道');await a(p,'atk')},
 result:async p=>{await S.atk(p);await w(p,700);await a(p,'doatk');await w(p,2500);await p.click('#battle [data-s="0"]')},
 skill:async p=>{await start(p);await a(p,'open','skill')},
 gen:async p=>{await start(p);await a(p,'open','gen')},
 gone:async p=>{await S.gen(p);await a(p,'gone')},
 wars:async p=>{await war(p);await a(p,'open','wars')},
 log:async p=>{await war(p);await a(p,'open','log')},
};

// ページの中で動く。いまの見た目を、値と絵を埋めこんだHTMLにする
async function grab(){
 const data=async u=>{const b=await (await fetch(u)).blob();return new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})};
 const src=document.querySelector('#app'),c=src.cloneNode(true),A=[src,...src.querySelectorAll('*')],B=[c,...c.querySelectorAll('*')],hid=[];
 A.forEach((e,i)=>{const o=B[i];
  if(getComputedStyle(e).display==='none'){hid.push(o);return}
  if(e.tagName==='CANVAS'){const m=document.createElement('img'),q=e.getBoundingClientRect();m.src=e.toDataURL('image/webp',.82);m.alt='';m.id=e.id;m.className=e.className;m.style.cssText=e.style.cssText+`;width:${q.width}px;height:${q.height}px`;o.replaceWith(m);return}
  if(e.tagName==='INPUT'){o.setAttribute('value',e.value);if(e.checked)o.setAttribute('checked','')}
  if(e.scrollTop>1)[...o.children].forEach((x,j)=>{if(!/sticky|absolute|fixed/.test(getComputedStyle(e.children[j]).position))x.style.translate=`0 -${e.scrollTop}px`})});
 hid.forEach(o=>o.remove());
 for(const m of c.querySelectorAll('img[src]'))if(!m.src.startsWith('data:'))m.src=await data(m.src);
 const base=document.querySelector('link[href$="style.css"]').href,flags=[],U={};let css=(await (await fetch(base)).text()).replace(/\/\*[\s\S]*?\*\//g,'');
 for(let i;(i=css.indexOf('@media'))>=0;){const o=css.indexOf('{',i),q=css.slice(i+6,o).trim();let d=1,j=o+1;for(;d;j++)d+=css[j]==='{'?1:css[j]==='}'?-1:0;css=css.slice(0,i)+(matchMedia(q).matches&&!/reduced-motion/.test(q)?css.slice(o+1,j-1):'')+css.slice(j)}
 for(const t of document.styleSheets)if(!t.href)for(const q of t.cssRules)if(q.selectorText&&q.selectorText.startsWith('.f-')&&c.querySelector(q.selectorText))flags.push(q.cssText);
 for(const m of css.matchAll(/url\("?([^")]+)"?\)/g))if(!m[1].startsWith('data:'))U[m[1]]=await data(new URL(m[1],base));
 css=css.replace(/url\("?([^")]+)"?\)/g,(q,u)=>U[u]?`url("${U[u]}")`:q);
 return{html:c.outerHTML,css,flags,font:[...document.querySelectorAll('link[href*="fonts.googleapis"]')].map(l=>l.href)};
}
const sheet=(r,W,H)=>r[0].css.split(/(url\("data:[^"]+"\))/).map((t,i)=>i%2?t:t.replace(/(-?[\d.]+)d?vh/g,(_,v)=>v*H/100+'px').replace(/(-?[\d.]+)d?vw/g,(_,v)=>v*W/100+'px')).join('')+`
html,body{height:auto!important;overflow:auto!important;background:#2b2e2c!important}
*{animation:none!important;transition:none!important}
.shot{position:relative;width:${W}px;height:${H}px;overflow:hidden}.shot>#app{width:${W}px;height:${H}px}
`+[...new Set(r.flatMap(x=>x.flags))].join('\n');
const head=(t,r,css)=>`<!DOCTYPE html>\n<html lang="ja"><head><meta charset="utf-8"><title>${t}</title><meta name="viewport" content="width=device-width,initial-scale=1">${[...new Set(r[0].font)].map(h=>`<link rel="stylesheet" href="${h.replace(/&/g,'&amp;')}">`).join('')}<style>${css}</style></head>`;

(async()=>{
 const srv=http.createServer((q,r)=>{const f=path.join(R,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)})});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const url=`http://127.0.0.1:${srv.address().port}/game/index.html`,b=await chromium.launch({proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1'}:undefined}),G={},bad=[],FONT={},FC=await b.newContext({ignoreHTTPSErrors:true});
 const jobs=SIZES.flatMap(z=>[...MAIN,...(z==='390x844'?MORE:[])].map(n=>[z,n]));
 await Promise.all([0,1,2,3,4].map(async()=>{for(let j;j=jobs.shift();){const[z,n]=j,[W,H]=z.split('x').map(Number);
  const c=await b.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:W<900,ignoreHTTPSErrors:true}),p=await c.newPage();await c.route(/fonts\.(googleapis|gstatic)\.com/,async q=>{const u=q.request().url(),f=await(FONT[u]=FONT[u]||FC.request.get(u,{headers:q.request().headers()}).then(async x=>({status:x.status(),headers:x.headers(),body:await x.body()})));await q.fulfill(f)});p.on('pageerror',e=>bad.push(z+n+e.message));
  await p.addInitScript(()=>localStorage.setItem('sekai2027ui',JSON.stringify({on:0})));await p.goto(url);await p.waitForFunction(()=>window.WU&&document.querySelector('#title').innerHTML);await p.evaluate(()=>document.fonts.ready);
  try{await S[n](p,W);await w(p,700);(G[z]=G[z]||{})[n]=await p.evaluate(grab)}catch(e){bad.push(`${z} ${n} ${e.message.split('\n')[0]}`)}await c.close()}}));
 await b.close();srv.close();
 if(bad.length){console.error(bad.join('\n'));process.exit(1)}
 fs.mkdirSync(path.join(OUT,'screens'),{recursive:true});
 for(const z of SIZES){const[W,H]=z.split('x').map(Number),r=MAIN.map(n=>G[z][n]);
  fs.writeFileSync(path.join(OUT,'screens',z+'.html'),head(`世界統一 主要画面 ${z}`,r,sheet(r,W,H)+`\nbody{display:flex;flex-wrap:wrap;gap:40px;padding:40px;margin:0}figure{margin:0}figcaption{color:#ecebe3;font:700 15px/2 sans-serif}`)+`<body>${MAIN.map((n,i)=>`<figure><figcaption>${NAME[n]}</figcaption><section class="shot" data-name="${NAME[n]}">${r[i].html}</section></figure>`).join('\n')}</body></html>\n`)}
 const L=[...MAIN,...MORE],r=L.map(n=>G['390x844'][n]);
 fs.writeFileSync(path.join(OUT,'prototype.html'),head('世界統一 画面の試作',r,sheet(r,390,844)+fs.readFileSync(path.join(__dirname,'prototype.css'),'utf8'))+`<body>
<div id="bar"><button type="button" id="bk">前の画面</button><b id="nm" aria-live="polite"></b><label><input type="checkbox" id="hs">押せる所を示す</label></div>
<main>${L.map((n,i)=>`<section class="shot" id="p-${n}" data-name="${NAME[n]}" hidden>${r[i].html}</section>`).join('\n')}</main>
<script>${fs.readFileSync(path.join(__dirname,'prototype.js'),'utf8')}</script></body></html>\n`);
 console.log('5サイズ×8画面と、試作'+L.length+'画面');
})();
