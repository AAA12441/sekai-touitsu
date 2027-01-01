// 国を相手にする操作の画面。自動侵攻の枠・降伏勧告・自主併合の申し出・統合でできた国の案内
// 何が起きるかは invade.js と nations.js が決める。ここは見せることと、押されたときに行うことだけを受け持つ
(function(G){'use strict';const WU=G.WU,I=WU.invade,X=WU.nations,GI=WU.glyph,nm=WU.nm,man=WU.man,fmt=x=>WU.fmt(Math.round(x)),$=s=>document.querySelector(s);let K=null,later=new Set;
const S=()=>WU.S,me=()=>S().me,kv=(a,b,c='')=>`<div class="kv"><span>${a}</span><b${c?` class="${c}"`:''}>${b}</b></div>`,sgn=x=>(x>0?'+':x<0?'−':'±')+fmt(Math.abs(x)),ym=t=>`${2027+Math.floor(t/12)}年${t%12+1}月`,pw=r=>r>=10?Math.round(r):r.toFixed(1);
/* 自動侵攻 */
const ok=n=>n!==me()&&WU.war(n,me()),BAD=new Set(['weak','money','sea','none']);
// 地域の画面のボタン。始める・止めるを1回で
function btn(n){if(!ok(n))return'';const x=I.of(n),no=x?'':I.no(n);return`<button class="btn sub w" data-a="${x?'invno':'invgo'}" data-v="${n}" ${no?'disabled':''}>${GI(x?'close':'front')}${x?'自動侵攻を停止':'自動侵攻を開始'}<small>${no||(x?`${nm(n)}・${I.ST[x.st][0]}`:`${nm(n)}を、毎月自動で攻める`)}</small></button>`}
// 国の画面の枠
function war(n){if(!ok(n))return'';const x=I.of(n);if(!x)return`<h3>自動侵攻</h3><p class="lab">毎月、守りを残しながら、勝てる所から攻める。宣戦・講和・徴兵は行わない。</p>${btn(n)}`;const[t,d]=I.ST[x.st],m=x.m,s=x.s;
 return`<h3>自動侵攻</h3>${kv(`現在の状況${WU.gloss.b('inv')}`,t,BAD.has(x.st)?'warn':'')}<p class="lab">${x.why||d}</p>${kv('今月の占領',`${m.c}地域<small>(攻撃${m.a}回・${m.w}勝${m.l}敗)</small>`)}${kv('今月の損害',`${fmt(m.x)}人`)}${s.a>m.a?kv('開始からの合計',`${s.c}地域・${s.w}勝${s.l}敗<small>(損害 ${fmt(s.x)}人)</small>`):''}${btn(n)}`}
// 軍事の画面。交戦中の国を国力の小さい順に並べる
function wars(){const E=WU.enemies(me());if(!E.length)return'';const k=me(),L=E.map(n=>[n,WU.est(k,n)]).sort((a,b)=>!!I.of(b[0])-!!I.of(a[0])||a[1]-b[1]),on=I.list().length,row=([n])=>{const x=I.of(n);return`<button class="row" data-a="nat" data-v="${n}">${K.mark(n,1)}<span>${nm(n)}<small>残り${WU.regs(n).length}地域</small></span><span class="r">${x?I.ST[x.st][0]:'見る'}</span></button>`};
 return`<h3>自動侵攻</h3>${L.slice(0,4).map(row).join('')}${L.length>4?K.fold('invl',`<span>ほかの交戦国<small>${L.length-4}か国</small></span>`,L.slice(4).map(row).join('')):''}<div class="btns">${on<E.length?`<button class="btn sub" data-a="invall">${GI('front')}${E.length>1?'すべての国へ開始':'自動侵攻を開始'}</button>`:''}${on?`<button class="btn sub" data-a="invoff">${GI('close')}${on>1?'すべて停止':'停止'}</button>`:''}</div>`}
/* 降伏勧告 */
function call(n){if(!ok(n))return'';const no=X.callNo(n),c=X.callP(n),wx=Math.round(c.we),[got,all]=WU.draftGuess(n,me()),li=(L,m)=>L.slice(0,4).map(z=>`<li${m?' class="m"':''}>${z[1]}</li>`).join('');
 return`<h3>降伏勧告</h3>${kv(`受諾の見込み${WU.gloss.b('call')}`,`${c.p}%`,c.p>=60?'':'warn')}${kv('受諾されたら取れる領土',`約${got}<small>/${all}地域</small>`,got*3<all?'warn':'')}${got*3<all?'<p class="lab">貢献ポイントが少ない。先に攻めてポイントをためると、多く取れる。</p>':''}${kv('国力の差<small>(相手:自国)</small>',c.r>=1?`1:${pw(c.r)}`:`${pw(1/c.r)}:1`)}<button class="btn sub w" data-a="callgo" data-v="${n}" ${no?'disabled':''}>${GI('peace')}降伏を勧告する<small>${no||`断られると、${WU.LATE.call.cool}か月は勧告できない`}</small></button>${K.fold('callx','<span>見込みの理由<small>受諾すると、ふつうの降伏と同じく領土を分ける</small></span>',`${kv('相手の戦争疲労度',wx)}${kv('相手の首都',c.cl?'占領した':'健在')}<ul class="why">${li(c.up)}${li(c.dn,1)}</ul><p class="lab">▲は受け入れやすくなる理由、▼は受け入れにくい理由。</p>`)}`}
/* 自主併合 */
const due=()=>X.offers().some(o=>!later.has(o.f+o.t));
const info=n=>{const d=X.joinInfo(n);return`${kv('領土',`${d.land}地域`)}${kv('人口',`${man(d.pop)}人`)}${kv('兵力',`${man(d.men)}人`)}${kv('将軍',`${d.gen}人`)}${kv('国庫',fmt(d.mo))}${kv('収入の増加',`毎月 ${sgn(d.inc)}`)}${kv('維持費の増加',`毎月 ${fmt(d.up)}`)}`};
const warnX=()=>`<p class="lab">断ると、その国はこれからも続き、${WU.LATE.join.hold}か月は申し出てこない。</p>`;
const say=r=>{if(r.ok.length)WU.snd.play('ally');else WU.snd.play('refuse');K.toast([r.ok.length?`${r.ok.length>1?`${r.ok.length}か国`:nm(r.ok[0])}を併合した`:'',...r.ng.map(([n,x])=>`${nm(n)}は併合できなかった(${x})`)].filter(Boolean).join('\n'),1,3600)};
function take(L,next){const r=X.accept(L);K.done();say(r);next()}
function drop(L,next){X.refuse(L);WU.snd.play('refuse');K.done();next()}
function joinUI(next){const L=X.offers().map(o=>o.f);if(!L.length)return next();const wait=()=>{for(const o of X.offers())later.add(o.f+o.t);next()};
 if(L.length===1){const n=L[0];return K.modal(`<h2>自主併合の申し出</h2><p>${K.mark(n,1)} ${nm(n)}政府が、${nm(me())}への併合を申し出た。受け入れると、次のものを受けつぐ。</p>${info(n)}${warnX()}`,[['受け入れる',()=>take([n],next)],['断る',()=>drop([n],next),'sub'],['あとで決める',wait,'sub']])}
 K.modal(`<h2>自主併合の申し出</h2><p>${L.length}か国が、${nm(me())}への併合を申し出た。</p><div id="jl">${L.map(n=>{const d=X.joinInfo(n);return`<div class="jrow"><div>${K.mark(n,1)}<span>${nm(n)}<small>${d.land}地域・人口${man(d.pop)}・兵${man(d.men)}・将軍${d.gen}人</small><small>収入 ${sgn(d.inc)}・維持費 ${fmt(d.up)}</small></span></div><div class="btns"><button class="btn sub" data-j="1" data-n="${n}">受け入れる</button><button class="btn sub" data-j="0" data-n="${n}">断る</button></div></div>`}).join('')}</div>${warnX()}`,[['すべて受け入れる',()=>take(L,next)],['すべて断る',()=>drop(L,next),'sub'],['あとで決める',wait,'sub']]);
 $('#jl').onclick=e=>{const b=e.target.closest('[data-j]');if(!b)return;$('#modal').hidden=true;const again=()=>X.offers().length&&!S().end?joinUI(next):next();(b.dataset.j==='1'?take:drop)([b.dataset.n],again)}}
const ask=n=>X.offers().some(o=>o.f===n)?`<button class="row go1" data-a="joinask">${GI('capture')}<span>自国への併合を申し出ている<small>受け入れるか、断るかを決める</small></span><span class="r">決める</span></button>`:'';
/* 統合でできた国 */
function made(n){const m=(S().nn||{})[n];return m?K.fold('nnm',`<span>統合でできた国<small>${ym(m.t)}・もとは${m.m.length+1}か国</small></span>`,`<p>${[n,...m.m].map(c=>WU.NAT[c][0]).join('・')}${WU.gloss.b('lord')}</p>`):''}
const redo=()=>{const p=K.panel();if(p)K.show(p==='nat'&&!S().N[K.P.n].al?'dip':p,1);else{const q=K.sheet();if(q&&q.t==='region')K.region(q.i)}};
function init(k){K=k;return{
 invgo:n=>{if(!I.start(n))return K.toast(I.no(n)||'もう始めている');WU.snd.play('declare');K.done();redo();K.toast(`${nm(n)}への自動侵攻を始めた・${I.ST[I.of(n).st][0]}`,1,3200)},
 invno:n=>{if(!I.stop(n))return;WU.snd.play('ok');K.done();redo();K.toast(`${nm(n)}への自動侵攻を止めた`,1)},
 invall:()=>{let c=0;for(const n of WU.enemies(me()))if(I.start(n))c++;WU.snd.play('declare');K.done();redo();K.toast(`${c}か国への自動侵攻を始めた`,1)},
 invoff:()=>{for(const n of I.list())I.stop(n);WU.snd.play('ok');K.done();redo();K.toast('自動侵攻をすべて止めた',1)},
 callgo:n=>{const r=X.call(n);if(r.no)return K.toast(r.no);WU.snd.play(r.ok?'yield':'refuse');K.done();if(r.ok){if(K.panel())redo();K.toast(`${nm(n)}が降伏勧告を受け入れた`,1);K.evUI()}else{redo();K.toast(`${nm(n)}政府は降伏勧告を拒否した。「我々にはまだ戦う力が残されている」\n次に勧告できるのは${ym(r.t)}`,1,5200)}},
 joinask:()=>{K.shut();joinUI(()=>K.evUI())}}}
WU.nv={init,btn,war,wars,call,ask,made,due,joinUI,reset:()=>{later=new Set}};
})(globalThis);
