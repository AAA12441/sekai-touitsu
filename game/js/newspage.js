// 新聞の紙面。news.js が作った記事を1枚に組み、写真と地図を描く
(function(G){'use strict';const WU=G.WU,{NAT,M,nm,fmt}=WU,N=WU.news,S=()=>WU.S,me=()=>WU.S.me;
const len=x=>[...x].length,ymd=t=>`${2027+Math.floor(t/12)}年${t%12+1}月`,flag=c=>WU.mark(c,1),sum=(X,f)=>X.reduce((a,x)=>a+f(x),0);
// 縦の見出し。L:列の一覧 max:一番大きい字 h:使える高さ
const px=(L,max,h)=>Math.max(17,Math.min(max,Math.floor(h/Math.max(...L.map(len))/1.04))),head=(L,max,h)=>`<h3 class="vh" style="font-size:${px(L,max,h)}px">${L.map(x=>`<span>${x}</span>`).join('')}</h3>`;
// 写真。o:{p:写真の種類,n,foe:左右の国,i:地域,sea:海からの攻撃か,atk:左が攻めたか} c:説明
const photoX=(o,c)=>`<figure><canvas class="pic" role="img" aria-label="${c}" data-p='${JSON.stringify(o)}'></canvas><figcaption>${c}</figcaption></figure>`;
// 2つの力を、左右に伸びる棒で比べる図。R:[[項目,左の値,右の値,数の書き方]] foot:下の説明
const duel=(h,l,r,R,foot)=>`<section class="force"><h3>${h}</h3><div class="fh"><span>${l}</span><span>${r}</span></div>${R.map(([x,p,q,f])=>{const m=Math.max(p,q,1);return`<div class="fr"><b>${f(p)}</b><span>${x}</span><b>${f(q)}</b><i><u style="width:${p/m*100}%"></u></i><i><u style="width:${q/m*100}%"></u></i></div>`}).join('')}${foot?`<p class="lab">${foot}</p>`:''}</section>`;
/* 続く記事。k:種類ごとの組み方 */
const BOX={
 // 縦書きの読み物。fit が段に分ける
 art:a=>`<section class="dan ${a.ed?'ed':''}" data-h='${JSON.stringify(a.h)}'>${a.ed?'<b class="edl">社説</b>':''}${head(a.h,27,170)}<p>${a.x}</p></section>`,
 col:a=>`<section class="tier col"><h3 class="vh">${a.h}</h3><p>${a.x}</p></section>`,
 note:a=>`<section class="note"><h3>${a.h}</h3><p>${a.x}</p></section>`,
 photo:a=>photoX(a.ph,a.c),
 talk:a=>`<section class="talk"><h3>${a.h}</h3><div>${WU.face(a.c,a.g)}<p>「${a.x}」<small>${a.nm}将軍(${a.tr})</small></p></div></section>`,
 voice:a=>`<section><h3>${a.h}</h3>${a.L.map(([c,x])=>`<div class="say">${flag(c)}<p>「${x}」<small>${nm(c)}</small></p></div>`).join('')}</section>`,
 vox:a=>`<section class="vox"><h3>${a.h}</h3>${a.L.map(([x,w])=>`<div class="say"><p>「${x}」<small>${w}</small></p></div>`).join('')}</section>`,
 time:a=>`<section><h3>${a.h}</h3><ol class="${a.n?'big10':'line'}">${a.L.map(([t,x,q])=>`<li><b>${t}</b><span>${x}${q?a.n?`<small>${q}</small>`:`<i class="no">${q}</i>`:''}</span></li>`).join('')}</ol></section>`,
 rank:a=>`<section><h3>${a.h}</h3><table class="rk"><tr><th scope="col">順位</th><th scope="col">国</th><th scope="col">経済力</th><th scope="col">地域</th></tr>${a.L.map(([k,c,v,r,d])=>`<tr class="${c===me()?'on':''}"><td>${k}<small>${d>0?`▲${d}`:d<0?`▼${-d}`:'―'}</small></td><th scope="row">${flag(c)}${nm(c)}</th><td>${fmt(v)}</td><td>${fmt(r)}</td></tr>`).join('')}</table><p class="lab">▲▼は、一年前からの順位の動き</p></section>`,
 // 左右に伸びる棒で、自国と敵国を比べる
 force:a=>{const n=me();return duel('両軍の力',`${flag(n)}${nm(n)}`,`${a.E.length>1?`敵${a.E.length}か国`:nm(a.E[0])}${flag(a.E[0])}`,[['総兵力',WU.men(n),sum(a.E,WU.men),WU.man],['経済力',S().N[n].v,sum(a.E,c=>S().N[c].v),fmt],['地域',WU.regs(n).length,sum(a.E,c=>WU.regs(c).length),fmt]],a.E.length>1?`敵国:${a.E.slice(0,8).map(nm).join('、')}${a.E.length>8?`、ほか${a.E.length-8}か国`:''}`:'')},
 // 大戦の両方の側を比べる。f:engine.js の form
 sides:({h,f})=>duel(h,`${flag(f.h[0])}${f.n[0]}側`,`${f.n[1]}側${flag(f.h[1])}`,[['参戦国',...f.L.map(l=>l.length),fmt],['総兵力',...f.men,WU.man],['経済力',...f.eco.map(Math.round),fmt],['占領した敵地',...f.got,fmt]],`判定:${WU.formX(f)}`),
 wars:a=>`<section><h3>続いている戦争</h3>${a.L.map(([A,B,k,d])=>{const f=X=>`${flag(X[0])}<span>${nm(X[0])}${X.length>1?`など${X.length}か国`:''}</span>`;return`<div class="ww"><div>${f(A)}</div><em>対</em><div>${f(B)}</div><small>${k}か月目・${d?`戦死${WU.man(d)}人`:'大きな戦いはまだない'}</small></div>`}).join('')}</section>`,
 // 折れ線の図。Y:[[月,値]]。値は次の点まで続くので階段の形にする
 line:a=>{const Y=a.Y.filter((y,i)=>i===a.Y.length-1||a.Y[i+1][0]!==y[0]),t0=Y[0][0],t1=Math.max(t0+1,Y[Y.length-1][0]),v=Y.map(y=>y[1]),lo=Math.min(0,...v),hi=Math.max(1,...v),w=320,h=96,X=t=>8+(t-t0)/(t1-t0)*(w-58),y=u=>10+(hi-u)/(hi-lo)*(h-20),end=v[v.length-1];let d=`M${X(t0)} ${y(v[0])}`;for(let i=1;i<Y.length;i++)d+=`H${X(Y[i][0]).toFixed(1)}V${y(v[i]).toFixed(1)}`;
  return`<section><h3>${a.h}</h3><svg class="gr" viewBox="0 0 ${w} ${h+18}" role="img" aria-label="${a.c}。はじめは${v[0]}、終わりは${end}"><path d="${d}V${y(0)}H${X(t0)}Z" fill="#1c1b1822"/><path d="M8 ${y(0)}H${w-48}" stroke="#1c1b18" stroke-width="1"/><path d="${d}" fill="none" stroke="#1c1b18" stroke-width="2.5"/><circle cx="${X(t1)}" cy="${y(end)}" r="4"/><text x="${w-42}" y="${y(end)+6}" class="n">${lo<0&&end>0?'+':''}${fmt(end)}</text><text x="8" y="${h+15}">${ymd(t0)}</text><text x="${w-48}" y="${h+15}" text-anchor="end">${ymd(t1)}</text></svg><p class="lab">${a.c}</p></section>`},
 ads:a=>`<section class="ads" aria-label="広告">${a.L.map(([h,x])=>`<div><small>広告</small><strong>${h}</strong><span>${x}</span></div>`).join('')}</section>`};
// a:記事 t:発行した月 more:ゲームの数字の表
function html(a,t,more){const nn=N.NAME[me()],year=a.k!=='号外',b=len(a.b),V=year?a.h:[a.s],L=a.L||[],put=L.some(x=>x.k==='more');
 const pic=a.p?photoX({p:a.p,n:me(),foe:a.foe,...a.ph},a.c):'',map=a.map?`<figure class="${a.mw?'world':''}"><canvas class="mapc" role="img" aria-label="地図。${a.mc}"></canvas><figcaption>${a.mc}</figcaption></figure>`:'';
 const box=x=>x.k==='map'?map:x.k==='more'?more?`<section>${more}</section>`:'':BOX[x.k](x);
 return`<article class="np ${year?'year':''}"><div class="npd"><span>${ymd(t)}</span><span>${a.no?`第${a.no}号`:''}</span><b>${a.k}</b></div><h2 class="npb" style="font-size:min(${Math.min(50,Math.floor(300/b))}px,${(76/b).toFixed(2)}vw)"><span>${a.b}</span></h2>
 <div class="tier top"><div class="npn" style="font-size:${Math.min(29,Math.floor(214/len(nn)/1.15))}px"><span>${nn}</span></div>${head(V,year?36:31,214)}${year?`<div class="nps">${a.s}</div>`:''}<p>${a.x}</p></div>
 ${pic}${L.map(box).join('')}${put||!more?'':`<section>${more}</section>`}</article>`}
/* ---- 折り返し ---- 端末ごとの差が出ないように、どこで行を変えるかをここで決める */
const HEADC='、。」』)】・ーっゃゅょァィゥェォッャュョ々?!',TAILC='「『(【っッ',NUM=/[〇一二三四五六七八九十百千万億兆・\d.,約第]/,HIRA=/[ぁ-ん]/,KANJI=/[一-龠々〇]/,KATA=/[ァ-ヶー・＝]/,seg=G.Intl&&Intl.Segmenter?new Intl.Segmenter('ja',{granularity:'word'}):null,memo=new Map();
// x の各文字の前で行を変えるときの悪さ。0:文節の切れ目 2:語の切れ目 7:語の途中 Infinity:切れない
function breaks(x){if(memo.has(x))return memo.get(x);const X=[...x],W=new Set();if(seg){let k=0;for(const w of seg.segment(x)){W.add(k);k+=len(w.segment)}}
 const B=X.map((c,i)=>{const p=X[i-1];if(!i||HEADC.includes(c)||TAILC.includes(p))return Infinity;if('、。」』)】'.includes(p)||'「『(【'.includes(c))return 0;
  if(NUM.test(p)&&(NUM.test(c)||KANJI.test(c)||/[かつ]/.test(c)))return 22; // 数と、数え方の字
  if(p==='番'&&c==='目'||p==='か'&&c==='月'||p==='か'&&c==='国')return 22;
  if(KATA.test(p)&&/[県州軍人国市道省区島側]/.test(c))return 9;
  if(KATA.test(p)&&KATA.test(c))return p==='・'||p==='＝'?4:22;
  if(p==='の'&&/[あこそ]/.test(X[i-2])&&(i<3||!/[ぁ-ん]/.test(X[i-3])||B0(X[i-3]))&&KANJI.test(c))return 5; // 「あの人」「この町」
  if(HIRA.test(p)&&!HIRA.test(c))return/[おご]/.test(p)&&(i<2||W.has(i-1)||B0(X[i-2]))?9:KANJI.test(c)&&/[いきぎしちびみりえけげせてねべめれ]/.test(p)&&KANJI.test(X[i-2]||'')&&!/[てで]/.test(p)&&HIRA.test(X[i+1]||'')&&!/[はがをにのもと]/.test(X[i+1])?5:/[間方中上下前後所時者]/.test(c)&&!KANJI.test(X[i+1]||'')?3:0; // 「お持ち」「向き合う」「持ちの方」は、できるだけ離さない
  if(HIRA.test(c))return HIRA.test(p)?W.has(i)&&!/[はがをにのもとでへやか]/.test(c)?3:14:18; // 送りがなと助詞は、前の字につける
  return W.has(i)?2:14});if(memo.size>400)memo.clear();memo.set(x,B);return B}
const B0=c=>c&&'をにのはがもとで、。'.includes(c);
/* 縦書きの文 x を、1行 c 字までの行に分ける。字の間の広がりと切れ目の悪さの合計が一番小さい分け方を選び、最後の行に1、2字だけ残るのも避ける。返すのは各行の文字列で、bad は1行あたりの悪さ */
function wrap(x,c){const X=[...x],n=X.length,B=breaks(x),D=[[0,0]];for(let j=1;j<=n;j++){let b=null;if(j===n||B[j]<Infinity)for(let i=j-1;i>=Math.max(0,j-c);i--){if(!D[i])continue;const k=j-i,r=(c-k)/c,s=D[i][0]+.5+(j===n?(k<3&&i?18-k*4:0):r*r*230+(r>.25?60:0)+B[j]);if(!b||s<b[0])b=[s,i]}D[j]=b}
 const o=[];if(!D[n])return X.length?[...Array(Math.ceil(n/c))].map((_,i)=>X.slice(i*c,i*c+c).join('')):[];for(let j=n;j>0;j=D[j][1])o.unshift(X.slice(D[j][1],j).join(''));o.bad=D[n][0]/Math.max(1,o.length);return o}
// 行を p に並べる。短い行は字の間を少しずつ広げて、行の終わりをそろえる。end:L の最後が文の終わりか
function lay(p,L,c,end){p.replaceChildren(...L.map((x,i)=>{const e=document.createElement('span'),X=[...x],k=X.length;e.textContent=x;if(k<c&&k>1&&!(end&&i===L.length-1)){const t=document.createElement('span'),z=X.pop();t.textContent=X.join('');t.style.letterSpacing=((c-k)/(k-1)).toFixed(4)+'em';e.replaceChildren(t,z)}return e}))}
// 横書きの文。文節の切れ目だけに、行を変えてよい印を入れる。長い文節は語の切れ目でも変えてよい
function phrase(x){const X=[...x],B=breaks(x),o=[];let a=0;const cut=i=>{o.push(X.slice(a,i).join(''));a=i};for(let i=1;i<X.length;i++){if(B[i]===0)cut(i);else if(B[i]<5&&i-a>=7)cut(i)}cut(X.length);return o}
function phrases(A){const L=[];for(const q of A.querySelectorAll('section:not(.dan,.tier) :is(h3,p,small,li>span,.ads span,.ads strong),.ads :is(span,strong),figcaption'))for(const t of q.childNodes)if(t.nodeType===3&&len(t.data)>4&&!L.includes(t))L.push(t);
 for(const t of L){const P=phrase(t.data),no=t.nextSibling&&t.nextSibling.className==='no'?t.nextSibling:null,f=[];P.forEach((x,i)=>{if(i)f.push(document.createElement('wbr'));f.push(x)});
  if(no){const e=document.createElement('span');e.className='nw';e.append(f.pop(),no);f.push(e)}t.replaceWith(...f)}} // 番号の印は、前の言葉から離さない
// 決まった高さの記事は、紙面の幅にちょうど収まる高さまで伸ばす
function tiers(el){for(const q of el.querySelectorAll('.np .tier')){const p=q.querySelector('p'),x=p.textContent,top=q.classList.contains('top'),others=()=>[...q.children].every(c=>c===p||c.scrollHeight<=c.clientHeight+1);p.textContent='';
 // 高さと字の大きさを少しずつ変え、折り返しが一番きれいな組み方を選ぶ
 const set=(h,f)=>{q.style.height=h+'px';p.style.fontSize=f+'px';const c=Math.floor(p.clientHeight/f),L=wrap(x,c);return L.length*f*1.6>p.clientWidth+1||!others()?null:[L,c]},best=T=>{let b=null;for(const[h,f,k]of T){const v=set(h,f);if(v){const z=(v[0].bad||0)+k;if(!b||z<b[0])b=[z,h,f]}}if(b)lay(p,...set(b[1],b[2]),1);return b};
 if(top){const T=[];for(let f=18;f>=FS;f--)for(let h=232;h<=270;h+=6)T.push([h,f,(18-f)*1.2+(h-232)*.05]);if(best(T))continue;
  // 狭い画面で前文が長いときは、入りきらない分を下の段へ送る
  p.style.fontSize='';for(let h=247;h<420&&(q.style.height=h+'px',!others());h+=FS);const c=Math.floor(p.clientHeight/FS),L=wrap(x,c),k=Math.max(1,Math.floor((p.clientWidth+1)/LH)),d=mk('dan',[document.createElement('p')]);lay(p,L.slice(0,k),c,k>=L.length);if(k<L.length){d.firstChild.textContent=L.slice(k).join('');q.parentNode.after(mk('blk',[d]))}continue}
 for(let h=128;h<900;h+=6)if(set(h,FS)){best([0,15,30,45].map(d=>[h+d,FS,d*.08]));break}}}
/* 長い読み物を、新聞と同じ横の段に分ける。1段の字数は、最後の段の余りが一番少なくなるように選ぶ */
const FS=15,LH=24;
// f:1段の字数を渡すと、分けた行を返す関数 w1:1段の字数を渡すと1段目に入る行数を返す関数 w:2段目からの行数 least:見出しが収まる字数。[1段の字数,段の数] を返す
function dans(f,w1,w,least=0){let b=null;for(let c=Math.max(11,least);c<=Math.max(19,least);c++){const v=Math.max(1,w1(c)),L=f(c),k=L.length,r=k<=v?1:1+Math.ceil((k-v)/w),z=v+(r-1)*w-k,s=z+Math.abs(c-14)*.35+(L.bad||0)*2+(r>1&&w-z<3?4:0);if(!b||s<b[0])b=[s,c,r]}return b.slice(1)}
function flow(sec){const p=sec.querySelector('p'),x=p.textContent,H=JSON.parse(sec.dataset.h||'[]'),t=sec.querySelector('.vh'),W=sec.clientWidth-2*parseFloat(getComputedStyle(sec).paddingLeft),least=Math.ceil(Math.max(0,...H.map(len))*17*1.04/FS);p.textContent='';
 const side=[...sec.children].filter(c=>c!==p&&c!==t).reduce((a,c)=>a+c.offsetWidth+9,9),w=Math.floor(W/LH),[c]=dans(c=>wrap(x,c),c=>Math.floor((W-side-(t?H.length*px(H,27,c*FS)*1.15:0))/LH),w,least);if(t)t.style.fontSize=px(H,27,c*FS)+'px';sec.style.height=c*FS+2+'px';
 const L=wrap(x,c);let q=p,at=0,last=sec;for(let g=0;g<30;g++){const k=Math.max(1,Math.floor((q.clientWidth+1)/LH)),end=at+k>=L.length;lay(q,L.slice(at,at+k),c,end);if(end)break;at+=k;
  const s=document.createElement('section');s.className=sec.className+' cont';s.style.height=sec.style.height;q=document.createElement('p');s.append(q);last.parentNode.after(mk('blk',[s]));last=s}}
/* 記事の順を変えずにページへ分ける。h:記事の高さ H:1面の高さ d:2面からの欄外の高さ x:面のはじめに来たときに増える高さ(声の欄の続きにつける見出し)。面の数を一番少なくし、その中で余白をそろえる(1面の余白は目立つので重く見る)。返すのは各ページの最初の番号 */
function split(h,H,d,x=[]){const n=h.length,B=[[0,0,0]];for(let j=1;j<=n;j++){let sum=0;for(let i=j-1;i>=0;i--){sum+=h[i];const e=H-(i?d+(x[i]||0):0)-sum;if(e<0&&i<j-1)break;const c=[B[i][0]+1,B[i][1]+e*e*(i?1:6),i],b=B[j];if(!b||c[0]<b[0]||c[0]===b[0]&&c[1]<b[1])B[j]=c}}
 const o=[];for(let j=n;j>0;j=B[j][2])o.unshift(B[j][2]);return o}
// 声の欄の続きにつける見出しの分の高さ
function vh(A){const s=document.createElement('section'),b=mk('blk',[s]);s.className='vox';s.innerHTML='<h3>街の声(続き)</h3>';A.append(b);const h=b.getBoundingClientRect().height;b.remove();return h}
const HD=36,mk=(c,L=[])=>{const e=document.createElement('div');e.className=c;e.append(...L);return e};
// 組んだ記事を、画面に収まるページに分ける。写真と地図は、余ったところまで大きくする
function fit(el){const A=el.querySelector('.np'),nn=A.querySelector('.npn').textContent,date=A.querySelector('.npd span').textContent;
 // 見出しがいくつもある表は、見出しごとに分ける
 for(const q of A.querySelectorAll('section')){let g=q,h=0;for(const c of[...q.children]){if(c.tagName==='H3'&&h++){const x=document.createElement('section');g.after(x);g=x}if(g!==q)g.append(c)}}
 const K=[...A.children],B0=[mk('blk',K.slice(0,3)),...K.slice(3).map(x=>mk('blk',[x]))];A.append(...B0);phrases(A);tiers(el);A.querySelectorAll('.dan').forEach(flow);const H=A.clientHeight;
 // 声の欄は2人ずつ(低い画面では1人ずつ)の組に分けて、面をまたいで続けられるようにする。声と話した人は離さない
 const wide=A.clientWidth>=560,two=H<560&&!wide?1:2;if(wide)A.classList.add('wide');for(const q of A.querySelectorAll('section.vox')){const R=[...q.querySelectorAll('.say')],t=q.querySelector('h3').textContent;let last=q.parentNode;for(let i=two;i<R.length;i+=two){const s=document.createElement('section'),b=mk('blk run',[s]);s.className='vox cont';s.dataset.t=t;s.append(...R.slice(i,i+two));last.after(b);last=b}}
 // 1面より長い表や声の欄は、行の途中で分ける
 for(let k=0;k<A.children.length&&k<240;k++){const b=A.children[k],q=b.firstChild,row=[...q.querySelectorAll('li,.kv,.say')];if(b.offsetHeight<=H-HD||row.length<4)continue;const c=q.cloneNode(false),o=row[0].parentNode,to=o===q?c:o.cloneNode(false);if(o!==q)c.append(to);if(q.className==='vox'){const t=document.createElement('h3');t.textContent=q.querySelector('h3').textContent.replace('(続き)','')+'(続き)';c.append(t)}const cut=Math.min(row.length-2,Math.max(2,Math.floor(row.length*(H-HD)/b.offsetHeight)-1));let x=row[cut];while(x){const n=x.nextSibling;to.append(x);x=n}b.after(mk('blk',[c]))}
 const B=[...A.children],ht=b=>Math.ceil(b.getBoundingClientRect().height),
  // コラムと広告は、余白のある面へ回す。入る面がなければ載せない
  fl=b=>b.matches(':has(>.col),:has(>.ads)'),mid=B.filter(b=>!fl(b)),HX=B.some(b=>b.matches('.run'))?Math.ceil(vh(A)):0,at=split(mid.map(ht),H,HD,mid.map(b=>b.matches('.run')?HX:0));for(const a of at)if(a&&mid[a].matches('.run')){const q=mid[a].firstChild,t=document.createElement('h3');t.textContent=q.dataset.t+'(続き)';q.prepend(t);q.classList.remove('cont')}
 const G=at.map((a,k)=>mid.slice(a,at[k+1])),left=G.map((L,k)=>H-(k?HD:0)-L.reduce((x,b)=>x+ht(b),0));
 for(const b of B.filter(fl)){const h=ht(b);let k=left.reduce((m,e,j)=>j&&e>=h&&(m<0||e>left[m])?j:m,-1);if(k<0){b.remove();continue}G[k].push(b);left[k]-=h}
 const n=G.length;
 for(const c of A.querySelectorAll('canvas:not(.fc)'))c.dataset.h=c.clientHeight;
 const P=G.map((L,k)=>{const q=mk('pg',L);if(k){const t=mk('pgh');t.innerHTML=`<b>${k+1}面</b><span>${nn}</span><span>${date}</span>`;q.prepend(t)}
  let e=left[k];if(e<0){const z=(H-(k?HD:0))/(H-(k?HD:0)-e);L.forEach(b=>b.style.zoom=z)}
  const C=L.map(b=>b.querySelector('canvas:not(.fc)')).filter(Boolean);C.forEach((c,i)=>{const now=+c.dataset.h,add=Math.max(0,Math.min(e/(C.length-i),now*(c.className==='pic'?1.4:.9)));c.dataset.h=now+add;e-=add});
  // まだ余るときは、表と年表の行の間を広げ、残りを記事の間に分ける
  const R=L.reduce((x,b)=>x+b.querySelectorAll('li,tr,.kv,.say').length,0),pad=R&&e>40?Math.min(9,Math.floor((e-40)/R/2)):0;q.style.setProperty('--row',pad+'px');e-=pad*2*R;q.style.setProperty('--gap',Math.max(0,Math.min(34,Math.floor(e/L.filter((b,j)=>!j||!b.matches('.run')).length)))+'px');
  q.dataset.e=Math.round(e);return q});
 A.append(...P);for(const c of A.querySelectorAll('canvas:not(.fc)'))c.style.height=c.dataset.h+'px';A.setAttribute('aria-roledescription','めくれる紙面');return n}
/* 紙をめくる。縦書きの新聞は右とじなので、左の端を右へめくると次の面が出る。el:紙面の入れもの snd:音を鳴らす(つまむと 'lift'、めくれると 'page') now:開いておく面 */
function book(el,snd,now=0){const A=el.querySelector('.np'),P=[...A.querySelectorAll('.pg')],n=P.length,W=()=>A.clientWidth,H=()=>A.clientHeight,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,nav=el.querySelector('.pgn');let i=Math.min(now,n-1),T=null,raf=0;
 const next=nav&&nav.querySelector('[data-p="1"]'),prev=nav&&nav.querySelector('[data-p="-1"]'),no=nav&&nav.querySelector('.pgno');
 const show=()=>{P.forEach((q,k)=>{q.style.clipPath='';q.style.zIndex='';q.classList.toggle('on',k===i);q.inert=k!==i});if(nav){nav.classList.toggle('one',n<2);next.disabled=i===n-1;prev.disabled=i===0;no.innerHTML=n>16?`<b>${i+1}面<small>全${n}面</small></b>`:`<span class="sr">全${n}面の${i+1}面</span>${P.map((q,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}`}};
 // めくり始める。d:1なら次の面、-1なら前の面。めくれる紙は、いつも若いほうの面
 const begin=d=>{const a=d>0?i:i-1;if(a<0||a+1>=n)return null;const up=P[a],F=mk('fl'),C=up.cloneNode(true),I=mk('fli',[C]),D=mk('fs');C.style.clipPath='';F.setAttribute('aria-hidden','true');C.inert=true;C.classList.add('on');F.append(I);P[a+1].classList.add('on');up.classList.add('on');up.style.zIndex=2;A.append(D,F);return T={d,a,up,F,I,D,p:d>0?0:1,s:1}};
 // p:めくれた割合。折り目の線で紙を切り、折り目の左を線対称に折り返す
 const set=p=>{const w=W(),h=H();T.p=p=Math.max(0,Math.min(1,p));const o=T.s*.3*Math.sin(Math.PI*Math.min(1,p*1.15+.02))*(1-p),f=p*w,x=Math.sin(o),y=Math.cos(o),c=T.s>0?h:0,cy=c?h*.62:h*.38,K=2*(w+h);
  const poly=k=>`polygon(${[[f+x*K,cy+y*K],[f-x*K,cy-y*K],[f-x*K+k*y*K,cy-y*K-k*x*K],[f+x*K+k*y*K,cy+y*K-k*x*K]].map(q=>q.map(v=>v.toFixed(1)+'px').join(' ')).join(',')})`;
  T.up.style.clipPath=poly(1);T.F.style.clipPath=poly(-1);
  const a=2*x*x-1,b=2*x*y,e=2*y*y-1;T.F.style.transform=`matrix(${a},${b},${b},${e},${f-a*f-b*cy},${cy-b*f-e*cy})`;
  T.F.style.setProperty('--g',`linear-gradient(${Math.PI/2-o}rad,#0000 calc(50% - 90px),#1c1b1822 calc(50% - 34px),#fff8 calc(50% - 14px),#1c1b1855 50%)`);
  T.F.style.setProperty('--x',f-K/2+'px');T.F.style.setProperty('--y',cy-K/2+'px');T.F.style.setProperty('--k',K+'px');
  T.D.style.transform=`translate(${f-46}px,${cy-K/2}px) rotate(${-o}rad)`;T.D.style.height=K+'px';T.D.style.opacity=Math.min(1,p*6,(1-p)*6)};
 const end=()=>{cancelAnimationFrame(raf);if(!T)return;const t=T;T=null;i=t.to??i;t.F.remove();t.D.remove();show()};
 // p から g まで、残りの長さに合わせた速さで動かす
 const run=(g,ms=460,done=end)=>{const a=T.p,t0=performance.now(),D=calm?0:Math.max(240,ms*Math.abs(g-a));T.to=g===1?T.a+1:g===0?T.a:i;const f=t=>{if(!T)return;const k=D?Math.min(1,Math.max(0,t-t0)/D):1;set(a+(g-a)*(k<.5?2*k*k:1-2*(1-k)**2));if(k<1)raf=requestAnimationFrame(f);else done()};if(D)raf=requestAnimationFrame(f);else done()};
 const go=d=>{end();if(!begin(d))return;snd('page');run(d>0?1:0)};
 let g=null;
 A.onpointerdown=e=>{if(!e.isPrimary||e.button)return;end();const b=A.getBoundingClientRect();g={x:e.clientX,y:e.clientY-b.top,l:e.clientX-b.left,t:e.timeStamp,v:0,px:e.clientX,m:0};try{A.setPointerCapture(e.pointerId)}catch{}};
 A.onpointermove=e=>{if(!g||!e.isPrimary)return;const dx=e.clientX-g.x,dt=e.timeStamp-g.t;if(dt>0){g.v=.6*g.v+.4*(e.clientX-g.px)/dt;g.px=e.clientX;g.t=e.timeStamp}
  if(!g.m){if(Math.hypot(dx,e.clientY-A.getBoundingClientRect().top-g.y)<8)return;g.m=1}
  if(!T&&Math.abs(dx)>=8&&!g.no){if(begin(dx>0?1:-1)){T.s=g.y>H()/2?1:-1;snd('lift')}else g.no=1}
  if(T)set(T.d>0?dx/W()*1.05:1+dx/W()*1.05)};
 A.onpointerup=e=>{if(!g||!e.isPrimary)return;const q=g;g=null;if(T){const v=e.timeStamp-q.t>90?0:q.v,fwd=v>.35?1:v<-.35?0:T.d>0?+(T.p>.28):+(T.p>.72);if((T.d>0)===!!fwd)snd('page');run(fwd)}else if(!q.m)go(q.l<W()/2?1:-1)};
 A.onpointercancel=()=>{if(!g)return;g=null;if(T)run(T.d>0?0:1)};
 if(nav)nav.onclick=e=>{const b=e.target.closest('[data-p]');if(b&&!b.disabled)go(+b.dataset.p)};
 show();
 // 開いたときに、左下の端を少し持ち上げて、めくれることを知らせる
 return{at:()=>i,stop:end,hint:()=>{if(!calm&&n>1&&!T&&!g&&begin(1))run(.13,2600,()=>{if(T)run(0,2600)})}}}
// 写真と地図を描く
function draw(el,a){paper(el);for(const c of el.querySelectorAll('.pic'))photo(c,JSON.parse(c.dataset.p));const m=el.querySelector('.mapc');if(m)WU.map.print(m,a.map)}
// 新聞紙の地。細かい斑と繊維を1度だけ描いて、敷きつめる
let tex='';function paper(el){if(!tex){const c=document.createElement('canvas'),x=c.getContext('2d'),n=180;c.width=c.height=n;let s=7;const r=()=>(s=Math.imul(s,1664525)+1013904223|0,(s>>>0)/4294967296);for(let k=0;k<5200;k++){x.fillStyle=r()<.55?`rgba(70,60,40,${r()*.07})`:`rgba(255,255,250,${r()*.22})`;x.fillRect(r()*n|0,r()*n|0,1+r()*1.6,1+r()*1.3)}for(let k=0;k<60;k++){const a=r()*7,X=r()*n,Y=r()*n,l=3+r()*8;x.strokeStyle=`rgba(80,66,40,${.05+r()*.1})`;x.lineWidth=.6;x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+Math.cos(a)*l*.6,Y+Math.sin(a)*l*.3,X+Math.cos(a)*l,Y+Math.sin(a)*l);x.stroke()}tex=`url(${c.toDataURL()})`}el.querySelector('.np').parentNode.style.setProperty('--tx',tex)}
/* 戦闘画面の舞台を、音を止めて少しだけ進めた1枚を使う。車両や航空機は、その国のスキルに合わせて出す。小さめに撮って引き伸ばし、網点で刷る
 p:go 前線へ向かう部隊 calm 静かな前線 war 戦い won 旗を立てた自軍 lost 敵の旗 */
const ZOOM=.6;
function photo(cv,a){const s=S(),n=a.n||me(),foe=a.foe,R=WU.regs(n),near=R.find(i=>WU.nb(i).some(j=>s.R[j].o===foe)),i=a.i>=0?a.i:near??(s.N[n].cap>=0?s.N[n].cap:M.findIndex((r,j)=>s.own0[j]===n));
 const kit=WU.kitOf;
 const alone=a.p==='go'||a.p==='calm',end=a.p==='won'||a.p==='lost',won=a.p!=='lost',out=WU.snd.out,w=cv.clientWidth,h=cv.clientHeight,t=document.createElement('canvas');if(!w||!h)return;t.style.cssText=`position:absolute;visibility:hidden;left:0;top:0;width:${w*ZOOM}px;height:${h*ZOOM}px`;cv.parentNode.append(t);WU.snd.out=()=>null;
 try{const v=WU.battleScene(t,{t:M[i].t,seed:i,sea:!!a.sea,navy:!!a.sea,atkL:a.sea&&a.atk!==undefined?!!a.atk:won,col:[NAT[n][2],NAT[foe][2]],kit:[kit(n),alone?[]:kit(foe)],men:[a.p==='calm'?2500:1e4,alone?0:1e4],took:end,calm:true}),st={dt:.1,sp:1,p:alone?.12:.5,fr:.5,mf:[1,1],al:1,ar:1,over:false,winL:won};
  for(let k=0;k<(alone?8:18);k++)v.frame(st);if(end){Object.assign(st,{over:true,fr:won?.8:.2,mf:won?[1,.2]:[.2,1]});for(let k=0;k<22;k++)v.frame(st)}
  halftone(t,cv,w,h)}finally{WU.snd.out=out;t.remove()}}
// 明るさをそろえ、斜めに並ぶ網点に置きかえる
function halftone(t,cv,w,h){const d=Math.min(3,G.devicePixelRatio||1),W=Math.round(w*d),H=Math.round(h*d),x=cv.getContext('2d',{willReadFrequently:true});cv.width=W;cv.height=H;x.imageSmoothingEnabled=false;x.drawImage(t,0,0,W,H);const I=x.getImageData(0,0,W,H),D=I.data,hist=new Uint32Array(256),L=new Uint8Array(W*H);
 for(let k=0,j=0;j<L.length;k+=4,j++){L[j]=(D[k]*77+D[k+1]*150+D[k+2]*29)>>8;hist[L[j]]++}
 let lo=0,hi=255,q=0;while((q+=hist[lo])<L.length*.02)lo++;q=0;while((q+=hist[hi])<L.length*.03)hi--;const f=2*Math.PI/(2.7*d)*Math.SQRT1_2,cu=new Float32Array(W+H),cv2=new Float32Array(W+H);for(let k=0;k<W+H;k++){cu[k]=Math.cos(k*f);cv2[k]=Math.cos((k-H)*f)}
 for(let y=0,j=0,k=0;y<H;y++)for(let X=0;X<W;X++,j++,k+=4){const v=Math.pow(Math.max(0,Math.min(1,(L[j]-lo)/(hi-lo||1))),.8),e=.5+.24*(cu[X+y]+cv2[X-y+H]),dot=Math.max(0,Math.min(1,(v-e)*4+.5)),z=v*.42+dot*.58;D[k]=30+z*206;D[k+1]=28+z*204;D[k+2]=25+z*198}
 x.putImageData(I,0,0)}
Object.assign(N,{html,fit,split,dans,wrap,phrase,book,draw});
})(globalThis);
