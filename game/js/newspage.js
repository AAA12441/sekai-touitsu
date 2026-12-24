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
 ${year?map+pic:pic}${L.map((x,i)=>(!year&&i===k?map:'')+box(x)).join('')}${put?'':more}</article>`}
// 縦書きの記事は、紙面の幅にちょうど収まる高さまで伸ばす
function fit(el){for(const q of el.querySelectorAll('.np .tier')){const p=q.querySelector('p');for(let h=q.classList.contains('top')?252:128;h<900;h+=6){q.style.height=h+'px';if(p.scrollWidth<=p.clientWidth+1&&[...q.children].every(c=>c===p||c.scrollHeight<=c.clientHeight+1))break}}}
// 写真と地図を描く
function draw(el,a){const p=el.querySelector('.pic'),m=el.querySelector('.mapc');if(p)photo(p,a);if(m)WU.map.print(m,a.map)}
// 戦闘画面の舞台を、音を止めて少しだけ進めた1枚を使う。装備は、自国から見える部隊の分だけを写す。白黒は style.css
function photo(cv,a){const s=S(),n=a.n||me(),R=WU.regs(n),f=R.find(i=>WU.nb(i).some(j=>s.R[j].o===a.foe)),i=f??(s.N[n].cap>=0?s.N[n].cap:M.findIndex((r,j)=>s.own0[j]===n));
 const kit=c=>{const by={};for(const j of WU.regs(c))if(WU.seen(me(),j))for(const k in s.R[j].e)if(!k.startsWith('nav')){const g=k.slice(0,-1),x=by[g]=by[g]||[g,1,0];x[1]=Math.max(x[1],+k.slice(-1));x[2]+=s.R[j].e[k]}return[['inf',s.N[c].rs.inf,1],...Object.values(by).filter(x=>x[2]>0)]};
 const calm=a.p==='calm',won=a.p!=='lost',out=WU.snd.out;WU.snd.out=()=>null;
 try{const v=WU.battleScene(cv,{t:M[i].t,seed:i,sea:false,navy:false,atkL:a.p!=='lost',col:[NAT[n][2],NAT[a.foe][2]],kit:[kit(n),calm?[]:kit(a.foe)],men:[1e4,calm?0:1e4],took:!calm&&a.p!=='war',calm:true}),st={dt:.1,sp:1,p:.5,fr:.5,mf:[1,1],al:1,ar:1,over:false,winL:won};
  for(let k=0;k<18;k++)v.frame(st);if(a.p==='won'||a.p==='lost'){Object.assign(st,{over:true,fr:won?.8:.2,mf:won?[1,.2]:[.2,1]});for(let k=0;k<22;k++)v.frame(st)}}
 finally{WU.snd.out=out}}
Object.assign(N,{html,fit,draw});
})(globalThis);
