// コンピューターの国の軍団。司令部の「ほかの国も軍団を持つ」をオンにしたときだけ動く
// 毎月、国ごとに戦況を見て、軍団1つずつに方針と目標を決める(mind)。動かすのは自国と同じ armyAI.js で、攻撃・移動・費用の決まりも同じ
// 軍団を持つ国では、これまでの国全体の判断(aiAttackG・aiMoves)は、未所属の兵だけを動かす。だから同じ兵が2回動くことはない
// 宣戦・講和・同盟は、これまでどおり国の判断(aiDip)だけが決める。軍団は、もう交戦している国だけを攻める
(function(G){'use strict';const WU=G.WU,AF=WU.AF,U=WU.army,M=WU.MAP.reg,K=WU.ARMY.cpu,S=()=>WU.S,T=()=>S().t;
const cpuList=()=>U.am().L.filter(a=>a.n!==S().me);
// 国 n の軍団と方面軍をすべてなくす。兵と将軍はその場に残る
function disband(n){const m=U.am();if(!m)return;const L=m.L.filter(a=>a.n===n);if(L.length)for(const[h]of U.units(n))if(h.ar||h.wa)AF.drop(h);m.L=m.L.filter(a=>a.n!==n);m.G=m.G.filter(g=>g.n!==n);if(m.cp)delete m.cp[n]}
// 国 n は、軍団で動く国か
const leads=n=>{const m=U.am();return!!m&&!!m.cpu&&n!==S().me&&m.L.some(a=>a.n===n)};
/* ---- 編成 ---- 月の終わりに呼ばれる */
// 戦争中の大きな国が、自国と戦う国、次に国力の順で K.nations か国まで軍団を持つ。平和が K.calm か月続くか、国がなくなると解く
function cpu(){const s=S(),m=U.am();m.cp=m.cp||{};
 for(const n of new Set([...cpuList().map(a=>a.n),...m.G.map(g=>g.n).filter(n=>n!==s.me),...Object.keys(m.cp)])){const x=s.N[n],c=m.cp[n]||(m.cp[n]={});if(!x||!x.al){disband(n);continue}
  if(WU.enemies(n).length)delete c.pt;else{c.pt??=T();if(T()-c.pt>=K.calm){disband(n);continue}}
  const cs=U.census(n);for(const a of U.list(n)){if(cs[a.id].m+cs[a.id].w<K.least){U.remove(a.id);continue}a.gs=a.gs.filter(id=>U.gen(n,id));if(!U.gen(n,a.ld)){a.ld=0;const g=U.spareGen(n,a);if(g)U.setLead(a.id,g.id)}}
  if(!U.list(n).length)disband(n)}
 let room=K.nations-new Set(cpuList().map(a=>a.n)).size;if(room<1)return;
 for(const n of WU.alive().filter(n=>n!==s.me&&s.N[n].v>=K.v&&WU.enemies(n).length&&!leads(n)&&WU.men(n)>=K.men).sort((a,b)=>!!WU.war(b,s.me)-!!WU.war(a,s.me)||s.N[b].v-s.N[a].v||(a<b?-1:1)).slice(0,Math.min(room,K.every))){const P=U.form(n);if(!P.A)continue;P.A=P.A.sort((a,b)=>b.m-a.m).slice(0,K.max);P.G=[];U.apply(P,n,'full').forEach(ready);m.cp[n]={}}}
// コンピューターの国の軍団の設定。徴兵は国の判断が行うので、軍団は未所属から補充するだけ
function ready(a){Object.assign(a.au,{atk:1,mv:1,def:1,aid:1,ret:1,dr:0,fill:1,tac:1,gen:1,reb:1,sea:1,land:1,rep:0,ask:0});a.fp='idle';a.bd.v=[3,K.move];a.ov='wait';a.cpu=1;return a}
/* ---- 作戦 ---- */
const pow=(n,m)=>WU.strength(n,m);
// 未所属の兵を、いちばん近い軍団に加える。所属が変わるだけで、兵は動かない。残りは、これまでの判断が守りに使う
function enrol(n,L,cs){const s=S(),at=L.map(a=>[a,U.main(cs[a.id])]).filter(x=>x[1]>=0);if(!at.length)return;for(const i of WU.regs(n)){const f=Math.floor(AF.free(s.R[i])-s.R[i].m*(1-K.share));if(f<100||s.R[i].rb)continue;let b=null,d=Infinity;for(const[a,j]of at){const q=s.R[i].ar&&s.R[i].ar[a.id]?-1:WU.dist(i,j)+(i!==j&&WU.overseas(i,j)?1500:0);if(q<d){d=q;b=a}}if(b)U.assign(i,f,b.id,0,n)}}
// 国の戦況。mode:hold 守る / back 奪われた土地を取り返す / win 首都を落とす / push 押す
function view(n){const s=S(),x=s.N[n],E=WU.enemies(n),e=E.reduce((t,z)=>t+WU.est(n,z),0),r=WU.pwr(n)/Math.max(1,e),cap=x.cap,own=cap>=0&&s.R[cap].o===n,th=own?WU.threat(n,cap):0,lost=U.lostLand(n),risk=own&&th>pow(n,s.R[cap].m)*K.alarm;
 return{E,r,tired:x.we>=K.tired,cap:own?cap:-1,th,risk,lost,mode:r<K.weak||x.we>=K.tired?'hold':lost.length?'back':r>K.strong?'win':'push'}}
// いちばん先に倒す敵。隣り合い、弱く、奪われた土地を持つ国ほど先。決めた相手は、いなくなるまでなるべく変えない
function target(n,v,old){const s=S(),near=new Map();for(const i of WU.regs(n))for(const j of WU.nb(i)){const o=s.R[j].o;if(v.E.includes(o))near.set(o,(near.get(o)||0)+1)}const me=Math.max(1,WU.pwr(n)),lost={};for(const i of v.lost)lost[s.R[i].o]=(lost[s.R[i].o]||0)+1;
 return v.E.map(z=>[z,(near.has(z)?3+Math.min(1,near.get(z)/8):0)+1.5/(1+WU.est(n,z)/me)+Math.min(1.5,(lost[z]||0)*.5)+(z===old?1:0)]).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1))[0]?.[0]}
