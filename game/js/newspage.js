// 新聞の紙面。news.js が作った記事を1枚に組み、写真と地図を描く
(function(G){'use strict';const WU=G.WU,{NAT,M,nm,fmt}=WU,N=WU.news,S=()=>WU.S,me=()=>WU.S.me;
const len=x=>[...x].length,ymd=t=>`${2027+Math.floor(t/12)}年${t%12+1}月`,flag=c=>WU.mark(c,1),sum=(X,f)=>X.reduce((a,x)=>a+f(x),0);
const {tate,show,wrap,line,paras,phrase,breaks,heads,block,plan,rise,capH,caps,ragged,soft,wide}=N,mk=(c,L=[])=>{const e=document.createElement('div');e.className=c;e.append(...L);return e};
/* ---- 記事 ---- news.js の記事 {k:種類,…} を、組版の計算に渡す形に直す
 ty:'text' 縦書き。flow:1行の字数を渡すと行の一覧を返す head:高さを渡すと見出しを返す box:罫線で囲む
 ty:'pic' 写真と地図(大きさを変えられる) ty:'fig' 横書きの表と図(高さは中身で決まる) */
const once=f=>{const m=new Map;return k=>{if(!m.has(k))m.set(k,f(k));return m.get(k)}};
const hdr=(H,max,min,tag)=>once(h=>{const q=heads(H.map(tate),h,max,min,tag?38:10);return tag?{...q,tag,tw:q.w-30}:q});
const text=(h,x,o={})=>({ty:'text',h,x,head:hdr(h,o.max||30,o.min||18,o.tag),flow:once(c=>{const L=[];let bad=0,n=0;for(const q of paras(tate(x))){const W=wrap(q,c,1);bad+=W.bad;n++;W.forEach((w,i)=>L.push({t:line(w,c,i===W.length-1)}))}L.bad=bad/Math.max(1,n);return L}),...o});
// 小さな記事を並べたもの。one:1件を行の一覧に直す関数
const list=(h,L,one,o={})=>({ty:'text',list:1,h,L,one,head:hdr(h,o.max||26,o.min||17,o.tag),flow:once(c=>Object.assign(L.flatMap((l,i)=>one(l,c,L[i-1])),{bad:0})),...o});
const BY=13,byline=(x,c,fl='',F=FS)=>ragged(tate(x),Math.max(6,Math.floor(c*F/BY-(fl?2.2:.3))),1).map((w,i)=>({by:1,t:`<span class="nby">${i?'':fl}${show(w)}</span>`}));
// 人の声。「声」のあとに、話した人を小さく添える
const say=([x,w,fl,F],c)=>[...soft(tate(`「${x.replace(/。$/,'')}」`),c).map((t,i)=>({top:!i,st:!i,t:`<b>${t}</b>`})),...byline(w,c,fl,F)];
// 頭の字(月や番号)をつけ、2行目からは字を下げて並べる。k:下げる字数
const hang=(d,k,x,c)=>soft(tate(x),c-k).map((t,i)=>({top:!i,st:!i,t:(i?'　'.repeat(k):d)+t}));
// 年表。年が変わったところで、年を見出しにする
const entry=([d,x,q],c,p)=>{const y=/^(\d+)年/.exec(d),y0=p&&/^(\d+)年/.exec(p[0]),m=tate(d.replace(/^\d+年/,'')),L=hang(`<b class="ndt">${show(m)}</b>${'　'.repeat(Math.max(0,3-[...m].length))}`,3,x+(q?String.fromCharCode(0xE100+q):''),c);return y&&(!y0||y0[1]!==y[1])?[{top:1,st:1,t:`<b class="yy">${tate(y[1])}年</b>`},...L.map((l,i)=>i?l:{...l,st:0})]:L};
let nth=0;const news=([d,x,q],c,p)=>[...hang(`<b class="nb">${show(tate(String(nth=p?nth+1:1)))}</b>　`,2,`${x}(${d})`,c),...(q?byline(q,c):[])];
const pic=(o,cap)=>({ty:'pic',o,cap}),fig=(h,x,o={})=>({ty:'fig',h,x:`<h3>${h}</h3>${x}`,min:200,rows:0,...o});
// 2つの力を、左右に伸びる棒で比べる図。R:[[項目,左の値,右の値,数の書き方]] foot:下の説明
const duel=(h,l,r,R,foot)=>fig(h,`<div class="fh"><span>${l}</span><span>${r}</span></div>${R.map(([x,p,q,f])=>{const m=Math.max(p,q,1);return`<div class="fr"><b>${f(p)}</b><span>${x}</span><b>${f(q)}</b><i><u style="width:${p/m*100}%"></u></i><i><u style="width:${q/m*100}%"></u></i></div>`}).join('')}${foot?`<p class="lab">${foot}</p>`:''}`,{cls:'force',min:230,rows:R.length});
const BOX={
 art:a=>text(a.h,a.x,a.ed?{box:'ed',tag:'社説',max:28}:{max:a.top?38:30,min:19,hmax:a.top?3:2}),
 col:a=>text([a.h],a.x,{box:'col',max:20,min:16}),
 note:a=>text([a.h],a.x,{box:'note',max:22,min:16}),
 photo:a=>pic(a.ph,a.c),
 talk:a=>({...list([a.h],[[a.x,`${a.nm}将軍(${a.tr})`,'',FS*1.3]],say,{max:26}),sc:1.3,face:{face:104,c:a.c,g:a.g},pics:false}),
 voice:a=>list([a.h],a.L.map(([c,x])=>[x,nm(c),flag(c)]),say,{cls:'vc'}),
 vox:a=>list([a.h],a.L,say,{cls:'vc'}),
 time:a=>list([a.h.replace(/^(\d+年) /,'$1の')],a.L,a.n?news:entry,{cls:'tl',max:a.n?30:26}),
 terms:a=>list([a.h],a.L,(x,c)=>hang('◆',1,x,c),{cls:'tl',max:24}),
 rank:a=>fig(a.h,`<table class="rk"><tr><th scope="col">順位</th><th scope="col">国</th><th scope="col">経済力</th><th scope="col">地域</th></tr>${a.L.map(([k,c,v,r,d])=>`<tr class="${c===me()?'on':''}"><td>${k}<small>${d>0?`▲${d}`:d<0?`▼${-d}`:'―'}</small></td><th scope="row">${flag(c)}${nm(c)}</th><td>${fmt(v)}</td><td>${fmt(r)}</td></tr>`).join('')}</table><p class="lab">▲▼は、一年前からの順位の動き</p>`,{min:235,rows:a.L.length+1}),
 // 左右に伸びる棒で、自国と敵国を比べる
 force:a=>{const n=me();return duel('両軍の力',`${flag(n)}${nm(n)}`,`${a.E.length>1?`敵${a.E.length}か国`:nm(a.E[0])}${flag(a.E[0])}`,[['総兵力',WU.men(n),sum(a.E,WU.men),WU.man],['経済力',S().N[n].v,sum(a.E,c=>S().N[c].v),fmt],['地域',WU.regs(n).length,sum(a.E,c=>WU.regs(c).length),fmt]],a.E.length>1?`敵国:${a.E.slice(0,8).map(nm).join('、')}${a.E.length>8?`、ほか${a.E.length-8}か国`:''}`:'')},
 // 大戦の両方の側を比べる。f:engine.js の form
 sides:({h,f})=>duel(h,`${flag(f.h[0])}${f.n[0]}側`,`${f.n[1]}側${flag(f.h[1])}`,[['参戦国',...f.L.map(l=>l.length),fmt],['総兵力',...f.men,WU.man],['経済力',...f.eco.map(Math.round),fmt],['占領した敵地',...f.got,fmt]],`判定:${WU.formX(f)}`),
 // 大戦の参加国。国旗と名前を、側ごとに並べる
 roll:a=>fig(a.h,`<div class="roll">${a.L.map(([x,l],j)=>`<div><b class="${j?'':'k'}"><i>${x.replace(/([ァ-ヶー])(?=[一-龠])/,'$1<wbr>')}側</i><small>${l.length}か国</small></b>${l.slice(0,10).map(c=>`<span>${flag(c)}${nm(c)}</span>`).join('')}${l.length>10?`<small>ほか${l.length-10}か国</small>`:''}</div>`).join('')}</div>`,{min:260,rows:Math.max(...a.L.map(x=>Math.min(10,x[1].length)))}),
 wars:a=>fig('続いている戦争',a.L.map(([A,B,k,d])=>{const f=X=>`${flag(X[0])}<span>${nm(X[0])}${X.length>1?`など${X.length}か国`:''}</span>`;return`<div class="ww"><div>${f(A)}</div><em>対</em><div>${f(B)}</div><small>${k}か月目・${d?`戦死${WU.man(d)}人`:'大きな戦いはまだない'}</small></div>`}).join(''),{min:270,rows:a.L.length}),
 // 折れ線の図。Y:[[月,値]]。値は次の点まで続くので階段の形にする
 line:a=>{const Y=a.Y.filter((y,i)=>i===a.Y.length-1||a.Y[i+1][0]!==y[0]),t0=Y[0][0],t1=Math.max(t0+1,Y[Y.length-1][0]),v=Y.map(y=>y[1]),lo=Math.min(0,...v),hi=Math.max(1,...v),end=v[v.length-1];
  // 幅が変わっても字の大きさが変わらないように、紙面の幅で描く
  const svg=W=>{const w=Math.round(W),h=Math.round(Math.min(120,Math.max(84,W*.34))),X=t=>6+(t-t0)/(t1-t0)*(w-54),y=u=>10+(hi-u)/(hi-lo)*(h-20);let d=`M${X(t0)} ${y(v[0])}`;for(let i=1;i<Y.length;i++)d+=`H${X(Y[i][0]).toFixed(1)}V${y(v[i]).toFixed(1)}`;
   return`<svg class="gr" width="${w}" height="${h+18}" viewBox="0 0 ${w} ${h+18}" role="img" aria-label="${a.c}。はじめは${v[0]}、終わりは${end}"><path d="${d}V${y(0)}H${X(t0)}Z" fill="#1c1b1822"/><path d="M6 ${y(0)}H${w-46}" stroke="#1c1b18" stroke-width="1"/><path d="${d}" fill="none" stroke="#1c1b18" stroke-width="2.5"/><circle cx="${X(t1)}" cy="${y(end)}" r="4"/><text x="${w-40}" y="${y(end)+6}" class="n">${lo<0&&end>0?'+':''}${fmt(end)}</text><text x="4" y="${h+15}">${ymd(t0)}</text><text x="${w-44}" y="${h+15}" text-anchor="end">${ymd(t1)}</text></svg>`};
  return fig(a.h,'',{min:190,at:W=>`<h3>${a.h}</h3>${svg(W)}<p class="lab">${a.c}</p>`})},
 ads:a=>({ty:'fig',ad:1,solo:1,min:260,rows:0,x:`<div class="ads" role="group" aria-label="広告">${a.L.map(([h,x])=>`<div><small>広告</small><strong>${h}</strong><span>${x}</span></div>`).join('')}</div>`})};
const map=a=>({ty:'pic',map:1,world:a.mw,cap:a.mc});
// 数字の表(ui.js から HTML で届く)を、見出しごとに分ける
function tables(more){const d=document.createElement('div');d.innerHTML=more;const o=[];let q=null;for(const c of[...d.children]){if(!q||c.tagName==='H3'&&q.querySelector('h3')){q=document.createElement('div');o.push(q)}q.append(c)}return o.map(q=>({ty:'fig',x:q.innerHTML,min:q.querySelector('table')?200:215,rows:q.querySelectorAll('tr,.kv').length,cls:'num'}))}
// 紙面に載せるものの一覧。順番は news.js の記事の順
function items(a,more){const I=[],L=a.L||[];if(a.p)I.push(pic({p:a.p,n:me(),foe:a.foe,...a.ph},a.c));for(const x of L){if(x.k==='map'){if(a.map)I.push(map(a))}else if(x.k==='more'){if(more)I.push(...tables(more))}else I.push(Object.assign(BOX[x.k](x),{k:x.k}))}if(more&&!L.some(x=>x.k==='more'))I.push(...tables(more));return I}
/* ---- 組む前の紙面 ---- 記事を順に並べただけの形。組版ができないときは、これをそのまま上下に送って読む */
const plain=(a,more)=>{const L=a.L||[],P=x=>`<p>${x}</p>`,T=(h,x)=>`<section><h3>${Array.isArray(h)?h.join(''):h}</h3>${x}</section>`,F={art:x=>T((x.ed?'社説 ':'')+x.h.join(''),P(x.x)),col:x=>T(x.h,P(x.x)),note:x=>T(x.h,P(x.x)),talk:x=>T(x.h,P(`「${x.x}」${x.nm}将軍(${x.tr})`)),voice:x=>T(x.h,x.L.map(([c,q])=>P(`「${q}」${nm(c)}`)).join('')),vox:x=>T(x.h,x.L.map(([q,w])=>P(`「${q}」${w}`)).join('')),time:x=>T(x.h,x.L.map(([d,q])=>P(`${d} ${q}`)).join('')),terms:x=>T(x.h,x.L.map(P).join('')),photo:x=>P(x.c),map:()=>a.map?P(a.mc):'',more:()=>more?`<section>${more}</section>`:''};
 return L.map(x=>F[x.k]?F[x.k](x):`<section>${(q=>q.at?q.at(300):q.x)(BOX[x.k](x))}</section>`).join('')+(more&&!L.some(x=>x.k==='more')?`<section>${more}</section>`:'')};
// a:記事 t:発行した月 more:ゲームの数字の表
const html=(a,t,more)=>`<article class="np raw"><h2><small>${N.NAME[me()]} ${ymd(t)} ${a.k}</small>${a.b}</h2><p><b>${a.s}</b></p><p>${a.x}</p>${plain(a,more)}</article>`;
/* ---- 1面 ---- 号の種類ごとに、題字・大見出し・前文の置き方を変える。返すのは候補の一覧 {n:先に使う記事の数,h:高さ,fx:伸ばせる高さ,z:悪さ,draw:(入れ物,高さ)=>置く} */
let FS=15;
const at=(e,o)=>{for(const k in o)e.style[k]=typeof o[k]==='number'?o[k]+'px':o[k];return e},put=(el,c,h,o)=>{const e=mk(c);e.innerHTML=h;el.append(at(e,o));return e};
// 縦の題字。号外の札をのせた枠に、新聞の名前を立てる
const NW=50,plate=(h,k)=>{const nn=N.NAME[me()],b=k?28:0,s=Math.min(30,Math.floor((h-b-26)/len(nn)/1.1));return`${k?`<b class="ntag">${k}</b>`:''}<div class="npn" style="font-size:${s}px;height:${h-b}px"><span>${nn}</span></div>`};
// 横の題字。地紋の上に新聞の名前を置く
const banner=(W,h)=>{const nn=N.NAME[me()],n=len(nn),s=Math.min(h*.62,Math.floor((W-56)/n/1.12));return`<div class="npt" style="font-size:${s}px;height:${h}px"><span>${nn}</span></div>`};
const strip=(a,t,k=1)=>`<div class="npd"><span>${ymd(t)}</span><span>${a.no?`第${a.no}号`:''}</span>${k?`<b>${a.k}</b>`:'<span>臨時発行</span>'}</div>`;
// 縦の見出しの列。L:heads の L s:字の大きさ
const cols=(q,c='')=>`<h3 class="vh ${c}" style="font-size:${q.s}px;width:${q.tw||q.w}px">${q.L.map(([x,i])=>`<span${i?` style="padding-top:${i}em"`:''}>${show(x)}</span>`).join('')}</h3>`;
function front(a,t,I,g){const W=g.W,H=g.H,ext=a.k==='号外',H2=a.h2||a.h,out=[],kind=a.p||a.f,lost=kind==='lost',calm=kind==='calm',st=26,big=Math.min(1.25,H/560);
 const lead=(head,o={})=>({...text([],a.x,{cls:'lead',...o}),head,hmax:3,min:3});
 // 前文の組み方の候補。字は本文より一回り大きい。高さごとに一番よいものを残し、あとの記事と合うものを plan が選ぶ
 const gls=(H<340?[0,1,2,3]:a.p||a.map?[1,2,3]:[1,2,3,4,5]).map(k=>({...g,F:g.F+k,P:W/Math.floor(W/((g.F+k)*1.46))})),leads=(it,ks=[1,2,3])=>{const o=new Map;gls.forEach((gl,j)=>{for(const k of ks)for(let c=8;c<=17;c++){const h=rise(k,c,gl);if(h>H*(H<340?.88:.8))break;const b=block(it,W,h,k,gl);if(!b)continue;const z=b.z+Math.abs(c-12)*.1+j*.9,m=Math.round(h/16),q=o.get(m);if(!q||z<q.z)o.set(m,{h,z,b,it})}});return[...o.values()].sort((p,q)=>p.z-q.z).slice(0,18)};
 const world=I[0]&&I[0].world?I[0]:null;
 // 上から順に積む。P:[[高さ,描く関数]]
 const stack=(P,L,n=0,fx=0,z=0)=>{for(const l of L){const h=P.reduce((s,p)=>s+p[0],0)+l.h;if(h<=H)out.push({n,h,fx:Math.max(0,Math.min(fx,H-h)),z:l.z+z,draw:(el,hh)=>{let y=0;const add=hh-h;for(const[q,f,flex]of P){const e=q+(flex?add:0);f(el,y,e);y+=e}cell(el,l.it,0,W,y,l.h,l.b,g)}})}};
 const strp=[st+10,(el,y)=>put(el,'fx',strip(a,t,!ext),{top:y,left:0,width:W,height:st})];
 // 黒地に白抜きの横見出し。小さい行の下に、大きい行を置く
 const slab=(x,y2,c='',cap=96)=>{const n1=len(x),n2=len(y2),in_=W-26,s1=x&&Math.min(28*Math.min(1,big+.1),Math.floor(in_/n1/1.02)),s2=Math.min(cap*Math.min(1,big),Math.floor(in_/n2/1.03)),h=Math.round(s1*1.25+s2*1.14+22);return[h+11,(el,y)=>put(el,'slab '+c,`<h2>${x?`<span style="font-size:${s1}px">${x}</span>`:''}<strong style="font-size:${s2}px;letter-spacing:${Math.min(.28,(in_/s2-n2)/Math.max(1,n2)*.6).toFixed(3)}em">${y2}</strong></h2>`,{top:y,left:0,width:W,height:h})]};
 const title=(h=52)=>[h+5,(el,y)=>put(el,'fx',banner(W,h),{top:y,left:0,width:W,height:h})];
 const mapAt=h=>[h+capH(world,W)+12,(el,y,e)=>picture(el,world,0,W,y,e-12),1];
 // 題字と見出しを右に立て、左と下に前文を流す
 const hd=(tag,f)=>once(h=>{const q=f(h),ts=tag===null?99:(h-(tag?54:26))/len(N.NAME[me()])/1.1;return{...q,z:q.z+(ts<13?60:ts<17?6:0),w:q.w+(tag===null?0:NW+10),html:(tag===null?'':`<div class="mast">${plate(h,tag)}</div>`)+q.html}});
 const sub=(h,m=24)=>{const q=heads([tate(a.s)],h,m,16,14);return{...q,html:cols(q,'nsub')}};
 // 横向きのスマホのように背の低い画面では、見出しも題字と同じ高さに立てて、紙面の幅を使う
 if(H<340)for(const[m,n,z]of[[40,20,0],[26,17,12]])stack([strp],leads(lead(hd(ext?'号外':'',h=>{const q=heads((lost||calm||a.p==='won'||!a.h2?a.h:H2).map(tate),h,m,m/2,10),u=sub(h,n);return{w:q.w+u.w,z:q.z,fill:q.fill,html:cols(q,lost?'lost':calm?'calm':'won')+u.html}}))),0,0,z);
 else if(ext&&a.L&&(kind==='go'||!kind&&/宣戦|参戦/.test(a.b))){ // 開戦:横の大見出しを黒くつぶし、すぐ下に題字と前文
  stack([strp,slab(H2[0],H2[1])],leads(lead(hd('号外',h=>sub(h)))));
 }else if(ext){ // 終戦:縦の大見出し。勝てば太いゴシック、講和なら静かな明朝、負ければ黒い枠
  const face=lost?'lost':calm?'calm':'won',giant=(h,room,cap)=>{const[x,y]=[tate(H2[0]),tate(H2.slice(1).join(''))],q=heads([x],h,Math.min(38,cap*.5),19,8),s=Math.min(cap,Math.floor(h/len(y)/1.03),room-q.w-8),u=sub(h,22);return s<34?{w:9e3,z:99,s:0,html:''}:{w:q.w+s*1.08+8+u.w,z:q.z*.6,s,fill:Math.min(1,len(y)*s/h),html:cols(q,face)+`<h2 class="vh giant ${face}" style="font-size:${s}px;width:${s*1.08+8}px"><span>${y}</span></h2>`+u.html}};
  const one=lead(hd('号外',h=>giant(h,W*.62,92)));stack([strp],leads(one,[2,3]),0,0,2);
  const two=lead(()=>({w:0,z:0,fill:1,html:''}));for(const r of[.3,.36,.42,.48]){const h=Math.round(H*r),q=giant(h,W-NW-10-44,170);if(!q.s)continue;stack([strp,[h+15,(el,y)=>put(el,'crown '+face,`<div class="mast">${plate(h,'号外')}</div>${q.html}`,{top:y,left:0,width:W,height:h})]],leads(two,[1,2]),0,0,(1-q.fill)*3+Math.abs(r-.42)*4)}
 }else if(/世界大戦|世界統一/.test(a.k)){ // 世界大戦と世界統一:横の題字、黒い大見出し、世界地図
  const P=[title(48),strp,slab(H2[0],H2[1],/終/.test(a.b)?'end':'')];for(const r of world?[.4,.46]:[0])stack(world?[...P,mapAt(Math.round(W*r))]:P,leads(lead(hd(null,h=>sub(h,26)))),world?1:0,W*.14);
  if(world)stack(P,leads(lead(hd(null,h=>sub(h,26)))),0,0,6); // 背の低い画面では、地図を2面へ回す
 }else{ // 特報、年始の特別号、政治特集:横の題字の下に、縦の見出しを立てる
  const yr=a.k==='年始特別号',m=yr?44:50,h3=h=>{const q=heads(a.h.map(tate),h,m,20,10),u=sub(h,20);return{w:q.w+u.w,z:q.z,fill:q.fill,html:cols(q,'won')+u.html}},hz=Math.min(yr?40:24,Math.floor((W-20)/len(a.b)/1.03)),bar=[Math.round(hz*1.3)+(yr?24:19),(el,y)=>put(el,yr?'nbar yr':'nbar',`<h2 style="font-size:${hz}px">${a.b}</h2>`,{top:y,left:0,width:W,height:Math.round(hz*1.3)+(yr?13:9)})];
  const P=[title(yr?62:50),strp,...(yr?[[24,(el,y)=>put(el,'idx','',{top:y-5,left:0,width:W,height:20})]]:[]),bar],L=leads(lead(hd(null,h3)));if(world)for(const r of[.44,.5])stack([...P,mapAt(Math.round(W*r))],L,1,W*.14);stack(P,L,0,0,world?2:0)}
 return out}
/* ---- 紙面に置く ---- x:右からの位置 */
function picture(el,p,x,w,y,h){const ch=capH(p,w),f=document.createElement('figure');at(f,{right:x,top:y,width:w,height:h});f.innerHTML=`<canvas class="${p.map?'mapc':'pic'}" role="img" aria-label="${p.map?'地図。':''}${p.cap}" style="height:${h-ch}px"></canvas><figcaption>${caps(p,w).map(l=>`<span>${l}</span>`).join('')}</figcaption>`;if(!p.map)f.firstChild.dataset.p=JSON.stringify(p.o);el.append(f)}
function cell(el,it,x,w,y,h,b,g){if(b)g=b.g;if(it.ty==='pic')return picture(el,it,x,w,y,h);
 if(it.ty==='fig'){const s=document.createElement('section');s.className='fg '+(it.cls||'');s.innerHTML=it.at?it.at(w):it.x;at(s,{right:x,top:y,width:w,height:h});phrases(s);if(it.rows)s.style.setProperty('--row',Math.max(0,Math.min(it.cls==='force'?13:it.cls==='num'?10:7,(h-it.nh(w))/it.rows/2))+'px');el.append(s);return}
 const s=document.createElement('section'),B=b.bx;s.className=`tx ${it.box?'box '+it.box:''} ${it.cls||''} ${it.list?'li':''}`;at(s,{right:x,top:y,width:w,height:h});const span=n=>n*b.th+(n-1)*g.T,iw=w-2*B;
 // 見出し
 if(b.hd.html!==undefined)put(s,'nhd',b.hd.html,{right:B,top:B,width:b.hw,height:span(b.hk)});else put(s,'nhd',(b.hd.tag?`<b class="edl">${b.hd.tag}</b>`:'')+cols(b.hd),{right:B,top:B,width:b.hw,height:span(b.hk)});
 if(b.pic){const p=b.pic,fw=b.fw*g.P-g.X;if(p.face){const f=put(s,'nfc',WU.face(p.c,p.g),{left:B,top:B,width:p.face,height:p.face})}else picture(s,p,iw-fw+B,fw,B,span(b.fk))}
 // 本文。段ごとに置く。見出しの下の段は、幅いっぱいを使う
 b.caps.forEach((cap,q)=>{const L=b.L.slice(b.at[q],b.at[q+1]),under=q<b.hk,full=cap+(q<b.fk?b.fw:0),pt=b.k===1?g.P*Math.max(1,Math.min(wide(it),cap/Math.max(1,L.length))):under?g.P:iw/full,top=B+q*(b.th+g.T);
  if(q&&L.length)put(s,'dr','',{right:B+(q<b.hk?b.hw:0),left:B+(q<b.fk?b.fw*g.P:0),top:top-Math.ceil(g.T/2)-.5});if(!L.length)return;const p=document.createElement('p');p.innerHTML=L.map((l,i)=>`<span${l.st&&i?' class="nst"':''}>${l.t}</span>`).join('');at(p,{right:B+(under?b.hw:0),top,width:cap*pt+2,height:b.th+2,fontSize:g.F,lineHeight:pt+'px'});p.style.setProperty('--pt',pt+'px');s.append(p)});el.append(s)}
// 横書きの文。文節の切れ目に、行を変えてよい印を入れる
function phrases(A){const L=[];for(const q of A.querySelectorAll('h3,p,small,.ads :is(span,strong),.kv span'))for(const t of q.childNodes)if(t.nodeType===3&&len(t.data)>4)L.push(t);for(const t of L){const f=[];phrase(t.data).forEach((x,i)=>{if(i)f.push(document.createElement('wbr'));f.push(x)});t.replaceWith(...f)}}
// 入りきらない記事を2つに分ける。文章は文の終わりで、一覧と表は1件ごとに切る
function halve(it,r=.5){const h=[[].concat(it.h||[]).join('').replace(/（続き）$/,'')+'（続き）'];
 if(it.list&&it.L.length>1){const k=Math.ceil(it.L.length*r),f=(H,L)=>({...it,...list(H,L,it.one,{max:22,min:16}),cls:it.cls,k:it.k});return[{...it,...f(it.h,it.L.slice(0,k)),head:it.head},f(h,it.L.slice(k))]}
 if(it.ty==='text'&&!it.list){const P=it.x.match(/[^。]*。[」』]?|[^。]+$/g)||[],n=len(it.x);let k=0,q=0;while(k<P.length-1&&q+len(P[k])<n*.55)q+=len(P[k++]);if(!k)return null;const o={box:it.box,tag:it.tag,hmax:it.hmax,k:it.k};return[{...text(it.h,P.slice(0,k).join(''),o),head:it.head},text(h,P.slice(k).join(''),{...o,max:20,min:15})]}
 // 左右に並ぶ2つの陣営の国の一覧。どちらの列も、同じ段で分ける
 if(it.k==='roll'&&!it.at){const[d,e]=[0,1].map(()=>{const x=document.createElement('div');x.innerHTML=it.x;return x}),C=x=>[...x.querySelectorAll('.roll>div')].map(c=>[...c.querySelectorAll(':scope>span')]),n=Math.max(...C(d).map(c=>c.length)),k=Math.ceil(n/2);if(n<4)return null;d.querySelectorAll('.roll>div').forEach(c=>{const L=[...c.querySelectorAll(':scope>span')];if(L.length>k){L.slice(k).forEach(x=>x.remove());const m=c.querySelector(':scope>small');if(m)m.remove()}});C(e).forEach(c=>c.length>k?c.slice(0,k).forEach(x=>x.remove()):c[0]&&c[0].parentNode.replaceChildren());const t=e.querySelector('h3');if(t)t.textContent=t.textContent.replace(/（続き）$/,'')+'（続き）';return[{...it,x:d.innerHTML,rows:k,nh:null},{...it,x:e.innerHTML,rows:n-k,nh:null}]}
 if(it.ty==='fig'&&!it.at&&it.rows>3){const d=document.createElement('div');d.innerHTML=it.x;const R=[...d.querySelectorAll('tr,.kv')],k=Math.ceil(R.length/2);if(R.length<4)return null;const e=d.cloneNode(true),Q=[...e.querySelectorAll('tr,.kv')];R.slice(k).forEach(r=>r.remove());Q.slice(R[0].tagName==='TR'?1:0,k).forEach(r=>r.remove());for(const x of d.querySelectorAll('p.lab'))x.remove();const t=e.querySelector('h3');if(t)t.textContent+='（続き）';return[{...it,x:d.innerHTML,rows:k,nh:null},{...it,x:e.innerHTML,rows:Q.filter(r=>e.contains(r)).length,nh:null}]}
 return null}
/* 新聞を組む。el:紙面の入れもの。返すのは面の数。組めないときは 0 を返し、元の記事をそのまま残す */
const HD=30;
function fit(el,a,t,more){const A=el.querySelector('.np'),box=A.parentNode;box.style.removeProperty('--cut');let W0=A.clientWidth,H=A.clientHeight-7;const pad=W0<330?10:14,W=W0-2*pad,F0=W<290?14:W>=520?16:15,FR=a.p==='lost'?7:0; // FR:負けた号の1面を囲む黒い枠の分
 // 本文の字の大きさ fs で組んでみる。返すのは {P:面の並び,g:升目}
 const make=fs=>{FS=fs;const n=Math.floor(W/(FS*1.5)),g={W,H:H-HD,F:FS,P:W/n,T:11,B:19,X:10},g1={...g,H:H-2*FR};
 // 横書きの表と図の高さは、紙面と同じ幅の見えない入れ物に入れて測る
 const room=mk('pg on');room.style.visibility='hidden';A.append(room);const size=it=>once(w=>{const s=document.createElement('section');s.className='fg '+(it.cls||'');s.style.width=w+'px';s.innerHTML=it.at?it.at(w):it.x;phrases(s);room.append(s);const h=s.scrollWidth>w+1?1e9:Math.ceil(s.offsetHeight);s.remove();return h});
 let I=items(a,more);for(const it of I)if(it.ty==='fig')it.nh=size(it);
 const small=I.filter(it=>it.k==='col'||it.k==='ads');I=I.filter(it=>!small.includes(it));
 // どの組み方でも1面に入らない記事は、先に分ける
 for(let k=0,c=0;k<I.length&&c<40;k++){const it=I[k];const ok=it.ty==='pic'||(it.ty==='fig'?it.nh(W)<=g.H:[1,2,3,4,5].some(m=>{for(let c=10;c<=14;c++){const h=rise(m,c,g)+(it.box?20:0);if(h<=g.H*.94&&block(it,W,h,m,g))return 1}return 0}));if(ok)continue;const q=halve(it);if(!q)continue;q.forEach(x=>{if(x.ty==='fig')x.nh=size(x)});I.splice(k,1,...q);k--;c++}
 const spare=q=>Math.max(0,q.e-q.rows.reduce((u,r)=>u+(r.fx||0)+9,0))/H,rate=P=>P.reduce((s,q)=>s+spare(q)+spare(q)**2*4,0)/P.length,set=(I,big=0)=>plan(I,small,front(a,t,I,g1),g,g1,big);let P=set(I),big=0;const loose=P=>P&&P.some(q=>spare(q)>.13);
 // 余白の目立つ面があれば、面ごとに本文の字を少し大きくすることも考えて選び直す
 if(loose(P)){const Q=set(I,big=2);if(Q&&rate(Q)<rate(P))P=Q}
 // 大きな余白が残る面があれば、次の面の頭の記事を2つに分けて、前の半分をそこへ流す。最後の面なら、前の面の終わりの記事を分けて、後ろの半分をもらう。1つの記事を分けるのは1度だけで、同じ面に前後が並ぶなら分けない。声の一覧は人数が残っていればもう一度分けてよい。よくならなければ元のまま。6回まで
 for(let k=0,no=new Set;P&&k<6;k++){const j=P.findIndex((q,i)=>P.length>1&&spare(q)>.13&&!no.has(i));if(j<0)break;const last=j===P.length-1,R=P[last?j-1:j+1].rows,E=R[last?R.length-1:0].cells||[],c=(E[last?E.length-1:0]||{}).it,i=c?I.indexOf(c):-1;let ok=0;for(const r of c&&c.list&&c.L.length>4?[.5,last?.7:.3]:[.5]){const q=i>=0&&!c.box&&(!c.cut||c.list&&c.L.length>3)&&c.ty!=='pic'&&halve(c,r);if(!q)break;q.forEach(x=>{x.cut=1;if(x.ty==='fig')x.nh=size(x)});const J=[...I.slice(0,i),...q,...I.slice(i+1)],Q=set(J,big);if(Q&&rate(Q)<rate(P)-.01&&Q.length<=P.length&&!Q.some(p=>q.every(x=>p.rows.some(r=>(r.cells||[]).some(e=>e.it===x))))){I=J;P=Q;ok=1;break}}if(!ok)no.add(j)}
 if(loose(P)&&I.length<8){const Q=set(I,4);if(Q&&rate(Q)<rate(P))P=Q}
 room.remove();return P&&{P,g}};
 const best=make(F0);if(!best)return 0;const{P,g}=best;
 // 大きな画面で記事が少なく、どの面にも余白が残るときは、その分だけ紙の丈を短くする
 const cut=Math.floor(Math.min(...P.map(q=>q.e-q.rows.reduce((s,r)=>s+(r.fx||0)+14,0))));if(cut>24&&H>560){H-=cut;for(const q of P)q.e-=cut;box.style.setProperty('--cut',cut+'px')}
 const nn=N.NAME[me()],pages=P.map((q,i)=>{const e=mk('pg'),b=mk('sh');if(i)e.innerHTML=`<div class="pgh"><b>${i+1}面</b><span>${nn}</span><span>${ymd(t)}</span></div>`;e.append(b);at(b,{left:pad,top:i?HD:FR,width:W,height:H-(i?HD:2*FR)});
  // 余った高さは、まず写真と表に、残りを帯の間に配る
  let left=q.e;const fx=q.rows.map(r=>r.fx||0),sum=fx.reduce((s,x)=>s+x,0),grow=Math.min(left,sum);left-=grow;const m=Math.min(14,left/Math.max(1,q.rows.length-1||1));let y=0;q.rows.forEach((r,j)=>{const h=r.h+(sum?grow*fx[j]/sum:0);if(j){put(b,'br'+(r.cells.some(c=>c.it.ad||c.it.box)?' nil':r.cells[0].it.ty==='text'&&!r.cells[0].it.list?' bold':''),'',{top:y+(g.B+m)/2-1});y+=g.B+m}
   if(r.draw)r.draw(b,h);else{r.cells.forEach(c=>cell(b,c.it,c.x,c.w,y,h,c.b,g));if(r.cells.length>1)put(b,'vr','',{right:r.cells[1].x-g.X+.5,top:y,height:h})}y+=h});
  e.dataset.e=Math.round(Math.max(0,H-(i?HD:2*FR)-y));return e});
 A.classList.remove('raw');if(a.p==='lost')A.classList.add('mourn');A.replaceChildren(...pages);
 // 年始の特別号の1面には、中の面の案内を載せる
 const idx=A.querySelector('.idx');if(idx){const L=[];pages.forEach((p,i)=>{if(i)for(const s of p.querySelectorAll('section')){const x=s.querySelector('h3');if(x&&!/続き/.test(x.textContent)&&/ニュース|番付|戦争|政治|陣営/.test(x.textContent)||s.matches('.ed'))L.push([i+1,s.matches('.ed')?'社説':x.textContent])}});idx.innerHTML='<b>紙面から</b>';for(const[k,x]of L){const e=document.createElement('span');e.innerHTML=`${x.replace(/^.*の世界の/,'')} <i>${k}面</i>`;idx.append(e);if(idx.scrollWidth>idx.clientWidth+1){e.remove();break}}}
 A.setAttribute('aria-roledescription','めくれる紙面');return pages.length}
/* 紙をめくる。縦書きの新聞は右とじなので、左の端を右へめくると次の面が出る。el:紙面の入れもの snd:音を鳴らす(つまむと 'lift'、めくれると 'page') now:開いておく面 */
function book(el,snd,now=0){const A=el.querySelector('.np'),P=[...A.querySelectorAll('.pg')],n=P.length,W=()=>A.clientWidth,H=()=>A.clientHeight,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,nav=el.querySelector('.pgn');let i=Math.min(now,n-1),T=null,raf=0;
 const next=nav&&nav.querySelector('[data-p="1"]'),prev=nav&&nav.querySelector('[data-p="-1"]'),no=nav&&nav.querySelector('.pgno');
 const show=()=>{P.forEach((q,k)=>{q.style.clipPath='';q.style.zIndex='';q.classList.toggle('on',k===i);q.inert=k!==i});if(nav){nav.classList.toggle('one',n<2);const f=document.activeElement;next.disabled=i===n-1;prev.disabled=i===0;if(f===next&&next.disabled)prev.focus();if(f===prev&&prev.disabled)next.focus();no.innerHTML=`<span><b>${i+1}</b>面<small>/全${n}面</small></span>${n>12?'':P.map((q,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}`}};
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
 el.onkeydown=e=>{const d=e.key==='ArrowLeft'?1:e.key==='ArrowRight'?-1:0;if(d&&n>1){e.preventDefault();go(d)}};
 show();
 // 開いたときに、左下の端を少し持ち上げて、めくれることを知らせる
 return{at:()=>i,held:()=>!!g,stop:end,hint:()=>{if(!calm&&n>1&&!T&&!g&&begin(1))run(.13,2600,()=>{if(T)run(0,2600)})}}}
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
 const tone=Float64Array.from({length:256},(_,l)=>Math.pow(Math.max(0,Math.min(1,(l-lo)/(hi-lo||1))),.8));
 for(let y=0,j=0,k=0;y<H;y++)for(let X=0;X<W;X++,j++,k+=4){const v=tone[L[j]],e=.5+.24*(cu[X+y]+cv2[X-y+H]),dot=Math.max(0,Math.min(1,(v-e)*4+.5)),z=v*.42+dot*.58;D[k]=30+z*206;D[k+1]=28+z*204;D[k+2]=25+z*198}
 x.putImageData(I,0,0)}
Object.assign(N,{html,fit,book,draw,items});
})(globalThis);
