// すべての国をコンピューターが動かす世界を1回進めて、政治のしくみを入れる前と後の世界の動きを記録する
// 1回:node tools/polsim/run.js <ゲームのフォルダ> <種> <月数> <出力.json> [POLIの上書き(JSON)]
// 比べる:node tools/polsim/report.js <変更前の出力のフォルダ> <変更後の出力のフォルダ>…
// 変更前のゲームは、git worktree add <フォルダ> <コミット> で取り出す
const[,,dir,seed,T0,out,ov]=process.argv,T=+T0,W=require('../landsim/loader.js')(dir),fs=require('fs');
if(ov&&ov!=='-'){const o=JSON.parse(ov);for(const k in o)W.POLI[k]&&typeof W.POLI[k]==='object'&&!Array.isArray(W.POLI[k])?Object.assign(W.POLI[k],o[k]):W.POLI[k]=o[k]}
W.newGame('ZZZ',1,+seed);const S=W.S,K=(a,b)=>a<b?a+'|'+b:b+'|'+a;let decl=[],peace=0,logs=0,open={},dur=[],T1=[],gone=0;const snaps=[],op=Array.prototype.push;
// 宣戦は declare の呼び出し、講和は記録の文で数える。続いた月数は、国の組ごとの戦争で測る
W.hook=(a,b,how)=>decl.push([S.t,a,b,how||'',W.pol&&W.pol.on(a)?W.pol.gov(a).ty:'']);
S.log.push=function(...x){for(const l of x)if(/と.+が講和した。/.test(l.x))peace++;return op.apply(this,x)};
const snap=()=>{const A=W.alive(),r={t:S.t,alive:A.length,pop:S.R.reduce((a,r)=>a+r.pop,0),eco:A.reduce((a,n)=>a+S.N[n].v,0),men:A.reduce((a,n)=>a+W.men(n),0),mo:A.reduce((a,n)=>a+S.N[n].mo,0),decl:decl.length,peace,dead:S.dd,wars:Object.keys(S.war).length,save:JSON.stringify({...S,log:S.log}).length,ms:T1.reduce((a,b)=>a+b,0)/T1.length,mx:Math.max(...T1),dur:dur.length?dur.reduce((a,b)=>a+b,0)/dur.length:0,blocs:S.bl.length,al:Object.keys(S.al).length,vs:A.filter(n=>S.N[n].vs).length,we:A.reduce((a,n)=>a+S.N[n].we,0)/A.length};
 if(W.pol){const c={},s={};for(const n of A)if(W.pol.on(n)){const g=W.pol.gov(n);c[g.ty]=(c[g.ty]||0)+1;s[g.sy]=(s[g.sy]||0)+1}Object.assign(r,{ty:c,sy:s,k:{...S.po.k},pol:JSON.stringify(S.po).length,ap:A.filter(W.pol.on).reduce((a,n)=>a+W.pol.gov(n).ap,0)/A.length,st:A.filter(W.pol.on).reduce((a,n)=>a+W.pol.gov(n).st,0)/A.length})}
 return r};
for(let t=0;t<T;t++){const x=performance.now();W.endTurn();T1.push(performance.now()-x);S.nw.length=0;S.of.length=0;
 for(const k in S.war)if(!(k in open))open[k]=S.war[k];for(const k in open)if(S.war[k]!==open[k]){dur.push(S.t-open[k]);delete open[k];if(k in S.war)open[k]=S.war[k]}
 if([120,240,360,480,600].includes(S.t))snaps.push(snap())}
fs.writeFileSync(out,JSON.stringify({seed:+seed,T,snaps,decl}));
