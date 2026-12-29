// 各国の政治:体制・政党・指導者・政権・支持率・安定度と、毎月の動き(選挙、指導者の交代、政変)。選挙の計算は election.js、方針がAIの判断に効く部分は politicsAI.js
// 自国(S.me)には政治の記録を作らないので、選挙も補正も起こらない。数はすべて S.po にあり、乱数もゲーム本体と同じ式で S.po.sd から作る
(function(G){'use strict';const WU=G.WU=G.WU||{},{REG,POLN,TITLE,IDEO,PNAME,SOLO,FNAME,CHAR,POLI,FAC,EL,PART,partyOf,partyName,partyMade}=WU,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),R=Math.round;
/* S.po={v:版, t:最後に動かした月, sd:乱数, id:人の通し番号, k:{出来事の数}, n:[{t,n:国,x:文,p:重み,k:種類}], c:{国:記録}}
 国の記録 c={r:体制, r0:もとの体制, a:支持率, s:安定度, P:[党], g:[与党の番号。先頭が指導者の党], y:政権のかたち(single/coal/mino/care), dv:ねじれ,
  L:指導者 {i:人の番号, m:名前の番号, b:生まれた月, q:就任した月, p:党の番号, n:任期の数}, H:後継者(L と同じ形。議会のない国), z:政権が始まった月,
  d:いまの方針, e:向かう先の方針, x:次の議会選挙の月, xp:次の大統領選挙の月, w:延期 {k:理由, t:始まった月}, ct:やり直し選挙の数, cd:政変の休みが明ける月, wp:講和を探る月まで,
  q:{…世の中の記録}, E:前回の選挙(党の顔ぶれが変わったら、選挙のときの党を E.P に写す), pl:党の移り変わり, h:[過去の政権], o:軍事政権の前の政党}
 党 {i:思想, m:「国:略称」(実在の党。partiesData.js)か、「*名前/略称」(ゲームの中で生まれた党。partyNames.js)か、PNAME の番号(2.12 までに生まれた党), b:地盤, c:支持率(‰), s:議席, z:前回の議席, q:ゲームの中で結成された月, l:党首 [人の番号, 名前の番号, 生まれた月]} */
const S=()=>WU.S,po=()=>WU.S.po,C=n=>{const p=WU.S&&WU.S.po;return p&&p.c[n]};
const rnd=()=>{const p=po();return WU.seq(p.sd=(p.sd+0x6D2B79F5)|0)},hs=(n,k)=>WU.seq(ID(n)*7919+k*104729+13),pick=(L,w)=>{let t=0;const W=L.map(x=>{const v=Math.max(0,w(x));t+=v;return v});let z=rnd()*t;for(let i=0;i<L.length;i++)if((z-=W[i])<0)return L[i];return L[L.length-1]};
let idx=null;const ID=n=>{idx=idx||Object.fromEntries(WU.CODES.map((c,i)=>[c,i]));return idx[n]??0};
// 政治が動く国か。自国、滅んだ国、記録のない国は false
const on=n=>{const s=WU.S;return!!(s&&s.po)&&n!==s.me&&!!s.po.c[n]&&!!s.N[n]&&!!s.N[n].al};
const base=n=>POLN[n]||{r:'P',cy:48,w:'C',py:0,lim:0,n:120,el:true};
// 選挙のしかた。''は選挙なし
const mode=(n,c=C(n))=>{const v=REG[c.r].v;return v==='A'?(c.r===c.r0&&!base(n).el?'':'A'):v};
const seatsN=(n,c=C(n))=>mode(n,c)?base(n).n:0,cyc=n=>base(n).cy,cycP=(n,c)=>base(n).py||60,limitN=(n,c)=>base(n).py?base(n).lim:2;
const titleOf=(n,c=C(n))=>c.r===c.r0&&TITLE[n]||REG[c.r].t;
const about=(n,c=C(n))=>n==='VAT'&&c.r==='M'?'教皇が自ら治める。後継者は聖職者の中から選ばれる':REG[c.r].d;
const pinfo=(i,m)=>{const d=partyMade(m);return d?{...d,c:IDEO[i].c}:typeof m==='string'?partyOf(m):{n:PNAME[i][m][0],a:PNAME[i][m][1],c:IDEO[i].c}};
// 実在の党の記録か
const isPart=m=>typeof m==='string'&&!partyMade(m);
const pname=(c,p)=>p.f?FNAME[p.i]:pinfo(p.i,p.m).n,pabbr=(c,p)=>p.f?FNAME[p.i]:pinfo(p.i,p.m).a,pcol=p=>p.f?IDEO[p.i].c:pinfo(p.i,p.m).c;
// 党首のいる党か。「無所属」「その他」のまとまりは、ほかに党があるうちは政権の中心や大統領の候補にならない
const loose=p=>!p.f&&!!pinfo(p.i,p.m).o,heads=c=>{const L=c.P.map((_,i)=>i),H=L.filter(i=>!loose(c.P[i]));return H.length?H:L};
// 政府寄りの議員や団体の代表など、党ではない集まりか
const body=p=>isPart(p.m)&&/(議員|代表)$/.test(partyOf(p.m).n);
/* ---- 人 ---- */
// 能力と性格は人の番号から決まるので、保存しない。能力は 外交・経済・軍事・指導力(20〜95)
const person=(n,i)=>{const h=k=>hs(n,i*17+k),v=[0,1,2,3].map(k=>R(20+(h(k)+h(k+4))/2*75)),a=Math.floor(h(9)*CHAR.length),b=Math.floor(h(10)*CHAR.length),t=[a];if(b!==a&&h(11)<.45)t.push(b);return{v,t:clash(t)?[a]:t}};
const clash=t=>t.length>1&&[[0,1],[0,10],[8,10],[5,11],[2,3],[7,8],[1,8],[0,7]].some(([a,b])=>t.includes(a)&&t.includes(b));
const nameOf=(n,m)=>WU.genName(n,m),age=(b,t=S().t)=>Math.floor((t-b)/12);
function born(lo,hi){return S().t-Math.floor((lo+rnd()*(hi-lo))*12)}
// 新しい人。[番号, 名前の番号, 生まれた月]。名前は将軍と重ならないよう、後ろの番号から使う
function human(n,lo=44,hi=66,kin){const p=po(),i=p.id++,cap=WU.genCap(n)||1,c=p.c[n],u=c?(c.u=(c.u||0)+1):1;return[i,kin!==undefined?WU.genKin(n,kin):cap-1-(u-1)%cap,born(lo,hi)]}
const boss=(h,p,n=1)=>({i:h[0],m:h[1],b:h[2],q:S().t,p,n});
/* ---- 世の中の様子 ---- */
// 重い計算は、国ごとに月をずらして3か月に1回(近隣の脅威、国土)と1年に1回(成長、人口)だけ行う
function yearLook(n,c){const s=S(),x=s.N[n],q=c.q,L=WU.regs(n),pop=L.reduce((a,i)=>a+s.R[i].pop,0);if(q.v){const k=12/Math.max(1,s.t-q.t),r=L.length/Math.max(1,q.r);q.g=R(cl((x.v/q.v/r-1)*k,-.5,.5)*1000)/10;q.p=R(cl((pop/q.o/r-1)*k,-.2,.2)*10000)/100;q.e=q.e===undefined?q.g:R((q.e+(q.g-q.e)*.35)*10)/10}q.v=+x.v.toFixed(3);q.o=+pop.toFixed(4);q.r=L.length;q.t=s.t}
function near0(n){const s=S(),Z=new Set;for(const i of WU.regs(n))for(const j of WU.nb(i)){const o=s.R[j].o;if(o!==n)Z.add(o)}return[...Z]}
function look(n,c,all){const s=S(),q=c.q,x=s.N[n],k=(s.t+ID(n))%12;if(all||k===0||!q.v)yearLook(n,c);
 if(all||k%3===0){q.l=s.t?R(WU.surrenderParts(n).lost*100):0;let th=0,rs=0,m=0;const P=WU.pwr(n);for(const o of near0(n)){if(!s.N[o].al)continue;const r=WU.rel(n,o);rs+=r;m++;if(WU.friend(n,o)||WU.nap(n,o))continue;const w=Math.log2(Math.max(.25,WU.pwr(o)/P));th=Math.max(th,Math.max(0,w+.6+(WU.enemies(o).length?.4:0)+(((o+'>'+n)in s.wp)?1.5:0))*(r<0?1:r<10?.5:.2))}q.h=R(cl(th*9,0,40));q.d=m?R(rs/m):0;q.b=x.v&&WU.income(n).net<0?Math.min(24,(q.b||0)+3):Math.max(0,(q.b||0)-3);q.j=R(WU.popFx(n).lab*100)}
 // 領土の増減は毎月みる。取れば手柄、失えば失点。しだいに忘れられる
 const r=WU.regs(n).length,d=q.n===undefined?0:r-q.n;q.n=r;q.w=+cl((q.w||0)*.955+cl(d/Math.max(4,Math.sqrt(r)*2)*6,-8,8),-20,20).toFixed(1);if(x.cl&&WU.enemies(n).length)q.c=12;else if(q.c)q.c--}
// 支持率を動かすもの。[種類, 点]。理由の表示にもそのまま使う
// 景気の良し悪し。その国のこれまでの成長率(q.e)より、いくつ高いか。急に伸びる小国と、ゆっくり伸びる大国を同じように比べるため
const slump=q=>cl((q.g||0)-(q.e||0),-15,15);
function mood(n,c){const s=S(),x=s.N[n],q=c.q,l=person(n,c.L.i).v,t=s.t-c.z,e=!!mode(n,c),L=[['gr',cl(slump(q)*1.3+cl((q.g||0)*.4,-6,4),-13,13)],['bd',q.b>=6?-3-q.b*.3:2],['pg',cl((q.p||0)*5,-6,5)],['we',-x.we*.24],['ls',-(q.l||0)*.35],['cp',q.c?-14:0],['wr',q.w||0],['ld',(l[3]-57)*.2+(l[1]-57)*.1],['tn',t<12?6-t*.5:-Math.min(e?15:6,(t-12)/12*(e?1.6:.4))],['jb',-cl(((q.j||0)-12)*.35,0,7)],['dp',cl((q.d||0)*.12,-5,4)]];return L}
const goal=L=>50+L.reduce((a,x)=>a+x[1],0);
// 選挙や政変の理由に出す、大きいもの
const reasons=(n,c)=>{const L=mood(n,c);if((c.q.h||0)>=14)L.push(['th',-c.q.h*.3]);return L.filter(x=>Math.abs(x[1])>=2.5&&FAC[x[0]][x[1]>0?0:1]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,4).map(([k,v])=>[k,v>0?1:-1])};
/* ---- 政党の支持 ---- */
// 世の中の様子が、思想ごとの支持にかける倍率
function wind(n,c){const s=S(),x=s.N[n],q=c.q,W=WU.enemies(n).length>0,bad=cl((-slump(q)-1)/7+((q.g||0)<0?.35:0),0,1),shr=cl(-(q.p||0)/1.2,0,1),we=cl((x.we-20)/50,0,1),th=cl((q.h||0)/28,0,1),ls=cl((q.l||0)/25,0,1),red=cl((q.b||0)/15,0,1),win=cl((q.w||0)/10,0,1),rich=cl((slump(q)-1)/7,0,1);
 return[1+bad*.55-we*.15,1+win*.45+ls*.25-we*.45-.1*shr,1+th*.75+ls*.5+(W?.15:0),1+shr*.8+(q.j>15?.2:0),1+we*.45+(q.d<0?.2:0)-th*.1,1+we*.95-ls*.45-th*.25,1+ls*.75+th*.25-we*.2+bad*.15,1+rich*.4,1+red*.95,1.05-bad*.15]}
// 支持率を3か月に1回動かす。地盤×世の中×与党への評価へ、少しずつ近づく。長く与党にいると地盤が減り、野党にいると戻る
function sway(n,c,k=.3){const W=wind(n,c),g=c.g,A=mode(n,c)==='A',t=c.P.map((p,i)=>{const lead=g[0]===i,in_=g.includes(i),u=in_?(lead?.66:.84)+c.a/100*(lead?.68:.32):1.04-(c.a-50)/400,ch=.85+person(n,p.l[0]).v[3]/100*.3;
  if(!p.f)p.b=+cl(p.b+(in_?-(lead?.012:.005)*p.b:(p.b0-p.b)*.03),p.b0*.62,p.b0*1.2).toFixed(2);return Math.max(.4,p.b*W[p.i]*u*ch*(A?(lead?2.4:.7):1))}),v=EL.sum(t);let q=c.P.map((p,i)=>p.c*(1-k)+t[i]/v*1000*k*(.95+rnd()*.1));q=EL.permil(q);c.P.forEach((p,i)=>p.c=q[i])}
/* ---- 国の政治を始める ---- */
const IW=(n,i)=>IDEO[i].a[0]+IDEO[i].a[1]*(WU.agg(n)-28)/60;
function parties(n,k,fac){const T=IDEO.map((_,i)=>i),L=[];while(L.length<k&&T.length){const i=pick(T,i=>IW(n,i)*(fac&&i===8?.6:1));T.splice(T.indexOf(i),1);const m=fac?0:(rnd(),named(n,{P:L,pl:(C(n)||{}).pl},'n',i)),b=+(8+30*rnd()**1.6+(L.length?0:10)).toFixed(1);L.push({i,m,b,b0:b,c:0,s:0,z:0,l:human(n),...(fac?{f:1}:{})})}
 const q=EL.permil(L.map(p=>p.b));L.forEach((p,i)=>p.c=q[i]);return L.sort((a,b)=>b.c-a.c)}
// 実在の党。議席は partiesData.js のいまの議席、地盤は議席の割合から決める。小選挙区で勝ちすぎた党の地盤は、少し控えめにみる
function real(n){const L=PART[n].P.map(p=>{const b=+((p.s/POLN[n].n*100)**.85+(p.o?1:2.5)).toFixed(1);return{i:p.i,m:p.id,b,b0:b,c:0,s:p.s,z:p.s,l:human(n)}}),q=EL.permil(L.map(p=>p.b));L.forEach((p,i)=>p.c=q[i]);return L}
const isReal=n=>!!PART[n]&&POLN[n].el;
// いまの与党。大統領制では、先頭が大統領の党
function seated(n,c){const s=c.P.map(p=>p.s),g=PART[n].P.map((p,i)=>p.g?i:-1).filter(i=>i>=0),lead=PART[n].P.findIndex(p=>p.g===2),v=mode(n,c);c.g=[lead,...g.filter(i=>i!==lead)];const maj=EL.sum(c.g.map(i=>s[i]))*2>EL.sum(s);c.dv=v==='R'&&!maj?1:0;c.y=v==='L'&&!maj?'mino':c.g.length>1?'coal':'single'}
function start(n,t0,r=base(n).r){const s=S(),p=po(),b=base(n),e=REG[r].v&&(REG[r].v!=='A'||b.el||r!==b.r),c={r,r0:b.r,a:50,s:55,P:[],g:[0],y:'single',dv:0,L:null,z:s.t,d:Array(13).fill(0),e:Array(13).fill(0),cd:s.t+18,q:{},h:[],u:0};p.c[n]=c;
 const R0=e&&r===b.r&&isReal(n);c.P=R0?real(n):parties(n,e?(b.n<30?3:3+Math.floor(rnd()*(b.n<120?4:6))):2+Math.floor(rnd()*3),!e);look(n,c,1);
 // 政権は前からあったことにする。王は若くても高齢でもよい
 const back=k=>Math.floor(rnd()*k),old=t0?back(e?30:110):0;
 if(e){const v=mode(n,c);if(!R0){if(v==='A')c.P[0].c=Math.max(c.P[0].c,520);const pm=EL.permil(c.P.map(p=>p.c));c.P.forEach((p,i)=>p.c=pm[i]);const q=EL.dhondt(c.P.map(p=>p.c),b.n,POLI.bar);c.P.forEach((p,i)=>p.s=p.z=q[i]);
  const g=v==='R'||v==='A'?ruling(n,c,0):EL.cabinet(q,V(c),rnd,POLI.near,{force:true});c.g=g.g;c.y=g.t;c.dv=g.dv||0}else seated(n,c);
  // 次の選挙は、実際の前回の選挙から数える。すでに過ぎていれば、これから1年ほどのあいだに行う
  const D=R0?PART[n]:{},due=(d,k)=>d===undefined||s.t>=60?s.t+3+back(k-3):d+k>s.t+2?d+k:s.t+3+back(9);c.x=due(D.t,b.cy);if(v!=='L')c.xp=v==='A'?0:due(D.tp,cycP(n,c));c.L=boss(c.P[c.g[0]].l,c.g[0],1+(rnd()<.35?1:0));
  if(!R0&&v==='R'&&c.xp&&b.py===b.cy&&rnd()<.7)c.x=c.xp}
 else{const ho=r==='M'?human(n,34,78):human(n,48,74);c.L=boss(ho,0);if(r==='O')c.x=s.t+3+back(57);heir(n,c)}
 c.L.q=c.z=s.t-old;c.a=R(cl(goal(mood(n,c))+(rnd()-.5)*10,28,72));c.s=R(cl(steady(n,c)+(rnd()-.5)*8,30,85));aim(n,c);c.d=c.e.map(v=>R(v*(t0?1:.3)));return c}
const V=c=>c.P.map(p=>IDEO[p.i].v);
// 後継者。王は同じ一族から、党や軍や権力者は派閥の中から
function heir(n,c){if(mode(n,c))return void delete c.H;const k=c.r==='M'&&n!=='VAT',i=k||rnd()<.6?c.L.p:pick(c.P.map((_,i)=>i),i=>c.P[i].c),h=k?human(n,20,46,c.L.m):human(n,42,62);c.H=boss(h,k&&rnd()<.25?Math.floor(rnd()*c.P.length):i)}
/* ---- 方針 ---- */
// 政権が目指す方針:与党の思想を議席(議会がなければ派閥の力)で重みづけし、指導者の性格を足し、上限で止める
function aim(n,c){const w=c.g.map((i,k)=>{const p=c.P[i];return(p.s||p.c/20)*(k?1:c.r==='R'||c.r==='H'||c.r==='A'?2.2:1.5)}),T=EL.sum(w)||1,v=Array(13).fill(0);c.g.forEach((i,k)=>IDEO[c.P[i].i].v.forEach((x,j)=>v[j]+=x*w[k]/T));
 for(const t of person(n,c.L.i).t)for(const k in CHAR[t][1])v[WU.PK.indexOf(k)]+=CHAR[t][1][k]*(mode(n,c)?.7:1);
 if(c.r==='J'){v[1]+=12;v[9]-=5}const f=c.y==='care'?POLI.care:(c.y==='mino'?POLI.mino:1)*(c.dv?POLI.div:1);c.e=v.map(x=>R(cl(x*f,-POLI.max,POLI.max)));return c.e}
const shift=c=>{for(let i=0;i<13;i++){const d=c.e[i]-c.d[i];if(d)c.d[i]+=Math.sign(d)*Math.min(Math.abs(d),POLI.turn)}};
const typeOf=c=>c.P[c.g[0]]?c.P[c.g[0]].i:9;
/* ---- 安定度 ---- */
const support=c=>{const T=EL.sum(c.P.map(p=>p.s));return T?EL.sum(c.g.map(i=>c.P[i].s))/T:.6},split=c=>{let m=1;for(const i of c.g)m=Math.min(m,EL.near(IDEO[c.P[c.g[0]].i].v,IDEO[c.P[i].i].v));return 1-m};
function steady(n,c){const x=S().N[n],q=c.q,b=WU.NAT[n]||WU.NAT.JPN,e=mode(n,c);return 26+REG[c.r].st+(b[7]||0)*4+(b[3]-65)*.15+c.a*.5-x.we*.16-(q.l||0)*.45-(q.c?10:0)+(q.w||0)*.4-(q.b||0)*.35+(e?(support(c)-.5)*18-split(c)*9:0)+(person(n,c.L.i).v[3]-57)*.12-(c.y==='care'?8:0)}
/* ---- 政権の交代 ---- */
const REL=n=>{const s=S(),m=s.me;return WU.war(n,m)||((n+'>'+m)in s.wp)||((m+'>'+n)in s.wp)?1:WU.friend(n,m)?2:mine().has(n)?3:big().includes(n)?4:0};
let mc=null,bc=null;const mine=()=>{const s=S();if(!mc||mc.t!==s.t||mc.s!==s)mc={t:s.t,s,z:new Set(near0(s.me))};return mc.z},big=()=>{const s=S();if(!bc||bc.t!==s.t||bc.s!==s)bc={t:s.t,s,L:WU.alive().sort((a,b)=>s.N[b].v-s.N[a].v).slice(0,8)};return bc.L};
// 出来事を残す。p:0 ふつう 1 方針の大きな変化 2 クーデターなど。知らせ(記録と月の報告)に出すのは、自国に関わりのある国と大国、または大きな出来事だけ
function tell(n,x,p,k){const s=S(),q=po();q.n.push({t:s.t,n,x,p,k});if(q.n.length>POLI.feed){const i=q.n.findIndex(l=>l.p===0&&s.t-l.t>6);q.n.splice(i<0?0:i,1)}if(p>=2||REL(n)&&(p||k!=='keep'||REL(n)<3))WU.log(x,1,[n])}
const nm=n=>WU.nm(n),big1=(a,b)=>EL.near(IDEO[a].v,IDEO[b].v)<.3;
function close(n,c,why){const s=S(),p=c.P[c.L.p];c.h.push([c.L.m,c.L.q,s.t,p?p.i:9,p?(p.f?-1:p.m):-1,why,c.r]);if(c.h.length>POLI.hist)c.h.shift()}
// 指導者を代える。h:人、i:党の番号。政党が代われば政権交代
function lead(n,c,h,i,why,g){const k=po().k,o=c.L,ot=typeOf(c),same=o.i===h[0],turn=o.p!==i||c.P[i]!==c.P[o.p];if(!same){close(n,c,why);k.ld++}if(g){c.g=g.g;c.y=g.t;c.dv=g.dv||0}else{c.g=mode(n,c)?[i,...c.g.filter(j=>j!==i&&c.P[j])]:[i];if(c.y==='care')c.y='single'}
 c.L=same?{...o,p:i,n:o.n+1}:boss(h,i);if(turn){k.ch++;c.z=S().t}else if(!same)c.z=Math.max(c.z,S().t-24);c.y0=why;aim(n,c);if(!mode(n,c))heir(n,c);
 // 戦争中に生まれた政権は、続けるか、講和を探るかを決める。戦争をすぐに終わらせることはない
 if(!same&&WU.enemies(n).length){const v=c.e[6],w=S().N[n].we;if(v>=20&&w>=12&&!(c.q.l>=25&&v<60)){c.wp=S().t+POLI.seek[1];k.pc=(k.pc||0)+1}else delete c.wp}
 return{same,turn,ot,nt:typeOf(c)}}
/* ---- 選挙 ---- */
// 大統領の与党:大統領の党と、方針の近い党。議席が半分に届かなければねじれ
function ruling(n,c,i){const s=c.P.map(p=>p.s),T=EL.sum(s),L=V(c),g=[i];let q=s[i];for(const j of c.P.map((_,j)=>j).filter(j=>j!==i&&s[j]).sort((a,b)=>EL.near(L[i],L[b])-EL.near(L[i],L[a]))){if(q>T/2||EL.near(L[i],L[j])<POLI.near+.06)break;g.push(j);q+=s[j]}
 const dv=q*2<=T?1:0;return{g,t:g.length>1?'coal':'single',dv:mode(n,c)==='A'?0:dv}}
// 戦争と国の危機。準備期間の宣戦は数えない
function crisis(n){const s=S(),x=s.N[n],E=WU.enemies(n);if(!E.length)return x.cl&&WU.surrenderParts(n).lost>=.3?'cap':'';const p=WU.surrenderParts(n);return p.cl?'cap':p.lost>=.2?'land':WU.surrender(n)>=35?'fall':E.length>=3&&x.we>=55?'front':x.we>=80?'tired':''}
const HOLD={cap:'首都を失っているため',land:'国土の多くを占領されているため',fall:'降伏のおそれがあるため',front:'多くの戦線で戦っているため',tired:'戦争の疲れが限界に近いため',war:'戦争中のため',em:'非常事態のため'};
function hold(n){const w=base(n).w,E=WU.enemies(n).length,k=crisis(n);if(w==='N')return k==='cap'&&WU.surrenderParts(n).lost>=.5?k:'';if(w==='D')return E?k||'war':'';if(w==='E')return E&&(k||S().N[n].we>=35||E>=2&&S().N[n].we>=15)?k||'em':'';return k}
const crowd=(n,c)=>{const v=hs(n,7)*22+52+(c.a<35||c.a>65?4:0)+(rnd()-.5)*8+(base(n).w==='N'?5:0);return R(cl(v,38,93)*10)/10};
// 選挙を1回行う。both:議会、pres:大統領
function vote(n,c,leg,pres){const k=po().k,s=S(),A=mode(n,c)==='A',old=c.P.map(p=>p.s),og=c.g.slice(),od=c.dv,oi=c.g[0],oL=c.L,ot=typeOf(c),E={t:s.t,k:pres&&leg?'b':pres?'p':'l',tr:0,a:R(c.a),f:reasons(n,c),ol:[oL.m,c.P[oL.p]?oL.p:-1],og};sway(n,c,.5);E.tr=crowd(n,c);
 // 任期の上限か高齢の大統領は、党の新しい候補に代わる。前の選挙で敗れた党首も代わることがある
 if(pres){const p=c.P[oL.p];if(p&&(oL.n>=limitN(n,c)&&!A||age(oL.b)>=78))p.l=human(n);E.tm=oL.n>=limitN(n,c)?1:0}
 const pull=(p,i)=>({c:p.c,k:(i===oi?.72+c.a/100*.56:og.includes(i)?.9+c.a/1000:1)*(.9+person(n,p.l[0]).v[3]/100*.2)*(A?(i===oi?1.35:.7):1)});
 if(leg){const v=EL.poll(c.P.map(pull),rnd,A?POLI.noise*.5:POLI.noise),q=EL.dhondt(v,base(n).n,POLI.bar);c.P.forEach((p,i)=>{p.z=p.s;p.s=q[i];p.c=R((p.c+v[i])/2)});const w=EL.permil(c.P.map(p=>p.c));c.P.forEach((p,i)=>p.c=w[i]);E.v=v;E.s=q;E.o=old;c.x=s.t+cyc(n)}
 let g,pr=null;
 if(mode(n,c)==='L'){g=EL.cabinet(E.s,V(c),rnd,POLI.near,{force:(c.ct||0)>=1,first:oi,lead:heads(c)});E.g=g.g;E.y=g.t;E.n=g.n;E.no=g.k}
 else{if(pres){const top=heads(c).sort((a,b)=>c.P[b].c-c.P[a].c).slice(0,5),v=EL.poll(top.map(i=>{const q=pull(c.P[i],i);return{c:q.c**1.15,k:q.k*(i===oi&&oL.i===c.P[i].l[0]?1.06:1)}}),rnd,POLI.noise);pr=EL.president(v,top.map(i=>IDEO[c.P[i].i].v),rnd);E.pr={c:top.map(i=>[i,c.P[i].l[1]]),v:pr.v,w:top[pr.w],...(pr.r?{r:[top[pr.r.a],top[pr.r.b],...pr.r.v]}:{})};c.xp=s.t+cycP(n,c)}
  const i=pr?E.pr.w:A&&leg?heads(c).reduce((a,b)=>E.s[b]>E.s[a]?b:a):c.L.p;g=ruling(n,c,i);E.g=g.g;E.y=g.t;E.dv=g.dv}
 k.el++;c.E=E;delete c.w;
 if(g.t==='fail'){c.ct=(c.ct||0)+1;c.x=s.t+POLI.wait;c.y='care';aim(n,c);k.cf=(k.cf||0)+1;E.r='fail';tell(n,`${nm(n)}の総選挙で政権がまとまらず、やり直し選挙が決まった`,0,'el');return E}
 delete c.ct;const i=g.g[0],p=c.P[i];let h=p.l;if(oL.p===i&&!(pres&&p.l[0]!==oL.i))h=[oL.i,oL.m,oL.b];
 // 議会だけの選挙で負けても、大統領は任期まで続く
 const z=mode(n,c)!=='L'&&!pres&&!A?(c.g=g.g,c.y=g.t,c.dv=g.dv,aim(n,c),{same:true,turn:false,ot,nt:ot}):lead(n,c,h,i,pres?(E.tm&&oL.p===i?'tm':'pe'):'el',g);
 if(z.turn&&c.P[oi]&&rnd()<.65)c.P[oi].l=human(n);E.nl=[c.L.m,c.L.p];E.r=z.turn?'turn':z.same?'keep':'lead';E.pt=[z.ot,z.nt];if(z.turn&&!c.P[oL.p])E.ol[1]=-1;
 news(n,c,E,z,od);return E}
function news(n,c,E,z,od){const N=nm(n),K=E.k==='l'?A(n)?'制限選挙':'総選挙':'大統領選挙',t=z.nt,sh=z.turn&&big1(z.ot,t)?1:0,w=S().N[n].we>=30&&WU.enemies(n).length;
 if(!z.turn)return tell(n,z.same?`${N}の${K}で${E.k==='l'&&mode(n,c)==='R'?c.dv?od?'大統領の与党は少数のままとなった':'大統領の与党が議会の多数を失った':od?'大統領の与党が議会の多数を取り戻した':'大統領の与党が議会の多数を保った':'現政権が続投を決めた'}`:`${N}の${K}で与党が勝ち、${nameOf(n,c.L.m)}が${titleOf(n,c)}に就いた`,0,z.same?'keep':'lead');
 tell(n,t===5||t===4&&w?`${N}の${K}で${w?'和平派':'外交を重んじる勢力'}が勝利した`:t===1||t===6?`${N}で対外強硬派の政権が誕生した`:`${N}の${K}で政権交代。${IDEO[t].g}${pname(c,c.P[c.g[0]])}の政権へ`,sh||t===1?1:0,'turn')}
const A=n=>mode(n)==='A';
/* ---- 指導者の退場と政変 ---- */
const cool=c=>c.cd=S().t+POLI.cool;
const NEWS={dd:'死去し',re:'高齢のため退き',hl:'健康上の理由で退き',ls:'敗戦の責任を取って退き',ec:'経済危機の責任を取って退き',ic:'党内の対立で退き',un:'国内の混乱の中で退き',cg:'党大会で退き',hd:'後継者に地位を譲り',tm:'任期を終え'};
// 指導者が退く。後を継ぐ人は体制で決まる
function leave(n,c,why){const N=nm(n),T=titleOf(n,c),o=nameOf(n,c.L.m),e=mode(n,c);let h,i;
 if(!e){h=[c.H.i,c.H.m,c.H.b];i=c.P[c.H.p]?c.H.p:c.L.p;
  // 後継者の順位が入れ替わることもある。内輪もめや敗戦のあとは、別の派閥が取りやすい
  if(c.r!=='M'&&rnd()<(['ic','ls','ec','un'].includes(why)?.6:.2)){i=pick(c.P.map((_,j)=>j),j=>c.P[j].c*(j===c.L.p?.3:1));h=human(n,46,66)}
  if(c.r==='M'&&['dd','re','hl'].includes(why))why='th'}
 else{i=c.g[0];c.P[i].l=human(n);h=c.P[i].l;if(e==='A'&&rnd()<.3){i=pick(c.P.map((_,j)=>j),j=>c.P[j].c);h=c.P[i].l=human(n)}}
 const dead=age(c.L.b),a=why==='th'?`${N}の${T}${o}が退き、${nameOf(n,h[1])}が即位した`:`${N}の${T}${o}(${dead}歳)が${NEWS[why]||'退き'}、${nameOf(n,h[1])}が後を継いだ`,z=lead(n,c,h,i,why,e&&i!==c.g[0]?ruling(n,c,i):undefined);
 tell(n,a,z.turn&&big1(z.ot,z.nt)?1:0,'lead');return z}
// クーデター。軍が政権を取る。もとの政党は、民政に戻るときのために残す
function coup(n,c){const N=nm(n),was=c.r;close(n,c,'cp');if(mode(n,c)&&!c.o)c.o=c.P.map(p=>({i:p.i,m:p.m,b:p.b0}));c.r='J';c.P=parties(n,3,1);const i=pick([0,1,2],i=>c.P[i].c*([1,2,6].includes(c.P[i].i)?1.8:1));
 c.g=[i];c.y='single';c.dv=0;c.L=boss(human(n,42,62),i);c.z=S().t;c.y0='cp';delete c.E;delete c.x;delete c.xp;delete c.w;delete c.ct;delete c.wp;heir(n,c);aim(n,c);cool(c);c.a=R(cl(c.a+8,35,55));c.s=R(cl(c.s+14,30,52));const k=po().k;k.coup++;k.ch++;k.ld++;tell(n,was==='J'?`${N}の軍の内部でクーデターが起き、${nameOf(n,c.L.m)}が実権を握った`:`${N}で軍事クーデターが起き、軍が政権を握った`,2,'coup')}
// 体制を変える。選挙のある体制に移るときは、半年ほど後に選挙を行う。同じ権威主義体制でも、もともと選挙のない国が元に戻るときは選挙をしないので、体制の種類ではなく mode で見分ける
function change(n,c,r,why){const N=nm(n),t=S().t;close(n,c,why);c.r=r;const e=mode(n,c),b=base(n);if(e){const L=c.o;delete c.o;c.P=L?L.map(p=>({i:p.i,m:p.m,b:p.b,b0:p.b,c:0,s:0,z:0,l:human(n)})):isReal(n)?real(n):parties(n,3+Math.floor(rnd()*4));const q=EL.permil(c.P.map(p=>p.b));c.P.forEach((p,i)=>p.c=q[i]);const s=EL.dhondt(q,b.n,POLI.bar);c.P.forEach((p,i)=>p.s=p.z=s[i]);c.x=t+5+Math.floor(rnd()*4);if(e==='R')c.xp=c.x;const i=heads(c).reduce((a,b)=>q[b]>q[a]?b:a);c.g=[i];c.y='care';c.dv=0;c.L=boss(c.P[i].l,i);delete c.H}
 else{c.P=parties(n,3,1);c.g=[0];c.y='single';c.dv=0;c.L=boss(human(n,46,66),0);delete c.x;delete c.xp;if(r==='O')c.x=t+60;heir(n,c)}
 c.z=t;c.y0=why;delete c.E;delete c.w;delete c.ct;aim(n,c);cool(c);c.s=R(cl(c.s+12,34,60));c.a=48;const k=po().k;k.rg=(k.rg||0)+1;k.ch++;k.ld++;tell(n,why==='cv'?e?`${N}の軍事政権が民政への移管を発表し、総選挙の実施を決めた`:`${N}の軍事政権が退き、${REG[r].n}に戻った`:`${N}の政治体制が${REG[r].n}に変わった`,2,'reg')}
// 選挙のある国の、内閣の危機。早い選挙、首相交代、連立の組み替え、与党の分裂
function shake(n,c){const N=nm(n),t=S().t,k=po().k,L=['pm','pm'],par=REG[c.r].v==='L';if(par&&c.x-t>8&&!hold(n))L.push('snap','snap');if(par&&c.g.length>1)L.push('break','break');if(c.P[c.g[0]].s>=20&&c.P.length<12&&!loose(c.P[c.g[0]])&&!body(c.P[c.g[0]]))L.push('split');if(!par)L.splice(0,2,'pm');cool(c);const w=L[Math.floor(rnd()*L.length)],why=c.q.l>=10||c.q.w<=-6?'ls':(c.q.g||0)<-3||c.q.b>=12?'ec':'un';
 if(w==='pm'){const o=c.y;leave(n,c,par?'rs':why);if(o)c.s=R(cl(c.s+7,0,100))}
 else if(w==='snap'){c.x=t+2;k.sn=(k.sn||0)+1;tell(n,`${N}の政府が議会を解散し、前倒しの総選挙を決めた`,0,'snap')}
 else if(w==='break'){const o=c.g.pop(),s=EL.sum(c.P.map(p=>p.s)),q=EL.sum(c.g.map(i=>c.P[i].s));c.y=q*2>s?(c.g.length>1?'coal':'single'):'mino';if(c.y==='mino'&&q<s*.36&&!hold(n)){c.x=Math.min(c.x,t+3);k.sn=(k.sn||0)+1}aim(n,c);tell(n,`${N}で${pname(c,c.P[o])}が政権を離れ、連立が崩れた`,0,'break')}
 else splitP(n,c,c.g[0])}
/* ---- 党の誕生と消滅 ---- */
// ゲームの中で生まれる党は、架空の名前を partyNames.js で決める。くじの種は政治の乱数・国・月から作り、名前の決め方が党の数や議席に響かないよう、乱数は決まった数だけ進める。党の出来事は c.pl に残す:[月, 種類, 党の思想, 党の名前, 相手の思想, 相手の名前]
// 種類:n 結党 / s 相手の党から分かれた / a 相手の党に合流してなくなった / j 2つの党が合併して生まれた(相手を2つ残す) / d 解散した
function named(n,c,k,i,...from){const I=(i,m)=>pinfo(i,m),past=(c.pl||[]).flatMap(l=>[2,4,6].filter(j=>l.length>j+1).map(j=>I(l[j],l[j+1])));
 return partyName({n,k,i,from:from.map(p=>pname(c,p)),live:c.P.map(p=>I(p.i,p.m)),past,sd:po().sd^Math.imul(ID(n)+1,7919)^S().t<<20})}
const mark=(c,k,p,...Q)=>{(c.pl=c.pl||[]).push([S().t,k,p.i,p.m,...Q.flatMap(q=>[q.i,q.m])]);if(c.pl.length>POLI.pty.log)c.pl.shift();const K=po().k;K['p'+k]=(K['p'+k]||0)+1};
// 前の選挙の記録は党を番号で指すので、党の並びや名前が変わる前に、選挙のときの党の一覧を選挙の記録へ写しておく
const keepE=c=>{if(c.E&&!c.E.P)c.E.P=c.P.map(p=>({i:p.i,m:p.m}))};
// 議席が動いたあと、政権が過半数を保っているかを見直す
function tally(n,c){const v=mode(n,c),q=EL.sum(c.g.map(i=>c.P[i].s))*2>EL.sum(c.P.map(p=>p.s));if(c.y!=='care'){if(v==='L')c.y=q?c.g.length>1?'coal':'single':'mino';else{c.y=c.g.length>1?'coal':'single';c.dv=q||v==='A'?0:1}}aim(n,c)}
const even=c=>{const w=EL.permil(c.P.map(p=>p.c));c.P.forEach((p,i)=>p.c=w[i])},f1=v=>+v.toFixed(1);
// 党をなくす。後ろの番号がつまるので、与党と指導者の党の番号も直す。首相や大統領の党には使わない
function drop(c,i){const m=j=>j>i?j-1:j;c.P.splice(i,1);c.g=c.g.filter(j=>j!==i).map(m);c.L.p=m(c.L.p);if(c.H)c.H.p=m(c.H.p)}
// 党が割れる。出ていくのは、考えの近い、まだその国にない思想の人たち
function splitP(n,c,k){const p=c.P[k],T=IDEO.map((_,i)=>i).filter(i=>!c.P.some(q=>q.i===i)),i=(T.length?T:IDEO.map((_,i)=>i).filter(i=>i!==p.i)).sort((a,b)=>EL.near(IDEO[p.i].v,IDEO[b].v)-EL.near(IDEO[p.i].v,IDEO[a].v))[0],m=(rnd(),named(n,c,'s',i,p));if(!m)return false;
 const s=Math.floor(p.s*(.25+rnd()*.2)),v=Math.floor(p.c*.35),z={i,m,b:f1(p.b*.4),b0:f1(p.b0*.4),c:v,s,z:0,l:human(n),q:S().t};p.s-=s;p.c-=v;p.b0=f1(p.b0*.75);p.b=Math.min(p.b,p.b0);c.P.push(z);mark(c,'s',z,p);tally(n,c);tell(n,`${nm(n)}の${c.g.includes(k)?'与党':'野党'}${pname(c,p)}が分裂し、${pname(c,z)}が生まれた`,0,'split');return true}
// 新しい党ができる。世の中の様子に合う思想、とくにその国にまだない思想から生まれやすい。無所属の議員が加わることもある
function foundP(n,c){const W=wind(n,c),i=pick(IDEO.map((_,i)=>i),i=>W[i]**2*IW(n,i)*(c.P.some(p=>p.i===i&&!loose(p))?.35:1)),m=(rnd(),named(n,c,'n',i)),Q=POLI.pty;if(!m)return false;const big=rnd()<Q.boom,b=f1(big?12+rnd()*12:3+rnd()*6),o=c.P.filter(p=>loose(p)&&p.s>=4).sort((a,b)=>b.s-a.s)[0],s=o?Math.floor(Math.min(o.s*.4,seatsN(n,c)*.04)*rnd()):0,z={i,m,b,b0:b,c:R(big?50+rnd()*60:15+rnd()*30),s,z:0,l:human(n,40,62),q:S().t};if(s)o.s-=s;
 c.P.push(z);even(c);mark(c,'n',z);tally(n,c);tell(n,`${nm(n)}で新しい党「${pname(c,z)}」が結成された。${IDEO[i].g}`,0,'found');return true}
// 2つの党がひとつになる。大きさが近ければ新しい名前の党になり、差があれば小さい方が大きい方へ合流する
function mergeP(n,c,a,b){let[k,j]=c.P[a].s*10+c.P[a].c>=c.P[b].s*10+c.P[b].c?[a,b]:[b,a];if(j===c.g[0]||j===c.L.p)[k,j]=[j,k];if(j===c.g[0]||j===c.L.p)return false;const p=c.P[k],q=c.P[j],eq=k!==c.g[0]&&q.c>p.c*.55?(rnd(),named(n,c,'j',p.i,p,q)):'',pn=pname(c,p),qn=pname(c,q);keepE(c);
 const add=x=>{p.s+=x.s;p.z+=x.z;p.c+=x.c;p.b=f1(p.b+x.b*.8);p.b0=f1(p.b0+x.b0*.8)};add(q);
 if(eq){const o={i:p.i,m:p.m};p.m=eq;p.q=S().t;mark(c,'j',p,o,q)}else mark(c,'a',q,p);
 drop(c,j);tally(n,c);tell(n,eq?`${nm(n)}の${pn}と${qn}が合併し、${pname(c,p)}になった`:`${nm(n)}の${qn}が${pn}に合流した`,0,'merge');return true}
// 支持をなくした党が解散する。支持者は考えの近い党へ、残った議員は無所属か近い党へ移る
function endP(n,c,i){const q=c.P[i],L=c.P.map((p,j)=>[p,j===i?0:EL.near(IDEO[q.i].v,IDEO[p.i].v)+.05]),T=EL.sum(L.map(x=>x[1])),t=c.P.find(p=>p!==q&&loose(p))||L.slice().sort((a,b)=>b[1]-a[1])[0][0];keepE(c);const N=pname(c,q);for(const[p,w]of L)if(p!==q)p.c+=q.c*w/T;t.s+=q.s;drop(c,i);even(c);mark(c,'d',q);tally(n,c);tell(n,`${nm(n)}の${N}が、支持を失って解散した`,0,'end');return true}
// 毎月、まれに党の顔ぶれが変わる。1つの国では、続けて起こらないように間をあける
function parts(n,c){const t=S().t,Q=POLI.pty,l=c.pl&&c.pl[c.pl.length-1];if(c.w||c.y==='care'||l&&t-l[0]<Q.gap)return;const a=mode(n,c)==='A'?Q.auth:1,T=seatsN(n,c)||1,H=heads(c).filter(i=>!loose(c.P[i])),out=i=>i!==c.g[0]&&i!==c.L.p,left=(c.x||t+99)-t;
 if(H.length>2){const D=H.filter(i=>out(i)&&!body(c.P[i])&&!c.g.includes(i)&&t-(c.P[i].q??-99)>=24&&(c.P[i].s===0&&c.P[i].c<Q.weak||c.P[i].s<T*.01&&c.P[i].c<Q.weak/2));if(D.length&&rnd()<Q.end)return void endP(n,c,D[Math.floor(rnd()*D.length)])}
 if(H.length>2&&rnd()<Q.join*a*(left<=12?2:1)*(H.length>7?1.8:1)){const L=[];const F=H.filter(i=>!SOLO.has(c.P[i].m)&&!body(c.P[i]));for(const i of F)for(const j of F)if(i<j){const w=EL.near(IDEO[c.P[i].i].v,IDEO[c.P[j].i].v),lo=Math.min(c.P[i].c,c.P[j].c);if(w>=Q.near&&lo<Q.small&&c.g.includes(i)===c.g.includes(j))L.push([i,j,w*(1+(Q.small-lo)/Q.small)])}if(L.length){const x=pick(L,x=>x[2]);return void mergeP(n,c,x[0],x[1])}}
 if(c.P.length>=Q.max)return;
 if(rnd()<Q.split*a*(c.a<38?1.8:1)){const L=H.filter(i=>!body(c.P[i])&&c.P[i].s>=Math.max(4,T*.08));if(L.length)return void splitP(n,c,pick(L,i=>c.P[i].s*(c.g[0]===i?c.a<40?1.5:.5:1)))}
 if(rnd()<Q.found*a*(left<=12?2.2:1)*(1+cl((50-c.a)/40,0,.8))*(H.length>7?.5:1))foundP(n,c)}
/* ---- 毎月 ---- */
function month(n,c){const s=S(),t=s.t,x=s.N[n],e=mode(n,c),K=po().k;look(n,c);const L=mood(n,c),A=POLI.ap;
 c.a=+cl(c.a+cl((goal(L)-c.a)*A.k+(rnd()-.5)*A.rnd,-A.step,A.step),3,97).toFixed(1);c.s=+cl(c.s+cl((steady(n,c)-c.s)*.08+(rnd()-.5)*1.4,-3,3),0,100).toFixed(1);
 if((t+ID(n))%3===0)sway(n,c);if(e)parts(n,c);shift(c);if(c.wp<=t)delete c.wp;
 // 指導者の寿命と引退
 // 選挙の月には退かない(退くと、その月の選挙が抜けてしまう)。1か月あとに回る
 const g=age(c.L.b),die=g<55?.0002:.0004*Math.exp((g-55)*.085),due=e&&!c.w&&(c.x<=t||!!c.xp&&c.xp<=t);if(rnd()<die&&!due)return void leave(n,c,rnd()<.7?'dd':'hl');if(!due&&(c.r!=='M'&&g>=76&&rnd()<(e?.03:.01)||c.r==='M'&&g>=84&&rnd()<.006))return void leave(n,c,'re');
 // 選挙
 if(e){const leg=c.x<=t,pr=!!c.xp&&c.xp<=t;if(c.w){const k=hold(n);if(k){c.w.k=k;c.w.u=0;return}if(!c.w.u){c.w.u=t+POLI.late+Math.floor(rnd()*4);if(leg)c.x=c.w.u;if(pr)c.xp=c.w.u;return}}
  if(c.x<=t||c.xp&&c.xp<=t){const k=hold(n);if(k){c.w={k,t,u:0};K.pp=(K.pp||0)+1;tell(n,`${nm(n)}が${HOLD[k]}選挙を延期した`,0,'late');return}return void vote(n,c,c.x<=t,!!c.xp&&c.xp<=t)}}
 else if(c.r==='O'&&c.x<=t){c.x=t+60;const y=t-c.L.q;K.cg=(K.cg||0)+1;if(y>=48&&rnd()<cl(.18+(y-60)/400+(50-c.a)/90+(g-66)/60,.04,.9))return void leave(n,c,rnd()<.6?'cg':'hd');aim(n,c);return}
 // 政変。安定度が低い国だけに、まれに起こる。起きたあとは休みを置く
 if(t<c.cd)return;const lo=cl((POLI.low-c.s)/POLI.low,0,1);if(lo>0){if(rnd()<POLI.coup*lo*REG[c.r].cp*(x.v<20?1:.6))return void coup(n,c);
  if(e&&rnd()<POLI.up*(.4+lo))return void shake(n,c);if(!e&&rnd()<POLI.up*(.25+lo*.6)){cool(c);const z=leave(n,c,c.q.l>=10||c.q.w<=-6?'ls':(c.q.g||0)<-3||c.q.b>=12?'ec':rnd()<.5?'ic':'un');c.s=R(cl(c.s+8,0,100));return z}
  if(c.s<16&&(c.r==='A'||c.r==='O'||c.r==='M')&&rnd()<POLI.turnover*4)return void change(n,c,c.r==='M'?'K':'R','rv')}
 if(c.r==='J'&&t-c.z>=36&&rnd()<POLI.civ*(c.r0!=='J'?1.6:.7))return void change(n,c,c.r0==='J'?'R':c.r0,'cv');
 if(c.r==='R'&&c.a>66&&c.s>74&&t-c.L.q>90&&rnd()<POLI.turnover*.15)return void change(n,c,'A','rv')}
// 1か月に1回だけ。同じ月に2度呼んでも何もしない
function step(){const s=S(),p=s.po;if(!p)return;if(p.t>=s.t)return;p.t=s.t;for(const n of WU.CODES){if(n===s.me){if(p.c[n])delete p.c[n];continue}if(!s.N[n].al){if(p.c[n])delete p.c[n];continue}if(!p.c[n]){start(n,0).y0='nw';continue}month(n,p.c[n])}}
// 保存するときだけ、名前のない並びに詰めて短くする(JSON にするときに自動で行われ、遊んでいるあいだの記録は変わらない)
const PF=['i','m','b','b0','c','s','z','f','q'],LF=['i','m','b','q','p','n'],QF=['g','e','p','l','b','h','d','j','w','c','n','v','o','r','t'],arr=(o,F)=>{const L=F.map(k=>o[k]??null);while(L.length&&L[L.length-1]===null)L.pop();return L},obj=(L,F)=>{const o={};F.forEach((k,i)=>{if(L[i]!==null&&L[i]!==undefined)o[k]=L[i]});return o};
const packC=c=>({...c,P:c.P.map(p=>[p.l,...arr(p,PF)]),L:arr(c.L,LF),...(c.H?{H:arr(c.H,LF)}:{}),q:arr(c.q,QF),e:c.e.join()===c.d.join()?0:c.e}),openC=c=>{c.P=c.P.map(a=>({...obj(a.slice(1),PF),l:a[0]}));c.L=obj(c.L,LF);if(c.H)c.H=obj(c.H,LF);c.q=obj(c.q,QF);if(!c.e)c.e=c.d.slice()};
const wrap=p=>Object.defineProperty(p,'toJSON',{enumerable:false,configurable:true,value(){return{...p,pk:1,c:Object.fromEntries(Object.entries(p.c).map(([n,c])=>[n,packC(c)]))}}});
function unpack(p){if(p.pk){delete p.pk;for(const n in p.c)openC(p.c[n])}if(!p.toJSON)wrap(p)}
// 新しいゲームと、政治のなかった版の保存データに、政治の記録を作る。ゲーム本体の乱数は使わない
// 架空の政党だった版(v:1)の保存データは、政党と議席だけを実在のものに置き換える。指導者・支持率・安定度・選挙の月・歴代の政権は引き継ぐ
function renew(){const p=po();p.v=2;for(const n in p.c){const c=p.c[n];if(!isReal(n))continue;if(c.r!==c.r0){if(c.o)c.o=real(n).map(q=>({i:q.i,m:q.m,b:q.b0}));continue}c.P=real(n);seated(n,c);const L=c.L;L.p=c.g[0];c.P[L.p].l=[L.i,L.m,L.b];delete c.E;delete c.ct;aim(n,c)}}
// 選挙のない国が、選挙のある国として記録された版(v2.18.0まで)の保存データを直す。後継者がないままだと、指導者が退く月に止まる
function mend(){const t=S().t;for(const n in po().c){const c=po().c[n];if(mode(n,c))continue;if(c.r==='O'){if(!c.x)c.x=t+60}else{delete c.x;delete c.xp}if(c.H)continue;c.P.forEach(p=>p.s=p.z=0);c.y='single';heir(n,c)}}
function init(){const s=S();if(s.po&&s.po.v){unpack(s.po);if(s.po.v<2)renew();mend();return}s.po=wrap({v:2,t:s.t,sd:(s.sd^0x5bd1e995)|0,id:1,k:{el:0,ch:0,ld:0,coup:0},n:[],c:{}});for(const n of WU.CODES)if(n!==s.me&&s.N[n].al)start(n,1).y0='st'}
// 画面とテストに渡す、国の政治のまとめ
const gov=n=>{const c=C(n);if(!c)return null;return{ty:typeOf(c),sy:c.r,ap:c.a,st:c.s,c}};
const nextOf=(n,c=C(n))=>{if(!mode(n,c))return null;const L=[];if(c.x)L.push([c.x,'総選挙']);if(c.xp)L.push([c.xp,'大統領選挙']);L.sort((a,b)=>a[0]-b[0]);if(L.length>1&&L[0][0]===L[1][0])L.splice(0,2,[L[0][0],'大統領選挙と総選挙']);const f=L[0];if(!f)return null;return{t:f[0],n:mode(n,c)==='A'?'制限選挙':f[1],left:Math.max(0,f[0]-S().t),w:c.w?{k:HOLD[c.w.k],t:c.w.t,u:c.w.u}:null,L}};
WU.pol={on,gov,C,init,step,month,vote,start,coup,change,leave,shake,hold,crisis,person,nameOf,age,titleOf,pname,pabbr,pcol,pinfo,loose,isReal,isPart,splitP,foundP,mergeP,endP,mode,about,seatsN,nextOf,mood,reasons,look,aim,typeOf,support,split,rnd,base,REL,near0,HOLD,cyc,cycP,limitN};
})(globalThis);
