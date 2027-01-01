// 攻撃線と防衛線。攻撃線は「どの前線から、どこを通って、どこまで進むか」の計画で、経路は地域の隣り合いから毎回求める(保存しない)
// 攻撃線={id,nm,f:前線(0はどこからでも),k:種類,g:{k:目標,r:[地域],n:国},w:[経由地],s0:出発地,dv:寄り道してよい幅0〜3,md:始め方 auto|ok|date,at:始める月,pol:攻撃の方針,pr:優先度,
//  go:開始を命じたか,on:攻撃に移ったか,ps:停止,s:状態,x:理由,cd:{地域:次に攻められる月},fl:続けて失敗した回数,wd:失敗で広げた幅,d0:始めたときの残り,tk:占領した数,ls:損害,t0:始めた月,ai:自動で作ったか,pp:提案中}
// 防衛線={id,nm,k:種類(DLINE),R:[地域],min:地域ごとの最低の兵(0は自動)}
(function(G){'use strict';const WU=G.WU,U=WU.army,M=WU.MAP.reg,{TH:C,POLICY,GOALS,KIND,DLINE}=WU,K=C.ai.route,S=()=>WU.S,T=()=>S().t;
const line=(a,id)=>a.ln.find(l=>l.id===+id)||null,dline=(a,id)=>a.df.find(d=>d.id===+id)||null;
const ours=(n,i)=>{const o=S().R[i].o;return o===n||WU.friend(n,o)};
// 奪われた自国の領土。いまの相手と戦争中のものだけ
const lostLand=n=>{const s=S(),L=[];for(let i=0;i<s.R.length;i++)if((M[i].g===n||s.own0[i]===n)&&s.R[i].o!==n&&WU.war(n,s.R[i].o))L.push(i);return L};
/* ---- 目標 ---- */
// 残っている目標の地域。首都は、落とす前に移されていれば追いかける
function left(a,l){const s=S(),g=l.g,n=a.n;if(g.k==='cap'){const c=s.N[g.n].cap;if(!g.r.length){if(c<0)return[];g.r=[c]}const i=g.r[0];if(s.N[g.n].al&&c>=0&&!ours(n,i)&&s.R[i].o===g.n&&c!==i)g.r=[c];return ours(n,g.r[0])?[]:g.r}
 if(g.k==='home')return lostLand(n);if(g.k==='all')return WU.regs(g.n);if(g.k==='coast')return WU.regs(g.n).filter(i=>WU.coast(i));
 if(g.k==='ring'){const t=g.r[0];return ours(n,t)?[]:M[t].a.filter(i=>!ours(n,i))}return g.r.filter(i=>!ours(n,i))}
// 目標の様子 {s:ok 進める/wait まだ戦っていない/done 達成/void なくなった, R:残りの目標, x:理由}
function judge(a,l){const s=S(),n=a.n,R=left(a,l);if(!R.length)return{s:'done',R,x:l.g.k==='home'?'取り返す土地はもうない':'目標に着いた'};const E=[...new Set(R.map(i=>s.R[i].o))],at=R.filter(i=>WU.war(n,s.R[i].o));if(at.length)return{s:'ok',R:at};
 const p=E.map(o=>WU.prepOf(n,o)).find(Boolean);if(p)return{s:'wait',R,x:`開戦の準備期間中(あと${p.left}か月)`};if(l.on)return{s:'void',R,x:E.some(o=>WU.friend(n,o))?'相手が味方になった':'戦争が終わった'};return{s:'wait',R,x:`${WU.nm(E[0])}と交戦していない`}}
/* ---- 経路 ---- */
const AV=new WeakMap(),avgOf=a=>{const c=AV.get(a);if(c&&c[0]===T())return c[1];const v=Math.max(1,WU.strength(a.n,U.force(a).m)/6);AV.set(a,[T(),v]);return v}; // 敵の強さを測る物差し。方面軍の兵力の6分の1
// 最も費用の少ない道(ダイクストラ法)。from:出発地 to:目標の集まり P:攻めてよい国。戻り値 {p:[地域],c:費用} か null
function dijkstra(a,from,to,P){const s=S(),n=a.n,N=M.length,d=new Float64Array(N).fill(Infinity),pv=new Int32Array(N).fill(-1),goal=new Set(to),H=[],avg=avgOf(a);
 const push=(v,i)=>{let k=H.push([v,i])-1;while(k){const p=k-1>>1;if(H[p][0]<=H[k][0])break;[H[p],H[k]]=[H[k],H[p]];k=p}},pop=()=>{const r=H[0],x=H.pop();if(H.length){H[0]=x;for(let k=0;;){let c=2*k+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[k][0]<=H[c][0])break;[H[k],H[c]]=[H[c],H[k]];k=c}}return r};
 const cost=j=>{const r=s.R[j],o=r.o;if(o===n)return K.own;if(!P.has(o))return Infinity;const m=WU.seen(n,j)?r.m:WU.guess(j,1).m,t=M[j].t;return K.foe+K.str*Math.min(2.5,WU.strength(o,m)/avg)+K.fort*(r.f||0)+(t==='m'||t==='a'?.35:t==='j'||t==='f'?.15:0)};
 for(const i of from){d[i]=0;push(0,i)}while(H.length){const[v,i]=pop();if(v>d[i])continue;if(goal.has(i)){const p=[i];for(let k=pv[i];k>=0;k=pv[k])p.push(k);return{p:p.reverse(),c:v}}
  const step=(j,x)=>{const c=cost(j);if(c===Infinity)return;const q=v+c+x;if(q<d[j]){d[j]=q;pv[j]=i;push(q,j)}};for(const j of M[i].a)step(j,0);for(const j of M[i].s)if(a.sea||s.R[i].o===n&&s.R[j].o===n)step(j,K.sea)}return null}
// 攻撃線の全体の道。いまの前線から、残った経由地を通って、いちばん近い目標へ
// {p:[地域](先頭は出発地),next:次に落とす経由地か目標,foe:[これから取る地域],c:費用,land:上陸から始まるか,no:理由}
function route(a,l){const s=S(),n=a.n,R=left(a,l);if(!R.length)return{p:[],foe:[],next:-1,c:0};const f=l.f&&U.front(a,l.f),L=U.regsOf(a);if(!L.length)return{p:[],foe:[],next:-1,no:'担当地域がない'};
 const way=l.w.filter(i=>!ours(n,i)),P=new Set([...WU.enemies(n),...[...R,...way].map(i=>s.R[i].o).filter(o=>!WU.friend(n,o))]);let from=f&&f.R.some(i=>U.mine(a,i))?f.R.filter(i=>U.mine(a,i)):L.filter(i=>WU.nb(i).some(j=>P.has(s.R[j].o)));if(!l.on&&l.s0!==undefined&&U.mine(a,l.s0))from=[l.s0];if(!from.length)from=L;
 const all=[];let c=0,at=from,land=0;for(const to of[...way.map(i=>[i]),R]){let q=dijkstra(a,at,to,P);
   // 陸の道がなければ、海上攻撃を許していれば、いちばん近い海岸どうしを結ぶ
   if(!q&&a.sea){const E=to.length>1?to:to.concat(M[to[0]].a.filter(j=>P.has(s.R[j].o))),A=at.filter(i=>WU.coast(i)).concat(at===from?L.filter(i=>WU.coast(i)):[]);let b=null;for(const t of E)if(WU.coast(t))for(const i of A)if(WU.lands(i,t)){const k=WU.dist(i,t);if(k<=8000&&(!b||k<b[2]))b=[i,t,k]}if(b){land=1;const z=to.includes(b[1])?{p:[b[1]],c:0}:dijkstra(a,[b[1]],to,P);if(z)q={p:[b[0],...z.p],c:z.c+3+b[2]/2000}}}
   if(!q)return{p:all,foe:all.filter(i=>!ours(n,i)),next:to[0],no:a.sea?'目標までの道がない':P.size&&L.some(i=>WU.coast(i))&&WU.regs(s.R[to[0]].o).some(i=>WU.coast(i))?'陸の道がない。「海上攻撃」を許すと上陸できる':'目標までの道がない'};
   all.push(...(all.length?q.p.slice(1):q.p));c+=q.c;at=[q.p[q.p.length-1]]}
 const foe=[...new Set(all)].filter(i=>s.R[i].o!==n);return{p:all,foe,next:way[0]??all[all.length-1],c,land}}
// 攻めてよい地域。道から dv 歩まで
function corridor(r,dv){const out=new Map();let q=r.foe.slice();for(const i of q)out.set(i,0);for(let k=1;k<=dv;k++){const z=[];for(const i of q)for(const j of M[i].a)if(!out.has(j)){out.set(j,k);z.push(j)}q=z}return out}
// なぞった地域を、攻撃線の経由地と目標にまとめる。敵の地域だけを残し、経由地は多くても5つ
function fromTrace(a,L){const s=S(),s0=L.find(i=>U.mine(a,i)),F=[...new Set(L)].filter(i=>s.R[i].o!==a.n&&!WU.friend(a.n,s.R[i].o));if(!F.length)return null;const g=F[F.length-1],mid=F.slice(0,-1),k=Math.min(5,Math.floor(mid.length/2)),w=[];for(let q=1;q<=k;q++)w.push(mid[Math.floor(q*mid.length/(k+1))]);return{s0,w:[...new Set(w)],g}}
/* ---- 作る・命じる ---- */
function make(a,{g,nm,k,...x}={}){if(!g||!GOALS[g.k]||a.ln.length>=C.lmax)return null;const q=GOALS[g.k],s=S(),G0={k:g.k,r:(g.r||[]).filter(i=>M[i]),n:g.n||''};if(g.k==='cap'){if(!G0.n&&G0.r.length)G0.n=s.R[G0.r[0]].o;if(!s.N[G0.n]||s.N[G0.n].cap<0)return null;G0.r=[s.N[G0.n].cap]}if(q.on==='n'&&!s.N[G0.n]||q.on==='r'&&!G0.r.length)return null;
 const kind=KIND[k]?k:g.k==='home'?'back':g.k==='ring'?'ring':a.ln.some(l=>l.k==='main')?'side':'main',used=a.ln.map(l=>l.nm);let no=1;while(used.includes('攻撃線'+no))no++;
 const l={id:U.am().k++,f:0,nm:U.clean1(nm,'攻撃線'+no),k:kind,g:G0,w:[],dv:1,md:'auto',pol:'',pr:KIND[kind].pr,go:0,on:0,ps:0,s:'plan',cd:{},fl:0,tk:0,ls:0,...x};l.w=l.w.filter(i=>!G0.r.includes(i));a.ln.push(l);return l}
function drop(a,id){const l=line(a,id);if(!l)return false;a.ln=a.ln.filter(x=>x!==l);U.am().rq=U.am().rq.filter(q=>!(q.a===a.id&&q.l===l.id));return true}
// 作戦開始。守りだけの自動化では攻撃線が動かないので、「指定作戦自動」まで上げる。上げたら 1 を返す
function start(a,l){l.go=1;l.ps=0;l.fl=0;l.wd=0;l.cd={};delete l.pp;l.t0=T();l.d0=Math.max(1,route(a,l).foe.length,1);l.n0=left(a,l).length;l.s='mass';l.x='';if(a.au<2){a.au=3;return 1}return 0}
function stop(a,l){l.ps=1;l.s='stop';l.x='自分で止めた'}
function resume(a,l){l.ps=0;l.fl=0;l.cd={};if(!l.go)return start(a,l);l.s=l.on?'run':'mass';l.x='';return 0}
// 目標や道を変える。続けてきた失敗の記録は消す
function edit(a,l,x){Object.assign(l,x);l.cd={};l.fl=0;l.wd=0;if(x.g||x.w){l.d0=Math.max(1,route(a,l).foe.length);l.n0=left(a,l).length;if(l.s==='win'||l.s==='lose'){l.s='plan';l.go=l.on=0}}}
// 進み具合 0〜100。目標が多いときは取った数、ほかは残りの道のりで数える
function progress(a,l,r){if(l.s==='win')return 100;if(!l.go)return 0;const many=['many','line','coast','all','home','sal','ring'].includes(l.g.k)&&(l.n0||0)>2,v=many?1-left(a,l).length/l.n0:1-(r||route(a,l)).foe.length/Math.max(1,l.d0||1);return Math.round(Math.max(0,Math.min(.99,v))*100)}
const goalX=(l)=>{const g=l.g,r=g.r[0];return g.k==='cap'?`${WU.nm(g.n)}の首都${r===undefined?'':M[r].n}`:g.k==='reg'?M[r].n:g.k==='ring'?`${M[r].n}の包囲`:g.k==='home'?'奪われた領土':g.k==='coast'?`${WU.nm(g.n)}の海岸線`:g.k==='all'?`${WU.nm(g.n)}の全土`:`${M[r].n}${g.r.length>1?`など${g.r.length}地域`:''}`};
/* ---- 防衛線 ---- */
function makeD(a,{k='def',R=[],nm,min=0}={}){if(!DLINE[k]||a.df.length>=C.dmax)return null;R=R.filter(i=>U.mine(a,i));if(!R.length)return null;const d={id:U.am().k++,nm:U.clean1(nm,DLINE[k][0]),k,R,min};a.df.push(d);return d}
const dropD=(a,id)=>{const n=a.df.length;a.df=a.df.filter(d=>d.id!==+id);return a.df.length<n};
// 種類に合った地域のおすすめ
function suggestD(a,k){const s=S(),L=U.regsOf(a),F=new Set(a.fr.flatMap(f=>f.R)),c=s.N[a.n].cap,d=U.stepsOf([...F],6);if(k==='cap')return c>=0&&U.mine(a,c)?[c,...M[c].a.filter(i=>U.mine(a,i))]:[];if(k==='sea')return L.filter(i=>WU.coast(i)).sort((p,q)=>WU.value(q)-WU.value(p)).slice(0,10);if(k==='city')return L.filter(i=>M[i].t==='c'||WU.value(i)>=4).sort((p,q)=>WU.value(q)-WU.value(p)).slice(0,6);if(k==='def')return L.filter(i=>F.has(i));return L.filter(i=>!F.has(i)&&d.get(i)===(k==='two'?1:2))}
Object.assign(U,{line,dline,ours,lostLand,left,judgeLine:judge,route,corridor,fromTrace,makeLine:make,dropLine:drop,startLine:start,stopLine:stop,resumeLine:resume,editLine:edit,progress,goalX,makeD,dropD,suggestD,policyOf:(a,l)=>{const f=l.f&&U.front(a,l.f);return POLICY[l.pol||f&&f.ap||f&&f.pol||a.pol]}});
})(globalThis);
