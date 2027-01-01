// 方面軍の自動の判断。毎月、月を進める始めに1回だけ動く。攻撃・移動・徴兵・費用は、すべて engine.js のふつうの命令で行う
// 順番:前線の更新 → 攻撃線の状態 → 反乱 → 攻撃 → 兵の配り直し(守り・予備・集結) → 方面軍どうしの支援 → 徴兵 → 将軍。資金が足りなければ、後のものから行わない
// 宣戦・奇襲・同盟・講和・属国化・領土の分け方は、決して自動では行わない。攻めるのは、すでに交戦している国だけ
(function(G){'use strict';const WU=G.WU,U=WU.army,M=WU.MAP.reg,{TH:C,POLICY,KIND}=WU,A=C.ai,S=()=>WU.S,T=()=>S().t,clamp=U.clamp;
let X=null; // いまの月の下調べ。step と look のあいだだけある
/* ---- 下調べ ---- */
function scan(n){const s=S(),to=new Map();for(const f of s.mv)if(f.n===n&&!f.q&&f.j>=0)to.set(f.j,(to.get(f.j)||0)+f.m);return X={n,es:new Set(WU.enemies(n)),P:WU.garrison(n),to,th:new Map(),cap:s.N[n].cap,might:Math.max(.01,WU.strength(n,1)),total:0,lim:A.total,sims:A.sims,tries:A.tries,odds:0,easy:A.easy,out:{},did:{},men:0}}
const foe=i=>X.es.has(S().R[i].o),me=i=>S().R[i].o===X.n;
// 自分で動かした地域の兵は、その月は動かさない。共同作戦で集めた兵と、駐在中の援軍も
const held=(a,i)=>X.n===S().me&&U.am().tk[i]===T()||a.fx[i]===-1||WU.locked(X.n,i)||WU.staying(X.n,i);
// 敵の地域 j から受ける脅威。見えない所は見積もりで数える。1つの敵の部隊が同時に全部は攻められないので、隣り合う自国の地域の数で分ける
const foeMen=j=>WU.seen(X.n,j)?S().R[j].m:WU.guess(j,1).m;
function from(i,j){const s=S(),r=s.R[j],o=r.o;if(o===X.n||WU.friend(X.n,o))return 0;const w=X.es.has(o)?1:WU.prepOf(X.n,o)?A.prep:WU.rel(X.n,o)<-20?A.cold:0;if(!w)return 0;const k=M[j].a.reduce((t,q)=>t+(me(q)?1:0),0);return w*WU.strength(o,foeMen(j))*(WU.isSea(i,j)?A.sea:1)/Math.sqrt(Math.max(1,k))}
// 地域 i への脅威(戦力)。上陸に向かってくる、見えている船団も数える
function threat(i,skip){if(skip===undefined&&X.th.has(i))return X.th.get(i);let v=0;const s=S();if(me(i)){for(const j of WU.nb(i))if(j!==skip)v+=from(i,j);for(const g of s.gs)if(X.es.has(g.n)&&M[i].a.includes(g.i))v+=WU.strength(g.n,g.m);for(const f of s.mv)if(f.a&&f.j===i&&X.es.has(f.n)&&WU.fleetSeen(X.n,f))v+=WU.strength(f.n,f.m)}if(skip===undefined)X.th.set(i,v);return v}
// 脅威 v を防ぐのに要る兵の数。砦と地形の分は少なくてよい
const hard=i=>(1+(S().R[i].f||0)*A.fort)*Math.sqrt(WU.TERR[M[i].t]?.[1]||1),needOf=(i,v,k)=>v*A.need*k/X.might/hard(i);
// 地域ごとの最低の兵。占領地は反乱を抑える分、首都と大きな都市は多め
const garOf=(a,i)=>Math.max(a.gar*(1+Math.min(2,WU.value(i)/6)),WU.rebRisk(i)>0?WU.rebNeed(i):0,i===X.cap?X.P(i,false):0);
/* ---- 兵の配り方 ---- */
// 攻撃線の先頭の様子 {t:次に攻める地域,at:[攻める足場],e:敵の兵の見積もり,need:集めたい兵,have:もう足場にいる動ける兵}
function head(a,l,r){r=r||U.route(a,l);if(r.no||!r.foe.length)return{r};const k=r.p.indexOf(r.foe[0]),t=r.foe[0],pol=U.policyOf(a,l),L=WU.nb(t).filter(i=>U.mine(a,i)&&(a.sea||!WU.isSea(i,t)));if(r.land&&k>0&&U.mine(a,r.p[k-1])&&!L.includes(r.p[k-1]))L.push(r.p[k-1]);if(!L.length)return{r,t,at:[],e:foeMen(t),need:0,have:0};
 const s=S(),e0=WU.strength(s.R[t].o,foeMen(t))*(1+(s.R[t].f||0)*A.fort)*Math.sqrt(WU.TERR[M[t].t]?.[1]||1),side=M[t].a.filter(j=>foe(j)).reduce((v,j)=>v+WU.strength(s.R[j].o,foeMen(j)),0),need=Math.ceil(Math.max(A.min*3,(e0*1.5+side*.3*pol.flank)*Math.min(A.force,1.1+(l.fl||0)*.25)*(l.up||1)/X.might)*(l.k==='side'?.8:1));
 const at=L.sort((p,q)=>s.R[q].m-s.R[p].m),have=at.reduce((v,i)=>v+(a.fx[i]===-1?0:Math.max(0,s.R[i].m-hold(a,i,t))),0);return{r,t,at,e:foeMen(t),need,have}}
// 地域 i に残す兵。t を攻めるときは、t から受ける脅威を除く
const polAt=(a,i)=>{const f=a.fr.find(f=>f.R.includes(i));return U.polOf(a,f)},hold=(a,i,t)=>{const p=polAt(a,i);return Math.max(a.fx[i]>0?a.fx[i]:0,garOf(a,i)*(p.need<.7?.5:1),needOf(i,threat(i,t),p.need*.55*p.flank))};
const active=l=>l.go&&!l.ps&&!l.pp&&!['win','lose','stop','plan'].includes(l.s);
// 方面軍 a の兵の配り方を決める。何も動かさない
// 返り値 {c:地域→{m,inc,th,need,base,want,pr,f},short:[{i,miss,x}],rs:予備 {want,have,at},lo:余り,full:充足率,risk:危険度0〜3,front,rear}
function plan(a){const s=S(),L=U.regsOf(a),c=new Map(),pol=POLICY[a.pol];let F=0,B=0;const o={c,short:[],rs:{want:0,have:0,at:[]},lo:0,full:1,risk:0,m:0,inc:0,stage:new Map()};if(!L.length)return o;
 const inF=new Map();for(const f of a.fr)for(const i of f.R)if(!inF.has(i)||f.pr>inF.get(i).pr)inF.set(i,f);const cut=U.cutoff(a.n);
 for(const i of L){const r=s.R[i],f=inF.get(i),p=U.polOf(a,f),th=threat(i),inc=X.to.get(i)||0,gar=garOf(a,i);let need=Math.max(gar,needOf(i,th,p.need)),pr=1+Math.min(1,WU.value(i)/8)+(th?Math.min(2,th/Math.max(1,WU.strength(a.n,r.m+inc))):0);if(f)pr*=f.pr===3?1.5:f.pr===1?.7:1;if(i===X.cap)pr*=4;if(cut.has(i))pr*=1.2;
  if(a.fx[i]===-1)need=r.m+inc;else if(a.fx[i]>0)need=Math.max(need,a.fx[i]);c.set(i,{i,m:r.m,inc,th,gar,need,pr,f,p,fx:a.fx[i]||0});o.m+=r.m;o.inc+=inc}
 F=o.m+o.inc;
 // 前線に決めた必要兵力・配分割合と、防衛線
 for(const f of a.fr){const Q=f.R.filter(i=>c.has(i)),v=Math.max(f.need||0,(f.w||0)/100*F);if(!Q.length||!v)continue;const sum=Q.reduce((t,i)=>t+c.get(i).need,0);if(sum<v){const W=Q.reduce((t,i)=>t+c.get(i).th+1,0);for(const i of Q)c.get(i).need+=(v-sum)*(c.get(i).th+1)/W}}
 for(const d of a.df){const Q=d.R.filter(i=>c.has(i));if(!Q.length||d.k==='fall'&&!d.min)continue;const auto=d.k==='cap'?.1*F/Q.length:d.k==='two'?0:d.k==='def'?.03*F:.015*F;for(const i of Q){const x=c.get(i);x.need=Math.max(x.need,d.min||auto);x.pr*=d.k==='cap'?3:d.k==='def'?1.4:1.1}}
 const Q=[...c.values()].sort((p,q)=>q.pr-p.pr||p.i-q.i);for(const x of Q){B+=x.need;x.base=0;x.want=0}
 // 1:最低の兵(大事な所から) 2:必要な兵の6割 3:予備の半分 4:進めている攻撃線の分 5:必要な兵の残り 6:予備の残り。足りなければ、大事な所から満たす。だから、前線が破れそうなときは予備が先に使われる
 let left=F;const give=(x,v)=>{const k=Math.max(0,Math.min(left,v-x.base));x.base+=k;left-=k};for(const x of Q)if(x.fx)give(x,x.need);for(const x of Q)give(x,Math.min(x.need,x.gar));for(const x of Q)give(x,x.need*.6);const rv=Math.min(C.rvmax,a.rv*pol.rv);o.rs.want=Math.round(F*rv);let rs=Math.min(left,F*rv/2);left-=rs;const lines=a.ln.filter(active),am=lines.length?left*Math.max(0,...lines.map(l=>U.policyOf(a,l).conc))*.5:0;left-=am;for(const x of Q)give(x,x.need);{const k=Math.min(left,F*rv-rs);rs+=k;left-=k}left+=am;
 for(const x of Q)if(x.th>0&&x.base<x.need*.92){const e=Math.round(x.th/X.might),miss=Math.ceil(x.need-x.base);o.short.push({i:x.i,miss,hard:x.p.ret&&x.th>WU.strength(a.n,x.base)*x.p.ret?1:0,x:`${x.gar>=x.need&&WU.rebRisk(x.i)>0?'反乱を抑えるのに':`敵の脅威${WU.fmt(e)}人分に対し`}、兵が${WU.fmt(miss)}人足りない${x.i===X.cap?'(首都)':cut.has(x.i)?'(孤立)':''}`})}
 {const got=Q.reduce((t,x)=>t+x.base,0);o.full=B?Math.min(1,got/B):1}
 // 予備。前線のすぐ後ろの、敵と接していない地域に置く
 const any=Q.some(x=>x.th>0)||lines.length,hub=any?hubs(a,o,Q):Q.filter(x=>!x.fx).sort((p,q)=>q.m-p.m).slice(0,2).map(x=>x.i);o.rs.at=hub;o.rs.have=Math.round(rs);for(const x of Q)x.want=x.base;if(hub.length)for(const i of hub)c.get(i).want+=rs/hub.length;
 for(const x of Q)x.rs=hub.includes(x.i)?rs/hub.length:0;
 // 攻撃線ごとに、先頭の足場へ集める。主攻撃線が先
 if(any){let pool=left;for(const l of lines.sort((p,q)=>q.pr-p.pr||p.id-q.id)){const p=U.policyOf(a,l),h=head(a,l);o.stage.set(l.id,h);if(!h.at||!h.at.length||!p.atk)continue;const v=Math.min(left,pool*Math.min(1,p.conc*KIND[l.k].conc),h.need);if(v<A.min)continue;const Z=h.at.filter(i=>!c.get(i).fx).slice(0,3);if(!Z.length)continue;Z.forEach((i,k)=>{const q=v*(Z.length===1?1:k?(1-.6)/(Z.length-1):.6);c.get(i).want+=q;c.get(i).st=(c.get(i).st||0)+q});left-=v}}
 o.lo=Math.max(0,Math.round(left));
 // 余りは、脅威の大きい所へ。脅威がなければ、いまの所に置いておく
 if(left>0){const W=Q.reduce((t,x)=>t+(x.fx?0:x.th*x.pr),0);if(W>0)for(const x of Q){if(!x.fx)x.want+=left*x.th*x.pr/W}else{const G0=Q.filter(x=>!x.fx).map(x=>[x,Math.max(0,x.m+x.inc-x.want)]),Z=G0.reduce((t,g)=>t+g[1],0);if(Z>0)for(const[x,v]of G0)x.want+=left*v/Z}}
 const w=Q.filter(x=>x.th>0),r=w.length?Math.max(...w.map(x=>x.th/Math.max(1,WU.strength(a.n,x.m+x.inc)*hard(x.i)))):0;o.risk=!w.length||!w.some(x=>WU.nb(x.i).some(foe))?0:r>2.2?3:r>1.4?2:r>.9?1:0;return o}
function hubs(a,o,Q){const s=S(),c=o.c,F=Q.filter(x=>x.th>0||x.f).map(x=>x.i),d=U.stepsOf(F,6),two=new Set(a.df.filter(z=>z.k==='two').flatMap(z=>z.R)),was=new Set(a.rs||[]),n=Math.min(3,Math.max(1,Math.ceil(a.fr.length/2))),L=Q.filter(x=>!x.th&&!x.fx&&(d.get(x.i)??9)<=5);if(!L.length)return Q.filter(x=>!x.fx).sort((p,q)=>p.th-q.th||q.m-p.m).slice(0,1).map(x=>x.i);
 const hot=Q.filter(x=>x.th>0).sort((p,q)=>q.th*q.pr-p.th*p.pr).slice(0,n),out=[];for(const h of hot.length?hot:Q.slice(0,1)){let b=null,bv=-1e9;for(const x of L){if(out.includes(x.i))continue;const v=(two.has(x.i)?4:0)+(was.has(x.i)?2.5:0)-(d.get(x.i)??6)*1.5-WU.dist(x.i,h.i)/400+Math.min(1,WU.value(x.i)/10);if(v>bv){bv=v;b=x.i}}if(b!==null)out.push(b)}return out}
/* ---- 動かす ---- */
// 方面軍 a の金で、地域 i の兵 k 人を j へ。key:首都を守る移動(残す資金を取りくずしてよい)。動いた人数を返す
function go(a,i,j,k,kind,key){const n=a.n,s=S();if(i===j||k<1||k<A.mvmin&&!key&&kind!=='ret'||!WU.enter(n,j))return 0;if(!key&&kind!=='ret'&&(a.bk[j+'>'+i]??-99)>T()-A.back)return 0;
 return WU.withPool({n,ok:q=>q===i,fee:1-U.leadOf(U.leader(a)).fee},()=>{const m=WU.movable(i,n).m;if(m<1)return 0;const mo=s.N[n].mo,lim=U.room(a,key),f=WU.move(i,j,Math.min(1,(k+.5)/m),n,lim);if(!f||!f.m){if(lim<k*WU.moveUnit(i,j,n))X.poor=1;return 0}f.ak=kind;U.pay(a,'v',mo-s.N[n].mo);a.bk[i+'>'+j]=T();for(const q in a.bk)if(a.bk[q]<=T()-A.back)delete a.bk[q];X.did[a.id]=(X.did[a.id]||0)+1;return f.m})}
// 足りない地域へ、余っている地域から。大事な所から順に、近い兵を回す
function deploy(a,P){const n=a.n,s=S(),c=P.c,D=[...c.values()].map(x=>({x,d:x.want-x.m-x.inc})).filter(q=>!q.x.fled&&q.d>Math.max(A.mvmin,A.slack*q.x.want)).sort((p,q)=>q.x.pr*q.d/Math.max(1,q.x.want)-p.x.pr*p.d/Math.max(1,p.x.want)||p.x.i-q.x.i);let k=0,sum=0;const to={};
 const free=x=>{if(held(a,x.i)||x.fx===-1)return 0;const r=s.R[x.i],v=Math.min(r.m-r.fm,x.m-Math.max(x.want,x.fx>0?x.fx:0));return v>Math.max(A.mvmin,A.slack*x.want)?v:0};
 for(const{x,d}of D){let q=d;const src=[...c.values()].filter(y=>y!==x&&free(y)>0).map(y=>[y,WU.turns(y.i,x.i,n),WU.dist(y.i,x.i)]).filter(y=>y[1]<=A.far).sort((p,r)=>p[1]-r[1]||p[2]-r[2]);for(const[y]of src){if(q<A.mvmin||k>=A.moves)break;const m=go(a,y.i,x.i,Math.min(q,free(y)),x.st?'go':x.th>0?'aid':'mv',x.i===X.cap&&x.th>0);if(m){y.m-=m;x.inc+=m;q-=m;k++;sum+=m;to[x.i]=(to[x.i]||0)+m}}if(k>=A.moves)break}
 const top=Object.entries(to).sort((p,q)=>q[1]-p[1]);for(const[i,m]of top.slice(0,2)){const x=c.get(+i);U.note(a,x.st?`攻撃のため、${M[i].n}に${WU.fmt(m)}人を集めた`:x.th>0?`${M[i].n}の守りに、後方から${WU.fmt(m)}人を送った`:x.rs?`予備の${WU.fmt(m)}人を${M[i].n}に置いた`:`${M[i].n}へ${WU.fmt(m)}人を送った`,x.st?'mass':x.th>0?'def':'move',+i)}return sum}
// 守りきれない地域から退く。退けないときは、その理由を残す
function retreat(a,P){const s=S(),n=a.n,fall=new Set(a.df.filter(d=>d.k==='fall').flatMap(d=>d.R)),last=new Set(a.df.filter(d=>d.k==='cap').flatMap(d=>d.R));
 for(const x of[...P.c.values()].filter(x=>x.th>0).sort((p,q)=>q.th-p.th)){const ret=x.p.ret;if(!ret||x.fx||x.i===X.cap||last.has(x.i)||x.th<WU.strength(n,Math.max(x.m+x.inc,x.want*.8))*hard(x.i)*ret)continue;const m=Math.floor(s.R[x.i].m-s.R[x.i].fm);if(m<1||held(a,x.i))continue;const nm=M[x.i].n;
  if(!a.ret){X.warn.push([x.i,`${nm}は守りきれないが、自動撤退を許していない`]);continue}const L=[...fall].filter(j=>me(j)&&j!==x.i&&threat(j)<x.th*.8&&WU.turns(x.i,j,n)<=2).concat(M[x.i].a.filter(j=>me(j)&&threat(j)<x.th*.6)).sort((p,q)=>fall.has(q)-fall.has(p)||threat(p)-threat(q)||WU.dist(x.i,p)-WU.dist(x.i,q));
  if(!L.length){X.warn.push([x.i,`${nm}は危ないが、退く先がない`]);continue}const k=go(a,x.i,L[0],m,'ret');if(k){x.fled=1;x.m-=k;const y=P.c.get(L[0]);if(y)y.inc+=k;U.note(a,`${nm}の${WU.fmt(k)}人が${M[L[0]].n}へ退いた`,'ret',x.i)}else X.warn.push([x.i,`${nm}は危ないが、移動の資金が足りず退けない`])}}
// 方面軍どうしの支援。送る側の設定(sup)が許すときだけ、余った兵を足りない地域へ
function support(L,Ps){let k=0;const s=S(),n=X.n;for(const b of L.slice().sort((p,q)=>q.pr-p.pr||Ps.get(q.id).risk-Ps.get(p.id).risk)){const P=Ps.get(b.id);if(!P||U.paused(b)||b.au<1)continue;const want=P.short.map(z=>{const x=P.c.get(z.i);return{i:z.i,q:z.miss-Math.max(0,x.inc),hot:z.i===X.cap||x.th>WU.strength(n,x.m+x.inc)*2}});for(const l of b.ln){const h=P.stage.get(l.id);if(active(l)&&h&&h.at&&h.at.length&&h.have<h.need*.7)want.push({i:h.at[0],q:h.need-h.have,atk:1})}
  for(const w of want.slice(0,6)){for(const a of L){if(k>=A.help.n||w.q<A.min)break;if(a===b||!a.sup||U.paused(a)||a.au<1||w.atk&&a.sup<3||a.sup===1&&!w.hot)continue;const Q=Ps.get(a.id),near=[...Q.c.values()].map(x=>{const keep=Math.max(x.base+(x.rs||0)*(a.sup===3?A.help.keep:a.sup===1&&w.hot?.5:1)+(x.st||0),x.fx>0?x.fx:0);return[x,held(a,x.i)?0:Math.min(s.R[x.i].m-s.R[x.i].fm,x.m-keep),WU.turns(x.i,w.i,n)]}).filter(z=>z[1]>=A.min&&z[2]<=A.near).sort((p,q)=>p[2]-q[2]||q[1]-p[1]);
    for(const[x,v]of near){if(k>=A.help.n||w.q<A.min)break;const m=go(a,x.i,w.i,Math.min(v,w.q),'aid');if(m){x.m-=m;w.q-=m;k++;P.c.get(w.i).inc+=m;U.note(a,`${b.nm}の${M[w.i].n}へ${WU.fmt(m)}人を送った`,'help',w.i);U.note(b,`${a.nm}から${WU.fmt(m)}人の援軍が来る`,'help',w.i)}}}}}}
/* ---- 攻撃 ---- */
// 攻撃先の好み。道に沿う所ほど、包囲できる所ほど高い
function wish(a,l,t,r,cor){const p=U.policyOf(a,l),W=C.w,g=k=>p.w[k]??1,s=S(),o=s.R[t].o,val=WU.value(t),k=r.foe.indexOf(t);let v=W.goal*g('goal')*(k>=0?1/(1+k*.5):.35/(1+(cor.get(t)||1)))+W.eco*g('eco')*val/(val+4);if(t===r.next)v+=20;if(s.N[o].cap===t)v+=W.cap*g('cap');if(M[t].g===a.n||s.own0[t]===a.n)v+=W.home*g('home');
 const nb=M[t].a,our=nb.filter(j=>U.ours(a.n,j)).length;if(nb.length>1)v+=W.enc*g('enc')*(l.k==='ring'?1.8:1)*our/nb.length;v-=W.terr*(s.R[t].f||0)/3;if(l.tt===t)v+=W.stay;
 // 取ったあとに、敵の中へ細く突き出るのを嫌う
 v-=W.risk*.5*p.flank*Math.max(0,nb.filter(foe).length-our*1.5)/Math.max(1,nb.length);return v}
// 攻撃の案を1つ作り、勝率・損害・費用を調べる。だめなら no に理由が入る。つながる地域から同時に攻めるので、自然に合同攻撃になる
function draft(a,l,t,r,cor){const n=a.n,s=S(),o=s.R[t].o,pol=U.policyOf(a,l),mates=[a,...U.list(n).filter(b=>b!==a&&b.sup===3&&b.au>=1&&!U.paused(b))],near=WU.nb(t).filter(i=>me(i)&&(a.sea||!WU.isSea(i,t)));let src=[];
 const put=(b,i)=>{if(held(b,i))return;const q=s.R[i],m=Math.min(q.m-q.fm,q.m-hold(b,i,t)),v=q.m-q.fm;if(m>=50&&v>0)src.push([i,Math.min(1,m/v),n])};for(const i of near){const b=mates.find(b=>U.mine(b,i));if(b)put(b,i)}
 const land=!src.length&&a.sea&&r.land;if(land)for(const i of U.regsOf(a).filter(i=>WU.lands(i,t)).sort((p,q)=>WU.dist(p,t)-WU.dist(q,t)).slice(0,4))put(a,i);if(!src.length)return{no:'出せる兵がいない'};
 const men=()=>src.reduce((v,[i,p])=>v+(s.R[i].m-s.R[i].fm)*p,0),most=X.top[a.id]*(a.share??.6)-(X.out[a.id]||0);let m=men();if(m<A.min)return{no:'出せる兵が少ない'};if(most<A.min)return{no:'今月の攻撃に出す兵の上限に達した'};if(m>most)src=src.map(([i,p,z])=>[i,p*most/m,z]);
 const room=Math.min(U.room(a),s.N[n].mo);let fee=WU.strikeCost(n,src,undefined,t);if(fee>room){const b=WU.strikeBase(n,t),k=(room-b)/(fee-b)*.97;if(!(k>.25))return{no:'攻撃の予算が足りない',poor:1};src=src.map(([i,p,z])=>[i,p*k,z]);fee=WU.strikeCost(n,src,undefined,t);if(fee>room)return{no:'攻撃の予算が足りない',poor:1}}
 const gid=WU.genBest(n,src.map(x=>x[0]),t),fc=(q,sp)=>WU.forecast(n,q,t,X.sims,gid,{sp});let sp=false,f=fc(src,false);if(!f||f.am<A.min*.5)return{no:'出せる兵が少ない'};const need=clamp((a.odds||pol.odds)-X.odds,.45,.95),g=gid&&U.gen(n,gid);
 if(g&&WU.spReady(g)&&(f.p<need||s.N[o].cap===t&&f.p<.9)&&WU.realFight(f.am,f.dm)){const f2=fc(src,true);if(f2&&f2.p>f.p+.08){f=f2;sp=true}}
 if(f.p>=X.easy[0]&&f.am>f.dm*X.easy[1]&&f.am>3000){const k=Math.max(.2,f.dm*X.easy[1]/f.am),q=src.map(([i,p,z])=>[i,p*k,z]),f2=fc(q,false);if(f2&&f2.p>=X.easy[0]&&f2.take>=f.take-.08){src=q;f=f2;sp=false;fee=WU.strikeCost(n,src,undefined,t)}}
 const la=(f.la[0]+f.la[1])/2,lr=la/Math.max(1,f.am),z={t,src,gid,sp,f,fee,la,lr,need,land},pct=v=>Math.round(v*100);if(f.p<need){z.no=`勝率${pct(f.p)}%で、下限の${pct(need)}%に届かない`;return z}if(f.am<f.dm*(a.ratio||pol.ratio)){z.no='敵との兵力の差が大きい';return z}if(lr>(a.loss||pol.loss)){z.no=`見込みの損害が${pct(lr)}%で多すぎる`;return z}
 // 取ったあとに、周りの敵から受ける反撃。見えない地域は数えない
 let back=0;for(const j of M[t].a)if(foe(j)&&WU.seen(n,j))back+=WU.strength(s.R[j].o,s.R[j].m);const risk=clamp(back/Math.max(1,WU.strength(n,f.am-la))/3,0,1.5),W=C.w,k=q=>pol.w[q]??1;if(risk>1.2&&pol.flank>=1.5){z.no='取っても、周りの敵から大きな反撃を受ける';return z}
 z.v=wish(a,l,t,r,cor)+W.odds*k('odds')*(f.p-need)*2-W.loss*k('loss')*lr-W.cost*Math.min(1,fee/Math.max(1,s.N[n].mo))-W.risk*k('risk')*risk*pol.flank-W.tired*s.N[n].we/100-(land?W.far:0);return z}
// 攻撃線 l の、いちばんよい攻撃先。道から離れすぎた所は選ばない
function best(a,l,skip){const s=S(),r=U.route(a,l);if(r.no)return{no:r.no,r};if(!r.foe.length)return{no:'進む先がない',r};const cor=U.corridor(r,Math.min(4,(l.dv??1)+(l.wd||0))),near=new Set();for(const i of U.regsOf(a))if(s.R[i].m-s.R[i].fm>=50)for(const j of WU.nb(i))if(foe(j)&&cor.has(j)&&(a.sea||!WU.isSea(i,j)))near.add(j);if(r.land&&foe(r.foe[0]))near.add(r.foe[0]);
 const c=[...near].filter(t=>!skip.has(t)&&!(l.cd[t]>T())&&!WU.opAt(t)).map(t=>[t,wish(a,l,t,r,cor)]).sort((p,q)=>q[1]-p[1]||p[0]-q[0]).slice(0,X.tries);if(!c.length)return{no:near.size?'失敗した所を、もう一度攻める準備をしている':'敵と接する所に、動ける兵がいない',r};let b=null,no='',poor=0,weak=0;for(const[t]of c){const z=draft(a,l,t,r,cor);if(z.no){no=no||`${M[t].n}:${z.no}`;poor|=z.poor||0;weak|=z.f?1:0;continue}if(!b||z.v>b.v)b=z}return b?{...b,r}:{no,poor,weak,r}}
/* ---- 攻撃線の状態 ---- */
const say=(a,l,s,x)=>{l.s=s;l.x=x||''};
function finish(a,l,s,x){say(a,l,s,x);l.go=0;l.on=0;l.t1=T();delete l.pp;U.am().rq=U.am().rq.filter(q=>!(q.a===a.id&&q.l===l.id));U.note(a,`${l.nm}:${x}`,s==='win'?'done':'void');if(a.n===S().me&&s!=='stop')U.alarm('l'+l.id+s,`${a.nm}の${l.nm}は、${x}`)}
// 攻撃の準備 {p:0〜100,men,need,flank,fee,x:足りないもの}。兵の集まり6割、側面の守り・資金・経路が残り
function prepare(a,l,P){const h=P.stage.get(l.id)||head(a,l);if(h.r.no)return{p:0,x:h.r.no,h};if(!h.at||!h.at.length)return{p:10,x:'攻める足場になる、敵と隣り合う担当地域がない',h};const men=Math.min(1,h.have/Math.max(1,h.need)),F=h.at.map(i=>P.c.get(i)).filter(Boolean),flank=F.length?F.reduce((t,x)=>t+Math.min(1,(x.m+x.inc)/Math.max(1,x.gar)),0)/F.length:1,fee=WU.strikeBase(a.n,h.t)*2,cash=Math.min(1,U.room(a)/Math.max(1,fee)),p=Math.round((men*.6+flank*.15+cash*.15+.1)*100);return{p,men:h.have,need:h.need,x:men<1?h.need>P.m*.9?`この方面軍の兵だけでは${M[h.t].n}を攻めきれない。地域を加えるか、徴兵や増援がいる`:`${M[h.t].n}の手前に、あと${WU.fmt(Math.max(0,h.need-h.have))}人集める`:cash<1?'攻撃の資金が足りない':flank<1?'側面の守りが薄い':'',h}}
function review(a,l,P){if(l.pp||['win','lose'].includes(l.s)&&!l.go)return;if(!l.go){if(l.s!=='stop')say(a,l,'plan','');return}if(l.ps||U.paused(a))return say(a,l,'stop',l.ps?'自分で止めた':'方面軍を停止している');const j=U.judgeLine(a,l);if(j.s==='done')return finish(a,l,'win',j.x);if(j.s==='void')return finish(a,l,'stop',`${j.x}ので止めた`);if(a.au<2)return say(a,l,'stop',`自動化が「${WU.AUTO[a.au][0]}」のため、自動では攻めない`);
 const pol=U.policyOf(a,l);if(!pol.atk||pol.atk===1&&l.k!=='back'&&l.g.k!=='home')return say(a,l,'stop',`作戦方針が「${pol.n}」のため、自動では攻めない`);l.d0=l.d0||1;const q=prepare(a,l,P);l.pv=q.p;if(j.s==='wait')return say(a,l,'mass',j.x);if(q.h.r.no)return say(a,l,'fix',q.h.r.no);
 if(l.rg>T())return say(a,l,'fix','失敗が続いたため、兵を集め直している');if(l.on)return say(a,l,l.s==='go'&&l.lt>=T()-1?'go':'run','');const ready=q.p>=pol.prep*100||X.first&&q.men>=q.need;if(l.md==='date'&&T()<l.at)return say(a,l,ready?'ready':'mass',`${2027+Math.floor(l.at/12)}年${l.at%12+1}月の開始を待っている`);if(!ready)return say(a,l,'mass',q.x);
 if(l.md==='ok'&&!l.ok||a.au===2&&!l.ok){ask(a,l,'go');return say(a,l,'ready','開始の許可を待っている')}l.on=1;delete l.ok;say(a,l,'run','');U.note(a,`${l.nm}の攻撃を始めた(準備${q.p}%)`,'start',q.h.t)}
// 許可を求める。k:'go' 作戦の開始 'hit' 1回の攻撃 'line' 攻撃線の提案
function ask(a,l,k,z){if(a.n!==S().me)return null;const L=U.am().rq;let q=L.find(q=>q.a===a.id&&q.l===l.id&&q.k===k&&(!z||q.t===z.t));if(!q)L.push(q={a:a.id,l:l.id,k,at:T(),...(z?{t:z.t}:{})});if(z)Object.assign(q,{p:Math.round(z.f.p*100),m:Math.round(z.f.am),c:Math.ceil(z.fee)});return q}
function* strike(L,Ps){const n=X.n,s=S(),cnt={},hit=new Map();for(const a of L){X.top[a.id]=Ps.get(a.id).m}let guard=0;
 const go1=L.flatMap(a=>a.ln.filter(l=>l.go&&l.on&&['run','go'].includes(l.s)).map(l=>({a,l}))).sort((p,q)=>q.l.pr-p.l.pr||q.a.pr-p.a.pr||p.l.id-q.l.id);for(const q of go1)hit.set(q.l,new Set());
 while(go1.length&&X.total<X.lim&&guard++<X.lim*3){let b=null;for(const q of go1){const{a,l}=q,pol=U.policyOf(a,l);if((cnt[l.id]||0)>=pol.hit)continue;if(q.k!==X.total)q.z=null,q.k=X.total;q.z=q.z||best(a,l,hit.get(l));if(q.z.no){if(!(cnt[l.id]>0)){l.nx=q.z.no;q.w=q.z.weak}if(q.z.poor)X.poor=1;continue}const v=q.z.v+l.pr*8;if(!b||v>b.v)b={...q,v}}
  if(!b)break;const{a,l,z}=b,{t,src,gid,sp,f}=z,o=s.R[t].o,h=hit.get(l);h.add(t);
  if(a.au===2&&n===s.me){const q=ask(a,l,'hit',z);if(!q.ok){l.nx=`${M[t].n}への攻撃の許可を待っている`;cnt[l.id]=99;continue}U.am().rq=U.am().rq.filter(x=>x!==q)}
  const mo=s.N[n].mo,npc=n!==s.me,men=f.am,tac=!npc?Object.keys(WU.TAC)[(T()*7+t+a.id)%3]:undefined;let dt=null,own=false;
  // コンピューターの国の海からの攻撃は、これまでどおり船団で向かい、着いた月に上陸する
  if(npc&&src.every(([i])=>WU.crosses(i,t))){X.total++;cnt[l.id]=(cnt[l.id]||0)+1;if(!s.mv.some(f=>f.a&&f.n===n&&f.j===t)){WU.sail(n,src,t);U.pay(a,'a',Math.max(0,mo-s.N[n].mo))}continue}
  if(npc){const q=WU.foeAsk(n,src,t,gid);own=q.own;if(q.ask){dt=yield q.ask;own=false}}
  const res=WU.attack(n,src,t,undefined,gid,{sp,...(tac?{tac}:{}),...(dt||(own?{help:[]}:{}))});X.total++;if(!res)continue;if(dt)yield{res};cnt[l.id]=(cnt[l.id]||0)+1;X.out[a.id]=(X.out[a.id]||0)+men;U.pay(a,'a',Math.max(0,mo-s.N[n].mo));l.ls+=res.lossA;l.tt=t;X.hit[a.id]=1;const join=src.length>1?`${src.length}地域から合同で`:'';
  if(res.took){l.tk++;l.fl=0;delete l.up;l.lt=T();delete l.cd[t];l.nx='';say(a,l,'go','');U.note(a,`${join}${M[t].n}を占領した(損害${WU.fmt(res.lossA)}人)`,'take',t)}
  else{l.fl=(l.fl||0)+1;l.cd[t]=T()+A.cool[Math.min(3,l.fl)];U.note(a,`${M[t].n}への攻撃は${res.win?'勝ったが、占領できず引き揚げた':'失敗した'}(損害${WU.fmt(res.lossA)}人)`,'fail',t);if(l.fl>=A.giveup){finish(a,l,'lose','失敗が続いたため、あきらめて守りに戻った')}else if(l.fl>=A.regroup){l.rg=T()+2;l.wd=Math.min(2,(l.wd||0)+(l.fl>A.regroup?1:0));say(a,l,'fix','失敗が続いたため、兵を集め直している')}if(!l.go||l.rg>T())cnt[l.id]=99}
  yield* WU.draftAsk();if(!s.N[n].al)return;const X0=X;scan(n);for(const k of['total','lim','sims','tries','odds','easy','out','did','top','hit','warn','poor','first'])X[k]=X0[k];
  for(const q of go1)if(q.l.go&&cnt[q.l.id]!==99){const j=U.judgeLine(q.a,q.l);if(j.s==='done'||j.s==='void'){finish(q.a,q.l,j.s==='done'?'win':'stop',j.s==='done'?j.x:`${j.x}ので止めた`);cnt[q.l.id]=99}}if(!X.es.size)return}
 for(const{l,w}of go1)if(l.go&&!(cnt[l.id]>0)&&l.s!=='fix'){l.x=l.nx||'';l.s='run';if(w)l.up=Math.min(A.up,(l.up||1)*1.25)}} // 見込みが足りなければ、集める兵の目安を増やす
/* ---- おまかせの作戦 ---- */
// 攻撃線の案を1つ作る。奪われた土地があれば取り返し、強ければ首都へ、そうでなければ近くの大事な地域へ
function propose(a,only){const n=a.n,s=S(),pol=POLICY[a.pol],near=new Set(U.regsOf(a).flatMap(i=>WU.nb(i)).filter(foe)),used=new Set(a.ln.filter(l=>l.go||l.pp).flatMap(l=>l.g.r)),lost=U.lostLand(n).filter(t=>near.has(t)||M[t].a.some(j=>near.has(j)));
 if(lost.length&&!a.ln.some(l=>l.g.k==='home'&&(l.go||l.pp)))return{g:{k:'home'},k:'back',x:`奪われた${lost.slice(0,2).map(i=>M[i].n).join('・')}を取り返す`};if(only==='home'||pol.atk<2||!near.size)return null;const by={};for(const t of near){const o=s.R[t].o;by[o]=(by[o]||0)+1}const mine=WU.pwr(n),F=Object.keys(by).sort((p,q)=>by[q]/(1+WU.est(n,q)/mine)-by[p]/(1+WU.est(n,p)/mine)||(p<q?-1:1));
 for(const o of F.slice(0,2)){const c=s.N[o].cap,f=a.fr.find(f=>f.o.includes(o)),r0=mine/Math.max(1,WU.est(n,o));if(c>=0&&!used.has(c)&&r0>1){const l={g:{k:'cap',n:o,r:[c]},w:[],f:f?.id||0},r=U.route(a,l);if(!r.no&&r.foe.length<=(r0>2?16:9))return{g:{k:'cap',n:o},f:f?.id||0,k:'main',x:`${WU.nm(o)}の首都${M[c].n}へ進む`}}
  const d=U.stepsOf([...near].filter(t=>s.R[t].o===o),2),t=[...d.keys()].filter(t=>s.R[t].o===o&&!used.has(t)).sort((p,q)=>(WU.value(q)+1)/(1+d.get(q)*.6)-(WU.value(p)+1)/(1+d.get(p)*.6)||p-q)[0];if(t!==undefined)return{g:{k:'reg',r:[t]},f:f?.id||0,k:pol===POLICY.ring?'ring':'main',x:`${M[t].n}を取る`}}return null}
function autoOps(a){const n=a.n;if(a.au===4||a.cpu)for(const x of U.suggest(a))if((x.war||x.x==='開戦の準備期間中')&&a.fr.length<C.fmax&&!a.fr.some(f=>f.o.includes(x.o)))U.makeFront(a,{o:[x.o],auto:1});
 // 済んだ自動の攻撃線は片付ける
 a.ln=a.ln.filter(l=>!(l.ai&&!l.go&&!l.pp&&['win','lose','stop'].includes(l.s)&&T()-(l.t1??T())>=(l.s==='lose'?3:1)));if(!X.es.size||a.au<2||a.ln.length>=C.lmax)return;const live=a.ln.filter(l=>l.go||l.pp);if(a.au===2&&(a.ln.some(l=>l.pp)||T()-(a.ng??-99)<4))return;if(a.au<4&&live.length||live.filter(l=>l.ai).length>=2)return;const pol=POLICY[a.pol];if(!pol.atk||a.au===3&&pol.atk!==1)return;if(a.ln.some(l=>l.s==='lose'&&l.ai))return;
 const q=propose(a,a.au===3?'home':'');if(!q)return;const l=U.makeLine(a,{g:q.g,k:q.k,f:q.f,ai:1,why:q.x});if(!l)return;if(a.au===2){l.pp=1;ask(a,l,'line');U.note(a,`攻撃線の提案:${q.x}`,'ask')}else{U.startLine(a,l);l.nm=U.clean1(q.x.replace(/^奪われた/,''),'攻撃線');U.note(a,`攻撃線を作った:${q.x}`,'start')}}
/* ---- 毎月 ---- */
function rebels(a){for(const i of WU.rebels(a.n).filter(i=>U.mine(a,i)).slice(0,2)){const c=WU.withPool({n:a.n,ok:j=>U.mine(a,j)&&!held(a,j)},()=>WU.quell(a.n,i));if(c)U.note(a,`${M[i].n}の反乱を鎮めるため、${WU.fmt(c)}人を送った`,'reb',i)}}
// 足りない兵を徴兵する。順番:最低の守備兵に届かない地域(兵が0の所も)→ 守りに足りない分 → 攻撃線に足りない分(dr が2のとき)
// 守りに足りない分と攻撃線の分は、交戦中か開戦の準備中だけ。平和なときに増やしつづけないため。収支が赤字で、資金の蓄えも少ないときは集めない
function recruit(a,P){if(!a.dr)return;const n=a.n,Q=[...P.c.values()].filter(x=>x.fx!==-1).sort((p,q)=>q.pr-p.pr||p.i-q.i),now=x=>x.m+x.inc,inc=WU.income(n),per=Math.max(1e-6,inc.up/Math.max(1,WU.men(n))),got=[];let k=0,miss=0,why='',q=Math.min(a.drm||0,Math.max(0,(inc.net+S().N[n].mo/A.save)/per));if(q<1&&a.drm)why='国の収支が赤字で、兵を増やせない';
 const call=(x,v)=>{v=Math.ceil(v);if(v<1)return;if(q<1)return void(miss+=v);const cost=WU.draftCost(x.i),can=WU.quota(x.i),rm=U.room(a)/cost,d=WU.draft(n,x.i,Math.min(v,q,can,rm));if(d){U.pay(a,'d',d*cost);q-=d;k+=d;x.m+=d;got.push([x.i,d])}if(d<v&&q>=1){miss+=v-d;why=rm<can?'今月使える資金がない':'集められる人がいない'}return d};
 // 近くの地域で集めた兵は、次の月から足りない所へ動く
 const wide=v=>{for(const x of Q.slice().sort((p,r)=>WU.quota(r.i)-WU.quota(p.i)).slice(0,A.pool)){if(v<1||q<1)break;const m=miss,d=call(x,Math.min(v,WU.quota(x.i)))||0;miss=m;v-=d}if(v>=1)miss+=v};
 // 占領地の反乱や首都に要る多くの兵より先に、どの地域にも設定した守備兵を置く
 for(const low of[1,0])for(const x of Q){const g=low?Math.min(x.gar,a.gar):x.gar,v=g-now(x);if(v>g*A.slack)call(x,v)}
 if(X.es.size||WU.preps(n).length){let v=Q.reduce((t,x)=>t+Math.max(0,x.need-x.base),0)-k;for(const x of Q){if(v<1)break;const d=Math.min(v,x.need-now(x),WU.quota(x.i));if(d>=1){const g=call(x,d)||0;v-=g;if(!g)break}}if(v>=1)wide(v);
  if(a.dr>1){let w=-P.lo;for(const h of P.stage.values())if(h.at&&h.at.length)w+=Math.max(0,h.need-h.at.reduce((t,i)=>t+(P.c.get(i)?.st||0),0));if(w>=A.min)wide(w)}}
 if(k){got.sort((p,r)=>r[1]-p[1]);X.did[a.id]=(X.did[a.id]||0)+1;U.note(a,`${M[got[0][0]].n}${got.length>1?`など${got.length}地域`:''}で${WU.fmt(k)}人を徴兵した`,'dr',got[0][0])}else if(miss>=1&&why){const x=Q.find(x=>now(x)<x.gar)||Q[0];X.warn.push([x.i,`徴兵したいが、${why}`])}}
// 将軍を、攻撃の足場と危ない前線へ。1つの地域に1人ずつ
function generals(a,P){const s=S(),n=a.n,hot=[];for(const h of P.stage.values())if(h.at&&h.at[0]!==undefined)hot.push(h.at[0]);for(const x of[...P.c.values()].filter(x=>x.th>0).sort((p,q)=>q.th*q.pr-p.th*p.pr).slice(0,4))if(!hot.includes(x.i))hot.push(x.i);const L=WU.gens(n).filter(g=>WU.ready(g)&&(g.id===a.ld||g.at>=0&&U.mine(a,g.at)&&!U.list(n).some(b=>b!==a&&b.ld===g.id))).sort((p,q)=>U.skill(q)-U.skill(p)||p.id-q.id),on=new Set(WU.gens(n).map(g=>g.at>=0?g.at:g.to));for(const g of L){if(hot.includes(g.at))continue;const t=hot.find(i=>!on.has(i));if(t===undefined)break;if(WU.genMove(n,g.id,t))on.add(t)}}
// なぜ何もしなかったか
function reason(a,P){const l=a.ln.find(l=>l.go&&l.x),run=a.ln.some(l=>l.go);if(U.paused(a))return'停止しているため、何もしない';if(!a.au)return'完全手動のため、自分で命令するまで動かない';if(X.poor)return'予算が足りず、行えない行動があった';if(l)return`${l.nm}:${l.x}`;if(P.short.length)return`必要兵力が足りない(${M[P.short[0].i].n}など${P.short.length}地域)`;if(!X.es.size)return'交戦している国がない。配置を保っている';if(!run)return'攻撃線がないため、守りに徹している';return'援軍の到着を待っている'}
function begin(n,o={}){U.adopt(n);scan(n);Object.assign(X,{warn:[],top:{},hit:{},poor:0},o);const L=U.list(n);for(const a of L){if(a.ld&&!U.gen(n,a.ld)){a.ld=0;if(n!==S().me||U.am().cm){const g=U.spareGen(n,a);if(g){U.setLead(a.id,g.id);U.note(a,`${WU.gname(g)}が司令官になった`)}}}U.refresh(a)}return L}
function* month(n,L){const s=S(),Ps=new Map();for(const a of L)if(!U.paused(a))autoOps(a);for(const a of L){const P=plan(a);Ps.set(a.id,P);for(const l of a.ln)review(a,l,P)}for(const a of L)if(a.au>=1&&!U.paused(a))rebels(a);
 yield* strike(L.filter(a=>a.au>=2&&!U.paused(a)),Ps);if(!s.N[n].al)return X.total;
 // 攻撃で前線が動いたので、数え直してから兵を配る
 {const X0=X;scan(n);for(const k of['total','lim','odds','out','did','top','hit','warn','poor'])X[k]=X0[k]}const on=L.filter(a=>U.get(a.id));for(const a of on){U.refresh(a);const P=plan(a);Ps.set(a.id,P);a.rs=P.rs.at}
 for(const a of on.slice().sort((p,q)=>q.pr-p.pr||Ps.get(q.id).risk-Ps.get(p.id).risk)){if(a.au<1||U.paused(a))continue;const P=Ps.get(a.id);retreat(a,P);deploy(a,P)}support(on,Ps);for(const a of on){if(a.au>=1&&!U.paused(a)){const P=Ps.get(a.id);recruit(a,P);generals(a,P)}if(n===s.me){const P=Ps.get(a.id);a.why=!X.hit[a.id]&&!X.did[a.id]?reason(a,P):'';a.wn=X.warn.filter(w=>U.mine(a,w[0])).slice(0,4)}}return X.total}
function* step(){const n=S().me;U.am().bs=U.base(n);if(!S().N[n].al)return;const L=begin(n,{total:0});if(!L.length){X=null;return}try{yield* month(n,L)}finally{X=null}}
function* cpuStep(n,lim){U.mind(n);const K=C.cpu,L=begin(n,{lim,sims:K.sims,tries:K.tries,easy:K.easy,odds:K.odds+(S().dif-1)*K.bold});try{return yield* month(n,L)}finally{X=null}}
/* ---- 画面が使うもの ---- */
// 自分で兵を動かした地域。その月は、自動の判断が動かさない
const touch=(...L)=>{const m=U.am();if(m)for(const i of L.flat())if(i>=0&&S().R[i].th)m.tk[i]=T()};
// 守りの戦術を任せている地域か
const trust=t=>{const a=U.of(t);return!!a&&a.au>=1&&!U.paused(a)};
let seenKey=null,memo=new Map();const dirty=()=>{seenKey=null;U.ver=(U.ver||0)+1};
// 方面軍 a のいまの様子(plan と、攻撃線ごとの準備・道)。画面が何度呼んでも、盤面が変わるまで計算し直さない
function look(a){const s=S();if(!seenKey||seenKey.s!==s||seenKey.t!==s.t){memo=new Map();seenKey={s,t:s.t}}let v=memo.get(a.id);if(v)return v;const X0=X;scan(a.n);Object.assign(X,{warn:[],top:{},hit:{}});try{v=plan(a);v.ln=new Map(a.ln.map(l=>{const h=v.stage.get(l.id)||head(a,l),q=prepare(a,l,{...v,stage:new Map([[l.id,h]])});return[l.id,{r:h.r,h,q,pg:U.progress(a,l,h.r)}]}))}finally{X=X0}memo.set(a.id,v);return v}
// 攻撃線 l で、いま最初に攻めたときの見込み
function odds(a,l){const X0=X;scan(a.n);Object.assign(X,{warn:[],top:{[a.id]:U.force(a).m},hit:{}});try{return best(a,l,new Set())}finally{X=X0}}
// 許可と取り下げ
function answer(q,yes){const a=U.get(q.a),l=a&&U.line(a,q.l),L=U.am().rq;if(!l){U.am().rq=L.filter(x=>x!==q);return}if(yes&&q.k==='hit'){q.ok=1;return}U.am().rq=L.filter(x=>x!==q);if(q.k==='line'){delete l.pp;if(yes)U.startLine(a,l);else{U.dropLine(a,l.id);a.ng=T()}}else if(q.k==='go'){if(yes)l.ok=1;else U.stopLine(a,l)}else l.cd[q.t]=T()+3}
Object.assign(U,{step,cpuStep,plan,look,dirty,odds,touch,trust,answer,propose:a=>{const X0=X;scan(a.n);try{return propose(a,'')}finally{X=X0}},garOf});
})(globalThis);
