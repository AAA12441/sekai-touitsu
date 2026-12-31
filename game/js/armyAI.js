// 軍団の自動の判断。毎月、月を進める始めに1回だけ動く。攻撃・移動・徴兵・費用は、すべて engine.js のふつうの命令で行う
// 順番:目標の見直し → 方面軍の役割 → 首都と領土の防衛 → 孤立した部隊の撤退 → 補充 → 反乱 → 移動 → 攻撃 → 将軍。資金が足りなければ、後のものから行わない
// 宣戦・奇襲・同盟・講和・属国化・領土の分け方は、決して自動では行わない。攻めるのは、すでに交戦している国だけ
(function(G){'use strict';const WU=G.WU,AF=WU.AF,U=WU.army,M=WU.MAP.reg,{ARMY:C,POLICY,GOALS}=WU,A=C.ai,S=()=>WU.S,T=()=>S().t,clamp=U.clamp;
let X=null; // いまの月の下調べ。step のあいだだけある
/* ---- 下調べ ---- */
function scan(n){const s=S(),E=WU.enemies(n);return X={n,E,es:new Set(E),P:WU.garrison(n),cs:U.census(n),th:new Map(),gd:new Map(),cap:s.N[n].cap,did:{},total:0,men:WU.men(n)}}
const threat=i=>{let v=X.th.get(i);if(v===undefined)X.th.set(i,v=S().R[i].o===X.n?WU.threat(X.n,i):0);return v},power=(i,m)=>WU.strength(X.n,m??S().R[i].m);
// 攻撃や移動で兵が動いたあと、数え直す
const redo=()=>{X.cs=U.census(X.n);X.th.clear()};
const c$=a=>X.cs[a.id]||{m:0,mv:0,w:0,f:0,at:[]};
const own=i=>S().R[i].o===X.n,foe=i=>X.es.has(S().R[i].o),front=i=>WU.nb(i).some(foe);
// 軍団 a の兵だけを動かせるようにして f を行う
const pool=(a,L=[a])=>({n:a.n,a:L.map(x=>x.id),u:0,fee:1-U.effect(a).fee}),as=(a,f,L)=>WU.withPool(pool(a,L),f);
// 自分で動かした地域の兵は、その月と次の月は動かさない
const held=i=>X.n===S().me&&(U.am().tk[i]??-1)>=T();
const spots=a=>c$(a).at.filter(x=>(x[3]==='r'||x[3]==='g')&&x[2]>0&&!held(x[0])&&!WU.locked(X.n,x[0])&&!WU.staying(X.n,x[0]));
// 地域の集まり L からの、地図の隣をたどった歩数
function steps(L){const k=L.join();let d=X.gd.get(k);if(d)return d;d=new Int16Array(M.length).fill(999);const q=[];for(const i of L){d[i]=0;q.push(i)}for(let h=0;h<q.length;h++)for(const j of WU.nb(q[h]))if(d[j]===999){d[j]=d[q[h]]+1;q.push(j)}X.gd.set(k,d);return d}
const why=(a,x)=>{if(!a.why)a.why=x},set=(a,s,x)=>{a.s=s;if(x)a.why=x};
/* ---- 目標 ---- */
// 目標の今の様子。ok:進められる done:達成 void:なくなった wait:まだ交戦していない R:攻める地域 at:向かう地域
function judge(n,o){const s=S(),R=s.R,war=z=>WU.war(n,z),fr=z=>z!==n&&WU.friend(n,z),gone=z=>!s.N[z].al,by=(z,L)=>gone(z)?{s:'done'}:s.N[z].vs===n?{s:'done'}:fr(z)?{s:'void',x:`${WU.nm(z)}が味方になった`}:war(z)?{s:'ok',R:L}:{s:'wait',x:WU.prepOf(n,z)?`開戦まであと${WU.prepOf(n,z).left}か月`:`${WU.nm(z)}とは交戦していない`,at:L};
 if(o.k==='occ'){const z=R[o.r].o;return z===n?{s:'done'}:by(z,[o.r])}if(o.k==='nat')return by(o.n,gone(o.n)?[]:WU.regs(o.n));
 if(o.k==='cap'){if(!gone(o.n)&&o.r0===undefined)o.r0=s.N[o.n].cap;if(o.r0!==undefined&&R[o.r0].o===n)return{s:'done'};return by(o.n,[o.r0])}
 if(o.k==='def'){const z=R[o.r].o;return z===n?{s:'hold'}:war(z)?{s:'ok',R:[o.r],lost:1}:fr(z)?{s:'void',x:`${M[o.r].n}が味方の国の領土になった`}:{s:'void',x:`${M[o.r].n}を失った`}}
 if(o.k==='line')return gone(o.n)?{s:'done'}:fr(o.n)?{s:'void',x:`${WU.nm(o.n)}が味方になった`}:{s:'hold'};
 if(o.k==='move'||o.k==='mass'){return WU.enter(n,o.r)?{s:'go',at:[o.r]}:{s:'void',x:`${M[o.r].n}に入れなくなった`}}
 if(o.k==='help')return gone(o.n)||!fr(o.n)?{s:'void',x:`${WU.nm(o.n)}は味方でなくなった`}:{s:'hold'};
 if(o.k==='back'){const L=lostLand(n);return L.length?{s:'ok',R:L}:{s:'done'}}return{s:'hold'}}
const lostLand=n=>{const s=S(),L=[];for(let i=0;i<s.R.length;i++)if((M[i].g===n||s.own0[i]===n)&&s.R[i].o!==n&&WU.war(n,s.R[i].o))L.push(i);return L};
// 達成した目標と、なくなった目標を片付け、次へ進む。x:軍団か方面軍
function review(x,a){const L=x.obj;for(let g=0;g<9&&x.ox<L.length;g++){const o=L[x.ox],j=judge(x.n,o);let end=j.s==='done'||j.s==='void';
  if(o.k==='move'||o.k==='mass'){const c=a&&c$(a);if(c&&c.m&&c.at.reduce((t,q)=>t+(q[0]===o.r&&(q[3]==='r'||q[3]==='g')?q[1]:0),0)>=c.m*.9)end=j.s!=='void'&&(o.k==='move'||x.ox<L.length-1)}
  if(!end)return[o,j];const ok=j.s!=='void',t=ok?`目標「${U.goalX(o)}」を達成した`:`目標「${U.goalX(o)}」を取りやめた(${j.x})`;(a?U.note(a,t,ok?'done':'void'):x.hi.push([T(),t]));if(!a&&x.hi.length>C.hist)x.hi.shift();if(ok&&x.n===S().me&&o.k!=='move')U.alarm('g'+x.id+o.k+(o.r??o.n)+T(),`${x.nm}が${t}`);x.ox++;x.cd={};x.b0=undefined;x.cs=0}
 if(L.length&&!x.dn){x.dn=T()}return[null,{s:L.length?'end':'none'}]}
/* ---- 動かす ---- */
// 軍団 a の兵 k 人を i から j へ。守りと撤退(key)は、資金の制限をゆるめる。動いた人数を返す
function go(a,i,j,k,key=0,free=false){if(i===j||k<A.mvmin&&!key||k<1)return 0;const n=a.n;if(WU.overseas(i,j)&&!a.au.sea&&!free)return 0;if(!WU.enter(n,j))return 0;a.bk=a.bk||{};if(!key&&(a.bk[j+'>'+i]??-99)>T()-A.back)return 0;
 return as(a,()=>{const m=WU.movable(i,n).m;if(m<1)return 0;const mo=S().N[n].mo,lim=U.room(a,'v',key),f=WU.move(i,j,Math.min(1,(k+.5)/m),n,lim);if(f&&f.m)f.ak=X.ak||'mv';if(!f||!f.m){if(lim<k*WU.moveUnit(i,j,n))a.poor=1;return 0}U.pay(a,'v',mo-S().N[n].mo);a.bk[i+'>'+j]=T();for(const q in a.bk)if(a.bk[q]<T()-A.back)delete a.bk[q];X.did[a.id]=(X.did[a.id]||0)+1;return f.m})}
// 地域 i から、軍団 a の兵を何人まで出せるか。守りに要る兵と、残すと決めた割合を引く
function spare(a,i,skip,p=1){const h=WU.troop(i,a.n),m=AF.movA(h,a.id),mine=h.ar&&h.ar[a.id]||0;if(!own(i))return m;const others=WU.nb(i).some(j=>j!==skip&&foe(j)),keep=Math.max(X.P(i,others)*(i===X.cap?1:.7),mine*(skip===undefined?0:a.sf.home));return Math.max(0,Math.floor(Math.min(m*p,h.m-keep)))}
// 敵と向き合う地域で、守りを残して回せる人数
const extra=(a,i)=>{const th=threat(i),h=S().R[i];if(!own(i))return 0;const need=th?th*A.surplus/Math.max(.01,WU.strength(a.n,1)):0;return Math.max(0,Math.min(AF.movA(h,a.id),Math.floor(h.m-Math.max(need,X.P(i,!!th)*.7))))};
/* ---- 守り ---- */
// 軍団 a が受け持つ地域。担当地域・守る目標・いる所とその隣
function area(a,P){const o=P.o,L=new Set(a.hm.filter(own));for(const q of P.obj)if(q.k==='def'&&own(q.r))L.add(q.r);if(o&&o.k==='line')for(const i of WU.regs(a.n))if(WU.nb(i).some(j=>S().R[j].o===o.n))L.add(i);if(P.by)for(const b of U.armiesOf(P.by))for(const i of b.hm)if(own(i)&&a.ro==='rear')L.add(i);
 if(!L.size)for(const[i,,,k]of c$(a).at)if(k==='r'){L.add(i);for(const j of WU.nb(i))if(own(j))L.add(j)}return L}
// 兵が足りない地域。[[地域,足りない人数,重さ]]
function gaps(L){const out=[];for(const i of L){const th=threat(i);if(!th)continue;const in1=WU.marching(X.n).reduce((t,f)=>t+(f.j===i&&!f.q?f.m:0),0),have=power(i,S().R[i].m+in1),q=th*A.need-have;if(q>0)out.push([i,Math.ceil(q/Math.max(.01,WU.strength(X.n,1))),(1+WU.value(i))*(i===X.cap?6:1)*Math.min(4,th/Math.max(1,have))])}return out.sort((a,b)=>b[2]-a[2])}
function guard(a,L,key,far=A.near){let n=0;X.ak='aid';for(const[t,q]of gaps(L).slice(0,6)){let left=q;const src=spots(a).filter(x=>x[0]!==t).map(x=>[x[0],extra(a,x[0]),WU.turns(x[0],t,a.n)]).filter(x=>x[1]>=A.mvmin&&x[2]<=far).sort((p,r)=>p[2]-r[2]||r[1]-p[1]);for(const[i,m]of src){if(left<=0||n>=6)break;const c=go(a,i,t,Math.min(m,Math.max(left,A.mvmin)),t===X.cap?2:key);if(c){left-=c;n++;X.th.delete(i);set(a,'def',`${M[t].n}の守りを固めている`);U.note(a,`${M[i].n}から${M[t].n}へ、守りの兵${WU.fmt(c)}人を回した`,'def',t)}}}return n}
// 守りきれない地域から退く。首都からは退かない
function flee(a){let n=0;X.ak='ret';for(const[i,m,f,k]of spots(a)){if(k!=='r'||i===X.cap||f<1)continue;const th=threat(i);if(!th||th<power(i)*(X.flee||A.flee))continue;const alone=!WU.nb(i).some(own),L=(alone?WU.regs(a.n):WU.nb(i).filter(own)).filter(j=>j!==i&&threat(j)<th*.6&&(threat(j)===0||power(j,S().R[j].m+f)>threat(j)*.8)).sort((p,q)=>WU.turns(i,p,a.n)-WU.turns(i,q,a.n)||threat(p)-threat(q));if(!L.length)continue;const c=go(a,i,L[0],f,1,alone);if(c){n++;set(a,'ret',`${M[i].n}を守りきれず、${M[L[0]].n}へ退いている`);U.note(a,`${M[i].n}の${WU.fmt(c)}人が${M[L[0]].n}へ退いた`,'ret',i)}}return n}
/* ---- 補充 ---- */
function supply(a,P){X.ak='mv';const c=c$(a);if(!a.au.fill||a.fp==='none'||!a.tg)return;let q=a.tg-c.m-c.w;if(q<A.min)return;const n=a.n,s=S(),leave=C.auto.leave,at=[...new Set(c.at.filter(x=>x[3]==='r').map(x=>x[0]))],base=at[0]??a.hm.find(own);if(base===undefined)return;
 // いる地域の未所属は、その場で加える。人数は変わらず、所属だけが変わる
 let got=0;for(const i of at){if(q<1)break;const f=AF.free(s.R[i]),k=Math.min(q,Math.max(0,Math.floor(f-(i===X.cap?f*leave:0))));if(k>=1){const g=U.assign(i,k,a.id,0,n);q-=g;got+=g}}
 if(q>=A.min&&a.au.mv){const near=WU.regs(n).filter(i=>!at.includes(i)&&!threat(i)&&!held(i)&&AF.movF(s.R[i])>=A.min&&(!WU.overseas(i,base)||a.au.sea)&&WU.turns(i,base,n)<=2).sort((p,r)=>WU.dist(p,base)-WU.dist(r,base)).slice(0,8);for(const i of near){if(q<A.min)break;const k=Math.min(q,Math.floor(Math.min(AF.movF(s.R[i])*(1-leave),s.R[i].m-X.P(i,false))));if(k<A.mvmin||U.room(a,'v')<k*WU.moveUnit(i,base,n))continue;const g=U.assign(i,k,a.id,0,n),m=go(a,i,base,g);if(!m){U.assign(i,g,0,a.id,n);continue}if(m<g)U.assign(i,g-m,0,a.id,n);q-=m;got+=m}}
 if(q>=1&&a.au.dr&&a.fp==='all'){let k=0;for(const i of[...at,...a.hm.filter(i=>own(i)&&!at.includes(i))].slice(0,12)){if(q<1)break;const cost=WU.draftCost(i),d=WU.draft(n,i,Math.min(q,WU.quota(i),U.room(a,'d')/cost),1);if(d){U.assign(i,d,a.id,0,n);U.pay(a,'d',d*cost);q-=d;k+=d}else if(WU.quota(i)>0&&U.room(a,'d')<cost*10)a.poor=1}if(k)U.note(a,`${WU.fmt(k)}人を徴兵した`,'dr')}
 if(got)U.note(a,`未所属の${WU.fmt(got)}人を加えた`,'fill')}
/* ---- 攻撃 ---- */
// 軍団 a が、いま攻められる敵の地域。{t:[出兵元]}
function reachOf(a){const out=new Map(),L=spots(a).filter(x=>x[2]>=A.min/2);for(const[i]of L)for(const j of WU.nb(i))if(foe(j)&&(a.au.land||!WU.isSea(i,j))){if(!out.has(j))out.set(j,[]);out.get(j).push(i)}return out}
// 目標へ海から上陸できる地域。目標が海の向こうにあるときだけ調べる
function byLand(a,R,out){if(!a.au.land)return;const L=spots(a).filter(x=>WU.coast(x[0])&&x[2]>=A.min*2).slice(0,8);if(!L.length)return;const n0=R||X.E.flatMap(WU.regs),c=n0.filter(t=>foe(t)&&WU.coast(t)&&!out.has(t)).map(t=>[t,Math.min(...L.map(x=>WU.dist(x[0],t)))]).filter(x=>x[1]<=6000).sort((p,q)=>p[1]-q[1]||p[0]-q[0]).slice(0,R?6:4);for(const[t]of c){const s=L.filter(x=>WU.lands(x[0],t)).map(x=>x[0]);if(s.length)out.set(t,s)}}
// 目標に近いほど高い点数。目標がなければ、方針の好みだけで選ぶ
function wish(a,P,t){const w=POLICY[P.eff].w,W=C.w,g=k=>w[k]??1,s=S(),o=s.R[t].o,R=P.j.R,val=WU.value(t);let v=W.eco*g('eco')*val/(val+4)+(M[t].t==='c'?W.city:0);if(R&&R.length){const d=steps(R)[t];v+=W.goal*g('goal')/(1+d*.6)}if(s.N[o].cap===t)v+=W.cap*g('cap');if(M[t].g===a.n||s.own0[t]===a.n)v+=W.home*g('home');
 const nb=M[t].a,ours=nb.filter(j=>own(j)||WU.friend(a.n,s.R[j].o)).length;if(nb.length>1)v+=W.enc*g('enc')*ours/nb.length;if(s.R[t].f)v-=W.terr*s.R[t].f/3;if(P.eff==='ring'&&nb.length>1&&ours<2)v-=18;if(a.tt===t&&T()-(a.tx||0)<A.hold)v+=W.stay;return v}
// 出兵元と人数。L:一緒に攻める軍団
function muster(a,t,L){const src=[];const at=new Map();for(const b of L)for(const[i]of spots(b))if((WU.nb(i).includes(t)&&(b.au.land||!WU.isSea(i,t)))||b===a&&a.au.land&&WU.lands(i,t)&&at.size<4)at.set(i,(at.get(i)||0)+spare(b,i,t));
 for(const[i,m]of at){const v=as(a,()=>WU.movable(i,a.n).m,L),h=WU.troop(i,a.n),k=own(i)?Math.min(m,Math.max(0,h.m-X.P(i,WU.nb(i).some(j=>j!==t&&foe(j)))*(i===X.cap?1:.7))):m;if(v>0&&k>=50)src.push([i,Math.min(1,(k+.5)/v),a.n])}
 return src.sort((p,q)=>WU.nb(q[0]).includes(t)-WU.nb(p[0]).includes(t))}
// 攻撃の案を1つ作り、勝率・損害・費用を調べる。だめなら no に理由が入る
function draftPlan(a,P,t,L=[a]){const n=a.n,s=S(),o=s.R[t].o;let src=muster(a,t,L);const land=src.length&&src.every(([i])=>!WU.nb(i).includes(t));if(land)src=src.slice(0,4);else src=src.filter(([i])=>WU.nb(i).includes(t));if(!src.length)return{no:'出せる兵がいない'};
 return as(a,()=>{const room=Math.min(...L.map(b=>U.room(b,'a')))*(L.length>1?L.length:1);let fee=WU.strikeCost(n,src,undefined,t);if(fee>Math.min(room,s.N[n].mo)){const b=WU.strikeBase(n,t),k=(Math.min(room,s.N[n].mo)-b)/(fee-b)*.97;a.poor=1;if(!(k>(X.easy?.02:.3)))return{no:'攻撃の予算が足りない',poor:1};src=src.map(([i,p,z])=>[i,p*k,z]);fee=WU.strikeCost(n,src,undefined,t);if(fee>Math.min(room,s.N[n].mo))return{no:'攻撃の予算が足りない',poor:1}}
  const gid=WU.genBest(n,src.map(x=>x[0]),t);let sp=false,f=WU.forecast(n,src,t,(X.sims||A.sims),gid,{sp:false});if(!f||f.am<A.min)return{no:'出せる兵が少ない'};const sf=a.sf,need=X.odds?clamp(POLICY[P.eff].odds+X.odds(P),.5,.95):sf.odds||POLICY[P.eff].odds;
  // 必殺技は、使えば勝率の下限を超えるときと、首都を攻めるときだけ使う
  const g=gid&&U.gen(n,gid);if(a.au.tac&&g&&WU.spReady(g)&&(f.p<need||s.N[o].cap===t&&f.p<.9)&&WU.realFight(f.am,f.dm)){const f2=WU.forecast(n,src,t,(X.sims||A.sims),gid,{sp:true});if(f2&&f2.p>f.p+.08){f=f2;sp=true}}
  // 敵よりずっと多いときは、勝てる見込みを保てる範囲で人数を減らし、費用を抑える
  const ez=X.easy||A.easy;if(f.p>=ez[0]&&f.am>f.dm*ez[1]&&f.am>3000){const k=Math.max(X.easy?.05:.2,f.dm*ez[1]/f.am,X.easy?ez[2]/f.am:0),q=src.map(([i,p,z])=>[i,p*k,z]),f2=WU.forecast(n,q,t,(X.sims||A.sims),gid,{sp:false});if(f2&&f2.p>=ez[0]&&f2.take>=f.take-.08){src=q;f=f2;sp=false;fee=WU.strikeCost(n,src,undefined,t)}}
  const la=(f.la[0]+f.la[1])/2,lr=la/f.am,c=L.reduce((x,b)=>x+c$(b).m,0),r={t,src,gid,sp,f,fee,la,lr,L,land,need};
  if(f.p<need){r.no=`勝率${Math.round(f.p*100)}%で、下限の${Math.round(need*100)}%に届かない`;return r}if(f.am<f.dm*sf.ratio){r.no='敵との兵力の差が大きい';return r}if(lr>sf.loss){r.no=`見込みの損害が${Math.round(lr*100)}%で多すぎる`;return r}if(c-la<sf.keep&&t!==X.cap){r.no='攻めると最低維持兵力を割る';return r}
  // 取ったあとに、周りの敵から受ける反撃。見えない地域は数えない
  let back=0;for(const j of M[t].a)if(j!==t&&foe(j)&&WU.seen(n,j))back+=WU.strength(s.R[j].o,s.R[j].m);const risk=clamp(back/Math.max(1,WU.strength(n,f.am-la))/3,0,1.5);
  const w=POLICY[P.eff].w,W=C.w,k=q=>w[q]??1;r.v=wish(a,P,t)+W.odds*k('odds')*(f.p-need)*2-W.loss*k('loss')*lr-W.cost*Math.min(1,fee/Math.max(1,s.N[n].mo))-W.risk*k('risk')*risk-W.tired*s.N[n].we/100-(land?W.far*(1+f.am/40000):0)+(a.pr-2)*6;if(risk>1.2&&P.eff==='care'){r.no='取っても、周りの敵から大きな反撃を受ける';return r}return r})}
// 自動判断の軍団が、いま攻めるか守るか
function mood(a){const s=S(),n=a.n,x=s.N[n];if(!X.E.length)return'def';const e=X.E.reduce((t,z)=>t+WU.est(n,z),0),r=WU.pwr(n)/Math.max(1,e),c=c$(a),hot=c.at.some(([i,,,k])=>k==='r'&&threat(i)>power(i)*1.4);if(hot||x.we>Math.min(70,a.sf.wear)||r<.45||a.tg&&c.m<a.tg*.5)return'def';return r>1.8?'push':r>.8?'auto':'care'}
// 攻撃に移れるか。移れなければ理由
function atkNo(a,P){const x=S().N[a.n],c=c$(a);if(!X.E.length)return P.j.s==='wait'?P.j.x:'交戦している国がない';if(!P.go&&!a.au.atk)return'自動攻撃がオフ';if(!POLICY[P.eff].atk&&!P.go)return'';if(a.rt)return'撤退して立て直している';if(P.by&&P.by.at0>T())return`攻撃の開始は${2027+Math.floor(P.by.at0/12)}年${P.by.at0%12+1}月`;if(x.we>a.sf.wear)return`戦争疲労度が上限の${a.sf.wear}を超えた`;if(c.m<a.sf.keep)return'最低維持兵力を下回っている';if(a.ro==='rear'||a.ro==='res')return'';return null}
function* strike(L,Ps){const n=X.n,s=S(),cnt={},hit=new Set();let guard0=0;const ready=L.filter(a=>{const no=atkNo(a,Ps[a.id]);if(no)why(a,no);return no===null});if(!ready.length)return;
 while(X.total<(X.lim??A.total)&&guard0++<A.total*2){let best=null;for(const a of ready){if((cnt[a.id]||0)>=A.strikes)continue;const P=Ps[a.id];fresh(P);if(P.o&&P.j.s==='done')continue;const out=reachOf(a),goals=P.j.R&&P.j.R.length?P.j.R:null;if(!out.size||goals&&!goals.some(t=>out.has(t)))byLand(a,goals,out);if(!out.size)continue;
    if(a.pc&&a.pc.k===X.total){if(a.pc.r&&(!best||a.pc.r.v>best.v))best=a.pc.r;continue}
    // 目標があれば、いまいる所より目標に近づく地域だけを攻める
    let c=[...out.keys()].filter(t=>foe(t)&&!hit.has(a.id+'|'+t)&&!(a.cd[t]>T())&&!WU.opAt(t));if(goals){const d=steps(goals),at=Math.min(...spots(a).map(x=>d[x[0]]),998);c=c.filter(t=>d[t]<=at)}
    c=c.map(t=>[t,wish(a,P,t)]).sort((p,q)=>q[1]-p[1]).slice(0,X.tries||A.tries);let r0=null,no='';
    for(const[t]of c){let r=draftPlan(a,P,t);if(r.no&&P.by&&!r.poor){const mates=ready.filter(b=>b!==a&&b.g===a.g&&(cnt[b.id]||0)<A.strikes&&reachOf(b).has(t));if(mates.length){const q=draftPlan(a,P,t,[a,...mates.slice(0,3)]);if(!q.no)r=q}}if(r.no){if(!no)no=`${M[t].n}:${r.no}`;continue}if(!r0||r.v>r0.v)r0={...r,a}}
    if(!r0&&no)a.wx=no;a.pc={k:X.total,r:r0};if(r0&&(!best||r0.v>best.v))best=r0}
  if(!best)break;const{a,t,src,gid,sp,f,fee}=best,o=s.R[t].o,big=s.N[o].cap===t||f.am>=X.men*.3;hit.add(a.id+'|'+t);for(const b of ready)delete b.pc;
  if(a.au.ask&&big&&n===s.me){const q=U.am().rq.find(q=>q.a===a.id&&q.t===t);if(!q||!q.ok){if(!q)U.am().rq.push({a:a.id,t,at:T(),p:Math.round(f.p*100),m:f.am,c:Math.ceil(fee),cap:s.N[o].cap===t?1:0});why(a,`${M[t].n}への攻撃の許可を待っている`);continue}U.am().rq=U.am().rq.filter(x=>x!==q)}
  const mo=s.N[n].mo,tac=n===s.me&&a.au.tac?Object.keys(WU.TAC)[(T()*7+t+a.id)%3]:undefined,npc=n!==s.me;let dt=null,own=false;
  // コンピューターの国の海からの攻撃は、これまでどおり船団で向かい、着いた月に上陸する。途中で迎え撃たれることもある
  if(npc&&src.every(([i])=>WU.crosses(i,t))){if(s.mv.some(f=>f.a&&f.n===n&&f.j===t))continue;as(a,()=>WU.sail(n,src,t),best.L);X.total++;for(const b of best.L){U.pay(b,'a',Math.max(0,mo-s.N[n].mo)/best.L.length);cnt[b.id]=(cnt[b.id]||0)+1}a.tt=t;a.tx=T();redo();continue}
  // 自国が攻められるときは、守りの戦術を尋ねる。尋ねるあいだも、攻める兵の見込みが合うように所属を選んだままにする
  if(npc){const q=as(a,()=>WU.foeAsk(n,src,t,gid),best.L);own=q.own;if(q.ask){WU.setPool(pool(a,best.L));try{dt=yield q.ask}finally{WU.setPool(null)}own=false}}
  const res=as(a,()=>WU.attack(n,src,t,undefined,gid,{sp,...(tac?{tac}:{}),...(dt||(own?{help:[]}:{}))}),best.L);if(!res){redo();continue}if(dt)yield{res};
  X.total++;const cost=mo-s.N[n].mo;for(const b of best.L){U.pay(b,'a',Math.max(0,cost)/best.L.length);cnt[b.id]=(cnt[b.id]||0)+1}a.tt=t;a.tx=T();const mate=best.L.length>1?`${best.L.slice(1).map(b=>b.nm).join('・')}とともに`:'';
  if(res.took){delete a.cd[t];delete a.fl?.[t];set(a,'atk',`${M[t].n}を占領した`);U.note(a,`${mate}${M[t].n}を占領した(損害${WU.fmt(res.lossA)}人)`,'take',t)}else{a.fl=a.fl||{};a.fl[t]=Math.min(3,(a.fl[t]||0)+1);a.cd[t]=T()+A.cool[a.fl[t]];set(a,'atk',`${M[t].n}への攻撃は${res.win?'勝ったが占領できなかった':'失敗した'}`);U.note(a,`${mate}${M[t].n}への攻撃は${res.win?'勝ったが、占領できず引き揚げた':'失敗した'}(損害${WU.fmt(res.lossA)}人)`,'fail',t)}
  a.cs=(a.cs||0)+Math.round(res.lossA/best.L.length);if(n===s.me&&a.au.rep)yield{res};yield* WU.draftAsk();if(!s.N[n].al)return;const X0=X;scan(n);X.total=X0.total;X.did=X0.did;X.lim=X0.lim;X.odds=X0.odds;X.flee=X0.flee;X.first=X0.first;X.easy=X0.easy;X.sims=X0.sims;X.tries=X0.tries;if(!X.E.length)return}}
/* ---- 進む ---- */
// 攻めるために集まる地域。目標にいちばん近い、敵と隣り合う自国の地域
function staging(a,P){const n=a.n,c=c$(a),at=U.main(c);if(at<0)return-1;if(a.sg!==undefined&&T()-(a.sgt||0)<A.hold&&WU.enter(n,a.sg)&&front(a.sg)&&(a.sgk===(P.o?U.goalX(P.o):P.eff)))return a.sg;
 const goals=P.j.R&&P.j.R.length?P.j.R:null,d=goals&&steps(goals),cl=P.by?P.by.cl:{},L=[...new Set([...WU.regs(n),...WU.hosts(n).flatMap(h=>WU.war(n,h)?[]:WU.regs(h).filter(i=>front(i)))])].filter(i=>front(i)&&(!WU.overseas(at,i)||a.au.sea)&&(own(i)||a.au.sea||!WU.overseas(at,i)));let b=-1,bv=-1e9;
 for(const i of L){const best=Math.max(...WU.nb(i).filter(j=>foe(j)&&(a.au.land||!WU.isSea(i,j))).map(j=>wish(a,P,j)),-99);if(best<=-99)continue;const v=best-(d?d[i]*3:0)-WU.turns(at,i,n)*8-(own(i)?0:6)-(cl[i]&&cl[i]!==a.id?22:0);if(v>bv){bv=v;b=i}}
 // 陸で向き合う敵がいなければ、目標に近い自国の海岸へ
 if(b<0&&a.au.land){const E=(goals||X.E.flatMap(WU.regs)).filter(t=>foe(t)&&WU.coast(t)).slice(0,60);if(E.length)for(const i of WU.regs(n))if(WU.coast(i)&&(!WU.overseas(at,i)||a.au.sea)){const v=-Math.min(...E.map(t=>WU.dist(i,t)))/1000-WU.turns(at,i,n)*2;if(v>bv){bv=v;b=i}}}
 if(b>=0){a.sg=b;a.sgt=T();a.sgk=P.o?U.goalX(P.o):P.eff;if(P.by){for(const k in cl)if(cl[k]===a.id)delete cl[k];cl[b]=a.id}}return b}
// 散らばった兵を to へ集める。front にいて役に立っている兵は動かさない
// most:集める人数の上限(もういる分と、向かっている分も含む)
function gather(a,to,stay,label,kind='move',most=Infinity){X.ak=kind==='help'?'aid':label==='進んでいる'?'go':'mv';if(!a.au.mv&&kind!=='order')return 0;let n=0,m=0,left=most-c$(a).at.reduce((t,x)=>t+(x[0]===to?x[1]:0),0);const least=kind==='order'?1:Math.max(A.mvmin,Math.min(2000,c$(a).m*.03));for(const[i]of spots(a).map(x=>[x[0],WU.turns(x[0],to,a.n)]).sort((p,q)=>p[1]-q[1])){if(i===to||n>=6||left<1)continue;if(stay&&stay(i))continue;const k=Math.min(left,spare(a,i,undefined));if(k<least)continue;const c=go(a,i,to,k,0,kind==='order');if(c){n++;m+=c;left-=c}}if(m){const t=Math.max(...c$(a).at.filter(x=>x[3]!=='mv'&&x[0]!==to).map(x=>WU.turns(x[0],to,a.n)),1);set(a,kind==='res'?'help':'move',`${M[to].n}へ${label}`);a.nx=`${M[to].n}へ${WU.fmt(m)}人が移動中(最長${t}ターン)`;U.note(a,`${M[to].n}へ${WU.fmt(m)}人が${label}`,'move',to)}return m}
function advance(a,P){const n=a.n,j=P.j,o=P.o;
 if(j.s==='go')return gather(a,o.r,null,o.k==='move'?'向かった':'集まっている','order');
 if(o&&o.k==='help'){const L=WU.regs(o.n).filter(i=>WU.enter(n,i)&&front(i)).map(i=>[i,WU.threat(o.n,i)]).sort((p,q)=>q[1]-p[1]);if(!L.length)return why(a,`${WU.nm(o.n)}と共通の敵が、前線にいない`);const at=c$(a).at.find(x=>x[3]==='g'&&S().R[x[0]].o===o.n&&front(x[0]));return gather(a,at?at[0]:L[0][0],i=>S().R[i].o===o.n&&front(i),`${WU.nm(o.n)}を助けに向かった`,'help')}
 if(j.s==='wait'){const L=WU.regs(n).filter(i=>WU.nb(i).some(q=>S().R[q].o===(o.n||S().R[o.r].o)));why(a,j.x);if(L.length&&U.main(c$(a))>=0){const at=U.main(c$(a)),d=j.at&&j.at.length?steps(j.at):null,to=L.sort((p,q)=>(d?d[p]-d[q]:0)||WU.turns(at,p,n)-WU.turns(at,q,n))[0];gather(a,to,i=>L.includes(i),'集まっている','mass')}return}
 if(P.eff==='res'||a.ro==='res'){const b=a.hm.find(own)??(own(X.cap)?X.cap:undefined);if(b!==undefined&&!gather(a,b,i=>i===b||front(i)&&threat(i)>power(i)*.8,'戻っている'))why(a,`${M[b].n}で待機している`);return}
 if(P.eff==='order'){const L=[...area(a,P)].filter(i=>own(i)&&S().R[i].m<WU.rebNeed(i)&&WU.rebRisk(i)>0).sort((p,q)=>WU.rebRisk(q)-WU.rebRisk(p));if(!L.length)return why(a,'反乱の恐れがある地域はない');for(const t of L.slice(0,3)){const x=spots(a).filter(x=>x[0]!==t&&WU.turns(x[0],t,n)<=2&&spare(a,x[0])>=A.mvmin).sort((p,q)=>spare(a,q[0])-spare(a,p[0]))[0];if(x)go(a,x[0],t,Math.min(spare(a,x[0]),WU.rebNeed(t)-S().R[t].m))}return}
 if(P.eff==='def'||a.ro==='rear'||a.rt||j.s==='hold'){if(o&&o.k==='wait')return why(a,'いまの戦線で待機している');const L=[...area(a,P)];if(!L.length)return;const in1=new Set(L);const to=L.slice().sort((p,q)=>threat(q)-threat(p)||WU.value(q)-WU.value(p))[0];if((a.hm.length||P.obj.length)&&!gather(a,to,i=>in1.has(i)||front(i)&&threat(i)>power(i)*.8,'配置につくため移動している'))why(a,gaps(L).length?'守る兵が足りない':'担当の地域を守っている');else why(a,'いまの地域を守っている');return}
 if(!X.E.length)return why(a,'交戦している国がない');const to=staging(a,P);if(to<0)return why(a,a.au.sea?'攻められる敵の地域に近づけない':'敵は海の向こうにいる。自動海上移動がオフなので進めない');
 // 自分だけに出された目標がなければ、ほかの軍団がもう前線にいる分を引き、小さな敵に何個もの軍団が押し寄せないようにする
 const need=enough(a,j),most=a.obj.length&&!P.by?need:need-massed(a,j);if(most<A.min&&!front(U.main(c$(a))))return why(a,'前線の兵が足りているので待機している');
 gather(a,to,i=>i===to||front(i)&&WU.nb(i).some(q=>foe(q)&&(!j.R||!j.R.length||steps(j.R)[q]<=steps(j.R)[to])),'進んでいる','move',most)}
// 攻める相手の国境に、a のほかの軍団がもういる人数と、向かっている人数
function massed(a,j){const s=S(),O=new Set(foesOf(j)),near=i=>s.R[i]&&WU.nb(i).some(q=>O.has(s.R[q].o)),all=h=>AF.sum(h.ar||{})-(h.ar?.[a.id]||0);let t=0;for(const i of WU.regs(a.n))if(s.R[i].ar&&near(i))t+=all(s.R[i]);for(const f of s.mv)if(f.n===a.n&&f.ar&&f.j>=0&&near(f.j))t+=all(f);return t}
const foesOf=j=>j.R&&j.R.length?[...new Set(j.R.map(t=>S().R[t].o))].filter(o=>X.es.has(o)):X.E;
// 攻めるのに十分な人数。交戦国の兵力の見積もりから決め、小さな敵に全軍を向かわせない
function enough(a,j){const e=foesOf(j).reduce((t,o)=>t+WU.est(a.n,o),0);return Math.max(3000,e*A.force/Math.max(.01,WU.strength(a.n,1)))}
/* ---- 反乱・援軍・将軍 ---- */
function quell(a,P){if(!a.au.reb)return;const near=new Set(area(a,P)),at=U.main(c$(a));for(const i of WU.rebels(a.n)){if(!near.has(i)&&P.eff!=='order'&&!(at>=0&&WU.turns(at,i,a.n)<=1))continue;let c=0;as(a,()=>{for(const[j,m]of WU.quellPlan(a.n,i))if(!held(j)&&(!WU.overseas(j,i)||a.au.sea)){WU.send(j,i,{m},a.n);c+=m}});if(c){set(a,'reb',`${M[i].n}の反乱を鎮めに向かった`);U.note(a,`${M[i].n}の反乱を鎮めに、${WU.fmt(c)}人が向かった`,'reb',i)}}}
function rescue(L,Ps){const need=gaps(WU.regs(X.n)).slice(0,8);if(!need.length)return;for(const a of L.filter(a=>a.au.aid&&!a.rt&&Ps[a.id].eff!=='hand').sort((p,q)=>(q.ro==='res'||Ps[q.id].eff==='res')-(p.ro==='res'||Ps[p.id].eff==='res'))){const c=guard(a,need.map(x=>x[0]).filter(i=>i===X.cap||S().R[i].ar||a.ro==='res'||Ps[a.id].eff==='res'),1,a.ro==='res'||Ps[a.id].eff==='res'?A.near:2);if(c)a.s='help'}}
function staff(a){if(!a.au.gen)return;const c=c$(a),to=U.main(c);if(to<0||!WU.enter(a.n,to))return;for(const id of a.gs){const g=U.gen(a.n,id);if(!g||!WU.ready(g)||g.at===to)continue;const here=c.at.find(x=>x[0]===g.at);if(here&&here[1]>=c.m*.3)continue;WU.genMove(a.n,id,to)}}
// 指揮官がいなくなったとき。設定していれば、所属の将軍から後任を立てる
function lead(x,isG){if(!x.ld||U.gen(x.n,x.ld))return;x.ld=0;x.lz=1;const w=isG?'司令官':'軍団長',a=isG?null:x;if(a)x.gs=x.gs.filter(id=>U.gen(x.n,id));let t=`${x.nm}の${w}がいなくなった`;if(U.am().cm&&x.n===S().me){const g=U.spareGen(x.n,a);if(g){U.setLead(x.id,g.id,isG);t+=`。後任は${WU.gname(g)}`}}if(a)U.note(a,t,'ld');else x.hi.push([T(),t]);if(x.n===S().me)U.alarm('ld'+x.id+T(),t)}
/* ---- 1か月 ---- */
function checkUp(a){a.gs=a.gs.filter(id=>U.gen(a.n,id));lead(a);const c=c$(a);for(const t in a.cd)if(a.cd[t]<=T())delete a.cd[t];if(a.b0===undefined){a.b0=c.m;a.cs=0}if(a.tg&&a.au.ret){const r=c.m/a.tg,cum=(a.cs||0)/Math.max(1,a.b0);if(!a.rt&&c.m>0&&(r<a.sf.ret||cum>a.sf.cum)){a.rt=T();U.note(a,`兵が減り、攻撃をやめて立て直しに入った`,'ret');if(a.n===S().me)U.alarm('rt'+a.id,`${a.nm}が、兵が減ったため攻撃をやめた`)}else if(a.rt&&(r>=A.resume||a.fp==='none'&&T()-a.rt>=3||T()-a.rt>=12)){delete a.rt;a.b0=c.m;a.cs=0;U.note(a,'立て直しを終えた')}}else if(a.rt&&!a.au.ret)delete a.rt}
const fresh=P=>{const n=X.n;if(P.o)P.j=judge(n,P.o);else if(P.pol==='back')P.j={s:'ok',R:lostLand(n)};else if(P.pol==='cap'&&X.E.length)P.j={s:'ok',R:[S().N[X.E.slice().sort((q,w)=>WU.est(n,q)-WU.est(n,w)||(q<w?-1:1))[0]].cap]}};
// cache:方面軍の目標は、月に1回だけ見直す。渡さなければ、見るだけで何も書き換えない
function planOf(a,cache){const p=U.plan(a),x=p.by||a;let r=p.by&&cache&&cache[p.by.id];if(!cache){const o=x.obj[x.ox]||null;r=[o,o?judge(a.n,o):{s:x.obj.length?'end':'none'}]}if(!r){r=review(x,p.by?null:a);if(p.by)cache[p.by.id]=r}const[o,j]=r,go=!!o&&['occ','nat','cap','back','def'].includes(o.k)&&j.s==='ok',P={by:p.by,pol:p.pol,obj:x.obj,o,j,go:go&&(a.au.atk||p.pol==='hand')};
 if(p.pol==='back'&&!o){const L=lostLand(a.n);if(L.length)P.j={s:'ok',R:L};else if(cache){x.pol='def';P.pol='def';const t='領土を取り返し終わり、防衛に切り替えた';if(p.by)p.by.hi.push([T(),t]);else U.note(a,t,'done')}}
 P.eff=P.pol==='auto'?go?mood(a)==='def'?'care':'auto':mood(a):P.pol;if(P.pol==='cap'&&!o)fresh(P);return P}
// 国 n の軍団を1か月動かす。戦いを画面で見る軍団があると、{res} を渡して待つ
function* run(n,opt){const s=S(),m=U.am();if(!U.list(n).length)return 0;scan(n);if(opt)Object.assign(X,opt);m.bs=U.base(n);for(const g of U.groups(n))lead(g,true);const L=U.list(n);for(const a of L){delete a.why;delete a.nx;delete a.poor;delete a.wx;delete a.pc;checkUp(a)}
 const cache={},Ps={};for(const a of L)Ps[a.id]=planOf(a,cache);for(const g of U.groups(n))if(!g.ps)U.roles(g,L,Ps,{threat,power,steps,c$});
 const on=L.filter(a=>{const c=c$(a);if(U.paused(a)){set(a,'pause','一時停止中');return false}if(!c.m){set(a,'empty','兵がいない。編成で兵を加える');supply(a,Ps[a.id]);return false}a.s='wait';return true}).sort((p,q)=>(Ps[q.id].by?.pr??2)-(Ps[p.id].by?.pr??2)||q.pr-p.pr||p.id-q.id),free=on.filter(a=>Ps[a.id].eff!=='hand');
 // 守り。首都がいちばん先
 const cap1=()=>{for(const a of free)if(a.au.def)guard(a,[X.cap].filter(i=>i>=0&&own(i)),2,2)},hold=()=>{for(const a of free)if(a.au.def&&(!X.first||Ps[a.id].eff==='def'))guard(a,[...area(a,Ps[a.id])],1);rescue(free,Ps);for(const a of free)if(a.au.ret)flee(a);redo()},fight=()=>strike(on.filter(a=>Ps[a.id].eff!=='hand'||Ps[a.id].o),Ps);let hits=0;
 // コンピューターの国は、首都の守りの次に攻める(first)。移動に資金を使いすぎて、攻められなくなるのを防ぐ。攻めた兵は、その月はもう動かない。地域ごとに兵を回すのも、防衛を任された軍団だけにする
 cap1();if(X.first){redo();yield* fight();hits=X.total;if(!s.N[n].al)return hits;scan(n);Object.assign(X,opt);if(!X.E.length)return hits}hold();
 for(const a of on)supply(a,Ps[a.id]);redo();for(const a of free)quell(a,Ps[a.id]);
 // 移動が先、攻撃が後。隣に敵のいる兵は動かさないので、同じ兵が両方に使われることはない
 for(const a of on){const P=Ps[a.id];if(P.eff==='hand'&&!P.o){set(a,'hand','指示を待っている');continue}advance(a,P)}redo();if(!X.first){yield* fight();hits=X.total;if(!s.N[n].al)return hits}scan(n);
 for(const a of on){if(!U.get(a.id))continue;staff(a);const P=Ps[a.id];delete a.pc;if(a.s==='wait'){const c=c$(a);if(a.poor)set(a,'poor','予算が足りず、行動を見送った');else if(c.mv>=c.m*.4){a.s='move';if(!a.why||a.why.includes('予算'))a.why='移動の途中'}else if(!P.o&&P.j.s==='end')set(a,'done','目標をすべて達成した。次の目標を待っている');else if(P.eff==='def'||a.ro==='rear')a.s='def';if(a.wx&&(P.go||a.au.atk)&&!a.poor)a.why=a.wx;why(a,P.eff==='hand'?'指示を待っている':'攻める機会を待っている')}
  a.po=P.eff;a.idle=a.s==='wait'||a.s==='poor'?(a.idle||0)+1:0;if(a.idle===A.stall&&n===s.me&&P.o)U.alarm('st'+a.id,`${a.nm}は${A.stall}か月動けていない(${a.why})`);if(a.poor){if(a.ov==='stop'&&!a.ps){a.ps=1;U.note(a,'予算を超えたため、一時停止した')}if(a.idle>=2&&n===s.me)U.alarm('po'+a.id,`${a.nm}は予算が足りず、行動できない`)}}X=null;return hits}
function* step(){const m=U.am();if(!m)return;m.tm=0;const t=G.performance?performance.now():0;try{if(!m.ps)yield* run(S().me);else for(const a of U.list())set(a,'pause','全軍が一時停止中')}finally{X=null;WU.setPool(null)}if(t)WU.army.ms=performance.now()-t}
// コンピューターの国 n の軍団を1か月動かす。lim:攻撃の上限。攻撃した回数を返す
// 攻めるかどうかの厳しさは、難易度・政権の方針・戦争疲労度・兵の不足で変わる。これまでの判断と同じ決め方
function* cpuStep(n,lim){const s=S(),x=s.N[n],lv=WU.wearLv(x.we),tired=WU.manShort(n),pa=WU.pol.ai.atk(n)-C.cpu.odds-(s.dif-1)*C.cpu.bold+Math.max(tired?.1:0,WU.WEAR.ai.atk[lv]||0),t=G.performance?performance.now():0;U.mind(n);let k=0;try{k=yield* run(n,{lim:tired||lv>=3?Math.ceil(lim/2):lim,odds:()=>pa,first:1,flee:C.cpu.flee,easy:C.cpu.easy,sims:C.cpu.sims,tries:C.cpu.tries})}finally{X=null;WU.setPool(null)}if(t)U.cms=(U.cms||0)+performance.now()-t;return k||0}
Object.assign(U,{step,cpuStep,judge,
 // 地域 t を守る兵の半分以上が、守りと戦術を任せた軍団のものか。そのときは、攻められても画面を止めて尋ねない
 trust:t=>{const h=S().R[t],m=U.am();if(!m||m.ps||!h.ar)return false;let c=0;for(const id in h.ar){const a=U.get(id);if(a&&a.n===h.o&&a.au.def&&a.au.tac&&a.pol!=='hand'&&!U.paused(a))c+=h.ar[id]}return c>0&&c>=h.m*.5},lostLand,touch:L=>{const m=U.am();if(m)for(const i of L)if(i>=0)m.tk[i]=T()+1},allow:(q,ok)=>{const m=U.am();if(ok)q.ok=1;else{m.rq=m.rq.filter(x=>x!==q);const a=U.get(q.a);if(a)a.cd[q.t]=T()+A.hold}},
 // 画面で見込みを出す。軍団 a が、いま t を攻めたら。月は進めない
 preview:(id,t)=>{const a=U.get(id);if(!a)return null;scan(a.n);try{const P=planOf(a);return draftPlan(a,P,t)}finally{X=null}}});
})(globalThis);
