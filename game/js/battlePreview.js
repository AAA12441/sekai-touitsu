// 攻撃の前に出す有利と不利の要点と計算の確認、戦いのあとの近道
// 数字と理由は engine.js の forecast が返したものだけを使う。新しい見積もりや補正は作らず、乱数も進めない
(function(G){'use strict';const WU=G.WU,M=WU.M,fmt=WU.fmt,GI=WU.glyph;let X=null,last=null,now=null;
const S=()=>WU.S,me=()=>S().me;
// 攻撃の画面に出す要点。f:forecast の結果 cost:費用
function html(f,cost){now={f,cost};if(!f)return'';const mo=S().N[me()].mo,L=s=>f.why.filter(w=>w[0]*s>0),col=(s,t,c)=>{const Q=L(s);return`<div class="${c}"><b>${t} ${Q.length}</b>${Q.slice(0,3).map(w=>`<span>${w[1]}</span>`).join('')||'<span class="off">とくにない</span>'}${Q.length>3?`<span class="off">ほか${Q.length-3}つ</span>`:''}</div>`};
 return`<div class="kv"><span>攻撃のあとに残る資金</span><b class="${cost>mo?'warn':''}">${cost>mo?'不足':fmt(Math.floor(mo-cost))}</b></div><div class="pc">${col(1,'有利','g')}${col(-1,'不利','r')}</div><button class="btn sub w" data-a="bcalc">戦力の計算を確認</button>`}
function calc(){if(!now||!now.f)return;const{f,cost}=now,kv=(a,b)=>`<div class="kv"><span>${a}</span><b>${b}</b></div>`,L=(s,t)=>{const Q=f.why.filter(w=>w[0]*s>0);return`<h3>${t}</h3>${Q.length?`<ul class="why">${Q.map(w=>`<li class="${s<0?'m':''}">${w[1]}</li>`).join('')}</ul>`:'<p class="lab">とくにない。</p>'}`};
 X.modal(`<h2>戦力の計算</h2>${kv('自国の兵',fmt(f.own)+'人')}${f.co.map(([n,m])=>kv(WU.nm(n)+'の兵',fmt(m)+'人')).join('')}<div class="kv t"><span>味方の合計</span><b>${fmt(f.am)}人</b></div>${kv('守備兵',`${f.unk?'約':''}${fmt(f.dm-f.aid-f.stm)}人`)}${f.stm?kv('駐留している軍',fmt(f.stm)+'人'):''}${f.aid?kv('来そうな援軍',`${f.hid?'約':''}${fmt(f.aid)}人`):''}<div class="kv t"><span>敵の合計</span><b>${f.unk||f.hid?'約':''}${fmt(f.dm)}人</b></div>
 ${L(1,'有利になること')}${L(-1,'不利になること')}<p class="lab">勝率は、この条件で戦いを60回ためした結果。効果は掛け合わせて計算するので、%を足しても勝率にはならない。${f.unk?'見えない敵の兵力は推定なので、外れることがある。':''}</p>${kv('攻撃の費用','資金'+fmt(Math.ceil(cost)))}`,[['閉じる',null,'sub']])}
/* 戦いのあと */
// 出した条件を覚えておく。r:戦いの結果 a:攻撃の画面の状態 cost:払った費用
const note=(r,a,cost,b4)=>{last={t:a.t,from:[...a.on],p:a.p,q:{...a.q},tac:a.tac,sea:!!a.sea,cost,b4}};
// 軍団ごとの損害。攻撃の前後の、軍団の兵の数の差
const loss=()=>{if(!last||!last.b4||!S().am)return'';const c=WU.army.census(),w=Object.entries(last.b4).map(([id,m])=>[WU.army.get(id),m-(c[id]?c[id].m:0)]).filter(x=>x[0]&&x[1]>=1);return w.map(([a,m])=>`<div class="kv"><span>${X.esc(a.nm)}の損害</span><b>${fmt(Math.round(m))}人</b></div>`).join('')};
const after=r=>{if(!last||r.a!==me()||r.t!==last.t)return'';const can=j=>S().R[j].o===me(),f0=last.from.find(can),won=can(last.t),b=(k,g,t,no='')=>`<button class="btn sub" data-go="${k}" ${no?'disabled':''}>${GI(g)}${t}${no?`<small>${no}</small>`:''}</button>`;
 return`${last.cost?`<div class="kv"><span>使った資金</span><b>${fmt(Math.ceil(last.cost))}</b></div>`:''}${loss()}${r.end?'':`<div class="aft">${won?b('aid','move','援軍を送る',f0===undefined?'送る地域がない':''):b('again','attack','同じ条件で再び準備',WU.war(S().R[last.t].o,me())&&!last.sea?'':'いまは攻められない')}${b('fill','draft','兵力を補充',f0===undefined&&!won?'地域がない':'')}${b('src','search','攻撃元を見る',f0===undefined?'地域がない':'')}${b('army','layers','軍団に指示',S().am&&WU.army.list().length?'':'軍団がない')}</div>`}`};
// 結果の画面で選んだ近道。どれも画面を開くだけで、決めるのは自分
function go(k){const q=last;if(!q)return;const can=j=>S().R[j].o===me(),f0=q.from.find(can);if(k==='src')return X.A.jump(f0);if(k==='fill'){X.A.jump(can(q.t)?q.t:f0);return X.A.draft()}if(k==='army')return X.A.amhq();
 if(k==='aid'){X.region(f0);if(WU.movable(f0,me()).m<1)return X.toast('この地域の兵は、今月はもう動けない',1);return X.moveTo([q.t])}
 if(k==='again')X.again(q)}
const init=x=>{X=x;WU.afterBattle=after;WU.goAfter=go;return{bcalc:calc}};
WU.bprev={init,html,note,last:()=>last};
})(globalThis);
