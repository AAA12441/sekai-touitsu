// 新聞の紙面。news.js が作った記事を1枚に組み、写真と地図を描く
(function(G){'use strict';const WU=G.WU,{NAT,M,nm,fmt}=WU,N=WU.news,S=()=>WU.S,me=()=>WU.S.me;
const len=x=>[...x].length,ymd=t=>`${2027+Math.floor(t/12)}年${t%12+1}月`,flag=c=>WU.mark(c,1);
// 縦の見出し。L:列の一覧 max:一番大きい字 h:使える高さ
const head=(L,max,h)=>`<h3 class="vh" style="font-size:${Math.max(17,Math.min(max,Math.floor(h/Math.max(...L.map(len))/1.04)))}px">${L.map(x=>`<span>${x}</span>`).join('')}</h3>`;
/* 続く記事。k:種類ごとの組み方 */
const BOX={
 art:a=>`<section class="tier">${head(a.h,25,150)}<p>${a.x}</p></section>`,
 col:a=>`<section class="tier col"><h3 class="vh">${a.h}</h3><p>${a.x}</p></section>`,
 note:a=>`<section class="note"><h3>${a.h}</h3><p>${a.x}</p></section>`,
 talk:a=>`<section class="talk"><h3>${a.h}</h3><div>${WU.face(a.c,a.g)}<p>「${a.x}」<small>${a.nm}将軍(${a.tr})</small></p></div></section>`,
 voice:a=>`<section><h3>${a.h}</h3>${a.L.map(([c,x])=>`<div class="say">${flag(c)}<p>「${x}」<small>${nm(c)}</small></p></div>`).join('')}</section>`,
 time:a=>`<section><h3>${a.h}</h3><ol class="${a.n?'big10':'line'}">${a.L.map(([t,x])=>`<li><b>${t}</b><span>${x}</span></li>`).join('')}</ol></section>`,
 rank:a=>`<section><h3>${a.h}</h3><table class="rk"><tr><th scope="col">順位</th><th scope="col">国</th><th scope="col">経済力</th><th scope="col">地域</th></tr>${a.L.map(([k,c,v,r,d])=>`<tr class="${c===me()?'on':''}"><td>${k}<small>${d>0?`▲${d}`:d<0?`▼${-d}`:'―'}</small></td><th scope="row">${flag(c)}${nm(c)}</th><td>${fmt(v)}</td><td>${fmt(r)}</td></tr>`).join('')}</table><p class="lab">▲▼は、一年前からの順位の動き</p></section>`,
 ads:a=>`<section class="ads" aria-label="広告">${a.L.map(([h,x])=>`<div><small>広告</small><strong>${h}</strong><span>${x}</span></div>`).join('')}</section>`};
// a:記事 t:発行した月 more:ゲームの数字の表
function html(a,t,more){const nn=N.NAME[me()],year=a.k!=='号外',b=len(a.b),V=year?a.h:[a.s],L=a.L||[],put=L.some(x=>x.k==='more');
 const pic=a.p?`<figure><canvas class="pic" role="img" aria-label="${a.c}"></canvas><figcaption>${a.c}</figcaption></figure>`:'',map=a.map?`<figure class="${a.mw?'world':''}"><canvas class="mapc" role="img" aria-label="地図。${a.mc}"></canvas><figcaption>${a.mc}</figcaption></figure>`:'';
 const box=x=>x.k==='more'?`<section>${more}</section>`:BOX[x.k](x),k=L.findIndex(x=>x.k==='art');
 return`<article class="np ${year?'year':''}"><div class="npd"><span>${ymd(t)}</span><span>${a.no?`第${a.no}号`:''}</span><b>${a.k}</b></div><h2 class="npb" style="font-size:min(${Math.min(50,Math.floor(300/b))}px,${(76/b).toFixed(2)}vw)"><span>${a.b}</span></h2>
 <div class="tier top"><div class="npn" style="font-size:${Math.min(27,Math.floor(230/len(nn)/1.15))}px">${nn}</div>${head(V,year?36:31,238)}${year?`<div class="nps">${a.s}</div>`:''}<p>${a.x}</p></div>
 ${year?map+pic:pic}${L.map((x,i)=>(!year&&i===k?map:'')+box(x)).join('')}${put||!more?'':`<section>${more}</section>`}</article>`}
// 縦書きの記事は、紙面の幅にちょうど収まる高さまで伸ばす
function tiers(el){for(const q of el.querySelectorAll('.np .tier')){const p=q.querySelector('p');for(let h=q.classList.contains('top')?252:128;h<900;h+=6){q.style.height=h+'px';if(p.scrollWidth<=p.clientWidth+1&&[...q.children].every(c=>c===p||c.scrollHeight<=c.clientHeight+1))break}}}
/* 記事の順を変えずにページへ分ける。h:記事の高さ H:1面の高さ d:2面からの欄外の高さ。面の数を一番少なくし、その中で余白をそろえる。返すのは各ページの最初の番号 */
function split(h,H,d){const n=h.length,B=[[0,0,0]];for(let j=1;j<=n;j++){let sum=0;for(let i=j-1;i>=0;i--){sum+=h[i];const e=H-(i?d:0)-sum;if(e<0&&i<j-1)break;const c=[B[i][0]+1,B[i][1]+e*e,i],b=B[j];if(!b||c[0]<b[0]||c[0]===b[0]&&c[1]<b[1])B[j]=c}}
 const o=[];for(let j=n;j>0;j=B[j][2])o.unshift(B[j][2]);return o}
const HD=36,mk=(c,L=[])=>{const e=document.createElement('div');e.className=c;e.append(...L);return e};
// 組んだ記事を、画面に収まるページに分ける。写真と地図は、余ったところまで大きくする
function fit(el){const A=el.querySelector('.np'),nn=A.querySelector('.npn').textContent,date=A.querySelector('.npd span').textContent;
 // 見出しがいくつもある表は、見出しごとに分ける
 for(const q of A.querySelectorAll('section')){let g=q,h=0;for(const c of[...q.children]){if(c.tagName==='H3'&&h++){const x=document.createElement('section');g.after(x);g=x}if(g!==q)g.append(c)}}
 const K=[...A.children],B=[mk('blk',K.slice(0,3)),...K.slice(3).map(x=>mk('blk',[x]))];A.append(...B);tiers(el);
 const H=A.clientHeight,ht=b=>Math.ceil(b.getBoundingClientRect().height),
  // コラムと広告は、余白のある面へ回す
  fl=b=>b.matches(':has(>.col),:has(>.ads)'),mid=B.filter(b=>!fl(b)),at=split(mid.map(ht),H,HD),G=at.map((a,k)=>mid.slice(a,at[k+1])),left=G.map((L,k)=>H-(k?HD:0)-L.reduce((x,b)=>x+ht(b),0));
 for(const b of B.filter(fl)){const h=ht(b);let k=left.reduce((m,e,j)=>j&&e>=h&&(m<0||e>left[m])?j:m,-1);if(k<0){k=G.push([])-1;left.push(H-HD)}G[k].push(b);left[k]-=h}
 const n=G.length;
 for(const c of A.querySelectorAll('canvas'))c.dataset.h=c.clientHeight;
 const P=G.map((L,k)=>{const q=mk('pg',L);if(k){const t=mk('pgh');t.innerHTML=`<b>${k+1}面</b><span>${nn}</span><span>${date}</span>`;q.prepend(t)}
  let e=left[k];if(e<0){const z=(H-(k?HD:0))/(H-(k?HD:0)-e);L.forEach(b=>b.style.zoom=z)}
  const C=L.map(b=>b.querySelector('canvas')).filter(Boolean);C.forEach((c,i)=>{const now=+c.dataset.h,add=Math.max(0,Math.min(e/(C.length-i),now*(c.className==='pic'?1:.9)));c.dataset.h=now+add;e-=add});
  // まだ余るときは、表と年表の行の間を広げ、残りを記事の間に分ける
  const R=L.reduce((x,b)=>x+b.querySelectorAll('li,tr,.kv,.say').length,0),pad=R&&e>40?Math.min(9,Math.floor((e-40)/R/2)):0;q.style.setProperty('--row',pad+'px');e-=pad*2*R;q.style.setProperty('--gap',Math.max(0,Math.min(34,Math.floor(e/L.length)))+'px');
  q.dataset.e=Math.round(e);return q});
 A.append(...P);for(const c of A.querySelectorAll('canvas'))c.style.height=c.dataset.h+'px';A.setAttribute('aria-roledescription','めくれる紙面');return n}
/* 紙をめくる。縦書きの新聞は右とじなので、左の端を右へめくると次の面が出る。el:紙面の入れもの snd:音を鳴らす(つまむと 'lift'、めくれると 'page') now:開いておく面 */
function book(el,snd,now=0){const A=el.querySelector('.np'),P=[...A.querySelectorAll('.pg')],n=P.length,W=()=>A.clientWidth,H=()=>A.clientHeight,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,nav=el.querySelector('.pgn');let i=Math.min(now,n-1),T=null,raf=0;
 const next=nav&&nav.querySelector('[data-p="1"]'),prev=nav&&nav.querySelector('[data-p="-1"]'),no=nav&&nav.querySelector('.pgno');
 const show=()=>{P.forEach((q,k)=>{q.style.clipPath='';q.style.zIndex='';q.classList.toggle('on',k===i);q.inert=k!==i});if(nav){nav.classList.toggle('one',n<2);next.disabled=i===n-1;prev.disabled=i===0;no.innerHTML=`<span class="sr">全${n}面の${i+1}面</span>${P.map((q,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}`}};
 // めくり始める。d:1なら次の面、-1なら前の面。めくれる紙は、いつも若いほうの面
 const begin=d=>{const a=d>0?i:i-1;if(a<0||a+1>=n)return null;const up=P[a],F=mk('fl'),C=up.cloneNode(true),I=mk('fli',[C]),D=mk('fs');C.style.clipPath='';F.setAttribute('aria-hidden','true');C.inert=true;C.classList.add('on');F.append(I);P[a+1].classList.add('on');up.classList.add('on');up.style.zIndex=2;A.append(D,F);return T={d,a,up,F,I,D,p:d>0?0:1,s:1}};
 // p:めくれた割合。折り目の線で紙を切り、折り目の左を線対称に折り返す
 const set=p=>{const w=W(),h=H();T.p=p=Math.max(0,Math.min(1,p));const o=T.s*.3*Math.sin(Math.PI*Math.min(1,p*1.15+.02))*(1-p),f=p*w,x=Math.sin(o),y=Math.cos(o),c=T.s>0?h:0,cy=c?h*.62:h*.38,K=2*(w+h);
  const poly=k=>`polygon(${[[f+x*K,cy+y*K],[f-x*K,cy-y*K],[f-x*K+k*y*K,cy-y*K-k*x*K],[f+x*K+k*y*K,cy+y*K-k*x*K]].map(q=>q.map(v=>v.toFixed(1)+'px').join(' ')).join(',')})`;
  T.up.style.clipPath=poly(1);T.F.style.clipPath=poly(-1);
  const a=2*x*x-1,b=2*x*y,e=2*y*y-1;T.F.style.transform=`matrix(${a},${b},${b},${e},${f-a*f-b*cy},${cy-b*f-e*cy})`;
  T.F.style.setProperty('--g',`linear-gradient(${Math.PI/2-o}rad,#0000 calc(50% - 90px),#1c1b1822 calc(50% - 34px),#fff8 calc(50% - 14px),#1c1b1855 50%)`);
  T.F.style.setProperty('--x',f-K/2+'px');T.F.style.setProperty('--y',cy-K/2+'px');T.F.style.setProperty('--k',K+'px');
  T.D.style.transform=`translate(${f-46}px,${cy-K/2}px) rotate(${-o}rad)`;T.D.style.height=K+'px';T.D.style.opacity=Math.min(1,p*6,(1-p)*6)};
 const end=()=>{cancelAnimationFrame(raf);if(!T)return;const t=T;T=null;i=t.to??i;t.F.remove();t.D.remove();show()};
 // p から g まで、残りの長さに合わせた速さで動かす
 const run=(g,ms=460,done=end)=>{const a=T.p,t0=performance.now(),D=calm?0:Math.max(240,ms*Math.abs(g-a));T.to=g===1?T.a+1:g===0?T.a:i;const f=t=>{if(!T)return;const k=D?Math.min(1,Math.max(0,t-t0)/D):1;set(a+(g-a)*(k<.5?2*k*k:1-2*(1-k)**2));if(k<1)raf=requestAnimationFrame(f);else done()};if(D)raf=requestAnimationFrame(f);else done()};
 const go=d=>{end();if(!begin(d))return;snd('page');run(d>0?1:0)};
 let g=null;
 A.onpointerdown=e=>{if(!e.isPrimary||e.button)return;end();const b=A.getBoundingClientRect();g={x:e.clientX,y:e.clientY-b.top,l:e.clientX-b.left,t:e.timeStamp,v:0,px:e.clientX,m:0};try{A.setPointerCapture(e.pointerId)}catch{}};
 A.onpointermove=e=>{if(!g||!e.isPrimary)return;const dx=e.clientX-g.x,dt=e.timeStamp-g.t;if(dt>0){g.v=.6*g.v+.4*(e.clientX-g.px)/dt;g.px=e.clientX;g.t=e.timeStamp}
  if(!g.m){if(Math.hypot(dx,e.clientY-A.getBoundingClientRect().top-g.y)<8)return;g.m=1}
  if(!T&&Math.abs(dx)>=8&&!g.no){if(begin(dx>0?1:-1)){T.s=g.y>H()/2?1:-1;snd('lift')}else g.no=1}
  if(T)set(T.d>0?dx/W()*1.05:1+dx/W()*1.05)};
 A.onpointerup=e=>{if(!g||!e.isPrimary)return;const q=g;g=null;if(T){const v=e.timeStamp-q.t>90?0:q.v,fwd=v>.35?1:v<-.35?0:T.d>0?+(T.p>.28):+(T.p>.72);if((T.d>0)===!!fwd)snd('page');run(fwd)}else if(!q.m)go(q.l<W()/2?1:-1)};
 A.onpointercancel=()=>{if(!g)return;g=null;if(T)run(T.d>0?0:1)};
 if(nav)nav.onclick=e=>{const b=e.target.closest('[data-p]');if(b&&!b.disabled)go(+b.dataset.p)};
 show();
 // 開いたときに、左下の端を少し持ち上げて、めくれることを知らせる
 return{at:()=>i,stop:end,hint:()=>{if(!calm&&n>1&&!T&&!g&&begin(1))run(.13,2600,()=>{if(T)run(0,2600)})}}}
// 写真と地図を描く
function draw(el,a){const p=el.querySelector('.pic'),m=el.querySelector('.mapc');if(p)photo(p,a);if(m)WU.map.print(m,a.map)}
// 戦闘画面の舞台を、音を止めて少しだけ進めた1枚を使う。装備は、自国から見える部隊の分だけを写す。白黒は style.css
function photo(cv,a){const s=S(),n=a.n||me(),R=WU.regs(n),f=R.find(i=>WU.nb(i).some(j=>s.R[j].o===a.foe)),i=f??(s.N[n].cap>=0?s.N[n].cap:M.findIndex((r,j)=>s.own0[j]===n));
 const kit=c=>{const by={};for(const j of WU.regs(c))if(WU.seen(me(),j))for(const k in s.R[j].e)if(!k.startsWith('nav')){const g=k.slice(0,-1),x=by[g]=by[g]||[g,1,0];x[1]=Math.max(x[1],+k.slice(-1));x[2]+=s.R[j].e[k]}return[['inf',s.N[c].rs.inf,1],...Object.values(by).filter(x=>x[2]>0)]};
 const calm=a.p==='calm',won=a.p!=='lost',out=WU.snd.out;WU.snd.out=()=>null;
 try{const v=WU.battleScene(cv,{t:M[i].t,seed:i,sea:false,navy:false,atkL:a.p!=='lost',col:[NAT[n][2],NAT[a.foe][2]],kit:[kit(n),calm?[]:kit(a.foe)],men:[1e4,calm?0:1e4],took:!calm&&a.p!=='war',calm:true}),st={dt:.1,sp:1,p:.5,fr:.5,mf:[1,1],al:1,ar:1,over:false,winL:won};
  for(let k=0;k<18;k++)v.frame(st);if(a.p==='won'||a.p==='lost'){Object.assign(st,{over:true,fr:won?.8:.2,mf:won?[1,.2]:[.2,1]});for(let k=0;k<22;k++)v.frame(st)}}
 finally{WU.snd.out=out}}
Object.assign(N,{html,fit,split,book,draw});
})(globalThis);
