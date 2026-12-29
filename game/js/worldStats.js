// 世界経済の統計。毎月の終わりに世界と国ごとの数を書きとめ、前月・前年・始まりと比べる。読んで数えるだけで、ゲームの計算と乱数には関わらない
/* S.eh={v:1,
   w:[[月,経済力×1000,人口,兵力,徴兵可能,若年人口,高齢化率×100000,平均年齢×1000,国の数,交戦中の国の数,累計戦死者,自国の経済力×1000]…古い順],
   c:国の並び(コンマ区切り), n:[[月,経済力×1000,人口,兵力,資金](月のほかは、c の順に36進数を並べた文字列)…直近の13か月],
   s:記録を始めたときの自国 {eco,pop,men,land:[値,世界の合計,順位]}, m:記録の最高 {eco,pop,up,dn:[値,月]}, d:古い保存データで S.dd に入っていない戦死者} */
// 二重に数えないように、地域は1つずつ、いまの持ち主だけに足す。属国は宗主国とは別の国として数える
(function(G){'use strict';const WU=G.WU=G.WU||{},S=()=>WU.S,R=Math.round;
// full:これより新しい月は全部残す。古い分は1月だけ残し、保存データがふくらみ続けないようにする
const CFG={full:240,near:12},I={t:0,eco:1,pop:2,men:3,mp:4,young:5,old:6,age:7,cnt:8,war:9,dead:10,me:11},U={eco:1e3,old:1e5,age:1e3,me:1e3},NK=['eco','pop','men','mo'],NU={eco:1e3,pop:1,men:1,mo:1};
/* ---- いまの数 ---- */
// 国ごとの {eco,pop,men,mo,land}。生きている国だけ
function nations(){const s=S(),N={};for(const n of WU.alive())N[n]={eco:0,pop:0,men:WU.men(n),mo:R(s.N[n].mo),land:0};s.R.forEach((r,i)=>{const x=N[r.o];if(!x)return;x.eco+=WU.value(i);x.pop+=r.pop;x.land++});for(const n in N)N[n].pop*=1e6;return N}
const add=(N,k)=>{let t=0;for(const n in N)t+=N[n][k];return t},lost=()=>{const s=S();return WU.CODES.reduce((a,n)=>a+(s.N[n].kd||0),0)};
// 世界の1行。年齢は兵も入れた人口で平均するので、人口の多い国ほど重い
function row(N){const s=S(),D=WU.DM,AG=D.AG,f=D.frac(),yg=D.between(0,15),ol=D.between(65,200);let P=0,A=0,O=0,Y=0,mp=0,war=0;
 for(const n in N){const T=D.total(n),m=s.dm.mil[n];for(let j=0;j<AG;j++){const c=T.M[j]+T.F[j],q=c+m[j];P+=q;A+=q*Math.max(.2,j-.5+f);O+=q*ol[j];Y+=c*yg[j]}mp+=WU.manpower(n).left;if(WU.enemies(n).length)war++}
 return[s.t,R(add(N,'eco')*1e3),R(add(N,'pop')),R(add(N,'men')),R(mp),R(Y),P?R(O/P*1e5):0,P?R(A/P*1e3):0,Object.keys(N).length,war,R((s.dd||0)+((s.eh||{}).d||0)),R(((N[s.me]||{}).eco||0)*1e3)]}
const val=(r,k)=>!r?null:k==='per'?per(val(r,'eco'),r[I.pop]):k==='share'?r[I.eco]?r[I.me]/r[I.eco]*100:null:k==='old'?r[I.old]/1e3:r[I[k]]/(U[k]||1);
// 1人当たりの経済力。経済力はゲームの指数で人口より桁がずっと小さいので、人口1億人あたりに直す
const PER=1e8,per=(e,p)=>p>0?e/p*PER:null;
/* ---- 比べる ---- */
// 増減率(%)。比べる相手がないか0なら null。画面に出す桁に丸めておき、判定と表示がずれないようにする
const rate=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&b>0?R((a/b-1)*1e4)/100+0:null;
const at=t=>S().eh.w.find(r=>r[0]===t)||null;
/* ---- 書きとめる ---- */
const pack=(N,k)=>S().eh.c.split(',').map(n=>N[n]?Math.max(0,R(N[n][k]*NU[k])).toString(36):'').join(',');
function put(){const e=S().eh,t=S().t;if(e.w.length&&e.w[e.w.length-1][0]>=t)return;const N=nations(),r=row(N);
 e.w.push(r);e.n.push([t,...NK.map(k=>pack(N,k))]);e.n=e.n.filter(x=>x[0]>=t-CFG.near);const old=t-CFG.full;if(e.w.length>CFG.full)e.w=e.w.filter((x,i)=>!i||x[0]>=old||x[0]%12===0);
 const M=e.m,top=(k,v,hi)=>{if(v!==null&&(!M[k]||(hi?v>M[k][0]:v<M[k][0])))M[k]=[v,t]};top('eco',val(r,'eco'),1);top('pop',r[I.pop],1);const g=rate(r[I.eco],val(at(t-12),'eco')*1e3||null);if(g>0)top('up',g,1);if(g<0)top('dn',g);
 return N}
// 記録を始める。新しいゲームと、記録のない古い保存データで呼ぶ。さかのぼった分は作らない
function open(){const s=S();if(s.eh&&s.eh.v===1)return;s.eh={v:1,w:[],c:WU.CODES.join(),n:[],s:{},m:{},d:Math.max(0,R(lost()-(s.dd||0)))};const N=put();for(const k of['eco','pop','men','land'])s.eh.s[k]=mine(N,k)}
const step=()=>{open();put()};
// 自国の [値,世界の合計,順位]
const mine=(N,k)=>{const x=N[S().me],v=x?x[k]:0;return[v,add(N,k),x?Object.values(N).filter(y=>y[k]>v).length+1:0]};
/* ---- 画面に渡す形 ---- */
// t の月の国ごとの数 {国:{eco,pop,men,mo}}。記録がなければ null
const memo=new WeakMap();function past(t){const e=S().eh,x=e.n.find(r=>r[0]===t);if(!x)return null;if(memo.has(x))return memo.get(x);const o={};const L=NK.map((_,j)=>x[j+1].split(','));e.c.split(',').forEach((n,i)=>{if(L[0][i])o[n]=Object.fromEntries(NK.map((k,j)=>[k,parseInt(L[j][i],36)/NU[k]]))});memo.set(x,o);return o}
// 世界のいまと、先月・去年の同じ月・始まり。記録がない月は null
function now(){const t=S().t,N=nations();return{N,r:row(N),m:at(t-1),y:at(t-12),s:S().eh.w[0]}}
// グラフの行。今月は、いまの数に置きかえる
const rows=(r,span)=>{const t=S().t;return[...S().eh.w.filter(x=>x[0]<t),r].filter(x=>!span||x[0]>=t-span)};
// 景況感。世界総経済力の前年同月比で決める
const MOOD=[[5,'大好況','世界経済は力強い成長を続けている'],[2,'好況','世界経済は順調に拡大している'],[0,'安定','世界経済はおおむね前年の水準を保っている'],[-2,'景気後退','世界経済は前年を下回り、景気後退局面に入った'],[-5,'不況','世界経済は縮小し、不況に陥っている'],[-Infinity,'世界恐慌','世界経済は深刻な縮小に見舞われている']];
const mood=g=>g===null?-1:MOOD.findIndex(m=>g>=m[0]);
// 国の一覧。k:並べる基準。[{n,v:値,r:順位,sh:世界の中の割合(%),g:前年同月比}]。値が出せない国は最後に置き、順位を付けない
const BY={eco:'eco',pop:'pop',men:'men',mo:'mo',per:'eco',ge:'eco',gp:'pop',share:'eco'};
function list(k,N=nations()){const Y=past(S().t-12)||{},b=BY[k],T=add(N,b),g=(n,q)=>Y[n]?rate(q==='per'?per(N[n].eco,N[n].pop):N[n][q],q==='per'?per(Y[n].eco,Y[n].pop):Y[n][q]):null;
 const L=Object.keys(N).map(n=>{const x=N[n],sh=T>0?x[b]/T*100:null;return{n,sh,g:k==='share'?g(n,'eco'):g(n,k==='per'?'per':b),v:k==='per'?per(x.eco,x.pop):k==='ge'||k==='gp'?g(n,b):k==='share'?sh:x[k]}});
 L.sort((x,y)=>(y.v===null?-Infinity:y.v)-(x.v===null?-Infinity:x.v)||0);L.forEach((x,i)=>x.r=x.v===null?null:i&&L[i-1].v===x.v?L[i-1].r:i+1);return L}
// 陣営ごとの合計。属国は宗主国の陣営に入れ、どの国も1つの組だけに数える。最後が無所属(b が null)
function blocs(N=nations()){const s=S(),A=s.bl.map(b=>({b,L:[]})),z={b:null,L:[]};for(const n in N){const b=WU.blocOf(n);(A.find(x=>x.b===b)||z).L.push(n)}
 const T={eco:add(N,'eco'),pop:add(N,'pop'),men:add(N,'men')};for(const x of[...A,z]){x.own=x.b?x.L.filter(n=>x.b.m.includes(n)).length:x.L.length;x.sh={};for(const k in T){x[k]=x.L.reduce((a,n)=>a+N[n][k],0);x.sh[k]=T[k]>0?x[k]/T[k]*100:0}}
 return[...A.sort((x,y)=>y.eco-x.eco),z]}
WU.we={CFG,I,PER,MOOD,open,step,now,rows,at,past,val,rate,per,mood,mine,list,blocs,nations,add};
})(globalThis);
