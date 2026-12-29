// すべての国をコンピューターが動かす世界で、大戦がどれだけ続くかと、降伏した国が同じ大戦の戦いに戻った回数を調べる
// 1回:node tools/landsim/bigwar.js <ゲームのフォルダ> <種> <月数> <出力.json>
// 比べる:node tools/landsim/bigwar.js report <出力のフォルダ>…
const fs=require('fs'),A=process.argv;
if(A[2]==='report'){for(const d of A.slice(3)){const R=fs.readdirSync(d).filter(f=>/^\d+\.json$/.test(f)).sort((a,b)=>parseInt(a)-parseInt(b)).map(f=>JSON.parse(fs.readFileSync(d+'/'+f)));console.log('== '+d);
 const md=a=>a.length?a.slice().sort((x,y)=>x-y)[a.length>>1]:'-';const all=[];
 for(const r of R)for(const w of r.wars){all.push(w);console.log(`種${r.seed} 開始${w.t0} 世界大戦${w.ww??'-'} 終わり${w.end??'続行中('+r.T+')'} 期間${(w.end??r.T)-w.t0} 降伏${w.sur.length} 戻った国${new Set(w.back.map(x=>x[0])).size} 戻った回数${w.back.length} 争い${w.side.length} 国の数${r.alive}`)}
 const W=all.filter(w=>w.ww!==undefined),E=W.filter(w=>w.end!==undefined),len=w=>w.end-w.t0;console.log(`世界大戦${W.length} 終わった${E.length} 期間の中央値(終わったもの)${md(E.map(len))} 最短${Math.min(...E.map(len))} 最長${Math.max(...E.map(len))}`)}
 return}
const[,,dir,seed,T0,out]=A,T=+T0,W=require('./loader.js')(dir);W.newGame('ZZZ',1,+seed);const S=W.S,C=W.CODES.filter(n=>n!=='ZZZ'),wars=[];let cur=null,logs=[];
const op=Array.prototype.push;S.log.push=function(...x){logs.push(...x);return op.apply(this,x)};
const on=()=>{const k=W.firstBig();return k?{k,t:S.bw[k],s:k.split('|').map(i=>W.blocId(+i))}:null};
let was={},su={};const T1=Date.now();
for(let i=0;i<T;i++){logs=[];W.endTurn();S.nw.length=0;const b=on();
 if(cur&&(!b||b.t!==cur.t0)){cur.end=S.t;cur.why=logs.filter(l=>/大戦が終わった|講和|解散|消滅/.test(l.x)).map(l=>l.x).slice(-6);cur=null}
 if(b&&!cur){cur={t0:b.t,sur:[],back:[],side:[],n:[]};wars.push(cur);was={}}
 for(const n of C)if(S.N[n].su!==su[n]){su[n]=S.N[n].su;if(cur&&su[n]>=cur.t0)cur.sur.push([n,su[n]])}
 if(!cur)continue;if(S.ww&&cur.ww===undefined){cur.ww=S.ww.t;cur.M=S.ww.M}
 const X=b.s.map(W.sideN),P=new Set(X.flat().flatMap(n=>[n,...W.vassals(n)]));if(i%3===0)cur.n.push([S.t,X[0].length,X[1].length,W.alive().length]);
 // back:降伏した国が、どちらかの側の国(属国も)として数えられた月 side:側には入らないが、側の国と戦争になった月
 for(const[n]of cur.sur){if(!S.N[n].al||S.N[n].su===S.t){was[n]='';continue}const e=W.enemies(n).filter(z=>P.has(z)),st=P.has(n)&&e.length?'b':e.length?'s':'';if(st&&st!==was[n]){const x=logs.filter(l=>l.w&&l.w.includes(n)&&/参戦|宣戦|戦争が|交戦|属国|包囲網/.test(l.x)).map(l=>l.x).slice(-3);(st==='b'?cur.back:cur.side).push([n,S.t,S.t-S.N[n].su,S.N[n].vs||'',x])}was[n]=st}}
fs.writeFileSync(out,JSON.stringify({seed:+seed,T,ms:Date.now()-T1,alive:W.alive().length,wars}));
