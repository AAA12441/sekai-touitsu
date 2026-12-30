// 年齢別・男女別の人口と、兵士の年齢構成。国や戦争のルールは engine.js にあり、ここは人数の出し入れと、出生・死亡・加齢だけを受け持つ
// 1人ずつではなく、同じ年に生まれた人をまとめた人数(端数もある)で数える。
// S.dm={M,F:地域ごとの民間の男性・女性,mil:{国:兵(現役・負傷・捕虜)の人数},dead:{国:戦死者のうち、戦死しなければ今も生きていたはずの人数}}
// 並びは1歳きざみの AG 個。月が進むと f(その年の何か月目か÷12)が増え、j 番目は j-1+f 歳から j+f 歳まで(0番目は今年生まれた 0〜f 歳、最後は100歳以上)。1月に1つずらす
// こうすると、毎月すこしずつ歳を取り、5年ごとに一斉に動くことも、年を追って世代がぼやけることもない
(function(G){'use strict';const WU=G.WU=G.WU||{},{LAW,AGEL,AGEB,DEMOC:C,NAT}=WU,RG=WU.MAP.reg,CODES=Object.keys(NAT),AG=102,NR=RG.length;
const S=()=>WU.S,sum=a=>{let t=0;for(let j=0;j<a.length;j++)t+=a[j];return t},vec=()=>new Float64Array(AG),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/* ---- 年齢ごとの値 ---- */
// 平均寿命 e の生命表。m:1か月の死亡の強さ l:生まれた人のうち、その歳まで生きる割合。乳児の死亡、年齢によらない死亡、老化の3つを足した式で、平均寿命が合うように強さを決める
// k によらない分は先に計算しておく(国ごとに50回ずつ試すので重い)。掛ける順番は変えない(端数まで同じにするため)
const LT={},L0=Array.from({length:102},(_,x)=>x?.0012*Math.exp(-.35*x):.0035),L1=Array.from({length:102},(_,x)=>Math.exp(.1035*(x+.5)));
function lifeTable(e){const key=e.toFixed(1);if(LT[key])return LT[key];const at=(k,m,l)=>{const a=k**2.6,b=.00025*k**1.8,c=1.55e-5*k**.75;let t=0,p=1;for(let x=0;x<=101;x++){const y=Math.min(.8,L0[x]*a+b+c*L1[x]),q=p*Math.exp(-y);if(m){m.push(y/12);l.push(q)}t+=(p+q)/2;p=q}return{m,l,t}};
 let lo=.02,hi=30;for(let i=0;i<50;i++){const k=Math.sqrt(lo*hi);if(at(k).t>e)lo=k;else hi=k}return LT[key]=at(Math.sqrt(lo*hi),[],[1])}
// 15〜49歳の女性の、年齢ごとの産みやすさ。合計が1
const FERT=(()=>{const a=Array.from({length:102},(_,x)=>x<15||x>49?0:Math.exp(-(((x-28.5)/6.6)**2)/2)),t=sum(a);return a.map(x=>x/t)})();
const band=x=>x<18?null:AGEB.reduce((p,b)=>b.from<=x?b:p,AGEB[0]),byAge=f=>Array.from({length:102},(_,x)=>f(x)),inAge=(k,x)=>x>=AGEL[k].lo&&x<=AGEL[k].hi;
const EFF=byAge(x=>x<18?1:x>65?.6:band(x).eff);
// 年齢ごとの値 V を、いまの月の並びに直す。key を渡すと覚えておく
const frac=()=>(S().t%12)/12,VC=Array.from({length:12},()=>new Map());
function at(key,V){const m=VC[S().t%12];let a=m.get(key);if(a)return a;const f=frac();a=vec();if(typeof V==='function')V=byAge(V);a[0]=V[0];for(let j=1;j<AG;j++)a[j]=(1-f)*V[j-1]+f*V[Math.min(101,j)];m.set(key,a);return a}
const between=(lo,hi)=>at(`n${lo}-${hi}`,x=>x>=lo&&x<hi?1:0),inLaw=k=>at('w'+k,x=>inAge(k,x)?1:0),fitLaw=k=>at('f'+k,x=>inAge(k,x)?band(x).fit:0),pref=()=>at('p',x=>x<18?0:band(x).p),dot=(a,b,o=0)=>{let t=0;for(let j=0;j<AG;j++)t+=a[o+j]*b[j];return t};
// 徴兵の記録がない兵(始めからいる兵、反乱軍)の年齢の散らばり。18〜34歳で、若いほど多い
const YOUNG=()=>at('y',x=>x>=18&&x<35?1-(x-18)*.035:0);
/* ---- 国ごとの始めの人口 ---- */
// 5歳きざみの割合を、合計を保ったまま1歳きざみに分ける
function ones(P){let a=vec();const fit=()=>{for(let j=0;j<18;j++){const lo=j*5,hi=j<17?lo+5:101;let s=0;for(let x=lo;x<hi;x++)s+=a[x];for(let x=lo;x<hi;x++)a[x]=s?a[x]*P[j]/s:P[j]/(hi-lo)}};for(let x=0;x<=100;x++)a[x]=x<85?P[Math.floor(x/5)]/5:Math.exp(-.2*(x-85));fit();
 for(let k=0;k<12;k++){const b=a.slice();for(let x=1;x<100;x++)b[x]=(a[x-1]+2*a[x]+a[x+1])/4;a=b;fit()}return a}
const TFR=(n,t)=>{const f=WU.DEMO0[n].f,{to,years}=C.tfr,z=f>to?to:(f+to)/2;return z+(f-z)*Math.exp(-t/12/years)};
// 国 n の、t か月たった時点の年齢構成(合計1)。始めの構成を、出生と死亡だけで1年ずつ進めて求める。古い保存データの補いにも使う
const shapes=new Map();function shape(n,t=0){const y=Math.floor(t/12),k=n+y;if(shapes.has(k))return shapes.get(k);const D=WU.DEMO0[n],lm=lifeTable(D.em),lf=lifeTable(D.ef);let M=ones(D.M),F=ones(D.F);
 for(let q=0;q<y;q++){let b=0;for(let x=15;x<50;x++)b+=F[x]*FERT[x];b*=TFR(n,q*12);const go=(A,L)=>{const z=vec();for(let x=0;x<=100;x++)z[Math.min(100,x+1)]+=A[x]*Math.exp(-12*L.m[x]);return z};M=go(M,lm);F=go(F,lf);M[0]=b*.512;F[0]=b*.488}
 // 1月の並び(j 番目が j-1 歳)に直してから、合計を1にする
 const T=sum(M)+sum(F),put=A=>{const z=vec();for(let x=0;x<=100;x++)z[x+1]=A[x]/T;return z},o={M:put(M),F:put(F)};shapes.set(k,o);return o}
// 65歳以上の割合の、始めの値
const old0={},base65=n=>old0[n]??=(()=>{const s=WU.DEMO0[n],t=sum(s.M)+sum(s.F);return(sum(s.M.slice(13))+sum(s.F.slice(13)))/t})();
// 標準徴兵の年齢の、兵役に適した男性が人口に占める割合の、始めの値。徴兵制度の割合 m は、これが FIT0 の国に合わせてあるので、ほかの国は cal 倍して、始めに集められる人数をそろえる(全員を超えないので、総動員では差が出る)
const FIT0=.122,cal0={},cal=n=>cal0[n]??=(()=>{const z=ones(WU.DEMO0[n].M),t=sum(WU.DEMO0[n].M)+sum(WU.DEMO0[n].F);let c=0;for(let x=18;x<=35;x++)c+=z[x]*band(x).fit;return clamp(FIT0*t/c,.8,1.7)})();
/* ---- 保存の形 ---- */
// JSON にするときは、文字1つに14ビットを入れた短い文字列にする。ふつうの漢字の範囲だけを使うので、どこへ写しても壊れない
// g:もとの国ごとの平均の年齢構成 r:地域ごとの、平均との比(対数で STEP きざみ)の変わり目 n:兵と戦死者の割合。合計は T に書く
// きざみの丸めで人数がずれないように、読むときは地域の人口(S.R の pop)と T に合わせる。書いたときも手元の値を同じ形に直すので、保存して再開しても、そのまま続けたときと同じになる
// 月が進むと全部を書き直し、徴兵などで変わっただけなら、変わった地域だけを書き直す
const STEP=.004,HS=Math.exp(STEP/2),BASE=0x4E00,CH=a=>String.fromCharCode.apply(null,a);
const lg=x=>x>1.2e-7?clamp(Math.round((Math.log(x)+16)*1000)+1,1,16383):0,un=c=>c?Math.exp((c-1)/1000-16):0;
const byG=(()=>{const o={};RG.forEach((r,i)=>(o[r.g]=o[r.g]||[]).push(i));return o})(),GS=Object.keys(byG);
class Demo{constructor(){this.M=new Float64Array(NR*AG);this.F=new Float64Array(NR*AG);this.tot=new Float64Array(NR);this.mil={};this.dead={};for(const n of CODES){this.mil[n]=vec();this.dead[n]=vec()}this.all=true;this.men=true;this.ch=new Set();this.refs={};this.seg=[];this.str=null}
 // i:変わった地域。省くと兵の記録だけ、-1 なら全部
 touch(i){this.men=true;if(i===-1)this.all=true;else if(i!==undefined&&!this.all)this.ch.add(i);AC.clear()}
 toJSON(){for(let i=0;i<NR;i++)check(i,this);if(!this.str||this.all||this.men||this.ch.size){const T={},L=this.all?RG.map((_,i)=>i):[...this.ch],g=this.all?this.putRefs():this.str.g;for(const i of L){this.seg[i]=this.putReg(i);this.getReg(i,this.seg[i],0)}const n=this.putMen(T);this.getMen(n,T);this.str={v:1,g,r:this.seg.join(''),n,T};this.all=this.men=false;this.ch.clear();AC.clear()}return this.str}
 putRefs(){let s='';for(const g of GS){const a=new Float64Array(AG*2),r=this.refs[g]=new Float64Array(AG*2),o=[];let t=0;for(const i of byG[g]){t+=this.tot[i];for(let j=0,k=i*AG;j<AG;j++,k++){a[j]+=this.M[k];a[AG+j]+=this.F[k]}}for(let j=0;j<AG*2;j++){const c=t?lg(a[j]/t):0;o.push(BASE+c);r[j]=un(c)}s+=CH(o)}return s}
 // 1文字は、変わらない数が続く長さ(4096未満)、小さな変化2つ(8192未満)、大きな変化1つのどれか。-4096 は0人
 putReg(i){const ref=this.refs[RG[i].g],t=this.tot[i],o=[];let q=0,lo=1/HS,hi=HS,run=0,held=null;const flush=()=>{if(held!==null){o.push(BASE+12288+held);held=null}if(run){o.push(BASE+run-1);run=0}};
  for(let j=0;j<AG*2;j++){const f=ref[j];if(!f)continue;const v=j<AG?this.M[i*AG+j]:this.F[i*AG+j-AG],x=t?v/(t*f):0;if(!(x>0)){flush();o.push(BASE+8192);continue}
   if(x>lo&&x<hi){if(held!==null){o.push(BASE+4096+(held+32)*64+32);held=null}else run++;continue}
   const d=clamp(Math.round(Math.log(x)/STEP)-q,-4095,4095);q+=d;const e=Math.exp(q*STEP);lo=e/HS;hi=e*HS;if(run)flush();if(d>31||d<-31){flush();o.push(BASE+12288+d)}else if(held===null)held=d;else{o.push(BASE+4096+(held+32)*64+d+32);held=null}}
  flush();return CH(o)}
 // 文字列 s の p 文字目から地域 i を読み、次の位置を返す
 getReg(i,s,p){const ref=this.refs[RG[i].g];let run=0,held=null,q=0,t=0,e=1;for(let j=0;j<AG*2;j++){let v=0;if(ref[j]){let x=0;if(run)run--;else if(held!==null){x=held;held=null}else{const c=s.charCodeAt(p++)-BASE;if(!(c>=0&&c<16384))throw Error('人口の記録を読めません');if(c<4096)run=c;else if(c<8192){held=(c-4096)%64-32;x=(c-4096>>6)-32}else x=c-12288}
    if(x!==-4096){if(x){q+=x;e=Math.exp(q*STEP)}v=ref[j]*e}}if(j<AG)this.M[i*AG+j]=v;else this.F[i*AG+j-AG]=v;t+=v}
  const w=Math.max(0,S0(this).R[i].pop*1e6)||0,k=t>0?w/t:0;for(let j=i*AG;j<(i+1)*AG;j++){this.M[j]*=k;this.F[j]*=k}this.tot[i]=w;return p}
 putMen(T){const n=[];for(const c of CODES){const L=[this.mil[c],this.dead[c]].map(a=>{const t=sum(a);if(!(t>1e-3))return 0;let z=0;const end=()=>{if(z)n.push(BASE,BASE+z);z=0};for(let j=0;j<AG;j++){const k=lg(a[j]/t);if(k){end();n.push(BASE+k)}else z++}end();return+t.toFixed(3)});if(L[0]||L[1])T[c]=L}let s='';for(let i=0;i<n.length;i+=8192)s+=CH(n.slice(i,i+8192));return s}
 getMen(s,T){let p=0;for(const c of CODES)[this.mil,this.dead].forEach((A,h)=>{const t=(T[c]||[0,0])[h],a=A[c]=vec();if(!t)return;for(let j=0;j<AG;){const k=s.charCodeAt(p++)-BASE;if(!k)j+=s.charCodeAt(p++)-BASE;else a[j++]=un(k)}const z=t/sum(a);for(let j=0;j<AG;j++)a[j]*=z})}
 read(d){let p=0;for(const g of GS){const r=this.refs[g]=new Float64Array(AG*2);for(let j=0;j<AG*2;j++)r[j]=un(d.g.charCodeAt(p++)-BASE)}p=0;for(let i=0;i<NR;i++){const q=this.getReg(i,d.r,p);this.seg[i]=d.r.slice(p,q);p=q}this.getMen(d.n,d.T);this.str=d;this.all=this.men=false;this.ch.clear();AC.clear()}}
// 読み込みの途中では WU.S がまだ前のゲームなので、読む相手の状態を渡しておく
const home=new WeakMap(),S0=D=>home.get(D)||S();
/* ---- 人数の出し入れ ---- */
const AC=new Map(),dm=()=>S().dm;
// 地域 i の年齢別の合計を、地域の人口に合わせる。ほかで人口だけが書き換えられていたら、同じ割合で伸び縮みさせる
function check(i,D=dm()){const p=Math.max(0,S0(D).R[i].pop*1e6)||0,t=D.tot[i];if(Math.abs(p-t)<=1e-3+p*1e-9)return;if(t>0){const k=p/t;for(let j=i*AG;j<(i+1)*AG;j++){D.M[j]*=k;D.F[j]*=k}}else{const s=shape(RG[i].g,S0(D).t);for(let j=0;j<AG;j++){D.M[i*AG+j]=s.M[j]*p;D.F[i*AG+j]=s.F[j]*p}}D.tot[i]=p;D.touch(i)}
const move=(i,c)=>{const D=dm();D.tot[i]+=c;S().R[i].pop=D.tot[i]/1e6;D.touch(i)};
// 男性 c 人を、重み w(年齢ごとの割合)に従って地域 i の民間人から抜く。実際に抜けた人数を、年齢の並びで返す。w が1の年齢でも、いる人数より多くは抜かない
function pull(i,c,w,p){check(i);const D=dm(),o=i*AG,a=vec(),out=vec();let T=0;for(let j=0;j<AG;j++)T+=a[j]=D.M[o+j]*w[j];c=Math.min(c,T);if(!(c>0))return out;
 let lo=0,hi=1,f=k=>{let t=0;for(let j=0;j<AG;j++)t+=a[j]*Math.min(1,k*p[j]);return t};while(f(hi)<c&&hi<1e6)hi*=2;for(let k=0;k<40;k++){const m=(lo+hi)/2;if(f(m)<c)lo=m;else hi=m}
 let t=0;for(let j=0;j<AG;j++)t+=out[j]=a[j]*Math.min(1,hi*p[j]);const z=c/t;for(let j=0;j<AG;j++){out[j]=Math.min(D.M[o+j],out[j]*z);D.M[o+j]-=out[j]}const g=sum(out);move(i,-g);return out}
// 年齢の並び v の男性を、地域 i の民間人に k 倍して加える
function push(i,v,k=1){check(i);const D=dm(),o=i*AG;let t=0;for(let j=0;j<AG;j++){const x=v[j]*k;D.M[o+j]+=x;t+=x}move(i,t)}
const mix=(a,b,k=1)=>{for(let j=0;j<AG;j++)a[j]=Math.max(0,a[j]+b[j]*k)};
const scaled=(v,c)=>{const t=sum(v),o=vec();if(t>0)for(let j=0;j<AG;j++)o[j]=v[j]*c/t;return o};
// 国 n の兵 c 人分を、いまの年齢構成のまま兵の数から外して返す。記録より多ければ、足りない分は若い兵とみなす
function take(n,c){const A=dm().mil[n],T=sum(A),k=Math.min(c,T),v=T>0?scaled(A,k):vec();mix(A,v,-1);if(c>k)mix(v,scaled(YOUNG(),c-k));dm().touch();return v}
// 徴兵。対象年齢の民間の男性から c 人を兵にし、集まった人数を返す
function enlist(n,i,c,k){const v=pull(i,c,fitLaw(k),pref());mix(dm().mil[n],v);dm().touch();return sum(v)}
// 年齢の記録がない男性が民間から離れる(反乱軍)・戻る。18〜49歳から
const ADULT=()=>between(18,50);
const leave=(i,c)=>sum(pull(i,c,ADULT(),pref()));
function back(i,c){check(i);const D=dm(),a=vec(),w=ADULT();for(let j=0;j<AG;j++)a[j]=D.M[i*AG+j]*w[j];push(i,scaled(sum(a)>1?a:YOUNG(),c))}
// 反乱軍だった c 人が国 n の兵になる
const join=(n,c)=>{mix(dm().mil[n],scaled(YOUNG(),c));dm().touch()};
const fall=(n,c)=>{if(c>0)mix(dm().dead[n],take(n,c))};
// 国 b の兵と記録を a に引き継ぐ(併合)
function merge(a,b){const D=dm();for(const A of[D.mil,D.dead]){mix(A[a],A[b]);A[b]=vec()}D.touch()}
/* ---- 集計 ---- */
// 国 n の領土の民間人の、年齢別の合計。変わるまで覚えておく
function total(n){let a=AC.get(n);if(a)return a;const D=dm(),L=WU.regs(n);for(const i of L)check(i);a=AC.get(n);if(a)return a;a={M:vec(),F:vec()};for(const i of L){const o=i*AG;for(let j=0;j<AG;j++){a.M[j]+=D.M[o+j];a.F[j]+=D.F[o+j]}}AC.set(n,a);return a}
const one=i=>{check(i);const D=dm();return{M:D.M.slice(i*AG,i*AG+AG),F:D.F.slice(i*AG,i*AG+AG)}};
// 5歳きざみの18区分に直す
const five=a=>Array.from({length:18},(_,k)=>dot(a,between(k*5,k<17?k*5+5:200)));
const fitMen=(i,k)=>{check(i);return dot(dm().M,fitLaw(k),i*AG)},lawMen=(i,k)=>{check(i);return dot(dm().M,inLaw(k),i*AG)};
// 国 n が集めた人(兵と戦死者)のうち、対象年齢 k にいる割合 [人数,適した人の割合をかけた人数]。だれもいなければ、若い兵とみなす
function served(n,k){const D=dm();let a=vec();mix(a,D.mil[n]);mix(a,D.dead[n]);let t=sum(a);if(!(t>0)){a=YOUNG();t=sum(a)}return[dot(a,inLaw(k))/t,dot(a,fitLaw(k))/t]}
const eff=n=>{const A=dm().mil[n],t=sum(A);return t>0?dot(A,at('e',EFF))/t:1};
/* ---- 毎月の動き ---- */
let MO=null; // {t,s:{国:[男性,女性の1か月生き残る割合]},f:{国:出生率}}
function month(){const t=S().t;if(MO&&MO.t===t&&MO.s0===S())return MO;MO={t,s0:S(),s:{},f:{}};for(const g of CODES){const D=WU.DEMO0[g];MO.s[g]=[D.em,D.ef].map(e=>{const m=at('d'+e.toFixed(1),lifeTable(e).m);return Float64Array.from(m,x=>Math.exp(-x))});MO.f[g]=TFR(g,t)}return MO}
// 1月に、並びを1つずらす
function shift(){const D=dm(),go=(A,o)=>{A[o+AG-1]+=A[o+AG-2];A.copyWithin(o+1,o,o+AG-2);A[o]=0};for(let i=0;i<NR;i++){go(D.M,i*AG);go(D.F,i*AG)}for(const n of CODES){go(D.mil[n],0);go(D.dead[n],0)}D.touch(-1)}
// 1か月に生まれる人数。b:もとの出生率で生まれる数 d:自然死亡 p:人口 lv:住宅の回数 mul:国の事情による倍率
// 住宅が1回でもあれば、まず亡くなる人の分まで出生が増え、そのうえで人口に対する割合で増える。出産年齢の女性の数だけで決めると、高齢化で死亡が増え女性が減るうちに効き目が消え、住宅をいくら重ねても人口が減っていくため
const born=(b,d,p,lv,mul)=>(b+Math.min(1,lv)*Math.max(0,d-b)+p*C.home*Math.sqrt(lv)/12)*mul;
// 地域 i の1か月分の自然死亡と出生。lv:住宅の回数。[出生,死亡] を返す
function live(i,mul,lv){check(i);const D=dm(),o=i*AG,X=month(),g=RG[i].g,[sm,sf]=X.s[g],w=at('b',FERT);let d=0,b=0;for(let j=0;j<AG;j++){b+=D.F[o+j]*w[j];const m=D.M[o+j],f=D.F[o+j],a=m*sm[j],c=f*sf[j];d+=m-a+f-c;D.M[o+j]=a;D.F[o+j]=c}
 b=born(b*X.f[g]/12,d,D.tot[i],lv,mul);const k=S().t%12?0:1;D.M[o+k]+=b*.512;D.F[o+k]+=b*.488;D.all=true;move(i,b-d);return[b,d]}
// 戦死者のうち、寿命を迎えていたはずの人を記録から外す。兵と戦死者の合計が何倍になったかを返す
function fade(n){const D=dm(),A=D.dead[n],m=sum(D.mil[n]),t=sum(A);if(!(t>0))return 1;const s=month().s[n][0];for(let j=0;j<AG;j++)A[j]*=s[j];return(m+sum(A))/(m+t)}
/* ---- 始まりと読み込み ---- */
// 人口と兵の数から、年齢別の人口を作る。民間人は地域の人口、兵は men(国) に合わせる。集めた人数だけ、若い男性を少なくしておく
function build(s,men){const D=new Demo();home.set(D,s);s.dm=D;for(let i=0;i<NR;i++){const r=s.R[i],p=r.pop*1e6,z=shape(RG[i].g,s.t),w=dot(z.M,fitLaw2(s,1)),out=Math.min((r.dr||0)+(r.od||0),.7*p*w/(1-.7*w)),y=scaled(maskY(s,z.M),out),a=D.M,o=i*AG;let t=0;
  for(let j=0;j<AG;j++){a[o+j]=Math.max(0,z.M[j]*(p+out)-y[j]);D.F[o+j]=z.F[j]*(p+out);t+=a[o+j]+D.F[o+j]}const k=t?p/t:0;for(let j=0;j<AG;j++){a[o+j]*=k;D.F[o+j]*=k}D.tot[i]=p}
 for(const n of CODES){D.mil[n]=scaled(young(s),men(n));const kd=(s.N[n]||{}).kd||0;if(kd>0){const a=scaled(young(s),kd),b=vec(),q=Math.min(20,Math.floor(s.t/24));for(let j=0;j<AG;j++)b[Math.min(AG-1,j+q)]+=a[j];D.dead[n]=b}}D.touch(-1)}
// S がまだ切り替わっていないときに使う、月の並びの重み
const atOf=(s,V)=>{const f=(s.t%12)/12,a=vec();for(let j=1;j<AG;j++)a[j]=(1-f)*V(j-1)+f*V(j);return a},young=s=>atOf(s,x=>x>=18&&x<35?1-(x-18)*.035:0),fitLaw2=(s,k)=>atOf(s,x=>inAge(k,x)?band(x).fit:0),maskY=(s,M)=>{const w=young(s);return Float64Array.from(M,(x,j)=>x*w[j])};
function open(s,men){const d=s.dm;if(d instanceof Demo)return home.set(d,s);if(d&&d.v===1&&typeof d.r==='string'&&typeof d.g==='string'){const D=new Demo();home.set(D,s);D.read(d);s.dm=D;return}build(s,men)}
/* ---- 予測 ---- */
// y 年後に lo〜hi 歳になる男性の人数。戦争・政策・移住の変化は入れない。まだ生まれていない人は、いまの1か月の出生数 b が続くものとする
function ahead(n,y,lo,hi,b=0){const a=vec(),D=dm(),L=lifeTable(WU.DEMO0[n].em);mix(a,total(n).M);mix(a,D.mil[n]);const f=frac();let t=0;
 for(let j=0;j<AG;j++){if(!a[j])continue;const x0=j-1+f+y,in1=Math.max(0,Math.min(hi+1,x0+1)-Math.max(lo,x0));if(in1)t+=a[j]*in1*L.l[clamp(Math.round(x0),0,101)]/Math.max(1e-9,L.l[clamp(Math.round(x0-y),0,101)])}
 const unborn=Math.max(0,Math.min(hi+1,y)-lo);return t+unborn*b*12*.512*L.l[lo]}
WU.DM={AG,NR,lifeTable,FERT,EFF,TFR,shape,base65,cal,build,open,check,enlist,take,push,pull,leave,back,join,fall,merge,scaled,mix,sum,vec,total,one,five,between,fitMen,lawMen,served,eff,month,shift,born,live,fade,ahead,at,dot,byAge,frac,Demo};
})(globalThis);
