// 地図の下に出すお知らせの帯と、その一覧・履歴
// 国勢の「注意」(ui.js の ntcs)に、首都・前線・方面軍のことを足し、緊急・注意・お知らせの3段階に分けて出す
// 見るだけの部品で、ゲームの状態は変えない。既読と履歴は uiPrefs.js の覚え書きに、セーブごとに置く
(function(G){'use strict';const WU=G.WU,M=WU.M,$=s=>document.querySelector(s),GI=WU.glyph,fmt=WU.fmt,nm=WU.nm;let X=null,ev=[];
const S=()=>WU.S,me=()=>S().me,LV=['','お知らせ','注意','緊急'],KEEP=60;
// 種類。設定で入り切りする
const KIND={attack:'nwar',declare:'nwar',move:'nwar',def:'nwar',capital:'nwar',lost:'nwar',tension:'neco',money:'neco',draft:'neco',capture:'neco',ally:'ndip',coalition:'ndip',base:'ndip',layers:'ncorps'};
// 隣の地域にいる、見えている敵の兵の合計
const near=i=>WU.nb(i).reduce((a,j)=>{const r=S().R[j];return a+(WU.war(r.o,me())&&WU.seen(me(),j)?r.m:0)},0);
function extra(){const n=me(),L=[],add=(l,g,t,y,a,v='')=>L.push({l,g,t,y,a,v}),c=S().N[n].cap;
 if(WU.enemies(n).length){let w=null;
  for(const i of WU.regs(n)){const e=near(i),m=S().R[i].m;if(!e)continue;if(i===c){if(e>m)add(3,'capital',`首都${M[i].n}に敵が迫っている`,`隣の敵 ${fmt(e)}人・守備兵 ${fmt(m)}人`,'jump',i)}else if(e>=5000&&e>m*2&&(!w||e-m>w.e-w.m))w={i,e,m,k:(w?w.k:0)+1};else if(w&&e>=5000&&e>m*2)w.k++}
  if(w)add(w.e>=30000?3:2,'def',`${M[w.i].n}の前に敵の大軍がいる`,`隣の敵 ${fmt(w.e)}人・守備兵 ${fmt(w.m)}人${w.k>1?`。ほか${w.k-1}地域も手薄`:''}`,'jump',w.i)}
 const U=WU.army;if(S().ta){const A=U.list(),rq=S().ta.rq.filter(q=>!q.ok);if(rq.length)add(2,'layers',`方面軍が許可を待っている ${rq.length}件`,(U.get(rq[0].a)||{}).nm||'','amls');
  const Q=A.flatMap(a=>{const w=WU.amv.issues(a).filter(z=>z[1]>1)[0];return w?[[a,w]]:[]}).sort((p,q)=>q[1][1]-p[1][1]);if(Q.length)add(Q[0][1][1]>2&&WU.enemies(n).length?3:2,'layers',Q.length>1?`問題のある方面軍 ${Q.length}個`:`${Q[0][0].nm}に問題がある`,`${Q.length>1?Q[0][0].nm+':':''}${Q[0][1][0]}`,Q.length>1?'amls':'ammap',Q.length>1?'':Q[0][0].id);
  const win=A.flatMap(a=>a.ln.filter(l=>l.s==='win'&&l.t1===S().t-1).map(l=>[a,l]))[0];if(win)add(1,'layers',`${win[0].nm}が作戦に成功した`,U.goalX(win[1]),'ammap',win[0].id)}
 return L}
// 月を進めたときに起きたこと。その月のあいだだけ出す
function month(b){const t=S().t;ev=[];const lost=b.own.filter(i=>S().R[i].o!==me());for(const i of lost.sort((a,b)=>WU.value(b)-WU.value(a)).slice(0,3))ev.push({t0:t,l:WU.value(i)>=1||M[i].t==='c'?3:2,g:'lost',t:`${M[i].n}を失った`,y:`いまは${nm(S().R[i].o)}の領土`,a:'jump',v:i});
 const J=[...new Set(b.mv.map(f=>f.j))].filter(j=>S().R[j].o===me());if(J.length)ev.push({t0:t,l:1,g:'move',t:`${M[J[0]].n}${J.length>1?`など${J.length}地域`:''}に部隊が着いた`,y:'',a:'jump',v:J[0]});
 const sk=WU.SKS.filter(k=>WU.has(me(),k)&&!b.sk.includes(k));for(const k of sk.slice(0,2))ev.push({t0:t,l:1,g:'research',t:`「${(WU.SK[k]||WU.CIV[k]).n}」を身につけた`,y:'',a:'open',v:'skill'})}
// 月を進める前に控えておくこと
const before=()=>({own:WU.regs(me()).slice(),sk:WU.SKS.filter(k=>WU.has(me(),k))});
const key=q=>[q.a,q.v,q.t.replace(/[\d,.]+[万億兆]?/g,'')].join('|'),allow=q=>{const k=KIND[q.g];return!k||WU.prefs.on(k)};
const all=()=>!X||!S()?[]:[...X.ntcs(),...extra(),...ev.filter(e=>e.t0===S().t)].filter((q,i,L)=>L.findIndex(z=>key(z)===key(q))===i).sort((a,b)=>b.l-a.l);
const mem=()=>WU.prefs.mem('nt',{d:{},ac:[],h:[]});
let cur=[];
// 一覧を作り直し、新しく出たものを履歴に足す。条件がなくなったものの既読は消すので、次に起きたときはまた出る
function update(){if(!X||!S()||S().end||!$('#title').hidden){const e=$('#notes');if(e)e.hidden=true;return}
 cur=all();const o=mem(),ks=cur.map(key),d={};for(const k in o.d)if(ks.includes(k))d[k]=o.d[k];const add=cur.filter((q,i)=>!o.ac.includes(ks[i])).map(q=>({m:S().t,l:q.l,g:q.g,t:q.t,y:q.y,a:q.a,v:q.v}));
 if(add.length||ks.length!==o.ac.length||ks.some((k,i)=>k!==o.ac[i])||Object.keys(d).length!==Object.keys(o.d).length)WU.prefs.put('nt',{d,ac:ks,h:[...add,...o.h].slice(0,KEEP)});draw()}
const fresh=()=>{const d=mem().d,top=WU.prefs.on('ntop');const gd=!$('#guide').hidden;return cur.filter(q=>!(gd&&q.l===1&&q.g==='research')&&allow(q)&&(!top||q.l===3)&&!(d[key(q)]>=q.l))};
function draw(){const e=$('#notes');if(!e)return;if(WU.run.on())return WU.run.draw();const L=fresh(),q=L[0];if(!q){e.hidden=true;e.innerHTML='';X.dock();return}
 const h=`<button class="nb l${q.l}" data-a="ngo" data-v="0">${GI(q.g==='lost'?'capture':q.g)}<span><strong><em>${LV[q.l]}</em>${q.t}</strong>${q.y?`<small>${q.y}</small>`:''}</span></button>${L.length>1?`<button class="nn" data-a="nlist" aria-label="お知らせをすべて見る。${L.length}件">${L.length}件</button>`:''}<button class="x" data-a="nhide" data-v="0" aria-label="このお知らせを閉じる">${GI('close')}</button>`;
 if(e.innerHTML!==h)e.innerHTML=h;e.hidden=false;X.dock()}
const seen=L=>{const o=mem(),d={...o.d};for(const q of L)d[key(q)]=q.l;WU.prefs.put('nt',{...o,d});draw()},go=q=>{X.A[q.a](String(q.v))};
const row=(q,i,x='')=>`<button class="ntc l${q.l}" data-n="${i}">${GI(q.g==='lost'?'capture':q.g)}<span>${q.t}${q.y||x?`<small>${[x,q.y].filter(Boolean).join('・')}</small>`:''}</span><span class="goto"></span></button>`;
function list(){const d=mem().d;X.modal(`<h2>お知らせ</h2>${[3,2,1].map(l=>{const Q=cur.filter(q=>q.l===l);return Q.length?`<h3>${LV[l]} ${Q.length}件</h3>${Q.map(q=>row(q,cur.indexOf(q),d[key(q)]>=q.l?'確認済み':'')).join('')}`:''}).join('')||'<p>いまお知らせはない。</p>'}<p class="lab">過ぎたものは「記録」の「通知」で見られる。</p>`,[['すべて確認済みにする',()=>seen(cur),'sub'],['閉じる',null,'sub']]);
 $('#modal>div').onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;const q=cur[+b.dataset.n];$('#modal').hidden=true;seen([q]);go(q)}}
// 「記録」の「通知」
const safe=q=>!['amo','ammap'].includes(q.a)||!!WU.army.get(q.v),past=()=>{const h=mem().h;return h.length?h.map((q,i)=>`${i&&h[i-1].m===q.m?'':`<h3>${2027+Math.floor(q.m/12)}年${q.m%12+1}月</h3>`}<button class="ntc l${q.l}" data-a="npast" data-v="${i}" ${safe(q)?'':'disabled'}>${GI(q.g==='lost'?'capture':q.g)}<span>${q.t}<small>${[LV[q.l],safe(q)?q.y:'この方面軍はもうない'].filter(Boolean).join('・')}</small></span><span class="goto"></span></button>`).join(''):'<p>まだ通知はない。</p>'};
function init(x){X=x;return{ngo:()=>{const q=fresh()[0];if(q){seen([q]);go(q)}},nlist:list,nhide:()=>{const q=fresh()[0];if(q)seen([q])},npast:v=>{const q=mem().h[+v];if(q&&safe(q))go(q)}}}
WU.notices={all,init,update,draw,list,past,month,before,LV,reset:()=>{ev=[];cur=[]},now:()=>cur,near};
})(globalThis);
