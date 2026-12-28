// 政権の方針の効き目を測る:node tools/polsim/effect.js <種の数> <月数>
// 選挙を止め、国を2つに分けて、半分を中道、半分を調べる思想の方針に固定する。種ごとに、どちらの半分に入るかを入れかえて2回進める
const W=require('../landsim/loader.js')(require('path').join(__dirname,'../..')),[,,ns=3,T=60]=process.argv,K=['宣戦','','開発','住宅','子育て政策','砦','兵','資金','同盟・協定','スキル','研究所','訓練費'];
W.pol.step=()=>{};const row=(ty,seed,flip)=>{W.newGame('ZZZ',1,seed);const S=W.S,A=W.alive().filter(n=>n!=='ZZZ'),X=new Set(A.filter((n,i)=>i%2===flip)),r=[Array(12).fill(0),Array(12).fill(0)],side=n=>X.has(n)?1:0;
 for(const n of A){const c=S.po.c[n],v=W.IDEO[X.has(n)?ty:9].v;c.d=v.slice();c.e=v.slice();delete c.wp}
 W.hook=a=>{if(a!=='ZZZ')r[side(a)][0]++};
 for(let t=0;t<T;t++){const b4={};for(const n of A)b4[n]=S.N[n].ln?JSON.stringify(S.N[n].ln).replace(/,[-\d.e]+\]/g,''):'';const cs={};for(const n of A){const u=S.N[n].cur;cs[n]=u?W.tCost(n,u):0}W.endTurn();for(const n of A)if(S.N[n].al&&JSON.stringify(S.N[n].ln).replace(/,[-\d.e]+\]/g,'')!==b4[n]&&!S.N[n].cur)r[side(n)][11]+=cs[n]/1e3;S.nw.length=0;S.of.length=0;for(const n of W.alive())if(n!=='ZZZ'&&S.N[n].pol.natal)r[side(n)][4]++}
 for(const n of W.alive()){if(n==='ZZZ')continue;const q=r[side(n)];for(const i of W.regs(n)){q[2]+=S.R[i].dv||0;q[3]+=S.R[i].hd||0;q[5]+=S.R[i].f}q[6]+=W.men(n)/1e4;let g=0;for(const i of W.regs(n))g+=S.R[i].b.lab||0;q[10]+=g;q[7]+=S.N[n].mo/1e3;q[9]+=Object.keys(S.N[n].sk).length+S.N[n].rs.ind+S.N[n].rs.gov+S.N[n].rs.sat;for(const T of[S.al,S.nap,S.tr])for(const k in T)if(k.split('|').includes(n))q[8]++}
 return r};
for(let ty of(process.argv[4]||'0,1,2,3,4,5,6,7,8').split(',').map(Number)){const c=Array(12).fill(0),x=Array(12).fill(0);for(let s=1;s<=ns;s++)for(const f of[0,1]){const[a,b]=row(ty,s,f);a.forEach((v,i)=>c[i]+=v);b.forEach((v,i)=>x[i]+=v)}console.log(W.IDEO[ty].n,K.map((k,i)=>i===1?'':`${k} ${c[i].toFixed(0)}→${x[i].toFixed(0)}(${(x[i]/c[i]).toFixed(2)}倍)`).filter(Boolean).join(' '))}