const keyOf=o=>o.map(q=>q.k+(q.r??q.n??'')).join();
// 方針か目標が変わったときだけ書き換える。同じなら、失敗した攻撃先の記録などを残す
const order=(x,pol,obj)=>{if(x.pol!==pol)U.setPolicy(x,pol);if(keyOf(x.obj)!==keyOf(obj)||x.ox>=x.obj.length&&obj.length)U.setGoals(x,obj)};
// 軍団ごとに受け持ちを決める
function mind(n){const s=S(),m=U.am(),c=(m.cp=m.cp||{})[n]||(m.cp[n]={}),L=U.list(n),v=view(n),e=target(n,v,c.e),key=[v.mode,+v.risk,e,L.length,v.E.length,v.lost.length?1:0].join('|');for(const a of L)if(!a.cpu)ready(a);
 let cs=U.census(n);enrol(n,L,cs);cs=U.census(n);for(const a of L)a.tg=Math.round(Math.max(cs[a.id].m,a.tg*.9));
 if(c.k===key&&T()-c.t<K.hold)return;Object.assign(c,{k:key,t:T(),e,m:v.mode});
 const at=new Map(L.map(a=>[a,U.main(cs[a.id])])),F=WU.regs(n).filter(i=>WU.nb(i).some(j=>v.E.includes(s.R[j].o))),left=new Set(L.filter(a=>at.get(a)>=0)),
  // 受け持つ前線。いまいる所に近い、敵と接する地域
  line=a=>{const i=at.get(a);return i<0?[]:F.slice().sort((p,q)=>WU.dist(p,i)-WU.dist(q,i)||p-q).slice(0,K.line)},
  near=(i,Q=[...left])=>Q.sort((p,q)=>WU.dist(at.get(p),i)-WU.dist(at.get(q),i)||p.id-q.id)[0],
  low=v.tired?'def':v.mode==='hold'?'care':'auto',solo=(a,pol,obj,hm)=>{a.bf=0;delete a.ro;order(a,pol,obj);a.hm=hm||line(a);left.delete(a)};
 // 首都が危ないとき、または軍団に余裕があって首都が前線のときは、いちばん近い軍団が首都につく
 if(v.cap>=0&&(v.risk||v.th>0&&left.size>=3)&&left.size)solo(near(v.cap),'def',[{k:'def',r:v.cap}],[v.cap,...WU.nb(v.cap).filter(i=>s.R[i].o===n)]);
 // 奪われた土地は、いちばん近い軍団が取り返す
 if(v.lost.length&&v.mode!=='hold'&&left.size){const i=v.lost.slice().sort((a,b)=>WU.value(b)-WU.value(a)||a-b)[0];solo(near(i),'back',[])}
 // 反乱が続くときは、前線からいちばん遠い軍団を治安にまわす
 if(left.size>=3&&WU.rebels(n).length>=2){const i=WU.rebels(n)[0],a=near(i,[...left].filter(a=>!WU.nb(at.get(a)).some(j=>v.E.includes(s.R[j].o))));if(a)solo(a,'order',[])}
 // 向き合う敵が主な敵でない軍団は、目の前の敵を受け持つ
 for(const a of[...left]){const h={};for(const[i,k]of cs[a.id].at)if(i>=0)for(const j of WU.nb(i)){const o=s.R[j].o;if(v.E.includes(o))h[o]=(h[o]||0)+k}if(h[e]||left.size<2)continue;const o=Object.keys(h).sort((p,q)=>h[q]-h[p]||(p<q?-1:1))[0];if(o)solo(a,low,v.mode==='hold'?[]:[{k:'nat',n:o}])}
 // 残りが主力。2つ以上なら方面軍を作り、正面・側面・後方・予備の分担と合同攻撃は armyGroup.js に任せる
 const Q=[...left],pol=v.mode==='hold'?low:v.mode==='win'?'cap':v.r<1?'care':'auto',obj=v.mode==='hold'||!e?[]:[{k:v.mode==='win'?'cap':'nat',n:e}];let g=U.groups(n)[0];
 if(Q.length>=2){if(!g){g=U.createGroup(n,{pol});const q=U.spareGen(n,null);if(q)U.setLead(g.id,q.id,true)}order(g,pol,obj);for(const a of L){a.g=left.has(a)?g.id:0;if(left.has(a)){a.bf=1;a.pol='auto';a.obj=[];a.ox=0;a.hm=line(a)}}}
 else{if(g)U.removeGroup(g.id);for(const a of Q)solo(a,pol,obj)}}
// 設定を切り替える。オフにすると、ほかの国の軍団はすぐに解け、自国にも軍団がなければ、軍団のデータごとなくす
function setCpu(on){if(!on&&!U.am())return;const m=U.open();m.cpu=on?1:0;if(on)return;for(const n of new Set([...m.L,...m.G].map(a=>a.n)))if(n!==S().me)disband(n);delete m.cp;if(!m.L.length&&!m.G.length)delete S().am}
Object.assign(U,{cpu,setCpu,leads,mind,disband});
})(globalThis);
