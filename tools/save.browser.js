// セーブの自動テスト。使い方: node tools/save.browser.js(Playwright と Chromium が要る)
// iPhone の localStorage は全部で約5MB(1文字2バイト)まで。長く遊んだセーブ3つが入りきらないことを、同じ上限をまねて調べる
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),MIME={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',png:'image/png',webp:'image/webp'};
const serve=()=>new Promise(r=>{const s=http.createServer((q,a)=>fs.readFile(path.join(ROOT,decodeURIComponent(q.url.split('?')[0])),(e,d)=>{a.writeHead(e?404:200,{'content-type':MIME[q.url.split('?')[0].split('.').pop()]||'application/octet-stream'});a.end(e?'':d)})).listen(0,'127.0.0.1',()=>r(s))});
const limit=()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){let n=(k.length+String(v).length)*2;for(let i=0;i<this.length;i++){const x=this.key(i);if(x!==k)n+=(x.length+this.getItem(x).length)*2}if(n>5*1024*1024)throw new DOMException('full','QuotaExceededError');set.call(this,k,v)}};
// IndexedDB が開けない端末
const noIdb=()=>{IDBFactory.prototype.open=()=>{throw new DOMException('x','UnknownError')}};
const KEYS=['sekai2027','sekai2027-2','sekai2027-3'];
(async()=>{const sv=await serve(),url=`http://127.0.0.1:${sv.address().port}/game/index.html`,b=await chromium.launch(),bad=[];
 const run=async(name,init,f)=>{const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));for(const i of init)await p.addInitScript(i);
  const ok=(x,t)=>{if(!x)bad.push(`${name}: ${t}`)},ready=()=>p.waitForFunction(()=>window.WU&&document.querySelector('#title').innerHTML),wait=()=>p.waitForTimeout(700),press=(a,v)=>p.evaluate(([a,v])=>{const q=[...document.querySelectorAll(`[data-a="${a}"]`)].find(x=>v===undefined||x.dataset.v===String(v));if(!q)throw Error('ボタンがない '+a+' '+v);q.click()},[a,v]);
  const x={p,ok,ready,wait,press,ls:()=>p.evaluate(K=>K.map(k=>(localStorage.getItem(k)||'').length),KEYS),
   // 3つのセーブを、n 文字ずつ増やした状態にして開き直す
   seed:async(L)=>{await p.goto(url);await ready();await p.evaluate(({L,KEYS})=>{L.forEach((n,i)=>{if(n<0)return;WU.newGame(['JPN','USA','CHN'][i],1,i+1);WU.S.t=i+1;WU.S.pad='x'.repeat(n);localStorage.setItem(KEYS[i],JSON.stringify(WU.S))});WU.S=null},{L,KEYS});await p.reload();await ready();await wait()},
   go:async i=>{await press('cont',i);await p.waitForFunction(()=>document.querySelector('#title').hidden);await wait()},
   // いまの資金を書き換え、設定から戻る(ここで保存される)
   mark:async m=>{await p.evaluate(m=>{WU.S.N[WU.S.me].mo=m;document.querySelector('#modal').hidden=true},m);await press('open','nation');await press('sec','set');await press('quit');await wait()},
   again:async()=>{await p.reload();await ready();await wait()},mo:()=>p.evaluate(()=>Math.round(WU.S.N[WU.S.me].mo)),me:()=>p.evaluate(()=>WU.S.me),rows:()=>p.locator('#title [data-a=cont]:not(.ct)').count()};
  try{await f(x)}catch(e){ok(false,e.message.split('\n')[0])}ok(!errs.length,errs.join(' / '));await c.close();console.log((bad.some(z=>z.startsWith(name+':'))?'✗ ':'✓ ')+name)};
 await Promise.all([
 run('上限いっぱいの端末でも、育ったセーブを保存して開き直せる',[limit],async x=>{await x.seed([250000,250000,250000]);x.ok(await x.rows()===3,'前の版のセーブ3つが並ばない');
  for(const i of[0,1,2]){await x.go(i);x.ok(await x.me()===['JPN','USA','CHN'][i],`セーブ${i+1}の国が違う`);await x.p.evaluate(()=>{WU.S.pad='x'.repeat(1500000)});await x.mark(1000+i);await x.again()}
  for(const i of[0,1,2]){await x.go(i);x.ok(await x.mo()===1000+i,`セーブ${i+1}が保存されていない`);await x.again()}
  x.ok((await x.ls()).every(n=>!n),'古い置き場所に残っている')}),
 run('IndexedDB を使えない端末では、これまでの場所に保存する',[limit,noIdb],async x=>{await x.seed([1000,-1,-1]);await x.go(0);await x.mark(777);await x.again();await x.go(0);x.ok(await x.mo()===777,'保存されていない')}),
 run('どこにも書けないときは知らせ、遊んでいるあいだは消えない',[limit,noIdb],async x=>{await x.seed([1000,-1,-1]);await x.go(0);await x.p.evaluate(()=>{WU.S.pad='x'.repeat(3e6)});await x.mark(555);x.ok(/保存できない/.test(await x.p.locator('#toast').textContent()),'知らせが出ない');await x.go(0);x.ok(await x.mo()===555,'タイトルから戻ると消える')}),
 run('設定の「いま保存する」で保存し、結果が出る',[limit],async x=>{await x.seed([1000,-1,-1]);await x.go(0);await x.p.evaluate(()=>{WU.S.N.JPN.mo=4321;document.querySelector('#modal').hidden=true});await x.press('open','nation');await x.press('sec','set');await x.press('save');await x.wait();x.ok(/セーブ1に保存した/.test(await x.p.locator('#toast').textContent()),'結果が出ない');await x.again();await x.go(0);x.ok(await x.mo()===4321,'保存されていない')}),
 ...['corps-v2.38','theater-v3.4'].map(f=>run(`軍団や方面軍があった前の版のセーブ(${f})を開くと、兵を減らさずに解いて、続けて遊べる`,[],async x=>{const T=require('zlib').gunzipSync(fs.readFileSync(path.join(__dirname,`fixtures/${f}.json.gz`))).toString(),O=JSON.parse(T),men=O.R.filter(r=>r.o===O.me).reduce((t,r)=>t+r.m,0);await x.p.goto(url);await x.ready();await x.p.evaluate(([k,t])=>localStorage.setItem(k,t),[KEYS[0],T]);await x.p.reload();await x.ready();await x.wait();await x.go(0);const look=()=>x.p.evaluate(()=>({k:['am','ta','ar','af','wa','ak','th'].filter(k=>k in WU.S),r:WU.S.R.some(r=>'ar' in r||'th' in r),inv:!!WU.S.inv,x:WU.S.log.some(l=>/方面軍はなくなり/.test(l.x)),m:WU.regs(WU.S.me).reduce((t,i)=>t+WU.S.R[i].m,0)})),r=await look();x.ok(!r.k.length&&!r.r,'古い所属が残っている '+r.k);x.ok(!r.inv,'自動侵攻が勝手に始まった');x.ok(r.x,'方面軍がなくなった知らせがない');x.ok(Math.abs(r.m-men)<1,`兵の数が変わった ${men}→${r.m}`);await x.mark(999);await x.again();await x.go(0);const r2=await look();x.ok(!r2.k.length&&!r2.r&&!r2.inv,'保存し直すと所属が戻る')})),
 run('別の画面で進めたセーブは、新しいほうを開く',[],async x=>{await x.seed([1000,-1,-1]);const q=await x.p.context().newPage();await q.goto(url);await q.waitForFunction(()=>window.WU&&document.querySelector('#title [data-a=cont]'));await x.go(0);await x.mark(888);await q.evaluate(()=>document.querySelector('#title [data-a=cont]').click());await q.waitForFunction(()=>document.querySelector('#title').hidden);x.ok(await q.evaluate(()=>Math.round(WU.S.N.JPN.mo))===888,'古いほうが開く')})
 ]);
 await b.close();sv.close();if(bad.length){console.log(bad.join('\n'));process.exit(1)}console.log('セーブのテストは全部通った')})();
