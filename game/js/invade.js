// 自動侵攻。交戦中の国を選ぶと、毎月、攻められる所を勝てる順に攻め、足りなければ後方の兵を集める。戦い・移動・費用の計算は engine.js、攻め方の組み立ては steward.js のものを使う
// 宣戦・同盟の破棄・講和・徴兵・領土の放棄は、ここからは行わない。敵の兵は、見えている分と推定だけを使う
/* S.inv={国:{t0:始めた月,st:いまの状態,why:補足,m:{t:月,a:攻撃,w:勝ち,l:負け,c:占領,x:自軍の損害,y:敵軍の損害},s:{同じ形の合計},cl:{地域:[次に攻めてよい月,続けて失敗した回数]},z:[兵を集めている地域]}}
   S.iz={地域:兵を集めた月} 行き来を防ぐ S.it={地域:月} 遊ぶ人がその月に自分で動かした地域。翌月の自動侵攻では、そこの兵を使わない */
(function(G){'use strict';const WU=G.WU,M=WU.M,C=WU.LATE.drive,Q=WU.steward,S=()=>WU.S,me=()=>WU.S.me,nm=n=>WU.nm(n),fmt=x=>WU.fmt(Math.round(x));
const ST={go:['侵攻中','前線の敵を、勝てる所から攻めている'],mass:['兵力集結中','後方の余った兵を、攻める所の手前へ送っている'],weak:['兵力不足','守備兵を残すと、勝てるだけの兵がいない。徴兵するか、ほかの前線を落ち着かせると進む'],guard:['守備を優先中','自国の国境の守りが足りないので、攻めずに守っている'],wait:['攻撃機会を待機中','部隊を立て直しているか、資金をほかの国との戦いに回している'],money:['資金不足','出兵の費用が足りない'],sea:['海上経路を確保できない','陸でつながっておらず、上陸できる海岸か、船を出せる港がない'],none:['攻撃可能な地域がない','攻めこめる所に、まだ自国の部隊がいない']};
const list=()=>Object.keys(S().inv||{}),of=n=>(S().inv||{})[n]||null;
// 始められない理由。始められれば ''
const no=n=>n===me()?'自国':!S().N[n]||!S().N[n].al?'もう存在しない国':!WU.war(n,me())?(WU.prepOf(n,me())?'開戦の準備期間中。戦争が始まると使える':'交戦中の国にだけ使える'):S().dq.some(q=>q.n===n)?'降伏の手続き中':'';
const zero=t=>({t,a:0,w:0,l:0,c:0,x:0,y:0});
function start(n){if(no(n)||of(n))return false;const s=S();(s.inv=s.inv||{})[n]={t0:s.t,st:'mass',m:zero(s.t),s:zero(s.t),cl:{},z:[]};plan1(n);WU.log(`${nm(n)}への自動侵攻を始めた`,0,[me(),n]);return true}
function drop(n,why){const s=S();if(!of(n))return;delete s.inv[n];if(!list().length){delete s.inv;delete s.iz;delete s.it}if(why)WU.log(`${why}、自動侵攻を終えた`,1,[me(),n])}
const stop=n=>{if(!of(n))return false;drop(n);WU.log(`${nm(n)}への自動侵攻を止めた`,0,[me(),n]);return true};
// 相手がいなくなった、戦争が終わった。統合した先や、ほかの国を、代わりに攻めることはしない
function tidy(){for(const n of list()){const x=S().N[n],h=WU.heir(n);if(!x.al)drop(n,h!==n?`${nm(n)}が${nm(h)}に統合され`:`${nm(n)}がなくなり`);else if(!WU.war(n,me()))drop(n,x.su===S().t||x.su===S().t-1?`${nm(n)}が降伏し`:`${nm(n)}との戦争が終わり`)}}
// 遊ぶ人が自分で動かした・攻めた地域。明示した操作を先にする
const touch=L=>{const s=S();if(s.inv){s.it=s.it||{};for(const i of L)if(Number.isInteger(i))s.it[i]=s.t}};
const held=i=>{const t=(S().it||{})[i];return t!==undefined&&t>=S().t-1};
const pool=f=>S().it?WU.withPool({n:me(),ok:i=>!held(i)},f):f();
/* 攻める所 */
// 国 n の地域のうち、部隊が隣にいるか、船で上陸できる所。[[地域,値打ち]]
function reachT(n){const k=me(),own=new Set;for(const i of[...WU.regs(k),...WU.abroad(k).map(g=>g.i)])if(WU.movable(i,k).m>150&&!WU.locked(k,i))for(const j of WU.nb(i))if(S().R[j].o===n)own.add(j);let sea=false;
 if(!own.size){const L=WU.regs(n).filter(WU.coast).map(t=>[t,(WU.value(t)+.3)/(1+Q.foeM(t)/3e4)]).sort((a,b)=>b[1]-a[1]).slice(0,C.look);for(const[t]of L)if(own.size<C.look/2&&WU.landSrc(k,t).length)own.add(t);sea=own.size>0}
 return{L:[...own].filter(t=>!S().jo.some(o=>o.i===t)).map(t=>[t,worth(t,n)]).sort((a,b)=>b[1]-a[1]),sea}}
// 地域 t の値打ち。経済力・首都・薄い守り・いくつもの方向から攻められるか・取ると敵の領土が分かれるか・取ったあと守りやすいか。兵の数は見えている分と推定だけ
function worth(t,n){const k=me(),s=S(),N=WU.nb(t),my=N.filter(j=>s.R[j].o===k).length,fo=N.filter(j=>s.R[j].o===n),ot=N.filter(j=>s.R[j].o!==k&&s.R[j].o!==n&&WU.war(s.R[j].o,k)).length;let v=WU.value(t)+.3+Math.min(.4,s.R[t].pop*.01);
 if(s.N[n].cap===t)v*=C.cap+.45;if(WU.hm(t)===k)v*=1.3;v*=1+Math.min(.3,(my-1)*.1);if(!fo.length)v*=1.25;else if(my>fo.length+ot)v*=1.15;if(fo.length>1&&!fo.some(j=>WU.nb(j).some(q=>fo.includes(q))))v*=1.12;
 return v/(1+Q.foeM(t)/4e4)}
// 勝ったあとに攻め返される心配。取った地域に残る兵と、隣の敵の兵を比べる(0〜.5)
function risk(p){const m=p.src.reduce((a,x)=>a+WU.movable(x[0],me()).m*x[1],0)*Math.max(.2,p.f.p*.75),e=Math.max(0,...WU.nb(p.t).filter(j=>WU.war(S().R[j].o,me())).map(Q.foeM));return Math.min(.5,Math.max(0,(e*.6-m)/Math.max(1,e))*.5)}
// 出兵に要る勝率。海からの上陸は、失敗したときの損害が大きいので高くする
const sure=p=>p.f.p>=(p.src.some(x=>!WU.M[x[0]].a.includes(p.t))?C.sea:C.odds);
const cold=(x,t)=>(x.cl[t]||[0])[0]>S().t;
const score=(p,w)=>p.f.p*w*(1-risk(p))/(1+(p.f.lossA||0)/6e4);
const budget=()=>{const c=Q.get();const mo=S().N[me()].mo;return Math.max(0,Math.min(mo*(1-C.keep),mo-(c.fin?Q.floorOf(c):0)))};
// 国 n を攻める候補。攻撃の組み立ては「おすすめで攻撃」と同じで、守備兵は必ず残す
// 調べる数は、全部の侵攻を合わせて plans まで。相手が多いほど、1つの国で調べる数を減らす
function options(n,b,look=Math.max(3,Math.min(C.look,Math.floor(C.plans/Math.max(1,list().length))))){const x=of(n),{L,sea}=reachT(n),O=[],b0=WU.strikeBase(me()),P=WU.garrison(me());let best=null,poor=b<20,cool=0;/* 兵を集めている途中の目標は、しばらく変えない */const tg=x.tg&&S().t-x.tg[1]<C.hold?x.tg[0]:-1,at=L.findIndex(q=>q[0]===tg);if(at>=0){L[at][1]*=C.stick;L.unshift(...L.splice(at,1))}if(!poor)for(const[t,w]of L.slice(0,look+6)){if(cold(x,t)){cool++;continue}if(O.length>=look)break;const sb=b0*WU.farX(me(),t);/* 費用が足りないと分かっている所は、組み立てない */if(sb*.6>b){poor=true;continue}const p=Q.withPurse(b,()=>Q.atkPlan(t,{safe:1,N:24,sb,P}));if(!p){const i=[...WU.nb(t),...WU.landSrc(me(),t)].find(i=>S().R[i].o===me()&&WU.movable(i,me()).m>150);if(i!==undefined&&b<WU.strikeCost(me(),[[i,.2,me()]],undefined,t,sb))poor=true;if(!best)best={t,w,p:null};continue}O.push({t,w,p,z:score(p,w)});if(!best||!best.p||p.f.p*w>best.p.f.p*best.w)best={t,w,p}}
 return{O:O.filter(o=>sure(o.p)).sort((a,b)=>b.z-a.z),best,sea,n:L.length,poor,cool}}
function strike(n,o){const x=of(n),p=o.p,r=Q.runAtk(p);if(!r)return null;for(const m of[x.m,x.s]){m.a++;r.took||r.win?m.w++:m.l++;if(r.took)m.c++;m.x+=r.lossA||0;m.y+=r.lossD||0}
 if(r.took)delete x.cl[p.t];else{const k=((x.cl[p.t]||[0,0])[1]||0)+1;x.cl[p.t]=[S().t+1+C.cool[Math.min(k,C.cool.length-1)],k]}return r}
/* 兵を集める */
// 攻めきれない所の手前へ、後方の余った兵を送る。動かしたばかりの兵を、すぐ逆へ戻さない
function mass(n,x,best,b,F,P){const k=me(),s=S(),T=[];x.z=[];if(!best){delete x.tg;return 0}if(!x.tg||x.tg[0]!==best.t)x.tg=[best.t,s.t];const E=Q.foeM(best.t),near=WU.nb(best.t).filter(i=>s.R[i].o===k&&!s.R[i].rb),at=(near.length?near:WU.landSrc(k,best.t).filter(i=>s.R[i].o===k).slice(0,3)).sort((p,q)=>WU.movable(q,k).m-WU.movable(p,k).m).slice(0,2);if(!at.length)return 0;
 const on=WU.marching(k).filter(f=>at.includes(f.j)).reduce((a,f)=>a+f.m,0),have=at.reduce((a,i)=>a+Math.max(0,s.R[i].m-P(i,true)),0)+on,/* 集めるのが長引くほど、多めに集める */want=Math.max(3000,E*Math.min(C.many,1.9+.25*(s.t-x.tg[1])),/* めやすに届いても勝てないなら、もう3割 */Math.min(E*C.many,have*1.3)),need=want-have;x.zw=`${WU.label?WU.label(best.t):M[best.t].n}を攻めるため、${M[at[0]].n}へ兵を集めている(いま${fmt(have-on)}人${on>0?`・移動中${fmt(on)}人`:''}、めやす${fmt(want)}人)`;if(need<300)return on;at.forEach((i,j)=>T.push({i,q:need*(j?.4:.6+(at.length<2?.4:0))}));x.z=at;
 const bk=s.iz||{},ex=Q.extraOf(P,F),all=new Set(list().flatMap(q=>of(q).z)),take=(T,near,b,min)=>{const r=Q.carry(T,i=>all.has(i)||held(i)||bk[i]!==undefined&&s.t-bk[i]<C.back||WU.nb(i).some(j=>s.R[j].o===n)&&F.has(i)&&F.get(i).e>s.R[i].m*.6?0:ex(i),near,b,min);if(!r.mv.length)return 0;const g=Q.runMen({mv:r.mv,dr:[]});s.iz=s.iz||{};for(const i of g.at)s.iz[i]=s.t;b0-=g.c;return g.m};
 /* まず近くから。足りなければ、遠くにまとまっている余りも呼ぶ */
 let b0=b,g=take(T,C.near,b0);if(need-g>want*.25)g+=take(T.map(t=>({i:t.i,q:t.r??t.q})),C.far,b0,C.lump);if(g)gens(at);return g||on}
// 前線にいない将軍を、攻める所の手前へ。自分で動かした所の将軍と、敵の隣にいる将軍は動かさない
function gens(at){const k=me(),has=new Set(WU.gens(k).map(g=>g.at>=0?g.at:g.to)),F=new Set(Q.fronts().map(f=>f.i));let c=0;for(const i of at){if(has.has(i))continue;const g=WU.gens(k).filter(g=>WU.ready(g)&&!F.has(g.at)&&!held(g.at)&&g.at!==i).sort((a,b)=>b.lv-a.lv||WU.turns(a.at,i,k)-WU.turns(b.at,i,k))[0];if(g&&WU.genMove(k,g.id,i)&&++c>=2)break}}
/* 毎月 */
// 月の始めに engine.js が呼ぶ。国ごとに順番に1か所ずつ攻めるので、1つの国に兵が集まりすぎない
function step(){const s=S();if(!s.inv)return;tidy();if(!s.inv||!s.N[me()].al)return;for(const i in s.it||{})if(s.it[i]<s.t-1)delete s.it[i];for(const i in s.iz||{})if(s.t-s.iz[i]>=C.back)delete s.iz[i];
 pool(()=>{const L=list(),did={},now={};let b=budget(),all=0;/* 出せる攻撃の数だけ候補がそろえば、残りの国は調べない。月ごとに始める国をずらし、どの国にも番が回るようにする */const r0=s.t%L.length,cap=Math.min(C.all,Math.floor(b/Math.max(1,WU.strikeBase(me()))))*2+2;let got=0;L.push(...L.splice(0,r0));for(const n of L){const x=of(n);x.m=zero(s.t);for(const i in x.cl)if(x.cl[i][0]+6<s.t)delete x.cl[i];did[n]=0;if(got>=cap){now[n]=null;continue}now[n]=options(n,b);got+=now[n].O.length}
  const most=n=>Math.min(C.most,1+Math.floor(WU.regs(me()).length/40)+(WU.regs(n).length>20?1:0)),run=new Set(L);
  while(run.size&&all<C.all)for(const n of L){if(!run.has(n))continue;if(did[n]>=most(n)||all>=C.all||!of(n)||!s.N[n].al||!WU.war(n,me())){run.delete(n);continue}
   /* 前の攻撃で兵と資金が減っているので、出す直前にもう一度組み立てる */let hit=false;if(!now[n]){run.delete(n);continue}for(const o of now[n].O.splice(0)){if(s.R[o.t].o!==n)continue;const p=Q.withPurse(b,()=>Q.atkPlan(o.t,{safe:1,N:40}));if(!p||p.lack||!sure(p)||p.c>b)continue;if(hit){now[n].O.push(o);continue}const m0=s.N[me()].mo;if(strike(n,{t:o.t,p})){did[n]++;all++;hit=true;b=Math.max(0,b-Math.max(0,m0-s.N[me()].mo))}if(did[n]>=most(n))break}if(!hit)run.delete(n)}
  const P=WU.garrison(me()),F=new Map(Q.fronts().map(f=>[f.i,f]));tidy();for(const n of list())state(n,now[n],did[n]||0,b,F,P,1)});if(s.it&&!Object.keys(s.it).length)delete s.it}
// 状態を決め、攻めきれないときは兵を集める。act がなければ、見込みを出すだけで動かさない
function state(n,o,did,b,F,P,act){const x=of(n);if(!o){x.st='wait';x.why=ST.wait[1];return}let st;const win=o.best&&o.best.p&&sure(o.best.p),moved=act?mass(n,x,did&&o.O.length||win||o.poor&&!(o.best&&o.best.p)?null:o.best,b*.5,F,P):0;
 if(did)st='go';else if(!o.n)st=WU.regs(n).some(t=>WU.nb(t).some(i=>!WU.isSea(i,t)&&S().R[i].o===me()))?'none':WU.regs(n).some(i=>WU.coast(i))&&WU.regs(me()).some(i=>WU.coast(i))?'none':'sea';
 else if(o.O.length&&!act)st='go';else if(moved)st='mass';else if(o.poor||b<20||win)st='money';else if(o.cool&&!o.best)st='wait';else{let q=0,t=0;for(const[i,f]of F){t++;if(S().R[i].m<Math.max(P(i,true),f.e*.8))q++}st=t&&q/t>.5?'guard':'weak'}x.st=st;x.why=st==='mass'&&x.zw||ST[st][1];delete x.zw;if(st==='go')delete x.tg}
// 始めたときに、来月どうなりそうかを先に示す
function plan1(n){const P=WU.garrison(me()),b=budget();state(n,pool(()=>options(n,b)),0,b,new Map(Q.fronts().map(f=>[f.i,f])),P,0)}
// 月の報告。戦いごとには知らせず、国ごとに1行にまとめる
function report(){const s=S();if(!s.inv)return;tidy();for(const n of list()){const x=of(n),m=x.m;if(m.a)WU.log(`${nm(n)}への自動侵攻:${sumX(m)}`,1,[me(),n]);else if(x.q!==x.st)WU.log(`${nm(n)}への自動侵攻:${ST[x.st][0]}`,1,[me(),n]);x.q=m.a?'go':x.st}}
const sumX=m=>`攻撃${m.a}回(${m.w}勝${m.l}敗)・占領${m.c}地域・損害 自軍${fmt(m.x)}人 敵軍${fmt(m.y)}人`;
WU.invade={ST,no,start,stop,of,list,step,report,touch,tidy,worth,options,sumX};
})(globalThis);
