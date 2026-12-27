// 人口ピラミッドと推移のグラフ。値から HTML を作るだけで、押したときの動きは ui.js が受け持つ
(function(G){'use strict';const WU=G.WU=G.WU||{};
const AGES=Array.from({length:18},(_,k)=>k<17?`${k*5}〜${k*5+4}`:'85〜'),man=x=>WU.man(x),sum=a=>a.reduce((x,y)=>x+y,0);
// 目盛りの上限を、1・2・2.5・5の倍数に切り上げる
const nice=x=>{if(!(x>0))return 1;const p=10**Math.floor(Math.log10(x));return[1,1.5,2,2.5,3,4,5,6,8,10].find(k=>k*p>=x*.999)*p};
const pct=x=>(x*100).toFixed(x<.1?1:0).replace(/\.0$/,'')+'%';
/* ---- 人口ピラミッド ---- */
// s:WU.demoStat の値 o:{mil:軍と戦死者も重ねるか,rate:割合で出すか,w:負傷兵の割合(兵のうち),law:[下,上] 徴兵対象年齢,sel:選んでいる段,about:軍の人数が推定か}
// 左が男性、右が女性。左右は同じ目盛り。帯の並びは、中央から民間人・現役・負傷・戦死(生きていれば今その年齢の人)
function pyramid(s,o){const w=o.w||0,civ=s.five,mil=s.milFive,dead=s.deadFive,T=o.mil?s.pop:s.civ,man5=k=>civ.M[k]+(o.mil?mil[k]+dead[k]:0),top=nice(Math.max(...AGES.map((_,k)=>Math.max(man5(k),civ.F[k])))/(o.rate?T/100:1)),full=top*(o.rate?T/100:1),W=x=>(x/full*100).toFixed(2)+'%',tick=x=>x?o.rate?+x.toFixed(2)+'%':man(x):'0';
 const seg=(c,x)=>x>full*.0005?`<i class="${c}" style="width:${W(x)}"></i>`:'',row=k=>`<div class="pyr${k===o.sel?' on':''}"><div class="pm">${seg('c',civ.M[k])}${o.mil?seg('a',mil[k]*(1-w))+seg('w',mil[k]*w)+seg('d',dead[k]):''}</div><span>${AGES[k]}</span><div class="pf">${seg('c',civ.F[k])}</div></div>`;
 const y=a=>((90-Math.min(90,a))/90*100).toFixed(2)+'%',band=o.law?`<div class="pband" style="top:${y(o.law[1]+1)};bottom:${(100-parseFloat(y(o.law[0]))).toFixed(2)}%"></div>`:'';
 const key=[['c','民間人'],...(o.mil?[['a','現役の兵'],...(w>0?[['w','負傷・捕虜']]:[]),...(sum(dead)>=1?[['d','戦死した世代']]:[])]:[]),...(o.law?[['l','徴兵対象年齢']]:[])];
 return`<div class="pyh"><b>男性 ${man(o.mil?s.M:s.M-s.mil)}</b><b>女性 ${man(s.F)}</b></div><div class="py" data-py tabindex="0" role="slider" aria-label="年齢の段を選ぶ" aria-valuemin="0" aria-valuemax="17" aria-valuenow="${o.sel}" aria-valuetext="${AGES[o.sel]}歳">${band}${AGES.map((_,k)=>row(17-k)).join('')}</div><div class="pax"><span>${tick(top)}</span><span>${tick(top/2)}</span><span>0</span><i></i><span>0</span><span>${tick(top/2)}</span><span>${tick(top)}</span></div><div class="pkey">${key.map(([c,t])=>`<span><i class="${c}"></i>${t}</span>`).join('')}</div><div class="pyx" aria-live="polite">${pick(s,o)}</div>`}
// 選んだ段の正確な人数
function pick(s,o){const k=o.sel,w=o.w||0,f=x=>Math.round(x).toLocaleString('ja-JP')+'人',about=x=>o.about?`約${man(rough(x))}人`:f(x),M=s.five.M[k]+(o.mil?s.milFive[k]:0),F=s.five.F[k],T=o.mil?s.pop:s.civ,m=s.milFive[k];
 return`<strong>${AGES[k].replace(/〜$/,'')}歳${k===17?'以上':''}</strong><div class="kv"><span>男性</span><b>${f(M)}(${pct(M/T)})</b></div>${o.mil&&m>=1?`<div class="kv sub"><span>うち兵</span><b>${about(m)}${w>0&&m*w>=1&&!o.about?`(負傷・捕虜 ${f(m*w)})`:''}</b></div>`:''}${o.mil&&s.deadFive[k]>=1?`<div class="kv sub"><span>戦死して失われた人</span><b>${about(s.deadFive[k])}</b></div>`:''}<div class="kv"><span>女性</span><b>${f(F)}(${pct(F/T)})</b></div>`}
// 見えない国の軍の人数は、上1桁に丸めて推定として出す
const rough=x=>{if(!(x>=1))return 0;const p=10**Math.floor(Math.log10(x));return Math.round(x/p)*p};
/* ---- 推移の折れ線 ---- */
// 記録 [月,総人口,男性,女性,出生,自然死亡,戦死,徴兵可能,高齢化率×1000] から、見たいものを1つ(か、同じ単位の2つ)選んで描く。flow:1年の合計なので、始まりの行と今年の途中は使わない
const LINES={pop:{n:'総人口',c:[[1,'']]},sex:{n:'男女',c:[[2,'男性'],[3,'女性']]},birth:{n:'出生と死亡',c:[[4,'出生'],[5,'自然死亡']],flow:1},dead:{n:'戦死',c:[[6,'']],flow:1},mp:{n:'徴兵可能',c:[[7,'']]},old:{n:'高齢化率',c:[[8,'']],rate:1}};
const yearOf=t=>2027+t/12;
function line(rows,key,sel){const L=LINES[key],R=L.flow?rows.filter((r,i)=>i&&r[0]%12===0):rows;if(R.length<2)return{h:`<p class="lab">まだ記録が足りない。1年たつごとに、ここへ線が伸びる。</p>`,n:0};
 const W=330,H=150,l=4,b=22,t=8,V=R.flatMap(r=>L.c.map(([j])=>r[j])),hi=nice(Math.max(...V,1)),lo=['pop','sex'].includes(key)&&Math.min(...V)>hi*.4?(q=>Math.max(0,Math.floor(Math.min(...V)*.98/q)*q))(hi/10):0,t0=R[0][0],t1=R[R.length-1][0],X=r=>l+(r[0]-t0)/(t1-t0||1)*(W-2*l-6)+3,Y=v=>t+(1-(v-lo)/(hi-lo||1))*(H-t-b),f=v=>L.rate?(v/10).toFixed(1).replace(/\.0$/,'')+'%':man(v),k=sel===undefined||sel<0||sel>=R.length?R.length-1:sel,yy=r=>Math.floor(yearOf(r[0])-(L.flow?1:0)); // flow は、1月に書いた行が前の年の分
 const h=`<div class="ln2" data-ln data-n="${R.length}" tabindex="0" role="slider" aria-label="年を選ぶ" aria-valuemin="0" aria-valuemax="${R.length-1}" aria-valuenow="${k}" aria-valuetext="${yy(R[k])}年"><div class="lny"><span>${f(hi)}</span><span>${f(lo+(hi-lo)/2)}</span><span>${f(lo)}</span></div><svg viewBox="0 0 ${W} ${H-b+4}" preserveAspectRatio="none" aria-hidden="true">${[hi,lo+(hi-lo)/2,lo].map(v=>`<path class="g" d="M0 ${Y(v).toFixed(1)}H${W}"/>`).join('')}<path class="s" d="M${X(R[k]).toFixed(1)} ${t}V${H-b}"/>${L.c.map(([j],n)=>`<path class="l${n}" d="M${R.map(r=>`${X(r).toFixed(1)} ${Y(r[j]).toFixed(1)}`).join('L')}"/>`).join('')}</svg>${L.c.map(([j],n)=>`<i class="dt l${n}" style="left:${(X(R[k])/W*100).toFixed(2)}%;top:${(Y(R[k][j])/(H-b+4)*100).toFixed(2)}%"></i>`).join('')}</div><div class="lnx"><span>${yy(R[0])}年</span><span>${yy(R[R.length-1])}年</span></div>
 <div class="pyx" aria-live="polite"><strong>${yy(R[k])}年${L.flow?'の1年間':Number.isInteger(yearOf(R[k][0]))?'1月':`${R[k][0]%12+1}月`}</strong>${L.c.map(([j,x],n)=>`<div class="kv"><span>${L.c.length>1?`<i class="lk l${n}"></i>`:''}${x||L.n}</span><b>${L.rate?f(R[k][j]):Math.round(R[k][j]).toLocaleString('ja-JP')+'人'}</b></div>`).join('')}</div>${lo?'<p class="lab">縦の目盛りは0から始まっていない。変わり方を見やすくしている。</p>':''}`;
 return{h,n:R.length}}
// 記録の表。新しい順
const table=rows=>`<div class="tw"><table class="toll"><thead><tr><th scope="col">年</th><th>総人口</th><th>出生</th><th>自然死亡</th><th>戦死</th></tr></thead><tbody>${rows.filter((r,i)=>i&&r[0]%12===0).reverse().slice(0,15).map(r=>`<tr><th scope="row">${yearOf(r[0])-1}</th><td>${man(r[1])}</td><td>${man(r[4])}</td><td>${man(r[5])}</td><td>${man(r[6])}</td></tr>`).join('')}</tbody></table></div>`;
WU.dv={AGES,pyramid,line,table,LINES,rough,pct};
})(globalThis);
