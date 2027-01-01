// 敵国と接する地域。担当地域のうち、交戦中か開戦の準備中の国と隣り合う所を、そのつど地図から割り出す。線を引く手間も、保存するデータもない
(function(G){'use strict';const WU=G.WU,U=WU.army,M=WU.MAP.reg,S=()=>WU.S;
const mine=(a,i)=>S().R[i].o===a.n&&S().R[i].th===a.id;
// 地域の集まり L からの歩数。near:探す歩数の上限
function steps(L,near=99){const d=new Map(L.map(i=>[i,0])),q=L.slice();for(let h=0;h<q.length;h++){const v=d.get(q[h]);if(v>=near)break;for(const j of WU.nb(q[h]))if(!d.has(j)){d.set(j,v+1);q.push(j)}}return d}
// 本土から切り離された自国の地域。味方の領土を通れれば切り離されていない。海に面していれば補給できる
function cutoff(n){const s=S(),ok=i=>s.R[i].o===n||WU.friend(n,s.R[i].o),seen=new Set(),L=WU.regs(n),cap=s.N[n].cap,parts=[];for(const s0 of L){if(seen.has(s0))continue;const g=[s0];seen.add(s0);for(let h=0;h<g.length;h++)for(const j of M[g[h]].a)if(!seen.has(j)&&ok(j)){seen.add(j);g.push(j)}parts.push(g)}
 const main=parts.find(g=>g.includes(cap))||parts.sort((a,b)=>b.length-a.length)[0];return new Set(parts.filter(g=>g!==main&&!g.some(i=>WU.coast(i))&&g.some(i=>M[i].a.some(j=>WU.war(n,s.R[j].o)))).flat().filter(i=>s.R[i].o===n))}
// 敵国ごとの接する所 [{o:国,R:自国の地域,F:向かいの地域,war}]。陸で接していない国は、海を挟んだ隣を数える
function touch(a){const s=S(),n=a.n,L=U.regsOf(a),kind={},by={},add=(i,j,sea)=>{const o=s.R[j].o;if(o===n)return;const k=kind[o]??=WU.war(n,o)?2:WU.prepOf(n,o)?1:0;if(!k||sea&&by[o]&&!by[o].sea)return;const b=by[o]||(by[o]={o,R:new Set(),F:new Set(),war:k>1,sea});b.R.add(i);b.F.add(j)};
 for(const i of L)for(const j of M[i].a)add(i,j,false);for(const i of L)for(const j of M[i].s)add(i,j,true);return Object.values(by).map(b=>({...b,R:[...b.R],F:[...b.F]}))}
// 敵国と接する担当地域の集まり。兵はここへ集まる
const edge=a=>new Set(touch(a).flatMap(b=>b.R));
// 画面に出す様子。m:そこにいる自軍 e:向かい合う敵 hid:見えない地域の数
function borders(a){const s=S();return touch(a).map(b=>{let e=0,hid=0;for(const j of b.F){if(WU.seen(a.n,j))e+=s.R[j].m;else{hid++;e+=WU.guess(j,1).m}}return{...b,m:b.R.reduce((t,i)=>t+s.R[i].m,0),e,hid}}).sort((p,q)=>q.war-p.war||q.e-p.e||(p.o<q.o?-1:1))}
Object.assign(U,{mine,stepsOf:steps,cutoff,edge,borders});
})(globalThis);
