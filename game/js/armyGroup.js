// 方面軍の役割分担と、おまかせ編成
(function(G){'use strict';const WU=G.WU,AF=WU.AF,U=WU.army,M=WU.MAP.reg,C=WU.ARMY,S=()=>WU.S,T=()=>S().t;
// 方面軍 g の軍団に、正面・側面・後方防衛・予備を割り当てる。命令を継承している軍団だけが対象
// k:下調べの道具 {threat,power,steps,c$}(armyAI.js が渡す)
function roles(g,L,Ps,k){const A=L.filter(a=>a.g===g.id&&a.bf&&Ps[a.id].by===g&&!a.ps&&k.c$(a).m>0),men=A.reduce((t,a)=>t+k.c$(a).m,0);for(const t in g.cl)if(!A.some(a=>a.id===g.cl[t]))delete g.cl[t];if(!A.length)return;
 if(g.b0===undefined||g.b0<men)g.b0=men;if(!g.rt&&men<g.b0*(g.sf.ret||0)){g.rt=T();const x=`${g.nm}は兵が減り、攻撃をやめて守りに入った`;g.hi.push([T(),x]);if(g.n===S().me)U.alarm('gr'+g.id,x)}else if(g.rt&&(men>=g.b0*C.ai.resume||T()-g.rt>=6)){delete g.rt;g.b0=men}
 const P=Ps[A[0].id],on=WU.POLICY[P.pol].atk&&!g.rt;if(!on){for(const a of A){delete a.ro;if(g.rt)Ps[a.id].eff='def'}return}
 const key=A.map(a=>a.id).join()+'|'+g.ox;if(g.rk===key&&T()-(g.rkt||0)<C.ai.hold&&A.every(a=>a.ro))return;g.rk=key;g.rkt=T();
 const R=P.j.R&&P.j.R.length?P.j.R:null,d=R&&k.steps(R),near=a=>{const i=U.main(k.c$(a));return i<0?99:d?d[i]:WU.nb(i).some(j=>WU.war(g.n,S().R[j].o))?0:3},Q=A.slice().sort((p,q)=>k.c$(q).m/(3+near(q))-k.c$(p).m/(3+near(p))||p.id-q.id);
 Q.forEach((a,i)=>a.ro=i?'side':'main');
 // 背後に危ない地域があれば、目標から遠い軍団を後方の防衛に、4つ以上あれば、いちばん小さい軍団を予備にする。コンピューターの国は、首都の守りを別に決めてある(armyCpu.js)ので、後方の防衛は置かない
 const back=A.some(a=>a.hm.some(i=>S().R[i].o===g.n&&k.threat(i)>k.power(i)))||k.threat(S().N[g.n].cap)>0;if(Q.length>=3&&back&&!A[0].cpu)Q.slice(1).sort((p,q)=>near(q)-near(p))[0].ro='rear';if(Q.length>=(A[0].cpu?5:4)){const x=Q.filter(a=>a.ro==='side').sort((p,q)=>k.c$(p).m-k.c$(q).m)[0];if(x)x.ro='res'}}
/* ---- おまかせ編成 ---- */
// 未所属の兵から、軍団の案を作る。いまある軍団には触らず、兵もその場から動かさない
// 返り値 {A:[{nm,no,m,R:[[地域,人数]],hm,pol,ld,foe,g}],G:[{nm,pol,i:[軍団の番目]}],left:未所属に残る人数}。なければ {no:理由}
function form(n=S().me){const s=S(),F=C.auto,R=WU.regs(n),cap=s.N[n].cap,E=WU.enemies(n),men=new Map(),have=U.list(n).length;let idle=0;for(const i of R){const f=s.R[i].rb?0:Math.floor(AF.free(s.R[i])*(1-F.leave*(i===cap?1.6:1)));if(f>0){men.set(i,f);idle+=f}}
 if(idle<300)return{no:'未所属の兵が少なすぎる'};if(have>=C.max)return{no:`軍団は${C.max}個まで`};
 // 大事な地域。交戦国に接する・友好国でない国に接する・首都・海からねらわれる沿岸の大都市
 const foes=i=>[...new Set(WU.nb(i).map(j=>s.R[j].o).filter(o=>o!==n&&!WU.friend(n,o)))],w=new Map(R.map(i=>{const L=foes(i),atW=L.some(o=>WU.war(n,o)),t=atW?WU.threat(n,i):0;return[i,(atW?6+Math.min(6,t/20000):L.length?2+Math.min(2,Math.max(0,-Math.min(...L.map(o=>WU.rel(n,o))))/30):0)+(i===cap?3:0)+(WU.coast(i)&&E.length?.5:0)+Math.min(2,WU.value(i)/4)]}));
 const key=R.filter(i=>men.get(i)>0||w.get(i)>=2),K=Math.max(1,Math.min(F.max,C.max-have,R.length<=F.small?1:99,Math.max(1,Math.round(idle/F.per)),Math.max(1,Math.ceil(R.length/F.regs))));
 // 大事で、互いに離れた所から順に、軍団の中心を選ぶ
 const seed=[key.slice().sort((a,b)=>w.get(b)-w.get(a)||a-b)[0]];while(seed.length<K){let b=-1,v=0;for(const i of key){if(seed.includes(i))continue;const q=Math.min(...seed.map(j=>WU.dist(i,j)+(WU.overseas(i,j)?1500:0)))*(1+w.get(i));if(q>v){v=q;b=i}}if(b<0)break;seed.push(b)}
 let B=seed.map(c=>({c,R:[],m:0}));for(const[i,m]of men){const x=B.reduce((p,q)=>WU.dist(i,q.c)+(WU.overseas(i,q.c)?1500:0)<WU.dist(i,p.c)+(WU.overseas(i,p.c)?1500:0)?q:p);x.R.push([i,m]);x.m+=m}
 // 小さすぎる軍団は、近い軍団にまとめる
 const least=Math.max(100,idle/K*.2);for(let k=B.length;k--&&B.length>1;){const x=B[k];if(x.m>=least)continue;B.splice(k,1);const y=B.reduce((p,q)=>WU.dist(x.c,q.c)<WU.dist(x.c,p.c)?q:p);y.R.push(...x.R);y.m+=x.m}
 const taken=new Set(),A=B.sort((p,q)=>w.get(q.c)-w.get(p.c)).map((x,k)=>{const L=R.filter(i=>B.reduce((p,q)=>WU.dist(i,q.c)<WU.dist(i,p.c)?q:p)===x),line=L.filter(i=>w.get(i)>=2).sort((a,b)=>w.get(b)-w.get(a)).slice(0,12),opp=L.flatMap(foes),atW=opp.some(o=>WU.war(n,o)),cnt={};for(const o of opp)cnt[o]=(cnt[o]||0)+(WU.war(n,o)?5:1);const foe=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];
  const pol=opp.length?'auto':B.length>=3?'res':'def',g=WU.gens(n).filter(g=>U.fit(g)&&!taken.has(g.id)&&!U.duty(g.id,n).a&&!U.duty(g.id,n).g).sort((p,q)=>U.suit(q,{pol,gs:[]})-U.suit(p,{pol,gs:[]}))[0];if(g)taken.add(g.id);return{m:x.m,R:x.R,hm:line.length?line:[x.c],pol,ld:g?g.id:0,foe:foe||null,c:x.c}});
 const G=[];if(A.length>=F.group){const k=Math.max(2,Math.ceil(A.length/4)),c=[0];while(c.length<k){let b=-1,v=-1;A.forEach((x,i)=>{if(c.includes(i))return;const q=Math.min(...c.map(j=>WU.dist(x.c,A[j].c)));if(q>v){v=q;b=i}});c.push(b)}c.forEach(i=>G.push({i:[]}));A.forEach((x,i)=>{const j=c.reduce((p,q,y)=>WU.dist(x.c,A[q].c)<WU.dist(x.c,A[c[p]].c)?y:p,0);G[j].i.push(i);x.g=j});for(const g of G)g.pol='auto'}
 return{A,G:G.filter(g=>g.i.length),left:U.totals(n).idle-A.reduce((t,x)=>t+x.m,0)}}
// 案のとおりに作る。作ったあとで人数が変わっていれば、いまいる分だけを加える
function apply(P,n=S().me,pre='semi'){const made=[];for(const x of P.A){const a=U.create(n,{pol:x.pol,hm:x.hm,ld:x.ld,pre});if(!a)break;let m=0;for(const[i,k]of x.R)if(S().R[i].o===n)m+=U.assign(i,k,a.id,0,n);a.tg=Math.ceil(m/100)*100;made.push(a)}
 for(const q of P.G){const g=U.createGroup(n,{pol:q.pol});if(!g)break;for(const i of q.i)if(made[i])U.setGroup(made[i].id,g.id);const c=U.spareGen(n,null);if(c)U.setLead(g.id,c.id,true)}return made}
/* ---- 戦線 ---- */
// 国境ごとの戦線。相手の国ごとにまとめ、敵の兵は見える分だけを数える。[{o,R:[自国の地域],F:[相手の地域],m:自軍,am:軍団の兵,e:見える敵,hid:見えない地域があるか,r:戦力比,A:[担当軍団],d:危険度0〜3,need:要る援軍,war,ls:直近の損害}]
function fronts(n=S().me){const s=S(),by=new Map();for(const i of WU.regs(n))for(const j of WU.nb(i)){const o=s.R[j].o;if(o===n||WU.friend(n,o)&&!s.gs.some(g=>g.i===j&&WU.war(n,g.n)))continue;const x=by.get(o)||by.set(o,{o,R:new Set(),F:new Set()}).get(o);x.R.add(i);x.F.add(j)}
 const out=[];for(const x of by.values()){let m=0,am=0,e=0,hid=false;const A={};for(const i of x.R){const r=s.R[i];m+=r.m;for(const id in r.ar||{}){am+=r.ar[id];A[id]=(A[id]||0)+r.ar[id]}}for(const j of x.F)if(WU.seen(n,j))e+=s.R[j].m;else hid=true;const war=!!WU.war(n,x.o),a=WU.strength(n,m),b=WU.strength(x.o,e),r=b?a/b:Infinity,prep=WU.prepOf(n,x.o),d=war?r<.6?3:r<1?2:r<1.5?1:0:prep?r<1?2:1:WU.rel(n,x.o)<-30&&r<.8?1:0,rb=(U.am()?.mr?.rb||[]).filter(q=>x.R.has(q[1])||x.F.has(q[1]));
  out.push({o:x.o,R:[...x.R],F:[...x.F],m,am,e,hid,r,A:Object.keys(A).sort((p,q)=>A[q]-A[p]).map(Number),d,need:war&&b>a?Math.ceil((b*1.1-a)/Math.max(.01,WU.strength(n,1))/100)*100:0,war,prep:prep?prep.left:0,ls:rb.reduce((t,q)=>t+q[5],0),w:rb.filter(q=>q[3]).length,l:rb.filter(q=>!q[3]).length})}
 return out.sort((p,q)=>q.war-p.war||q.d-p.d||q.e-p.e)}
Object.assign(U,{roles,form,apply,fronts});
})(globalThis);
