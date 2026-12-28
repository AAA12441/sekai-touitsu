// すべての国をコンピューターが動かす世界を1回進めて、戦争と領土の動きを記録する
// 1回:node tools/landsim/run.js <ゲームのフォルダ> <種> <月数> <出力.json> [KEEPの上書き(JSON)]
// 何回も:tools/landsim/batch.sh <出力のフォルダ> <ゲームのフォルダ> <月数> <種の始め> <種の終わり> <同時に走らせる数> [KEEPの上書き]
// 比べる:node tools/landsim/report.js <変更前の出力のフォルダ> <変更後の出力のフォルダ>…
// 変更前のゲームは、git worktree add <フォルダ> <コミット> で取り出す。50年(600か月)1回に3〜6分かかる
const[,,dir,seed,T0,out,ov]=process.argv,T=+T0,W=require('./loader.js')(dir),M=W.M,fs=require('fs');
if(ov&&ov!=='-'){const o=JSON.parse(ov);for(const k in o)W.KEEP[k]&&typeof W.KEEP[k]==='object'&&!Array.isArray(W.KEEP[k])?Object.assign(W.KEEP[k],o[k]):W.KEEP[k]=o[k]}
W.newGame('ZZZ',1,+seed);const S=W.S,C=W.CODES.filter(n=>n!=='ZZZ');
const V0={};for(const r of M)V0[r.o]=(V0[r.o]||0)+r.v;const rk=C.slice().sort((a,b)=>V0[b]-V0[a]),cls={};rk.forEach((n,i)=>cls[n]=i<20?'big':i<80?'mid':'small');
const isl={};for(const n of C)isl[n]=true;M.forEach(r=>{for(const j of r.a)if(M[j].o!==r.o)isl[r.o]=false});
const home=(n,L)=>L.filter(i=>M[i].g===n).length;const K=(a,b)=>a<b?a+'|'+b:b+'|'+a;
// spells:[国,戦争に入った月,すべて終わった月,始めの地域,失った地域,終わりの地域,残ったか,始めの地域のうち初期領土,失った初期領土]
const wars=[],open=[];let logs=[];const op=Array.prototype.push;S.log.push=function(...x){logs.push(...x);return op.apply(this,x)};
W.hook=(a,b,how)=>{const e={a,b,t:S.t,how:how||'',k:K(a,b)};wars.push(e);open.push(e)};
const sp={},spells=[],deaths=[],snaps=[],conc=[],monthly=[];let prev={},al={},natW=0,moveTot=0,own=S.R.map(r=>r.o);for(const n of C){prev[n]=W.regs(n);al[n]=1}
const comp=n=>{const c=S.N[n].cap,s=new Set([c]),q=[c];if(S.R[c].o!==n)return s;while(q.length)for(const j of M[q.pop()].a)if(S.R[j].o===n&&!s.has(j)){s.add(j);q.push(j)}return s};
const md=a=>a.sort((x,y)=>x-y)[a.length>>1];
function snap(){const A=W.alive(),r={t:S.t,alive:A.length};let ex=0,exg=0,lk=0,def=0,mm=0,pw=0,mo=0,terr=0;for(const n of A){const R=W.regs(n),s=comp(n),E=R.filter(i=>M[i].g!==n&&!s.has(i)&&!W.rebWar(i));ex+=E.length;const z=new Set(E);while(z.size){exg++;const q=[z.values().next().value];z.delete(q[0]);while(q.length)for(const j of M[q.pop()].a)if(z.delete(j))q.push(j)}
  lk+=R.filter(i=>M[i].g!==n).length;if(W.flow(n)<0)def++;const m=W.men(n);mm+=m;pw+=S.N[n].pw;mo+=S.N[n].mo;if(W.keepSum)terr+=W.keepSum(n)}
 const L=A.map(n=>[W.regs(n).length,n]).sort((a,b)=>b[0]-a[0]),tot=A.reduce((a,n)=>a+S.N[n].v,0);Object.assign(r,{ex,exg,lk,def:def/A.length,men:mm/A.length,menT:mm,menM:md(A.map(n=>W.men(n))),menR:mm/A.reduce((a,n)=>a+W.regs(n).reduce((b,i)=>b+S.R[i].pop,0),0)/1e6*100,inc:A.reduce((a,n)=>a+W.income(n).base,0),pw:pw/A.length,mo:mo/A.length,terr:terr/A.length,max:L[0][0],maxN:L[0][1],share:L[0][0]/M.length,eco:Math.max(...A.map(n=>S.N[n].v))/tot,wars:open.length,pairs:Object.keys(S.war).length,ww:S.ww?1:0,vs:A.filter(n=>S.N[n].vs).length});return r}
const t0=Date.now(),T1=[];
for(let t=0;t<T;t++){logs=[];const x0=Date.now();W.endTurn();T1.push(Date.now()-x0);S.nw.length=0;
 for(const l of logs)if(/^包囲網と.+の戦争が始まった$/.test(l.x)&&S.co){const h=l.w[0],m=l.w.slice(1).find(m=>K(h,m)in S.war);if(m){const e={a:m,b:h,t:S.t-1,how:'coal',k:K(h,m)};wars.push(e);open.push(e)}}
 for(let i=open.length-1;i>=0;i--){const e=open[i];if(!(e.k in S.war)||S.war[e.k]!==e.t0&&e.t0!==undefined){e.e=S.t;open.splice(i,1)}else e.t0=S.war[e.k]}
 conc.push(open.length);
 S.R.forEach((r,i)=>{if(r.o!==own[i]){moveTot++;own[i]=r.o}});
 for(const n of C){const a=S.N[n].al,w=a&&W.enemies(n).length>0;if(w&&!sp[n]){sp[n]={n,t:S.t,R:prev[n],mx:0}}else if(sp[n]&&!w){const x=sp[n],now=new Set(a?W.regs(n):[]);const G=x.R.filter(i=>!now.has(i));spells.push([n,x.t,S.t,x.R.length,G.length,now.size,a,home(n,x.R),home(n,G)]);delete sp[n]}
  else if(!sp[n]&&!w&&a&&!al[n]){}
  if(al[n]&&!a){const l=logs.find(l=>l.w[0]===n&&/(滅亡した|に降伏した)$/.test(l.x)||l.w[1]===n&&/を併合した$/.test(l.x));deaths.push([n,S.t,l?/併合/.test(l.x)?'annex':/降伏/.test(l.x)?'sur':'fall':'?']);
   // 同じ月に戦争が始まって終わった国
   if(spells.length===0||spells[spells.length-1][0]!==n){if(!l||!/併合/.test(l.x))spells.push([n,S.t,S.t,prev[n].length,prev[n].length,0,0,home(n,prev[n]),home(n,prev[n])])}}
  al[n]=a;prev[n]=a?W.regs(n):[]}
 if([120,240,360,480,600].includes(S.t)||S.t===T)snaps.push(snap());
 if(S.t%12===0){let d=0,A=W.alive();for(const n of A)if(W.flow(n)<0)d++;monthly.push([S.t,A.length,open.length,moveTot,d/A.length])}}
fs.writeFileSync(out,JSON.stringify({seed:+seed,T,ms:Date.now()-t0,wars:wars.map(e=>[e.a,e.b,e.t,e.e??null,e.how]),spells,open:Object.values(sp).map(x=>[x.n,x.t,x.R.length]),deaths,snaps,conc,monthly,cls,isl,T1}));
