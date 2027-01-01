// 前線。方面軍の担当地域のうち、対象の国と隣り合う地域の並び。領土が動くたびに refresh が作り直す
// 前線={id,nm,o:[対象国],a:自動追従,pol:防衛の方針(空なら方面軍のもの),ap:攻撃の方針,pr:優先度1〜3,w:配分割合%(0は自動),need:必要兵力(0は自動),R:[自国の地域],no:[作るときに外した地域],sp:分かれる前の前線の番号,enc:孤立しているか}
(function(G){'use strict';const WU=G.WU,U=WU.army,M=WU.MAP.reg,{TH:C,POLICY}=WU,S=()=>WU.S,T=()=>S().t;
const mine=(a,i)=>S().R[i].o===a.n&&S().R[i].th===a.id,front=(a,id)=>a.fr.find(f=>f.id===+id)||null;
// 地域 i と隣り合う、国 O の地域。陸続きを数え、陸で接していない国は海を挟んだ隣を数える(sea)
const faces=(i,O,sea)=>(sea?WU.nb(i):M[i].a).filter(j=>O.includes(S().R[j].o));
const landless=(a,O,L=U.regsOf(a))=>!L.some(i=>M[i].a.some(j=>O.includes(S().R[j].o)));
// 国 O と接する担当地域
function cells(a,O,L=U.regsOf(a)){const sea=landless(a,O,L);return L.filter(i=>faces(i,O,sea).length)}
// 並んでいる地域のまとまり。隣り合うか、同じ地域を挟んで向き合えば、つながっているとみなす
function groups(L){const on=new Set(L),out=[];while(on.size){const s=on.values().next().value,g=[s];on.delete(s);for(let h=0;h<g.length;h++)for(const j of M[g[h]].a){if(on.has(j)){on.delete(j);g.push(j)}for(const k of M[j].a)if(on.has(k)){on.delete(k);g.push(k)}}out.push(g)}return out.sort((p,q)=>q.length-p.length)}
// 地域の集まり L からの歩数。near:探す歩数の上限
function steps(L,near=99){const d=new Map(L.map(i=>[i,0])),q=L.slice();for(let h=0;h<q.length;h++){const v=d.get(q[h]);if(v>=near)break;for(const j of WU.nb(q[h]))if(!d.has(j)){d.set(j,v+1);q.push(j)}}return d}
// 本土から切り離された自国の地域。味方の領土を通れれば切り離されていない。海に面していれば補給できる
function cutoff(n){const s=S(),ok=i=>s.R[i].o===n||WU.friend(n,s.R[i].o),seen=new Set(),L=WU.regs(n),cap=s.N[n].cap,parts=[];for(const s0 of L){if(seen.has(s0))continue;const g=[s0];seen.add(s0);for(let h=0;h<g.length;h++)for(const j of M[g[h]].a)if(!seen.has(j)&&ok(j)){seen.add(j);g.push(j)}parts.push(g)}
 const main=parts.find(g=>g.includes(cap))||parts.sort((a,b)=>b.length-a.length)[0];return new Set(parts.filter(g=>g!==main&&!g.some(i=>WU.coast(i))&&g.some(i=>M[i].a.some(j=>WU.war(n,s.R[j].o)))).flat().filter(i=>s.R[i].o===n))}
/* ---- 作る ---- */
const nmOf=(a,O)=>{const b=`${WU.nm(O[0])}${O.length>1?'など':''}前線`,used=a.fr.map(f=>f.nm);for(let k=1;;k++){const s=k>1?`${b}${k}`:b;if(!used.includes(s))return s}};
// 前線を作る。R を省くと、国 O との国境の全部。一部だけを選ぶと、外した所は no に残り、あとから自動で加わらない
function make(a,{o,R,nm,auto,...x}={}){const O=(Array.isArray(o)?o:[o]).filter(z=>z&&z!==a.n&&S().N[z]);if(!O.length||a.fr.length>=C.fmax)return null;const all=cells(a,O),L=R?all.filter(i=>R.includes(i)):all;if(!L.length)return null;const f={id:U.am().k++,nm:U.clean1(nm,nmOf(a,O)),o:O,a:1,pol:'',ap:'',pr:2,w:0,need:0,R:L,no:all.filter(i=>!L.includes(i)),...x,...(auto?{ai:1}:{})};a.fr.push(f);
 // 同じ国と向き合うほかの前線から、選んだ所を移す
 for(const g of a.fr)if(g!==f&&g.o.some(z=>O.includes(z))){g.R=g.R.filter(i=>!L.includes(i)||faces(i,g.o.filter(z=>!O.includes(z))).length);g.no=[...new Set([...g.no,...L])]}a.fr=a.fr.filter(g=>g===f||g.R.length);relink(a);return f}
function drop(a,id){const f=front(a,id);if(!f)return false;a.fr=a.fr.filter(g=>g!==f);relink(a);return true}
const relink=a=>{for(const l of a.ln)if(l.f&&!front(a,l.f))l.f=0};
// 始まりと終わりの2地域のあいだの国境。国境に沿って、いちばん短くつながる並びを選ぶ
function between(a,O,s,e){const L=cells(a,O),on=new Set(L),snap=i=>on.has(i)?i:L.slice().sort((p,q)=>WU.dist(p,i)-WU.dist(q,i))[0];if(!L.length)return[];s=snap(s);e=snap(e);const from=new Map([[s,-1]]),q=[s];for(let h=0;h<q.length&&!from.has(e);h++){const i=q[h],near=new Set();for(const j of M[i].a){if(on.has(j))near.add(j);for(const k of M[j].a)if(on.has(k))near.add(k)}for(const j of[...near].sort((p,r)=>WU.dist(i,p)-WU.dist(i,r)))if(!from.has(j)){from.set(j,i);q.push(j)}}
 if(!from.has(e))return[...new Set([s,e])];const out=[];for(let i=e;i>=0;i=from.get(i))out.push(i);return out.reverse()}
// 指でなぞった地域 L を、実際の国境に合わせる。自国側をなぞればその地域、相手側をなぞれば向かいの地域
function trace(a,L,O){const s=S(),opp=i=>{const o=s.R[i].o;return o!==a.n&&(!O||O.includes(o))&&!WU.friend(a.n,o)},R=new Set(),cnt={};
 for(const i of L){if(mine(a,i)){for(const j of WU.nb(i))if(opp(j)){R.add(i);cnt[s.R[j].o]=(cnt[s.R[j].o]||0)+(WU.war(a.n,s.R[j].o)?3:1)}}else if(opp(i))for(const j of WU.nb(i))if(mine(a,j)){R.add(j);cnt[s.R[i].o]=(cnt[s.R[i].o]||0)+(WU.war(a.n,s.R[i].o)?3:1)}}
 const o=O||Object.keys(cnt).sort((p,q)=>cnt[q]-cnt[p]).filter((z,k,Q)=>cnt[z]>=cnt[Q[0]]*.34).slice(0,4);return{o,R:[...R].filter(i=>faces(i,o,landless(a,o)).length)}}
// 前線のおすすめ。交戦中の国、開戦の準備中の国、仲の悪い隣国の順 [{o,R,x:理由,war}]
function suggest(a){const s=S(),by={};for(const i of U.regsOf(a))for(const j of WU.nb(i)){const o=s.R[j].o;if(o!==a.n&&!WU.friend(a.n,o))(by[o]=by[o]||new Set()).add(i)}
 return Object.entries(by).map(([o,R])=>{const war=!!WU.war(a.n,o),pr=WU.prepOf(a.n,o),rel=WU.rel(a.n,o);return{o,R:cells(a,[o]),v:(war?1000:pr?600:0)-rel+R.size*3,war,x:war?'交戦中':pr?'開戦の準備期間中':rel<-20?'仲が悪い隣国':'接している国'}}).filter(x=>x.R.length&&!a.fr.some(f=>f.o.includes(x.o)&&x.R.every(i=>f.R.includes(i)||f.no.includes(i)))).sort((p,q)=>q.v-p.v||(p.o<q.o?-1:1))}
/* ---- 動いた国境に合わせる ---- */
const root=f=>f.sp||f.id,keyOf=f=>[root(f),f.pol,f.ap,f.pr,f.w,f.need,f.o.slice().sort(),f.nm.replace(/の[東西南北中]側\d*$/,'')].join('|');
const sideNm=(R,all)=>{const c=Q=>[Q.reduce((t,i)=>t+M[i].x,0)/Q.length,Q.reduce((t,i)=>t+M[i].y,0)/Q.length],[a,b]=c(R),[x,y]=c(all);return Math.abs(a-x)>Math.abs(b-y)?(a>x?'東':'西'):(b>y?'南':'北')};
function refresh(a){const s=S(),L=U.regsOf(a),cut=a.fr.length?cutoff(a.n):null;
 for(const f of a.fr)if(f.a){ // 対象の国の土地が、ほかの敵のものになったら、その国も対象に加える。なくなった国は外す
   for(const i of f.R)if(mine(a,i)&&!faces(i,f.o,1).length)for(const j of M[i].a){const o=s.R[j].o;if(f.o.length<4&&!f.o.includes(o)&&WU.war(a.n,o))f.o.push(o)}const live=f.o.filter(z=>s.N[z].al);if(live.length)f.o=live}
 // 止めた前線は、決めた位置のまま。担当から外れた地域だけを除く
 for(const f of a.fr)if(!f.a){f.R=f.R.filter(i=>s.R[i].o!==a.n||mine(a,i));f.enc=0}
 const F=a.fr.filter(f=>f.a),near=new Map(),want=new Map(F.map(f=>[f,cells(a,f.o,L).filter(i=>!f.no.includes(i))]));
 // 同じ所を2つの前線が受け持てるときは、前からいる前線か、近い前線のもの
 const claim=new Map();for(const[f,Q]of want)for(const i of Q)(claim.get(i)||claim.set(i,[]).get(i)).push(f);const has=(f,i)=>f.R.includes(i),dist=(f,i)=>{let d=near.get(f);if(!d)near.set(f,d=steps(f.R,8));return d.get(i)??99};
 const got=new Map(F.map(f=>[f,[]]));for(const[i,Q]of claim){const rest=Q.slice();while(rest.length){const f=rest.reduce((p,q)=>has(q,i)&&!has(p,i)||has(q,i)===has(p,i)&&dist(q,i)<dist(p,i)?q:p);got.get(f).push(i);const O=new Set(f.o);rest.splice(0,rest.length,...rest.filter(g=>g!==f&&g.o.some(z=>!O.has(z)&&faces(i,[z],1).length)))}}
 // 分かれた前線どうしで、設定が同じものは、いちど合わせてから、つながりごとに分け直す
 const sets=new Map();for(const f of F){const k=keyOf(f);(sets.get(k)||sets.set(k,[]).get(k)).push(f)}const gone=new Map();
 for(const Q of sets.values()){const all=[...new Set(Q.flatMap(f=>got.get(f)))];if(!all.length){const f=Q[0];f.R=[];f.enc=0;for(const g of Q.slice(1))gone.set(g,f);continue}
  let P=groups(all);const big=P[0],keep=[big];for(const g of P.slice(1)){const pocket=g.every(i=>cut.has(i));if(pocket||g.length>=2&&keep.length+a.fr.length-Q.length<C.fmax)keep.push(g);else big.push(...g)}
  const free=new Set(Q),base=Q[0];for(const g of keep){const f=[...free].map(f=>[f,g.reduce((t,i)=>t+(has(f,i)?1:0),0)]).sort((p,q)=>q[1]-p[1]||p[0].id-q[0].id)[0];let x=f&&f[0];if(x)free.delete(x);else{if(a.fr.length>=C.fmax){big.push(...g);continue}x={...JSON.parse(JSON.stringify(base)),id:U.am().k++,sp:root(base)};const b=base.nm.replace(/の[東西南北中]側\d*$/,'');x.nm=U.clean1(`${b}の${sideNm(g,all)}側`,'前線');a.fr.push(x);U.note(a,`${b}が${g.every(i=>cut.has(i))?'切り離されて':''}2つに分かれた`,'front',g[0])}x.R=g;x.enc=g.every(i=>cut.has(i))?1:0}
  const into=Q.find(f=>!free.has(f));for(const f of free)gone.set(f,into)}
 if(gone.size){for(const[f,g]of gone)for(const l of a.ln)if(l.f===f.id)l.f=g?g.id:0;a.fr=a.fr.filter(f=>!gone.has(f))}
 // 相手の国がなくなった前線は片付ける
 a.fr=a.fr.filter(f=>f.R.length||f.o.some(z=>s.N[z].al));relink(a);delete a.ch;return a.fr}
// 前線の向こう側の地域と、いまの様子 {F,m:兵,e:見えている敵,hid:見えない地域があるか,war}
function facing(a,f){const sea=landless(a,f.o);return[...new Set(f.R.filter(i=>mine(a,i)).flatMap(i=>faces(i,f.o,sea)))]}
function stat(a,f){const s=S(),F=facing(a,f);let e=0,hid=0;for(const j of F){if(WU.seen(a.n,j))e+=s.R[j].m;else{hid++;e+=WU.guess(j,1).m}}return{F,m:f.R.reduce((t,i)=>t+(mine(a,i)?s.R[i].m:0),0),e,hid,war:f.o.some(o=>WU.war(a.n,o))}}
const polOf=(a,f)=>POLICY[f&&f.pol||a.pol];
Object.assign(U,{mine,front,faces,cells,groupsOf:groups,stepsOf:steps,cutoff,makeFront:make,dropFront:drop,between,trace,suggest,refresh,facing,frontStat:stat,polOf,refreshAll:n=>{for(const a of U.list(n))refresh(a)}});
})(globalThis);
