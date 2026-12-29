// 「世界経済」の画面:世界概況・経済推移・国別統計・陣営別統計。数は worldStats.js(WU.we)から受け取り、ここは見せるだけ
// ui.js が WU.wev.init(ctx) で部品を渡す。画面 P.weco と、押したときの動きはここで足す
(function(G){'use strict';const WU=G.WU=G.WU||{},E=WU.we,S=()=>WU.S,me=()=>WU.S.me,nm=n=>WU.nm(n);let C=null;
// tab:開いている面 g:グラフの項目 sp:表示期間 at:グラフで選んだ月 k:国の並び b:陣営を比べる項目
const px={tab:'world',g:'eco',sp:60,at:null,k:'eco',b:'eco'};
const ym=t=>`${2027+Math.floor(t/12)}年${t%12+1}月`,num=(v,d)=>v.toLocaleString('ja-JP',{minimumFractionDigits:d,maximumFractionDigits:d});
/* ---- 数の書き方 ---- */
// 人口や兵:84億2,350万
const jp=n=>{n=Math.round(n);if(n<1e4)return n.toLocaleString('ja-JP');if(n<1e6)return num(n/1e4,1).replace(/\.0$/,'')+'万';const m=Math.round(n/1e4),o=Math.floor(m/1e4),r=m%1e4;return o?`${o.toLocaleString('ja-JP')}億${r?r.toLocaleString('ja-JP')+'万':''}`:r.toLocaleString('ja-JP')+'万'};
const ec=v=>num(v,v>=1e4?0:v>=100?1:2),share=x=>num(x,x>0&&x<1?2:1)+'%';
const FM={eco:ec,pop:v=>jp(v)+'人',per:v=>num(v,2),men:v=>jp(v)+'人',mp:v=>jp(v)+'人',young:v=>jp(v)+'人',old:v=>num(v,2)+'%',age:v=>num(v,2)+'歳',cnt:v=>v+'か国',war:v=>v+'か国',dead:v=>jp(v)+'人',share:v=>num(v,2)+'%',mo:v=>num(v,0)};
// 増減の印。x:増減 t:書く文字。増は緑の▲、減は赤の▼、比べられなければ「―」
const ud=(x,t)=>x===null||!Number.isFinite(x)?'<span class="ud">―</span>':x>0?`<span class="ud up">▲${t}</span>`:x<0?`<span class="ud dn">▼${t}</span>`:`<span class="ud">±${t}</span>`;
const pct=x=>x===null?ud(null):ud(x,num(Math.abs(x),Math.abs(x)<100?2:0)+'%');
// 率・年齢・国の数・累計は、割合の割合を出しても読み違えやすいので、差で出す
const DIFF={old:d=>num(d,2)+'<small>ポイント</small>',age:d=>num(d,2)+'歳',cnt:d=>d+'か国',war:d=>d+'か国',dead:d=>jp(d)+'人',share:d=>num(d,2)+'<small>ポイント</small>'};
const gap=(k,a,b)=>{if(a===null||b===null)return ud(null);if(!DIFF[k])return pct(E.rate(a,b));const d=k==='dead'||k==='cnt'||k==='war'?a-b:Math.round((a-b)*100)/100;return ud(d,DIFF[k](Math.abs(d)))};
const since=()=>S().eh.w[0][0]?'記録開始時':'開始時',from=()=>S().eh.w[0][0]?`<p class="lab">この保存データの統計は${ym(S().eh.w[0][0])}から記録している。それより前の数はない。</p>`:'';
const bar=(p,c='',x='')=>`<span class="webar ${c}"><i style="width:${Math.max(0,Math.min(100,p)).toFixed(2)}%"></i>${x}</span>`;
/* ---- 世界概況 ---- */
const MAIN=[['per','economy','1人当たり経済力'],['men','soldier','世界総兵力'],['mp','draft','徴兵可能人口'],['young','pgrow','若年人口'],['old','population','高齢化率'],['age','population','平均年齢'],['cnt','nation','現存国家数'],['war','war','交戦中の国家'],['dead','dead','累計戦死者']];
function moodX(o){const g=E.rate(E.val(o.r,'eco'),E.val(o.y,'eco')),k=E.mood(g),M=E.MOOD;
 return`<div class="mood m${k}"><div><small>世界経済の景況感</small><strong>${k<0?'判定待ち':M[k][1]}</strong></div><p>${k<0?'前年の同じ月の記録がまだない。記録が12か月たまると判定する。':`${M[k][2]}。`}${k<0?'':`<small>世界総経済力は前年同月比 ${pct(g)}</small>`}</p><div class="mg" aria-hidden="true">${M.map((m,i)=>`<i class="${i===k?'on':''}"><span>${m[1]}</span></i>`).reverse().join('')}</div></div>`}
function world(){const o=E.now(),s=S(),V=(r,k)=>E.val(r,k),d=(k,b)=>gap(k,V(o.r,k),V(b,k)),big=(k,g,t)=>`<button class="wbig" data-a="weg" data-v="${k}"><small>${WU.glyph(g)}${t}</small><b>${FM[k](V(o.r,k))}</b><span>${[['前月比',o.m],['前年比',o.y],[since()+'から',o.s]].map(([x,b])=>`<i>${d(k,b)}<em>${x}</em></i>`).join('')}</span></button>`;
 const Z=[['eco','経済力'],['pop','人口'],['men','兵力'],['land','領土']].map(([k,t])=>{const[v,T,r]=E.mine(o.N,k),z=s.eh.s[k],a=T>0?v/T*100:0,b=z&&z[1]>0?z[0]/z[1]*100:null;return{t,a,b,r,q:z&&z[2]}}),top=Math.max(1,...Z.map(z=>Math.max(z.a,z.b||0)))*1.04;
 return`${big('eco','economy','世界総経済力')}${big('pop','population','世界総人口')}${moodX(o)}
 <h3>${WU.mark(me(),1)} ${nm(me())}の世界シェア</h3>${Z.map(z=>`<div class="wsh"><span>${z.t}</span><b>${num(z.a,2)}%</b><em>${z.r?`世界<b>${z.r}</b>位`:'―'}</em>${bar(z.a/top*100,'me',z.b===null?'':`<u style="left:${(z.b/top*100).toFixed(2)}%"></u>`)}<small>${since()} ${z.b===null?'―':`${num(z.b,2)}%${z.q?`・${z.q}位`:''}`}</small>${z.b===null?ud(null):gap('share',z.a,z.b)}</div>`).join('')}<div class="lab">縦の線は${since()}のシェア。領土は地域の数で、面積ではない。</div>
 <h3>主要統計</h3><table class="wtb"><thead><tr><th scope="col">いま</th><th scope="col">前月比</th><th scope="col">前年比</th><th scope="col">${since()}比</th></tr></thead>${MAIN.map(([k,g,t])=>`<tbody><tr><th scope="rowgroup" colspan="4">${WU.glyph(g)}${t}<b>${V(o.r,k)===null?'―':FM[k](V(o.r,k))}</b></th></tr><tr><td></td><td>${d(k,o.m)}</td><td>${d(k,o.y)}</td><td>${d(k,o.s)}</td></tr></tbody>`).join('')}</table>
 <div class="lab">人口は地域に住む人の数で、兵は入らない。1人当たり経済力は、人口1億人あたりの経済力。平均年齢と高齢化率(65歳以上)は、兵も入れて人口の重みで平均した値。若年人口は15歳未満。</div>${from()}`}
/* ---- 経済推移 ---- */
const GR={eco:'総経済力',pop:'総人口',per:'1人当たり',men:'総兵力',dead:'累計戦死者',cnt:'国家数',share:'自国のシェア'},GN={eco:'世界総経済力',pop:'世界総人口',per:'1人当たり経済力',men:'世界総兵力',dead:'世界累計戦死者',cnt:'現存国家数',share:'自国の経済力シェア'},SP=[[12,'過去1年'],[60,'過去5年'],[120,'過去10年'],[0,'全期間']];
const nice=x=>{const p=10**Math.floor(Math.log10(x));return[1,2,2.5,5,10].find(k=>k*p>=x*.999)*p};
// 目盛り。値の幅が狭いときは、0から始めずに変化を見やすくする
function scale(V,k){const a=Math.min(...V),b=Math.max(...V),lo0=k!=='dead'&&a>b*.4?a:0;let st=nice(Math.max((b-lo0)/3,b*1e-3,1e-9));if(k==='cnt')st=Math.max(1,Math.ceil(st));if(k==='pop'||k==='men'||k==='dead')st=Math.max(1,st);const lo=Math.floor(lo0/st+1e-9)*st;let hi=Math.ceil(b/st-1e-9)*st;if(!(hi>lo))hi=lo+st;const T=[];for(let v=lo;v<=hi+st/2;v+=st)T.push(v);return{lo,hi,T}}
const axis=(k,v)=>k==='eco'?num(v,v%1?1:0):k==='cnt'?String(v):k==='share'?+v.toFixed(3)+'%':k==='per'?String(+v.toFixed(3)):v?jp(v):'0';
let cur=null;// いま描いているグラフ {R,k,x,y}
function chart(rows,k){const R=rows.filter(r=>E.val(r,k)!==null);if(R.length<2){cur=null;return`<p class="lab">まだ記録が足りない。ターンを終えるごとに、ここへ線が伸びる。</p>`}
 const V=R.map(r=>E.val(r,k)),{lo,hi,T}=scale(V,k),t0=R[0][0],t1=R[R.length-1][0],x=t=>(t-t0)/(t1-t0)*100,y=v=>(hi-v)/(hi-lo)*100;cur={R,k,x,y};
 const P=R.map((r,i)=>`${x(r[0]).toFixed(2)} ${y(V[i]).toFixed(2)}`).join('L'),W=R.slice(1).map((r,i)=>{const w=r[E.I.cnt]?r[E.I.war]/r[E.I.cnt]:0,a=x(R[i][0]);return w>0?`<rect x="${a.toFixed(2)}" y="0" width="${(x(r[0])-a+.05).toFixed(2)}" height="1" fill-opacity="${Math.min(1,.12+w*1.1).toFixed(2)}"/>`:''}).join('');
 return`<div class="pyx" id="wer" aria-live="polite"></div><div class="wch"><div class="wcy" aria-hidden="true">${T.map(v=>`<span style="top:${y(v).toFixed(2)}%">${axis(k,v)}</span>`).join('')}</div><div class="wcp" data-we tabindex="0" role="slider" aria-label="${GN[k]}のグラフ。月を選ぶ" aria-valuemin="0" aria-valuemax="${R.length-1}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${T.map(v=>`<path class="g" d="M0 ${y(v).toFixed(2)}H100"/>`).join('')}<path class="a" d="M0 100L${P}L100 100Z"/><path class="l" d="M${P}"/></svg><u></u><i></i></div><div class="wcw"><span>交戦</span><svg viewBox="0 0 100 1" preserveAspectRatio="none" role="img" aria-label="交戦中の国の割合。濃いほど多い">${W}</svg></div><div class="wcx"><span>${ym(t0)}</span><span>${ym(t1)}</span></div></div><div class="lab">グラフを押すか、なぞると、その月の数が出る。下の赤い帯は、世界の国のうち交戦中の国の割合で、濃いほど多い。${lo?'縦の目盛りは0から始まっていない。':''}</div>`}
// 選んだ月の数を出す。グラフは描き直さない
function pick(i){if(!cur)return;const{R,k,x,y}=cur,el=document.querySelector('#panel [data-we]');if(!el)return;i=Math.max(0,Math.min(R.length-1,i));const r=R[i],v=E.val(r,k),b=R.find(q=>q[0]===r[0]-12)||E.at(r[0]-12);px.at=i===R.length-1?null:r[0];cur.i=i;
 const[u,d]=[el.querySelector('u'),el.querySelector('i')];u.style.left=d.style.left=x(r[0])+'%';d.style.top=y(v)+'%';el.setAttribute('aria-valuenow',i);el.setAttribute('aria-valuetext',`${ym(r[0])} ${FM[k](v)}`);
 document.querySelector('#wer').innerHTML=`<div class="wrd"><strong>${ym(r[0])}</strong><b>${FM[k](v)}</b></div><div class="wrd"><span>前年同月比 ${gap(k,v,E.val(b,k))}</span><span>交戦中 <b>${r[E.I.war]}</b>/${r[E.I.cnt]}か国</span></div>`}
const near=t=>{let b=cur.R.length-1;if(t!==null)cur.R.forEach((r,i)=>{if(Math.abs(r[0]-t)<Math.abs(cur.R[b][0]-t))b=i});return b};
function trend(){const o=E.now(),k=px.g,all=E.rows(o.r,0),R=E.rows(o.r,px.sp),V=R.map(r=>E.val(r,k)).filter(v=>v!==null),M=S().eh.m,ch=(a,L,v)=>L.map(([q,t])=>`<button data-a="${a}" data-v="${q}" class="${q===v?'on':''}" aria-pressed="${q===v}">${t}</button>`).join('');
 const top=f=>{const v=E.val(o.r,f),m=M[f];return!m||v>m[0]?[v,S().t]:m},rec=(t,m,f)=>`<tr><th scope="row">${t}</th><td><b>${m?f(m[0]):'―'}</b><small>${m?ym(m[1]):'まだない'}</small></td></tr>`;
 const yr=all.filter(r=>r[0]%12===0).slice(-15).reverse();
 return`<div class="chips wrap" role="group" aria-label="グラフの項目">${ch('weg',Object.entries(GR),k)}</div><div class="chips wsp" role="group" aria-label="表示期間">${ch('wep',SP,px.sp)}</div>
 <h3>${GN[k]}</h3>${chart(R,k)}
 ${V.length>1?`<div class="facts k3"><div>期間の最高<b>${short(k,Math.max(...V))}</b></div><div>期間の最低<b>${short(k,Math.min(...V))}</b></div><div>期間の増減<b>${gap(k,V[V.length-1],V[0])}</b></div></div>`:''}
 <h3>世界経済の記録</h3><table class="wrec">${rec('過去最高の世界経済力',top('eco'),FM.eco)}${rec('過去最大の世界人口',top('pop'),FM.pop)}${rec('最大の年間経済成長率',M.up,pct)}${rec('最大の年間経済下落率',M.dn,pct)}</table><div class="lab">成長率と下落率は、その月までの1年間の変化。毎月の記録から選ぶ。</div>
 ${yr.length>1?C.fold('wey','<span>1月ごとの数字の表</span>',`<table class="toll"><thead><tr><th scope="col">1月</th><th>経済力</th><th>人口</th><th>兵力</th><th>戦死者</th></tr></thead><tbody>${yr.map(r=>`<tr><th scope="row">${2027+r[0]/12}</th><td>${ec(E.val(r,'eco'))}</td><td>${WU.man(r[E.I.pop])}</td><td>${WU.man(r[E.I.men])}</td><td>${WU.man(r[E.I.dead])}</td></tr>`).join('')}</tbody></table>`):''}${from()}`}
const short=(k,v)=>k==='pop'||k==='men'||k==='dead'?WU.man(v):FM[k](v);
/* ---- 国別統計 ---- */
const KS={eco:['経済力','領土の経済力の合計'],pop:['人口','領土に住む人の数'],per:['1人当たり','人口1億人あたりの経済力'],ge:['経済成長率','経済力の前年同月比'],gp:['人口増加率','人口の前年同月比'],share:['世界シェア','世界の経済力に占める割合'],men:['兵力','兵士の合計'],mo:['資金','いま持っている資金']};
const SHN={eco:'シェア',pop:'人口シェア',per:'経済シェア',ge:'経済シェア',gp:'人口シェア',share:'経済力',men:'兵力シェア',mo:'資金シェア'};
// 円グラフの1切れ。a,b:始まりと終わり(0〜1)
const arc=(a,b,c,t)=>{const r=88,q=54,p=(R,x)=>`${(100+R*Math.sin(x*2*Math.PI)).toFixed(2)} ${(100-R*Math.cos(x*2*Math.PI)).toFixed(2)}`;b=Math.min(b,a+.9999);const w=b-a>.5?1:0;return`<path class="${c}" d="M${p(r,a)}A${r} ${r} 0 ${w} 1 ${p(r,b)}L${p(q,b)}A${q} ${q} 0 ${w} 0 ${p(q,a)}Z"><title>${t}</title></path>`};
function donut(N){const L=E.list('eco',N),T=L.slice(0,10),sum=k=>L.slice(0,k).reduce((a,x)=>a+x.sh,0),rest=Math.max(0,100-sum(10)),A=[...T.map((x,i)=>({x,c:x.n===me()?'me':'d'+i,s:x.sh,t:nm(x.n)})),...(L.length>10?[{c:'etc',s:rest,t:`その他${L.length-10}か国`}]:[])];let a=0;
 return`<div class="wdn"><svg viewBox="0 0 200 200" role="img" aria-label="世界経済の構成比。上位10か国で${share(sum(10))}">${A.map(q=>{const h=arc(a/100,(a+q.s)/100,q.c,`${q.t} ${share(q.s)}`);a+=q.s;return h}).join('')}<text x="100" y="84">上位10か国</text><text class="big" x="100" y="117">${share(sum(10))}</text></svg><ol>${A.map(q=>`<li class="${q.c==='me'?'on':''}"><i class="${q.c}"></i><span>${q.t}</span><b>${share(q.s)}</b></li>`).join('')}</ol></div><div class="facts k2"><div>上位5か国の合計<b>${share(sum(5))}</b></div><div>上位10か国の合計<b>${share(sum(10))}</b></div></div>`}
function nats(){const N=E.nations(),k=px.k,L=E.list(k,N),m=L.find(x=>x.n===me()),f=x=>x.v===null?'―':k==='ge'||k==='gp'?pct(x.v):k==='share'?num(x.v,2)+'%':FM[k](x.v);
 return`<h3>世界経済の構成比</h3>${donut(N)}
 <h3 id="wkh">国別ランキング</h3><div class="chips wks" role="group" aria-label="並び替え">${Object.entries(KS).map(([q,a])=>`<button data-a="wek" data-v="${q}" class="${q===k?'on':''}" aria-pressed="${q===k}">${a[0]}</button>`).join('')}</div>
 <div class="lab">${KS[k][1]}の順。▲と▼は前年同月比で、記録が12か月たまるまでは「―」。</div>
 ${L.map(x=>{const h=`<b>${x.r||'―'}</b>${WU.mark(x.n,1)}<span>${nm(x.n)}<small>${x.n===me()?'自国・':''}${SHN[k]} ${k==='share'?ec(N[x.n].eco):x.sh===null?'―':share(x.sh)}</small></span><span class="r">${f(x)}<small>${k==='ge'?`経済力 ${ec(N[x.n].eco)}`:k==='gp'?FM.pop(N[x.n].pop):pct(x.g)}</small></span>`;return x.n===me()?`<div class="row rkr on">${h}</div>`:`<button class="row rkr" data-a="nat" data-v="${x.n}">${h}</button>`}).join('')}
 ${m?`<div class="sbar"><button class="btn w" data-a="weme">自国は${m.r?m.r+'位':'順位なし'}(${KS[k][0]} ${m.v===null?'―':k==='ge'||k==='gp'?(m.v>0?'+':m.v<0?'−':'±')+num(Math.abs(m.v),2)+'%':f(m)})<small>押すと、自国の順位の所へ移る</small></button></div>`:''}`}
/* ---- 陣営別統計 ---- */
const BK={eco:['経済力',ec],pop:['人口',v=>jp(v)+'人'],men:['兵力',v=>jp(v)+'人']};
function blocs(){const L=E.blocs(),k=px.b,top=Math.max(1e-9,...L.map(x=>x[k])),dot=x=>`<i class="bdot" style="background:${x.b?WU.map.BCOL[x.b.c]:'var(--edge)'}"></i>`,name=x=>x.b?x.b.n:'無所属',mine=x=>x.L.includes(me());
 return`<h3>規模の比較</h3><div class="chips" role="group" aria-label="比べる項目">${Object.entries(BK).map(([q,a])=>`<button data-a="web" data-v="${q}" class="${q===k?'on':''}" aria-pressed="${q===k}">${a[0]}</button>`).join('')}</div>
 ${L.length<2?'<p class="lab">いま陣営はない。仲のよい国どうしが陣営を作ると、ここに並ぶ。</p>':''}<div class="wbl">${L.map(x=>`<div><span>${dot(x)}${name(x)}</span><b>${BK[k][1](x[k])}</b><span class="webar"><i style="width:${(x[k]/top*100).toFixed(2)}%;background:${x.b?WU.map.BCOL[x.b.c]:'var(--edge)'}"></i></span></div>`).join('')}</div>
 <h3>陣営ごとの統計</h3>${L.map(x=>{const h=`<span class="bh">${dot(x)}<strong>${name(x)}</strong><b>${x.own}か国</b></span><span class="lab">${x.b?`<span>盟主 ${WU.mark(x.b.h,1)} ${nm(x.b.h)}</span>${x.L.length>x.own?`<span>ほかに加盟国の属国${x.L.length-x.own}</span>`:''}`:'<span>どの陣営にも入っていない国の合計</span>'}${mine(x)?'<span class="tag b">自国</span>':''}</span><table class="wbt"><tr><th scope="col"></th><td>合計</td><td>世界シェア</td></tr>${Object.entries(BK).map(([q,a])=>`<tr><th scope="row">${a[0]}</th><td><b>${a[1](x[q])}</b></td><td><b>${num(x.sh[q],2)}%</b></td></tr>`).join('')}</table>`;return x.b?`<div class="wcard ${mine(x)?'on':''}">${h}<button class="btn sub w" data-a="bloc" data-v="${x.b.id}">陣営の画面を見る</button></div>`:`<div class="wcard ${mine(x)?'on':''}">${h}</div>`}).join('')}
 <div class="lab">加盟国の属国は、宗主国の陣営に入れて数える。どの国も1つの組だけに入るので、世界シェアを足すと100%になる。</div>`}
/* ---- 画面 ---- */
const TAB={world:['世界概況',world],trend:['経済推移',trend],nat:['国別統計',nats],bloc:['陣営別統計',blocs]};
const page=()=>`<div class="head">${C.bk('pback')}<div><h2>世界経済</h2><p>${ym(S().t)}の世界</p></div>${C.close('shut')}</div><div class="wet" role="group" aria-label="世界経済の表示">${Object.entries(TAB).map(([k,a])=>`<button data-a="wet" data-v="${k}" class="${k===px.tab?'on':''}" aria-pressed="${k===px.tab}">${a[0]}</button>`).join('')}</div>${TAB[px.tab][1]()}`;
// 画面を書いたあとに呼ぶ。上の帯に切り替えを入れ、グラフの選んだ月を戻す
function after(el){const t=el.querySelector('.wet');if(!t)return;const s=el.querySelector('.stop');s.append(t);const k=el.querySelector('.wks');if(k){k.style.top=(getComputedStyle(s).position==='sticky'?s.offsetHeight:0)+'px';const o=k.querySelector('.on');k.scrollLeft=o.offsetLeft-k.clientWidth/2+o.offsetWidth/2}if(px.tab==='trend'&&cur)pick(near(px.at))}
// 入口に出す1行
function brief(){const w=S().eh.w,r=w[w.length-1],y=E.at(r[0]-12),k=E.mood(E.rate(E.val(r,'eco'),E.val(y,'eco')));return`総経済力 ${ec(E.val(r,'eco'))}・${k<0?'世界の景気と各国の比較':`景況感は${E.MOOD[k][1]}`}`}
const link=()=>`<button class="row go1" data-a="weco">${WU.glyph('economy')}<span>世界経済<small>${brief()}</small></span><span class="r"></span></button>`;
function init(ctx){C=ctx;C.P.weco=page;const el=document.querySelector('#panel'),on=(e,b)=>{const q=b.getBoundingClientRect(),p=(e.clientX-q.left)/q.width,R=cur.R;pick(near(R[0][0]+p*(R[R.length-1][0]-R[0][0])))},hit=e=>cur&&e.target.closest&&e.target.closest('[data-we]');
 el.addEventListener('click',e=>{const b=hit(e);if(b)on(e,b)});el.addEventListener('pointermove',e=>{const b=(e.buttons||e.pointerType==='mouse')&&hit(e);if(b)on(e,b)});
 el.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(!d||!hit(e))return;e.preventDefault();pick(cur.i+d)});
 const go=(k,keep=1)=>v=>{px[k]=v;C.show('weco',keep)};
 return{weco:()=>C.nav('weco'),wet:go('tab',0),wep:v=>go('sp')(+v),web:go('b'),weg:v=>{const same=px.tab==='trend';px.tab='trend';px.g=v;C.show('weco',same)},
  wek:v=>{go('k')(v);const h=el.querySelector('#wkh'),y=h.offsetTop-parseFloat(el.querySelector('.wks').style.top)-8;if(el.scrollTop>y)el.scrollTop=y},
  weme:()=>{const r=el.querySelector('.rkr.on');el.scrollTop=r.offsetTop-el.clientHeight/2}}}
WU.wev={init,after,link,jp,gap,scale,reset:()=>Object.assign(px,{tab:'world',g:'eco',sp:60,at:null,k:'eco',b:'eco'})};
})(globalThis);
