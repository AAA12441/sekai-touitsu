// 新聞の組版。文字の並べ方(禁則・縦中横・字詰め)と、記事を紙面の升目へ割り付ける計算。画面には触れない。画面に置くのは newspage.js
(function(G){'use strict';const WU=G.WU,N=WU.news,len=x=>[...x].length;
/* ---- 文字 ---- */
// 縦書きに使えない字を置きかえる。2桁の数は縦中横(1字ぶんの印 U+E000〜E063 にして、描くときに2字へ戻す)、3桁以上は漢数字を並べ、1桁と英字とかっこは全角にする
const KD='〇一二三四五六七八九',tate=x=>x.replace(/\d[\d,]*(?:\.\d+)?/g,n=>{const m=n.replace(/,/g,'');return/\./.test(m)||m.length>2?[...m].map(c=>c==='.'?'・':KD[c]).join(''):m.length===2?String.fromCharCode(0xE000+ +m):String.fromCharCode(0xFF10+ +m)}).replace(/[A-Za-z()?!%+&\/:]/g,c=>String.fromCharCode(c.charCodeAt(0)+0xFEE0)).replace(/ /g,'　');
// 印を、画面に出す形に戻す。U+E100+n は、地図の番号と同じ丸い数字
const show=x=>x.replace(/[\uE000-\uE0FF]/g,c=>`<span class="tcy">${String(c.charCodeAt(0)-0xE000).padStart(2,'0')}</span>`).replace(/[\uE100-\uE1FF]/g,c=>`<i class="no">${c.charCodeAt(0)-0xE100}</i>`);
const HEADC='、。」』)）】〉・＝ーぁぃぅぇぉっゃゅょァィゥェォッャュョヮヵヶ々?!？！%％',TAILC='「『(（【〈　',NUM=/[〇一二三四五六七八九十百千万億兆・\d０-９.,約第\uE000-\uE063]/,HIRA=/[ぁ-ん]/,KANJI=/[一-龠々〇]/,KATA=/[ァ-ヶー・＝]/,seg=G.Intl&&Intl.Segmenter?new Intl.Segmenter('ja',{granularity:'word'}):null,memo=new Map();
// x の各文字の前で行を変えるときの悪さ。0:文節の切れ目 2:語の切れ目 7:語の途中 Infinity:切れない
function breaks(x){if(memo.has(x))return memo.get(x);const X=[...x],W=new Set();if(seg){let k=0;for(const w of seg.segment(x)){W.add(k);k+=len(w.segment)}}
 const B=X.map((c,i)=>{const p=X[i-1];if(!i||HEADC.includes(c)||TAILC.includes(p))return Infinity;if('、。」』)）】〉'.includes(p)||'「『(（【〈'.includes(c))return 0;
  if('っッ'.includes(p))return 30;
  if(NUM.test(p)&&(NUM.test(c)||KANJI.test(c)||/[かつ]/.test(c)))return 22; // 数と、数え方の字
  if(p==='番'&&c==='目'||p==='か'&&c==='月'||p==='か'&&c==='国')return 22;
  if(KATA.test(p)&&/[県州軍人国市道省区島側]/.test(c))return 9;
  if(KATA.test(p)&&KATA.test(c))return p==='・'||p==='＝'?4:22;
  if(p==='の'&&/[あこそ]/.test(X[i-2])&&(i<3||!/[ぁ-ん]/.test(X[i-3])||B0(X[i-3]))&&KANJI.test(c))return 5; // 「あの人」「この町」
  if(HIRA.test(p)&&!HIRA.test(c))return/[おご]/.test(p)&&(i<2||W.has(i-1)||B0(X[i-2]))?9:KANJI.test(c)&&/[いきぎしちびみりえけげせてねべめれ]/.test(p)&&KANJI.test(X[i-2]||'')&&!/[てで]/.test(p)&&HIRA.test(X[i+1]||'')&&!/[はがをにのもと]/.test(X[i+1])?5:/[間方中上下前後所時者]/.test(c)&&!KANJI.test(X[i+1]||'')?3:0; // 「お持ち」「向き合う」「持ちの方」は、できるだけ離さない
  if(HIRA.test(c))return HIRA.test(p)?W.has(i)&&!/[はがをにのもとでへやか]/.test(c)?3:14:18; // 送りがなと助詞は、前の字につける
  return W.has(i)?2:14});if(memo.size>400)memo.clear();memo.set(x,B);return B}
const B0=c=>c&&'をにのはがもとで、。'.includes(c);
/* 縦書きの文 x を、1行 c 字までの行に分ける。字の間の広がりと切れ目の悪さの合計が一番小さい分け方を選び、最後の行に1、2字だけ残るのも避ける。返すのは各行の文字列で、bad は1行あたりの悪さ
 sq:行に c 字より多く入れてよいか。句読点とかっこの半分は空きなので、そこを詰めて2字まで追い込む */
const CLOSE='、。」』）】〉',OPEN='「『（【〈';
// i から j の前までの行で、詰められる量(字)
const room=(A,Z,i,j)=>(A[j-1]-A[i])*.5+(Z[j-1]?.5:0);
function wrap(x,c,sq){const X=[...x],n=X.length,Q=breaks(x),B=sq?Q.map((b,i)=>b<Infinity?b*(b!==22?.4:KATA.test(X[i])?.8:1.4):b):Q,D=[[0,0]],A=[0],Z=X.map(k=>CLOSE.includes(k));for(let i=0;i<n;i++)A.push(A[i]+(Z[i]||OPEN.includes(X[i+1]||' ')?1:0));
 for(let j=1;j<=n;j++){let b=null;if(j===n||B[j]<Infinity)for(let i=j-1;i>=Math.max(0,j-c-(sq?2:0));i--){if(!D[i])continue;const k=j-i,over=k-c;let s;if(over>0){if(over>room(A,Z,i,j))continue;s=D[i][0]+.5+(over-(Z[j-1]?.5:0))*7+(j===n?0:B[j])}else{const r=(c-k)/c;s=D[i][0]+.5+(j===n?(k<3&&i?18-k*4:0):r*r*230+(r>.25?60+(r-.25)*500:r>.18?14:0)+B[j])}if(!b||s<b[0])b=[s,i]}D[j]=b}
 const o=[];if(!D[n])return X.length?[...Array(Math.ceil(n/c))].map((_,i)=>X.slice(i*c,i*c+c).join('')):[];for(let j=n;j>0;j=D[j][1])o.unshift(X.slice(D[j][1],j).join(''));o.bad=D[n][0]/Math.max(1,o.length);return o}
/* 字の間を広げずに分ける。人の声や肩書きのような短い文に使う。行の数を一番少なくしたうえで、「・」やかっこ、文節の切れ目で分け、行の長さもそろえる
 flat:長さをそろえなくてよい */
function ragged(x,c,flat){const X=[...x],n=X.length,B=breaks(x),D=[[0,0]];if(n<=c)return n?[x]:[];const avg=n/Math.ceil(n/c);for(let j=1;j<=n;j++){let b=null;if(j===n||B[j]<Infinity)for(let i=j-1;i>=Math.max(0,j-c);i--){if(!D[i])continue;const k=j-i,p=X[j-1],s=D[i][0]+40+(j===n?0:p==='・'||'（('.includes(X[j])?0:B[j]===0?1:B[j]>=14?48:B[j]+3)+(flat?k<2?6:0:((k-avg)/c)**2*14)+(k<3&&!flat?6:0);if(!b||s<b[0])b=[s,i]}D[j]=b}
 if(!D[n])return wrap(x,c);const o=[];for(let j=n;j>0;j=D[j][1])o.unshift(X.slice(D[j][1],j).join(''));return o}
// 短い文は ragged、長い文は wrap で分け、描く形にして返す
function soft(x,c){const n=len(x);if(n<=c*2){const R=ragged(x,c);if(R.length<=2)return R.map(show)}const W=wrap(x,c,1);return W.map((t,i)=>line(t,c,i===W.length-1))}
// 1行を描く形にする。短い行は字の間を広げ、長い行は句読点とかっこの空きを詰めて、行の終わりをそろえる。end:段落の最後の行
function line(x,c,end){const X=[...x],k=X.length;if(k>c){let need=k-c-(CLOSE.includes(X[k-1])?.5:0);const at=[];X.forEach((q,i)=>{if(i<k-1&&(CLOSE.includes(q)||OPEN.includes(X[i+1])))at.push(i)});if(need<=0||!at.length)return show(x);const m=(-need/at.length).toFixed(3);return X.map((q,i)=>at.includes(i)?`<span style="letter-spacing:${m}em">${show(q)}</span>`:show(q)).join('')}
 if(end||k===c||k<2)return show(x);return`<span style="letter-spacing:${((c-k)/(k-1)).toFixed(4)}em">${show(X.slice(0,-1).join(''))}</span>${show(X[k-1])}`}
// 長い文を、文の終わりで段落に分ける。どの段落も頭を1字下げる
function paras(x){const P=[];let q='',left=len(x);for(const s of x.match(/(?:「[^」]*」|『[^』]*』|（[^）]*）|[^。])*。?/g)||[]){if(!s)continue;q+=s;left-=len(s);if(len(q)>=78&&left>=48){P.push(q);q=''}}if(q)P.push(q);return P.map(p=>/^[【「]/.test(p)?p:'　'+p)}
// 横書きの文。文節の切れ目だけに、行を変えてよい印を入れる。長い文節は語の切れ目でも変えてよい
function phrase(x){const X=[...x],B=breaks(x),o=[];let a=0;const cut=i=>{o.push(X.slice(a,i).join(''));a=i};for(let i=1;i<X.length;i++){if(B[i]===0)cut(i);else if(B[i]<5&&i-a>=7)cut(i)}cut(X.length);return o}
/* ---- 見出し ---- H:見出しの列 h:使える高さ max:一番大きい字 pad:左右の余白の合計
 字の大きさは max から下げていき、高さの埋まり方と列の数がつり合うところを選ぶ。長い名前は、語の切れ目で列を分ける。返すのは {s:字の大きさ,L:[[文字,字下げ]],w:幅} */
const LEAD=1.16;
function heads(H,h,max,min=17,pad=8,loose=0){let b=null;const all=len(H.join('')),sets=[H];if(H.length>1&&all<=8)sets.push([H.join('')]);
 for(const T of sets)for(let s=max;s>=min;s-=s>40?2:1){const c=Math.floor(h/s);let L=[],bad=0;for(const t of T){const n=len(t);if(n<=c){L.push(t);continue}if(c<3){bad=1e9;break}// 列の数を変えずに、長さがそろい、語の切れ目で分かれる字数をさがす
   const B=breaks(t),m=Math.ceil(n/c);let e=null;for(let d=Math.ceil(n/m);d<=c;d++){const W=wrap(t,d);if(W.length>m)continue;let at=0,z=0;for(const w of W){if(at)z+=B[at]>4?B[at]:B[at]*.5;at+=len(w);if(len(w)<2)z+=20}z+=(1-Math.min(...W.map(len))/Math.max(...W.map(len)))*2;if(!e||z<e[0])e=[z,W]}if(!e){bad=1e9;break}bad+=e[0];L.push(...e[1])}
  if(bad>=(loose?1e9:7)||L.length>4)continue;const most=Math.max(...L.map(len)),step=L.length>1&&len(L[0])*s+s*.7<=h&&L.slice(1).every(t=>len(t)*s+s*.7<=h)?.7:0,w=L.length*s*LEAD+pad,z=1.7*(1-s/max)+.5*(1-(most+(step?.4:0))*s/h)+.22*(L.length-1)+bad*.14+(s<max*.68?1.2:0);if(!b||z<b.z-1e-9)b={z,s,L:L.map((t,i)=>[t,i?step:0]),w,fill:most*s/h}}
 if(b||loose)return b;return heads(H,h,Math.min(max,min+3),Math.min(min,14),pad,1)||{z:99,s:14,L:H.map(t=>[t,0]),w:H.length*14*LEAD+pad,fill:1}}
/* ---- 行を段へ流す ---- L:行の一覧。by が付いた行は前の行から離さず、top が付いた行は記事の頭なので次の行から離さない
 caps:各段に入る行数。返すのは {at:各段の最初の行の番号,e:余った行}。入りきらなければ null */
function pour(L,caps){const n=L.length,ok=p=>p>=n||!(L[p].by||L[p-1]&&L[p-1].top&&!L[p].top),at=[0];let p=0,e=0;for(const c of caps){if(p>=n){at.push(n);e+=c;continue}let q=Math.min(n,p+c);while(q>p&&!ok(q))q--;if(q===p)return null;e+=p+c-q;p=q;at.push(p)}return p<n?null:{at,e}}
/* ---- 割り付け ---- 紙面は、幅を行(p)、高さを段で区切った升目。g:{W:幅,H:高さ,F:字の大きさ,P:行の幅,T:段の間,B:記事の間}
 it:記事 {ty:'text' 縦書き / 'pic' 写真と地図 / 'fig' 横書きの表と図} */
const rise=(k,c,g)=>k*c*g.F+(k-1)*g.T; // k 段ぶんの高さ
// 1段の記事は、余りが出ないように、行の間をこの倍まで広げてよい
const wide=it=>it.box||it.sc?1.32:1.14,scale=(g,s)=>{const F=Math.round(g.F*s);return{...g,F,P:g.W/Math.floor(g.W/(F*1.48))}};
/* 縦書きの記事を、幅 w・高さ h に k 段で組む。pic:左上に入れる写真。見出しは右に立て、何段分にするかを選ぶ */
function block(it,w,h,k,g,pic=it.face){if(it.sc)g=g.sc||(g.sc=scale(g,it.sc));const bx=it.box?g.X:0,iw=w-2*bx,ih=h-2*bx,c=Math.floor((ih-(k-1)*g.T+.6)/k/g.F);if(c<(it.sc?7:8)||c>(it.box?20:17))return null;const L=it.flow(c);if(!L.length)return null;
 const th=(ih-(k-1)*g.T)/k,span=n=>n*th+(n-1)*g.T,full=Math.floor((iw+1)/g.P);if(L.length>full*k+1||full<4)return null;let b=null;
 const fits=pic?picWs(pic,iw,g):[0];
 for(let hk=1;hk<=Math.min(k,it.hmax||3);hk++){const hd=it.head(span(hk),k),hl=Math.max(1,Math.ceil((hd.w-4)/g.P));if(iw-hl*g.P<3*g.P)continue;
  for(const fw of fits)for(let fk=pic?1:0;fk<=(pic?Math.min(2,k):0);fk++){if(pic&&(!picOk(pic,fw*g.P-g.X,span(fk))))continue;const caps=[];for(let q=0;q<k;q++)caps.push(full-(q<hk?hl:0)-(q<fk?fw:0));if(caps.some(v=>v<2)||pic&&caps[0]<3)continue;const r=pour(L,caps);if(!r)continue;
   const area=g.P*th/(g.W*g.H)*100,e=k===1?Math.max(0,caps[0]-L.length*wide(it)):r.e,v=e*area,z=v+v*v*.09+r.at.slice(1,k).filter(p=>p>=L.length).length*4+hd.z*3+hl*g.P*span(hk)*(1-Math.min(1,hd.fill+.15))/(g.W*g.H)*80+(L.bad||0)*.25+(pic?picBad(pic,fw*g.P-g.X,span(fk)):0);
   if(!b||z<b.z)b={z,g,k,c,hk,hd,hw:iw-(full-hl)*g.P,fk,fw,caps,at:r.at,L,th,bx,w,h,pic}}}
 return b}
// 写真の幅の候補(行の数)と、その幅と高さで見られる形になるか
const caps=(p,w)=>p.cap?ragged(p.cap,Math.max(5,Math.floor(w/13))):[],capH=(p,w)=>p.cap?caps(p,w).length*17+7:0,picWs=(p,w,g)=>{if(p.face)return[Math.ceil((p.face+g.X)/g.P)];const n=Math.floor(w/g.P),o=[];for(let k=Math.ceil((p.map?150:118)/g.P);k<=n-4;k++)o.push(k);return o},picOk=(p,w,h)=>{if(p.face)return h>=p.face;const q=w/(h-capH(p,w));return h-capH(p,w)>=84&&q>=(p.world?1.5:p.map?.68:.82)&&q<=(p.world?2.6:2.5)},picBad=(p,w,h)=>{if(p.face)return 0;const q=w/(h-capH(p,w)),t=p.world?1.75:p.map?1.1:1.4;return Math.abs(Math.log(q/t))*2.2+Math.max(0,9-w*h/2600)*.35};
/* 記事 i から始まる帯(横いっぱいの1列)の候補。1つだけ、右と左に2つ、写真を食い込ませた1つ。{n:使う記事の数,h:高さ,fx:伸ばせる高さ,z:悪さ,cells:[{it,x:右からの位置,w,b}]} */
function bands(I,i,c,g){const o=[],a=I[i],b=I[i+1],K=[1,2,3,4,5,6].filter(k=>rise(k,c,g)<=g.H);if(!a)return o;const put=(n,h,fx,z,cells)=>o.push({n,h,fx,z,cells}),bh=k=>rise(k,c,g);
 if(a.ty==='text'){
  if(a.box){let q=null;for(let k=1;k<=4;k++)for(let d=10;d<=(k>2?14:19);d++){const h=rise(k,d,g)+2*g.X;if(h>g.H)break;const r=block(a,g.W,h,k,g);if(r){r.z+=Math.abs(d-(k>1?12:15))*.12;put(1,h,0,r.z,[{it:a,x:0,w:g.W,b:r}])}}}
  else for(const k of K){const r=block(a,g.W,bh(k),k,g);if(r)put(1,bh(k),0,r.z,[{it:a,x:0,w:g.W,b:r}]);if(b&&b.ty==='pic'&&!b.world&&a.pics!==false){const q=block(a,g.W,bh(k),k,g,b);if(q)put(2,bh(k),0,q.z-1.6,[{it:a,x:0,w:g.W,b:q}])}}
 }else if(a.ty==='pic'){const lo=Math.round(g.W*(a.world?.42:.4)),hi=Math.round(g.W*(a.world?.66:.7)),e=capH(a,g.W);if(lo+e<=g.H)put(1,lo+e,Math.max(0,Math.min(hi+e,g.H)-lo-e),1.2,[{it:a,x:0,w:g.W}]);
  if(b&&b.ty==='text'&&!b.box&&!a.world&&b.pics!==false)for(const k of K){const q=block(b,g.W,bh(k),k,g,a);if(q)put(2,bh(k),0,q.z-1.2,[{it:b,x:0,w:g.W,b:q}])}
 }else{const h=a.nh(g.W);if(h<=g.H)put(1,h,Math.min(a.rows*(a.cls==='force'?26:a.cls==='num'?20:13),g.H-h),.3,[{it:a,x:0,w:g.W}])}
 if(!b)return o;
 // 右と左に並べる。間は g.X の2倍で、まん中に縦の罫線を引く
 const gap=2*g.X-2,n=Math.floor((g.W-gap)/g.P);for(let r=4;r<=n-4;r++){const wa=r*g.P,wb=g.W-gap-wa,at=[0,wa+gap],P=[a,b],w=[wa,wb];if(P.some((p,j)=>p.ty==='fig'&&w[j]<p.min||p.ty==='pic'&&(p.world||w[j]<(p.map?150:118))||p.solo))continue;
  const tx=P.map(p=>p.ty==='text'),H=new Map;if(tx[0]||tx[1]){for(const k of K)H.set(bh(k),k)}else H.set(Math.max(...P.map((p,j)=>p.ty==='fig'?p.nh(w[j]):Math.round(w[j]*.8)+capH(p,w[j]))),0);
  for(const[h,k]of H){let z=-.8,ok=1;const cells=P.map((p,j)=>{if(!ok)return;if(p.ty==='text'){let q=null;for(const m of p.box||!k?[1,2,3,4]:[k]){const e=block(p,w[j],h,m,g);if(e&&(!q||e.z<q.z))q=e}if(!q)return ok=0;z+=q.z;return{it:p,x:at[j],w:w[j],b:q}}
    if(p.ty==='pic'){if(!picOk(p,w[j],h))return ok=0;z+=picBad(p,w[j],h)}else{const e=h-p.nh(w[j]);if(e<0)return ok=0;z+=Math.max(0,e-p.rows*9)*w[j]/(g.W*g.H)*100}return{it:p,x:at[j],w:w[j]}});if(ok)put(2,h,0,z,cells)}}
 return o.sort((p,q)=>p.z-q.z).slice(0,60)}
/* 面に分ける。I:記事の一覧(順は変えない) F:余白のある面の下に回せる小さな記事(コラムと広告) front:1面の頭の候補 [{n:使う記事の数,h,fx,z}]
 それぞれの面について、帯の積み方を全部ためし、余白と読みにくさの合計が一番小さい組み合わせを選ぶ。big:本文の字を、面ごとに何段まで大きくしてよいか(記事が少なくて余白が残る面で使う)
 返すのは [{c,rows:[帯],e:余り}] */
function plan(I,F,front,g,g1,big=0){const n=I.length,cs=[],gs=[g];for(let k=1;k<=big;k++)gs.push({...scale(g,(g.F+k)/g.F),sc:null});gs.forEach((q,k)=>{for(let c=9;c<=15;c++)cs.push(k*16+c)});const memo=new Map,get=(i,c)=>{const k=i*128+c;if(!memo.has(k))memo.set(k,bands(I,i,c%16,gs[c>>4]).map(b=>({...b,h:Math.ceil(b.h)})));return memo.get(k)};
 // 小さな記事だけの帯。c によらない
 const foot=F.map(f=>bands([f],0,12,g).sort((a,b)=>a.z-b.z).slice(0,6)),full=(1<<F.length)-1;
 // 記事 i から面を1つ作り、(次の記事,回した小さな記事) ごとに一番よい組み方を返す
 const page=(i,first,mask)=>{const best=new Map,H=first?g1.H:g.H;for(const c of cs){const w=Math.abs(c%16-12)*.35+(c>>4)*1.2;let S=new Map;const add=(M,j,y,fx,z,m,p,b)=>{const k=j*1e6+m*1e5+Math.round(y/5)*20+Math.min(9,Math.round(fx/20)),o=M.get(k);if(!o||z<o.z)M.set(k,{j,y,fx,z,m,p,b})};
   if(first)for(const f of front)add(S,f.n,f.h,f.fx,f.z+w,mask,null,f);else add(S,i,-g.B,0,w,mask,null,null);
   while(S.size){const T=new Map;for(const s of S.values()){for(const b of get(s.j,c)){const y=s.y+g.B+b.h;if(y<=H+.5)add(T,s.j+b.n,y,s.fx+b.fx,s.z+b.z+(s.b&&s.b.cells&&s.b.cells.length===b.cells.length&&b.cells.length>1?.5:0),s.m,s,b)}
     if(s.b||!first&&i>=n){const done=(q,m)=>{const R=H-q.y;let d=0;for(let t=q;t;t=t.p)d++;const w=Math.max(0,R-q.fx-d*8)/H*100,z=q.z+w*.55+w*w*.05+7,k=q.j*8+m,o=best.get(k);if(!o||z<o.z)best.set(k,{z,s:q,c,j:q.j,m,e:R})};if(s.b)done(s,s.m);
      // 面の下に、コラムや広告を回す
      const down=(q,from)=>{for(let f=from;f<F.length;f++)if(!(q.m>>f&1))for(const b of foot[f]){const y=q.y+g.B+b.h;if(y>H+.5)continue;const t={j:q.j,y,fx:q.fx,z:q.z+b.z*.6+(first?4:0),m:q.m|1<<f,p:q,b};done(t,t.m);down(t,f+1)}};down(s,0)}}
    S=T}}return best};
 // 後ろへ向かって、面の並び全体で一番よいものを選ぶ
 const order=[];for(let i=-1;i<=n;i++)for(let m=0;m<=full;m++)order.push([i,m]);
 const st=new Map([['-1|0',{z:0}]]);for(const[i,m]of order){const s=st.get(i+'|'+m);if(!s||i===n&&m===full)continue;for(const b of page(Math.max(0,i),i<0,m).values()){if(b.j===i&&b.m===m)continue;const k=b.j+'|'+b.m,o=st.get(k),z=s.z+b.z;if(!o||z<o.z)st.set(k,{z,p:s,b})}}
 let e=st.get(n+'|'+full);if(!e)return null;const out=[];for(;e.p;e=e.p){const rows=[];for(let s=e.b.s;s;s=s.p)if(s.b)rows.unshift(s.b);out.unshift({c:e.b.c,rows,e:e.b.e})}return out}
Object.assign(N,{tate,show,wrap,line,paras,phrase,breaks,heads,pour,block,plan,rise,capH,caps,ragged,soft,wide,len});
})(globalThis);
