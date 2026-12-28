// 選挙の計算:得票、議席(ドント方式)、大統領の決選投票、連立の交渉。ゲームの状態は読まず、渡された数だけで決まる
(function(G){'use strict';const WU=G.WU=G.WU||{};
const sum=L=>L.reduce((a,b)=>a+b,0),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
// 得票の割合を、合計がちょうど1000(‰)になる整数に直す。端数の大きい順に足す
function permil(w,T=1000){const s=sum(w)||1,z=w.map(x=>x/s*T),r=z.map(Math.floor);let k=T-sum(r);z.map((x,i)=>[x-r[i],i]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]).slice(0,k).forEach(([,i])=>r[i]++);return r}
// ドント方式。得票が bar に届かない党には配らない。議席の合計は必ず n になる
function dhondt(v,n,bar=0){const T=sum(v)||1,ok=v.map(x=>x/T>=bar),any=ok.some(Boolean),s=v.map(()=>0);
 // 先に、割る数を1つ決めてまとめて配り、残りだけを1議席ずつ配る(議席が多くても速い)
 const w=v.map((x,i)=>!any||ok[i]?Math.max(0,x):0),W=sum(w)||1;if(!sum(w))w[0]=1;w.forEach((x,i)=>s[i]=Math.max(0,Math.floor(x/W*n)));
 for(let k=n-sum(s);k>0;k--){let b=0;for(let i=1;i<w.length;i++)if(w[i]/(s[i]+1)>w[b]/(s[b]+1))b=i;s[b]++}return s}
// 方針の近さ。0(正反対)〜1(同じ)
const near=(a,b)=>{let d=0,m=0;for(let i=0;i<a.length;i++){d+=(a[i]-b[i])**2;m+=a[i]**2+b[i]**2}return m?cl(1-Math.sqrt(d/(m*2)),0,1):1};
// 正規分布に近いゆらぎ
const bell=r=>r()+r()+r()-1.5;
// 得票。P=[{c:支持率, k:票の伸びやすさ}]
const poll=(P,r,noise)=>permil(P.map(p=>Math.max(.01,p.c)*p.k*Math.exp(bell(r)*noise*2)));
// 大統領選挙。過半数がなければ上位2人の決選投票。敗れた候補の票は、方針の近い方へ多く流れる。{v:1回目の得票, w:当選した党, r:決選投票の得票(なければ null)}
function president(v,V,r){const o=v.map((x,i)=>i).sort((a,b)=>v[b]-v[a]);if(v[o[0]]>500||o.length<2)return{v,w:o[0],r:null};const[a,b]=o;let x=v[a],y=v[b];
 for(const i of o.slice(2)){const p=near(V[i],V[a])**2+.05,q=near(V[i],V[b])**2+.05,s=cl(p/(p+q)+bell(r)*.12,.1,.9);x+=v[i]*s;y+=v[i]*(1-s)}
 const z=permil([x,y]);return{v,w:z[0]>=z[1]?a:b,r:{a,b,v:z}}}
// 政権づくり。s:議席 V:各党の方針 lim:連立を組める近さの下限。lead:政権の中心になれる党(なければ全部)。
// {g:与党(先頭が首相の党), t:single 単独 / coal 連立 / mino 少数 / fail まとまらず, k:交渉したが加わらなかった党, n:交渉した党の数}
// 議席の多い順に3党まで、過半数を目指して近い党から誘う。だれもまとめられなければ、第1党の少数政権か、不成立。繰り返しは3回までなので必ず終わる
function cabinet(s,V,r,lim,{force=false,first=-1,lead=null}={}){const T=sum(s),maj=Math.floor(T/2)+1,o=s.map((x,i)=>i).filter(i=>s[i]>0).sort((a,b)=>s[b]-s[a]||(b===first)-(a===first)||a-b),no=[],H=lead&&o.some(i=>lead.includes(i))?o.filter(i=>lead.includes(i)):o;if(!o.length)return{g:[],t:'fail',k:no,n:0};
 if(s[H[0]]>=maj)return{g:[H[0]],t:'single',k:no,n:0};let n=0;
 for(const h of H.slice(0,3)){if(s[h]<T*.12)break;let g=[h],q=s[h];
  for(const i of o.filter(i=>i!==h).map(i=>[i,near(V[h],V[i])*(.85+r()*.3)+Math.min(.12,s[i]/T*.3)]).sort((a,b)=>b[1]-a[1])){if(q>=maj)break;n++;
   // 近いほど応じやすい。すでに加わった党とも、かけ離れていてはいけない
   const ok=i[1]>=lim&&Math.min(...g.map(j=>near(V[j],V[i[0]])))>=lim*.55&&r()<.2+i[1]*.95;if(ok){g.push(i[0]);q+=s[i[0]]}else if(h===H[0])no.push(i[0])}
  if(q>=maj){for(const i of g.slice().sort((a,b)=>s[a]-s[b]))if(q-s[i]>=maj){g=g.filter(j=>j!==i);q-=s[i]} // 過半数に要らない党は加えない
   return{g:g.sort((a,b)=>H.includes(b)-H.includes(a)||s[b]-s[a]||(b===h)-(a===h)),t:'coal',k:no.filter(i=>!g.includes(i)),n}}}
 return force||s[H[0]]>T*.36&&r()<.7?{g:[H[0]],t:'mino',k:no,n}:{g:[],t:'fail',k:no,n}}
WU.EL={sum,permil,dhondt,near,poll,president,cabinet,bell};
})(globalThis);
