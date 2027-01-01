// ゲームの計算(画面に依存しない)。状態 S はそのままJSONで保存できる
(function(G){'use strict';
const WU=G.WU,{NAT,SK,SKB,SKE,SKM,SKX,SKI,SKU,skillsAt,CIV,TERR,ARMY,LAW,AGEL,DEMOC,WEAR,KEEP,MOVEC,DM,POL,BLD,TAC,TRAIT,genName,genCap,PS}=WU,M=WU.MAP.reg;
const SKS=Object.keys(SK),CIVS=Object.keys(CIV),CODES=Object.keys(NAT);
const ID=Object.fromEntries(M.map((r,i)=>[r.n,i])),POPX={};
for(const w of WU.POPS.split(/\s+/)){const q=w.match(/^(.*?)([\d.]+)$/);POPX[q[1]]=+q[2]}
const HOME=M.map(()=>true);
// 州や都市に分けた地域。u:分ける前の地域の番号(もとの番号は、中心の地域が引き継ぐ),q:その中での割合。FAM={分ける前の番号:[分けたあとの番号]} OLDN:分ける前の地域の数
const FAM={},root=i=>M[i].u??i,part=i=>M[i].q??1;M.forEach((r,i)=>(FAM[root(i)]=FAM[root(i)]||[]).push(i));
const OLDN=Object.keys(FAM).length,FV=M.map((_,i)=>FAM[root(i)].reduce((a,j)=>a+M[j].v,0));
const CAP0={};M.forEach((r,i)=>{if(r.c)CAP0[r.o]=i});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let S=null;
// 国 n の正式な首都。遷都すると x.c0 に入る。いまの首都(x.cap)は、正式な首都を奪われているあいだだけ、これと違う地域になる
const seat=n=>S.N[n].c0??CAP0[n];
const seq=t=>{t|=0;t=Math.imul(t^t>>>15,1|t);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rnd=()=>seq(S.sd=(S.sd+0x6D2B79F5)|0);
const K=(a,b)=>a<b?a+'|'+b:b+'|'+a;
const rel=(a,b)=>S.rel[K(a,b)]||0,addRel=(a,b,d)=>{if(a!==b)S.rel[K(a,b)]=clamp(Math.round(rel(a,b)+d),-100,100)};
const war=(a,b)=>K(a,b) in S.war,ally=(a,b)=>K(a,b) in S.al,nap=(a,b)=>(S.nap[K(a,b)]||0)>S.t,trade=(a,b)=>K(a,b) in S.tr;
const vassalOf=(a,b)=>S.N[a].vs===b,friend=(a,b)=>a===b||ally(a,b)||coal(a,b)||sameBloc(a,b)||sameSide(a,b)||vassalOf(a,b)||vassalOf(b,a)||(S.N[a].vs&&S.N[a].vs===S.N[b].vs);
// 同じ包囲網に加わっている国どうし
const coal=(a,b)=>!!(S.co&&S.co.st&&S.co.m.includes(a)&&S.co.m.includes(b));
// 同じ陣営の国どうし。属国は宗主国の陣営に入っているものとして扱う
const blocOf=n=>{const h=S.N[n].vs||n;return S.bl.find(b=>b.m.includes(h))},sameBloc=(a,b)=>{const x=S.bl.length&&blocOf(a);return!!x&&x===blocOf(b)};
// 大戦で同じ陣営の側について戦っている国どうし(下の「世界大戦」)
const sideOf=n=>{const j=S.bj[S.N[n].vs||n];return j===undefined?blocOf(n):blocId(j)},sameSide=(a,b)=>{if(S.bj[S.N[a].vs||a]===undefined&&S.bj[S.N[b].vs||b]===undefined)return false;const x=sideOf(a);return!!x&&x===sideOf(b)};
const other=(k,n)=>{const[a,b]=k.split('|');return a===n?b:b===n?a:null};
// 世界大戦では組が数千になるので、国の記号を切り出すのは n の組だけにする
const listOf=(o,n)=>{const p=n+'|',q='|'+n,L=[];if(tc)return(pairsOf(o)[n]||L).filter(x=>S.N[x].al);for(const k in o){const x=k.startsWith(p)?k.slice(p.length):k.endsWith(q)?k.slice(0,-q.length):null;if(x&&S.N[x].al)L.push(x)}return L};
// 月を進めるあいだ(turnSteps)だけ使う覚え書き。p:[S.war や S.al,{国:相手の国(登録した順)}] v:{宗主国:属国} a:生きている国。ターンの外では null で、いつも数え直す
// S.war・S.al・S.tr の組、S.N の al・vs を書きかえたら、必ずすぐあとで forget() を呼ぶ
let tc=null,tk=null;const memo=()=>({p:[],v:null,a:null}),forget=()=>{tk=null;if(tc)tc=memo()}; // tk:UI に渡しているあいだ、しまっておく分
function pairsOf(o){let e=tc.p.find(e=>e[0]===o);if(!e){const m={};for(const k in o){const j=k.indexOf('|'),a=k.slice(0,j),b=k.slice(j+1);(m[a]??=[]).push(b);(m[b]??=[]).push(a)}tc.p.push(e=[o,m])}return e[1]}
const alive=()=>tc?(tc.a??=CODES.filter(n=>S.N[n].al)).slice():CODES.filter(n=>S.N[n].al),enemies=n=>listOf(S.war,n),allies=n=>listOf(S.al,n);
const vassals=n=>{if(!tc)return CODES.filter(x=>S.N[x].al&&S.N[x].vs===n);if(!tc.v){tc.v={};for(const x of CODES)if(S.N[x].al&&S.N[x].vs)(tc.v[S.N[x].vs]??=[]).push(x)}return tc.v[n]?tc.v[n].slice():[]};
/* ---- 他国の領土にいる軍 ---- */
// 自国の部隊が入れるのは、味方(同盟国・属国・同じ陣営・同じ包囲網)の領土と、通行協定を結んだ国の領土
// S.gs=[{n:部隊の国,i:いる地域,m,fm}]。その地域の持ち主の部隊 S.R[i] とは混ぜない。1つの国につき1地域に1件
// S.ps={'通る国>通す国':協定が切れる月}
const pact=(g,h)=>(S.ps[g+'>'+h]||0)>S.t,pass=(n,h)=>n===h||!war(n,h)&&(friend(n,h)||pact(n,h));
const hosts=n=>alive().filter(h=>h!==n&&pass(n,h)),abroad=n=>S.gs.filter(g=>g.n===n),guests=i=>S.gs.filter(g=>g.i===i);
// 地域 i に n の軍が入れるか。海外基地のある地域は、協定が切れても入れる
const enter=(n,i)=>pass(n,S.R[i].o)||!war(n,S.R[i].o)&&!!baseOf(n,i);
const RAD=Math.PI/180,geo=(x,y)=>[x*RAD,(Math.atan(Math.exp(-y*RAD*.8))-Math.PI/4)/.4],POS=M.map(r=>geo(r.x,r.y)); // geo:地図の座標を経度と緯度に直す。POS:地域の中心の経度と緯度
const NONE={m:0,fm:0},troop=(i,n)=>S.R[i].o===n?S.R[i]:S.gs.find(g=>g.i===i&&g.n===n)||NONE; // 地域 i にいる n の部隊。見るだけ
function box(i,n){let g=troop(i,n);if(g===NONE){S.gs.push(g={n,i,m:0,fm:0});vc={}}return g} // 同じ。いなければ場所を作る
// 国ごとの地域一覧。持ち主が変わったら作り直す
let oc=null,vc={},ec={};const regs=n=>{if(!oc){oc={};vc={};for(const c of CODES)oc[c]=[];S.R.forEach((r,i)=>oc[r.o].push(i))}return oc[n].slice()},own=(r,n)=>{r.oc=[r.o,(r.oc||[])[0]].filter(z=>z&&z!==n&&war(n,z)).map(z=>[z,S.war[K(n,z)]])[0]||null;r.o=n;r.nx=(r.nx||0)+1;r.w=0;if(r.rb)DM.back(S.R.indexOf(r),r.rb);r.rb=r.rh=r.rc=0;delete r.rg;delete r.ql;r.tk=S.t;oc=null;ec={}}; // r.oc は、その地域を奪った戦争の[相手,開戦の月]。味方へ渡したときは引き継ぐ
const agg=n=>S.ag[n]; // 攻撃性は国に関係なく、ゲームごとにくじで決まる
const nb=i=>M[i].a.concat(M[i].s),isSea=(i,j)=>M[i].s.includes(j);
const year=()=>2027+Math.floor((S?S.t:0)/12),month=()=>(S?S.t:0)%12+1;
// 国の名前。統合した国は、セーブの側(S.nn)に持つ新しい名前を使う。NAT は書きかえない
const nm=n=>S&&S.nn&&S.nn[n]&&S.nn[n].n||NAT[n][0];
// 国 g を引きついだ国。統合や自主併合でなくなった国は、受けついだ国に読みかえる。hm:地域 i のもとの国。人口の年齢の形だけは、土地のものなので M[i].g をそのまま使う
const heir=g=>S.ur&&S.ur[g]||g,hm=i=>heir(M[i].g);
function log(x,imp,who){who=who?who.slice():[];S.log.push({t:S.t,x,i:imp||0,w:who||[],k:S.lc=(S.lc||0)+1});if(S.log.length>260)S.log.splice(0,60);if(imp)yearLog(x,who||[])}
/* ---- 1年の記録 ---- */
// S.yr={t:数え始めた月,v:{国:経済力},r:{国:地域の数},dd:世界の戦死者,w:宣戦布告の数,f:なくなった国の数} S.yl=[{t,x:出来事,w:関わった国,s:重み}]。毎年1月に新聞の特別号(S.nw の y が付いた1件)にして、数え直す
const YEV=[[/が滅亡した$/,6],[/に降伏した$/,6],[/を併合した$/,5],[/に自主的に併合された$/,5],[/が統合し、「.+」が誕生した$/,8],[/国として復活した$/,4.8],[/の首都.+の手に落ちた$/,4],[/が首都を.+へ移した$/,2.5],[/の属国になった$/,4],[/包囲網.*(宣戦布告した|を結んだ)/,4],[/に宣戦布告した$/,3],[/が講和した/,2.5],[/世界大戦が始まった$/,9],[/世界大戦が終わった$/,8],[/が大戦に突入した$/,6],[/の大戦が終わった$/,5],[/の側で大戦に参戦した(。決め手は.+)?$/,2],[/が分裂し/,4.5],[/を結成した$/,4],[/で解散した$|を解散した$|末に解散した$/,4],[/を脱退した$/,2],[/同盟を結んだ$/,1]],YMAX=60;
function yearLog(x,w){const e=YEV.find(e=>e[0].test(x));if(!e||!S.yr)return;if(/宣戦布告した$/.test(x))S.yr.w++;if(e[1]>=5)S.yr.f++;S.yl.push({t:S.t,x,w,s:e[1]+Math.log2(1+Math.max(0,...w.map(n=>S.N[n]?S.N[n].v:0)))*.8});if(S.yl.length>YMAX)S.yl.splice(S.yl.reduce((a,l,i)=>l.s<S.yl[a].s?i:a,0),1)}
function yearStart(){S.yl=[];S.yr={t:S.t,v:{},r:{},dd:S.dd||0,w:0,f:0};for(const n of alive()){S.yr.v[n]=S.N[n].v;S.yr.r[n]=regs(n).length}}
function yearEnd(){const fell=/(滅亡した|に降伏した)$/;for(const l of S.yl.filter(l=>fell.test(l.x))){const d=S.yl.find(q=>/宣戦布告した$/.test(q.x)&&!/包囲網/.test(q.x)&&q.t<=l.t&&q.w[1]===l.w[0]&&q.w[0]===l.w[1]);if(d){l.d=l.t-d.t;S.yl=S.yl.filter(q=>q!==d)}} // 国を失わせた宣戦は、滅亡の1件にまとめる。d:開戦から何か月か
 const gone=new Set(S.yl.filter(l=>/(滅亡した|に降伏した)$/.test(l.x)).map(l=>l.w[0])),cap=l=>/の首都/.test(l.x),L=S.yl.slice().sort((a,b)=>b.s-a.s),ev=L.filter((l,i)=>!cap(l)||!gone.has(l.w[0])&&!L.slice(0,i).some(q=>cap(q)&&q.w[0]===l.w[0])).slice(0,10); // 首都の陥落は1国に1件
 S.nw.push({y:1,t:S.t,no:issue(),E:[],p:S.yr,ev,f:formTop(),pn:demoNews(),wn:wearNews()});yearStart()}
// 年始の特別号に載せる、人口の記事の材料。{k:種類,n:国,…}。人口の記録(x.hy)と人的資源から、あてはまるものを上から選ぶ。S.np={種類:載せた月}。同じ種類は3年あける
function demoNews(){const me=S.me,x=S.N[me],np=S.np=S.np||{},H=(x.hy||[]).filter(r=>r[0]%12===0),a=H[H.length-1],b=H.length>2?H[H.length-2]:null,A=alive(),L=[];if(!a)return null;const at=x.gt!==undefined&&S.t-x.gt<=12&&lawAge(me)>1,yd=n=>{const v=DM.between(18,41),d=DM.dot(S.dm.dead[n],v);return d/(d+DM.dot(DM.total(n).M,v)+DM.dot(S.dm.mil[n],v)||1)};
 if(at)L.push({k:'age',n:me,l:lawAge(me)});if(x.mp&&x.mp[1]>0&&manRate(me)<DEMOC.low)L.push({k:'few',n:me,c:x.mp[0],q:Math.round(manRate(me)*100)});
 if(x.wz!==undefined&&S.t-x.wz>=216)L.push({k:'post',n:me,y:2027+Math.floor(x.wz/12),c:DM.dot(DM.total(me).M,DM.between(18,19))});if((x.pol.natal||x.pol.care)&&a[4]<a[5])L.push({k:'pol',n:me,c:a[5]-a[4],w:x.pol.natal?x.pol.care?2:0:1});
 const mine=yd(me);if(mine>=.03)L.push({k:'lost',n:me,p:Math.round(mine*100),c:Math.round(x.kd)});
 if(b&&b[4]>0){const q=a[4]/a[1]/(b[4]/b[1])-1; // 領土が変わっても比べられるように、人口に対する割合で見る
  if(q<=-.04)L.push({k:'fewer',n:me,p:Math.round(-q*100),c:a[4],w:(x.wb??1)<.95});else if(q>=.04&&(x.wb??1)>.8)L.push({k:'baby',n:me,p:Math.round(q*100),c:a[4]})}
 if(b)for(const z of[450,400,350,300,250,210,140])if(a[8]>=z&&b[8]<z){L.push({k:'old',n:me,p:z/10,q:a[8]/10});break}
 if(x.lf&&labCut(me)>=.03)L.push({k:'work',n:me,p:Math.round(x.lf.f*100)});
 const w=A.filter(n=>n!==me).map(n=>[n,yd(n)]).sort((p,q)=>q[1]-p[1])[0];if(w&&w[1]>=.08)L.push({k:'abroad',n:w[0],p:Math.round(w[1]*100)});
 const P=A.map(n=>[n,demoRow(n)[1]]).sort((p,q)=>q[1]-p[1]);L.push({k:'world',n:P[0][0],m:P[1]?P[1][0]:null,c:P.reduce((s,p)=>s+p[1],0),d:H.length>1?a[4]-a[5]:null});
 const g=L.find(q=>!(q.k in np)||S.t-np[q.k]>=36)||null;if(g)np[g.k]=S.t;return g}
// 自国の人的資源の知らせ。境目を越えた月に一度だけ記録に残す。x.nt は、いま知らせてある段階(1:残り2割を切った 2:ほとんどない)
function demoNote(){const n=S.me,x=S.N[n];if(!x.al||!x.mp||!(x.mp[1]>0))return;const q=manRate(n),was=x.nt||0,now=q<.05?2:q<DEMOC.low?1:q>.3?0:was;if(now>was)log(now>1?'徴兵できる人がほとんど残っていない。徴兵の制度や対象年齢を見直すか、講和を考えたい':'徴兵できる人が残り少なくなった。「国勢」の「人的資源」で確かめられる',1,[n]);if(now)x.nt=now;else delete x.nt}
// S.vx は新聞の声の記録。使った声の順番と、最近の10号の紙面(newschorus.js の store)
const issue=()=>S.no=(S.no||0)+1; // 新聞の号数。S.vo・S.vc は開戦と終戦の号外が何回目かで、街の声の繰り返しを避けるのに使う
const tension=d=>{S.ten=clamp(S.ten+d,0,100)};
const resist=n=>Math.min(98,NAT[n][3]+(S.N[n].pol.moral?10:0));

/* ---- 経済と人口 ---- */
const value=i=>M[i].v+(S.R[i].dv||0);
const lawPen=n=>{const x=S.N[n];let p=1-LAW[x.law].i;if(x.pol.women)p*=DEMOC.lab.women;return 1-p};
// 収入への人口の補正。徴兵制度による減り(law)と労働力不足による減り(lab)は、どちらも働き手が兵になるためなので、重い方だけを数える。age:徴兵対象年齢の政策 old:高齢化の負担
// 労働力の計算(x.lf)は月に1回、refresh で行う。x.lf={w:15〜64歳の民間人,a:15〜64歳の兵と戦死者,f:充足率,o:高齢化率,b:もとの国々の2027年の高齢化率}
// 始めから兵の割合が高い国(北朝鮮など)は、2027年の経済力にもうその分が入っているので、そこから増えた分だけを数える
const lab0={},labFree=n=>lab0[n]??=(()=>{const D=WU.DEMO0[n],w=(a,b)=>DM.sum(D.M.slice(a,b))+DM.sum(D.F.slice(a,b)),m=NAT[n][5]*1000;return m/(m+NAT[n][6]*1e6*w(3,13)/w(0,18))*1.1})();
const labCut=n=>{const x=S.N[n],c=DEMOC.lab;return x.lf?Math.min(c.max,Math.max(0,1-x.lf.f-Math.max(c.free,labFree(n)))*c.k)*(x.pol.women?c.women:1)*(x.pol.elder?c.elder:1):0},oldCut=n=>{const x=S.N[n],c=DEMOC.old;return x.lf?Math.min(c.max,Math.max(0,x.lf.o-x.lf.b-c.free)*c.k)*(x.pol.elder?c.elder:1):0};
// wear:戦争疲労度による減り k0:戦争疲労度がないときの倍率
const popFx=n=>{const law=1-lawPen(n),lab=labCut(n),age=AGEL[lawAge(n)].i,old=oldCut(n),wear=wearFx(n,'inc'),q=(1-Math.max(law,lab))*(1-age)*(1-old);return{law,lab,age,old,wear,k0:Math.max(DEMOC.floor,q),k:Math.max(DEMOC.floor,q*(1-wear))}};
// 軍の維持費。数値は data.js の ARMY。UPM は兵1人あたりの、毎月の額
// ARMY0[n]={g:始めの収入,m:始めの兵の数,k:始めの兵の数までの、1人あたりの額の倍率}。地図と国のデータだけで決まり、ゲーム中も変わらない。自国もコンピューターの国も同じ式で、保存データには何も足さない
// 始めの維持費 u が、収入 g から残す額 r を引いた額 t を超える国だけ、始めの軍の分を g-r×(keep+(1-keep)×t/u) に抑える。u=t でつながるので、急に変わる所はない
const UPM=ARMY.man,ARMY0={};for(const n in NAT){const g=M.reduce((a,r)=>a+(r.o===n?r.v:0),0)*150*LAW[1].i,m=NAT[n][5]*1000,u=m*UPM,r=Math.max(g*ARMY.room,ARMY.min),t=g-r;ARMY0[n]={g,m,k:u>t?(g-r*(ARMY.keep+(1-ARMY.keep)*t/u))/u:1}}
// 国 n の兵 c 人分の額(スキルと広げすぎの補正の前)。始めの数を超えた兵には、割引がない
const armyPay=(n,c)=>{const{m,k}=ARMY0[n];return UPM*(c-(1-k)*Math.min(c,m))};
// upkeep は国 n の軍が c 人のときの維持費。占領地が多すぎると増える(over)。upkeepAdd はいまの軍に d 人足したとき(負なら減らしたとき)の増え方。menFor は毎月 mo で養える、いまの軍に足せる兵の数
const payFx=n=>(1-skf(n).uk)*(1+OVER.pay*over(n)),upkeep=(n,c)=>armyPay(n,c)*payFx(n),upkeepAdd=(n,d,c=men(n))=>upkeep(n,Math.max(0,c+d))-upkeep(n,c);
const menFor=(n,mo)=>{const{m,k}=ARMY0[n],f=UPM*payFx(n),low=Math.max(0,m-men(n)),c=low*k*f;return mo<=0?0:mo<c?mo/(k*f):low+(mo-c)/f};
// ゲームの始めの、国 n の毎月の収支と資金。国を選ぶ画面で使うので、S を見ない(newGame と income に合わせる)。tight:始めの軍が収入のわりに重く、余裕が少ない国
const firstNet=n=>{const{g,m,k}=ARMY0[n];return{net:g-armyPay(n,m),mo:Math.max(80,g*1.5),tight:k<1}};
function income(n){const x=S.N[n];let g=0;for(const i of regs(n))if(!S.R[i].rb)g+=value(i)*150*(hm(i)===n?1:.8+.04*x.rs.gov);
 for(const i of regs(n))if(!S.R[i].rb)g+=50*lvl(i,'fac');
 const pf=popFx(n),g1=g*(1+.08*x.rs.ind),base=g1*pf.k;let tr=0;for(const o of listOf(S.tr,n))tr+=90*Math.sqrt(Math.min(x.v||1,S.N[o].v||1));
 let tb=0;for(const v of vassals(n))tb+=(S.N[v].v||1)*150*.2;if(x.vs)tb-=base*.2;
 const fx=skf(n),up=upkeep(n,men(n));tr*=1+fx.td;
 let pc=0;for(const p in x.pol)if(x.pol[p])pc+=base*POL[p].c;
 let rep=0;for(const d of S.due)rep+=d.to===n?d.c:d.f===n?-d.c:0;
 let bas=0;for(const b of S.bs)bas+=b.h===n?b.c:b.n===n?-b.c:0; // 海外基地の維持費
 const land=keepSum(n);
 return{base,wear:g1*(pf.k0-pf.k),trade:tr,trib:tb,up,land,pol:pc,rep,bas,net:base+tr+tb-up-land-pc+rep+bas}} // land:領土維持費 wear:戦争疲労度で減った分。base はもう引いたあとの額
/* ---- 領土維持費 ---- */
// 数値は data.js の KEEP。軍の維持費(upkeep)とは別に、もとは他国の領土だった地域を治めるのに余分にかかる。自国もコンピューターの国も同じ式
// 始めから持っていた領土(hm(i))は、奪われて取り返したときも含めて、ずっとかからない。S.own0 は講和で書きかわるので使わない
// ほかの地域も、手に入れてから KEEP.end か月(30年)たつとかからなくなる。月数は、持ち主が変わった月(S.R[i].tk)から数え、奪われて取り返すと数え直す
// 奪った戦争が続いているあいだの占領地と、反乱で収入の止まっている地域にもかからない。保存データには何も足さず、いつもいまの地図から計算する
const native0=(i,n)=>hm(i)===n,keepLeft=(i,n=S.R[i].o)=>native0(i,n)?0:S.R[i].o===n?Math.max(0,KEEP.end-(S.t-(S.R[i].tk||0))):KEEP.end,keepFree=(i,n=S.R[i].o)=>!keepLeft(i,n),capKm=(n,i)=>{const c=S.N[n].cap;return c>=0?dist(c,i):0};
const keepDist=km=>{const L=KEEP.km;for(let k=0;k<L.length;k++)if(km<=L[k][0])return k?L[k-1][1]+(L[k][1]-L[k-1][1])*(km-L[k-1][0])/(L[k][0]-L[k-1][0]):L[0][1];return L[L.length-1][1]};
const keepBase=i=>{const r=S.R[i];let v=devLv(i,'home')+r.f;for(const k in r.b)v+=r.b[k];return KEEP.k*(KEEP.flat+KEEP.eco*(value(i)*150)**KEEP.pow+KEEP.pop*r.pop+KEEP.lv*v)};
const keepEase=(n,v=over(n))=>1/(1+KEEP.ease*v),keepMul=(n,i)=>keepDist(capKm(n,i));
// いまの毎月の維持費。かからない地域は0
const keepNo=(i,n=S.R[i].o)=>native0(i,n)?'始めからの領土':keepFree(i,n)?`手に入れてから${KEEP.end/12}年たった領土`:rebWar(i)?'戦争中の占領地':S.R[i].rb?'反乱で収入なし':'';
const keepCost=(i,n=S.R[i].o,e=keepEase(n))=>keepNo(i,n)?0:keepBase(i)*keepMul(n,i)*e;
// 国 n の合計。倍率は、領土か首都が変わるまで覚えておく
function keepSum(n){const c=S.N[n].cap;let h=ec[n+'k'];if(!h||h.c!==c)h=ec[n+'k']={c,L:regs(n).filter(i=>!native0(i,n)).map(i=>[i,keepMul(n,i)])};if(!h.L.length)return 0;let t=0;for(const[i,k]of h.L)if(!S.R[i].rb&&!keepFree(i,n)&&!rebWar(i))t+=keepBase(i)*k;return t&&t*keepEase(n)}
// 地域 i が国 n の領土のとき、毎月の収入に入る額(維持費を引く前)。始めからの領土でなければ占領統治の技術で変わる
const landInc=(i,n=S.R[i].o,k=popFx(n).k)=>S.R[i].rb?0:(value(i)*150*(hm(i)===n?1:.8+.04*S.N[n].rs.gov)+50*lvl(i,'fac'))*(1+.08*S.N[n].rs.ind)*k;
/* 領土を取ったときの見込み */
// 国 n の領土に、地域を1つずつ足していくときの見込み。skip:まだ自国のものと数えない地域(戦争で占領していて、手放すかもしれない所) soon:いまは占領地でも、講和すると維持費がかかり始める地域
// {n,has:領土の地域,net:毎月の収支(足した分も含む),got:足した地域}。画面の見込みと、コンピューターの国の判断の両方に使う
function realm(n,skip=[],soon=[]){const has=new Set(regs(n)),k=popFx(n).k,q={n,has,k,e:keepEase(n),bd:burden(n),up:armyPay(n,men(n))*(1-skf(n).uk),got:[],net:flow(n)};
 for(const i of new Set(skip))if(has.delete(i)){q.net-=landInc(i,n,k);if(alien(i))q.bd--}
 for(const i of soon)q.net-=keepBase(i)*keepMul(n,i)*q.e;return q}
// i を足したときの見込み。km:首都からの距離 inc:収入 fee:維持費 army:広げすぎで増える軍の維持費 net:収支の変化
function landPlan(q,i){const n=q.n,home=native0(i,n),km=capKm(n,i),inc=landInc(i,n,q.k),fee=home?0:keepBase(i)*keepDist(km)*q.e,ov=b=>clamp((b-OVER.free)*OVER.up,0,OVER.max),army=home?0:q.up*OVER.pay*(ov(q.bd+1)-ov(q.bd));return{i,home,km,inc,fee,army,net:inc-fee-army}}
function realmAdd(q,i,p=landPlan(q,i)){q.has.add(i);q.got.push(i);q.net+=p.net;if(!p.home)q.bd++;return p}
// コンピューターの国にとっての値打ち。0以下なら、ポイントが余っていても取らない。もとの自国の領土は必ず取り返す
// 反乱を抑える守備兵の維持費(の一部)を引いてもなお利益が残るかを見る。首都に近い土地、自国の領土に囲まれた土地には、国境を整える値打ちを足す
function landWorth(q,i,p=landPlan(q,i)){if(p.home)return 1e6+p.inc;const A=KEEP.ai,N=nb(i),edge=N.filter(j=>q.has.has(j)).length/(N.length||1);if(p.net<0&&q.net+p.net<0)return-1;
 return p.net-p.inc*A.min-rebNeed(i)*UPM*A.guard+p.inc*(A.edge*edge+(p.km<=A.near[0]?A.near[1]:0))}
// L のうち、国 z が取りたい地域を、取りたい順に選ぶ。1つ取るたびに、収支を計算し直す
const landPick=(q,L)=>{let b=null,bs=0;for(const i of L){const p=landPlan(q,i),w=landWorth(q,i,p);if(w<=0)continue;const s=p.home?w:w*(nb(i).some(j=>q.has.has(j))?1:.5)/(1+p.km/KEEP.ai.far);if(s>bs){bs=s;b=i}}return b};
function landWant(z,L,q=realm(z,L)){const out=[],R=new Set(L);for(let i;(i=landPick(q,R))!==null;){R.delete(i);realmAdd(q,i);out.push(i)}return out}
/* ---- スキル ---- */
// S.N[n].sk={取ったスキル:1}。国の技術(工業・占領統治・衛星)は S.N[n].rs の段階
// どちらも資金だけで取る。開始時の経済力(V0)が大きい国ほど高い。領土が増えたり減ったりしても変わらない
const V0={};for(const r of M)V0[r.o]=(V0[r.o]||0)+r.v;
// 費用を払うと訓練が始まり、月数がたつと身につく。進められるのは、3つの枝と国の技術を合わせて一度に1つだけ。S.N[n].ln={枝:[スキル,残りの月数]}。前の版で同時に始めた分は、すべて終わるまで次を始められない。研究所が多いほど、1か月に進む量(labSpd)が増える
const laneOf=c=>SK[c]?SK[c].b:'ci',labSpd=n=>1+.25*Math.sqrt(regs(n).reduce((a,k)=>a+lvl(k,'lab'),0)),mons=(n,w)=>Math.max(1,Math.ceil(w/labSpd(n)-1e-9)),tTime=(n,c)=>mons(n,SK[c]?SK[c].w:3+S.N[n].rs[c]),inLane=(n,c)=>(S.N[n].ln[laneOf(c)]||[])[0],tLeft=(n,b)=>S.N[n].ln[b]?mons(n,S.N[n].ln[b][1]):0,
 // いま訓練しているもの。なければ undefined。いくつかあるときは、最後に終わるもの
 nowOn=n=>Object.values(S.N[n].ln).sort((a,b)=>b[1]-a[1]).map(l=>l[0])[0];
const SKP=2.3,SKV=.8,skRate=n=>SKP*(V0[n]||.1)**SKV,tBase=(n,c)=>{if(SK[c])return has(n,c)?0:SK[c].c;const l=S.N[n].rs[c]+1;return l>5?0:80*l*l+60},tCost=(n,c)=>{const b=tBase(n,c);return b&&fee10(n,b)},fee10=(n,b)=>Math.max(10,Math.round(b*skRate(n)/10)*10);
const has=(n,k)=>!!S.N[n].sk[k],opened=(n,k)=>!SK[k].r.length||SK[k].r.some(q=>has(n,q));
// 取れない理由。取れるなら空の文字
function learnNo(n,c){const x=S.N[n],p=tCost(n,c);return!p?SK[c]?'取得済み':'完了':inLane(n,c)===c?'訓練中':SK[c]&&!opened(n,c)?'先に上のスキルが必要':nowOn(n)?'ほかを訓練中':x.mo<p?'資金が足りない':''}
const mxc=new WeakMap();
function gain(n,c){const x=S.N[n];if(SK[c])x.sk={...x.sk,[c]:1};else x.rs[c]++;vc={}}
function learn(n,c){if(learnNo(n,c))return false;const p=tCost(n,c),x=S.N[n];x.mo-=p;spent(n,'k',p);x.ln[laneOf(c)]=[c,SK[c]?SK[c].w:3+x.rs[c]];const i=rvOf(n).indexOf(c);if(i>=0)x.rv=x.rv.filter((_,j)=>j!==i);return true}
// 予約。S.N[n].rv=[次に進めるもの,…]。前の訓練が終わって資金がたまると、先頭から自動で始まる。国の技術は、同じものを段階の数だけ並べる
const rvOf=n=>S.N[n].rv||[],rvLv=(n,c)=>S.N[n].rs[c]+[nowOn(n),...rvOf(n)].filter(k=>k===c).length;
// 予約できない理由。できるなら空の文字
const rvNo=(n,c)=>CIV[c]?rvLv(n,c)>=5?'完了':'':has(n,c)?'取得済み':inLane(n,c)===c?'訓練中':rvOf(n).includes(c)?'予約済み':'';
// c まで進むのに足りないスキルを、上から順に並べたもの。道がいくつかあるときは、費用の合計がいちばん安い道
function rvPath(n,c){if(rvNo(n,c))return[];if(CIV[c])return[c];const X=new Set([...Object.values(S.N[n].ln).map(l=>l[0]),...rvOf(n)]),Q={},go=k=>Q[k]=Q[k]||(has(n,k)||X.has(k)?[0,[]]:(b=>[b[0]+SK[k].c,[...b[1],k]])(SK[k].r.map(go).sort((a,b)=>a[0]-b[0])[0]||[0,[]]));return go(c)[1]}
// 予約の並び L の費用の合計と、今の収入のまま進めたとき全部が身につくまでの月数。資金が足りず、たまる見込みもなければ t は null
function rvPlan(n,L){const x=S.N[n],net=income(n).net,on=nowOn(n),lv={},mo=x.mo+x.sv;let fee=0,t=on?tLeft(n,laneOf(on)):0;for(const c of L){let b,w;if(SK[c]){b=SK[c].c;w=SK[c].w}else{const l=lv[c]=(lv[c]??x.rs[c]+(on===c?1:0))+1;b=80*l*l+60;w=2+l}
  fee+=fee10(n,b);if(t!==null&&mo+net*t<fee)t=net>0?Math.ceil((fee-mo)/net):null;if(t!==null)t+=mons(n,w)}return{fee,t}}
// 予約の先頭を、始められるなら始める
function rvGo(n){const x=S.N[n],c=rvOf(n)[0];if(!c||nowOn(n)||x.mo+x.sv<tCost(n,c))return false;x.mo+=x.sv;x.sv=0;return learn(n,c)}
// c までをまとめて予約する。何も訓練していなければ、すぐ最初の1つを始める。予約した数を返す
function reserve(n,c){const L=rvPath(n,c);if(L.length){S.N[n].rv=[...rvOf(n),...L];rvGo(n)}return L.length}
// c の予約と、それがないと進めなくなる先の予約を取り消す。c がなければすべて取り消す。積み立ては資金に戻す
function unreserve(n,c){const x=S.N[n],L=rvOf(n),i=c?L.lastIndexOf(c):-1,X=new Set(Object.values(x.ln).map(l=>l[0]));x.rv=!c?[]:L.filter((k,j)=>{if(j===i)return false;if(CIV[k])return true;const ok=opened(n,k)||SK[k].r.some(q=>X.has(q));if(ok)X.add(k);return ok});x.cur=null;if(!x.rv.length){x.mo+=x.sv;x.sv=0}return L.length-x.rv.length}
// 訓練を1か月進め、終わったものを身につける
function train(n){const x=S.N[n],v=labSpd(n);for(const b in x.ln){const l=x.ln[b],c=l[0];l[1]-=v;if(l[1]>1e-9)continue;delete x.ln[b];gain(n,c);if(n===S.me)log(`${SK[c]?'スキル':'国の技術'}「${SK[c]?SK[c].n:CIV[c].n}」を取った`,1,[n])}}
// 戦闘画面や新聞の絵に出す車両と航空機。持っているスキルの数で決まる見た目だけのもので、戦いの計算には関わらない。[[種類,世代,数],…]
const kitOf=n=>{const c=b=>SKS.filter(k=>SK[k].b===b&&has(n,k)).length,[a,d,s]=['at','df','sp'].map(b=>Math.round(c(b)*8/30)),g=v=>Math.min(6,1+Math.floor(v*.7)),K=[['inf',g((a+d+s)/3),1]];
 if(a>1)K.push(['arm',g(a),20*a]);if(a>2)K.push(['art',g(a),20*a]);if(d>1)K.push(['at',g(d),20*d]);if(d>3)K.push(['aa',g(d),20*d]);if(s>1)K.push(['ftr',g(s),1]);if(s>4)K.push(['bmb',g(s),1]);return K};
// 持っているスキルの効果の合計。どの種類も足し合わせ、SKX の上限で止める。SKM の種類は 1 に足した倍率。ii:条件つきの強さを、条件のそろう見込みで国力に数える分([攻め,守り])
const skf=n=>{const k=S.N[n].sk;let e=mxc.get(k);if(!e){e=Object.fromEntries(Object.keys(SKE).map(f=>[f,SKM.includes(f)?1:0]));for(const q in k)if(SK[q])for(const f in SK[q].f)e[f]+=SK[q].f[f];for(const f in SKX)e[f]=Math.min(SKX[f],e[f]);
 e.ii=[SIT.a,SIT.d].map(T=>Object.keys(T).reduce((a,f)=>a+e[f]*SKI[f][1],0));mxc.set(k,e)}return e};
// 画面に出す合計 [[種類,合計,上限で止まっているか]]
const skSum=n=>{const e=skf(n);return Object.keys(SKE).map(f=>[f,+(e[f]-(SKM.includes(f)?1:0)).toFixed(4),SKX[f]!==undefined&&e[f]>=SKX[f]-1e-9]).filter(x=>x[1]>0)};
// 攻撃・守りの強さ(兵1人あたり)。cut:守りのうち、スキルで上がった分を無視する割合。rawP はその平均。might は、条件つきのスキルも見込みで数える(国力や戦力の見積もりに使う)
const ageEff=n=>S.N[n].ef||1,atP=n=>{const e=skf(n);return(e.at+e.pw-1)*ageEff(n)},dfP=(n,cut=0)=>{const e=skf(n);return(1+(e.df+e.pw-2)*(1-cut))*ageEff(n)},rawP=n=>(atP(n)+dfP(n))/2,might=n=>{const i=skf(n).ii;return(atP(n)*(1+i[0])+dfP(n)*(1+i[1]))/2};
// 占領地(もとは他国の地域で、奪った戦争がまだ続いている)でも徴兵できる。戦争が終わるか、もとの国が滅んだら本国と同じ条件になる。上限は本国の1/10、費用は5倍。もとが他国の地域では、前の持ち主が集めた人数(dr)とは別に、手に入れてから集めた人数(od)で数える
const OCC={cap:.1,cost:5},DRAFT=.1; // DRAFT は本国での1人あたりの費用
const native=i=>HOME[i]&&hm(i)===S.R[i].o,foreign=i=>!native(i)&&!!S.N[hm(i)].al,occupied=i=>{const r=S.R[i];return foreign(i)&&!!r.oc&&S.war[K(r.o,r.oc[0])]===r.oc[1]},draftCost=(i,k=lawAge(S.R[i].o))=>DRAFT*(1+AGEL[k].c)*(occupied(i)?OCC.cost:native(i)&&invaded(S.R[i].o)?PATR.dc:1)*(1-skf(S.R[i].o).dp);
// 祖国防衛。宣戦布告された国(とその属国)は、その戦争が続くあいだずっと、本国の守り(df)と、奪われた本国を取り返す攻撃(at)が強くなり、本国での徴兵の費用が dc 倍になる。自国もコンピューターの国も同じ
// S.iv={国:{攻めてきた国:開戦した月}}。その戦争が終わると、効果もなくなる
const PATR={df:.2,at:.2,dc:.5};
// 大戦では、宣戦された陣営の側で戦う国(加盟国・参戦国・その属国)の全部が、侵略された側になる。S.bd={S.bw の組:宣戦された陣営の番号}
const bdHit=(x,y)=>bigWar(x,y)&&S.bd[BK(x,y)]===x.id,defends=b=>S.bl.some(o=>bdHit(b,o));
const invaded=n=>{for(const e in S.iv[n])if(S.war[K(n,e)]===S.iv[n][e])return true;const b=sideOf(n);return!!b&&S.bl.some(o=>bdHit(b,o)&&sideN(o).some(e=>war(n,e)))};
// 自国に効果がついたら知らせる
function patrNote(){const v=invaded(S.me);if(v&&!S.pt)log(`侵略を受けた側の自国で「祖国防衛」が始まった。この戦争が終わるまで、本国の守りと、奪われた本国を取り返す攻撃が${Math.round(PATR.df*100)}%強くなり、本国での徴兵の費用が半分になる`,1,[S.me]);S.pt=v?1:0}
// 前の版から続く大戦で、宣戦された陣営を決める。開戦の記録、祖国防衛の記録の順に見て、どちらもなければ、もとの領土を多く奪われている側とする
function bdFill(){S.bd={};for(const k in S.bw){const X=k.split('|').map(i=>blocId(+i)),t=S.bw[k];if(!X[0]||!X[1])continue;const[a,b]=X,L=[...S.log,...S.yl].filter(l=>l.t===t).map(l=>l.x),[A,B]=[a,b].map(x=>sideN(x).flatMap(camp)),hit=(P,Q)=>P.some(q=>Q.some(e=>(S.iv[q]||{})[e]===t)),lost=(P,Q)=>S.R.filter((r,i)=>P.includes(S.own0[i])&&Q.includes(r.o)).length;
  const d=L.includes(`${a.n}と${b.n}が大戦に突入した`)?b:L.includes(`${b.n}と${a.n}が大戦に突入した`)?a:hit(A,B)!==hit(B,A)?hit(A,B)?a:b:(z=>z>0?a:z<0?b:null)(lost(A,B)-lost(B,A));if(d)S.bd[k]=d.id}}
function invade(n,e){(S.iv[n]=S.iv[n]||{})[e]=S.t;S.gv[n+'>'+e]=S.t}
function patrStep(){for(const n in S.iv){for(const e in S.iv[n])if(S.war[K(n,e)]!==S.iv[n][e])delete S.iv[n][e];if(!Object.keys(S.iv[n]).length)delete S.iv[n]}for(const k in S.bd)if(!(k in S.bw))delete S.bd[k];patrNote()}
/* ---- 人口と人的資源 ---- */
// 人口(pop、百万人)は兵を除いた民間人の数。年齢別・男女別の内訳は S.dm(demography.js)にあり、人数の出し入れは必ず DM を通す
// 兵になった人は民間人から抜け、戦死すると戻らない。除隊・解散・退役すると、そのときの年齢で民間人に戻る
// dr・od:その地域から集めた人(兵と、戦死者のうち寿命がまだ残っていた人)の数。戦死した世代は歳を取って対象年齢を過ぎるまで枠を使ったままなので、待つだけでまた集められることはない
const lawAge=n=>S.N[n].gl??1;
// 動員できる割合。どんな補正があっても、制度ごとの上限(LAW の x。総動員は全員)を超えない
const mobRate=(i,oc=occupied(i))=>{const n=S.R[i].o,x=S.N[n];return Math.min(LAW[x.law].x,LAW[x.law].m*DM.cal(M[i].g)*(.7+S.ten*.008+(x.pol.moral?.1:0))*(1+.15*lvl(i,'brk')+skf(n).dq))*(oc?OCC.cap*(x.pol.colony?2:1):1)};
// 地域 i の上限の内訳。raw:戦争疲労度がないときに、あと集められる人数 men:対象年齢の民間の男性 fit:そのうち兵役に適した人 max:政策で動員できる人数 had:そのうち、もう集めた人数 left:あと集められる人数(資金は数えない)
// 上限は、集める前の人数(今いる適した人+集めた適した人)から決める。今いる人だけで決めると、同じ兵を二重に引くことになる
function manAt(i,k=lawAge(S.R[i].o),sv){const r=S.R[i];if(r.rb)return{men:DM.lawMen(i,k),fit:0,max:0,had:0,left:0,raw:0};const[p,f]=sv||DM.served(r.o,k),c=native(i)?r.dr:r.od,fit=DM.fitMen(i,k),max=mobRate(i)*(fit+c*f),had=c*p;const L=Math.max(0,Math.min(max-had,fit)),ten=v=>Math.max(0,Math.floor((v+1e-6)/10)*10),d=r.dc||0;return{men:DM.lawMen(i,k),fit,max,had,left:ten((L+d)*(1-wearFx(r.o,'man'))-d),raw:ten(L)}} // dc:今月ここで集めた人数。月の始めの人数から割り引くので、何回に分けて集めても上限は変わらない
const quota=(i,k,sv)=>S.R[i].rb?0:manAt(i,k,sv).left;
// 国 n の合計。k:徴兵対象年齢(変えたときの見込みに使う)
function manpower(n,k=lawAge(n)){const sv=DM.served(n,k),t={men:0,fit:0,max:0,had:0,left:0,raw:0};for(const i of regs(n)){const m=manAt(i,k,sv);for(const q in t)t[q]+=m[q]}return t}
// 残りの割合。分母は、いまの政策で動員できる人数
const manLeft=t=>t.max>0?clamp(t.raw/t.max,0,1):0;
// 月ごとの人の動き。x.fn に足していき、月の終わりに x.fl へ移す。x.fa は直近の平均(新しい月ほど重い)
// b:出生 d:自然死亡 k:戦死 c:徴兵 r:退役 x:解散・除隊・離脱 e:対象年齢に達した男性 o:対象年齢を過ぎた男性 q:倒れた反乱軍 a:徴兵のうち、退役の自動補充
const tally=(n,k,c)=>{const f=S.N[n].fn=S.N[n].fn||{};f[k]=(f[k]||0)+c};
// 兵 c 人の戦死。民間人からは徴兵のときに抜けているので、もう引かない
function slain(n,c){if(!(c>0))return;S.N[n].kd+=c;S.dd+=c;DM.fall(n,c);tally(n,'k',c);const w=S.N[n].wx;if(w&&!w.e)w.d=(w.d||0)+c}
function draft(n,i,c){const r=S.R[i],k=draftCost(i);if(r.o!==n)return 0;c=Math.floor(Math.min(c,quota(i),S.N[n].mo/k));if(c<=0)return 0;DM.enlist(n,i,c,lawAge(n));r.m+=c;r.fm+=c;r[native(i)?'dr':'od']+=c;if(S.N[n].we)r.dc=(r.dc||0)+c;tally(n,'c',c);S.N[n].mo=Math.max(0,S.N[n].mo-c*k);spent(n,'d',c*k);return c}
// 予算の範囲で全国から集める。費用の安い本国が先で、余った予算を占領地に回す
function draftAll(n,b){let t=0;for(const oc of[false,true]){const L=regs(n).filter(i=>occupied(i)===oc).map(i=>[i,quota(i),draftCost(i)]),T=L.reduce((a,x)=>a+x[1]*x[2],0),f=T?Math.min(1,b/T):0;for(const[i,q,k]of L){const c=draft(n,i,q*f);t+=c;b-=c*k}if(f<1)break}return t}
// 解散。兵は武器を置いて故郷へ帰り、いまの年齢の民間人に戻る。故郷は、集めた人数(dr・od)の割合で分ける。戻した分だけ集めた人数を引くので、あとで同じ数をまた集められる。分けきれない分は首都へ
// v:帰る人の年齢の並び。渡さなければ、兵の年齢構成のまま c 人。key:動きの記録の種類
function discharge(n,c,v=DM.take(n,c),key='x'){c=DM.sum(v);if(!(c>0))return;const L=regs(n).map(i=>[i,native(i)?'dr':'od']),T=L.reduce((a,[i,k])=>a+S.R[i][k],0),b=Math.min(c,T);if(b>0)for(const[i,k]of L){const q=S.R[i][k]/T;if(!q)continue;S.R[i][k]=Math.max(0,S.R[i][k]-b*q);DM.push(i,v,b/c*q)}if(c>b)DM.push(S.N[n].cap,v,1-b/c);tally(n,key,c)}
// 兵 c 人が、地域 i の民間人になる
const sendOff=(n,i,c)=>{if(!(c>0))return;DM.push(i,DM.take(n,c));tally(n,'x',c)};
// 地域 i の兵を c 人減らす。今月もう動いた兵から先に減らす。反乱軍と戦っている地域ではできない
const disbandNo=(n,i)=>{const r=S.R[i];return r.o!==n?'自国の地域ではない':r.rb?'反乱軍と戦っている':r.m<1?'兵がいない':''};
function cut(n,i,c){const r=S.R[i];if(disbandNo(n,i))return 0;c=Math.max(0,Math.min(r.m,Math.floor(c)));r.m-=c;r.fm=Math.max(0,Math.min(r.m,r.fm-c));return c}
function disband(n,i,c){c=cut(n,i,c);if(c)discharge(n,c);if(c&&n===S.me)delete S.fq;return c}
// 全国でまとめて解散するときに減らせる地域。rear なら、味方でない国と隣り合う地域(海を隔てた隣も含む)を除く
const cutFrom=(n,rear)=>regs(n).filter(i=>!disbandNo(n,i)&&!(rear&&nb(i).some(j=>S.R[j].o!==n&&!friend(n,S.R[j].o))));
const cutMen=(n,p,rear)=>cutFrom(n,rear).reduce((a,i)=>a+Math.floor(S.R[i].m*p),0);
function disbandAll(n,p,rear){let t=0;for(const i of cutFrom(n,rear))t+=cut(n,i,S.R[i].m*p);if(t)discharge(n,t);if(t&&n===S.me)delete S.fq;return t}
/* 退役の自動補充(自国だけ)。退役で減った分だけ、毎月自動で徴兵する。戦死や解散で減った分は補わない */
// 使う資金は、手持ちの half まで。足りずに集められなかった分は S.fq に残し、翌月から補う。ためるのは、その月の退役の keep か月分まで
const REFILL={half:.5,keep:12};
// 兵 c 人を、重み w([地域,重み] の並び)に従って配る
function billet(c,w){const T=w.reduce((a,x)=>a+x[1],0);if(!(c>0&&T>0))return;let e=0,left=c,last=w[0][0];for(const[i,k]of w){if(!k)continue;e+=c*k/T;last=i;const d=Math.min(left,Math.floor(e+1e-6));S.R[i].m+=d;e-=d;left-=d}S.R[last].m+=left}
// lost:今月の退役 [地域,人数]。全国の枠から集め(安い本国が先)、退役した兵のいた地域へ入れるので、どの地域の兵の数も変わらない
function refit(n,lost){if(n!==S.me)return;if(!S.auto.fill){delete S.fq;delete S.fw;return}
 const x=S.N[n],out=lost.reduce((a,l)=>a+l[1],0),need=out+(S.fq||0);if(!need){delete S.fw;return}
 let b=x.mo*REFILL.half,got=0,poor=false;const L=regs(n).filter(i=>quota(i)>0).sort((p,q)=>draftCost(p)-draftCost(q)),Q=L.map(i=>quota(i));
 for(let a=0;a<L.length&&got<need&&!poor;){const k=draftCost(L[a]);let z=a,T=0;while(z<L.length&&draftCost(L[z])<=k*(1+1e-9))T+=Q[z++];
  const want=Math.min(need-got,T),c=Math.min(want,Math.floor(b/k));poor=c<want;let e=0,left=c;
  for(let h=a;h<z;h++){e+=c*Q[h]/T;const m0=S.R[L[h]].m,f0=S.R[L[h]].fm,d=draft(n,L[h],Math.min(left,h===z-1?left:Math.floor(e+1e-6)),1);S.R[L[h]].m=m0;S.R[L[h]].fm=f0;e-=d;left-=d;got+=d;b-=d*k}a=z}
 const now=Math.min(got,out);billet(now,lost);if(got>now)billet(got-now,regs(n).filter(i=>S.R[i].m>0&&!S.R[i].rb).map(i=>[i,S.R[i].m]));
 tally(n,'a',got);const q=Math.min(need-got,Math.max(out,1)*REFILL.keep);if(q>0)S.fq=q;else delete S.fq;
 if(got<out){if(!S.fw)log(`${poor?'資金':'徴兵できる人'}が足りず、退役した兵を補充しきれない`,1,[n]);S.fw=1}else if(!q)delete S.fw}
/* 徴兵対象年齢 */
const ageReq=(n,k)=>Math.max(0,AGEL[k].t-(enemies(n).length?40:0)),ageWait=n=>Math.max(0,(S.N[n].gt??-99)+DEMOC.cool-S.t);
// 国家存亡の危機。本土を大きく失ったか、首都を失ったか、侵略を受けて人的資源が尽きかけている
const crisis=n=>{if(!enemies(n).length)return false;const p=surrenderParts(n);return p.cl||p.lost>=DEMOC.crisis[0]||invaded(n)&&(m=>m.max>0&&m.raw/m.max<DEMOC.crisis[1])(manpower(n))};
// 選べない理由。選べるなら空
function ageNo(n,k){const a=AGEL[k];if(k===lawAge(n))return'実施中';const w=ageWait(n);if(w)return`あと${w}か月変えられない`;if(k<lawAge(n))return'';if(a.w&&!enemies(n).length)return'戦争中だけ';if(a.x&&!crisis(n))return'国家存亡の危機だけ';return S.ten<ageReq(n,k)?`緊張${ageReq(n,k)}以上`:''}
function setAge(n,k){if(!AGEL[k]||ageNo(n,k))return false;const x=S.N[n],was=lawAge(n);x.gl=k;x.gt=S.t;x.ef=round4(DM.eff(n));if(n===S.me)log(`徴兵対象年齢を「${AGEL[k].n}」(${AGEL[k].lo}〜${AGEL[k].hi}歳)に${k>was?'広げた':'変えた'}`,1,[n]);else if(k>3&&k>was&&x.v>=5)log(`${nm(n)}が徴兵の対象を${AGEL[k].hi}歳まで広げた`,0,[n]);return true}
// 変えたときの見込み。[変える前,変えた後] の人的資源と、収入・費用の違い
function agePlan(n,k){const x=S.N[n],a=manpower(n),b=manpower(n,k),i0=income(n),g=x.gl;x.gl=k;const i1=income(n);x.gl=g;return{a,b,add:b.left-a.left,inc:[i0.base,i1.base],net:[i0.net,i1.net],cost:[DRAFT*(1+AGEL[lawAge(n)].c),DRAFT*(1+AGEL[k].c)]}}
const round4=v=>Math.round(v*1e4)/1e4;
/* 毎月の人口 */
// 戦争と人手による出生の倍率。x.wb:戦争による減り(1がふつう) x.wm:戦争が続いた月数
// 戦争疲労度による減りは、戦争による減りと同じものなので、重い方だけを数える
const birthMul=n=>{const x=S.N[n],w=Math.min(x.wb??1,1-wearFx(n,'bir'));return(x.pol.care?1-(1-w)/2:w)*(x.bm??1)*(1+(x.pol.natal?DEMOC.natal:0)+(x.pol.care?DEMOC.care:0))};
// 国 n の1か月分。退役、出生、自然死亡、戦争の影響の移り変わり
function demoMonth(n){const x=S.N[n],k=lawAge(n),A=S.dm.mil[n],a=DM.total(n),J=DM.AG,mil=DM.sum(A);
 // 退役。兵はどこにいるか分けて数えていないので、国の地域にいる兵から、人数に応じて減らす
 const c=DEMOC.ret,from=Math.max(c.from,AGEL[k].hi+1),rate=DM.at('r'+from,q=>q>65?c.old:q<from?0:Math.min(c.max,c.r*(1+(q-from)*c.up))),v=DM.vec();let t=0;for(let j=0;j<J;j++)t+=v[j]=A[j]*rate[j];const lost=[];
 if(t>0){const R=regs(n).filter(i=>S.R[i].m>0&&!S.R[i].rb),M0=R.reduce((s,i)=>s+S.R[i].m,0);let q=Math.min(M0,Math.floor(t+(x.rt||0)));x.rt=round4(t+(x.rt||0)-q>=1?0:t+(x.rt||0)-q);
  if(q>0){let e=0,done=0;for(const i of R){const r=S.R[i];e+=q*r.m/M0;const d=Math.min(r.m,Math.floor(e+1e-9));if(d>0){r.m-=d;r.fm=Math.min(r.fm,r.m);e-=d;done+=d;lost.push([i,d])}}if(done){const w=DM.scaled(v,Math.min(done,t));DM.mix(A,w,-1);if(done>t)DM.mix(w,DM.take(n,done-t));S.dm.touch();discharge(n,done,w,'r')}}}
 refit(n,lost);
 // 戦争が長く続き、多くの人が兵になるほど、生まれる子が減る。終戦のあとはゆっくり戻る。20代と30代の男性が大きく欠けたときも減る
 const W=DEMOC.war,on=enemies(n).length>0,P=DM.sum(a.M)+DM.sum(a.F),wb=x.wb??1;x.wm=on?(x.wm||0)+1:Math.max(0,(x.wm||0)-2);const goal=1-W.base-Math.min(W.max,x.wm*W.m)-Math.min(W.mobMax,Math.max(0,mil/(P+mil||1)-.01)*W.mob);x.wb=round4(on?wb>goal?Math.max(goal,wb-(1-goal)/W.down):wb:Math.min(1,wb+.4/W.up));
 if(x.wb<.85)x.wl=1;else if(!on&&x.wl&&x.wb>=.97){delete x.wl;x.wz=S.t} // x.wz:戦争で減った出生が戻った月
 const mid=DM.between(20,40),here=DM.dot(a.M,mid),gone=DM.dot(A,mid)+DM.dot(S.dm.dead[n],mid);x.bm=round4(1-DEMOC.men.k*Math.max(0,gone/(here+gone||1)-DEMOC.men.free));
 // 今月、対象年齢に入る人と過ぎる人
 const L=AGEL[k],edge=q=>DM.dot(a.M,DM.at('g'+q,y=>y===q?1:0))/12;tally(n,'e',edge(L.lo-1));tally(n,'o',edge(L.hi));
 const mul=birthMul(n);let b=0,d=0;for(const i of regs(n)){const[p,q]=DM.live(i,mul,devLv(i,'home'));b+=p;d+=q}tally(n,'b',b);tally(n,'d',d)}
// 兵の年齢の記録と、実際の兵の数(移動中・国外・負傷・捕虜を含む)を合わせる。戦いの端数や、国が降伏して行き場をなくした部隊の兵は、民間人として故郷へ帰る
// 端数で兵の方が多いときは、首都の民間人から足す。それより大きく多いのは外から書き換えられたときだけなので、記録の方を合わせる
const captive=()=>{const c={};for(const k in S.ws){const w=S.ws[k];if(w.t===S.war[k])for(const n of k.split('|'))if(w[n])c[n]=(c[n]||0)+w[n][2]}return c};
function demoSync(){const c=captive(),a={};for(const r of S.R)a[r.o]=(a[r.o]||0)+r.m+r.w;for(const f of S.mv)a[f.n]=(a[f.n]||0)+f.m;for(const g of S.gs)a[g.n]=(a[g.n]||0)+g.m;
 for(const n of CODES){const A=S.dm.mil[n],real=(a[n]||0)+(c[n]||0),t=DM.sum(A),d=t-real;if(Math.abs(d)<1e-3)continue;const cap=S.N[n].cap,mine=S.N[n].al&&S.R[cap]&&S.R[cap].o===n;
  if(d>0){if(mine)discharge(n,d);else{const v=DM.take(n,d),H=S.R.map((r,i)=>i).filter(i=>hm(i)===n),P=H.reduce((s,i)=>s+S.R[i].pop,0);if(P>0)for(const i of H)DM.push(i,v,S.R[i].pop/P)}}
  else if(mine&&-d<=Math.max(500,real*.02)){const got=DM.enlist(n,cap,-d,1);tally(n,'c',got);if(-d-got>1e-3)DM.join(n,-d-got)}else DM.join(n,-d)}}
// 月の終わりの集計。兵の戦闘効率、労働力、人的資源の残り
function demoClose(roll){demoSync();const w=DM.between(15,65),o=DM.between(65,200);if(roll){const f={};for(const n of CODES)f[n]=DM.fade(n);S.R.forEach((r,i)=>{if(f[hm(i)]!==1)r.dr=+(r.dr*f[hm(i)]).toFixed(3);if(f[r.o]!==1&&r.od)r.od=+(r.od*f[r.o]).toFixed(3)})}
 for(const n of alive()){const x=S.N[n],a=DM.total(n),W=DM.dot(a.M,w)+DM.dot(a.F,w),aw=DM.dot(S.dm.mil[n],w)+DM.dot(S.dm.dead[n],w),P=DM.sum(a.M)+DM.sum(a.F);let b=0;for(const i of regs(n))b+=S.R[i].pop*DM.base65(hm(i));b/=P/1e6||1;
  x.ef=round4(DM.eff(n));x.lf={w:Math.round(W),a:Math.round(aw),f:round4(W/(W+aw||1)),o:round4((DM.dot(a.M,o)+DM.dot(a.F,o))/(P||1)),b:round4(b)};const m=manpower(n);x.mp=[m.raw,Math.round(m.max)];
  if(roll){const f=x.fn||{},g=x.fa||{},z=x.fy=x.fy||{};x.fn={};x.fl={};x.fa={};for(const k of FLOW){const v=f[k]||0,u=(x.fa0?g[k]||0:v)*.75+v*.25;if(n===S.me){if(v)x.fl[k]=+v.toFixed(1);if(u>=.1)x.fa[k]=+u.toFixed(1)}else{if(v>=.5&&'bdk'.includes(k))x.fl[k]=Math.round(v);if(u>=1&&k==='k')x.fa[k]=Math.round(u)} // ほかの国は、使う分だけ残す
   if('bdk'.includes(k)&&v)z[k]=+((z[k]||0)+v).toFixed(1)}x.fa0=1}}
 if(roll&&S.t%12===0)demoYear()}
const FLOW=['b','d','k','c','r','x','e','o','q','a'];
// 年ごとの記録 x.hy=[[月,総人口,男性,女性,出生,自然死亡,戦死,徴兵可能,高齢化率(%の10倍)]]。総人口は兵・負傷兵・捕虜を含む。自国は毎年、ほかの国は DEMOC.hist.every 年ごと
function demoRow(n){const x=S.N[n],a=DM.total(n),m=DM.sum(S.dm.mil[n]),A=DM.sum(a.M)+m,B=DM.sum(a.F),z=x.fy||{},r=Math.round;return[S.t,r(A+B),r(A),r(B),r(z.b||0),r(z.d||0),r(z.k||0),(x.mp||[0])[0],r((x.lf?x.lf.o:0)*1000)]}
function demoYear(){for(const n of alive()){const x=S.N[n];if(n===S.me||S.t/12%DEMOC.hist.every===0){(x.hy=x.hy||[]).push(demoRow(n));const cap=n===S.me?DEMOC.hist.max:DEMOC.hist.other;if(x.hy.length>cap)x.hy.splice(1,1)}x.fy={}}}
// いまの消耗が続くと、人的資源が何か月で尽きるか。直近の平均で、徴兵で減る分から、退役・除隊で戻る分と、新しく対象年齢に入る分を引く。減っていなければ null
function manEnd(n){const x=S.N[n],f=x.fa;if(!f||!x.mp||!enemies(n).length)return null;const m=manpower(n);if(!(m.max>0))return null;const rate=m.max/Math.max(1,m.fit+m.had),use=(f.c||0)-(f.r||0)-(f.x||0)-((f.e||0)-(f.o||0))*rate;return use>0&&f.c>0?m.raw/use:null}
const lawReq=(n,l)=>Math.max(0,LAW[l].t-(enemies(n).length?40:0));
function setLaw(n,l){if(S.ten<lawReq(n,l)||l===S.N[n].law)return false;S.N[n].law=l;return true}
const fortCost=i=>Math.round(600*(S.R[i].f+1)*(1-skf(S.R[i].o).fc));
// 徴兵制度 l にしたとき、あと集められる人数
const lawLeft=(n,l)=>{const x=S.N[n],w=x.law;x.law=l;const v=manpower(n).left;x.law=w;return v};
/* 画面と新聞に出す人口統計。総人口は、民間人(five)と兵(mil:現役・負傷・捕虜)の合計。どれも5歳きざみの18区分 */
// 覚えておくのは、人口が変わるまで
let SC=new Map(),SK0=null;
function demoStat(n){const T=DM.total(n);if(SK0!==S){SC=new Map();SK0=S}const h=SC.get(n),A=S.dm.mil[n],x=S.N[n];const m=DM.sum(A);if(h&&h.T===T&&h.m===m&&h.t===S.t)return h.v;
 const J=DM.AG,f=DM.frac(),five={M:DM.five(T.M),F:DM.five(T.F)},mil=DM.five(A),dead=DM.five(S.dm.dead[n]),M0=DM.sum(T.M),F=DM.sum(T.F),P=M0+F+m;let a=0,o=0,w=0;const O=DM.between(65,200),W=DM.between(15,65);for(let j=0;j<J;j++){const q=T.M[j]+T.F[j]+A[j];a+=q*Math.max(.2,j-.5+f);o+=q*O[j];w+=q*W[j]}
 const X=DM.month();let b=0,d=0;for(const i of regs(n)){const g=hm(i),[sm,sf]=X.s[g],z=DM.one(i);let e=0;for(let j=0;j<J;j++)e+=z.M[j]*(1-sm[j])+z.F[j]*(1-sf[j]);d+=e;b+=DM.born(DM.dot(z.F,DM.at('b',DM.FERT))*X.f[g]/12,e,S.R[i].pop*1e6,devLv(i,'home'),birthMul(n))*12}
 const v={pop:P,civ:M0+F,M:M0+m,F,mil:m,five,milFive:mil,deadFive:dead,age:P?a/P:0,old:P?o/P:0,work:P?w/P:0,kid:P?(five.M[0]+five.M[1]+five.M[2]+five.F[0]+five.F[1]+five.F[2])/P:0,b,d:d*12};SC.set(n,{T,m,t:S.t,v});return v}
// 人口の型。[名前,説明]
function demoType(n){const s=demoStat(n);return s.work>=.76?['労働年齢人口集中型','働く年齢の人がとても多い。移住してきた働き手の多い国に見られる']:s.old>=.21?['超高齢化型','5人に1人以上が65歳以上。若い人が少なく、兵の補充に時間がかかる']:s.old>=.14?['高齢化型','65歳以上が多く、これから若い人が減っていく']:s.kid>=.4?['人口急増型','子どもがとても多い。人口は速く増え、18年後には多くの若者が育つ']:s.kid>=.3?['若年人口型','子どもと若者が多く、兵の補充が続きやすい']:s.old>=.085?['成熟型','働く世代が厚く、子どもは減り始めている']:['人口安定型','どの世代もほぼ同じ厚さで、増え方はゆるやか']}
// y 年後に、いまの徴兵対象年齢になっている男性の人数。戦争や政策の変化は入れない参考値
const aheadMen=(n,y)=>DM.ahead(n,y,AGEL[lawAge(n)].lo,AGEL[lawAge(n)].hi,demoStat(n).b/12);
// 開発。産業(ind)は1回で経済力が1上がり、住宅(home)は生まれる子どもが増える。どちらも回数に限りはない。f は回数を入れる S.R の項目
// c は1回目の費用。地域ごと、種類ごとに、重ねるほど回数に比例して高くなるので、伸び続けるが、急には伸びない。ai はコンピューターの国が1か月に使う、手持ちの資金の割合(平和なとき、戦争中)
const DEV={ind:{f:'dv',c:2100,ai:[.35,.1]},home:{f:'hd',c:1000,ai:[.15,.05]}},devLv=(i,k)=>S.R[i][DEV[k].f]||0;
// 小国開発補正。経済力の小さい国ほど開発の費用が安く、育つにつれてふつうの費用へなめらかに近づく。資金・兵・戦争疲労・援助には左右されない。調整する数値はここにまとめる
// lines:費用の倍率は、経済力 v に対する直線 [切片,傾き] のうち、いちばん小さいもの(1まで)。1つ目は経済力1未満の国用、2つ目はそれ以上の国用で、経済力10で1になる
// rise:重ねるほど高くなる度合いは、rise+(1−rise)×倍率 occ:戦争中の占領地の経済力を数える割合 min:費用の下限
// ai:平和なときのコンピューターの国が、小さいほど多く開発に回すための調整。小ささは割引×k(1まで)で、倍率0.5以下(経済力3.75以下)の国がいちばん強く効く。ind・home は DEV の ai に足す割合、draft は徴兵に使ってよい、毎月の黒字に対する割合、pay は軍の維持費をどこまで抑えるか(維持費が収入の 1−pay×小ささ を超えたら徴兵しない)。戦争中と、割引のない国は変えない
const SDEV={lines:[[.08,.2],[.2,.08]],rise:.5,occ:.25,min:50,ai:{k:2,ind:.35,home:.1,draft:.25,pay:.5}};
// 開発の費用を決める、国 n の経済力。領土・戦争・開発が変わるまで覚えておく(ec)
const devEco=n=>ec[n]??=regs(n).reduce((a,i)=>a+value(i)*(occupied(i)?SDEV.occ:1),0);
const devRate=v=>Math.min(1,...SDEV.lines.map(([a,b])=>a+b*Math.max(0,v)));
// 開発の費用の内訳。base:基本 rate:経済規模の倍率 lv:これまでの回数 up:重ねた分の倍率 sk:スキルの倍率 c:払う費用
function devPlan(n,i,k){const base=DEV[k].c,rate=devRate(devEco(n)),lv=devLv(i,k),up=1+lv*(SDEV.rise+(1-SDEV.rise)*rate),sk=1-skf(n).dv;return{base,rate,lv,up,sk,c:Math.max(SDEV.min,Math.round(base*rate*up*sk))}}
const devCost=(n,i,k)=>devPlan(n,i,k).c;
// 住宅は、その地域で生まれる子どもを増やす(DM.born)。1回で人口の減りが止まって年0.5%増え、重ねるほど上がるが、上がり方はだんだんゆるやかになる。大人が急に増えることはない
// popRate:地域 i の人口が1か月に増える割合。いまの年齢構成での、出生から自然死亡を引いた見込み。more は、あと何回か開発したとき
function popRate(i,more=0){const p=S.R[i].pop*1e6;if(!(p>0))return 0;const{M:A,F}=DM.one(i),g=M[i].g,X=DM.month(),[sm,sf]=X.s[g];let d=0;for(let j=0;j<DM.AG;j++)d+=A[j]*(1-sm[j])+F[j]*(1-sf[j]);return(DM.born(DM.dot(F,DM.at('b',DM.FERT))*X.f[g]/12,d,p,devLv(i,'home')+more,birthMul(S.R[i].o))-d)/p}
function fort(n,i){const r=S.R[i],c=fortCost(i);if(r.o!==n||r.f>=3||S.N[n].mo<c)return false;S.N[n].mo-=c;spent(n,'f',c);r.f++;return true}
// x 回続けて開発する費用の合計。1回ごとに費用が上がるので、回数を1つずつ進めて数え、終わったらもとに戻す
function devSum(n,i,k,x){const r=S.R[i],f=DEV[k].f,had=f in r,d=r[f],e=ec[n];let c=0;for(let j=0;j<x;j++){c+=devCost(n,i,k);r[f]=(r[f]||0)+1;delete ec[n]}if(had)r[f]=d;else delete r[f];if(e===undefined)delete ec[n];else ec[n]=e;return c}
// 地域の並び L を、x 回ずつ順に開発していくときの費用。先の開発で次の費用が変わるので、仮に進めて数え、終わったら元に戻す。mo を渡すと、払えない地域は null にして飛ばす
function devBatch(n,L,k,x,mo=Infinity){const f=DEV[k].f,e=ec[n],back=[],out=[];for(const i of L){const c=devSum(n,i,k,x);if(c>mo){out.push(null);continue}mo-=c;out.push(c);const r=S.R[i];back.push([r,f in r,r[f]]);r[f]=devLv(i,k)+x;delete ec[n]}for(const[r,h,v]of back.reverse())if(h)r[f]=v;else delete r[f];if(e===undefined)delete ec[n];else ec[n]=e;return out}
// x 回まとめて開発する。1回ずつ x 回開発したときと、費用も効果も同じ。全部の費用が足りなければ、1回も開発しない
function develop(n,i,k,x=1){const c=devSum(n,i,k,x);if(S.R[i].o!==n||S.N[n].mo<c)return false;S.N[n].mo-=c;S.R[i][DEV[k].f]=devLv(i,k)+x;delete ec[n];return true}
// コンピューターの国(と、任せた自国)の開発。b までの資金で、費用の安い地域から1回ずつ。産業は、収入の少ない、もとは他国の領土だった地域を後回しにする
function aiDev(n,R,k,b){for(const[i]of R.filter(i=>!S.R[i].rb).map(i=>[i,devCost(n,i,k)*(k==='home'||hm(i)===n?1:1.25),S.R[i].pop]).sort((x,y)=>x[1]-y[1]||y[2]-x[2])){const c=devCost(n,i,k);if(c>b)break;if(develop(n,i,k))b-=c}}
/* ---- 建物 ---- */
// S.R[i].b={種類:段階}。建てられる種類の数は、都市・首都・経済力の高い地域ほど多い
const BMAX=3,lvl=(i,k)=>S.R[i].b[k]||0,bslots=i=>1+(M[i].t==='c'?1:0)+(M[i].c?1:0)+(value(i)>=1?1:0),bcost=(i,k)=>Math.round(BLD[k].c*(1+.5*lvl(i,k))*(MILB.includes(k)?1-skf(S.R[i].o).fc:1));
function canRaise(n,i,k){const r=S.R[i];return r.o!==n?'自国の地域ではない':lvl(i,k)>=BMAX?'最大':!lvl(i,k)&&Object.keys(r.b).length>=bslots(i)?'場所がない':S.N[n].mo<bcost(i,k)?'資金が足りない':''}
function raise(n,i,k){if(canRaise(n,i,k))return false;const c=bcost(i,k);S.N[n].mo-=c;if(MILB.includes(k))spent(n,'f',c);S.R[i].b[k]=lvl(i,k)+1;return true}
function raze(n,i,k){const r=S.R[i];if(r.o!==n||!r.b[k])return false;delete r.b[k];return true}
// 地図に印を出すもの。[種類,段階] を、砦、建物(BLDの順)、海外基地([種類,0,基地を置いた国])の順に返す
const built=i=>{const r=S.R[i],o=r.f>0?[['fort',r.f]]:[];for(const k in BLD)if(r.b[k])o.push([k,r.b[k]]);const b=baseAt(i);if(b)o.push(['base',0,b.n]);return o};

/* ---- 戦闘 ---- */
const strength=(n,m)=>m*might(n);
const power=n=>regs(n).reduce((a,i)=>a+strength(n,S.R[i].m),0)+[...marching(n),...abroad(n)].reduce((a,f)=>a+strength(n,f.m),0);
/* ---- 見える範囲 ---- */
// 他国の兵力が見えるのは、自国の地域から SEE[衛星技術の段階] 地域先まで。他国の領土にいる自国の部隊や、海外基地のまわりも同じ。隣は、海を隔てた隣も含む。同盟国や属国など味方の部隊は、どこにいても見える。国全体の兵士の合計(men)は、いつでも画面に出してよい
// コンピューターの国も同じ決まりで、見えない地域の兵力は見積もる
const SEE=[1,2,3,5,8,Infinity];
const seeL=n=>Math.min(SEE.length-1,S.N[n].rs.sat+skf(n).ey);
const sight=n=>{const l=SEE[seeL(n)],k=n+l;if(oc&&vc[k])return vc[k];const R=[...regs(n),...abroad(n).map(g=>g.i),...bases(n).map(b=>b.i)];if(vc[k])return vc[k];const v=vc[k]=new Uint8Array(M.length);if(l===Infinity)return v.fill(1);
 let q=R;for(const i of q)v[i]=1;for(let d=0;d<l&&q.length;d++){const p=[];for(const i of q)for(const j of nb(i))if(!v[j]){v[j]=1;p.push(j)}q=p}return v};
const seen=(n,i)=>friend(n,S.R[i].o)||(S.end&&n===S.me)||!!sight(n)[i]; // 決着がついたら、自国にはすべて見せる
const seenG=(n,g)=>friend(n,g.n)||seen(n,g.i); // 他国の領土にいる軍 g が見えるか
// 国 o の地域が n から見えるかを調べる関数。地域ごとに友好関係を調べ直さないので、seen(n,i) を o の全地域に使うより速い
const seenIn=(n,o)=>{if(friend(n,o)||S.end&&n===S.me)return()=>true;const v=sight(n);return i=>!!v[i]};
const clear=(n,o)=>regs(o).every(seenIn(n,o))&&abroad(o).every(g=>seenG(n,g));
// V(国か、国の一覧)から見た o の国力。見えない地域は、経済力1あたりの戦力で見積もる。いまの世界の平均 S.ms と、平和なときに公表されていたその国の値 S.p0 の大きいほうを使う
const avgMs=()=>{let p=0,v=0;for(const n of alive()){p+=Math.max(0,pwr(n)-S.N[n].v*1500);v+=S.N[n].v}return p/(v||1)};
// p0 は開発する前の経済力にかける。開発で経済力が伸びても、兵がその分だけ増えるわけではない
const hid=i=>Math.max(value(i)*S.ms,M[i].v*(S.p0[S.R[i].o]||0));
const est=(V,o)=>{V=[].concat(V);if(V.some(n=>clear(n,o)))return pwr(o);const F=V.map(n=>seenIn(n,o));return Math.max(20,regs(o).reduce((a,i)=>a+(F.some(f=>f(i))?strength(o,S.R[i].m):hid(i)),S.N[o].v*1500))};
// 戦争疲労度が高い国の部隊は弱くなる。祖国防衛で本国を守る部隊(inv)は、弱くならない
// b は部隊の番号(0が本隊、1からは co の順)。自国の援軍は本隊と同じ国なので、国ではなく番号で見分ける。w:兵1人あたりの強さ l:損害を減らす割合
const side=(f,at,inv,cut)=>[f,...(f.co||[])].map((g,b)=>({b,n:g.m,w:(at?atP(g.n):dfP(g.n,cut))*(1-(!at&&inv&&g.n===f.n?0:wearFx(g.n,at?'atk':'def'))),l:skf(g.n).ls})).filter(x=>x.n>0); // cut:守りのスキルのうち、敵の「一点突破」で無視される割合
const mass=u=>u.reduce((t,x)=>t+x.n,0),force=u=>u.reduce((t,x)=>t+x.n*x.w,0);
// 部隊全体での効果 k の大きさ。持っている国の兵の割合で薄まる
const share=(f,k)=>{let t=0,s=0;for(const g of[f,...(f.co||[])]){t+=g.m;s+=g.m*skf(g.n)[k]}return t?s/t:0};
// 条件つきのスキルが、いまどれだけ効いているか(0〜1。st と rp は回数で3まで)。a:攻める側 d:守る側。c:ctxOf の値 q:攻める側の兵の、守る側に対する倍率
// 兵力の差で変わるもの(nu・ud・ut)は、少しずつ変える。境目で急に変えると、兵を足して不利になることがある
const inT=k=>c=>k.includes(c.terr)?1:0,SIT={a:{ap:inT('pd'),af:inT('fj'),ah:inT('ma'),ac:inT('c'),mb:inT('pd'),mu:c=>c.dirs>1?1:0,ms:c=>c.dirs>2?1:0,aj:c=>c.ally?1:0,sa:c=>c.sea||0,bz:c=>c.new?1:0,st:c=>Math.min(3,c.wave||0),en:c=>c.enc?1:0,nu:(c,q)=>clamp(q-1,0,1),ud:(c,q)=>clamp(1/q-1,0,1)},
 d:{ob:inT('pd'),dw:inT('fjma'),dc:inT('c'),mb:inT('pd'),hm:c=>c.home?1:0,cp:c=>c.cap?1:0,ut:(c,q)=>clamp(q-1,0,1),rp:c=>Math.min(3,c.rep||0),nw:c=>c.nw?1:0}};
// 効いている条件つきのスキル [[種類,上がる割合],…]。戦いの計算と、予想の理由の両方で使う
const sitOn=(f,k,c,q)=>{const L=[];for(const e in SIT[k]){const v=share(f,e);if(v>0){const x=SIT[k][e](c,q);if(x>0)L.push([e,v*x])}}return L},sitSum=L=>L.reduce((a,x)=>a+x[1],0);
// 戦術の相性。a が d に勝てば1、負ければ-1、同じなら0。勝った側の攻撃は TACP[0] 倍、負けた側は TACP[1] 倍
const TACS=Object.keys(TAC),TACP=[1.25,.8],versus=(a,d)=>!a||!d||a===d?0:TAC[a].beat===d?1:-1,tacP=v=>v>0?TACP[0]:v<0?TACP[1]:1;
// 将軍の特性ごとの必殺技の種類。ここにない特性は包囲殲滅
const TACG={assault:'rush',plain:'rush',sea:'rush',city:'fire',supply:'fire',guard:'ambush',wild:'ambush'};
// 必殺技。戦術の代わりに使い、どの戦術にも必ず勝つ(両軍が使えば互角)。技は将軍の特性で決まる。将軍ごとに SPCD か月に1回。g.sp は次に使える月
// 必殺技は SPLUCK の確率で大成功になり、与える攻撃が SPBIG 倍、受ける攻撃が SPBIG 分の1になる。5倍の敵にもたいてい勝てる強さ
const SPLUCK=.3,SPBIG=5.5;
const SPCD=6,spReady=g=>!!g&&(g.sp||0)<=S.t,realFight=(a,d)=>Math.min(a,d)>=500&&Math.min(a,d)>.08*Math.max(a,d);
// 他国の将軍は、戦局を見て必殺技を使う。使うなら理由、使わないなら空の文字を返す。自国の将軍は、選んだときだけ使う
// 楽に勝てる戦いでは温存し、首都の戦い・必殺技で逆転できる戦い・国が追い詰められたときに使う
// 攻める側は、援軍がまだ来ていない戦局で決める。援軍を見てから決めると、援軍を出したせいで必殺技を使われ、かえって守りにくくなる
function spPlan(A,D,c,t,am,at){if(at)D=defender(t,[],undefined,A.n);const me=at?A:D,o=S.R[t].o;if(me.n===S.me||!spReady(me.gen)||!realFight(am,D.tm))return'';const X={...A,tac:null,sp:null},Y={...D,tac:null,sp:null},s=sim(X,Y,c,null),ok=at?s.win:!s.win;
 if(ok&&(at?s.pa>.8:s.pd>.75))return'';if(S.N[o].cap===t)return at?'首都を落とす決戦だから':'首都を守る決戦だから';
 if(!ok){(at?X:Y).sp=spOf(me.gen);if(sim(X,Y,c,null).win===at)return'必殺技で逆転できるから'}
 const p=surrenderParts(me.n);return p.lost>=.3||p.cl?'国が追い詰められているから':''}
const spOf=g=>TACG[g.tr]||'ambush',spEff=(s,big)=>({p:(s==='rush'?1.4:1)*(big?SPBIG:1),hit:s==='fire'?.85:1,cut:(s==='ambush'?.7:1)/(big?SPBIG:1)});
const clash=(A,D)=>A.sp||D.sp?(A.sp?1:0)-(D.sp?1:0):versus(A.tac,D.tac);
// 使うと決まったら、戦術を外して技の種類を入れる
const setSp=(f,on,r)=>{f.sp=on&&spReady(f.gen)?spOf(f.gen):null;f.big=!!f.sp&&r()<SPLUCK+PS.eff(f.gen).spLuck;if(f.sp)f.tac=null};
// 相手の戦術は、スキルや地形に関係なく3つとも同じ確率。z:0以上1未満の乱数
const drawTac=z=>TACS[Math.floor(z*TACS.length)];
// A,D:{n,m,co(一緒に戦うほかの部隊),gen(率いる将軍),tac(戦術。なければ相性なし),sp(必殺技の種類),big(大成功か)} ctx:{terr,fort,home,sea(0..1),far(遠くの海岸へ上陸するときに、攻撃が弱まる割合),dn,pin(共同作戦の挟み撃ちか),inv・ret(祖国防衛。侵略された国が本国を守る・取り返す)} r:乱数関数かnull
// 率いる将軍のパッシブスキルの効果は PA・PD に集め、ここだけで戦いに加える。予想も実際の戦いも sim を通るので、同じ補正になる。スキルや特性とは別に掛ける
// 海の上の戦い(seaFight)では、terr が 'sea' になり、nv:[迎撃する側,船団の側] の強さの倍率が付く
// 陸のような守る側の有利はなく、先に EVEN まで減ったほうが負ける。強さと人数が同じなら、勝率は五分になる
const OPENSEA=['海の上',1],EVEN=.4;
function sim(A,D,ctx,r){
 const pn=share(A,'pn'),a=side(A,true),d=side(D,false,ctx.inv,pn),a0=mass(a),d0=mass(d),q=a0/(d0||1),T=TERR[ctx.terr]||OPENSEA,nv=ctx.nv||[1,1],out=[],c1=(A.co||[]).some(g=>g.n!==A.n&&g.m>0)?{...ctx,ally:1}:ctx,vs=clash(A,D),sa=PS.scene(A,D,ctx,true,a0,d0,vs),sd=PS.scene(D,A,ctx,false,d0,a0,-vs),PA=PS.eff(A.gen,sa),PD=PS.eff(D.gen,sd);
 const sg=(1-share(A,'sg'))*(1+share(D,'fs'))*(1-PA.siege)*(1+PD.wall),am=(1-ctx.sea*.6*(1-share(A,'ld'))*(1-PA.sea))*(1-ctx.sea*share(D,'cd'))*(1-(ctx.far||0)*(1-PA.sea))*(1+PA.power*(1-PD.jam))*(ctx.pin?OPPIN:1)*(ctx.ret?1+PATR.at:1)*nv[0]*(1+sitSum(sitOn(A,'a',c1,q))*(1-share(D,'nb'))),dm=(ctx.nv?1:1.1)*(1+PD.power*(1-PA.jam))*(1+sitSum(sitOn(D,'d',c1,q)))*(1+(T[1]-1)*(1-share(A,'rg'))*(1-(T[1]>1?PA.rough:0)))*(1+.22*ctx.fort*sg)*(1+.08*(ctx.def||0)*sg)*(ctx.home?1.1:1)*(ctx.inv?1+PATR.df:1)*nv[1];
 const ga=genMod(A.gen,ctx,true),gd=genMod(D.gen,ctx,false),xa=PS.soften(spEff(A.sp,A.big),PD.spGuard),xd=PS.soften(spEff(D.sp,D.big),PA.spGuard),won=(f,v)=>v<0&&f.tac?1-(1-TACP[1])*(1-share(f,'tl'))*(1-(f===A?PA:PD).tacLose):tacP(v)+(v>0&&f.tac?share(f,'tw'):0),ta=won(A,vs)*xa.p*xd.cut,td=won(D,-vs)*xd.p*xa.cut;
 const la=r?.9+r()*.2:1,ld=r?.9+r()*.2:1;
 out.push([a0,d0,1,1]);let win=d0<=0;
 const pace=a0>0&&d0>0?.1/Math.sqrt(force(a)/a0*force(d)/d0):0; // 強い軍どうしでも、戦いの長さが変わらないようにする
 const fa0=1-share(A,'fh')-share(A,'fb')-PA.first,fd0=1-share(D,'fb')-(ctx.fort||ctx.def?share(D,'fg'):0)-PD.first;for(const x of d)x.n*=xa.hit*fa0;for(const x of a)x.n*=xd.hit*fd0; // 集中砲火と、先制のスキル
 const hit=(from,to,mod,rr)=>Math.min(.5,force(from)*mod*rr*pace/(mass(to)||1));
 if(!win&&a0>0)for(let t=0;t<16;t++){
  const fd=hit(a,d,am*la*ga.p*ta,r?.8+r()*.4:1),fa=hit(d,a,dm*ld*gd.p*td,r?.8+r()*.4:1);
  for(const x of d)x.n*=1-fd*gd.l*(1-x.l)*(1-PD.loss);for(const x of a)x.n*=1-fa*ga.l*(1-x.l)*(1-PA.loss);
  const pa=mass(a)/a0,pd=mass(d)/d0;out.push([Math.round(mass(a)),Math.round(mass(d)),pa,pd]);
  if(ctx.nv){if(Math.min(pa,pd)<EVEN||t===15){win=pd<pa;break}continue}
  if(pd<.35&&pd<pa){win=true;break}if(pa<.5)break}
 // 追い打ち。勝った側のスキルで、負けて退く側の残りをさらに倒す。勝ち負けと、占領できる確率は変わらない
 if(win&&d0>0){const k=(1-share(A,'pu'))*(1-PA.chase);for(const x of d)x.n*=k}else if(!win){const k=(1-share(D,'ct'))*(1-PD.chase);for(const x of a)x.n*=k}
 const rest=(u,b)=>({m:Math.round((u.find(x=>x.b===b)||{n:0}).n)});
 const L=out[out.length-1];return{win,a:rest(a,0),d:rest(d,0),co:Object.fromEntries((A.co||[]).map((g,i)=>[g.n,rest(a,i+1)])),dco:Object.fromEntries((D.co||[]).map((g,i)=>[g.n,rest(d,i+1)])),rounds:out,pa:L[2],pd:L[3],tk:share(A,'tk')+PA.take-PD.keep,PA,PD,sa,sd}}
// 戦いに勝った側が、そのまま地域を占領しきれる確率。味方が多く残るほど高く、砦・防衛施設・守りやすい地形で下がる
const holdP=(s,c,am,dm)=>!s.win?0:dm<=am*.03?1:clamp(.3+(s.tk||0)+.72*s.pa-.05*c.fort-.04*(c.def||0)-.3*Math.max(0,TERR[c.terr][1]-1),.2,.98);
// 動かしてよい部隊の範囲。{n:国,ok:地域の番号→使ってよいか,fee:移動の費用の倍率}。あるあいだは、国 n の部隊のうち、ok の地域にいる兵だけが動かせる
let pool=null;const setPool=p=>{pool=p||null},withPool=(p,f)=>{const o=pool;pool=p;try{return f()}finally{pool=o}};
const movable=(i,n=S.R[i].o)=>{const r=troop(i,n);return{m:pool&&pool.n===n&&!pool.ok(i)?0:Math.max(0,r.m-r.fm)}};
const take=(i,pct,n)=>({m:Math.floor(movable(i,n).m*pct)});
// 出兵元 src は [[地域,出す割合,部隊の国,出す部隊],…]。出す部隊に at(地図の座標)があれば、海の上のそこから上陸する。部隊を省くと、その地域の動ける部隊から割合で出す。国を省くと、その地域の持ち主の部隊。自国の部隊は、他国の領土にいてもよい。A が自国、A.co が同盟国の部隊
// dirs:いくつの地域から攻めるか。全体の DIRP より少ない部隊は数えない(1人ずつ出して合同攻撃にするのを防ぐ)
const DIRP=.1;
function gather(n,src,tgt,gid){const A={n,m:0,co:[],gen:genFor(n,src,gid)},parts=[];let sm=0,tm=0,fm=0;for(const[i,p,o=S.R[i].o,f=take(i,p,o)]of src){if(f.m<=0)continue;let g=A;if(o!==n){g=A.co.find(c=>c.n===o);if(!g)A.co.push(g={n:o,m:0})}
 parts.push([i,f,o]);g.m+=f.m;tm+=f.m;if(f.at||crosses(i,tgt)){sm+=f.m;fm+=f.m*(f.at?seaCut(f.at,tgt,o):farCut(i,tgt,o))}}return{A,parts,tm,sea:tm?sm/tm:0,far:tm?fm/tm:0,dirs:new Set(parts.filter(([,f])=>f.m>=Math.max(1,tm*DIRP)).map(p=>p[0])).size}}
/* ---- 海を越えた攻撃 ---- */
// 隣り合っていなくても、海に面した地域どうしなら、海を渡って攻められる。距離に限りはないが、遠いほど攻撃が弱まり、費用が増える
// 海に面した地域は、地図の海岸線を持つ地域。外の海に出られないカスピ海の岸は除く
const CASP=[46,55,36,47.5],COAST=(()=>{const c=M.map(()=>false);for(const[a,b,d]of WU.MAP.arcs){const i=b===-1?a:a===-1?b:-1;if(i<0||c[i])continue;let x=0,y=0;for(let k=0;k<d.length;k+=2){x+=d[k];y+=d[k+1];const lo=x/200,la=(Math.atan(Math.exp(-y/200*RAD*.8))-Math.PI/4)/.4/RAD;if(lo<CASP[0]||lo>CASP[1]||la<CASP[2]||la>CASP[3]){c[i]=true;break}}}return c})(),coast=i=>COAST[i];
const LANDN=20,FAR={cut:.05,max:.5}; // 1000km ごとに攻撃が cut ずつ、最大 max まで弱まる
const lands=(i,t)=>i!==t&&COAST[i]&&COAST[t]&&!M[i].a.includes(t)&&!isSea(i,t),crosses=(i,t)=>isSea(i,t)||lands(i,t);
const farCut=(i,t,n)=>lands(i,t)?Math.min(FAR.max,dist(i,t)/1000*FAR.cut)*(1-skf(n).far):0; // n:渡る部隊の国
const seaCut=(at,t,n)=>Math.min(FAR.max,kmTo(t,at)/1000*FAR.cut)*(1-skf(n).far); // 海の上の at から t へ上陸するとき
// n が海を渡って t へ上陸できる出兵元。近い順に LANDN 地域まで
const landSrc=(n,t)=>COAST[t]?[...new Set([...regs(n),...abroad(n).map(g=>g.i)])].filter(i=>lands(i,t)&&movable(i,n).m>0).sort((a,b)=>dist(a,t)-dist(b,t)).slice(0,LANDN):[];
/* ---- 攻撃の費用 ---- */
// 1回の攻撃にかかる資金。準備費(1か月の基本の収入に対する割合)に、出す兵1人あたりの費用を足す。同盟国の部隊の分は、その国が自分で賄うので数えない
const STRIKE={base:.12,m:.0096},strikeBase=(n,t)=>income(n).base*STRIKE.base*farX(n,t);
// 攻める地域 t が、自国の領土から free km より遠いと、費用の全体が km ごとに1倍ずつ増える。占領地は起点に数えない(もとの国が滅んでいれば数える)。本国をすべて失った国は、いまある地域から測る
// 出す部隊がどこにいても変わらないので、海を渡るかどうかで二重に増えることはない
const AWAY={free:1000,km:2000},homeKm=(n,t)=>{const R=regs(n),H=R.filter(i=>!foreign(i));return(H.length?H:R).reduce((a,i)=>Math.min(a,dist(i,t)),Infinity)};
const farX=(n,t)=>{const d=t===undefined?0:homeKm(n,t);return d<Infinity?1+Math.max(0,d-AWAY.free)/AWAY.km*(1-skf(n).far):1};
// t:攻める地域。渡すと、本国からの遠さを費用に入れる
const strikeCost=(n,src,get=take,t,b)=>{let c=0;for(const[i,p,o=S.R[i].o,f=get(i,p,o)]of src){if(o!==n)continue;if(f.m<=0)continue;c+=f.m*STRIKE.m}return c&&(c*farX(n,t)+(b??strikeBase(n,t)))*(1-skf(n).sc)};
// 手持ちの資金で足りるように、出す割合を下げる。準備費も払えないときは出さない
function afford(n,src,get=take,t){const b=src.length?strikeBase(n,t):0,c=strikeCost(n,src,get,t,b),x=S.N[n].mo;if(c<=x)return src;const k=(x-b)/(c-b)*.98;if(k<=0)return[];const L=src.map(([i,p,o])=>[i,p*k,o]);return strikeCost(n,L,get,t,b)<=x?L:[]}
/* ---- 連合軍:同盟国に出兵を頼む ---- */
const TERM={ask:['そのまま頼む',0],pay:['資金を払って頼む',22],land:['占領後の地域を譲る',38]};
const coRegs=(z,t)=>nb(t).filter(i=>S.R[i].o===z&&S.R[i].m-S.R[i].fm>50&&!locked(z,i));
const partners=(n,t)=>alive().filter(z=>z!==n&&z!==S.R[t].o&&friend(z,n)&&!barred(z,S.R[t].o)&&coRegs(z,t).length);
const coCost=(z,t)=>Math.round(200+coRegs(z,t).reduce((a,i)=>a+S.R[i].m,0)*.04);
function coChance(n,z,t,term){const o=S.R[t].o;if(friend(z,o))return 0;let c=8+rel(n,z)*.6+TERM[term][1]+(war(z,o)?18:-12)-(nap(z,o)?40:0)-S.N[z].we*.3;
 const f=threatOther(z,o);c-=f>1?20:f>.5?8:0;c+=clamp(Math.log2(pwr(z)/est(z,o))*6,-18,12);c-=15*(S.N[n].dn['no'+z]||0);if(S.N[z].vs===n)c+=45;return Math.round(clamp(c,2,96))}
const threatOther=(z,o)=>{let m=0;for(const e of enemies(z))if(e!==o)m+=est(z,e);return m/pwr(z)};
function coAsk(n,z,t,term){const x=S.N[n],o=S.R[t].o,k='co'+z+'|'+t+term;if(!partners(n,t).includes(z))return{ok:false,x:'出せる部隊がない'};if(!war(n,o))return{ok:false,x:'交戦していない'};if(x.dn[k])return{ok:false,x:'その条件は今月は断られた'};if(friend(z,o))return{ok:false,x:`${nm(z)}は${nm(o)}と友好関係にある`};
 const c=term==='pay'?coCost(z,t):0;if(x.mo<c)return{ok:false,x:'資金が足りない'};const p=coChance(n,z,t,term);x.dn[k]=1;
 if(rnd()*100>=p){x.dn['no'+z]=(x.dn['no'+z]||0)+1;return{ok:false,x:`${nm(z)}に断られた`}}
 x.mo-=c;spent(n,'a',c);if(c)S.N[z].mo+=c;if(!war(z,o)){setWar(z,o);log(`${nm(z)}が${nm(n)}との連合に加わり、${nm(o)}と交戦状態になった`,1,[n,z,o])}
 S.pl[z+'|'+t]={p:coShare(n,z),land:term==='land'};return{ok:true,x:`${nm(z)}が出兵を約束した`}}
// 頼みに応じた国が出す部隊の割合
const coShare=(n,z)=>Math.round(clamp(.35+rel(n,z)/220+(S.N[z].vs===n?.15:0),.3,.8)*20)/20;
const pledge=(z,t)=>S.pl[z+'|'+t];
const coSrc=(n,t)=>[...partners(n,t).filter(z=>pledge(z,t)).flatMap(z=>coRegs(z,t).map(i=>[i,pledge(z,t).p])),...(n===S.me&&opNow(t)?opSrc(opNow(t)):[])]; // 今月決行する共同作戦の部隊も加わる
// help:援軍 [[地域,出す割合],…]。同盟国の地域でも、守る国のほかの地域でもよい。D.m は攻められた地域の兵数、D.tm は援軍も入れた兵数
// V を渡すと、V から見えない地域の部隊は、攻められた地域も援軍も、見積もった兵力で数える。敵将や駐留軍も分からないものとする
// foe:攻めてくる国。渡すと、この地域にいて foe と交戦している他国の軍も、全軍で一緒に守る
function defender(t,help=[],V,foe){const o=S.R[t].o,un=V&&!seen(V,t),r=un?guess(t,1):S.R[t],D={n:o,m:r.m,tm:r.m,gen:un?undefined:guardOf(t),co:[],parts:[]},stay=(un?[]:guests(t)).filter(g=>foe&&war(g.n,foe)).map(g=>[t,1,g.n,{m:g.m}]);
 for(const[i,p,o=S.R[i].o,f=V&&!seen(V,i)?guess(i,p):take(i,p)]of[...help,...stay]){if(f.m<=0)continue;let g=D.co.find(c=>c.n===o);if(!g)D.co.push(g={n:o,m:0});D.parts.push([i,f,o]);g.m+=f.m;D.tm+=f.m}return D}
/* ---- 援軍:攻められたとき、同盟国に守りの部隊を頼む ---- */
// 部隊を出せるのは AIDKM km 以内の地域で、近い順に AIDN 地域まで。海を渡ると人数は AIDSEA 倍に減る
const AIDKM=2000,AIDN=4,AIDSEA=.6;
const aidSrc=(n,z,t)=>{const p=coShare(n,z);return regs(z).filter(i=>dist(i,t)<=AIDKM&&movable(i).m>50).sort((a,b)=>dist(a,t)-dist(b,t)).slice(0,AIDN).map(i=>[i,p*(overseas(i,t)?AIDSEA:1)])};
// 見えない地域が割合 p で出しそうな部隊。est と同じ見積もりの戦力を、その国の兵の強さで人数に直す
const guess=(i,p)=>{const o=S.R[i].o;return{m:Math.floor(hid(i)*p/might(o))}};
const aidMen=src=>src.reduce((a,[i,p])=>a+take(i,p).m,0);
// t を攻める国々 foes に対して、援軍を頼める国
const aiders=(t,foes)=>{const n=S.R[t].o;return alive().filter(z=>z!==n&&friend(z,n)&&!foes.some(f=>z===f||friend(z,f)||barred(z,f))&&aidSrc(n,z,t).length)};
// 攻めるときの出兵の頼みより応じやすい
function aidChance(n,z,foes){const o=foes[0],f=threatOther(z,o);return Math.round(clamp(35+rel(n,z)*.6+(war(z,o)?18:0)-(foes.some(e=>nap(z,e))?40:0)-S.N[z].we*.3-(f>1?20:f>.5?8:0)+clamp(Math.log2(pwr(z)/est(z,o))*5,-15,10)+(S.N[z].vs===n?45:0),2,96))}
// 1つの国に頼めるのは月に1回。応じた国は攻めてきた国と交戦状態になり、src の部隊を1回の戦いに出す
function aidAsk(z,t,foes){const n=S.R[t].o,x=S.N[n];if(x.dn['rf'+z])return{ok:false,x:'今月はもう頼んだ'};if(!aiders(t,foes).includes(z))return{ok:false,x:'出せる部隊がない'};
 const p=aidChance(n,z,foes);x.dn['rf'+z]=1;if(rnd()*100>=p)return{ok:false,x:`${nm(z)}に断られた`};
 if(foes.some(f=>!war(z,f))){for(const f of foes)setWar(z,f);log(`${nm(z)}が援軍の頼みに応じ、${nm(n)}側で参戦した`,1,[n,z,...foes])}
 const src=aidSrc(n,z,t);return{ok:true,x:`${nm(z)}が${fmt(aidMen(src))}人の援軍を出した`,src}}
/* ---- 自国の援軍:攻められた国が、自分のほかの地域から守りの部隊を出す ---- */
// 出せるのは同盟国と同じ AIDKM km 以内(速度のスキルで伸びる)で、近い順に RESN 地域まで。[[地域,出せる割合の上限],…]
const RESN=6,ownKm=n=>AIDKM+skf(n).ra,ownSrc=t=>regs(S.R[t].o).filter(i=>i!==t&&dist(i,t)<=ownKm(S.R[t].o)&&movable(i).m>50).sort((a,b)=>dist(a,t)-dist(b,t)).slice(0,RESN).map(i=>[i,overseas(i,t)?AIDSEA:1]);
// 地域 i からちょうど k 人を出すときの割合。端数で1人減らないよう、半人分を足しておく
const aidPart=(i,k)=>{const m=movable(i).m;return k>0&&m?Math.min(1,(k+.5)/m):0};
// 費用は攻撃と同じ決め方。同盟国の部隊の分は数えない
const aidCost=(n,src)=>strikeCost(n,src,take);
// 任されたときに出す割合。首都と敵に接した地域は RESP[0]、ほかは RESP[1] まで
const RESP=[.2,.4];
// コンピューターの国と、守りを任された自国が出す援軍。A:攻める部隊 V:攻める国が見積もるときの、その国
// 援軍がなくても守れるときと、出してもまず勝てないときは出さない。資金が足りなければ減らす(攻める国には、相手の資金は分からない)
function resPlan(A,t,c,V){const o=S.R[t].o,pay=L=>V?L:afford(o,L,take),go=h=>sim({...A,tac:null,sp:null},{...defender(t,h,V,A.n),tac:null,sp:null},c,null),a=go([]);if(!a.win&&a.pd>.65)return[];
 const L=pay(ownSrc(t).map(([i,p])=>[i,p*RESP[S.N[o].cap===i||threat(o,i)>0?0:1]]));if(!L.length)return[];const b=go(L);return!b.win||b.pa<.62?L:[]}
// 今月 n が奪った地域の数と、t が今月すでに攻められて守りきった回数
const waves=n=>{const w=S.N[n].wv;return w&&w[0]===S.t?w[1]:0},hits=t=>{const h=S.R[t].ha;return h&&h[0]===S.t?h[1]:0};
// t の陸の隣の半分以上を、攻める国 n と、その味方で t の持ち主と戦っている国が押さえているか。陸の隣が1つだけの地域は数えない
const encOf=(t,n)=>{const L=M[t].a,o=S.R[t].o;return L.length>1&&L.filter(j=>{const z=S.R[j].o;return z===n||z!==o&&friend(z,n)&&war(z,o)}).length*2>=L.length};
// n:攻める国 dirs:攻める地域の数。new・wave・rep・enc・cap・nw は、条件つきのスキル(SIT)のための状況
const ctxOf=(t,sea,far=0,n,dirs=1)=>{const r=S.R[t],o=r.o;return{terr:M[t].t,fort:r.f,def:lvl(t,'def'),home:hm(t)===o,sea,far,inv:native(t)&&invaded(o),ret:!!n&&HOME[t]&&hm(t)===n&&invaded(n),dirs,cap:S.N[o].cap===t,nw:r.tk>0&&S.t-r.tk<=6,rep:hits(t),...(n?{new:S.t-S.war[K(n,o)]<6,wave:waves(n),enc:encOf(t,n)}:{})}};
// tac,sp:攻める側の戦術と必殺技 dtac,dsp:守る側 help:守る側の援軍。戦術が決まっていなければ、3つを同じ割合で混ぜる
// 乱数は毎回同じ並びを使う。兵を足したり引いたりしたとき、見込みの違いが乱数の振れではなく、兵の違いだけで決まるようにする
const oddsLab=p=>p>=.95?'圧倒的優勢':p>=.75?'優勢':p>=.55?'やや優勢':p>=.4?'互角':p>=.2?'劣勢':p>=.05?'かなり劣勢':'絶望的';
function forecast(n,src,t,N=60,gid,{tac,sp,dtac,dsp,help}={}){const g=gather(n,src,t,gid),c={...ctxOf(t,g.sea,g.far,n,g.dirs),pin:opPin(n,src,t)};if(!g.A.m)return null;const H=help||resPlan(g.A,t,c,n),D=help?defender(t,help,undefined,n):defender(t,H,n,n),unk=!help&&!seen(n,t),stay=unk?[]:guests(t).filter(z=>war(z.n,n)),stm=stay.reduce((a,z)=>a+z.m,0),aid=D.tm-D.m-stm,hid=unk||!help&&H.some(([i])=>!seen(n,i));
 const all=(x,co)=>x.m+Object.values(co).reduce((a,x)=>a+x.m,0),back=s=>all(s.a,s.co),big=n===S.me&&realFight(g.tm,D.tm),nabs=big&&D.gen,mine=big&&g.A.gen;let w=0,jp=0,h=0,rk=0,cap=0,la=[],ld=[];let sd=0;const rr=()=>seq(sd+=0x6D2B79F5),pa=spPlan(g.A,D,c,t,g.tm,true),pd=spPlan(g.A,D,c,t,g.tm,false);for(let k=0;k<N;k++){sd=(k+1)*7919;D.tac=dtac||drawTac((k+.5)/N);g.A.tac=tac||drawTac(rr());setSp(g.A,sp===undefined?pa:sp,rr);setSp(D,dsp===undefined?pd:dsp,rr);const s=sim(g.A,D,c,rr);const hp=holdP(s,c,g.tm,D.tm);if(s.win)w++;h+=hp;if(!s.win&&mine)jp+=(1-genRisk(false,1-back(s)/g.tm)*(1-s.PA.safe))*nabP(CATCH[0],s.PA,s.PD);if(s.win&&nabs)cap+=(1-genRisk(false,1-s.d.m/D.tm)*(1-s.PD.safe))*nabP(hp*CATCH[1]+(1-hp)*CATCH[0],s.PD,s.PA);rk+=genRisk(s.win,1-back(s)/g.tm)*(1-s.PA.safe);la.push(g.tm-back(s));ld.push(D.tm-all(s.d,s.dco))}
 la.sort((a,b)=>a-b);ld.sort((a,b)=>a-b);const q=(a,p)=>a[Math.floor((a.length-1)*p)],p=w/N;
 const lab=oddsLab(p);
 const why=g.A.co.length?[[1,g.A.co.map(c=>nm(c.n)).join('、')+'の部隊が加わる']]:[],GA=g.A.gen,GD=D.gen,avg=(f,at)=>{const u=side(f,at,c.inv);return force(u)/(mass(u)||1)};
 if(GA)why.push([1,`将軍${gname(GA)}(${TRAIT[GA.tr].n})が率いる`]);if(GD)why.push([-1,`敵将${gname(GD)}(${TRAIT[GD.tr].n})が守る`]);
 // 将軍のパッシブスキルのうち、この戦いで効くもの。戦術が決まっていなければ、戦術で決まる条件の分は入らない
{const X={...g.A,tac:tac||null,sp:(sp===undefined?pa:sp)?spOf(GA||{}):null,big:false},Y={...D,tac:null,sp:null},m=sim(X,Y,c,null),say=P=>[...new Set(P.on.map(x=>x[0]))].map(id=>PS.BY[id].name).join('・')+(P.power>=.005?`。戦力+${Math.round(P.power*100)}%`:'');if(m.PA.on.length)why.push([1,`将軍のパッシブスキルが効く(${say(m.PA)})`]);if(!unk&&m.PD.on.length)why.push([-1,`敵将のパッシブスキルが効く(${say(m.PD)})`])}
 if(c.pin)why.push([1,`共同作戦で両側から挟み撃ちにする(攻撃+${Math.round(OPPIN*100-100)}%)`]);
 const cmp=(x,y,good,bad,k=1.35)=>{if(x>y*k&&x>0)why.push([1,good]);else if(y>x*k&&y>0)why.push([-1,bad])};
 if(stm)why.push([-1,`${stay.map(z=>nm(z.n)).join('、')}の軍${fmt(stm)}人もここを守っている`]);if(aid)why.push([-1,`近くの地域から${fmt(aid)}人の援軍が来そう${hid?'(見えない地域の分は推定)':''}`]);
{const a=wearFx(n,'atk'),d=c.inv?0:wearFx(S.R[t].o,'def');if(a>=.005)why.push([-1,`戦争疲労度で自国の攻撃が弱い(攻撃−${+(a*100).toFixed(1)}%)`]);if(d>=.005&&!unk)why.push([1,`敵は戦争疲労度で守りが弱い(防御−${+(d*100).toFixed(1)}%)`])}
 // 条件がそろっているスキル。守る側の分は、兵力が見えないときは分からない
{const c1=g.A.co.some(z=>z.n!==n&&z.m>0)?{...c,ally:1}:c,q=g.tm/(D.tm||1),say=L=>L.sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${SKI[k][0]}+${Math.round(v*100)}%`).join('・'),a=sitOn(g.A,'a',c1,q).filter(x=>x[1]>=.005),d=unk?[]:sitOn(D,'d',c1,q).filter(x=>x[1]>=.005);if(a.length)why.push([1,`条件のそろった攻撃のスキル(${say(a)})`]);if(d.length)why.push([-1,`敵の条件のそろった守りのスキル(${say(d)})`])}
 cmp(g.tm,D.tm,'兵士の数で上回る','兵士の数で劣る');
 if(!unk)cmp(avg(g.A,true),avg(D,false),'攻撃のスキルが、敵の防御を上回る','敵の防御のスキルが、攻撃を上回る',1.15);
 if(unk)why.push([-1,'敵の兵力が見えないので、推定で見込んでいる']);if(g.sea>0)why.push([-1,g.far>=.005?`遠くの海岸へ上陸するので不利(攻撃−${Math.round(g.far*100)}%)`:'海を渡る攻撃で不利']);if(g.sea>0&&share(D,'cd')>.01&&!unk)why.push([-1,'敵は沿岸防衛のスキルを持つ']);const T=TERR[c.terr];if(T[1]>1.1)why.push([-1,T[0]+'は守る側が有利']);if(c.fort)why.push([-1,'砦がある(段階'+c.fort+')']);if(c.def)why.push([-1,'防衛施設がある(段階'+c.def+')']);if(c.home)why.push([-1,'敵は本土を守っている']);if(c.inv)why.push([-1,`侵略された敵が、祖国防衛で奮い立っている(防御+${Math.round(PATR.df*100)}%)`]);if(c.ret)why.push([1,`祖国防衛。奪われた本国を取り返す(攻撃+${Math.round(PATR.at*100)}%)`]);
 return{p,take:h/N,label:lab,la:[q(la,.1),q(la,.9)],ld:[q(ld,.1),q(ld,.9)],why,am:g.tm,own:g.A.m,co:g.A.co.map(c=>[c.n,c.m]),dm:D.tm,aid,stm,hid,unk,gen:GA,dgen:GD,spa:pa,spd:pd,risk:GA?rk/N:0,cap:cap/N,jp:jp/N}}
// t の守りを互角(勝ち負けが半々)にするには、あと何人の兵が要るか。すでに互角以上なら0。必殺技や戦術は、見込みと同じ条件で数える
function defNeed(n,src,t,gid,{dtac,dsp,help=[]}={}){const g=gather(n,src,t,gid),c={...ctxOf(t,g.sea,g.far,n,g.dirs),pin:opPin(n,src,t)};if(!g.A.m)return 0;const D=defender(t,help,undefined,n),pa=spPlan(g.A,D,c,t,g.tm,true);setSp(g.A,pa,()=>1);setSp(D,dsp,()=>1);
 const lose=x=>TACS.filter(k=>sim({...g.A,tac:g.A.sp?null:k},{...D,tac:D.sp?null:dtac,co:[...D.co,{n:D.n,m:x}]},c,null).win).length>1;if(!lose(0))return 0;
 let lo=0,hi=1000;while(lose(hi)){lo=hi;hi*=2;if(hi>1e8)return Infinity}while(hi-lo>Math.max(50,hi*.01)){const x=(lo+hi)/2;if(lose(x))lo=x;else hi=x}return Math.ceil(hi/100)*100}
// 部隊の足し引き
const sub=(r,f)=>{r.m-=f.m};
const add=(r,f,fresh)=>{r.m+=f.m;if(fresh)r.fm+=Math.ceil(f.m*fresh-1e-6)}; // fresh:今月はもう動けない分の割合(true なら全部)
const clean=r=>{r.m=Math.max(0,Math.round(r.m));r.fm=Math.min(r.fm,r.m)};
// 国 n が敵から地域 t を取り返したとき、領土を受け取るもとの国。もとは自国か味方の国の領土で、その国が残っているときだけ。いなければ null
// もとの国は、最後に講和で決まった持ち主(own0)、ゲームの始めの持ち主の順に見る。自国がどちらかに当たれば自国のもの。gone:これからなくなる国。戻す相手にしない
const backTo=(t,n,gone)=>{const L=[S.own0[t],hm(t)].filter(z=>z!==gone);return L.includes(n)?n:L.find(z=>S.N[z].al&&friend(z,n))||null};
// 首都を失った国 o が、残りの地域 rest から選ぶ新しい首都
const newCap=(o,rest)=>{const w=j=>value(j)*(hm(j)===o?(HOME[j]?20:3):1);return rest.length?rest.sort((a,b)=>w(b)-w(a))[0]:-1};
// keep:「占領計画」のスキルで、砦と建物を壊さずに奪う
function capture(t,n,keep){const r=S.R[t],o=r.o,g=hm(t);if(S.ww&&war(o,n)&&bigPair(o,n)===S.ww.k)S.ww.c=(S.ww.c||0)+1;if(r.w)toll(o,n,[0,0,r.w],1);wearCity(t,o,n);own(r,n);delete r.ha;if(!keep){r.f=Math.max(0,r.f-1);for(const k in r.b)if(--r.b[k]<=0)delete r.b[k]}r.od=0;
 r.m=0;r.fm=0;const x=S.N[o];
 if(x.cap===t){if(t===seat(o))tension(1);const rest=regs(o),to=x.rl&&x.rl.to;x.cl=1;x.cap=rest.includes(to)?to:newCap(o,rest);delete x.rl;log(`${nm(o)}の首都${M[t].n}が${nm(n)}の手に落ちた`,1,[o,n])}
 evac(o,t);const y=S.N[n];if(t===seat(n)){y.cl=0;y.cap=t}
 if(!regs(o).length&&!standLast(o,n))destroy(o,n)}
/* ---- 遷都 ---- */
// 首都を自国のほかの地域へ移す。数値は data.js の MOVEC。自国もコンピューターの国も同じ条件と費用
// S.N[n].rl={to:移す先,t:終わる月,c:払った資金} rt:最後に移した月 c0:遷都した国の正式な首都
// 準備のあいだにいまの首都を奪われると、政府は移す先へ逃れるが、首都の陥落として数える(capture)
const relCost=n=>Math.max(MOVEC.min,Math.round(income(n).base*MOVEC.cost/10)*10),relWait=n=>Math.max(0,(S.N[n].rt??-999)+MOVEC.cool-S.t);
// 国として移せない理由と、地域 i へ移せない理由。移せるなら空。費用は relNo では見ない
function relStop(n){const x=S.N[n],w=relWait(n);return!x.al?'滅亡した国':x.rl?'遷都の準備中':x.cl&&enemies(n).length?'首都を奪われた戦争が続いている':w?`前の遷都から${MOVEC.cool/12}年たつまで、あと${w}か月`:''}
function relNo(n,i){const r=S.R[i];return r.o!==n?'自国の領土ではない':S.N[n].cap===i?'いまの首都':relStop(n)||(r.rb?'反乱が起きている':rebWar(i)?'戦争中の占領地':baseAt(i)?'他国の海外基地がある':'')}
const relList=n=>regs(n).filter(i=>!relNo(n,i));
// 首都の場所 c から、いまの領土維持費の合計を求める関数を返す。地域ごとの額は一度だけ計算する
const keepAt=n=>{const L=regs(n).filter(i=>!keepNo(i,n)).map(i=>[i,keepBase(i)]),e=keepEase(n);return c=>L.reduce((a,[i,b])=>a+b*keepDist(dist(c,i)),0)*e};
function relocate(n,i){const x=S.N[n],c=relCost(n);if(relNo(n,i)||x.mo<c)return false;x.mo-=c;x.rl={to:i,t:S.t+MOVEC.t,c};log(`${nm(n)}が、首都を${M[x.cap].n}から${M[i].n}へ移す準備を始めた`,0,[n]);return true}
// 取りやめる。払った資金の一部が戻る
function relStay(n,why){const x=S.N[n],q=x.rl;if(!q)return 0;const b=Math.round(q.c*MOVEC.back);x.mo+=b;delete x.rl;if(why&&n===S.me)log(`${why}、遷都を取りやめた。資金${fmt(b)}が戻った`,1,[n]);return b}
function relStep(){for(const n of CODES){const x=S.N[n],q=x.rl;if(!q)continue;if(!x.al){delete x.rl;continue}if(S.R[q.to].o!==n||x.cap===q.to){relStay(n,x.cap===q.to?'移す先がすでに首都になったので':`${M[q.to].n}を失い`);continue}
  if(S.t<q.t||S.R[q.to].rb||baseAt(q.to))continue;const old=x.cap,w=wearOn(n);x.cap=x.c0=q.to;x.cl=0;x.rt=S.t;delete x.rl;if(w&&w.h&&!w.h[1])w.h=[x.cap,0];ec={};log(`${nm(n)}が首都を${M[old].n}から${M[x.cap].n}へ移した`,1,[n])}}
// コンピューターの国。戦争では、敵が首都の近くまで来たときに、敵から離れた始めからの領土へ逃がす。平和なときは、領土維持費の節約で費用を取り戻せるなら移す
function aiRel(n){const x=S.N[n],A=MOVEC.ai;if(x.cap<0||relStop(n))return;const c=relCost(n);if(x.mo*A.mo<c)return;const E=enemies(n),w=i=>value(i)+.3;
 if(E.length){const near=new Set(),far=new Set();for(const i of regs(n))if(nb(i).some(j=>war(n,S.R[j].o)))near.add(i);if(!near.has(x.cap)&&!M[x.cap].a.some(j=>near.has(j)))return;for(const i of near){far.add(i);for(const j of nb(i))far.add(j)}
  const i=relList(n).filter(i=>native0(i,n)&&!far.has(i)&&value(i)>=value(x.cap)*A.val[0]).sort((a,b)=>w(b)-w(a))[0];if(i!==undefined)relocate(n,i);return}
 if((S.t+CODES.indexOf(n))%12||preps(n).length)return;const now=keepSum(n),b=income(n).base;if(now<b*A.min)return;const fee=keepAt(n);
 const L=relList(n).filter(i=>value(i)>=value(x.cap)*A.val[1]).sort((a,b)=>w(b)-w(a)).slice(0,A.n).map(i=>[i,now-fee(i)]).sort((a,b)=>b[1]-a[1])[0];if(L&&L[1]>=b*A.min&&L[1]*A.pay>c)relocate(n,L[0])}
/* ---- 自国の戦争の記録 ---- */
// S.wr=[{t:始まった月,E:{敵国:null か、その国との戦いの終わり方},c:使った資金{d:徴兵,e:生産,f:砦と軍の施設,a:出兵の謝礼,s:攻撃,h:援軍,v:移動,p:通行協定,b:海外基地,u:軍の維持費},k:{me,al,en:自国・味方・敵の[戦死,負傷,捕虜]},m:ほかの戦争と資金を分けた,p:途中からの記録}]
// 味方どうしの敵国は1つの戦争にまとめる。すべての敵国との戦いが終わると、終わった月 e をつけて S.wd に移し、画面が見せたら消す
const MILB=['def','hosp','brk'],fighting=(r,n)=>r.E[n]===null;
function warOpen(e,t){let r=S.wr.find(r=>Object.keys(r.E).some(x=>fighting(r,x)&&friend(x,e)));if(!r)S.wr.push(r={t,E:{},c:{d:0,e:0,f:0,a:0,s:0,h:0,u:0},k:{me:[0,0,0],al:[0,0,0],en:[0,0,0]}});r.E[e]=null;if(!r.wy)r.wy=wearMark();return r}
// 戦争中に n が使った軍事費。同時に戦っている戦争があれば等分する
function spent(n,k,c){if(n!==S.me||!c)return;const l=S.wr.length;for(const r of S.wr){r.c[k]=(r.c[k]||0)+c/l;if(l>1)r.m=1}}
function warToll(n,foe,c){const me=S.me,ours=x=>x===me||friend(x,me);for(const r of S.wr){const s=fighting(r,foe)&&ours(n)?n===me?'me':'al':fighting(r,n)&&ours(foe)?'en':null;if(s)r.k[s]=r.k[s].map((x,j)=>x+c[j])}}
// 開戦の知らせ S.nw=[{t:月,E:[新しい敵国],by:宣戦した国,to:宣戦された国,sd:味方した同盟国,bl:その国と同じ陣営にいるときの陣営の名前,co:包囲網の約束か,add:続いている戦争に敵が加わったか,rl:開戦前の友好度,no:号数}]。y があるものは年始の特別号、ww があるものは世界大戦の号外(wwNews)、bf があるものは大戦の特報(formStep)。同じきっかけの分は1件にまとめ、画面が新聞にして見せたら消す
let cue={};
function newsOpen(e,add,rl){if(cue.mute)return;const l=S.nw[S.nw.length-1];if(l&&!l.y&&!l.ww&&!l.bf&&!l.mg&&l.t===S.t&&['by','to','sd','co'].every(k=>l[k]===cue[k]))return void(l.E.includes(e)||l.E.push(e));S.nw.push({t:S.t,no:issue(),vn:S.vo=(S.vo||0)+1,E:[e],...cue,...(add?{add:1}:{}),rl})}
const cued=(c,f)=>{const o=cue;cue=c;try{f()}finally{cue=o}};
// n と自国の戦いが x という形で終わった。n が自国なら、すべての戦争が終わる
function warOver(n,x){for(const r of S.wr.slice()){for(const e in r.E)if(fighting(r,e)&&(e===n||n===S.me)){r.E[e]=n===S.me?`自国が${x}`:x;S.hb=1}if(Object.values(r.E).includes(null))continue;
  r.e=S.t;wearClose(r);r.no=issue();r.vn=S.vc=(S.vc||0)+1;S.wr=S.wr.filter(q=>q!==r);S.wd.push(r);const E=Object.keys(r.E);log(`${nm(E[0])}${E.length>1?`など${E.length}か国`:''}との戦争が終わった。使った資金${fmt(warCost(r))}・自国の戦死${fmt(r.k.me[0])}人`,0,[S.me,...E])}}
// 自国の戦いを、新聞のために戦争の記録 r に足す。b:大きな戦い[{t,i:地域,a:攻めたか,w:勝ったか,k:奪ったか奪われたか,m:両軍の兵数,l:[自国側,敵の損害],e:相手の国,x:[自国側,敵の戦術],s:海を渡った戦いか,o:取り返して領土を返した味方の国,h:[ともに戦った味方の国]}] y:[[月,戦いで得た地域−失った地域]] n:[戦い,勝ち]の数 z:{地域:1 得た,-1 失った} g:{将軍の番号:{c,x,tr,w:この戦争の勝ち,d:戦死したか}}
const BMEM=24;
function warFight(r,b,g){r.b=r.b||[];r.n=r.n||[0,0];r.z=r.z||{};r.g=r.g||{};r.n[0]++;if(b.w)r.n[1]++;r.b.push(b);
 if(b.k){const v=b.a?1:-1;if(r.z[b.i]===-v)delete r.z[b.i];else r.z[b.i]=v;(r.y=r.y||[]).push([b.t,Object.values(r.z).reduce((a,x)=>a+x,0)]);if(r.y.length>90)r.y=r.y.filter((_,i)=>i%2||i===r.y.length-1)}
 if(g){const q=r.g[g.id]=r.g[g.id]||{c:g.c,x:g.x,tr:g.tr,w:0};if(b.w)q.w++}
 if(r.b.length>BMEM){let k=1;for(let i=1;i<r.b.length;i++)if(r.b[i].m<r.b[k].m)k=i;r.b.splice(k,1)}} // 最初の戦いは残す
const warCost=r=>Object.values(r.c).reduce((a,b)=>a+b,0);
// 記録のない古い保存データでは、続いている戦争の犠牲者だけを引きつぐ
function warFill(){S.wr=[];S.wd=[];const at=e=>S.war[K(S.me,e)];for(const e of enemies(S.me).sort((a,b)=>at(a)-at(b)))warOpen(e,at(e)).p=1;
 for(const k in S.ws){const[a,b]=k.split('|'),w=S.ws[k];if(w.t===S.war[k])for(const[n,f]of[[a,b],[b,a]])if(w[n])warToll(n,f,w[n])}}


/* ---- 戦争疲労度 ---- */
// 国ごとに1つの値 S.N[n].we(0〜100)。戦争中は毎月の原因を足し、すべての戦争が終わると毎月下がる。動かすのは毎月の wearStep だけ(捕虜の将軍の扱いだけは、その場で変わる)。数値は data.js の WEAR。自国もコンピューターの国も同じ
// S.N[n].wx={t:交戦を始めた月(どこかと戦っているあいだは続く),s:そのときの疲労度,b:もとにする人口,e:すべての戦争が終わった月(戦争中はない),hi:交戦中の最大,f:最後に戦闘のあった月,kd:交戦中の戦死者,
//  g:増えた分の合計,gd・gl:そのうち戦死と長さの分,pu:終戦で打ち消した分,h:[始めの首都,0なら無事・1なら失った・2なら取り返した],r:赤字の続いた月数,o:次の月へ回した犠牲の点,q:{終戦の効果をもう数えた相手},ec:{首都の占領を数えた相手:月},a:大国の危機を知らせたか,
//  今月の分… d:戦死 w:負傷 c:捕虜 hd:祖国防衛の戦いでの戦死 k:大敗 v:勝った戦い rg:取り返した本土 cy:敵の首都 pw:終戦 md:捕虜の将軍の扱い,
//  p:先月の値,l:{先月の変化の内訳}}。疲労度がなく、戦争もしていない国にはない
const WHY={ln:'戦争の長期化',d:'戦死者',w:'負傷者',c:'捕虜になった兵',f:'戦っている国の多さ',o:'本土の占領',cp:'首都の失陥・奪還',mb:'総力戦体制',fi:'財政の悪化',rt:'大敗',hm:'祖国防衛',sk:'スキル',pr:'捕虜の将軍の扱い',wn:'戦いの勝利',cy:'敵の首都の占領',pw:'講和・相手の降伏',rc:'平和による回復',lm:'0〜100の範囲に収めた分'};
let wearIn={}; // 今月の収支。monthly が書き、wearStep が使う。保存しない
const band=(T,v)=>T.find(x=>v<=x[0])[1],under=(T,v)=>T.find(x=>v<x[0])[1];
const wearLv=v=>WEAR.lv.findIndex(l=>v<l.to);
// 疲労度による影響の割合。k は WEAR.fx の種類
const wearFx=(n,k)=>{const v=S.N[n].we;if(!(v>0))return 0;const T=WEAR.fx[k],q=Math.min(v,100)/20,i=Math.min(4,Math.floor(q));return T[i]+(T[i+1]-T[i])*(q-i)};
// 講和を望む点
const wearWant=v=>{const T=WEAR.want;if(v<=0)return v*.5;for(let i=1;i<T.length;i++)if(v<=T[i][0])return T[i-1][1]+(T[i][1]-T[i-1][1])*(v-T[i-1][0])/(T[i][0]-T[i-1][0]);return T[T.length-1][1]};
// 総人口(兵・負傷兵・捕虜を含む)
const wearPop=n=>Math.max(1,regs(n).reduce((a,i)=>a+S.R[i].pop,0)*1e6+DM.sum(S.dm.mil[n]));
// 交戦の始まり。すでに戦っていれば、もとにする人口も記録も変えない。疲労度は、終戦や再びの開戦では消えない
function wearOpen(n){const x=S.N[n],w=x.wx;if(!x.al||w&&w.e===undefined)return;x.wx={t:S.t,s:x.we,b:Math.round(wearPop(n)),hi:x.we,h:[x.cap,0],...(w&&w.ec?{ec:w.ec}:{}),...(w&&w.r?{r:w.r}:{}),...(w&&w.l?{p:w.p,l:w.l}:{})}}
const wearOn=n=>{const w=S.N[n].wx;return w&&w.e===undefined?w:null};
// e が n に攻めこんだ戦争か(祖国防衛が効く相手か)
const wearHome=(n,e)=>{const t=S.war[K(n,e)];return t!==undefined&&(S.iv[n]||{})[e]===t||bdHit(sideOf(n),sideOf(e))};
// 戦いの犠牲を今月の分に足す。戦死は slain が数えるので、ここでは祖国防衛の戦いの分だけを別に覚える。foe がなければ反乱軍
function wearHit(n,foe,c,old){const w=wearOn(n);if(!w)return;if(c[1]||old)w.w=(w.w||0)+c[1]-(old?c[2]:0);if(c[2])w.c=(w.c||0)+c[2];if(foe){w.f=S.t;if(c[0]&&wearHome(n,foe))w.hd=(w.hd||0)+c[0]}}
// 大きな戦いの勝ち負け。loss:失った兵 hit:相手の失った兵 foe:相手の兵
function wearFight(n,won,loss,hit,foe){const w=wearOn(n);if(!w)return;const A=men(n)+loss||1;if(won){const v=clamp(hit/(foe||1)*WEAR.rout.k,...WEAR.win.win)*clamp(foe/(A*WEAR.win.size),0,1);w.v=(w.v||0)+v}else if(loss>=A*WEAR.rout.loss)w.k=(w.k||0)+Math.min(WEAR.rout.max,loss/A*WEAR.rout.k)}
// 地域 t が o から n の手に移る直前。重要な地域と敵の首都だけを見る。自分の首都は wearStep が月に1回調べる
function wearCity(t,o,n){if(!war(o,n))return;const a=wearOn(o),b=wearOn(n),R=WEAR.rout.reg,x=S.N[o],y=S.N[n],mine=z=>HOME[t]&&hm(t)===z;
 if(a&&mine(o)&&t!==x.cap&&value(t)>=x.v*R[0])a.k=(a.k||0)+R[1];if(!b)return;if(mine(n)&&S.own0[t]===n&&t!==b.h[0]&&value(t)>=y.v*R[0])b.rg=(b.rg||0)+WEAR.win.reg;
 const q=x.v/(y.v||1),W=WEAR.win;if(t===x.cap&&q>=W.big&&!(S.t-(b.ec||{})[o]<W.again)){(b.ec=b.ec||{})[o]=S.t;b.cy=(b.cy||0)+W.city[0]+(W.city[1]-W.city[0])*Math.min(1,q/WEAR.end.full)}}
// 国 e との戦争が、n に有利に終わる。相手が小さすぎる戦争は数えない。同じ相手は、1回の交戦につき1度だけ
function wearWin(n,e,[lo,hi]){const w=wearOn(n);if(!w||(w.q||{})[e])return;const q=S.N[e].v/(S.N[n].v||1);if(q<WEAR.win.big)return;(w.q=w.q||{})[e]=1;w.pw=(w.pw||0)+(lo+(hi-lo)*Math.min(1,q/WEAR.end.full))*clamp((S.t-(S.war[K(n,e)]??S.t))/WEAR.end.months,.25,1)}
// 講和。条件を取った側、条件がなければ領土を多く奪った側に有利とする
function wearPeace(a,b,A,B,T){const d=!!T&&isDemand(T),y=!!T&&isYield(T);let up=d===y?0:d?2:-2;if(d===y)S.R.forEach((r,i)=>{if(A.includes(r.o)&&B.includes(S.own0[i]))up++;else if(B.includes(r.o)&&A.includes(S.own0[i]))up--});
 if(Math.abs(up)<2)return;const[W,L,f]=up>0?[A,B,b]:[B,A,a];for(const n of W)if(L.some(e=>war(n,e)))wearWin(n,war(n,f)?f:L.find(e=>war(n,e)),WEAR.end.peace)}
// 回復の速さの倍率。財政と反乱で変わるが、0にはならない
function wearCalm(n){const x=S.N[n],w=x.wx||{},i=income(n),C=WEAR.calm,R=regs(n);let k=1;if((w.r||0)>=C.bad[0])k*=C.bad[1];else if(i.net>i.base*C.good[0])k*=C.good[1];if(R.filter(i=>S.R[i].rb).length>R.length*C.reb[0])k*=C.reb[1];return k}
// 毎月の更新。収入を受け取り、反乱を進めたあとに1回だけ、すべての国について行う
function wearStep(){const tot={},gone={};for(let i=0;i<M.length;i++){const g=hm(i);if(!HOME[i]||S.own0[i]!==g||!wearOn(g))continue;const v=landW(i,g),o=S.R[i].o;tot[g]=(tot[g]||0)+v;if(o!==g&&war(o,g))gone[g]=(gone[g]||0)+v}
 for(const n of CODES){const x=S.N[n];if(!x.al){delete x.wx;x.we=0;continue}const E=enemies(n);if(E.length)wearOpen(n);else if(!x.wx){if(!(x.we>0))continue;x.wx={t:S.t,s:x.we,b:0,hi:x.we,e:S.t}}
  const w=x.wx,L={},put=(k,v)=>{if(v)L[k]=(L[k]||0)+v},now=x.we,prev=now-(w.md||0);let inc=wearIn[n];if(!inc){const i=income(n);inc=[i.net,i.base,i.up,x.mo]}w.r=inc[0]<0?Math.min(24,(w.r||0)+1):Math.max(0,(w.r||0)-2);
  if(w.e===undefined){const b=w.b=Math.max(w.b,Math.round(w.b+(wearPop(n)-w.b)*WEAR.base)),pc=v=>v/b*100,o=w.o||[0,0,0,0];
   // 犠牲。上限を超えた分は、内訳ごとに次の月へ回す
   const C=[pc(w.d||0)*WEAR.dead+o[0],pc(w.w||0)*WEAR.hurt+o[1],pc(w.c||0)*WEAR.cap+o[2],-pc(w.hd||0)*WEAR.dead*WEAR.home.dead+o[3]],T=C.reduce((a,v)=>a+v,0),f=T>WEAR.top?WEAR.top/T:1;put('d',C[0]*f);put('w',C[1]*f);put('c',C[2]*f);put('hm',C[3]*f);if(f<1)w.o=C.map(v=>v*(1-f));else delete w.o;w.kd=(w.kd||0)+(w.d||0);let gl=0;
   if(E.length){const near=E.filter(e=>{const q=S.ws[K(n,e)];return q&&q.t===S.war[K(n,e)]&&S.t-q.l<=WEAR.near}),G=near.length?near:E,hs=G.filter(e=>wearHome(n,e)).length/G.length,occ=(gone[n]||0)/(tot[n]||1),still=S.t-1-(w.f??w.t);
    const ln=band(WEAR.long,S.t-Math.min(...E.map(e=>S.war[K(n,e)])))*(occ>=WEAR.occ?1:(WEAR.quiet.find(q=>still>=q[0])||[0,1])[1]),fr=band(WEAR.front,Math.max(1,near.length));put('ln',ln);put('f',fr);put('hm',-(ln*WEAR.home.long+fr*WEAR.home.front)*hs);gl=ln*(1-WEAR.home.long*hs);
    put('o',under(WEAR.lost,occ));if(w.h){const own=S.R[w.h[0]]&&S.R[w.h[0]].o===n;if(!own&&!w.h[1]){w.h[1]=1;put('cp',WEAR.fall)}}
    const B=WEAR.mob,m=DM.sum(S.dm.mil[n]),q=manRate(n);put('mb',Math.min(B.top,(B.law[x.law]+B.age[lawAge(n)])*clamp(m/wearPop(n)/(LAW[x.law].r*B.half),B.min,1)+(B.few.find(z=>q<z[0])||[0,0])[1]+labCut(n)*B.lab));
    const F=WEAR.fin;put('fi',Math.min(F.top,(F.red.find(z=>w.r>=z[0])||[0,0])[1]+(inc[2]>Math.max(1,inc[1])*F.up[0]?F.up[1]:0)+(inc[0]<0&&inc[3]<inc[2]*F.low[0]?F.low[1]:0)));put('rt',Math.min(WEAR.rout.top,w.k||0))}
   const sum=()=>Object.values(L).reduce((a,v)=>a+v,0),wr=Math.min(.6,skf(n).wr);put('sk',-sum()*wr);const G=Math.max(0,sum());w.g=(w.g||0)+G;w.gd=(w.gd||0)+(C[0]+C[3])*f*(1-wr);w.gl=(w.gl||0)+gl*(1-wr);
   put('wn',-Math.min(WEAR.win.top,G*WEAR.win.of,(w.v||0)+(w.rg||0)));put('cy',-Math.min(WEAR.win.city[1],w.cy||0));if(w.h&&w.h[1]===1&&S.R[w.h[0]].o===n){w.h[1]=2;put('cp',-WEAR.back)}
   const Z=WEAR.end,p=Math.max(0,Math.min(w.pw||0,Math.min(Z.top,w.g*Z.of)-(w.pu||0)));if(p){w.pu=(w.pu||0)+p;put('pw',-p)}
   if(!E.length){w.e=S.t;delete w.o;delete w.q}for(const k of['d','w','c','hd','k','v','rg','cy','pw'])delete w[k]}
  if(w.e!==undefined){const v=now+Object.values(L).reduce((a,v)=>a+v,0);if(v>0)put('rc',-Math.min(v,band(WEAR.rest,S.t-w.e+1)*wearCalm(n)))}
  const raw=now+Object.values(L).reduce((a,v)=>a+v,0);put('lm',clamp(raw,0,100)-raw);if(w.md)put('pr',w.md);delete w.md;x.we=round4(clamp(raw,0,100));if(x.we<1e-3)x.we=0;w.p=round4(prev);w.l={};for(const k in L){const v=round4(L[k]);if(v)w.l[k]=v}
  if(w.e===undefined)w.hi=Math.max(w.hi,x.we);for(const k of['g','gd','gl','pu'])if(w[k])w[k]=round4(w[k]);if(w.o)w.o=w.o.map(round4);if(!w.r)delete w.r;
  if(w.e!==undefined&&!x.we&&n!==S.me)delete x.wx}
 for(const r of S.wr)if(r.wy)r.wy.hi=Math.max(r.wy.hi,S.N[S.me].we);wearIn={};wearNote()}
// いま戦争が終わったとして(終わっていれば今から)、疲労度がなくなるまでの月数。毎月の計算と同じ式
function wearLeft(n){let v=S.N[n].we;const w=S.N[n].wx||{},k=wearCalm(n);let m=w.e===undefined?1:S.t-w.e+2,c=0;while(v>1e-3&&c<999){v-=band(WEAR.rest,m++)*k;c++}return c}
// 画面に出す内訳。L=[[種類,名前,点]](大きい順) d:先月からの変化 t:交戦が続く月数 left:回復までの月数
function wearNow(n){const x=S.N[n],w=x.wx||{},v=x.we,L=Object.entries(w.l||{}).map(([k,p])=>[k,WHY[k],p]).sort((a,b)=>b[2]-a[2]),on=enemies(n).length>0;return{v,lv:wearLv(v),s:WEAR.lv[wearLv(v)],d:w.l?v-w.p:0,L,on,t:on&&w.t!==undefined?S.t-w.t:0,kd:w.kd||0,b:w.b||0,hi:w.hi||0,e:w.e,h:on&&enemies(n).some(e=>wearHome(n,e)),fx:Object.fromEntries(Object.keys(WEAR.fx).map(k=>[k,wearFx(n,k)])),left:v?wearLeft(n):0}}
/* 自国の戦争の記録に残す分 */
// S.wr の wy={s:開戦のときの疲労度,hi:最大,e:終戦のとき,d:戦死者の分,l:長さの分,m:減った収入の合計,p:前の版から続いた戦争の途中からの記録,o:ほかの戦争が続いているか}
const wearMark=p=>{const x=S.N[S.me],w=x.wx||{};return{s:round4(x.we),hi:x.we,d:w.gd||0,l:w.gl||0,m:0,...(p?{p:1}:{})}};
function wearClose(r){const y=r.wy,x=S.N[S.me],w=x.wx||{};if(!y)return;y.e=x.we;y.hi=Math.max(y.hi,x.we);y.d=round4(Math.max(0,(w.gd||0)-y.d));y.l=round4(Math.max(0,(w.gl||0)-y.l));y.m=Math.round(y.m);if(S.wr.length)y.o=1}
/* 知らせと新聞 */
// 境目を越えた月に一度だけ記録に残す。S.wq={境目:[知らせた月,そのあとの最低]} S.wh=[[月,種類]]:年始の特別号に載せる、この1年の出来事(種類は境目の番号、end:終戦、back:回復)
const WNEWS=['長引く戦争、国民生活に影響','戦死者の増加に懸念、各地で厭戦気分','戦争の長期化で国内経済に深刻な打撃','各地で終戦を求める声が拡大','国家総力戦の限界、継戦能力に危機'];
function wearNote(){const n=S.me,x=S.N[n],N=WEAR.note,q=S.wq=S.wq||{},h=S.wh=(S.wh||[]).filter(e=>S.t-e[0]<=12),w=x.wx;if(!x.al)return;let up=-1;
 N.at.forEach((a,i)=>{const z=q[a];if(x.we>=a){if(!z||z[1]<=a-N.drop&&S.t-z[0]>=N.wait){up=i;q[a]=[S.t,100]}}else if(z)z[1]=Math.min(z[1],round4(x.we))});
 if(up>=0&&enemies(n).length){log(`${WNEWS[up]}。自国の戦争疲労度が${N.at[up]}を超えた`,1,[n]);h.push([S.t,up])}
 if(w&&w.e===S.t&&S.t-w.t>=12&&w.hi>=N.at[0]){log(`長い戦争が終結、国民は復興へ。戦争疲労度は${Math.round(x.we)}で、これから毎月下がる`,1,[n]);h.push([S.t,'end'])}
 if(x.we>=N.at[1])q.b=1;else if(q.b&&!enemies(n).length&&x.we<N.at[0]){delete q.b;log('戦争の傷跡から立ち直る国民生活。戦争疲労度が20を下回った',1,[n]);h.push([S.t,'back'])}
 // 外国は、経済力の大きい国が危機に陥ったときだけ、記録に1回残す
 const big=alive().filter(o=>o!==n&&S.N[o].we>=N.at[3]&&!(S.N[o].wx||{}).a);if(big.length){const T=alive().sort((a,b)=>S.N[b].v-S.N[a].v).slice(0,N.abroad);for(const o of big)if(T.includes(o)&&S.N[o].wx){S.N[o].wx.a=1;log(`${nm(o)}で戦争の疲れが限界に近づき、終戦を求める声が広がっている`,0,[o])}}}
// 年始の特別号の記事の材料。この1年の自国の出来事のうち一番重いもの、なければ疲れきった大国
function wearNews(){const h=S.wh||[],n=S.me,x=S.N[n],w=x.wx||{},last=h.filter(e=>typeof e[1]==='string').pop(),top=h.filter(e=>typeof e[1]==='number').sort((a,b)=>b[1]-a[1])[0],on=enemies(n).length>0,base={n,v:Math.round(x.we),c:Math.round(w.kd||0),m:on&&w.t!==undefined?S.t-w.t:0,i:Math.round(wearFx(n,'inc')*100),h:on&&enemies(n).some(e=>wearHome(n,e))?1:0,on:on?1:0};
 if(last&&!on)return{...base,k:last[1]};if(top&&on)return{...base,k:top[1]};const o=alive().filter(o=>o!==n&&S.N[o].we>=WEAR.note.at[3]&&enemies(o).length).sort((a,b)=>S.N[b].v-S.N[a].v)[0];return o&&S.N[o].v>=5?{n:o,k:'abroad',v:Math.round(S.N[o].we)}:null}
/* 古い保存データ */
// 前の版の「戦争疲れ」は増え方が違うので使わない。平和な国は0、戦争中の国は、開戦からの月数と、続いている戦争で出した犠牲から見積もる。どの国も同じ式で、1つの保存データに1回だけ
function wearFill(){S.wv=1;for(const n of CODES){const x=S.N[n],E=S.N[n].al?enemies(n):[];x.we=0;delete x.wx;if(!E.length)continue;const t=Math.min(...E.map(e=>S.war[K(n,e)])),c=[0,0,0];for(const e of E){const w=S.ws[K(n,e)];if(w&&w.t===S.war[K(n,e)]&&w[n])w[n].forEach((v,j)=>c[j]+=v)}
  const b=wearPop(n)+c[0],y=WEAR.old;let ln=0;for(let m=1;m<=S.t-t;m++)ln+=band(WEAR.long,m);const d=c[0]/b*100*WEAR.dead,v=round4(Math.min(y.top,ln*y.calm+d+(c[1]*WEAR.hurt+c[2]*WEAR.cap)/b*100));wearOpen(n);x.we=v;Object.assign(x.wx,{t,s:0,b:Math.round(b),hi:v,kd:Math.round(c[0]),g:v,gd:round4(Math.min(v,d)),gl:round4(Math.min(v,ln*y.calm))})}
 S.wq={};for(const a of WEAR.note.at)if(S.N[S.me].we>=a)S.wq[a]=[S.t,100];for(const r of S.wr)r.wy=wearMark(1)}

/* ---- 戦死と負傷 ---- */
// 戦いの損害のうち負傷で済む割合は、戦いごと・国ごとにくじで3〜7割。残りは戦死。負傷兵は S.R[i].w に入り、毎月すこしずつ復帰する。残りの一部は除隊して人口に戻る(もとが他国の地域にいた兵は首都へ)
const HURT=[.3,.7],care=i=>Math.max(lvl(i,'hosp'),...nb(i).filter(j=>S.R[j].o===S.R[i].o).map(j=>lvl(j,'hosp')))+(genAt(i).some(g=>g.tr==='people'&&!g.tn)?1:0),nurse=i=>Math.min(PS.CFG.cap.care,genAt(i).reduce((a,g)=>a+PS.eff(g).care,0)); // 人望のある将軍は病院1段階分の助けになる
const healing=i=>{const w=S.R[i].w,h=care(i);return w<20?{back:w,out:0}:{back:Math.round(w*Math.min(.9,.2+.1*h+skf(S.R[i].o).md+nurse(i))),out:Math.round(w*.05/(1+h))}};
function heal(i){const r=S.R[i];if(!r.w)return;const h=healing(i);r.m+=h.back;r.w-=h.back+h.out;sendOff(r.o,native(i)?i:S.N[r.o].cap,h.out)}
const wounded=n=>regs(n).reduce((a,i)=>a+S.R[i].w,0);
// n が foe との戦争で出した [戦死,負傷,捕虜] を S.ws[2国の組] に足していく。戦争が終わると消える
// l:最後に戦闘のあった月 old:捕虜になったのが、前に負傷と数えた兵
function toll(n,foe,c,old){slain(n,c[0]);wearHit(n,foe,c,old);const k=K(n,foe);if(!(k in S.war))return;let w=S.ws[k];if(!w||w.t!==S.war[k])w=S.ws[k]={t:S.war[k]};w.l=S.t;w[n]=(w[n]||[0,0,0]).map((x,j)=>x+c[j]);warToll(n,foe,c);bigToll(n,foe,c)}
// 大戦の両側が出した損害を、国が降伏しても消えないように S.bt に足す。S.bt={S.bw の組:{L:{陣営の番号:{その側で戦った国:[戦死,負傷,捕虜]}},p:途中からの記録}}
function bigToll(n,foe,c){const x=sideOf(n),y=sideOf(foe);if(!bigWar(x,y))return;const r=S.bt[BK(x,y)]=S.bt[BK(x,y)]||{L:{}},l=r.L[x.id]=r.L[x.id]||{};l[n]=(l[n]||[0,0,0]).map((v,j)=>v+c[j])}
// 記録のない古い保存データでは、いま続いている戦争の損害だけを引きつぐ
function btFill(){S.bt={};for(const k in S.ws){const[a,b]=k.split('|'),w=S.ws[k];if(w.t===S.war[k])for(const[n,f]of[[a,b],[b,a]])if(w[n])bigToll(n,f,w[n])}for(const k in S.bw)(S.bt[k]=S.bt[k]||{L:{}}).p=1}
// 陣営 b の戦いを c が引きつぐとき、b の側と相手の側の損害も c の組へ移す
function btPass(b,c,o){const r=S.bt[BK(b,o)];if(!r)return;const z=S.bt[BK(c,o)]=S.bt[BK(c,o)]||{L:{}};for(const[f,t]of[[b.id,c.id],[o.id,o.id]]){const l=z.L[t]=z.L[t]||{};for(const n in r.L[f])l[n]=(l[n]||[0,0,0]).map((v,j)=>v+r.L[f][n][j])}if(r.p)z.p=1;delete S.bt[BK(b,o)]}
// 2国の戦争を終わらせ、互いの捕虜の兵を首都へ帰す。国がもうなければ帰らない
function endWar(k,why){const w=S.ws[k],on=w&&w.t===S.war[k];delete S.war[k];delete S.ws[k];ec={};forget();const[a,b]=k.split('|');if(a===S.me||b===S.me)delete S.js[a===S.me?b:a];for(const[e,z]of[[a,b],[b,a]])if(S.cp[e]){delete S.cp[e][z];if(!Object.keys(S.cp[e]).length)delete S.cp[e]}if(!on)return;
 for(const[n,foe]of[[a,b],[b,a]]){const c=(w[n]||[])[2]||0,x=S.N[n];if(!c||!x.al||S.R[x.cap].o!==n)continue;add(S.R[x.cap],{m:c},true);if(n===S.me||foe===S.me)log(`${why}、捕虜の兵${fmt(c)}人が${nm(n)}へ帰った`,n===S.me?1:0,[n,foe])}}
// 落とされた地域 t に残った部隊 f と負傷兵 w のうち、ESC の割合が隣接する自国領へ均等に分かれて退く。陸続きの隣がなければ海を隔てた隣へ。[[地域,人数]] を返す
const ESC={m:.7},escP=n=>Math.min(.95,ESC.m+skf(n).es);
function retreat(n,t,f,w){const own=L=>L.filter(j=>S.R[j].o===n),land=own(M[t].a),L=land.length?land:own(M[t].s),part=(v,k,c)=>Math.floor(v/c)+(k<v%c?1:0),m=Math.round(f.m*escP(n));
 return L.map((j,k)=>{const g={m:part(m,k,L.length)};add(S.R[j],g,true);S.R[j].w+=part(w,k,L.length);return[j,g.m]})}
// 地域 i にいる o の部隊から出た負傷兵。他国の領土にいるなら、一番近い自国の地域で療養する
// その場で部隊に戻る分(スキル)は、今月はもう動けない
const hurt=(i,o,v)=>{const j=S.R[i].o===o?i:near1(o,i);if(j<0)return;const r=S.R[j],b=Math.min(v,Math.round(v*skf(o).rv));r.w+=v-b;add(r,{m:b},true)};
const split=(l,n,x=0)=>{const w=Math.round(l*(HURT[0]+(HURT[1]-HURT[0])*rnd()+skf(n).hu+x));return[l-w,w,0]};
// x:率いる将軍のパッシブスキルで、負傷で済む分
// tac,sp:攻める側の戦術と必殺技 dtac,dsp:守る側 help:守る側の援軍。渡さなければ、守る国がほかの地域から出すかを自分で決める。戦術を渡さなければ、同じ確率のくじで決まる
// stay:援軍の生き残りを、帰さずにこの地域へ駐在させる(守りきったときだけ)
// 資金が足りなければ攻撃しない。paid:費用は出航のときに払ってある
function attack(n,src,t,land,gid,{tac,sp,dtac,dsp,help,paid,stay}={}){const g=gather(n,src,t,gid);if(!g.A.m)return null;const c={...ctxOf(t,g.sea,g.far,n,g.dirs),pin:opPin(n,src,t)},o=S.R[t].o,H=(help||resPlan(g.A,t,c)).filter(h=>war(S.R[h[0]].o,n)),mineH=afford(o,H.filter(h=>S.R[h[0]].o===o),take),D=defender(t,[...mineH,...H.filter(h=>S.R[h[0]].o!==o)],undefined,n);if(!war(n,o)||g.A.co.some(z=>!war(z.n,o)))return null;
 const fee=paid?0:strikeCost(n,src,take,t);if(S.N[n].mo<fee)return null;S.N[n].mo-=fee;spent(n,'s',fee);const feeH=aidCost(o,mineH);S.N[o].mo-=feeH;spent(o,'h',feeH);
 g.A.tac=TAC[tac]?tac:drawTac(rnd());D.tac=TAC[dtac]?dtac:drawTac(rnd());
 const pa=spPlan(g.A,D,c,t,g.tm,true),pd=spPlan(g.A,D,c,t,g.tm,false);setSp(g.A,sp===undefined?pa:sp,rnd);setSp(D,dsp===undefined?pd:dsp,rnd);for(const f of[g.A,D])if(f.sp)f.gen.sp=S.t+Math.max(Math.min(SPCD,PS.CFG.spMin),SPCD-PS.eff(f.gen).spCool);
 const s=sim(g.A,D,c,rnd),R=S.R,out={[n]:s.a,...s.co},tot={[n]:g.A};for(const z of g.A.co)tot[z.n]=z;for(const[i,f,p]of g.parts)sub(box(i,p),f);
 const GA=g.A.gen,GD=D.gen,gr={};if(GA)GA.f=S.t; // 将軍は1か月に1回だけ攻撃を率いる
 const lost=Object.fromEntries(Object.keys(tot).map(z=>[z,tot[z].m-out[z].m])),lossA=Object.values(lost).reduce((a,b)=>a+b,0);let lossD=D.m-s.d.m,esc=[];
 const cas=Object.fromEntries(Object.keys(lost).map(z=>[z,split(lost[z],z,s.PA.wound)])),cd=split(lossD,o,s.PD.wound);for(const z in cas)toll(z,o,cas[z]);
 // 占領しない部隊は出てきた地域へ帰る
 const home=z=>{for(const[i,f,p]of g.parts){if(p!==z)continue;const q=box(i,z);add(q,{m:Math.round(out[z].m*f.m/tot[z].m)},true);clean(q)}};
 const op=n===S.me&&opNow(t),jn=op&&g.A.co.some(z=>op.z[z.n]),cut=opCut(tot,lost),bk=backTo(t,n),back=!!bk&&bk!==n,w=back?bk:land&&tot[land]&&land!==n?land:jn?opTake(o,t,cut):n; // jn:共同作戦の攻撃 back:味方の国の領土を取り返す戦い
 if(jn)S.jo=S.jo.filter(q=>q!==op);
 const real=realFight(g.tm,D.tm);
 // 援軍は1回の戦いだけ加わり、勝っても負けても、残った部隊は出てきた地域へ帰る。bk:帰った先と人数
 const dco=D.co.map(z=>{const l=z.m-s.dco[z.n].m,c=split(l,z.n,s.PD.wound),bk=[];for(const[i,f,p]of D.parts){if(p!==z.n)continue;const q=box(i,p),k=Math.round(s.dco[p].m*f.m/z.m);sub(q,f);add(q,{m:k},true);if(i!==t&&k)bk.push([i,k]);hurt(i,p,Math.round(c[1]*f.m/z.m));clean(q)}toll(z.n,n,c);return{n:z.n,m:z.m,loss:l,c,bk,from:D.parts.filter(p=>p[2]===z.n).map(p=>p[0])}}),lossH=dco.reduce((a,z)=>a+z.loss,0),mine=dco.find(z=>z.n===o),lossO=mine?mine.loss:0; // mine:守る国が自分のほかの地域から出した援軍
 const over=(sc,g,win)=>PS.eff(g,sc&&{...sc,over:win?1:0}),ea=over(s.sa,GA,s.win),ed=over(s.sd,GD,!s.win);if(GD)gr.d=fate(GD,o,t,!s.win,D.m?1-s.d.m/D.m:.5,real,!!GA,ed);
 const took=s.win&&rnd()<holdP(s,c,g.tm,D.tm); // 勝っても占領しきれず、引き揚げることがある
 opScore(o,t,cut,lossD+lossH,took?w:null,jn);
 for(const z in cut)merit(o,z,cut[z]*(lossD+lossO+(took?landPt(t):0)));for(const z of dco)for(const y in cut)merit(z.n,y,cut[y]*z.loss*(z===mine?0:1));for(const y in lost){merit(y,o,lost[y]*(D.m+(mine?mine.m:0))/Math.max(1,D.tm));for(const z of dco)if(z!==mine)merit(y,z.n,lost[y]*z.m/Math.max(1,D.tm))} // 降伏したときの領土の分け前に使う
 const mg=n===S.me?GA:o===S.me?GD:null,wr=n===S.me||o===S.me?S.wr.find(r=>fighting(r,n===S.me?o:n)):null; // 国が滅びると戦争の記録が閉じるので、占領の前に書く
 const pal=(n===S.me?g.A.co:o===S.me?D.co:[]).filter(z=>z.n!==S.me).map(z=>z.n).slice(0,4);
 const wb=wr?{t:S.t,i:t,a:n===S.me?1:0,w:s.win===(n===S.me)?1:0,k:took&&(o===S.me||w===n)?1:0,...(took&&back&&n===S.me?{o:w}:{}),m:Math.round(g.tm+D.tm),l:n===S.me?[lossA,lossD+lossO]:[lossD+lossO,lossA],e:n===S.me?o:n,x:n===S.me?[g.A.tac,D.tac]:[D.tac,g.A.tac],...(g.sea?{s:1}:{}),...(pal.length?{h:pal}:{}),...(mg?{g:[mg.id,(n===S.me?g.A:D).sp?(n===S.me?g.A:D).big?2:1:0],f:n===S.me?[Math.round(g.tm),Math.round(D.tm)]:[Math.round(D.tm),Math.round(g.tm)]}:{}),...(S.N[o].cap===t?{c:1}:{})}:null;if(wr)warFight(wr,wb,mg);
 if(s.win&&real&&(n===S.me||o===S.me))nab(GD,gr.d,o,n,t,nabP(CATCH[took?1:0],ed,ea)); // 国が滅びると将軍も消えるので、占領の前に決める
 if(took){esc=retreat(o,t,{m:s.d.m},Math.round(cd[1]*escP(o)));const run=esc.reduce((a,e)=>a+e[1],0);lossD=D.m-run;cd[1]=esc.length?Math.round(cd[1]*escP(o)):0;cd[2]=lossD-cd[0]-cd[1];toll(o,n,cd); // 逃げ遅れた兵は捕虜になる
  // 味方の国の領土を取り返したときは、攻めた国の部隊がそこに駐留して守る
  capture(t,w,skf(n).sv);S.N[n].wv=[S.t,waves(n)+1];for(const z in tot){if(z!==w&&!(back&&z===n)){home(z);continue}
   const q=box(t,z);add(q,{m:out[z].m},Math.max(0,1-skf(z).dash-ea.dash));clean(q)}}
 else{for(const z in tot)home(z);const r=R[t];r.m=s.d.m;clean(r);hurt(t,o,cd[1]);r.ha=[S.t,hits(t)+1];toll(o,n,cd);if(s.win)r.f=Math.max(0,r.f-1)}
 for(const[i,f,p]of g.parts){hurt(i,p,Math.round(cas[p][1]*f.m/tot[p].m));clean(box(i,p))}clean(R[t]);
 const kept=stayFight(t,n,took,D,s,stay?dco:[]);
 if(GA){gr.a=fate(GA,n,t,s.win,lossA/g.tm,real,!!GD,ea);if(took&&(w===n&&S.R[t].o===n||back)&&gr.a.st!=='dead')GA.at=t} // 占領できたときだけ、その地域へ進む
 if(wb&&wb.g){const q=n===S.me?gr.a:gr.d;if(q&&q.up)wb.g.push(1)} // 階級が上がった
 if(!s.win&&real&&(n===S.me||o===S.me))nab(GA,gr.a,n,o,t,nabP(CATCH[0],ea,ed));
 if(real){scout(n,t,s.win,ea.scout);if(S.N[o].al)scout(o,t,!s.win,ed.scout)}
 const wa=(x,l)=>{S.N[x].ls+=l};for(const z in lost)wa(z,lost[z]);if(S.N[o].al)wa(o,lossD);for(const z of dco){if(S.N[z.n].al)wa(z.n,z.loss);if(z!==mine)addRel(o,z.n,s.win?-3:4)}
 if(real){for(const z in lost)wearFight(z,s.win,lost[z],lossD+lossH,D.tm);if(S.N[o].al)wearFight(o,!s.win,lossD+lossO,lossA,g.tm)}
 for(const z of g.A.co)addRel(n,z.n,(s.win?4:-3)+(jn&&op.z[z.n]?3:0));
 if(wr&&mg&&(gr[n===S.me?'a':'d']||{}).st==='dead')wr.g[mg.id].d=1;
 const res={win:s.win,took,rounds:s.rounds,a:n,d:o,t,am:g.tm,dm:D.tm,lossA,lossD:lossD+lossH,cas:{a:cas[n],d:mine?cd.map((x,j)=>x+mine.c[j]):cd},esc,sea:g.sea>0,co:g.A.co.map(z=>({n:z.n,m:z.m,loss:lost[z.n]})),dco,to:w,...(took&&back?{back:1}:{}),...(jn?{op:Object.entries(cut),pin:c.pin}:{}),...(kept?{stay:1}:{}),gen:gr,tac:{a:g.A.tac,d:D.tac,v:clash(g.A,D),sa:g.A.sp,sd:D.sp,ba:g.A.big,bd:D.big}},cn=g.A.co.map(z=>nm(z.n)).join('・');
 if(tot[S.me]||o===S.me)log(o===S.me?`${nm(n)}${cn?`と${cn}の連合軍`:''}が${M[t].n}を攻撃。${dco.length?(L=>L.length?L.join('・')+'からの援軍とともに戦い、':'')(dco.filter(z=>z.from.some(i=>i!==t)).map(z=>z===mine?'近くの地域':nm(z.n)))+(L=>L.length?`駐留する${L.join('・')}の軍とともに戦い、`:'')(dco.filter(z=>z.from.includes(t)).map(z=>nm(z.n))):''}${took?'奪われた':s.win?'敗れたが、占領は防いだ':'守り抜いた'}(味方の損害${fmt(lossD+lossH)}・敵の損害${fmt(lossA)})`:`${cn?'連合軍による':''}${M[t].n}への攻撃は${mine?'敵の援軍に遭い、':''}${took?'成功':s.win?'勝ったが、占領できず引き揚げた':'失敗'}(味方の損害${fmt(lossA)}・敵の損害${fmt(lossD+lossH)})`,o===S.me?1:0,[n,o]);
 if(res.back&&(n===S.me||w===S.me))log(`${nm(n)}が${M[t].n}を${nm(o)}から取り返し、もとの国の${nm(w)}に返した`,1,[n,w,o]);
 if(took&&S.N[o].al&&S.N[o].cl&&t===seat(o)&&o!==S.me){const p=surrender(o),ok=rnd()*100<p;res.sur={p,ok};if(ok)capitulate(o);else log(`${nm(o)}は首都を失っても降伏せず、${M[S.N[o].cap].n}へ政府を移した`,1,[n,o])}
 // 率いた将軍が、パッシブスキルを習得するかの抽選。両軍の将軍が1人1回ずつ。守る兵がいなかった地域への進駐では引かない
 if(D.tm>0&&(GA||GD)){for(const[k,z,g]of[['a',n,GA],['d',o,GD]]){const v=PS.battle(z,g);if(v&&z===S.me)gr[k].pv=v}}
 res.dead=!S.N[o].al;recall();
 // 画面で見せるための、この戦いで実際に効いたパッシブスキル。計算はもう終わっていて、ここでは書き出すだけ(くじも引かない)
 const bed=g=>{const r=S.R[g.at];return!!r&&gens(r.o).includes(g)&&r.w>=20},low=TERR[c.terr][1]>1,wall=!!(c.fort||c.def),mk=(q,E,F,H,x)=>D.tm>0&&q?PS.fired(E,{lost:x.lost,won:x.won,real,duel:!!H.gen,sp:!!F.sp,esp:!!H.sp,took,fort:wall,rough:low,sea:g.sea>0,vs:x.vs,at:x.at,exp:real&&!!x.r&&x.r.st!=='dead',hurt:x.r&&x.r.st==='hurt',k:x.r?x.r.k0:0,jam:x.foe.power>0,care:bed(q)}).map(z=>({type:'passive',side:x.at?'a':'d',g:q.id,...z})):[];
 res.fx=[...mk(GA,ea,g.A,D,{at:true,won:s.win,vs:res.tac.v,lost:lossA,foe:ed,r:gr.a}),...mk(GD,ed,D,g.A,{at:false,won:!s.win,vs:-res.tac.v,lost:lossD+lossH,foe:ea,r:gr.d})];
 return res}
const fmt=x=>Math.round(x).toLocaleString('ja-JP');

/* ---- 将軍 ---- */
// S.G[国]=[{id,c:名前の国,x:名前の番号,tr:特性,lv,xp,at:いる地域(-1は移動中),to,t:着く月,f:行動した月,h:負傷が治る月,b:戦った数,w:勝った数,k:いま続いている連勝,pa:パッシブスキルのID,tn:修行,pq:習得を待っているパッシブスキル}](最後の3つは passives.js)
const GSLOT=10,LVX=[0,4,10,20,34],GHURT=3;
const gens=n=>S.G[n]||[],gname=g=>genName(g.c,g.x),ready=g=>g.at>=0&&!g.tn&&g.h<=S.t&&g.f!==S.t;
// 将軍枠。どの国も最初から10人で、占領地の数では変わらない
const slots=()=>GSLOT;
const genAt=i=>gens(S.R[i].o).filter(g=>g.at===i);
function newGen(n,x,tr,at,lv=1){(S.gu[n]=S.gu[n]||[]).push(x);return{id:++S.gk,c:n,x,tr,lv,xp:LVX[lv-1],at,to:-1,t:0,f:-1,h:0,b:0,w:0,pa:[],tn:null,pq:[]}}
// 開戦前から各国に3人。特性は国ごとに決まっていて、同じ国では重ならない
function genInit(){for(const n of CODES){S.G[n]=[];if(!S.N[n].al)continue;const L=Object.keys(TRAIT).filter(t=>t!=='sea'||M.some((r,i)=>r.g===n&&r.s.length));
 let h=0;for(const c of n)h=(h*31+c.charCodeAt(0))>>>0;for(let x=0;x<3;x++)S.G[n].push(newGen(n,x,L.splice(h%L.length,1)[0],S.N[n].cap,x?1:2)),h=Math.floor(h/7)+x}}
// 連勝の勢い:2連勝から攻撃+4%、1勝ごとに+4%、5連勝の+16%が上限。負けると消える
const STK=[.04,5],streak=g=>STK[0]*Math.max(0,Math.min(STK[1],g.k||0)-1);
// 強さ:段階ごとに+2%、特性が合えばさらに6%+段階ごとに2%。l は受ける損害の倍率
function genMod(g,c,at){if(!g)return{p:1,l:1};const t=g.tr,T=c.terr,on=t==='assault'?at:t==='guard'?!at:t==='plain'?T==='p'||T==='d':t==='wild'?'fmja'.includes(T):t==='city'?T==='c'||c.fort>0:t==='sea'?at&&c.sea>0:false;
 return{p:1+.02*g.lv+streak(g)+(on?(.06+.02*g.lv)*(t==='sea'?1.8:1):0),l:t==='supply'?.95-.01*g.lv:1}}
const genFor=(n,src,id)=>id===undefined||id===null?null:gens(n).find(g=>g.id===id&&ready(g)&&src.some(s=>s[0]===g.at&&s[1]>0))||null;
const top=(L,c,at)=>{const v=new Map(L.map(g=>{const m=genMod(g,c,at),e=PS.eff(g,{...c,at,dirs:1,k:g.k||0,lv:g.lv});return[g,m.p*(1+e.power)/(m.l*(1-e.loss))]}));return L.sort((a,b)=>v.get(b)-v.get(a))[0]||null};
// 守りは、その地域にいる将軍のうち一番向いた1人が自動で率いる
const guardOf=t=>top(genAt(t).filter(g=>g.h<=S.t&&!g.tn),ctxOf(t,0),false);
const genBest=(n,L,t)=>{const g=top(gens(n).filter(g=>ready(g)&&L.includes(g.at)),ctxOf(t,L.every(i=>crosses(i,t))?1:0),true);return g?g.id:undefined};
// 将軍が倒れる確率。負けて損害が大きいほど高い。genHurt:負傷 genRisk:戦死(負傷の6分の1)
const genHurt=(win,loss)=>win?.02+.14*clamp(loss,0,1):.06+.34*clamp(loss,0,1),genRisk=(win,loss)=>genHurt(win,loss)/6;
// e:パッシブスキルの効果
function fate(g,n,t,win,loss,real,duel,e=PS.NONE){const r={id:g.id,nm:gname(g),c:g.c,x:g.x,tr:g.tr,st:'ok',up:0,win,k0:g.k||0,k:0},q=(real?1:.4)*(1-e.safe),p=genRisk(win,loss)*q,z=rnd();g.b++;if(win)g.w++;r.k=g.k=!win?Math.floor(r.k0*e.streak):r.k0+(real?1:0); // 小さすぎる戦いの勝ちは連勝に数えない
 if(z<p){r.st='dead';r.lv=g.lv;S.G[n]=gens(n).filter(q=>q!==g);if(n===S.me){S.gd.push({nm:r.nm,c:g.c,x:g.x,tr:g.tr,lv:g.lv,b:g.b,w:g.w,t:S.t,i:t});log(`将軍${r.nm}が${M[t].n}の戦いで戦死した`,1,[n])}return r}
 if(z<p+genHurt(win,loss)*q){r.st='hurt';g.h=S.t+Math.max(1,GHURT-e.heal)}
 if(real){g.xp=Math.round((g.xp+((win?3:1)+(duel?1:0))*(1+e.exp))*100)/100;while(g.lv<LVX.length&&g.xp>=LVX[g.lv]){g.lv++;r.up=1}}r.lv=g.lv;return r}
/* 捕虜 */
// 自国が関わる大きな戦いでは、勝った側が、負けた側を率いた将軍を捕らえることがある。確率は[勝っただけ,占領もした]
// S.jl=[{by:捕らえた国,o:もとの国,g:将軍,i:捕らえた地域,t:月}]。自国が捕らえると S.ev にも入り、どうするかを聞く
const CATCH=[.1,.2],FREE=[15,4],KILL=[-25,8,-3]; // FREE:解放、KILL:処刑で変わる、相手国の[友好度,戦争疲労度](,ほかの国の友好度)
const jail=n=>S.jl.filter(p=>p.by===n),lost=n=>S.jl.filter(p=>p.o===n),prisoner=id=>S.jl.find(p=>p.g.id===id);
// 将軍枠を使っている人数。自国は、敵の捕虜になっている将軍の分も空けておく
const used=n=>gens(n).length+(n===S.me?lost(n).length:0);
// 捕らえられる側の逃げる効果と、捕らえる側の効果を入れた確率
const nabP=(p,own,foe)=>Math.min(.9,p*(1-own.slip)+foe.snare);
function nab(g,r,o,n,t,p){if(!g||r.st==='dead'||rnd()>=p)return;S.G[o]=gens(o).filter(q=>q!==g);r.st='caught';S.jl.push({by:n,o,g,i:t,t:S.t});
 if(n===S.me)S.ev.push({ty:'cap',g:g.id});log(n===S.me?`${M[t].n}の戦いで${nm(o)}の将軍${gname(g)}を捕らえた`:`将軍${gname(g)}が${M[t].n}の戦いで${nm(n)}に捕らえられた`,1,[n,o])}
const unjail=p=>{S.jl=S.jl.filter(q=>q!==p);S.ev=S.ev.filter(e=>e.ty!=='cap'||e.g!==p.g.id)};
const post=(n,g,i)=>{const at=S.R[i].o===n?i:near1(n,i);if(at<0)return false;S.G[n].push(Object.assign(g,{at,to:-1,t:0,f:S.t,k:0}));return true};
// もとの国へ帰す。国がもうないか、将軍枠がいっぱいなら軍を去る
function goHome(p){unjail(p);return!!S.N[p.o].al&&(p.o===S.me||gens(p.o).length<slots(p.o))&&post(p.o,p.g,S.N[p.o].cap)}
// 講和や国の滅亡で、f に当てはまる捕虜を帰す
function freeAll(f,why){for(const p of S.jl.filter(f)){goHome(p);log(`${why}、捕虜の将軍${gname(p.g)}が${nm(p.o)}へ帰った`,p.o===S.me?1:0,[p.o,p.by])}}
const mood=(o,[r,w])=>{addRel(S.me,o,r);const x=S.N[o],v=x.we;x.we=clamp(v+w,0,100);if(x.wx)x.wx.md=(x.wx.md||0)+x.we-v};
const held=id=>{const p=prisoner(id);return p&&p.by===S.me?p:null};
function enlist(id,drop){const n=S.me,p=held(id);if(!p)return null;if(used(n)>=slots(n)&&!retire(n,drop))return null;unjail(p);post(n,p.g,p.i);for(const id of PS.own(p.g))PS.mark(n,id);log(`${nm(p.o)}の将軍だった${gname(p.g)}を登用した`,0,[n]);return p.g}
function release(id){const p=held(id);if(!p)return false;if(S.N[p.o].al)mood(p.o,FREE);goHome(p);log(`捕らえていた将軍${gname(p.g)}を解放した`,0,[S.me,p.o]);return true}
function execute(id){const p=held(id);if(!p)return false;unjail(p);if(S.N[p.o].al)mood(p.o,KILL);for(const n of alive())if(n!==p.o)addRel(S.me,n,KILL[2]);log(`捕らえていた${nm(p.o)}の将軍${gname(p.g)}を処刑した`,1,[S.me,p.o]);return true}
// 将軍の値打ち(資金に直した額)。捕虜を返す金額のめやす
const worth=g=>400+400*g.lv;
// 捕虜を返す金額の交渉。金額は相手国が持ちかけ、月ごとに変わる。s:1なら敵将を返して受け取る、-1なら自国の将軍のために払う
// p.d={t:月,s,f:相手がいま示している額,x:相手が折れる限度(画面には出さない),far:見込みが0になる額,lo,hi:選べる範囲,k:断られた回数,no:打ち切られたか}
const fund=n=>S.N[n].mo;
function pay(n,c){S.N[n].mo-=Math.min(S.N[n].mo,c)}
const TALKS=3,r10=v=>Math.round(v/10)*10;
function deal(id){const p=prisoner(id);if(!p||p.by!==S.me&&p.o!==S.me)return null;const s=p.by===S.me?1:-1,o=s>0?p.o:p.by,mo=s>0?fund(o):0;if(!S.N[o].al)return null;let d=p.d;
 if(d&&d.t===S.t&&(d.no||s<0||d.hi<=mo))return d;
 // 将軍の少ない国ほど、高い額を出してでも取り戻したがる
 let f=worth(p.g)*(s>0?(.6+.8*rnd())*(gens(o).length<2?1.3:1):.8+rnd());if(s>0)f=Math.min(f,mo*.6);f=r10(f);if(f<100)return null;
 const far=s>0?Math.min(r10(f*1.8),Math.floor(mo*.09)*10):r10(f*.5);
 return p.d={t:S.t,s,f,x:f+(far-f)*rnd(),far,lo:s>0?10:far,hi:s>0?far:f,k:0,no:false}}
// 相手国が c に応じる見込み(%)
const dealP=(d,c)=>d.s*(c-d.f)<=0?100:Math.floor(clamp((d.far-c)/(d.far-d.f),0,1)*100);
// c で返す(返してもらう)よう求める。断られると相手が額を歩み寄り、TALKS 回断られるとその月は打ち切り
function haggle(id,c){const d=deal(id),p=prisoner(id),n=S.me;if(!d||d.no||!(c>=d.lo&&c<=d.hi)||d.s<0&&S.N[n].mo<c)return null;const o=d.s>0?p.o:p.by;
 if(d.s*(c-d.x)>0&&d.s*(c-d.f)>0){d.far=c;d.f=r10(d.f+(d.x-d.f)*(.2+.5*rnd()));if(++d.k>=TALKS)d.no=true;return{ok:false,f:d.f,no:d.no}}
 if(d.s>0)pay(o,c);else S.N[o].mo+=c;S.N[n].mo+=d.s*c;goHome(p);log(d.s>0?`将軍${gname(p.g)}を${nm(o)}へ返し、資金${fmt(c)}を受け取った`:`${nm(o)}に資金${fmt(c)}を払い、将軍${gname(p.g)}を取り戻した`,0,[n,o]);return{ok:true}}
// 月の終わりに、相手国から捕虜の返還を持ちかけてくることがある
function dealStep(){const L=S.jl.filter(p=>p.by===S.me||p.o===S.me);if(!L.length||rnd()>=.3)return;const p=L[Math.floor(rnd()*L.length)];if(p.t<S.t-1&&deal(p.g.id))S.of.push({f:p.by===S.me?p.o:p.by,ty:'deal',g:p.g.id})}
// 捕虜どうしの交換。id:捕らえている敵将 mine:同じ国の捕虜になっている自国の将軍
const swaps=id=>{const p=held(id);return p?lost(S.me).filter(q=>q.by===p.o):[]};
function swap(id,mine){const p=held(id),q=prisoner(mine);if(!p||!q||q.o!==S.me||q.by!==p.o)return false;goHome(p);goHome(q);log(`${nm(p.o)}と捕虜を交換し、将軍${gname(q.g)}が帰ってきた`,0,[S.me,p.o]);return true}
const near1=(n,i)=>{let b=-1,d=1e9;for(const j of regs(n)){const q=dist(i,j);if(q<d){d=q;b=j}}return b};
// 失った地域にいた将軍は、一番近い自国の地域へ逃れる
function evac(n,i){for(const g of gens(n))if(g.at===i&&S.R[i].o!==n)g.at=near1(n,i);S.G[n]=gens(n).filter(g=>g.at>=0||g.to>=0)}
function genMove(n,id,j){const g=gens(n).find(g=>g.id===id);if(!g||g.at<0||g.tn||g.f===S.t||g.at===j||!enter(n,j))return 0;const k=turns(g.at,j,n);if(k>1){g.at=-1;g.to=j;g.t=S.t+k}else{g.at=j;g.f=S.t}return k}
function genArrive(){for(const n of CODES)for(const g of gens(n)){if(g.at<0&&g.t<=S.t){g.at=enter(n,g.to)?g.to:near1(n,g.to);g.to=-1;if(n===S.me)log(`将軍${gname(g)}が${M[g.at].n}に着いた`,0,[n])}if(n===S.me&&g.h===S.t&&g.h)log(`将軍${gname(g)}の傷が癒え、復帰した`,1,[n])}}
// 兵からの発掘。戦いを重ねるほど見つかりやすい
const pickX=n=>{const u=S.gu[n]||[],L=[];for(let x=3;x<genCap(n);x++)if(!u.includes(x))L.push(x);return L.length?L[Math.floor(rnd()*L.length)]:-1};
const pickT=n=>{const L=Object.keys(TRAIT);return L[Math.floor(rnd()*L.length)]};
function recruit(n,i){const x=pickX(n);if(x<0)return null;const g=newGen(n,x,pickT(n),i);S.G[n].push(g);return g}
function scout(n,t,win,ps=0){const x=S.N[n],me=n===S.me;if(S.t<(x.gm||0)||(me?S.ev.length:gens(n).length>=slots(n)))return false;x.gq=(x.gq||0)+1;
 if(rnd()>=(.08+.05*x.gq+(gens(n).some(g=>g.tr==='people'&&!g.tn)?.1:0)+ps)*(used(n)>=slots(n)?.35:1))return false;const a=pickX(n);if(a<0)return false;x.gq=0;x.gm=S.t+3;
 const at=S.R[t].o===n?t:near1(n,t);if(!me){const g=newGen(n,a,pickT(n),at);g.f=S.t;S.G[n].push(g);return true}
 const c=[{x:a,tr:pickT(n)}];for(let k=0;k<20&&c.length<2;k++){const b=pickX(n),q=pickT(n);if(b!==a&&q!==c[0].tr&&(k>14||genName(n,b).split('・')[0]!==genName(n,a).split('・')[0]))c.push({x:b,tr:q})}
 S.ev.push({ty:'find',i:t,win,k:Math.floor(rnd()*3),c});return true}
// 発掘の答え。k:選んだ候補(-1は見送り)。捕らえた敵将なら、0で登用、-1で捕虜のまま留める drop:枠がいっぱいのとき退役させる将軍
function retire(n,id){const d=gens(n).find(g=>g.id===id);if(!d)return false;S.G[n]=gens(n).filter(g=>g!==d);log(`将軍${gname(d)}が退役した`,0,[n]);return true}
function hire(k,drop){const e=S.ev[0],n=S.me;if(!e)return null;if(k<0){S.ev.shift();return null}if(e.ty==='cap')return enlist(e.g,drop);const c=e.c[k];if(!c)return null;
 if(used(n)>=slots(n)&&!retire(n,drop))return null;
 S.ev.shift();const at=S.R[e.i].o===n?e.i:near1(n,e.i);const g=newGen(n,c.x,c.tr,at);S.G[n].push(g);log(`${M[e.i].n}の戦いで見いだされた${gname(g)}が将軍になった`,0,[n]);return g}

/* ---- 強国への包囲網 ---- */
// S.co={h:相手の強国,m:[加盟国],st:0警戒/1結成,t:その段階になった月,w:開戦したか,d:宣戦布告したあと、開戦する月}
const TOTAL=M.reduce((a,r)=>a+r.v,0),CMAX=8,worldV=()=>Math.max(TOTAL,alive().reduce((a,n)=>a+S.N[n].v,0)); // worldV は、開発で伸びた分も含む今の世界の経済力
// 影響力:属国を含む国力(軍の強さと経済力)が、いまの世界の国力の合計に占める割合。包囲網の相手はこれで決まる。各国が合わせて測るので、推定ではなく本当の値を使う
const withVs=(n,f)=>[n,...vassals(n)].reduce((a,v)=>a+f(v),0);
const infl=n=>withVs(n,pwr)/alive().reduce((a,v)=>a+pwr(v),0),ecoShare=n=>withVs(n,v=>S.N[v].v)/worldV(),coalLim=()=>[.3,.25,.2][S.dif];
// 脅威:影響力が、警戒される基準の何倍か。高いほど、参加する国の数の目安(coalWant)も、毎月加わる国の数(coalPace)も増える。友好度は関係ない
const menace=h=>infl(h)/coalLim(),coalWant=h=>Math.round(CMAX+Math.max(0,menace(h)-1)*32),coalPace=h=>.5+Math.max(0,menace(h)-1)*4;
const coalOk=z=>{const c=S.co;return S.N[z].al&&z!==c.h&&!S.N[z].vs&&!nap(z,c.h)&&!ally(z,c.h)&&!sameBloc(z,c.h)&&!sameSide(z,c.h)&&!barred(z,c.h)&&!vassalOf(c.h,z)};
function coalEnd(x){const c=S.co;S.co=null;S.cx=S.t+18;if(c&&c.st)log(x||`${nm(c.h)}への包囲網は解散した`,1,[c.h,...c.m])}
function coalLeave(n){const c=S.co;if(!c||!c.m.includes(n))return false;c.m=c.m.filter(m=>m!==n);for(const m of c.m)addRel(n,m,-15);log(`${nm(n)}が包囲網を抜けた`,1,[n]);return true}
// n が結成ずみの包囲網に加われない理由。加われるなら空。誘いと違い、申し出るときは国の数の上限を見ない
const coalNo=n=>{const c=S.co;if(!c||!c.st)return'包囲網がない';const h=c.h,e=c.m.find(m=>war(m,n));return n===h?'包囲網の相手':c.m.includes(n)?'参加済み':S.N[n].vs?'属国は加われない':ally(n,h)?`${nm(h)}との同盟を先に解消`:sameBloc(n,h)?`${nm(h)}と同じ陣営`:sameSide(n,h)?`大戦で${nm(h)}と同じ側`:barred(n,h)?QUIT:nap(n,h)?`${nm(h)}との条約があと${S.nap[K(n,h)]-S.t}か月`:e?`参加国の${nm(e)}と交戦中`:''};
// 開戦したあとなら、加わった国と属国は、相手と相手の属国との戦争に入る。自国がすでに包囲網と戦っているときは、加わる国が出るたびに新聞を出さず、月の報告だけで知らせる
function coalJoin(...L){L=L.filter(n=>!coalNo(n));if(!L.length)return false;const c=S.co,h=c.h,old=camp(h).includes(S.me)&&c.m.some(m=>war(m,S.me));c.m.push(...L);log(`${L.slice(0,4).map(nm).join('、')}${L.length>4?`など${L.length}か国`:''}が${nm(h)}への包囲網に${c.w?'加わり、参戦した':'加わった'}`,1,[...L,h]);if(c.w)cued(old?{mute:1}:{co:1,to:h},()=>{for(const n of L)for(const a of[n,...vassals(n)])for(const b of[h,...vassals(h)])if(!friend(a,b))setWar(a,b)});return true}
function coalStep(){if(S.co&&!S.N[S.co.h].al)coalEnd();
 if(!S.co){if(S.t<(S.cx||0))return;let h=null,b=coalLim();for(const n of alive())if(!S.N[n].vs){const v=infl(n);if(v>=b){b=v;h=n}}
  if(h){S.co={h,m:[],st:0,t:S.t,w:0};log(`${nm(h)}の国力が世界の${Math.round(b*100)}%に達し、各国が警戒を強めている。包囲網が結ばれる恐れがある`,1,[h])}return}
 const c=S.co,h=c.h,v=infl(h),pw=()=>c.m.reduce((a,m)=>a+pwr(m),0),hp=()=>est(c.m,h);if(v<coalLim()-.03)return coalEnd();
 // 加わりそうな国:相手と同盟や条約がなく、すでに加わった国と戦っていない。相手に近い国と強い国から順に
 const cand=()=>{const by=new Set(regs(h).flatMap(nb).map(i=>S.R[i].o));return alive().filter(z=>z!==S.me&&coalOk(z)&&!c.m.includes(z)&&!c.m.some(m=>war(m,z))).sort((a,b)=>pwr(b)*(by.has(b)?2:1)-pwr(a)*(by.has(a)?2:1))};
 if(!c.st){if(S.t-c.t<3)return;for(;c.m.length<CMAX&&(c.m.length<3||pw()<hp()*1.2);){const z=cand()[0];if(!z)break;c.m.push(z)}
  if(c.m.length<2){c.m=[];c.t=S.t;return}c.st=1;c.t=S.t;tension(6);log(`${c.m.map(nm).join('、')}が、${nm(h)}に対抗する包囲網を結んだ`,1,[h,...c.m]);
  if(S.me!==h&&coalOk(S.me)&&!c.m.some(m=>war(m,S.me)))S.of.push({f:c.m[0],ty:'coal',e:h});return}
 for(const z of[...c.m])if(!coalOk(z)){c.m=c.m.filter(m=>m!==z);log(`${nm(z)}が${nm(h)}への包囲網から抜けた`,1,[z,h])}
 if(c.m.length<2)return coalEnd();
 // 脅威が続くかぎり、開戦の前も後も加わる国が増えていく
 const gap=coalWant(h)-c.m.length;if(gap>0){const p=coalPace(h),k=Math.min(gap,Math.floor(p)+(rnd()<p%1?1:0)),L=[];for(const z of k?cand():[]){if(L.length>=k)break;if(!L.some(m=>war(m,z)))L.push(z)}coalJoin(...L)}
 if(!c.w){if(!c.d){if(S.t-c.t>=4&&pw()>hp()*.8&&rnd()<.3){c.d=S.t+PREP.k;log(`包囲網が${nm(h)}に宣戦布告した`,1,[h,...c.m]);if([h,...c.m].includes(S.me))log(`包囲網と${nm(h)}は${PREP.k}か月の準備期間に入った`,1,[h,...c.m])}}
  else if(S.t>=c.d){c.w=1;tension(8);log(`包囲網と${nm(h)}の戦争が始まった`,1,[h,...c.m]);const V=[h,...vassals(h)];cued({co:1,to:h},()=>{for(const z of c.m)for(const a of[z,...vassals(z)])for(const b of V)setWar(a,b)});
   for(const al of backers(h))if(!c.m.includes(al)&&!c.m.some(m=>barred(al,m))){if(al===S.me)S.of.push({f:h,ty:'join',e:c.m[0]});else if(rnd()*100<40+rel(al,h)*.4&&!friend(al,c.m[0])){for(const z of c.m)if(!friend(al,z))setWar(al,z);log(`${nm(al)}が${nm(h)}側で参戦した`,1,[al,h])}}}}
 else if(!c.m.some(m=>war(m,h)))coalEnd()}

/* ---- 陣営 ---- */
// 同盟が育ってできる、名前と盟主を持つ国の集まり。同じ陣営の国どうしは味方になり、1国が攻められると全員に参戦を求める
// S.bl=[{id,n:名前,h:盟主,m:[加盟国。盟主も含む],t:結成した月,s:亀裂(0〜100),c:色の番号,iv:自国を最後に誘った月}] 属国は加盟国にならず、宗主国の陣営に従う
// S.bh={'id|id':陣営どうしの対立(0〜100)} S.bw={'id|id':大戦の始まった月} S.bk:次の id
const BLOC={min:2,max:10,ai:3,cap:5,t0:10,hot:65,crack:70,war:35},BSUF=['条約機構','共同防衛機構','協約','安全保障連盟'],
 BCITY={POL:'ビスワ',CAN:'オタワ',AUS:'キャンベラ',PAK:'イスラマバード',USA:'ポトマック'},BREAL=['ブリュッセル条約機構','バグダード条約機構']; // 実在した機構と同じ名前は使わない
const blocId=id=>S.bl.find(b=>b.id===id),member=n=>S.bl.find(b=>b.m.includes(n)),BK=(a,b)=>a.id<b.id?a.id+'|'+b.id:b.id+'|'+a.id;
const mates=n=>{const b=member(n);return b?b.m.filter(m=>m!==n):[]},backers=n=>[...new Set([...allies(n),...mates(n)])]; // backers:攻められたとき味方につく国
const heat=(a,b)=>S.bh[BK(a,b)]||0,addHeat=(a,b,d)=>{S.bh[BK(a,b)]=clamp(heat(a,b)+d,0,100)},bigWar=(a,b)=>!!a&&!!b&&a!==b&&BK(a,b) in S.bw,bigPair=(m,n)=>{const x=sideOf(m),y=sideOf(n);return bigWar(x,y)?BK(x,y):null},inBigWar=b=>S.bl.some(x=>bigWar(b,x));
const strain=(b,d)=>{b.s=clamp(b.s+d,0,100)},bpow=(b,V)=>b.m.reduce((a,m)=>a+(V?est(V,m):pwr(m)),0),chief=L=>L.slice().sort((a,b)=>pwr(b)-pwr(a))[0];
const blocNames=h=>{const c=BCITY[h]||(S.N[h].cap>=0?M[S.N[h].cap].n.replace(/(都|特別市|市|州|県|首都圏|連邦直轄区|首都特別地域)$/,''):nm(h));return BSUF.map(x=>c+x).filter(x=>!BREAL.includes(x)&&!S.bl.some(b=>b.n===x))};
// 国どうしの結びつきの強さ。友好度に、共通の敵・同盟・首都の近さを足す
function bond(a,b){const E=enemies(a),d=dist(S.N[a].cap,S.N[b].cap);return rel(a,b)+(ally(a,b)?35:0)+25*Math.min(2,E.filter(e=>war(b,e)).length)+(d<2500?14:d<5000?6:d>9000?-12:0)}
// 陣営に入れる国か。大戦中の陣営には、終わるまで入れない
const blocOk=(z,b)=>S.N[z].al&&!S.N[z].vs&&S.bj[z]===undefined&&!b.m.includes(z)&&!b.m.some(m=>war(m,z))&&b.m.length<BLOC.max&&!inBigWar(b)&&!(S.co&&S.co.st&&(S.co.h===z&&S.co.m.some(m=>b.m.includes(m))||S.co.m.includes(z)&&b.m.includes(S.co.h)));
// 国 z が陣営 b に引かれる強さ。ほかの陣営の国と隣り合い、仲が悪いほど、守ってもらおうとして引かれる
function pull(z,b){const o=b.m.filter(m=>m!==z&&m!==b.h),avg=o.length?o.reduce((a,m)=>a+bond(z,m),0)/o.length:bond(z,b.h),by=new Set(regs(z).flatMap(nb).map(i=>S.R[i].o));
 const fear=[...by].some(n=>{const q=member(n);return q&&q!==b&&rel(n,z)<10&&pwr(n)>pwr(z)});return bond(z,b.h)*.6+avg*.4+(fear?10:0)-Math.max(0,b.m.length-5)*3-b.s*.15}
function blocJoin(b,z){const lose=allies(z).filter(a=>member(a)&&member(a)!==b);for(const a of lose)delete S.al[K(a,z)];forget();for(const m of b.m)addRel(m,z,8);b.m.push(z);
 for(const x of S.bl)if(x!==b)addHeat(b,x,3);if(lose.includes(S.me)||z===S.me&&lose.length)log(`${nm(z)}が${b.n}に加わったため、${lose.map(nm).join('、')}との同盟は解消された`,1,[z,...lose])}
function blocNew(h,m,n){const b={id:S.bk=(S.bk||0)+1,n:n||blocNames(h)[Math.min(blocNames(h).length-1,Math.floor(rnd()*3))]||nm(h)+'連盟',h,m:[h],t:S.t,s:10,c:[0,1,2,3,4].find(c=>!S.bl.some(b=>b.c===c))??0,iv:-99};S.bl.push(b);for(const z of m)blocJoin(b,z);tension(2);return b}
const truce=(a,b)=>{if(!war(a,b)&&!nap(a,b))S.nap[K(a,b)]=S.t+3};
function blocDrop(b){sidePass(b);S.bl=S.bl.filter(x=>x!==b);for(const T of[S.bh,S.bw,S.bd])for(const k in T)if(k.split('|').includes(''+b.id))delete T[k];S.of=S.of.filter(o=>o.ty!=='bloc'||o.b!==b.id)}
// 解散。why は記録に出す文。友好国どうしでなくなった国の間には、3か月の不可侵が残る
function blocEnd(b,why){blocDrop(b);for(const a of b.m)for(const c of b.m)if(a<c)truce(a,c);tension(1);log(why,1,b.m)}
// 加盟国 n が抜ける。盟主が抜けると一番強い国が継ぎ、1国だけになると消える。quiet:滅亡や属国化で抜ける
function blocOut(n,why,quiet){const b=member(n);if(!b)return null;b.m=b.m.filter(m=>m!==n);if(!quiet)for(const m of b.m){addRel(n,m,-12);truce(n,m)}if(why)log(why,1,[n,...b.m]);if(b.m.length<BLOC.min)sideFill(b);
 if(b.m.length<BLOC.min){blocDrop(b);log(`${b.n}は加盟国が足りなくなり、消滅した`,1,[n,...b.m])}else if(b.h===n){b.h=chief(b.m);strain(b,8);log(`${nm(b.h)}が${b.n}の盟主を継いだ`,b.m.includes(S.me)?1:0,b.m)}return b}
/* 仲違い */
const QUAR=['軍事費の負担','貿易の条件','国境の線引き','作戦の方針','会議の議席'];
// 仲違いの種。国境の線引きでもめるのは、陸で接している国どうしだけ
const sore=(a,b)=>{const L=QUAR.filter(x=>x!=='国境の線引き'||(borders(a).get(b)||{}).l);return L[Math.floor(rnd()*L.length)]};
// いま亀裂を広げている(縮めている)理由。[毎月の変化,文]
function cracks(b){const L=[],n=b.m.length;let r=0,c=0;for(const x of b.m)for(const y of b.m)if(x<y){r+=rel(x,y);c++}r/=c;
 const foe=S.bl.some(x=>x!==b&&heat(b,x)>=25),we=b.m.reduce((a,m)=>a+S.N[m].we,0)/n,O=b.m.filter(m=>m!==b.h).sort((x,y)=>pwr(y)-pwr(x))[0];
 if(r<30)L.push([clamp((30-r)/25,.1,1.6),'加盟国どうしの友好度が低い']);else L.push([-clamp((r-30)/25,.1,1.2),'加盟国どうしの仲がよい']);
 if(foe)L.push([-.4,'対立する陣営がある']);else L.push([.6,'共通の相手がいない']);
 if(inBigWar(b))L.push(we>35?[1.2,'長い大戦に疲れている']:[-1,'大戦で結束している']);
 if(pwr(O)>pwr(b.h)*.8)L.push([.6,`${nm(O)}が盟主の座をねらっている`]);
 if(n>5)L.push([(n-5)*.15,'加盟国が多く、まとまりにくい']);return L}
function quarrel(b){let p=null,v=1e9;for(const x of b.m)for(const y of b.m)if(x<y){const r=rel(x,y)+rnd()*25;if(r<v){v=r;p=[x,y]}}addRel(...p,-14-Math.floor(rnd()*10));strain(b,7);
 const top=p.includes(b.h)&&pwr(p.find(x=>x!==b.h))>pwr(b.h)*.8;log(`${b.n}の${nm(p[0])}と${nm(p[1])}が、${top?'盟主の座':sore(...p)}をめぐって仲違いした`,b.m.includes(S.me)?1:0,[...p,...b.m.filter(m=>m===S.me)])}
// 亀裂が限界に達したとき。割れて別の陣営になるか、1国が抜けるか、解散する
function rupture(b){const L=b.m.filter(m=>m!==b.h&&m!==S.me).sort((x,y)=>rel(x,b.h)-rel(y,b.h)),q=L[0];if(!q)return blocEnd(b,`${b.n}は仲違いの末に解散した`);
 const w=L.slice(1).filter(m=>rel(m,q)>rel(m,b.h)),rest=b.m.length-1-w.length,z=rnd();
 if(w.length&&rest>=2&&S.bl.length<BLOC.cap&&z<.6){const R=[q,...w];b.m=b.m.filter(m=>!R.includes(m));for(const x of R){delete S.al[K(x,b.h)];forget();for(const y of b.m){addRel(x,y,-15);truce(x,y)}}const h=chief(R),c=blocNew(h,R.filter(m=>m!==h));b.s=30;addHeat(b,c,25);
  return log(`${b.n}が分裂し、${R.map(nm).join('、')}が${c.n}を結成した`,1,[...R,...b.m])}
 if(b.m.length>3&&z<.55){delete S.al[K(q,b.h)];forget();addRel(q,b.h,-10);strain(b,-30);return void blocOut(q,`${nm(q)}が${nm(b.h)}と仲違いし、${b.n}を脱退した`)}
 delete S.al[K(q,b.h)];forget();addRel(q,b.h,-20);for(const x of b.m)for(const y of b.m)if(x<y)addRel(x,y,-6);blocEnd(b,`${b.n}は、${nm(b.h)}と${nm(q)}の仲違いで解散した`)}
/* 毎月の動き */
function blocStep(){for(const b of S.bl.slice()){for(const m of b.m.slice())if(!S.N[m].al||S.N[m].vs)blocOut(m,'',true)}
 blocFound();for(const b of S.bl.slice())if(S.bl.includes(b))blocLife(b);
 for(let i=0;i<S.bl.length;i++)for(let j=i+1;j<S.bl.length;j++)rivalry(S.bl[i],S.bl[j]);
 for(const k of Object.keys(S.bw))wwStep(k);sideTrim();formStep()}
// 他国どうしの結成。国力の大きい国が、結びつきの強い国を集める。陣営が1つできると、対抗する陣営ができやすい
function blocFound(){if(S.t<BLOC.t0||S.bl.length>=BLOC.ai||rnd()>=.05+S.ten/1500+(S.bl.length===1?.06:0))return;const need=24-Math.min(14,(S.t-BLOC.t0)/3); // 平和が続くほど、ゆるい結びつきでも集まる

 const free=alive().filter(n=>n!==S.me&&!S.N[n].vs&&!member(n)&&S.bj[n]===undefined&&!(S.co&&S.co.st&&S.co.h===n)),H=free.slice().sort((a,b)=>pwr(b)-pwr(a)).slice(0,20).map(h=>[h,free.filter(z=>z!==h&&!war(z,h)&&pwr(z)<=pwr(h)&&bond(z,h)>=need).sort((x,y)=>bond(y,h)-bond(x,h)).slice(0,3)]).filter(x=>x[1].length>=2);
 if(!H.length)return;const k=Math.floor(rnd()**1.5*H.length),[h,L]=H[k],m=L.filter((z,i)=>!L.slice(0,i).some(y=>war(y,z)));if(m.length<2)return;const b=blocNew(h,m);log(`${b.m.map(nm).join('、')}が、${nm(h)}を盟主とする${b.n}を結成した`,1,b.m)}
// 自国が盟主なら、ほかの国が強くなっても座は奪われないが、亀裂は広がる(cracks)
function blocLife(b){strain(b,cracks(b).reduce((a,c)=>a+c[0],0)*.75+rnd()*.8-.3);const top=chief(b.m);if(b.h!==S.me&&pwr(top)>pwr(b.h)*1.4){b.h=top;strain(b,10);log(`${nm(top)}が${b.n}の新しい盟主になった`,b.m.includes(S.me)?1:0,b.m)}
 if(rnd()<.3){const x=b.m[Math.floor(rnd()*b.m.length)],y=b.m[Math.floor(rnd()*b.m.length)];if(x!==y&&rel(x,y)<60)addRel(x,y,b.s<50?3:-3)}
 const s0=b.s;if(rnd()<.03+b.s/1200)quarrel(b);if(b.s>=50&&s0<50&&b.m.includes(S.me))log(`${b.n}の亀裂が深まっている。このままでは分裂や解散の恐れがある`,1,[S.me]);
 if(b.s>=BLOC.crack&&!bound(b)&&rnd()<.04+(b.s-BLOC.crack)/200)return rupture(b);
 if(b.h!==S.me&&!inBigWar(b)&&rnd()<.16)enroll(b)}
// 加盟国を増やす。ほかの陣営も同じ国をねらっていると、取り合いになって対立が深まる
function enroll(b){const c=alive().filter(z=>!member(z)&&blocOk(z,b)).map(z=>[z,pull(z,b)+rnd()*8]).filter(x=>x[1]>=(x[0]===S.me?14:20)).sort((x,y)=>y[1]-x[1])[0];if(!c)return;const z=c[0];
 if(z===S.me){if(S.t-b.iv>=9&&!S.of.some(o=>o.ty==='bloc')){b.iv=S.t;S.of.push({f:b.h,ty:'bloc',b:b.id})}return}
 const o=S.bl.filter(x=>x!==b&&blocOk(z,x)).map(x=>[x,pull(z,x)+rnd()*12]).sort((x,y)=>y[1]-x[1])[0];let w=b;
 if(o&&o[1]>8){addHeat(b,o[0],8);tension(.3);if(o[1]>c[1]&&o[0].h!==S.me)w=o[0];const l=w===b?o[0]:b;addRel(z,l.h,-8);addRel(b.h,o[0].h,-5);blocJoin(w,z);log(`${b.n}と${o[0].n}が${nm(z)}を取り合い、${nm(z)}は${w.n}に加わった`,1,[z,...new Set([...b.m,...o[0].m])])}
 else{blocJoin(b,z);log(`${nm(z)}が${b.n}に加わった`,1,[z,...b.m])}}
// 陣営どうしの対立。高まると大戦になる。a と b の大戦は、両方の陣営の投票で講和が認められると終わる
function rivalry(a,b){const k=BK(a,b),r=rel(a.h,b.h),on=sideN(a).some(x=>sideN(b).some(y=>war(x,y)));if(sameSide(a.h,b.h))return;
 if(k in S.bw){if(!on)return void delete S.bw[k];if(a.h===S.me||b.h===S.me||S.t-S.bw[k]<WW.end||S.ww&&S.ww.k===k&&(S.t-S.ww.t<WW.min||wwHold(a.h,b.h)))return;const F=S.ww&&S.ww.k===k?wwLost():-1,we=X=>X.m.reduce((s,m)=>s+S.N[m].we,0)/X.m.length,lost=X=>X.m.reduce((s,m)=>s+surrenderParts(m).lost,0)/X.m.length;
  if(rnd()<(F>=0||S.ww&&S.ww.k===k&&wwStill()?WW.over:.03+(we(a)+we(b))/900+Math.max(lost(a),lost(b))*.2)){const w=F>=0?[b,a][F===(a.id<b.id?0:1)?0:1]:lost(a)<=lost(b)?a:b,l=w===a?b:a;settleBy(w.h,l.h,askTerms(w.h,l.h,Math.min(45,talkEdge(w.h,l.h)-60)))}return}
 const near=a.m.some(x=>regs(x).some(i=>nb(i).some(j=>b.m.includes(S.R[j].o))));addHeat(a,b,(near?.7:.2)+(r<0?.6:r>30?-.8:0)+S.ten/120+(on?1:0)-.3);if(rnd()<.3)addRel(a.h,b.h,-2);
 if(S.t<(S.wz||0)||heat(a,b)<BLOC.hot||rnd()>=.05)return;const[x,y]=bpow(a)>bpow(b)?[a,b]:[b,a],s=x.h===S.me?y:x,d=s===x?y:x;if(bpow(s)<est2(s,d)*.9||can('war',s.h,d.h)||Object.keys(S.wp).some(k=>{const[p,q]=k.split('>');return a.m.includes(p)&&b.m.includes(q)||b.m.includes(p)&&a.m.includes(q)}))return;if(rnd()<PREP.ai(s.h)/2)declare(s.h,d.h,'sneak');else proclaim(s.h,d.h)}
const est2=(s,d)=>d.m.reduce((t,m)=>t+est(s.m,m),0);
// 大戦の始まり。両方の陣営の加盟国が戦う。参戦を断った国は陣営を抜ける
// a:宣戦した陣営 b:宣戦された陣営
function bigWarOn(a,b){const k=BK(a,b);if(k in S.bw)return;S.bw[k]=S.t;S.bd[k]=b.id;S.bh[k]=60;for(const x of[a,b])strain(x,-15);tension(6);log(`${a.n}と${b.n}が大戦に突入した`,1,[...a.m,...b.m]);log(`宣戦した${a.n}の側は枢軸国、宣戦された${b.n}の側は同盟国と呼ばれる`,1,[...a.m,...b.m])}
// 盟主どうしの講和か
const chiefs=(a,b)=>{const x=member(a),y=member(b);return x&&y&&x.h===a&&y.h===b&&bigWar(x,y)?[x,y]:null};
/* 自国からの働きかけ */
const blocCost={found:b=>500,invite:z=>Math.round(200+S.N[z].v*20),mend:b=>Math.round(200+b.m.reduce((a,m)=>a+S.N[m].v,0)*8)};
const founders=n=>allies(n).filter(z=>!member(z)&&!S.N[z].vs).filter((z,i,L)=>!L.slice(0,i).some(y=>war(y,z)));
// できない理由。できるなら空の文字
function blocNo(ty,x,now){const n=S.me,N=S.N[n],b=member(n);if(N.vs)return'属国は宗主国の陣営に従う';
 if(ty==='found')return b?'すでに陣営に入っている':S.bj[n]!==undefined?'大戦に参戦している':S.bl.length>=BLOC.cap?'世界の陣営が多すぎる':founders(n).length<2?`どの陣営にも入っていない同盟国が2か国必要(いま${founders(n).length})`:N.mo<blocCost.found()?'資金が足りない':'';
 if(ty==='side'&&quitWar(n)||ty==='urge'&&quitWar(x))return QUIT;
 if(ty==='side'){if(S.bj[n]!==undefined)return'すでに参戦している';if(!inBigWar(x))return'大戦をしていない';if(b&&inBigWar(b))return'自国の陣営が大戦中';const r=SUR.rest-(S.t-N.su);if(r>0)return`降伏したので、あと${r}か月は参戦できない`;const X=sideN(x).flatMap(camp),e=X.find(m=>camp(n).some(p=>war(p,m)));return e?`この側の${nm(e)}と戦争中。講和すると加われる`:!foesL(x).length?'戦っている敵がいない':''}
 if(ty==='urge'){const w=sideOf(n),q=member(x);return!w||!inBigWar(w)?'大戦をしていない':S.N[x].vs?'属国には頼めない':S.bj[x]!==undefined||q&&inBigWar(q)?'すでに参戦している':q&&q.h!==x&&S.bj[q.h]!==w.id?`${q.n}の盟主が決める`:foeB(w).some(q=>nap(x,q.h))?'敵と不可侵条約がある':!sideOk(x,w)?'敵に味方がいるか、こちらの国と争っている':N.dn['bu'+x]?'今月は断られた':N.mo<blocCost.invite(x)?'資金が足りない':''}
 if(ty==='join')return b?'すでに陣営に入っている':S.bj[n]!==undefined?'大戦に参戦している':inBigWar(x)?'大戦中の陣営には入れない':x.m.length>=BLOC.max?'加盟国がいっぱい':!blocOk(n,x)?'加盟国と争っている':N.dn['bj'+x.id]?'今月は断られた':'';
 if(!b)return'陣営に入っていない';
 if(ty==='invite'){const q=member(x);return q===b?'同じ陣営':S.N[x].vs?'属国は誘えない':S.bj[x]!==undefined?'大戦に参戦している':inBigWar(b)?'大戦中は誘えない':b.m.length>=BLOC.max?'加盟国がいっぱい':!blocOk(x,b)?'加盟国と争っている':q&&(q.h===x||inBigWar(q))?`${q.n}から離れられない`:N.dn['bi'+x]?'今月は断られた':N.mo<blocCost.invite(x)?'資金が足りない':''}
 if(ty==='mend')return b.s<1?'亀裂はない':N.dn.bm?'今月は仲裁済み':N.mo<blocCost.mend(b)?'資金が足りない':'';
 if(ty==='war')return b.h!==n?'盟主だけが決められる':bigWar(b,x)?'大戦中':can('war',n,x.h,now?'now':undefined);
 if(ty==='end')return b.h!==n?'盟主だけが決められる':bound(b)?'世界大戦のあいだは解散できない':'';return''}
const joinP=b=>Math.round(clamp(30+pull(S.me,b)*1.1,2,95)),inviteP=z=>{const q=member(z);return Math.round(clamp(12+pull(z,member(S.me))*1.2-(q?35-q.s*.4:0),2,95))};
function blocAct(ty,x,now){const no=blocNo(ty,x,now);if(no)return{ok:false,x:no};const n=S.me,N=S.N[n],b=member(n),z=(()=>{
 if(ty==='found'){const c=founders(n);N.mo-=blocCost.found();const q=blocNew(n,c,blocNames(n).includes(x)?x:undefined);log(`${q.m.map(nm).join('、')}が、${nm(n)}を盟主とする${q.n}を結成した`,1,q.m);return{ok:true,x:`${q.n}を結成した`}}
 if(ty==='join'){if(rnd()*100>=joinP(x)){N.dn['bj'+x.id]=1;return{ok:false,x:'断られた'}}blocJoin(x,n);log(`${nm(n)}が${x.n}に加わった`,1,x.m);return{ok:true,x:`${x.n}に加わった`}}
 if(ty==='invite'){const q=member(x);N.mo-=blocCost.invite(x);if(rnd()*100>=inviteP(x)){N.dn['bi'+x]=1;if(q)addHeat(b,q,6);return{ok:false,x:'断られた'}}
  if(q){addHeat(b,q,20);addRel(n,q.h,-15);blocOut(x,`${nm(x)}が${b.n}に誘われ、${q.n}を脱退した`)}blocJoin(b,x);log(`${nm(x)}が${b.n}に加わった`,1,b.m);return{ok:true,x:`${nm(x)}が${b.n}に加わった`}}
 if(ty==='mend'){N.mo-=blocCost.mend(b);N.dn.bm=1;const d=14+Math.floor(rnd()*10);strain(b,-d);let p=null,v=1e9;for(const i of b.m)for(const j of b.m)if(i<j&&rel(i,j)<v){v=rel(i,j);p=[i,j]}addRel(...p,8);return{ok:true,x:`${nm(p[0])}と${nm(p[1])}の仲を取り持ち、亀裂が縮んだ`}}
 if(ty==='side'){let L=[];cued({ss:sideNm(x),to:foeB(x)[0].h},()=>{sideLeave(x);L=warJoin(n,x)});return{ok:L.length>0,x:L.length?`${sideNm(x)}の側で大戦に加わった`:'参戦できなかった'}}
 if(ty==='urge'){const w=sideOf(n);N.mo-=blocCost.invite(x);if(rnd()*100>=urgeP(x)){N.dn['bu'+x]=1;return{ok:false,x:'断られた'}}warJoin(x,w);return{ok:true,x:`${nm(x)}が参戦した`}}
 if(ty==='leave'){blocOut(n,`${nm(n)}が${b.n}を脱退した`);return{ok:true,x:`${b.n}を抜けた`}}
 if(ty==='end'){for(const m of b.m)addRel(n,m,-8);blocEnd(b,`${nm(n)}が${b.n}を解散した`);return{ok:true,x:`${b.n}を解散した`}}
 if(ty==='war'){const one=firstBig();if(now)declare(n,x.h,'sneak');else proclaim(n,x.h);return{ok:true,x:now?`${x.n}との${one?'戦争':'大戦'}が始まった`:`${x.n}に宣戦布告した。${PREP.k}か月後に${one?'開戦する':'大戦が始まる'}`}}})();recall();return z}

/* ---- 枢軸国と同盟国 ---- */
// 大戦では、宣戦した陣営の側を枢軸国、宣戦された陣営の側を同盟国と呼ぶ。どちらが宣戦したかわからない古い大戦では、陣営の名前のまま表示する
const SIDES=['枢軸国','同盟国'];
// 陣営 b が戦っている大戦の組。いくつもあれば、世界大戦、いちばん広がっている大戦の順に選ぶ
const warOf=b=>{const L=bigKeys().filter(k=>k.split('|').includes(''+b.id));return L[0]};
// 大戦の組を、画面に出す順に並べる。世界大戦が先で、あとは参戦した国の多い順
const bigKeys=()=>{const L=Object.keys(S.bw).map(k=>[k,k.split('|').map(i=>blocId(+i))]).filter(([,x])=>x[0]&&x[1]);return(L.length<2?L:L.map(([k,x])=>[k,x,S.ww&&S.ww.k===k?2:wwShare(...x)]).sort((x,y)=>y[2]-x[2])).map(x=>x[0])};
// 組 k で、陣営 b の側は 0:枢軸国 1:同盟国 -1:わからない
const sideAx=(b,k=warOf(b))=>k&&S.bd[k]?+(S.bd[k]===b.id):-1;
// 大戦の側の呼び名。「〜の側」と続けて使う
const sideNm=(b,k)=>SIDES[sideAx(b,k)]||b.n;
// 地図の色分け。いちばん大きな大戦 k の X:[陣営,陣営] ax:それぞれの側(sideAx) of:{国:0か1(X の何番目の側か)、2ならほかの大戦だけを戦う国}。大戦がなければ null
function sideMap(){const K=bigKeys();if(!K.length)return null;const of={},P=k=>k.split('|').map(i=>blocId(+i)),X=P(K[0]);X.forEach((b,i)=>{for(const n of sideN(b).flatMap(camp))of[n]=i});for(const k of K.slice(1))for(const n of P(k).flatMap(sideN).flatMap(camp))of[n]??=2;return{k:K[0],X,ax:X.map(b=>sideAx(b,K[0])),of}}

/* ---- 世界大戦 ---- */
// 陣営どうしの大戦には、加わっていなかった国も、縁の深い側・憎い敵の反対側について次々に参戦する。加盟国にはならず、大戦のあいだだけその側の味方になる(参戦国)
// 参戦国が増え、いま存在する国の6割以上が戦うと、世界大戦になる。盟主どうしの講和で、参戦国の戦争も終わる
// S.bj={参戦国:ついた陣営の番号}(属国は入れず、宗主国に従う) S.ww=いまの世界大戦 {k:S.bw の組,t:世界大戦になった月,t0:もとの大戦の始まった月,no:第何次か,d:そのときの世界の戦死者,a,b:{n:側の呼び名(sideNm),b:陣営の名前,h:盟主,L:加わった国},M:[a の主要国,b の主要国],f:終わらせられるようになったら1,q:[両側で奪い合った地域の数を、月ごとに新しいものが後],c:今月の数} S.wn:前の世界大戦が第何次か S.wi:自国が最後に参戦を求められた月
// n:世界大戦とみなす、存在する国のうち戦っている国の割合(属国も数える) want:参戦する気持ちの強さの下限[始まったころ,n に届くころ] add:広がるほど1か月に増える参戦の数 late:世界大戦になってからの want(残る国の多くは中立を守る) end:広がっているあいだ、講和をまとめない月数 luck:国ごとのくじの幅 ask:自国に参戦を求める間隔(同じ大戦の中。盟主や仲間の参戦に続く求めも含む) min:世界大戦が講和で終わるまでの、少なくともかかる月数 calm:終わったあと、陣営が次の大戦を始めない月数(S.wz まで) top:それぞれの側の主要国の数 over:一方の主要国がすべて降伏したあと、1か月に講和がまとまりかける割合 sway:そのとき、投票で賛成しやすくなる点 ax:[枢軸国,同盟国]の側へ参戦する気持ちに足す点 still:[戦線が止まったとみるために数える月数,そのあいだに両側で奪い合った地域の数の上限,止まったあと盟主どうしの講和に足す点]
const WW={n:.6,want:[10,-12],late:14,add:18,end:24,luck:8,ask:24,first:3,min:12,calm:30,top:3,over:.35,sway:45,ax:[-1,1],still:[12,12,30]};
const joiners=b=>Object.keys(S.bj).filter(n=>S.bj[n]===b.id),foeB=b=>S.bl.filter(x=>bigWar(b,x)),ordn=n=>'第'+('〇一二三四五六七八九十'[n]||n)+'次',wwName=()=>S.ww?ordn(S.ww.no)+'世界大戦':'';
// 陣営 b の側の国(属国を除く)。加盟国でも、別の陣営の側で参戦した国と、この大戦で降伏した国は数えない
const sideN=b=>[...b.m.filter(m=>(S.bj[m]===undefined||S.bj[m]===b.id)&&!quitWar(m)),...joiners(b).filter(n=>!b.m.includes(n))];
// b の側と実際に戦っている敵(属国も含む)。自国がまだ参戦を決めていないときや、先に講和した国は入らない
const foesL=b=>{const X=sideN(b);return[...new Set(foeB(b).flatMap(sideN).filter(m=>X.some(x=>war(m,x))).flatMap(camp))]};
// いまの大戦が始まってから降伏した国か。その大戦が終わるまで、どちらの側でも戻れない
const quitWar=n=>{const k=firstBig();return!!k&&S.N[n].su>=S.bw[k]};
// 国 n が e と新しく戦うと、降伏した大戦に戻ることになるか。すでに e に攻められて戦っているときは当たらない
const barred=(n,e)=>{if(n===e||!quitWar(n)||war(n,e))return false;const b=sideOf(e);return!!b&&inBigWar(b)},QUIT='この大戦で降伏した国は、終わるまで参戦できない';
// 国 n が b の側で参戦できるか。この大戦で降伏した国、b の側と争っている国や、敵の側に味方のいる国は加われない
function sideOk(n,b){if(!S.N[n].al||S.N[n].vs||S.t-S.N[n].su<SUR.rest||quitWar(n)||S.bj[n]!==undefined||!inBigWar(b))return false;const q=member(n);if(q&&(q===b||inBigWar(q)))return false;const F=foesL(b),X=sideN(b).flatMap(camp),C=camp(n);return F.length>0&&!C.some(p=>X.some(m=>war(p,m))||F.some(e=>friend(p,e)))}
// 自国が b の側で参戦するときに切れる縁。自国は、敵になる国との縁を切れば、どちらの側にも入れる
// al:同盟が切れる国 nap:条約が切れる国 co:包囲網を抜ける out:抜ける陣営(盟主でなく、仲間が敵の側にいるか、陣営が反対の側についているとき) kick:自国が盟主の陣営から外れる国
function sideCut(b,n=S.me){const F=foesL(b),C=camp(n),q=member(n),hit=f=>F.filter(e=>C.some(p=>f(p,e))),foe=q?q.m.filter(m=>m!==n&&F.includes(m)):[],lead=!!q&&q.h===n;
 return{al:hit(ally),nap:hit(nap),co:!!(S.co&&S.co.st&&S.co.m.includes(n)&&S.co.m.some(m=>F.includes(m))),out:q&&!lead&&(foe.length||S.bj[q.h]!==undefined&&S.bj[q.h]!==b.id)?q:null,kick:lead?foe:[]}}
function sideLeave(b){const n=S.me,c=sideCut(b);if(c.co)coalLeave(n);if(c.out)blocOut(n,`${nm(n)}が${c.out.n}を脱退した`);for(const m of c.kick)blocOut(m,`${nm(m)}が${member(m).n}から外れた`,true);
 for(const p of camp(n))for(const e of c.al)delete S.al[K(p,e)];forget();if(c.al.length)log(`${nm(n)}が、大戦で敵になる${c.al.map(nm).join('、')}との同盟を破棄した`,1,[n,...c.al])}
function joinSide(n,b){S.bj[n]=b.id;addRel(n,b.h,10);for(const p of camp(n))for(const e of foesL(b))if(!friend(p,e))setWar(p,e)}
// n が b の側で参戦する。陣営の盟主なら、加盟国も続く。参戦した国を返す
function warJoin(n,b){const q=member(n),L=[],ask=q&&q.h===n&&n!==S.me&&q.m.includes(S.me),why=n!==S.me&&foeB(b).length?wwWhy(n,b,foeB(b)[0]):'';for(const m of q&&q.h===n?[n,...mates(n)]:[n])if((m!==S.me||n===m)&&sideOk(m,b)&&(m===n||rnd()*100<follow(m,n,b))){const run=()=>joinSide(m,b);n===S.me?run():cued({mute:1},run);L.push(m)}
 if(L.length)log(`${L.length>1?`${q.n}の`:''}${L.map(nm).join('、')}が${sideNm(b)}の側で大戦に参戦した${why?`。決め手は${why}`:''}`,1,[...L,...[b,...foeB(b)].map(x=>x.h),...(sideOf(S.me)&&inBigWar(sideOf(S.me))?[S.me]:[])]);if(ask&&L.length)wwAsk(b);return L}
// 開戦のときに同盟国として加わった国も、参戦国に数える
const tagSide=(L,b)=>{for(const n of L)if(n!==S.me&&sideOk(n,b))cued({mute:1},()=>joinSide(n,b))};
// 国 z が X の側に立ち、Y の側と戦うときの利害。[[点,決め手として記録に出す文(なければ空)],…]。lost:lostLand() の結果
// 盟主と側の国々(国力の大きい国ほど重い)との友好度、同盟、いま戦っている敵、奪われた土地、貿易、海外基地、国境を接する仲の悪い国、足並みをそろえたい仲のよい隣国、強い隣国を敵に回す危険、勢力の釣り合い。一方の側が国力と国の数で勝りすぎると、世界を支配されないように、弱い側につきたくなる(bal)
const STAKE={rel:.6,ally:22,war:30,land:[10,1.5,30],trade:6,base:8,by:9,pal:7,fear:5,bal:60,bloc:25,mates:.4};
// {もとの国:{いま持っている国:土地の経済力の合計}}
const lostLand=()=>{const L={};S.R.forEach((r,i)=>{const z=hm(i);if(r.o!==z){const l=L[z]=L[z]||{};l[r.o]=(l[r.o]||0)+M[i].v+(r.dv||0)}});return L};
// 国 z と接する国 {国:{l:陸で接している,p:どちらかの本国でない土地だけで接しているとき、その場所(z の側の地域の名前)}}。陸の本国どうし、陸、海の本国どうし、海の順に選ぶ
const borders=z=>{const B=new Map();for(const i of regs(z))for(const j of nb(i)){const m=S.R[j].o,l=!isSea(i,j),h=hm(i)===z&&hm(j)===m,w=l*2+h,b=B.get(m);if(!b||w>b.w)B.set(m,{w,l,p:h?'':M[i].n})}return B};
// 決め手の文での呼び方。海を隔てた国を、国境を接する国や隣国とは呼ばない
const nextTo=(m,{l,p})=>`${p}${l?`${p&&'で'}国境を接する`:`${p&&'と'}海を挟んで向かい合う`}${nm(m)}`;
function stakes(z,X,Y,lost=lostLand()){const K0=STAKE,[A,B]=[X,Y].map(x=>sideN(x).filter(m=>m!==z)),by=borders(z),sum=L=>L.reduce((a,m)=>a+pwr(m),0),pa=sum(A),pb=sum(B),q=member(z),L=[],top=(l,f)=>l.slice().sort((x,y)=>f(y)-f(x))[0];
 const tie=(b,l)=>{let w=0,t=0;for(const m of l){const k=Math.sqrt(pwr(m));w+=k;t+=k*rel(z,m)}return(rel(z,b.h)+(w?t/w:0))/2};
 // ほしい側 A にいれば足し、敵になる側 B にいれば引く。n:数える国の数の上限
 const put=(f,p,n,x,xm)=>{const a=A.filter(f),b=B.filter(f);L.push([p*(Math.min(n,a.length)-Math.min(n,b.length)),a.length?xm?xm(top(a,pwr)):x(nm(top(a,pwr))):''])};
 const a=tie(X,A),b=tie(Y,B),foe=B.filter(m=>war(z,m));L.push([(a-b)*K0.rel,a>=-b?`${nm(X.h)}の側との友好`:`${nm(Y.h)}の側との対立`]);
 put(m=>ally(z,m),K0.ally,2,m=>`${m}との同盟`);
 L.push([K0.war*Math.min(2,foe.length),foe.length?`${nm(top(foe,pwr))}との戦争`:'']);
 const l=lost[z]||{},has=(S0)=>{const H=S0.filter(m=>l[m]);return[H.length?Math.min(K0.land[2],K0.land[0]+K0.land[1]*H.reduce((t,m)=>t+l[m],0)):0,top(H,m=>l[m])]},[la]=has(A),[lb,h]=has(B);L.push([lb-la,h?`${nm(h)}に奪われた土地`:'']);
 put(m=>trade(z,m),K0.trade,3,m=>`${m}との貿易`);
 put(m=>S.bs.some(b=>b.n===z&&b.h===m||b.n===m&&b.h===z),K0.base,2,m=>`${m}との海外基地の協定`);
 put(m=>by.has(m)&&rel(z,m)>=8&&!ally(z,m),K0.pal,3,0,m=>`友好的で、${nextTo(m,by.get(m))}との足並み`);
 const bad=l=>l.filter(m=>by.has(m)&&rel(z,m)<5),ba=bad(A),bb=bad(B),strong=m=>by.has(m)&&pwr(m)>pwr(z)*1.5,big=l=>l.filter(strong).length;L.push([K0.by*(Math.min(2,bb.length)-Math.min(2,ba.length)),bb.length?`${nextTo(top(bb,pwr),by.get(top(bb,pwr)))}の脅威`:'']);
 L.push([K0.fear*(Math.min(2,big(A))-Math.min(2,big(B))),big(A)?`${A.some(m=>strong(m)&&by.get(m).l)?'強い隣国':'海の向こうの強い国'}を敵に回さないこと`:'']);
 L.push([((pb/Math.max(1,pa+pb)+B.length/Math.max(1,A.length+B.length))/2-.5)*K0.bal,`${nm(Y.h)}の側が強くなりすぎるのを防ぐこと`]);if(q&&S.bj[q.h]===X.id)L.push([K0.bloc,`${q.n}の一員としての立場`]);return L}
// 国 z が X の側に立ち、Y の側と戦いたい気持ち。利害の合計に、小さなくじを足す。陣営の盟主は、加盟国の利害も考える。宣戦した枢軸国の側にはわずかにつきにくい
function wwWill(z,X,Y,lost=lostLand()){const f=n=>stakes(n,X,Y,lost).reduce((a,x)=>a+x[0],0),q=member(z),O=q&&q.h===z?q.m.filter(m=>m!==z):[],own=f(z);
 return own+(O.length?(O.reduce((a,m)=>a+f(m),0)/O.length-own)*STAKE.mates:0)+(WW.ax[sideAx(X,BK(X,Y))]||0)+(seq(CODES.indexOf(z)*7919+X.id*104729+(S.bw[BK(X,Y)]||0)*31)*2-1)*WW.luck}
// 参戦の決め手。いちばん大きい利害の文。はっきりした利害がなければ空
const wwWhy=(z,X,Y)=>{const t=stakes(z,X,Y).filter(x=>x[1]&&x[0]>=4).sort((x,y)=>y[0]-x[0])[0];return t?t[1]:''};
// 加盟国 m が、盟主や攻められた仲間 h に続いて戦う見込み(%)。b の側で大戦に入るときは、m の利害に合うほど高く、反するほど低い
const follow=(m,h,b)=>{const y=b&&foeB(b)[0];return 82+rel(m,h)*.3+(y?clamp((wwWill(m,b,y)-wwWill(m,y,b))*.4,-45,15):0)};
const urgeP=z=>{const w=sideOf(S.me);return Math.round(clamp(12+Math.max(...foeB(w).map(y=>wwWill(z,w,y)),-99)*1.6+rel(z,S.me)*.3,2,90))};
// 自国に参戦を求める。断られたら、同じ大戦では WW.ask か月たつまで、どこからも求めない
const wwRest=()=>S.wi>=S.bw[firstBig()]&&S.t-S.wi<WW.ask;
function wwAsk(b){if(S.of.some(o=>o.ty==='ww')||wwRest()||!sideOk(S.me,b))return;S.wi=S.t;S.of.push({f:b.h,ty:'ww',b:b.id})}
/* 大戦は1つだけ */
// 大戦は、同時に1つしか起きない。あとから陣営どうしが戦争になると、新しい大戦にはせず、最初の大戦のどちらかの側に加わる
const firstBig=()=>S.ww&&S.ww.k in S.bw?S.ww.k:Object.keys(S.bw).sort((x,y)=>S.bw[x]-S.bw[y])[0];
// L の国々(属国は宗主国に従うので除く)を b の側の参戦国にする。敵の側の国との同盟は切れる。b の側と争っている国などは加わらない。加わった国を返す
function takeSide(L,b){return L.filter(n=>{if(S.N[n].vs||S.bj[n]!==undefined)return false;const al=S.al,F=foesL(b),C=camp(n);S.al={...al};for(const p of C)for(const e of F)delete S.al[K(p,e)];forget();if(!sideOk(n,b)){S.al=al;forget();return false}joinSide(n,b);return true})}
// 国 n が、敵の側との同盟を切れば b の側に入れるか
function canSide(n,b){const al=S.al,C=camp(n),F=foesL(b);S.al={...al};for(const p of C)for(const e of F)delete S.al[K(p,e)];forget();const ok=sideOk(n,b);S.al=al;forget();return ok}
// 陣営に入っている a が、別の陣営の top を攻めたときに、いまの大戦で2国がつく側 [a の側,top の側]。すでに戦っている国の側は変わらず、相手はその反対につく。どちらも戦っていなければ、縁の深い側につき、攻めたほうは枢軸国になりやすい
// 大戦がないときと、どちらの側にも入れないとき(ふつうの戦争になる)は null
const AXW=20;
function bigWay(a,top){const k=firstBig(),X=member(a),Y=member(top);if(!k||!X||!Y||X===Y)return null;const F=k.split('|').map(i=>blocId(+i)),ok=(n,b)=>F.includes(sideOf(n))?sideOf(n)===b:canSide(n,b);
 return[F,[F[1],F[0]]].filter(([p,q])=>ok(a,p)&&ok(top,q)).map(w=>[w,wwWill(X.h,w[0],w[1])+wwWill(Y.h,w[1],w[0])+(sideAx(w[0],k)===0?AXW:0)]).sort((x,y)=>y[1]-x[1]).map(x=>x[0])[0]||null}
// 前の版でいくつも起きていた大戦を、最初の大戦(世界大戦があればそれ)にまとめる。それぞれの側の国は、争いの少ない側、縁の深い側に加わる。損害の記録も移す
function bigFold(){const k=firstBig(),Z=Object.keys(S.bw).filter(z=>z!==k).sort((x,y)=>S.bw[x]-S.bw[y]).map(z=>({z,X:z.split('|').map(i=>blocId(+i)),bt:S.bt[z]})).filter(o=>o.X[0]&&o.X[1]);if(!Object.keys(S.bw).some(z=>z!==k))return;
 const F=k.split('|').map(i=>blocId(+i)),at=n=>F.indexOf(sideOf(n)),clash=(L,b)=>{const B=sideN(b).flatMap(camp);return L.flatMap(camp).reduce((c,n)=>c+B.filter(m=>war(n,m)).length,0)};
 for(const o of Z)o.L=o.X.map(sideN);for(const z of Object.keys(S.bw))if(z!==k)for(const T of[S.bw,S.bd,S.bf,S.bt])delete T[z];
 for(const n of Object.keys(S.bj))if(!F.some(f=>f.id===S.bj[n]))delete S.bj[n];
 for(const{X,L,bt}of Z){const H=X.map(x=>F.includes(x)?F.indexOf(x):at(x.h)),i=H[0]>=0?H[0]:H[1]>=0?1-H[1]:[0,1].map(j=>[j,clash(L[0],F[j])+clash(L[1],F[1-j]),wwWill(X[0].h,F[j],F[1-j])+wwWill(X[1].h,F[1-j],F[j])]).sort((x,y)=>x[1]-y[1]||y[2]-x[2])[0][0];
  cued({mute:1},()=>{takeSide(L[0],F[i]);takeSide(L[1],F[1-i])});
  if(bt){const r=S.bt[k]=S.bt[k]||{L:{}};X.forEach((x,j)=>{const t=F[j?1-i:i].id,l=r.L[t]=r.L[t]||{};for(const n in bt.L[x.id])l[n]=(l[n]||[0,0,0]).map((v,q)=>v+bt.L[x.id][n][q])});if(bt.p)r.p=1}
  log(`${X[0].n}と${X[1].n}の大戦は、${wwName()||`${F[0].n}と${F[1].n}の大戦`}に加わった`,1,[...new Set([...L.flat(),S.me])])}
 sideTrim()}
/* 世界大戦の終わり */
// 世界大戦は、どちらかの側の主要国(始まったときに国力が大きかった WW.top か国。S.ww.M)がすべて降伏するまで、講和で終わらない。滅亡と、他国の属国になることも降伏に数える
const majors=L=>L.filter(n=>!S.N[n].vs).sort((x,y)=>pwr(y)-pwr(x)).slice(0,WW.top);
const fallen=n=>!S.N[n].al||!!S.N[n].vs||S.N[n].su>=S.ww.t||!S.ww.M.some((L,i)=>L.includes(n)&&S.ww[i?'a':'b'].L.some(e=>war(n,e)));
// 主要国がすべて降伏した側。0:S.ww.a 1:S.ww.b なければ -1
const wwLost=()=>S.ww&&S.ww.M?S.ww.M.findIndex(L=>L.every(fallen)):-1;
// a と b の講和が、まだ許されないか。大戦全体を終わらせる講和と、残っている主要国が抜ける講和が当たる。属国になる降伏はいつでもできる
function wwHold(a,b){if(!S.ww||!S.ww.M||!war(a,b)||wwOpen())return false;const x=member(a),y=member(b),on=n=>S.ww.M.some((L,i)=>L.includes(n)&&S.ww[i?'a':'b'].L.includes(n===a?b:a));return bigWar(x,y)&&BK(x,y)===S.ww.k||on(a)||on(b)}
// 戦線が止まったか。直近12か月に、両側のあいだで持ち主が変わった地域がごくわずかなら、主要国が残っていても講和できる
const wwMoved=()=>S.ww&&S.ww.q&&S.ww.q.length>=WW.still[0]?S.ww.q.reduce((a,x)=>a+x,0):-1,wwStill=()=>{const n=wwMoved();return n>=0&&n<=WW.still[1]},wwOpen=()=>wwLost()>=0||wwStill();
// 大戦の組 [a,b] で実際に戦っている国。[a の側,b の側](属国も含む)
const wwSides=(a,b)=>{const A=sideN(a),B=sideN(b),on=(X,Y)=>X.filter(m=>Y.some(e=>war(m,e))).flatMap(camp);return[on(A,B),on(B,A)]},wwShare=(a,b)=>{const[A,B]=wwSides(a,b);return(A.length+B.length)/alive().length};
// 大戦の1組 k を1か月進める。参戦する国が出て、広がると世界大戦になる
function wwStep(k){const LL=lostLand(),P=()=>k.split('|').map(i=>blocId(+i)),[a,b]=P();if(!(k in S.bw)||!a||!b||S.t-S.bw[k]<1)return;const on=S.ww&&S.ww.k===k,sh=wwShare(a,b),want=on?WW.late:WW.want[0]+(WW.want[1]-WW.want[0])*Math.min(1,sh/WW.n);
 const L=alive().filter(z=>z!==S.me&&!S.N[z].vs&&S.bj[z]===undefined&&(q=>!q||!inBigWar(q)&&(q.h===z||S.bj[q.h]!==undefined))(member(z))).map(z=>{const x=wwWill(z,a,b,LL),y=wwWill(z,b,a,LL);return x>y?[z,x,a,b]:[z,y,b,a]}).filter(x=>x[1]>=want&&!nap(x[0],x[3].h)).map(x=>[...x,x[1]*(.4+rnd())+Math.sqrt(S.N[x[0]].v)*3]).sort((x,y)=>y[4]-x[4]);
 let c=1+Math.floor(rnd()*2+(on?0:sh*WW.add));for(const[z,,X]of L){if(c<=0)break;if(inBigWar(X)&&sideOk(z,X)&&warJoin(z,X).length)c--}
 const me=S.me,q=member(me);if(!S.N[me].vs&&S.bj[me]===undefined&&(!q||!inBigWar(q)&&q.h===me)&&!wwRest()){const[X,v]=wwWill(me,a,b)>=wwWill(me,b,a)?[a,wwWill(me,a,b)]:[b,wwWill(me,b,a)];if(v>=0&&!foeB(X).some(y=>nap(me,y.h)))wwAsk(X)}
 const[A,B]=wwSides(a,b),now={a:{n:sideNm(a,k),b:a.n,h:a.h,L:A},b:{n:sideNm(b,k),b:b.n,h:b.h,L:B}};
 if(on&&!S.ww.M)S.ww.M=[majors(A),majors(B)]; // 主要国の決まりがなかったころの保存データ
 if(on){const w=S.ww,was=wwStill();w.q=[...(w.q||[]),w.c||0].slice(-WW.still[0]);delete w.c;if(!was&&wwStill()&&wwLost()<0)log(`${wwName()}の戦線が動かなくなり、両方の側が講和を持ち出せるようになった`,1,[...w.a.L,...w.b.L].filter(n=>S.N[n].al))}
 if(on&&!S.ww.f){const i=wwLost();if(i>=0){S.ww.f=1;const X=now[i?'b':'a'];log(`${X.n}の側の主要国がすべて降伏し、${wwName()}を終わらせる講和が結べるようになった`,1,[...S.ww.a.L,...S.ww.b.L].filter(n=>S.N[n].al))}}
 if(on)return void Object.assign(S.ww,{a:{...now.a,L:[...new Set([...S.ww.a.L,...A])]},b:{...now.b,L:[...new Set([...S.ww.b.L,...B])]}});
 if(S.ww||A.length+B.length<alive().length*WW.n)return;S.wn=(S.wn||WW.first-1)+1;S.ww={k,t:S.t,t0:S.bw[k],no:S.wn,d:S.dd||0,...now,M:[majors(A),majors(B)]};tension(20);log(`${a.n}と${b.n}の戦いが世界に広がり、${wwName()}が始まった`,1,[...A,...B]);wwNews()}
// 世界大戦のもとになった大戦の始まった月。続いた期間はここから数える(S.ww.t は世界大戦になった月で、主要国の降伏と講和の決まりに使う)
const wwFrom=()=>S.ww.t0??S.bw[S.ww.k]??S.ww.t;
// 世界大戦の始まりと終わりの号外。自国が加わっていなくても出る
function wwNews(end){const w=S.ww;S.nw.push({ww:end?2:1,t:S.t,no:issue(),E:[],n:w.no,t0:wwFrom(),a:w.a,b:w.b,dd:(S.dd||0)-w.d,M:w.M,f:(end?S.bf[w.k]:formNote(w.k))?.f})}
/* 大戦の形勢 */
// どちらの側が優勢か。公開されている数(総兵力・経済力・占領した土地・降伏した主要国)だけで決めるので、見えない部隊の手がかりにはならない
// S.bf={S.bw の組:{L:{陣営の番号:その側で戦った国(滅んだ国も)},f:今月の形勢,w:最後に優勢だった陣営の番号,H:[[月,点]](3か月ごと)}}
// men・eco:総兵力と経済力の割合の重み land・cap:奪われた土地の割合の重みと上限 top:降伏した主要国1つの点 lv:やや優勢・優勢・圧倒的優勢になる点 every:月の報告に載せる間隔 paper:特報を出す月(0が1月)
const FORM={men:45,eco:35,land:60,cap:20,top:8,lv:[5,14,26],every:3,paper:6};
// 組 k の形勢 {x:世界大戦ならその名前,t0:大戦の始まった月(世界大戦になっても変わらない),p:点(-50〜50、プラスなら1つ目の側が優勢),lv:0〜3,w:優勢な側(0・1、互角なら-1),n,b,h,L:[それぞれの側の呼び名(sideNm)・陣営の名前・盟主・いま戦っている国],men,eco,got:奪った敵の地域の数,out:降伏した主要国,since:[比べた月,そのときの点]}
function form(k){const X=k.split('|').map(i=>blocId(+i));if(!(k in S.bw)||!X[0]||!X[1])return null;const L=wwSides(...X);if(!L[0].length||!L[1].length)return null;
 const r=S.bf[k],was=X.map((b,i)=>new Set([...((r&&r.L[b.id])||[]),...L[i]].filter(n=>!L[1-i].includes(n)))),tot=f=>L.map(l=>l.reduce((a,n)=>a+f(n),0)),m=tot(men),v=tot(n=>S.N[n].v),got=[0,0],all=[0,0],gone=[0,0];
 for(let i=0;i<M.length;i++)for(const s of[0,1])if(was[s].has(S.own0[i])){const w=M[i].v+.5;all[s]+=w;if(L[1-s].includes(S.R[i].o)){gone[s]+=w;got[1-s]++}}
 const part=x=>x[0]/Math.max(1e-9,x[0]+x[1])-.5,out=S.ww&&S.ww.k===k&&S.ww.M?S.ww.M.map(l=>l.filter(fallen)):[[],[]],lost=s=>gone[s]/Math.max(1,all[s]);
 const p=clamp(part(m)*FORM.men+part(v)*FORM.eco+clamp((lost(1)-lost(0))*FORM.land,-FORM.cap,FORM.cap)+(out[1].length-out[0].length)*FORM.top,-50,50),lv=FORM.lv.filter(x=>Math.abs(p)>=x).length,since=r&&r.H.filter(h=>S.t-h[0]>=6).slice(-1)[0];
 return{k,x:S.ww&&S.ww.k===k?wwName():'',t0:S.ww&&S.ww.k===k?wwFrom():S.bw[k],t:S.t,p,lv,w:lv?+(p<0):-1,n:X.map(b=>sideNm(b,k)),b:X.map(b=>b.n),h:X.map(b=>b.h),L,men:m,eco:v,got,out,since:since||null}}
function formNote(k){const f=form(k);if(!f)return null;const r=S.bf[k]=S.bf[k]||{L:{},w:0,H:[]};k.split('|').forEach((id,i)=>r.L[id]=[...new Set([...(r.L[id]||[]),...f.L[i]])]);r.f=f;return r}
// いま一番大きな大戦の形勢。世界大戦があればその組
const formTop=()=>(S.ww&&form(S.ww.k))||Object.keys(S.bw).map(form).filter(Boolean).sort((a,b)=>b.L.flat().length-a.L.flat().length)[0]||null;
const formX=f=>f.lv?`${f.n[f.w]}の側が${['やや優勢','優勢','圧倒的に優勢'][f.lv-1]}`:'互角',warName=f=>f.x||`${(f.b||f.n).join('と')}の大戦`;
// 大戦の形勢を毎月調べ、3か月ごとと、優勢な側が入れかわったときに、月の報告に載せる。7月には新聞の特報も出す
function formStep(){for(const k in S.bw){const r=formNote(k),d=S.t-S.bw[k];if(!r||d<1)continue;const f=r.f,id=f.lv?+k.split('|')[f.w]:0,turn=id&&r.w&&r.w!==id;if(id)r.w=id;if(d%FORM.every&&!turn)continue;
  if(d%FORM.every===0){r.H.push([S.t,f.p]);if(r.H.length>12)r.H.shift()}
  log(turn?`${warName(f)}の形勢が逆転し、${formX(f)}になった`:`${warName(f)}の戦況は、${formX(f)}`,1,f.L.flat().includes(S.me)?[S.me]:[]);S.log[S.log.length-1].wf=k}
 if(S.t%12===FORM.paper){const f=formTop();if(f&&S.t-S.bw[f.k]>=FORM.every)S.nw.push({bf:f,t:S.t,no:issue(),E:[]})}}
// 陣営の縛り。参戦国を抱えているときと世界大戦のあいだは、仲違いしても割れない
const bound=b=>joiners(b).length>0||!!S.ww&&S.ww.k.split('|').includes(''+b.id);
// 加盟国が減って陣営がなくなりそうなとき、その側の参戦国が加わって戦いを続ける
function sideFill(b){if(!inBigWar(b))return;for(const n of joiners(b).filter(n=>!member(n)&&n!==S.me).sort((x,y)=>pwr(y)-pwr(x)).slice(0,BLOC.min+1-b.m.length)){delete S.bj[n];blocJoin(b,n);log(`参戦国の${nm(n)}が${b.n}に加わった`,1,[n,...b.m])}}
// 陣営 b が消えるとき、b の側で参戦していた別の陣営が、大戦を引きつぐ
function sidePass(b){const c=S.bl.filter(x=>x!==b&&S.bj[x.h]===b.id).sort((x,y)=>bpow(y)-bpow(x))[0];if(c){for(const o of foeB(b)){const k=BK(b,o),z=BK(c,o);btPass(b,c,o);if(!(z in S.bw)){S.bw[z]=S.bw[k];S.bh[z]=60;if(S.bd[k])S.bd[z]=S.bd[k]===b.id?c.id:o.id;const r=S.bf[k];if(r){const s=b.id<o.id===c.id<o.id?1:-1;S.bf[z]={L:{[c.id]:r.L[b.id]||[],[o.id]:r.L[o.id]||[]},w:r.w===b.id?c.id:r.w,H:r.H.map(([t,p])=>[t,p*s])}}}if(S.ww&&S.ww.k===k){S.ww.k=z;if(b.id<o.id!==c.id<o.id){const w=S.ww;[w.a,w.b]=[w.b,w.a];if(w.M)w.M.reverse()}}}for(const n of joiners(b))if(c.m.includes(n))delete S.bj[n];else S.bj[n]=c.id}
 else for(const n of joiners(b))delete S.bj[n]}
// 大戦が終わった側と、敵がいなくなった国の参戦を解く。同じ側だった国の間には、3か月の不可侵が残る
function sideTrim(){const F=new Map(),Q=new Map();for(const n of Object.keys(S.bj)){const b=blocId(S.bj[n]),run=!!b&&inBigWar(b);if(run&&S.N[n].al&&!S.N[n].vs){if(!F.has(b))F.set(b,foesL(b));if(F.get(b).some(e=>war(n,e)))continue}
  const L=b?sideN(b):[];delete S.bj[n];if(!S.N[n].al)continue;for(const m of L)if(m!==n&&!friend(m,n))truce(m,n);if(run&&!S.N[n].vs)Q.set(b,[...(Q.get(b)||[]),n])}
 for(const[b,L]of Q)log(`${L.slice(0,4).map(nm).join('、')}${L.length>4?`など${L.length}か国`:''}が大戦から離脱した`,1,[...L,b.h]);
 if(S.ww&&!(S.ww.k in S.bw)){tension(-8);log(`${wwName()}が終わった`,1,[...new Set([...S.ww.a.L,...S.ww.b.L])].filter(n=>S.N[n].al));wwNews(1);S.ww=null;S.wz=S.t+WW.calm;for(const k in S.bh)S.bh[k]*=.4}
 for(const T of[S.bf,S.bt])for(const k in T)if(!(k in S.bw))delete T[k]}

/* ---- 降伏・滅亡 ---- */
function surrenderParts(n){const x=S.N[n];let h=0,t=0;for(let i=0;i<M.length;i++)if(S.own0[i]===n){const w=M[i].v*(HOME[i]?1:.35);t+=w;if(S.R[i].o===n)h+=w}
 const lost=t?1-h/t:0,army=men(n),ad=1-Math.min(1,army/(x.pk||1));return{lost,cl:!!x.cl,we:x.we,ad,rs:resist(n)}}
// v:自国から見た値。見えない部隊がいるときは、兵の減り方を数えない(実際はこれ以上になる)
function surrender(n,v){const p=surrenderParts(n);if(v&&!clear(S.me,n))p.ad=0;if(!enemies(n).length||(p.lost<.1&&!p.cl))return 0;
 return Math.round(clamp((p.lost*75+(p.cl?20:0)+p.we*.25+p.ad*15)*(1.25-p.rs/100)-8-skf(n).sr,0,95))}
// 国 n の戦争・同盟・約束をすべて終わらせる。why を渡すのは、国が続くとき(将軍は残る)
function unlink(n,why){const y=why||`${nm(n)}がなくなり`;for(const k in S.war)if(other(k,n))endWar(k,y);for(const T of[S.al,S.nap,S.tr])for(const k in T)if(other(k,n))delete T[k];for(const v of CODES)if(S.N[v].vs===n)S.N[v].vs=null;forget();S.of=S.of.filter(o=>o.f!==n);delete S.bj[n];blocOut(n,'',true);S.mv=S.mv.filter(f=>f.n!==n);S.gs=S.gs.filter(g=>g.n!==n);vc={};ec={};for(const k in S.ps)if(k.split('>').includes(n))delete S.ps[k];S.due=S.due.filter(d=>d.f!==n&&d.to!==n);if(!why)S.G[n]=[];freeAll(p=>p.by===n&&p.o!==n,y);if(S.co){if(S.co.h===n)coalEnd();else S.co.m=S.co.m.filter(m=>m!==n)}}
function destroy(n,by){const x=S.N[n];if(!x.al)return;if(by)wearWin(by,n,WEAR.end.fall);x.al=0;x.vs=null;forget();warOver(n,'滅亡');unlink(n);tension(.4);log(`${nm(n)}が滅亡した`,1,[n,by])}
/* 貢献ポイントによる領土の分割 */
// 国が降伏すると、残った領土を、そのとき戦っている国が、貢献ポイントの多い順に1地域ずつ取り合う。取るたびに、その地域に必要なポイントを払う。だれも取らずに残った地域は降伏した国に戻り、国はその領土で続く。だれにもポイントがなければ、降伏を受けた国がすべてもらう
// S.cp={国 e:{e と戦う国:貢献ポイント}}。敵に与えた損害1人が1点、地域を奪うと landPt の点。使うときは、相手が得た分を引く(netPt)。その2国の戦争が終わると消える
const landPt=t=>1000+2000*(value(t)+.1),merit=(e,z,p)=>{if(!(p>0)||!war(e,z))return;const c=S.cp[e]=S.cp[e]||{};c[z]=(c[z]||0)+p};
// 国 z が国 e の領土に使えるポイント。z が e との戦いで得た分から、e が z との戦いで得た分を引く。負けていれば0
const cpOf=(e,z)=>(S.cp[e]||{})[z]||0,netPt=(e,z)=>Math.max(0,cpOf(e,z)-cpOf(z,e));
// e と戦っている国の [[国,割合,差し引いたポイント,得た分,引いた分]]。多い順。まだだれも戦っていなければ空
function merits(e){const L=enemies(e).map(z=>[z,0,netPt(e,z),cpOf(e,z),cpOf(z,e)]).filter(x=>x[3]>0).sort((a,b)=>b[2]-a[2]||b[3]-a[3]),T=L.reduce((a,x)=>a+x[2],0);for(const x of L)x[1]=T?x[2]/T:0;return L}
// 降伏した国 e の領土のうち、取り合う地域 L と、もとが戦っている国の領土なので、その国に戻す地域 back(Map)
function carve(e,P){const E=enemies(e),back=new Map(),L=[];for(const i of regs(e)){const g=[S.own0[i],hm(i)].find(z=>E.includes(z))||backTo(i,P[0][0],e);if(g)back.set(i,g);else L.push(i)}return{L,back}}
// 地域の値打ち。経済力と人口で決まり、首都は高い
const landW=(i,e)=>(value(i)+.1+S.R[i].pop*.01)*(i===seat(e)||i===S.N[e].cap?1.5:1);
// 取り合いのようす q={n:降伏した国,t:月,P:[[国,割合,ポイント]] 多い順,all:取り合う地域,L:残りの地域,c:{地域:必要なポイント},left:{国:残りのポイント},to:[[地域,取った国]] 取った順,k:次の番,out:{もう取らないと決めた国:1}}
// 必要なポイントは、地域の経済力(産業の開発を含む)・人口・住宅・建物・砦で決まり、戦った国のポイントには左右されない。足りなければ、残りは降伏した国に戻る
// 奪ったときに入る landPt より高いので、少し占領しただけでは全部は取れない。eco:経済力1 pop:人口100万人 lv:住宅・建物・砦の1段階 cap:首都の倍率
// 兵の多い国は、損害だけでポイントが大きくなる。その分だけ全部の地域を同じ倍率で高くし、残っている領土の代金の合計を、軍のピーク pk にそろえる(landUp)。軍をすべて倒すほどの差をつけて、ようやく全部に届く。占領した地域は別に手に入る
const PRICE={base:1600,eco:4000,pop:500,lv:400,cap:1.5},landBase=(i,e)=>{const r=S.R[i],n=devLv(i,'home')+r.f+Object.values(r.b).reduce((a,b)=>a+b,0);return(PRICE.base+PRICE.eco*value(i)+PRICE.pop*r.pop+PRICE.lv*n)*(i===seat(e)||i===S.N[e].cap?PRICE.cap:1)},
 landUp=e=>Math.max(1,(S.N[e].pk||0)/Math.max(1,regs(e).reduce((a,i)=>a+landBase(i,e),0))),landCost=(i,e=S.R[i].o,up=landUp(e))=>Math.round(landBase(i,e)*up);
function draftNew(e,P,L){const up=landUp(e);return{n:e,t:S.t,P,all:L.slice(),L:L.slice(),c:Object.fromEntries(L.map(i=>[i,landCost(i,e,up)])),left:Object.fromEntries(P.map(x=>[x[0],Math.round(x[2])])),to:[],k:0,out:{}}}
// いま e が降伏したら、国 z は何地域を取れるか。[おまかせで取れる数,取り合う地域の数,必要なポイントの合計,安い地域から選んだときの数]
function draftGuess(e,z){const P=merits(e),L=P.length?carve(e,P).L:regs(e),q=draftNew(e,P,L);let p=q.left[z]||0,most=0;for(const c of L.map(i=>q.c[i]).sort((a,b)=>a-b)){if((p-=c)<0)break;most++}draftRun(q);const got=q.to.filter(x=>x[1]===z).length;return[got,L.length,L.reduce((a,i)=>a+q.c[i],0),Math.max(got,most)]}
const draftCan=(q,z)=>q.out[z]?[]:q.L.filter(i=>q.c[i]<=q.left[z]);
// いま番の国。ポイントが足りず何も取れない国と、もう取らない国は飛ばす。だれも取れなければ null
const draftAt=q=>{for(let j=0;j<q.P.length;j++){const x=(q.k+j)%q.P.length;if(draftCan(q,q.P[x][0]).length)return x}return-1},draftTurn=q=>{const x=draftAt(q);return x<0?null:q.P[x][0]};
// 国 z の領土(この取り合いで取った分も)から各地域への近さ。隣り合う地域は近いものとして、飛び地を減らす
const nearQ=new WeakMap(),nearTo=(q,d,j)=>{const N=nb(j);for(const i of q.all){const k=dist(i,j)*(N.includes(i)?.3:1);if(!(d.get(i)<=k))d.set(i,k)}};
function draftNear(q,z){let m=nearQ.get(q);if(!m)nearQ.set(q,m={});if(!m[z]){const d=m[z]=new Map(),A=new Set(q.all);for(const j of regs(z))if(!A.has(j))nearTo(q,d,j);for(const[i,y]of q.to)if(y===z)nearTo(q,d,i)}return m[z]}
// 取り合いの途中の、国 z の見込み(realm)。取った分を足しながら使い回す
const realmQ=new WeakMap();
function draftRealm(q,z){let m=realmQ.get(q);if(!m)realmQ.set(q,m={});if(!m[z]){const r=m[z]=realm(z);for(const[i,y]of q.to)if(y===z)realmAdd(r,i)}return m[z]}
// コンピューターの国 z が次に取る地域。取る値打ちのある所がなければ null
const draftAi=(q,z)=>landPick(draftRealm(q,z),draftCan(q,z));
// z が取れる地域を、近くて値打ちのある順に並べる
function draftBest(q,z){const d=draftNear(q,z),A=q.all.reduce((a,i)=>a+q.c[i],0)/q.all.length,p=i=>(q.c[i]/A+.5)/(1+d.get(i)/600);return draftCan(q,z).map(i=>[i,p(i)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
function draftPut(q,i,z){q.L=q.L.filter(j=>j!==i);q.left[z]-=q.c[i];q.to.push([i,z]);const m=nearQ.get(q);if(m&&m[z])nearTo(q,m[z],i);const r=realmQ.get(q);if(r&&r[z])realmAdd(r[z],i)}
// いま番の国が地域 i を取る。取れないものなら何もしない
function draftTake(q,i){const x=draftAt(q);if(x<0)return false;const z=q.P[x][0];if(!draftCan(q,z).includes(i))return false;draftPut(q,i,z);q.k=(x+1)%q.P.length;return true}
// 国 z は、これ以上取らない
const draftStop=(q,z)=>{q.out[z]=1};
// 残りをすべて自動で進める。me を渡すと、その国の番で止まる。取る値打ちのある地域がなくなった国は、ポイントが余っていても終える
function draftRun(q,me){for(let z;z=draftTurn(q);){if(z===me)return;const i=draftAi(q,z);if(i===null)draftStop(q,z);else draftTake(q,i)}}
/* 占領した土地を手放す */
// 戦争が終わるとき、コンピューターの国が占領地のうち治める値打ちのない所を選ぶ。[[地域,返す国]]。自国(S.me)の占領地には口を出さない
// W:占領している国々 L:占領された国々。戻す先は、最後に講和で決まった持ち主(own0)
const landDrop=(W,L)=>{const X=new Set(L),out=[];for(const w of new Set(W)){if(w===S.me||!S.N[w].al)continue;const C=regs(w).filter(i=>{const z=S.own0[i];return X.has(z)&&z!==w&&hm(i)!==w&&S.N[z].al&&!war(w,z)});if(!C.length)continue;const K=new Set(landWant(w,C));for(const i of C)if(!K.has(i))out.push([i,S.own0[i]])}return out};
// 全土を占領された国 o。占領した国々が値打ちのない土地を手放せば、降伏したものとして、その土地で国が続く。続くなら true
function standLast(o,n){if(o===S.me||n===S.me||!war(n,o))return false;const E=enemies(o),keep=[];for(const w of E){if(w===S.me)continue;const C=regs(w).filter(i=>S.own0[i]===o&&hm(i)!==w);if(!C.length)continue;const K=new Set(landWant(w,C));for(const i of C)if(!K.has(i))keep.push([i,o])}
 const rest=keep.filter(([i])=>regs(S.R[i].o).length>1);if(!rest.length)return false;const x=S.N[o];wearWin(n,o,WEAR.end.fall);log(`${nm(o)}が${nm(n)}に降伏した`,1,[o,n]);giveBack(keep);const L=regs(o);x.cap=newCap(o,L.slice());
 x.vs=null;forget();x.su=S.t;warOver(o,`${nm(n)}に降伏`);unlink(o,`${nm(o)}の降伏により`);for(const z of E)S.nap[K(o,z)]=S.t+SUR.nap;tension(.4);settle(o);x.pk=1;x.v=L.reduce((a,i)=>a+value(i),0);log(`${nm(o)}は、${L.length}地域を領土として、国を保った`,1,[o,n]);vc={};return true}
function capitulate(n){const P=merits(n);if(P.length)return carveUp(n,P);const sc={};for(let i=0;i<M.length;i++)if(S.own0[i]===n&&S.R[i].o!==n&&war(S.R[i].o,n))sc[S.R[i].o]=(sc[S.R[i].o]||0)+value(i);
 for(const e of enemies(n))sc[e]=(sc[e]||0)+S.N[e].v*.12;let w=Object.keys(sc).sort((a,b)=>sc[b]-sc[a])[0]||enemies(n).sort((a,b)=>S.N[b].v-S.N[a].v)[0];if(!w)return;if(S.N[w].vs&&S.N[S.N[w].vs].al)w=S.N[w].vs;
 log(`${nm(n)}が${nm(w)}に降伏した`,1,[n,w]);
 const bk=new Map(regs(n).map(i=>[i,backTo(i,w,n)]).filter(x=>x[1])),bc={};for(const z of bk.values())if(z!==w)bc[z]=(bc[z]||0)+1;for(const z in bc)log(`${nm(n)}に占領されていた${bc[z]}地域が、もとの国の${nm(z)}に戻った`,1,[n,w,z]);
 fallTo(n,w,i=>bk.get(i)||w)}
// 地域 i の兵と負傷兵が武器を置き、人口に戻る
function disarm(i){const r=S.R[i];sendOff(r.o,i,r.m+r.w);r.od=r.m=r.fm=r.w=0}
// 国 n が w に降伏してなくなり、地域 i は to(i) の領土になる
function fallTo(n,w,to){const x=S.N[n];wearWin(w,n,WEAR.end.fall);x.al=0;forget();x.su=S.t;for(const i of regs(n)){disarm(i);own(S.R[i],to(i))}
 x.vs=null;forget();warOver(n,`${nm(w)}に降伏`);unlink(n);tension(Math.min(2,.4+(V0[n]||0)/4))} // 小さな国の降伏は、滅亡と同じくらいしか世界を揺らさない

// 貢献した国がいるときの降伏。いちばん貢献した国が降伏を受ける。兵は武器を置き、戦争と同盟はすべて終わる。su:降伏した月
// 領土は取り合いが終わるまで降伏した国が持つ。自国に貢献ポイントがあれば S.dq に入れて、画面で選んでもらう。なければすぐ自動で分ける
const SUR={nap:12,rest:36}; // nap:戦った国が攻めてこない月数 rest:大戦に加わらない月数
function carveUp(n,P){const w=P[0][0],x=S.N[n],E=enemies(n),{L,back}=carve(n,P),q=draftNew(n,P,L),bc={},ask=L.length>0&&P.some(p=>p[0]===S.me);q.m=war(n,S.me)?1:0;for(const[z,k]of P)if(k>=.1||z===w)wearWin(z,n,WEAR.end.fall);for(const z of back.values())bc[z]=(bc[z]||0)+1;q.b=Object.entries(bc);
 log(`${nm(n)}が${nm(w)}に降伏した`,1,[n,w]);for(const z in bc)log(`${nm(n)}に占領されていた${bc[z]}地域が、もとの国の${nm(z)}に戻った`,1,[n,w,z]);
 for(const i of regs(n))disarm(i);x.vs=null;forget();x.su=S.t;warOver(n,`${nm(w)}に降伏`);unlink(n,`${nm(n)}の降伏により`);for(const z of E)S.nap[K(n,z)]=S.t+SUR.nap;tension(Math.min(2,.4+(V0[n]||0)/4));
 for(const[i,z]of back){disarm(i);own(S.R[i],z);if(i===seat(z)){S.N[z].cl=0;S.N[z].cap=i}}
 giveBack(landDrop(E,[n])); // コンピューターの国は、戦争中に占領した土地も、治める値打ちのない所は手放す
 if(ask)S.dq.push(q);else draftEnd(q)}
// 取り合いの結果を記録する。rest:降伏した国に残った地域の数。自国も戦っていて、貢献した国が2つ以上あるか地域が残れば、結果を S.dv=[{n,t,L:[[国,割合,ポイント,地域の数,経済力,残りのポイント]],b:[[国,戻った地域の数]],rest}] に入れ、画面が見せたら消す
function carveDone(q,rest){const n=q.n,w=q.P[0][0],cnt={},V={};for(const[i,z]of q.to){cnt[z]=(cnt[z]||0)+1;V[z]=(V[z]||0)+value(i)}
 const L=q.P.map(([z,s,p])=>[z,s,Math.round(p),cnt[z]||0,V[z]||0,q.left[z]]),got=L.filter(x=>x[3]).sort((a,b)=>b[3]-a[3]);
 if(got.length>1||got.length&&got[0][0]!==w)log(`${nm(n)}の領土は、貢献ポイントの多い国から順に取り合って分けられた(${got.slice(0,5).map(x=>`${nm(x[0])}${x[3]}地域`).join('、')}${got.length>5?`、ほか${got.length-5}か国`:''})`,1,[n,...got.map(x=>x[0])]);
 if(rest)log(`${nm(n)}は、取られずに残った${rest}地域を領土として、国を保った`,1,[n,...q.P.map(x=>x[0])]);
 if(!q.m)return;const r=[...S.wd,...S.wr].reverse().find(r=>n in r.E&&r.E[n]!==null);if(r){(r.dv=r.dv||{})[n]=got.map(x=>[x[0],x[3]]);if(rest)(r.kp=r.kp||{})[n]=rest}if(L.length>1||rest)S.dv.push({n,t:q.t,L,b:q.b,rest})}
// 取り合い q を終える。まだ番の国があれば自動で進め、取った国へ領土を移す。残った地域があれば、降伏した国はその領土で続き、なければなくなる
function draftEnd(q){const n=q.n,x=S.N[n];draftRun(q);S.dq=S.dq.filter(y=>y!==q);q.to=q.to.filter(([i,z])=>S.R[i].o===n&&S.N[z].al);for(const[i,z]of q.to){disarm(i);own(S.R[i],z)}
 const L=regs(n);if(L.length){if(S.R[x.cap].o!==n)x.cap=newCap(n,L.slice());settle(n);x.pk=1;x.v=L.reduce((a,i)=>a+value(i),0)}else{x.al=0;forget();unlink(n)}
 vc={};S.hb=1;recall();carveDone(q,L.length)}
function draftFlush(){for(const q of S.dq.slice())draftEnd(q)}
// 自国が選ぶ取り合いがあれば、画面に知らせて待つ
function* draftAsk(){if(S.dq.length){yield{dq:1};draftFlush()}}

/* ---- 反乱軍 ---- */
// もとは他国の領土だった地域(講和で得た地域、滅んだ国の地域も)では、反乱軍が出ることがある。コンピューターの国も同じ
// S.R[i] の rb:反乱軍の人数 r0:立ち上がったときの人数 rh:反乱軍だけになってからの月数 rc:次に起こりうる月 tk:いまの持ち主が手に入れた月
// p:守備が空の地域の、毎月の起こりやすさ max:1つの国で1か月に起こる確率の上限 men:人口に対して必要な守備兵 size:人口に対する反乱軍の人数[最少,くじの幅] calm:落ち着くまでの月数 hold:もとの国に戻るまでの月数 rest:鎮圧したあと、次が起こらない月数
// free:滅んだ国の地域の反乱が、国の再興を目指す一斉蜂起になる確率 all:一斉蜂起が起こる地域の数の上限 big:そのときの反乱軍の人数の倍率 nap:復活した国と、治めていた国が戦わない月数
// end:奪った戦争が終わってから、自然には反乱が起きなくなるまでの月数
const REB={end:24,free:.2,all:5,big:2.5,nap:12,p:.06,max:.5,men:.002,min:500,size:[.0008,.005],top:30000,calm:48,hold:3,rest:12,arm:.7,near:3,n:3};
// 反乱軍の進軍。立ち上がった次の月から、続いている反乱軍は、陸続きの隣の守りの薄い地域へ攻め込む。攻め込む先は、治めている国の領土(本国も)と、もとの国の土地を持つほかの国の占領地
// S.R[i].rg:攻め込んできた反乱軍の、もとの国。その土地で立ち上がった反乱軍には付かない(rebG で読む)
// p:勝てる見込みのある地域が隣にある月に、実際に攻め込む確率 part:送る人数の割合 win:相手の守備兵の強さの、この倍率を超えるときだけ攻める min:送る人数の下限
const MARCH={p:.6,part:.6,win:1,min:300};
const rebG=i=>S.R[i].rg||hm(i);
const alien=i=>hm(i)!==S.R[i].o&&heir(M[i].o)!==S.R[i].o;
const rebNeed=i=>Math.max(REB.min,Math.round(S.R[i].pop*1e6*REB.men/10)*10); // 反乱を抑えるのに十分な守備兵の数
// 今月、反乱が起こる見込み。抵抗意識が高い国の地域、手に入れて間もない地域、戦争が続く占領地で高く、守備兵と占領統治の技術で下がる
// 奪った戦争が続いているか。続いているあいだは、毎月 r.we にその月を書く。rebLeft:反乱が自然に起きなくなるまでの残りの月数。講和で得た地域は、手に入れた月から数える
const rebWar=i=>{const r=S.R[i];return!!r.oc&&S.war[K(r.o,r.oc[0])]===r.oc[1]},rebLeft=i=>{const r=S.R[i];return rebWar(i)?REB.end:Math.max(0,REB.end-(S.t-Math.max(r.tk||0,r.we||0)))};
/* ---- 広げすぎ ---- */
// もとは他国の領土だった地域(占領地)が多すぎる国ほど、軍の維持費と反乱が増える。コンピューターの国も同じ
// 占領地は、戦争中と手に入れたばかりなら1か所と数え、終戦から REB.end か月で low か所まで減る。落ち着いて残る分は、合わせて calm か所まで(free 以下にして、落ち着いた土地だけでは広げすぎにならないようにする)
// burden:数えた占領地の数 over:広げすぎの度合い。free を超えた1か所ごとに up 増え、max で止まる
// over が1のとき、維持費は pay 倍ぶん増え、反乱の起こりやすさと反乱軍の人数は2倍になる。more:over がこれだけ増えるごとに、1か月に反乱の起こりうる場所が1か所増える
// stop:コンピューターの国が、自分からは新しい戦争を始めなくなる over arm:守備兵の強さに対する反乱軍の強さ top:反乱軍の人数の上限の倍率
const OVER={free:10,up:.02,max:1.5,low:.25,calm:10,more:.1,stop:.5,arm:3,top:3,pay:2};
const burden=n=>{let b=0,c=0;for(const i of regs(n))if(alien(i)){const k=rebLeft(i)/REB.end;b+=k;c+=OVER.low*(1-k)}return b+Math.min(OVER.calm,c)},over=n=>clamp((burden(n)-OVER.free)*OVER.up,0,OVER.max);
// v:持ち主の広げすぎ(over)。国ごとにまとめて調べるときは、先に計算して渡す
function rebRisk(i,v){const r=S.R[i],n=r.o;if(!alien(i)||r.rb||(r.rc||0)>S.t||!rebLeft(i))return 0;
 return REB.p*NAT[hm(i)][3]/60*Math.max(.25,1-(S.t-(r.tk||0))/REB.calm)*clamp(1-.85*r.m/rebNeed(i),.15,1)*(rebWar(i)?1.5:rebLeft(i)/REB.end)*(1-.12*S.N[n].rs.gov)*(1+(v===undefined?over(n):v))*(1+wearFx(n,'reb'))*(1-skf(n).rb)}
// 反乱軍1人あたりの強さ。敵から流れる武器が良くなるので、持ち主の軍が強くなると、半分だけ追いつく
const rebArm=n=>REB.arm*(1+rawP(n))/2,rebWho=i=>[S.R[i].o,rebG(i)].filter(n=>S.N[n].al),rebLog=(i,x)=>log(x,rebWho(i).includes(S.me)?1:0,rebWho(i));
// 広げすぎた国では、手の回らない守備兵の弱みを突くので、反乱軍は守備兵の強さの arm×over 倍(くじ引き)より少なくならない
const armMin=(i,v)=>{const r=S.R[i],n=r.o;return OVER.arm*v*(.5+rnd()*.5)*r.m*dfP(n)*(1+.15*r.f)/rebArm(n)};
const rebMen=i=>DM.dot(DM.one(i).M,DM.between(18,50))*.7; // 立ち上がれるのは、18〜49歳の男性の7割まで
function rise(i,k=1,quiet,min=0){const r=S.R[i],P=r.pop*1e6,v=over(r.o),c=Math.round(Math.min(P*.2,rebMen(i),REB.top*k*(1+v)*(v?OVER.top:1),Math.max(min,v?armMin(i,v):0,k*(1+v)*Math.max(REB.min,P*(REB.size[0]+REB.size[1]*rnd())*NAT[hm(i)][3]/60)))/10)*10;if(c<50)return false;
 DM.leave(i,c);r.rb=r.r0=c;r.rh=0;if(!quiet)rebLog(i,`${nm(r.o)}が治める${M[i].n}で、反乱軍${fmt(c)}人が立ち上がった`);return true}
// 鎮圧に加勢する軍。地域 i に駐留している、持ち主の味方の国の部隊。反乱軍のもとの国 g の味方と、通行協定だけの国は加わらない
const rebAid=(i,g=rebG(i))=>{const n=S.R[i].o;return S.gs.length?guests(i).filter(z=>z.m>0&&z.n!==n&&z.n!==g&&friend(z.n,n)&&!friend(z.n,g)):[]};
// 反乱軍と戦う側の強さの合計 aidPow:そのうち、加勢した軍の分 rebOn:戦う部隊が残っているか
const aidPow=(i,g)=>rebAid(i,g).reduce((a,z)=>a+z.m*dfP(z.n),0),quellPow=(i,g)=>S.R[i].m*dfP(S.R[i].o)+aidPow(i,g),rebOn=i=>S.R[i].m>0||rebAid(i).length>0;
// 反乱が始まってからの、国ごとの損害(戦死と負傷)。S.R[i].ql={国:人数}
const quellLoss=i=>{const r=S.R[i],q=r.ql||{};return Object.keys(q).filter(n=>q[n]>0).sort((a,b)=>(b===r.o)-(a===r.o)||q[b]-q[a]).map(n=>`${n===r.o?'':'加勢した'}${nm(n)}軍${fmt(q[n])}人`).join('、')};
// 守備兵と加勢した軍が、反乱軍と戦う1か月分。損害は、どの軍も同じ割合で受ける。負けると、守備兵は隣の自国の地域へ、加勢した軍は自国へ退き、反乱軍だけになって hold か月たつと、もとの国の領土に戻る。もとの国が滅んでいれば、国が復活する
function rebFight(i){const r=S.R[i],n=r.o,name=M[i].n,H=rebAid(i);
 if(r.m>0||H.length){const a=quellPow(i)*(1+.15*r.f),b=r.rb*rebArm(n),kill=Math.round(r.rb*Math.min(1,.45*a/b*(.8+rnd()*.4))),rate=Math.min(.6,.2*b/a*(.8+rnd()*.4));r.ql=r.ql||{};
  for(const[z,c]of[...(r.m>0?[[r,n]]:[]),...H.map(z=>[z,z.n])]){const loss=Math.min(z.m,Math.round(z.m*rate)),[dead,w]=split(loss,c);wearHit(c,null,[0,w,0]);z.m-=loss;clean(z);slain(c,dead);hurt(i,c,w);r.ql[c]=(r.ql[c]||0)+loss}
  r.rh=0;r.rb-=kill;S.dd+=kill;tally(n,'q',kill);const say=x=>log(x,[n,rebG(i),...H.map(z=>z.n)].includes(S.me)?1:0,[...new Set([...rebWho(i),...H.map(z=>z.n)])]);
  if(r.rb<=Math.max(50,r.r0*.2)){const l=quellLoss(i),x=l?`。損害は、${l}`:'';DM.back(i,r.rb);r.rb=0;r.rc=S.t+REB.rest;say((r.rg?`${nm(n)}が、${name}に攻め込んだ${nm(r.rg)}の反乱軍を破った`:`${nm(n)}が${name}の反乱を鎮圧した`)+x);delete r.rg;delete r.ql;return}
  if(quellPow(i)<r.rb*rebArm(n)*.35){
   if(r.m>0&&nb(i).some(j=>S.R[j].o===n)){const m=r.m;retreat(n,i,{m},r.w);const d=m-Math.round(m*escP(n));slain(n,d);r.m=r.fm=r.w=0;rebLog(i,`${name}の${nm(n)}軍が反乱軍に敗れ、隣の地域へ退いた`)}
   for(const z of H)if(z.m>0){const m=Math.round(z.m*escP(z.n));if(homeward(z.n,i,{m},S.mv)<0)continue;slain(z.n,z.m-m);z.m=z.fm=0;say(`${name}で加勢した${nm(z.n)}軍が反乱軍に敗れ、${fmt(m)}人が自国へ引き揚げる`)}}
  return}
 r.rh=(r.rh||0)+1;const c=Math.min(Math.round(r.rb*.08),Math.max(0,r.r0*2-r.rb),Math.floor(r.pop*1e5),Math.floor(rebMen(i)));r.rb+=c;DM.leave(i,c);
 if(r.rh>=REB.hold)rebWin(i)}
// 反乱軍が地域 i を取り戻す
function rebWin(i){const r=S.R[i],n=r.o,g=rebG(i),name=M[i].n,home=hm(i)===g;if(regs(n).length<2)return;if(!S.N[g].al)return revive(g,i);
 const m=r.rb,who=rebWho(i);r.rb=0;capture(i,g);r.m=m;DM.join(g,m);if(!war(n,g))S.own0[i]=g;log(home?`反乱軍が${name}を${nm(n)}から解放し、${nm(g)}の領土に戻した`:`${nm(g)}の反乱軍が${name}を${nm(n)}から奪い、${nm(g)}の領土にした`,who.includes(S.me)?1:0,who)}
// 滅んだ国 g が、反乱軍の押さえた地域 i を首都にして復活する。同じ国が治める、守備兵のいない反乱中の地域も加わる。技術とスキルは滅んだときのまま。治めていた国とは、しばらく戦わない
function revive(g,i){const n=S.R[i].o,x=S.N[g],L=[i,...regs(n).filter(j=>j!==i&&S.R[j].rb&&rebG(j)===g&&!rebOn(j))].slice(0,regs(n).length-1);
 delete x.c0;delete x.rl;delete x.rt;Object.assign(x,{al:1,vs:null,vt:S.t,cap:i,cl:0,we:0,wx:undefined,law:1,pol:{},ln:{},cur:null,sv:0,dn:{},mo:0,pk:1});forget();if(S.yr&&!(g in S.yr.r)){S.yr.v[g]=0;S.yr.r[g]=0}
 for(const j of L){const r=S.R[j],m=r.rb;r.rb=0;capture(j,g);r.m=m;DM.join(g,m);S.own0[j]=g}
 if(L.includes(CAP0[g]))x.cap=CAP0[g];x.v=L.reduce((a,j)=>a+value(j),0);x.mo=Math.max(300,income(g).base*3);S.rel[K(g,n)]=-40;S.nap[K(g,n)]=S.t+REB.nap;recruit(g,x.cap);tension(1);log(`${nm(g)}が${nm(n)}から独立し、国として復活した`,1,[g,n])}
// 滅んだ国の再興を目指す一斉蜂起。i と、同じ国が治める近くの地域で、まとめて起こる
function riseAll(i,L){const g=hm(i),A=L.filter(j=>hm(j)===g).sort((a,b)=>dist(i,a)-dist(i,b)).slice(0,REB.all).filter(j=>rise(j,REB.big,true));if(A.length)rebLog(i,`滅んだ${nm(g)}の再興を目指し、${nm(S.R[i].o)}が治める${M[A[0]].n}${A.length>1?`など${A.length}地域`:''}で反乱軍${fmt(A.reduce((a,j)=>a+S.R[j].rb,0))}人が一斉に立ち上がった`),rebDecl(g,S.R[i].o,A)}
// 地域 i の反乱軍が、地域 j へ攻め込めるか。守備兵を追い出した反乱軍は、隣で戦っている同じ反乱軍に加勢もする
const marchOk=(i,j)=>{const g=rebG(i),r=S.R[j],o=r.o;return o!==g&&(o===S.R[i].o||hm(j)===g&&alien(j)&&!friend(o,g))&&(!r.rb||rebG(j)===g&&rebOn(j)&&!rebOn(i))};
// 地域 j の守備兵に、攻め込む側から見て必要な反乱軍の人数
const marchNeed=(j,g)=>{const r=S.R[j],n=r.o;return MARCH.win*quellPow(j,g)*(1+.15*r.f)/rebArm(n)},marchMen=i=>{const r=S.R[i];return r.rb?Math.floor(r.rb*MARCH.part):0};
// 攻め込む先。もとの国の土地が先で、その中では守りの弱い順。勝てる見込みのある所だけ
function marchTo(i){const c=marchMen(i),g=rebG(i),k=j=>marchNeed(j,g)-(S.R[j].rb||0);if(c<MARCH.min)return-1;const L=M[i].a.filter(j=>marchOk(i,j)&&k(j)<=c).map(j=>[j,hm(j)===g,k(j),value(j)]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]||b[3]-a[3]);return L.length?L[0][0]:-1}
// 攻め込んで、すぐに1回戦う。そのあとは、その地域で起きた反乱と同じに進む。守備兵がいないまま hold か月たつと、反乱軍のもとの国の領土になる
function march(i){const j=marchTo(i);if(j<0)return false;const a=S.R[i],r=S.R[j],g=rebG(i),o=r.o,c=marchMen(i),help=!!r.rb;a.r0=Math.round(a.r0*(1-c/a.rb));a.rb-=c;
 if(help){r.rb+=c;r.r0+=c}else{r.rb=r.r0=c;r.rh=0;if(hm(j)!==g)r.rg=g}
 rebDecl(g,o,S.R[i].o===o?[i,j]:[j]);rebLog(j,help?`${nm(g)}の反乱軍${fmt(c)}人が、${M[i].n}から${M[j].n}の反乱軍に加わった`:`${nm(g)}の反乱軍${fmt(c)}人が、${M[i].n}から${nm(o)}の${M[j].n}へ攻め込んだ`);if(rebOn(j))rebFight(j);return true}
// 地域 j のとなりにいて、攻め込んでくるおそれのある反乱軍 [地域,送ってくる人数]。多い順
const marchFrom=j=>S.R[j].rb?[]:M[j].a.filter(i=>marchMen(i)>=MARCH.min&&marchOk(i,j)).map(i=>[i,marchMen(i)]).sort((a,b)=>b[1]-a[1]);
// もとの国が g の反乱軍 c 人に攻め込まれないために必要な守備兵の数。加勢する軍の分は減る
const marchHold=(j,c,g)=>{const n=S.R[j].o;return Math.max(0,Math.ceil((c*rebArm(n)/(MARCH.win*dfP(n)*(1+.15*S.R[j].f))-(g?aidPow(j,g)/dfP(n):0)+1)/10)*10)};
// 毎月、続いている反乱を進め、残った反乱軍が隣へ攻め込んでから、国ごとに多くて1か所(広げすぎた国ではもっと多く。一斉蜂起なら数か所)で新しい反乱を起こす
function rebelStep(){for(let i=0;i<M.length;i++){if(rebWar(i))S.R[i].we=S.t;if(S.R[i].rb)rebFight(i)}
 for(const i of S.R.map((r,i)=>r.rb?i:-1).filter(i=>i>=0))if(S.R[i].rb&&rnd()<MARCH.p)march(i);
 for(const n of alive()){const v=over(n),c=1+Math.floor(v/OVER.more);for(let k=0;k<c;k++){const L=regs(n).map(i=>[i,rebRisk(i,v)]).filter(x=>x[1]>0),T=L.reduce((a,x)=>a+x[1],0);if(!T)break;if(rnd()>=Math.min(REB.max,T/c))continue;
  let z=rnd()*T;const i=(L.find(x=>(z-=x[1])<0)||L[L.length-1])[0];if(!S.N[hm(i)].al&&rnd()<REB.free)riseAll(i,L.map(x=>x[0]));else rise(i)}}rwStep()}
/* ---- 反乱軍の宣戦布告と、反乱軍への資金 ---- */
// 資金を受けた反乱と一斉蜂起では、もとの国 g の反乱軍が、治めている国 n に宣戦布告する。国どうしの戦争(S.war)とは別に記録する
// S.rw=[{g,n,t:始まった月,L:戦っている地域,k:加わった地域の数,won:手に入れた地域の数,ad:もとの国の土地でない所も手に入れた,by:資金を渡した国,c:渡した資金の合計}]
function rebDecl(g,n,L,by,c=0){let w=S.rw.find(w=>w.g===g&&w.n===n);if(!w){S.rw.push(w={g,n,t:S.t,L:[],k:0,won:0,by:null,c:0});const who=[n,g,by].filter(z=>z&&S.N[z].al);log(`${nm(g)}の反乱軍が、占領を続ける${nm(n)}に宣戦布告し、国を取り戻す戦争を始めた`,who.includes(S.me)?1:0,who)}
 for(const i of L)if(!w.L.includes(i)){w.L.push(i);w.k++}if(by){w.by=by;w.c+=c}return w}
// 毎月、取り戻した地域と鎮圧された地域を数える。同じ反乱軍が新しく立ち上がった地域も加える。戦う地域がなくなったら終わり
function rwStep(){S.rw=S.rw.filter(w=>{const{g,n,by}=w,won=w.won;rebDecl(g,n,regs(n).filter(i=>S.R[i].rb&&rebG(i)===g));w.L=w.L.filter(i=>{const r=S.R[i];if(r.o===g){w.won++;if(hm(i)!==g)w.ad=1}return r.o===n&&r.rb});
  if(!won&&w.won&&by&&S.N[by].al)addRel(by,g,FUND.joy);if(w.L.length)return true;
  const who=[n,g,by].filter(z=>z&&S.N[z].al);log(w.won?`${nm(g)}の反乱軍が${nm(n)}との戦争を終え、${w.won}地域を${w.ad?'手に入れた':'取り戻した'}`:`${nm(g)}の反乱軍と${nm(n)}の戦争は、反乱軍の敗北で終わった`,who.includes(S.me)?1:0,who);return false})}
// 国 a が、ほかの国 n の占領地にいる反乱軍へ資金を渡し、反乱を起こさせる。多く渡すほど、多くの地域で起こる。自国だけが使う
// base・v:1地域の費用(経済力1あたり v) up:地域を増やすごとの割り増し big:反乱軍の人数の倍率 win:守備兵に対する反乱軍の強さ[最少,くじの幅] rel:n との友好度の低下 joy:取り戻したときの、もとの国との友好度の上昇
const FUND={base:500,v:800,up:.15,big:2.5,win:[1.2,3],rel:20,joy:30};
// 守備兵の数は、見えないことがあるので費用や順番に使わない
const incCan=i=>{const r=S.R[i];return alien(i)&&!r.rb&&(r.rc||0)<=S.t&&r.pop*2e5>=50},incCost=i=>FUND.base+value(i)*FUND.v;
// g の反乱軍が n の中で反乱を起こせる地域。安い順。i を渡すと、その地域が先
const incList=(n,g,i)=>regs(n).filter(j=>hm(j)===g&&incCan(j)).sort((a,b)=>(b===i)-(a===i)||incCost(a)-incCost(b)||a-b);
// 反乱を起こせる反乱軍の、もとの国の一覧。地域の多い順
const incWho=n=>{const c={};for(const i of regs(n))if(incCan(i))c[hm(i)]=(c[hm(i)]||0)+1;return Object.keys(c).sort((a,b)=>c[b]-c[a])};
// 地域 L の先頭から1つ、2つ…で起こすのに必要な資金の合計
const incSum=L=>{let t=0;return L.map((i,k)=>Math.round((t+=incCost(i)*(1+FUND.up*k))/10)*10)};
function incNo(a,n,g,i){if(a===n||!S.N[n].al)return'相手がいない';if(friend(a,n))return'味方の国には使えない';if(S.N[a].dn['reb'+n])return'今月は渡し済み';const G=g?[g]:incWho(n),C=G.map(z=>incSum(incList(n,z,i))[0]).filter(x=>x);
 return!C.length?'反乱を起こせる占領地がない':S.N[a].mo<Math.min(...C)?`資金が足りない(${fmt(Math.min(...C))}から)`:''}
// 資金で武器と人が集まるので、守備兵の強さの win 倍(くじ引き)の反乱軍が立ち上がる(人口の2割まで)
const fundMin=i=>{const r=S.R[i],n=r.o;return(FUND.win[0]+FUND.win[1]*rnd())*quellPow(i)*(1+.15*r.f)/rebArm(n)};
// 自国がターンを終えたとき、ほかの国が動いて鎮圧の兵を送る前に、奇襲で守備兵を追い出した地域を取り戻す
function fundWin(){for(let i=0;i<M.length;i++){const r=S.R[i];if(r.fd===undefined)continue;if(r.fd===S.t&&r.rb&&!rebOn(i))rebWin(i);delete r.fd}}
// k:反乱を起こす地域の数
function incite(a,n,g,k,i){const no=incNo(a,n,g,i);if(no)return{ok:false,x:no};const L=incList(n,g,i).slice(0,Math.max(1,Math.floor(k))),c=incSum(L).pop(),x=S.N[a];if(x.mo<c)return{ok:false,x:'資金が足りない'};
 x.mo-=c;x.dn['reb'+n]=1;for(const j of L)rise(j,FUND.big,true,fundMin(j));const m=L.reduce((t,j)=>t+S.R[j].rb,0);addRel(a,n,-FUND.rel);log(`${nm(a)}が${nm(g)}の反乱軍に資金${fmt(c)}を渡し、${nm(n)}が治める${M[L[0]].n}${L.length>1?`など${L.length}地域`:''}で反乱軍${fmt(m)}人が立ち上がった`,0,[a,n,g].filter(z=>S.N[z].al));rebDecl(g,n,L,a,c);
 // 奇襲。すぐに1回戦う。守備兵を追い出せた地域は、月を終えたとき、鎮圧の兵が来る前に取り戻す(fundWin)
 for(const j of L){const r=S.R[j];if(rebOn(j))rebFight(j);if(r.rb)r.fd=S.t}
 return{ok:true,c,L,x:`${L.length}地域で反乱が起き、反乱軍が${nm(n)}に宣戦布告した`}}
const rebels=n=>regs(n).filter(i=>S.R[i].rb);
// 鎮圧に、あと何人いれば足りるか。加勢している軍と、向かっている兵も数える
const quellNeed=(n,i)=>{const r=S.R[i];return r.rb?Math.ceil((2.2*r.rb*rebArm(n)-aidPow(i))/dfP(n))-r.m-marching(n).reduce((a,f)=>a+(f.j===i&&!f.a?f.m:0),0):0};
// 近くの地域から、鎮圧に足りる兵を集める案。[[地域,人数,着くまでのターン]]。送る側には守備隊を残す
function quellPlan(n,i){const P=garrison(n),out=[];let q=quellNeed(n,i);if(q<=0)return out;
 const L=regs(n).filter(j=>j!==i&&!S.R[j].rb&&!locked(n,j)).map(j=>[j,Math.floor(Math.min(movable(j).m,S.R[j].m-P(j,!!threat(n,j)))),turns(j,i,n)]).filter(x=>x[1]>=100&&x[2]<=REB.near).sort((a,b)=>a[2]-b[2]||b[1]-a[1]);
 for(const[j,m,k]of L){if(q<=0||out.length>=6)break;const c=Math.min(m,Math.max(100,q));out.push([j,c,k]);q-=c}return out}
function quell(n,i){let c=0;for(const[j,m]of quellPlan(n,i)){send(j,i,{m},n);c+=m}return c}
function aiQuell(n){for(const i of rebels(n).sort((a,b)=>value(b)-value(a)).slice(0,REB.n))quell(n,i)}

/* ---- 移動 ---- */
// 1ターンで進める距離は約2000kmで、国の「速度」のスキルで伸びる。陸続きでない(海を隔てた)地域へは1ターン余計にかかり、これもスキルでなくせる。n:動かす国
const LEG=2000,SEA=1;
const LAND=(()=>{const c=M.map(()=>-1);M.forEach((_,i)=>{if(c[i]>=0)return;c[i]=i;const q=[i];while(q.length)for(const b of M[q.pop()].a)if(c[b]<0){c[b]=i;q.push(b)}});return c})();
const overseas=(i,j)=>LAND[i]!==LAND[j];
const dist=(i,j)=>arc(POS[i],POS[j]);
function arc([a,b],[c,d]){const h=Math.sin((d-b)/2)**2+Math.cos(b)*Math.cos(d)*Math.sin((c-a)/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(h)))}
const legKm=n=>LEG*skf(n).kmx,seaT=n=>SEA-skf(n).sea,legs=(km,n)=>Math.max(1,Math.ceil(km/legKm(n))),turns=(i,j,n=S.R[i].o)=>legs(dist(i,j),n)+(overseas(i,j)?seaT(n):0);
// 自国の部隊が、地域 i から海を渡って、地図の座標 (x,y) のあたりへ着くまでのターン数
const seaTurns=(i,x,y)=>typeof i==='number'?legs(arc(POS[i],geo(x,y)),S.me)+seaT(S.me):legs(arc(geo(...i),geo(x,y)),S.me); // i が [x,y] なら、海の上のそこから
// 移動できる地域と、かかるターン数
const reach=(i,n=S.R[i].o)=>new Map([...[n,...hosts(n)].flatMap(regs),...bases(n).map(b=>b.i).filter(j=>enter(n,j))].filter(j=>j!==i).map(j=>[j,turns(i,j,n)]));
const marching=n=>S.mv.filter(f=>f.n===n),men=n=>regs(n).reduce((a,i)=>a+S.R[i].m,0)+[...marching(n),...abroad(n)].reduce((a,f)=>a+f.m,0);
// 1ターンの移動はすぐ着いて来月から動ける。それより遠いと S.mv に入り、t の月に着く
// n:動かす部隊の国。i と j は、自国の領土か、通れる他国の領土
// 移動の費用。兵1人あたり m に、1000km ごとに km を足し、海を隔てていると sea 倍。引き揚げ・帰国・反乱の鎮圧にはかからない(send を直接呼ぶ)
const MVF={m:.0015,km:.002,sea:1.5,ai:.35},moveUnit=(i,j,n=S.R[i].o)=>(MVF.m+MVF.km*dist(i,j)/1000)*(overseas(i,j)?MVF.sea:1)*(1-skf(n).mv)*(pool&&pool.n===n&&pool.fee||1);
const moveFee=(i,L,n=S.R[i].o)=>L.reduce((a,{j,m})=>a+m*moveUnit(i,j,n),0);
const payMove=(n,c)=>{S.N[n].mo=Math.max(0,S.N[n].mo-c);spent(n,'v',c)};
// lim:移動に使ってよい資金。足りなければ、払える人数まで減らす
function move(i,j,pct,n=S.R[i].o,lim=S.N[n].mo){if(i===j||!enter(n,j))return false;const rm=baseRoom(n,j),mm=movable(i,n).m;if(rm<=0)return false;const u=moveUnit(i,j,n),top=Math.min(rm,Math.max(0,Math.min(lim,S.N[n].mo))/u);if(mm*pct>top)pct=top/mm;const f=take(i,pct,n);if(!f.m)return false;payMove(n,f.m*u);return send(i,j,f,n)}
// 部隊 f を i から j へ向かわせる。人数と行き先は、呼ぶ側で確かめておく
function send(i,j,f,n){const k=turns(i,j,n),a=box(i,n);sub(a,f);clean(a);if(k>1)S.mv.push({n,i,j,m:f.m,k,t:S.t+k,...(S.R[j].o===n?{}:{h:1})}); // h:他国の領土へ向かう
 else{const b=box(j,n);add(b,f,1-skf(n).qk);clean(b)}recall();return f} // 「自動車化」などのスキルがあると、着いた部隊の一部は同じ月にまた動ける
// 1つの地域の部隊を、いくつかの地域へ分けて送る。to:[[着く地域,割合(0〜100の整数)]]。合計が100に満たない分は残る
const splitMen=(m,to)=>{let c=0;return to.map(([,p])=>{const a=Math.floor(m*c/100);c=Math.min(100,c+p);return Math.floor(m*c/100)-a})};
// 送る部隊の内訳 [{j,m,cut:基地の上限で減ったか}]
function movePlan(i,to,n=S.R[i].o){const L=splitMen(movable(i,n).m,to);return to.map(([j],x)=>{const m=Math.min(L[x],enter(n,j)&&j!==i?baseRoom(n,j):0);return{j,m,cut:m<L[x]}})}
// 内訳のとおりに送る。{m:動いた兵の数,to:着く地域の一覧,c:かかった資金}。資金が足りなければ、だれも送らない
function moveSplit(i,to,n=S.R[i].o){const res={m:0,to:[],c:0},L=movePlan(i,to,n),c=moveFee(i,L,n);if(c>S.N[n].mo)return res;payMove(n,res.c=c);for(const{j,m}of L){if(!m)continue;send(i,j,{m},n);res.m+=m;res.to.push(j)}return res}
/* 敵の地域を行き先にした移動(進軍)。手前の地域まで進み、着いた月に攻撃の画面へつなぐ */
// S.od=[{i:手前の地域,j:攻める地域,t:攻められるようになる月}]。自国の分だけ。攻撃そのものは、着いてから戦術や兵の数を選んで行う
// 地域 i の部隊が攻められる敵の地域と、[手前の地域,着くまでのターン数]。0ターンなら、i からすぐ攻められる
// 隣の地域から攻めるのを優先し、海からの上陸は、陸から回ると GOAL.sea ターンより長くかかるときに選ぶ。上陸の距離は km ごとに1ターンの遠回りと同じに見る
const GOAL={sea:3,km:2000};
function goals(i,n=S.R[i].o,R=reach(i,n)){const out=new Map(),E=new Set(enemies(n));if(!E.size)return out;
 const P=[[i,0],...[...R].filter(([j])=>baseRoom(n,j)>0)],near=new Map(),put=(t,j,k,c)=>{const b=near.get(t);if(!b||c<b[2])near.set(t,[j,k,c])},foe=t=>E.has(S.R[t].o);
 for(const[j,k]of P)for(const t of nb(j))if(foe(t))put(t,j,k,k+(isSea(j,t)?.5:0)+dist(i,j)/1e6);
 const C=P.filter(([j])=>COAST[j]);for(const e of E)for(const t of regs(e))if(COAST[t])for(const[j,k]of C){const b=near.get(t),c=k+GOAL.sea;if(b&&c>=b[2])continue;if(lands(j,t))put(t,j,k,c+dist(j,t)/GOAL.km)}
 for(const[t,[j,k]]of near)out.set(t,[j,k]);return out}
// 進軍の約束を加える。部隊は moveSplit などで先に送っておく。k:手前の地域に着くまでのターン数
function goalAdd(i,j,k){const t=S.t+Math.max(1,k);if(!S.od.some(o=>o.i===i&&o.j===j&&o.t===t))S.od.push({i,j,t})}
// 着いていて、いま攻められる進軍を、攻める地域ごとにまとめる [{j,at:[手前の地域]}]
function goalReady(){const by=new Map();for(const o of S.od)if(o.t<=S.t&&war(S.me,S.R[o.j].o)&&enter(S.me,o.i)&&movable(o.i,S.me).m>0)by.set(o.j,[...new Set([...(by.get(o.j)||[]),o.i])]);return[...by].map(([j,at])=>({j,at}))}
const goalDone=j=>{S.od=S.od.filter(o=>o.j!==j||o.t>S.t)};
// 毎月の片付け。攻める相手や手前の地域を失った進軍は取りやめ、部隊はそのまま手前の地域へ向かう
function goalStep(){S.od=S.od.filter(o=>{const no=!war(S.me,S.R[o.j].o)?'交戦中の国の領土でなくなった':!enter(S.me,o.i)?`${M[o.i].n}に入れなくなった`:'';if(no)log(`${M[o.j].n}への進軍は、${no}ため取りやめになった`,1,[S.me]);return!no&&(o.t>S.t||movable(o.i,S.me).m>0)})}
// 着く月になった部隊を降ろす。行き先を失っていたら、そこから一番近い自国の地域へ向かい直す
function arrive(){const go=[],got=new Map();for(const f of S.mv){if(f.a){if(f.n!==S.me&&war(f.n,S.R[f.j].o)){go.push(f);continue}delete f.a} // 上陸へ向かう船団は、次の自分の番に着く(landing)。戦争が終わっていれば、ふつうの移動に戻す
  if(f.t>S.t){go.push(f);continue}
  if(f.q){if(f.t===S.t&&f.n===S.me)log(`${fmt(f.m)}人の部隊が、${seaName(f.q)}に着いた`,S.auto.move?0:1,[f.n]);seaPut(go,f);continue} // 海の上の行き先に着いたら、次の指示までそこで待つ
  if(enter(f.n,f.j)){const b=box(f.j,f.n);add(b,f);clean(b);if(f.n===S.me)got.set(f.j,(got.get(f.j)||0)+f.m);continue}
  const to=homeward(f.n,f.j,f,go);
  if(f.n===S.me&&to>=0)log(`${f.h?`${M[f.j].n}に入れなくなった`:`${M[f.j].n}を失った`}ため、移動中の部隊は${M[to].n}へ向かい直した`,1,[f.n])}
 S.mv=go;for(const[j,m]of got)log(`${M[j].n}に${fmt(m)}人の部隊が着いた`,S.auto.move?0:1,[S.me])}
// 地域 i にいる n の部隊 f を、一番近い自国の地域へ向かわせ、L に足す。行き先を返す
function homeward(n,i,f,L){const to=near1(n,i);if(to<0)return-1;if(f.m){const k=turns(i,to,n);L.push({n,i,j:to,m:f.m,k,t:S.t+k})}return to}
// 他国の領土にいる軍の片付け。通れなくなった国からは、自国へ引き揚げる。その地域が自国のものになっていたら、そこの部隊に加える
function recall(){if(S.hb)homeBack();baseFix();if(S.gs.length){const L=S.gs,out={};S.gs=[];for(const g of L){const h=S.R[g.i].o;if(!g.m)continue;if(h===g.n){const r=S.R[g.i];add(r,g);r.fm+=g.fm;clean(r);continue}if(enter(g.n,g.i)){S.gs.push(g);continue}
   const to=homeward(g.n,g.i,g,S.mv);if(to>=0){const o=out[g.n+h]=out[g.n+h]||{n:g.n,h,m:0,to};o.m+=g.m}}
  vc={};for(const{n,h,m,to}of Object.values(out))if(n===S.me||h===S.me)log(`${nm(h)}の領土を通れなくなり、${nm(n)}の軍${fmt(m)}人が${M[to].n}${n===S.me?'など自国の領土':'など'}へ引き揚げる`,1,[n,h])}
 baseTrim();for(const n in S.G)for(const g of S.G[n])if(g.at>=0&&!enter(n,g.at))g.at=near1(n,g.at);stayStep()}
/* ---- 駐在する援軍 ---- */
// S.sy=[{n:援軍の国,h:守る国,at:いる地域,fr:元の地域,m:人数,e:攻めてきた国}]。兵そのものは at の部隊に入っていて、ここには帰す人数だけを書く
// 駐在している国 n の部隊が i にいるか。コンピューターの国は、終戦までほかへ動かさない
const staying=(n,i)=>S.sy.some(y=>y.n===n&&y.at===i);
// t での戦いの後始末。前からいる援軍は、同じ部隊の損害と同じ割合で減る。dco:新しく駐在させる援軍
function stayFight(t,foe,took,D,s,dco){if(took){S.sy=S.sy.filter(y=>y.at!==t);return false}
 for(const y of S.sy)if(y.at===t){const c=D.co.find(z=>z.n===y.n);if(y.n===D.n)y.m*=D.m?s.d.m/D.m:0;else if(c)y.m*=c.m?s.dco[y.n].m/c.m:0}
 let any=false;for(const z of dco)for(const[i,k]of z.bk){const a=box(i,z.n),p={m:k};a.m-=k;a.fm-=k;clean(a);const b=box(t,z.n);add(b,p,true);clean(b);any=true;
  const y=S.sy.find(y=>y.n===z.n&&y.at===t&&y.fr===i&&y.e===foe);if(y)y.m+=k;else S.sy.push({n:z.n,h:D.n,at:t,fr:i,m:k,e:foe})}return any}
// 攻めてきた国との戦争が終わった援軍を、元の地域へ帰す。元の地域を失っていれば、自国の援軍はそのまま残り、同盟国の援軍は近い自国の領土へ帰る
function stayStep(){if(!S.sy.length)return;const sum={},go=[],out={};S.sy=S.sy.filter(y=>S.N[y.n].al&&S.R[y.at].o===y.h);
 for(const y of S.sy)sum[y.n+y.at]=(sum[y.n+y.at]||0)+y.m;
 for(const y of S.sy){const m=troop(y.at,y.n).m,q=sum[y.n+y.at];if(q>m)y.m*=m/q} // ほかへ動かした分は、もう帰さない
 S.sy=S.sy.filter(y=>{if(y.m<1)return false;if(war(y.n,y.e)||locked(y.n,y.at))return true;if(movable(y.at,y.n).m<Math.round(y.m)&&troop(y.at,y.n).fm)return true;go.push(y);return false}); // 今月動いた部隊は、来月に帰る
 for(const y of go){const to=S.R[y.fr].o===y.n?y.fr:y.n===y.h?-1:near1(y.n,y.at),m=Math.min(Math.round(y.m),movable(y.at,y.n).m);if(to<0||to===y.at||m<1)continue;send(y.at,to,{m},y.n);const o=out[y.n+y.at]=out[y.n+y.at]||{y,m:0,to:[]};o.m+=m;if(!o.to.includes(to))o.to.push(to)}
 for(const{y,m,to}of Object.values(out))if(y.n===S.me||y.h===S.me)log(`${nm(y.e)}との戦争が終わり、${M[y.at].n}に駐在していた${y.n===S.me?'':nm(y.n)+'の'}援軍${fmt(m)}人が、元の地域(${to.slice(0,3).map(i=>M[i].n).join('・')}${to.length>3?'など':''})へ帰る`,1,[y.n,y.h])}

/* ---- 海の上の部隊と迎撃 ---- */
// 海を渡っている部隊(船団)は S.mv にいる。上陸へ向かう船団には a:1 と k:航海の月数 が付き、t の月の自分の番に j へ上陸する
// 地図の座標 (x,y) が陸か。地図を何周していてもよい
let landR=null;
function landRings(){if(!landR){const A=WU.MAP.arcs.map(([,,d])=>{const o=[];let x=0,y=0;for(let i=0;i<d.length;i+=2)o.push([(x+=d[i])/200,(y+=d[i+1])/200]);return o}),B=p=>{const b=[1e9,1e9,-1e9,-1e9];for(const[x,y]of p){if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y}return b};
  landR=[...M.flatMap(r=>r.r.map(g=>g.flatMap(z=>z<0?A[~z].slice().reverse():A[z]))),...WU.MAP.decor.flatMap(d=>d[1])].map(p=>[B(p),p])}return landR}
// 5度のマスごとに、そこにかかる陸の輪だけを並べておく。全部の輪を調べるより速い
let landI=null;const LANDG=5;function landNear(u,y){if(!landI){landI=new Map();for(const q of landRings()){const b=q[0];for(let i=Math.floor(b[0]/LANDG);i<=Math.floor(b[2]/LANDG);i++)for(let j=Math.floor(b[1]/LANDG);j<=Math.floor(b[3]/LANDG);j++){const k=i*1e3+j;landI.has(k)?landI.get(k).push(q):landI.set(k,[q])}}}return landI.get(Math.floor(u/LANDG)*1e3+Math.floor(y/LANDG))||[]}
function onLand(x,y){
 x-=360*Math.floor((x+180)/360);for(const u of[x,x-360,x+360])for(const[b,p]of landNear(u,y)){if(u<b[0]||u>b[2]||y<b[1]||y>b[3])continue;let k=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,c]=p[i],[d,e]=p[j];if((c>y)!==(e>y)&&u<(d-a)*(y-c)/(e-c)+a)k=!k}if(k)return true}return false}
// 船団 f がいま海の上にいる所 [x,y]。港にいるか、陸の上を進んでいるあいだは null。地図の上でまっすぐ進み、陸にかかるときは、近い海にずらす
const ptC=new Map();
function fleetAt(f){if(f.p)return seaAt(f);if(!f.a&&!overseas(f.i,f.j))return null;const n=f.a?f.k+1:f.k||turns(f.i,f.j,f.n),p=(f.a?f.k:n)-(f.t-S.t);if(p<=0||p>=n)return null;const key=f.i+'|'+f.j+'|'+p+'|'+n;if(ptC.has(key))return ptC.get(key);
 const a=M[f.i],b=M[f.j],dx=b.x-a.x-360*Math.round((b.x-a.x)/360),dy=b.y-a.y;let r=null;for(let s=0;s<50&&!r;s++)for(const q of[p/n+s/50,p/n-s/50])if(q>0&&q<1&&!onLand(a.x+dx*q,a.y+dy*q)){r=[a.x+dx*q,a.y+dy*q];break}
 ptC.set(key,r);return r}
// 船団の画面で行き先を決めた部隊には、p:出た所の座標 と、q:海の上の行き先(地域へ向かうときはなく、j が行き先)が付く。q に着くと、そこで待つ
function seaAt(f){const e=Math.max(0,f.k-(f.t-S.t));if(e>=f.k)return f.q||null;const[ax,ay]=f.p,[bx,by]=f.q||[M[f.j].x,M[f.j].y],dx=bx-ax-360*Math.round((bx-ax)/360),dy=by-ay,key=[ax,ay,bx,by,e,f.k].join();if(ptC.has(key))return ptC.get(key);
 let r=null;for(let s=0;s<=50&&!r;s++)for(const w of[e/f.k+s/50,e/f.k-s/50])if(w>=0&&w<=1&&isOpen(ax+dx*w,ay+dy*w)){r=[ax+dx*w,ay+dy*w];break}ptC.set(key,r);return r}
const kmTo=(i,[x,y])=>arc(POS[i],geo(x,y));
/* 海で見える範囲。陸地の見える範囲(SEE)と同じ段階で広がり、陸の1地域先を、海では岸から EYEKM km と数える */
// もとになるのは、陸と同じく、自国の地域・他国の領土にいる自国の部隊・海外基地。海の上の自国の部隊のまわりも見える
// 海を EYEG 度のマスに分け、マスの真ん中までの近さで決める。地図の明るい海(seaEye)と、その海にいる船団が見えるか(seaSeen)は、必ず同じになる
const EYEKM=1000,EYEG=5,EYEW=360/EYEG,EYEH=54,eyeKm=n=>SEE[seeL(n)]*EYEKM,eyeCell=(x,y)=>Math.floor((x-360*Math.floor((x+180)/360)+180)/EYEG)+EYEW*Math.max(0,Math.min(EYEH-1,Math.floor((y+180)/EYEG)));
const unit=([lo,la])=>[Math.cos(la)*Math.cos(lo),Math.cos(la)*Math.sin(lo),Math.sin(la)],eyeMid=Array.from({length:EYEW*EYEH},(_,c)=>unit(geo(c%EYEW*EYEG-180+EYEG/2,Math.floor(c/EYEW)*EYEG-180+EYEG/2)));
// 地域ごとの岸の点。約80kmより細かい出入りは省く
let shoreP=null;const shore=i=>{if(!shoreP){shoreP=M.map(()=>[]);for(const[a,b,d]of WU.MAP.arcs){const j=b===-1?a:a===-1?b:-1;if(j<0||!COAST[j])continue;let x=0,y=0,l=null;for(let k=0;k<d.length;k+=2){x+=d[k];y+=d[k+1];const u=unit(geo(x/200,y/200));if(!l||u[0]*l[0]+u[1]*l[1]+u[2]*l[2]<.99992)shoreP[j].push(l=u)}}}return shoreP[i]};
const nearU=(L,u,c)=>L.some(p=>p[0]*u[0]+p[1]*u[1]+p[2]*u[2]>=c),eyeLand=n=>{regs(n);return vc['岸'+n]||(vc['岸'+n]=[...new Set([...posts(n),...bases(n).map(b=>b.i)])].flatMap(shore))},eyeSea=n=>S.mv.filter(f=>f.n===n).map(f=>fleetAt(f)).filter(Boolean).map(at=>unit(geo(...at)));
const eyeAll=n=>S.end&&n===S.me||eyeKm(n)===Infinity,eyeCos=n=>Math.cos(Math.min(Math.PI,eyeKm(n)/6371));
function seaSeen(n,[x,y]){if(eyeAll(n))return true;const L=eyeLand(n),c=eyeCell(x,y),k='海'+n+eyeKm(n)+'|'+c,q=eyeCos(n);return(vc[k]??=nearU(L,eyeMid[c],q))||nearU(eyeSea(n),eyeMid[c],q)}
// 海のマスごとに、見えるなら 1
const seaEye=n=>{if(eyeAll(n))return new Uint8Array(EYEW*EYEH).fill(1);const L=eyeLand(n),q=eyeCos(n),k='海'+n+eyeKm(n),a=vc[k]||(vc[k]=Uint8Array.from(eyeMid,u=>nearU(L,u,q)?1:0)),F=eyeSea(n);return F.length?a.map((v,c)=>v||(nearU(F,eyeMid[c],q)?1:0)):a};
const posts=n=>[...new Set([...regs(n),...abroad(n).map(g=>g.i)])];
// 他国の船団は、味方の国のものも、見える海にいるときだけ見える。ただし、自国へ上陸しに来る敵は、出航したときに知らせが出ているので、迎撃の届く所まで来れば暗い海でも見える
const fleetSeen=(n,f,at=fleetAt(f))=>!!at&&(f.n===n||seaSeen(n,at)||!!f.a&&S.R[f.j].o===n&&war(n,f.n)&&posts(n).some(i=>kmTo(i,at)<=hitKm(n)));
const fleets=n=>S.mv.map(f=>({f,at:fleetAt(f)})).filter(({f,at})=>fleetSeen(n,f,at));
/* 海の戦いの戦場。船団のいる海のマス(地図でいちばん細かい SHOREG 度のマス)と、まわりの8マスに、陸が少しでもあれば沿岸戦、すべて海なら海上戦 */
// 見るのは陸の形だけ。だれの領土か、どこから出兵したか、どこへ上陸するかは関係ない
const SHOREG=2.5;
function nearLand([x,y]){const g=SHOREG,x0=Math.floor((x+180)/g)*g-180-g,y0=Math.floor((y+180)/g)*g-180-g,w=g*3;
 for(const[b,p]of landRings())for(const d of[-360,0,360,720]){const l=x0+d,t=y0;if(b[2]<l||b[0]>l+w||b[3]<t||b[1]>t+w)continue;for(const[u,v]of p)if(u>=l&&u<=l+w&&v>=t&&v<=t+w)return true}
 for(let i=0;i<=6;i++)for(let j=0;j<=6;j++)if(onLand(x0+w*i/6,y0+w*j/6))return true; // 岸の点がなくても、陸の中や、長い岸の線がかかることがある
 return false}
const seaField=at=>nearLand(at)?'coast':'open';
// 迎撃は、陸の攻撃と同じ計算(sim)の戦い。出す地域と人数を選び、勝てば船団は全滅し、負ければ出した兵が損害を受けて引き揚げ、船団は残りで進む
// 出せるのは、hitKm 以内の沿岸の地域(「急速迎撃」のスキルがあれば内陸からも)の動ける兵。強い順に HIT.n 地域まで。出した兵は、その月はもう動けない
// どちらかの側が有利になる補正は付けない(ユーザーの指示)。違いが出るのは、人数・スキル・戦争疲労度だけ。将軍と戦術も、どちらの側にも付かない
// ai:コンピューターの国が出す、動ける兵の割合。勝てて、残る割合が pa 以上になる最小のものを選ぶ
const HIT={km:2000,n:12,fee:.01,min:20,ai:[.1,.2,.3],pa:.6};
const hitKm=n=>HIT.km+skf(n).hr;
const hunters=(n,f,at=fleetAt(f))=>!at?[]:posts(n).filter(i=>(COAST[i]||skf(n).hi)&&kmTo(i,at)<=hitKm(n)&&!locked(n,i)).map(i=>({i,m:movable(i,n).m,km:kmTo(i,at)})).filter(h=>h.m>=HIT.min).sort((a,b)=>b.m-a.m||a.km-b.km).slice(0,HIT.n);
// L:迎撃に出す部隊。hunters の一部で、m は出す人数
const huntMen=L=>L.reduce((a,h)=>a+h.m,0),huntCost=(n,L)=>huntMen(L)*HIT.fee;
// 海の上の戦い。r:乱数関数か null
function seaFight(n,f,L,r){const X={co:[],gen:null,tac:null,sp:null};return sim({...X,n,m:huntMen(L)},{...X,n:f.n,m:f.m},{terr:'sea',fort:0,sea:0,nv:[skf(n).hn,1+skf(f.n).cv]},r)}
// 見込み。p:勝率 la:味方の損害の幅 ld:負けたときに船団へ与える損害(負けないなら0)
function huntOdds(n,f,L,N=60){const am=huntMen(L);if(!am)return null;let sd=0,w=0;const rr=()=>seq(sd+=0x6D2B79F5),la=[],ld=[];for(let k=0;k<N;k++){sd=(k+1)*7919;const s=seaFight(n,f,L,rr);if(s.win)w++;else ld.push(f.m-s.d.m);la.push(am-s.a.m)}
 const q=(a,p)=>a.sort((x,y)=>x-y)[Math.floor((a.length-1)*p)]||0;return{p:w/N,label:oddsLab(w/N),am,la:[q(la,.1),q(la,.9)],ld:q(ld,.5)}}
const huntNo=(n,f)=>!S.mv.includes(f)||!fleetAt(f)?'もう海の上にいない':!war(n,f.n)?'交戦中の国ではない':!fleetSeen(n,f)?'見失った':'';
function hunt(n,f,L){if(huntNo(n,f))return null;const H=new Map(hunters(n,f).map(h=>[h.i,h]));L=L.map(({i,m})=>H.has(i)&&{...H.get(i),m:Math.floor(Math.min(m,H.get(i).m))}).filter(h=>h&&h.m>0);const x=S.N[n],fee=huntCost(n,L),am=huntMen(L);if(!am||x.mo<fee)return null;x.mo-=fee;spent(n,'s',fee);
 const s=seaFight(n,f,L,rnd),m0=f.m,cas=[0,0,0],at=fleetAt(f),nav=seaField(at),t=seaNear(at)[0]; // 戦場は、船団が消える前に決めておく
 for(const h of L){const k=Math.round(h.m*s.a.m/am),c=split(h.m-k,n),b=box(h.i,n);sub(b,h);add(b,{m:k},true);hurt(h.i,n,c[1]);clean(b);cas[0]+=c[0];cas[1]+=c[1]}
 const own=cas[0]+cas[1],d=s.win?m0:Math.min(m0,m0-s.d.m);f.m=m0-d;if(f.m<1)S.mv=S.mv.filter(q=>q!==f);
 toll(f.n,n,[d,0,0]);toll(n,f.n,cas);merit(f.n,n,d);merit(n,f.n,own);S.N[f.n].ls+=d;S.N[n].ls+=own;
 if(n===S.me)log(`${nm(f.n)}の船団${fmt(m0)}人を、${fmt(am)}人で迎え撃った。${s.win?'船団は全滅した':`敗れて引き揚げた。船団は${fmt(d)}人を失った`}(味方の損害${fmt(own)}人)`,1,[n,f.n]);
 else if(f.n===S.me)log(`${nm(n)}の${fmt(am)}人が、海を渡る自国の部隊${fmt(m0)}人を襲った。${s.win?'部隊は全滅した':`${fmt(d)}人を失ったが、退けた`}(敵の損害${fmt(own)}人)`,1,[n,f.n]);
 // fight:戦闘画面(WU.playBattle)に渡す、終わった戦いの記録。計算の途中経過をそのまま使い、最後だけ、実際に残った人数にそろえる。a が迎撃した側、d が船団 t:いちばん近い沿岸の地域(名前と景色に使う) at:船団のいた所
 const rounds=s.rounds.map(x=>x.slice()),z=rounds[rounds.length-1];if(s.win)rounds.push([am-own,0,z[2],0]);else rounds[rounds.length-1]=[am-own,f.m,z[2],z[3]];
 recall();return{win:s.win,m0,m:d,am,own,cas,left:f.m,fight:{nav,at,t,a:n,d:f.n,win:s.win,took:false,rounds,lossA:own,lossD:d,left:f.m,cas:{a:cas,d:[d,0,0]},co:[],dco:[],esc:[],gen:{},tac:null}}}
/* 海の上の部隊を動かす。自国だけが使う */
// 部隊を置ける海か。カスピ海と、地図の上下の端は除く
const isOpen=(x,y)=>{if(y<-150||y>62)return false;const[a,b]=geo(x-360*Math.floor((x+180)/360),y),lo=a/RAD,la=b/RAD;return!(lo>CASP[0]&&lo<CASP[1]&&la>CASP[2]&&la<CASP[3])&&!onLand(x,y)};
// 海の上の場所の呼び名。いちばん近い沿岸の地域で表す
const seaNear=at=>{let b=-1,d=1e9;for(let i=0;i<M.length;i++)if(COAST[i]){const k=kmTo(i,at);if(k<d){d=k;b=i}}return[b,d]},seaName=at=>{const[i,d]=seaNear(at);return`${M[i].n}の沖${d>=150?`${fmt(Math.round(d/100)*100)}km`:''}`};
// 同じ海の上で待っている同じ国の部隊は、1つにまとめる
function seaPut(L,f){const g=L.find(g=>g!==f&&g.n===f.n&&g.q&&g.t<=S.t&&f.t<=S.t&&g.q[0]===f.q[0]&&g.q[1]===f.q[1]);if(!g){L.push(f);return f}if(f.m>g.m)g.i=f.i;g.m+=f.m;if(f.ht===S.t)g.ht=S.t;return g}
// 海の上の部隊 f が、いま行き先を変えられない理由
const seaNo=f=>!S.mv.includes(f)||f.a?'動かせない':!fleetAt(f)?'まだ港にいる':f.ht===S.t?'今月は行動済み':'';
// 行き先 to:{q:[x,y]} か {j:地域}。from:出る地域の番号か、海の上の部隊。{k:着くまでのターン数,u:兵1人あたりの費用}
function seaPlan(from,to){const reg=typeof from==='number',a=reg?[M[from].x,M[from].y]:fleetAt(from),km=arc(geo(...a),to.q?geo(...to.q):POS[to.j]);return{k:legs(km,S.me)+(reg?seaT(S.me):0),u:((reg?MVF.m:0)+MVF.km*km/1000)*MVF.sea*(1-skf(S.me).mv)}}
// 海の上の部隊が入れる地域と、着くまでのターン数
const seaReach=f=>new Map([...new Set([...[S.me,...hosts(S.me)].flatMap(regs),...bases(S.me).map(b=>b.i).filter(j=>enter(S.me,j))])].filter(j=>baseRoom(S.me,j)>0).map(j=>[j,seaPlan(f,{j}).k]));
// 海の上の部隊が、いま上陸して攻められる敵の地域。1ターンで進める距離の中の海岸
const seaFoes=f=>{const at=fleetAt(f),R=legKm(S.me);return at?enemies(S.me).flatMap(regs).filter(t=>COAST[t]&&kmTo(t,at)<=R).sort((a,b)=>kmTo(a,at)-kmTo(b,at)):[]};
// 部隊を m 人だけ動かす。残りは、いまの所にとどまるか、もとの行き先へ進む。1ターンで着く所へはすぐ着き、来月から動ける。動いた部隊か、着いた地域を返す
function seaGo(from,to,m){const n=S.me,reg=typeof from==='number';if(reg?S.R[from].o!==n&&!enter(n,from):seaNo(from)||from.n!==n)return null;if(to.q?!isOpen(...to.q):!enter(n,to.j))return null;if(reg&&(!to.q||locked(n,from)))return null;
 m=Math.min(Math.floor(m),reg?movable(from,n).m:from.m,to.q?Infinity:baseRoom(n,to.j));const{k,u}=seaPlan(from,to),c=m*u;if(!(m>0)||c>S.N[n].mo)return null;const p=reg?[M[from].x,M[from].y]:fleetAt(from);payMove(n,c);
 const pk={m};if(reg){const b=box(from,n);sub(b,pk);clean(b)}else{sub(from,pk);if(from.m<1)S.mv=S.mv.filter(f=>f!==from)}
 let r;if(to.q){const t=S.t+(k>1?k:0);r=seaPut(S.mv,{n,i:reg?from:from.i,j:-1,m,k,t,p,q:to.q.slice(),ht:S.t})}
 else if(k>1)S.mv.push(r={n,i:from.i,j:to.j,m,k,t:S.t+k,p,ht:S.t,...(S.R[to.j].o===n?{}:{h:1})});
 else{const b=box(to.j,n);add(b,pk,true);clean(b);r=to.j}
 recall();return r}
// 船団の母港。出てきた地域か、失っていれば一番近い自国の地域。率いる将軍と、負傷兵の帰る所になる
const seaPort=f=>S.R[f.i].o===f.n?f.i:near1(f.n,fleetNear(f)),fleetNear=f=>seaNear(fleetAt(f))[0];
// 海の上の部隊を、attack や forecast の出兵元の形に直す。pct:出す割合
const seaSrc=(f,pct=1)=>{const m=Math.floor(f.m*pct);return[seaPort(f),1,f.n,{m,at:fleetAt(f)}]};
// 海の上の部隊 f が t へ上陸して攻める。co:一緒に戦う同盟国の出兵元。占領できなければ、生き残りは海の上へ戻る
function seaStrike(f,pct,t,co,land,gid,o){const n=S.me;if(seaNo(f)||f.n!==n||!seaFoes(f).includes(t))return null;const at=fleetAt(f),s=seaSrc(f,pct),m=s[3].m,i=s[0],src=[s,...co];if(m<1||S.N[n].mo<strikeCost(n,src,take,t))return null;
 const b=box(i,n),f0=b.fm;add(b,s[3]);sub(f,s[3]);const r=attack(n,src,t,land,gid,o);if(!r){sub(b,s[3]);clean(b);add(f,s[3]);return null}
 if(!r.took&&S.R[i].o===n){const g=S.R[i],k=Math.max(0,Math.min(g.m,g.fm-f0,m-r.cas.a[0]-r.cas.a[1]));const p={m:k};sub(g,p);g.fm-=k;clean(g);add(f,p)}
 // 残った部隊は、上陸に出た所で待つ
 if(f.m<1)S.mv=S.mv.filter(g=>g!==f);else if(!r.took||pct>=1){Object.assign(f,{j:-1,k:1,t:S.t,p:at,q:at,ht:S.t});delete f.h}
 r.sea=true;return r}
// コンピューターの国の迎撃。大きく崩れずに勝てるときだけ、月に1回、いちばん大きい船団をねらう
function aiHunt(n){let b=null;for(const f of S.mv){if(!war(n,f.n)||f.m<300||b&&f.m<=b.f.m)continue;const at=fleetAt(f);if(!fleetSeen(n,f,at))continue;const H=hunters(n,f,at);for(const p of HIT.ai){const L=H.map(h=>({...h,m:Math.floor(h.m*p)})).filter(h=>h.m>=HIT.min);if(!L.length)continue;if(huntCost(n,L)>S.N[n].mo)break;const s=seaFight(n,f,L,null);if(s.win&&s.pa>=HIT.pa){b={f,L};break}}}return b&&hunt(n,b.f,b.L)}
// 海を渡って攻めるコンピューターの国の船団。費用は出航のときに払い、近ければ次の月、遠いと約2000kmごとに1か月あとに上陸する
function sail(n,src,t){const x=S.N[n],fee=strikeCost(n,src,take,t);if(x.mo<fee)return;x.mo-=fee;const k=Math.max(...src.map(([i])=>legs(dist(i,t),n)));let m=0;
 for(const[i,p]of src){const f=take(i,p,n);if(!f.m)continue;const b=box(i,n);sub(b,f);clean(b);m+=f.m;S.mv.push({n,i,j:t,m:f.m,t:S.t+k,k,a:1})}recall();
 if(S.R[t].o===S.me)log(`${nm(n)}の船団(${fmt(m)}人)が${M[t].n}へ向かっている。${k>1?`${k}か月後`:'このターンの終わり'}に上陸してくる`,1,[n,S.me])}
// 着いた船団を上陸させる。途中で減って勝ち目がなくなっていれば引き返す
function* landing(n){const by=new Map();for(const f of S.mv)if(f.a&&f.n===n&&f.t<=S.t&&war(n,S.R[f.j].o))by.set(f.j,[...(by.get(f.j)||[]),f]);
 for(const[t,L]of by){if(!S.N[n].al||!war(n,S.R[t].o))continue;S.mv=S.mv.filter(f=>!L.includes(f));const src=L.filter(f=>f.m>0).map(f=>[f.i,1,n,{m:f.m}]),gid=genBest(n,src.map(x=>x[0]),t),g=gather(n,src,t,gid),o=S.R[t].o;
  if(!g.A.m||!sim(g.A,defender(t,[],n,n),ctxOf(t,g.sea,g.far,n,g.dirs),null).win){for(const f of L)homeward(n,t,f,S.mv);if(o===S.me)log(`${nm(n)}の船団は、${M[t].n}への上陸をあきらめて引き返した`,1,[n,o]);continue}
  const own=o===S.me&&!S.auto.def;let dt;const ask=asks(t,g,defender(t,[],undefined,n),[n]);if(ask)dt=yield{def:1,n,src,t,gid,foes:[n]};
  for(const[i,,,f]of src)add(box(i,n),f);const res=attack(n,src,t,undefined,gid,{...(dt||(own&&!ask?{help:[]}:{})),paid:1});if(res&&dt)yield{res};yield* draftAsk()}}

/* ---- 通行協定 ---- */
// 同盟国でなくても、月数と資金を決めて、通る国 g が通す国 h の領土に軍を入れられる。資金は結んだときに g が h へまとめて払う
// 協定があるあいだは、互いに宣戦できない。協定が切れると軍は自国へ帰る。期限の前に結び直すと、月数を足せる
const PMON=[1,24],PMAX=4,pend=(g,h)=>Math.max(S.t,S.ps[g+'>'+h]||0),pleft=(g,h)=>pend(g,h)-S.t;
// 1か月の相場。通す国の経済力と、通る国の経済力で決まる。友好度が高いほど安い
const passFair=(g,h,k)=>Math.max(10,Math.round(k*(20+5*Math.sqrt(S.N[h].v*S.N[g].v)+2*S.N[h].v)*clamp(1.3-rel(g,h)/125,.6,1.9)/10)*10);
// g が h を通って攻められる敵の地域があるか
const passUse=(g,h)=>regs(h).some(i=>nb(i).some(j=>war(g,S.R[j].o)));
const passNo=(g,h)=>!S.N[g].al||!S.N[h].al||g===h?'相手がいない':war(g,h)?'交戦中':friend(g,h)?'味方なので、協定がなくても通れる':'';
// 相手 w(g か h)が、k か月・資金 c の案に応じる見込み(%)
function passP(g,h,k,c,w){if(passNo(g,h))return 0;const f=passFair(g,h,k),r=rel(g,h);
 if(w===h){if(enemies(g).some(e=>friend(e,h)))return 0;return Math.round(clamp(50+r*.6+45*Math.min(1.6,c/f-1)+(enemies(g).some(e=>war(e,h))?25:0)-(enemies(g).some(e=>nap(e,h))?15:0)-Math.max(0,k-12)*1.5,0,95))}
 return passUse(g,h)&&S.N[g].mo>=c?Math.round(clamp(75+r*.2-55*(c/f-1),0,95)):0}
// w がどんな月数と資金なら応じるか。k か月に合わせて額を示す。どうしても応じないなら null
function passBack(g,h,k,w){const f=passFair(g,h,k);for(let x=1;x<=PMAX;x+=.1){const c=Math.round(f*(w===h?x:1/x)/10)*10;if(passP(g,h,k,c,w)>=80)return{k,c}}
 return w===g&&k>1&&passUse(g,h)?passBack(g,h,Math.floor(k/2),w):null}
function passDeal(g,h,k,c){S.N[g].mo-=c;S.N[h].mo+=c;spent(g,'p',c);S.ps[g+'>'+h]=pend(g,h)+k;for(const e of enemies(g))if(!war(e,h))addRel(e,h,-8);addRel(g,h,4);
 log(`${nm(g)}の軍が${nm(h)}の領土を通れる協定が結ばれた(${pleft(g,h)}か月${c?`・資金${fmt(c)}`:''})`,g===S.me||h===S.me?1:0,[g,h])}
// 自国と b の交渉。me:自国が通るなら1、b を通すなら0。1か月に PTRY 回断られると打ち切り。相手の返した案 c は、その月のうちなら必ず通る
const passTalk=(b,me)=>S.N[S.me].dn['ps'+me+b]||{k:0,c:null};
function passAsk(b,me,k,c){const[g,h]=me?[S.me,b]:[b,S.me],no=passNo(g,h),q=passTalk(b,me);k=clamp(Math.round(k),...PMON);c=Math.max(0,Math.round(c));
 if(no)return{ok:false,x:no,end:true};if(q.k>=PTRY)return{ok:false,x:'今月は交渉が打ち切られた',end:true};if(S.N[g].mo<c)return{ok:false,x:'資金が足りない',c:q.c};
 if(q.c&&q.c.k===k&&(me?c>=q.c.c:c<=q.c.c)||rnd()*100<passP(g,h,k,c,b)){passDeal(g,h,k,c);S.of=S.of.filter(o=>o.ty!=='pass'||o.f!==b);return{ok:true}}
 const n={k:q.k+1,c:passBack(g,h,k,b)};S.N[S.me].dn['ps'+me+b]=n;addRel(S.me,b,-1);return{ok:false,c:n.c,end:n.k>=PTRY}}
// 使者の示した条件から交渉を始める。その条件のままなら必ず通る
const passOpen=o=>{S.N[S.me].dn['ps0'+o.f]={k:passTalk(o.f,0).k,c:{k:o.k,c:o.c}}};
function passStep(){for(const k in S.ps){const[g,h]=k.split('>'),d=S.ps[k]-S.t,mine=g===S.me||h===S.me;if(d<=0){delete S.ps[k];if(mine)log(`${nm(g)}の軍が${nm(h)}の領土を通れる協定が切れた`,1,[g,h])}else if(d===1&&mine&&!friend(g,h))log(`${nm(g)}の軍が${nm(h)}の領土を通れる協定は、あと1か月で切れる`,1,[g,h])}}

/* ---- 共同作戦 ---- */
// 自国と味方の国が、決めた月に、敵の1つの地域を一緒に攻める約束。約束した国は、その月までに部隊を隣の地域へ集めておく
// S.jo=[{i:攻める地域,e:その持ち主,t:決行の月,z:{国:{at:[部隊を集めた地域]}}}]
// S.js={敵国:{p:{国:活躍の点},b:{国:まだ受け取っていない土地の経済力(もらいすぎなら負)},m:{国:1}}}。m は共同作戦で一緒に戦った国で、この国と自国とで賠償金や領土を分ける
const OPMAX=4,OPPIN=1.15,OPMIN=300; // 何か月先まで約束できるか、挟み撃ちの攻撃の倍率、出す部隊の最少の人数
const opAt=t=>S.jo.find(o=>o.i===t),opFit=(z,e)=>S.N[z].al&&friend(z,S.me)&&war(z,e),opOwn=z=>clamp(coShare(S.me,z)+.15,.45,.8);
const locked=(z,i)=>S.jo.some(o=>o.z[z]&&o.z[z].at.includes(i)); // 作戦のために集めた部隊。決行まで、ほかの攻撃や移動に使わない
// 今月決行する作戦と、それに加わる味方の部隊
const opNow=t=>{const o=opAt(t);return o&&o.t===S.t&&S.R[t].o===o.e&&war(S.me,o.e)?o:null};
const opSrc=o=>Object.keys(o.z).filter(z=>opFit(z,o.e)).flatMap(z=>o.z[z].at.filter(i=>movable(i,z).m>0).map(i=>[i,S.R[i].o===z?opOwn(z):1,z]));
// 作戦に出せる人数の見込み。向かっている途中の部隊も数える
const opMen=(o,z)=>Math.floor(o.z[z].at.reduce((a,i)=>a+(troop(i,z).m+S.mv.reduce((s,f)=>s+(f.n===z&&f.j===i?f.m:0),0))*(S.R[i].o===z?opOwn(z):1),0));
// z が k か月後までに集められる部隊。{at,mv:[[どこから,割合]],to:集める地域,m:人数}。足りなければ null
// 自国とは違う側から攻められる地域を優先する
function opPlan(z,t,k){const N=nb(t).filter(i=>S.R[i].o!==S.R[t].o&&!locked(z,i)),own=N.filter(i=>S.R[i].o===z),here=[...own,...N.filter(i=>S.R[i].o!==z&&troop(i,z).m>0)],p=opOwn(z),w=i=>S.R[i].o===z?p:1,base=here.reduce((a,i)=>a+troop(i,z).m*w(i),0);
 const rear=regs(z).filter(i=>!N.includes(i)&&!locked(z,i)&&movable(i).m>=500).map(i=>[i,S.N[z].cap===i?.35:threat(z,i)?.25:.6]).sort((a,b)=>movable(b[0]).m*b[1]-movable(a[0]).m*a[1]);
 let b={at:here,mv:[],to:here[0],m:base},bs=base;for(const s of N){if(!enter(z,s))continue;const L=rear.filter(([i])=>turns(i,s,z)<=k).slice(0,3),m=base+Math.min(baseRoom(z,s),L.reduce((a,[i,q])=>a+movable(i).m*q,0))*w(s),v=m*(S.R[s].o===S.me?.6:1);if(L.length&&v>bs){bs=v;b={at:[...new Set([s,...here])],mv:L,to:s,m}}}
 b.m=Math.floor(b.m);return b.m>=OPMIN?b:null}
// z と t を攻める約束ができない理由
function opNo(z,t){const e=S.R[t].o;return!S.N[z].al||z===S.me||!friend(z,S.me)?'味方の国ではない':!war(S.me,e)?'交戦していない':friend(z,e)?`${nm(e)}と友好関係にある`:barred(z,e)?QUIT:opBusy(z)?(opAt(t)&&opAt(t).z[z]?'約束済み':'ほかの共同作戦に加わっている'):opAt(t)&&opAt(t).t<=S.t?'決行の月になった':''}
const opBusy=z=>S.jo.some(o=>o.z[z]);
// 前もって頼む分、攻める場で急に出兵を頼むより応じやすい
const opChance=(z,t)=>friend(z,S.R[t].o)?0:clamp(coChance(S.me,z,t,'ask')+14,2,96);
const opWhen=(t,k)=>opAt(t)?opAt(t).t-S.t:clamp(k,1,OPMAX); // 続けて頼む国は、先に決めた月に合わせる
function opJoin(z,t,k){const e=S.R[t].o,q=opNo(z,t)?null:opPlan(z,t,k=opWhen(t,k));if(!q)return null;
 if(!war(z,e)){setWar(z,e);log(`${nm(z)}が${nm(S.me)}との共同作戦に加わり、${nm(e)}と交戦状態になった`,1,[S.me,z,e])}
 let o=opAt(t);if(!o)S.jo.push(o={i:t,e,t:S.t+k,z:{}});for(const[i,p]of q.mv)move(i,q.to,p,z);o.z[z]={at:q.at};log(`${nm(z)}と、${k===1?'来月':k+'か月後'}に${M[t].n}を一緒に攻める約束をした`,0,[S.me,z,e]);return o}
// 1つの国に頼めるのは月に1回
function opAsk(z,t,k){const x=S.N[S.me],no=opNo(z,t)||(x.dn['op'+z]?'今月はもう断られた':!opPlan(z,t,opWhen(t,k))?'その月までに部隊を集められない':'');if(no)return{ok:false,x:no};
 if(rnd()*100>=opChance(z,t)){x.dn['op'+z]=1;x.dn['no'+z]=(x.dn['no'+z]||0)+1;return{ok:false,x:`${nm(z)}に断られた`}}
 opJoin(z,t,k);recall();return{ok:true,x:`${nm(z)}が共同作戦を約束した`}}
const OPBAD=[-3,-10]; // 約束を破ったときの友好度。[決行の前に取りやめ,決行の月に攻めなかった]
function opCancel(t){const o=opAt(t);if(!o)return false;S.jo=S.jo.filter(q=>q!==o);for(const z in o.z)addRel(S.me,z,OPBAD[o.t>S.t?0:1]);log(`${M[t].n}への共同作戦を取りやめた`,0,[S.me,...Object.keys(o.z)]);return true}
// 月の始めに、続けられない作戦を片付け、決行の月になったことを知らせる
function opStep(){S.jo=S.jo.filter(o=>{const T=M[o.i].n,W=[S.me,...Object.keys(o.z)],gone=S.R[o.i].o!==o.e;if(gone||!war(S.me,o.e)){log(`${T}への共同作戦は、${gone?'持ち主が変わった':'戦争が終わった'}ため取りやめになった`,1,W);return false}
  if(o.t<S.t){for(const z in o.z)addRel(S.me,z,OPBAD[1]);log(`決行の月に攻めなかったため、${T}への共同作戦は流れ、${Object.keys(o.z).map(nm).join('・')}との友好度が下がった`,1,W);return false}
  for(const z of Object.keys(o.z))if(!opFit(z,o.e)||o.t===S.t&&!o.z[z].at.some(i=>movable(i,z).m>0)){delete o.z[z];log(`${nm(z)}は、${T}への共同作戦に加われなくなった`,1,[S.me,z])}
  const L=Object.keys(o.z);if(L.length&&o.t===S.t)log(`今月は${T}への共同作戦を決行する月。${L.map(z=>`${nm(z)}の${fmt(opMen(o,z))}人`).join('と')}が待っている`,1,W);return L.length>0})}
// 自国と味方が、別々の地域から攻め込むか
const opPin=(n,src,t)=>{const o=n===S.me&&opNow(t);return!!o&&src.some(([i,p,z=S.R[i].o])=>p>0&&o.z[z]&&src.some(([j,q,y=S.R[j].o])=>q>0&&y===n&&j!==i))};
/* 活躍に応じた分け前 */
// 1回の攻撃での活躍の割合。出した戦力を7割、受けた損害を3割で数える
function opCut(tot,lost){const L=Object.keys(tot),s=L.map(z=>strength(z,tot[z].m)),T=s.reduce((a,b)=>a+b,0)||1,H=L.reduce((a,z)=>a+lost[z],0);return Object.fromEntries(L.map((z,k)=>[z,H?.7*s[k]/T+.3*lost[z]/H:s[k]/T]))}
const opBook=e=>S.js[e]=S.js[e]||{p:{},b:{},m:{}};
// 共同作戦で取った地域 t をもらう国。もともと自分の領土だった国がいればその国、いなければ、活躍のわりにまだ受け取っていない国
function opTake(e,t,cut){const b=(S.js[e]||{b:{}}).b,due=z=>(b[z]||0)+(value(t)+.1)*cut[z];return hm(t) in cut?hm(t):Object.keys(cut).sort((x,y)=>due(y)-due(x)||(y===S.me)-(x===S.me))[0]}
// 自国の敵 e への攻撃を記録する。kill:敵の損害 w:取った地域をもらう国(取れなければ null)。戦いに加わっていない国へ返したときは、分け前に数えない
function opScore(e,t,cut,kill,w,op){if(!war(S.me,e))return;const j=opBook(e),v=value(t)+.1;for(const z in cut)if(friend(z,S.me)){j.p[z]=(j.p[z]||0)+cut[z]*(kill+(w?1000+2000*v:0));if(op){if(z!==S.me)j.m[z]=1;if(w in cut)j.b[z]=(j.b[z]||0)+v*cut[z]-(z===w?v:0)}}}
// e との戦争での活躍の割合 [[国,割合]]。共同作戦をしていなければ null
function opPart(e){const j=S.js[e];if(!j)return null;const L=[S.me,...Object.keys(j.m).filter(z=>S.N[z].al&&friend(z,S.me))],T=L.reduce((a,z)=>a+(j.p[z]||0),0);return L.length>1&&T>0?L.map(z=>[z,(j.p[z]||0)/T]):null}
// 賠償金の総額 g を、w とほかの国で分ける。[[国,額]]
const opDue=(e,w,g)=>{const P=opPart(e);return P&&P.some(p=>p[0]===w)?P.map(([z,q])=>[z,g*q]).filter(p=>p[1]>0):[[w,g]]};
/* 味方の国からの誘い */
// 同じ敵と戦う味方の国 n が、自国の部隊の隣にある敵の地域を一緒に攻めようと言ってくる
function opInvite(n){const me=S.me;if(!friend(n,me)||opBusy(n)||S.of.some(o=>o.ty==='op'))return;const E=enemies(n).filter(e=>war(me,e)&&!friend(n,e));if(!E.length||rnd()>=.15)return;
 const near=new Map();for(const i of[...regs(me),...abroad(me).map(g=>g.i)]){const m=troop(i,me).m;if(m>200)for(const j of nb(i))if(E.includes(S.R[j].o)&&seen(n,j)&&!opAt(j))near.set(j,(near.get(j)||0)+m)}
 const L=[...near].filter(([j,m])=>m>=1000).sort((a,b)=>value(b[0])-value(a[0])).slice(0,8);let b=null,bs=0;
 for(const[t,m]of L)for(let k=1;k<OPMAX;k++){const q=opPlan(n,t,k);if(!q||q.m<800)continue;const r=(q.m+m*.8)/(S.R[t].m+200),s=(value(t)+.5)*(S.N[S.R[t].o].cap===t?2:1)*Math.min(3,r)/(1+k*.15);if(r>1.4&&s>bs){bs=s;b={f:n,ty:'op',i:t,k}}}
 if(b)S.of.push(b)}

/* ---- 海外基地 ---- */
// 味方か通行協定を結んだ国の領土に、設置費と毎月の維持費を払って基地を置く。基地のある地域には、協定が切れたあとも軍を残せて、軍がいなくてもまわりが見える
// S.bs=[{n:基地を置いた国,h:土地を貸す国,i:地域,k:規模(BASEK の番号),c:毎月の維持費,t:置いた月,x:立ち退きの期限}]。1つの地域に1つ。首都には、ほかに地域のない国でだけ置ける。1つの国が置けるのは BASEN か所まで
// 味方でない貸し手との友好度が0を下回ると立ち退きを求められ、BASEX か月たっても戻らないか、BASEBAD を下回ると追い出される。戦争になったとき、地域がほかの国に渡ったとき、維持費を払えないときも失う
const BASEN=6,BASEX=2,BASEBAD=-30,baseAt=i=>S.bs.find(b=>b.i===i),bases=n=>S.bs.filter(b=>b.n===n),baseOf=(n,i)=>S.bs.find(b=>b.i===i&&b.n===n);
// 規模。m:置ける兵の上限 f:土地の値段の倍率。大きいほど設置費も維持費も高い。基地のある地域では、協定があっても上限までしか兵を置けない
const BASEK=[{n:'小',m:5000,f:1},{n:'中',m:15000,f:1.6},{n:'大',m:40000,f:2.5},{n:'特大',m:100000,f:4}],baseCap=b=>BASEK[b.k||0].m;
const baseLand=(n,i)=>Math.max(20,passFair(n,S.R[i].o,1)*(.5+.05*value(i)));
// 規模 k の、毎月の維持費と、設置費の相場
const baseRent=(n,i,k=0)=>r10(baseLand(n,i)*BASEK[k].f+BASEK[k].m*.005),baseFair=(n,i,k=0)=>r10(baseLand(n,i)*15*BASEK[k].f+BASEK[k].m*.06);
// 地域 i に、n があと何人置けるか。向かっている部隊も数える
const baseRoom=(n,i)=>{const b=baseOf(n,i);return b?Math.max(0,baseCap(b)-troop(i,n).m-S.mv.reduce((a,f)=>a+(f.n===n&&f.j===i?f.m:0),0)):Infinity};
function baseNo(n,i){const h=S.R[i].o;return h===n?'自国の領土':war(n,h)?'交戦中':!pass(n,h)?'同盟か通行協定が必要':(S.N[h].cap===i||S.N[h].rl&&S.N[h].rl.to===i)&&regs(h).length>1?'首都には置けない':baseAt(i)?'すでに基地がある':bases(n).length>=BASEN?`基地は${BASEN}か所まで`:!friend(n,h)&&rel(n,h)<0?'友好度0以上が必要':''}
// 貸す国が、設置費 c に応じる見込み(%)
function baseP(n,i,c,k=0){const h=S.R[i].o;if(baseNo(n,i)||enemies(n).some(e=>friend(e,h)))return 0;
 return Math.round(clamp(35+rel(n,h)*.7+45*Math.min(1.6,c/baseFair(n,i,k)-1)+(friend(n,h)?20:0)+(S.N[h].vs===n?40:0)+(enemies(n).some(e=>war(e,h))?20:0)-10*bases(n).filter(b=>b.h===h).length-5*k,0,95))}
// いくらなら応じるか。どうしても応じないなら null
function baseBack(n,i,k=0){const f=baseFair(n,i,k);for(let x=1;x<=3;x+=.1){const c=Math.round(f*x/10)*10;if(baseP(n,i,c,k)>=80)return c}return null}
function baseDeal(n,i,c,k=0,r=baseRent(n,i,k)){const h=S.R[i].o;S.N[n].mo-=c;S.N[h].mo+=c;spent(n,'b',c);S.bs.push({n,h,i,k,c:r,t:S.t});vc={};for(const e of enemies(n))if(!war(e,h))addRel(e,h,-8);addRel(n,h,4);
 log(`${nm(n)}が${nm(h)}の${M[i].n}に海外基地を置いた`,n===S.me||h===S.me?1:0,[n,h])}
// 自国が地域 i に基地を置く交渉。通行協定と同じく、1つの国につき1か月に PTRY 回断られると打ち切り。相手の示した額は、その月のうちなら必ず通る
const baseTalk=h=>S.N[S.me].dn['bs'+h]||{k:0,i:-1,z:0,c:null};
function baseAsk(i,c,z=0){const n=S.me,h=S.R[i].o,no=baseNo(n,i),q=baseTalk(h);c=Math.max(0,Math.round(c));if(no)return{ok:false,x:no,end:true};if(q.k>=PTRY)return{ok:false,x:'今月は交渉が打ち切られた',end:true};if(S.N[n].mo<c)return{ok:false,x:'資金が足りない',c:q.i===i&&q.z===z?q.c:null};
 if(q.c!==null&&q.i===i&&q.z===z&&c>=q.c||rnd()*100<baseP(n,i,c,z)){baseDeal(n,i,c,z);return{ok:true}}
 addRel(n,h,-1);const w={k:q.k+1,i,z,c:baseBack(n,i,z)};S.N[n].dn['bs'+h]=w;return{ok:false,c:w.c,end:w.k>=PTRY}}
// 1つ上の規模へ広げる。相場の差額を払い、維持費も差の分だけ上がる
const growCost=b=>({c:Math.max(10,baseFair(b.n,b.i,b.k+1)-baseFair(b.n,b.i,b.k)),r:Math.max(10,baseRent(b.n,b.i,b.k+1)-baseRent(b.n,b.i,b.k))});
const growNo=b=>b.k>=BASEK.length-1?'最大の規模':!friend(b.n,b.h)&&rel(b.n,b.h)<0?'友好度0以上が必要':S.N[b.n].mo<growCost(b).c?'資金が足りない':'';
function baseGrow(i){const b=baseAt(i);if(!b||growNo(b))return false;const{c,r}=growCost(b);S.N[b.n].mo-=c;S.N[b.h].mo+=c;spent(b.n,'b',c);b.k++;b.c+=r;baseLog(b,`${nm(b.n)}が${M[i].n}の基地を「${BASEK[b.k].n}」に広げた`);return true}
// 上限を超えた兵を、自国へ帰す
function baseTrim(){for(const b of S.bs){const g=troop(b.i,b.n),over=g.m-baseCap(b);if(over<=0)continue;const f={m:over};const to=homeward(b.n,b.i,f,S.mv);if(to<0)continue;sub(g,f);clean(g);baseLog(b,`${M[b.i].n}の基地に入りきらない${nm(b.n)}の軍${fmt(over)}人が、${M[to].n}へ向かう`)}}
const baseDrop=b=>{S.bs=S.bs.filter(q=>q!==b);vc={}},baseLog=(b,x)=>log(x,b.n===S.me||b.h===S.me?1:0,[b.n,b.h]);
// 基地をなくす。置いた国が引き払うか、by に貸した国を渡すと立ち退かせる
function baseClose(i,by){const b=baseAt(i);if(!b)return false;baseDrop(b);if(by===b.h){addRel(b.n,b.h,-20);baseLog(b,`${nm(b.h)}が${M[i].n}にある${nm(b.n)}の基地を立ち退かせた`)}else baseLog(b,`${nm(b.n)}が${nm(b.h)}の${M[i].n}にある基地を引き払った`);recall();return true}
// 国がなくなったり、戦争や割譲で持ち主が変わったりした基地の片付け。新しい持ち主が味方なら、そのまま借りつづける
function baseFix(){for(const b of S.bs.slice()){const o=S.R[b.i].o;if(!S.N[b.n].al||o===b.n)baseDrop(b);else if(war(b.n,o)||o!==b.h&&!friend(b.n,o)){baseDrop(b);baseLog(b,o===b.h?`${nm(o)}との戦争により、${nm(b.n)}は${M[b.i].n}の基地を失った`:`${M[b.i].n}が${nm(o)}に渡り、${nm(b.n)}はそこの基地を失った`)}else b.h=o}}
function baseBroke(n){for(const b of bases(n)){baseDrop(b);baseLog(b,`${nm(n)}は維持費を払えず、${M[b.i].n}の基地を失った`)}}
// 毎月、貸し手との関係を見る。自国が貸している基地は、自国が決めるので自動では追い出さない
function baseStep(){for(const b of S.bs.slice()){if(b.h===S.me)continue;const bad=!friend(b.n,b.h)&&rel(b.n,b.h)<0,at=`${M[b.i].n}の基地`;
  if(!bad){if(b.x){delete b.x;baseLog(b,`${nm(b.h)}との関係が戻り、${nm(b.n)}は${at}を使いつづけられることになった`)}}
  else if(rel(b.n,b.h)<BASEBAD||b.x&&S.t>=b.x){baseDrop(b);baseLog(b,`${nm(b.h)}との関係が悪くなり、${nm(b.n)}は${at}から追い出された`)}
  else if(!b.x){b.x=S.t+BASEX;baseLog(b,`${nm(b.h)}が${nm(b.n)}に${at}からの立ち退きを求めた。${BASEX}か月のうちに友好度を0以上に戻さないと、追い出される`)}}}
// コンピューターの国。敵や海に近い地域を選んで置き、空いた基地には部隊を送る
const AIB={v:5,n:2,p:.05,far:8,men:.15};
function aiBase(n){const x=S.N[n];if(!bases(n).length&&x.v<AIB.v)return;
 for(const b of bases(n))if(!troop(b.i,n).m&&!S.mv.some(f=>f.n===n&&f.j===b.i)){const i=regs(n).filter(i=>turns(i,b.i,n)<=AIB.far&&!threat(n,i)&&!locked(n,i)).sort((p,q)=>movable(q).m-movable(p).m)[0];if(i!==undefined&&movable(i).m>=2000)move(i,b.i,AIB.men,n)}
 // 手持ちと収入に見合う、一番大きい規模にする。送る兵より大きすぎるものは選ばない
 const mv=Math.max(0,...regs(n).map(i=>movable(i).m))*AIB.men;
 if(x.v<AIB.v||bases(n).length>=AIB.n)return;const H=hosts(n);if(!H.length||rnd()>=AIB.p*WU.pol.ai.sea(n))return;
 const w=i=>(nb(i).some(j=>war(n,S.R[j].o))?4:0)+(M[i].s.length?1:0)+(dist(i,near1(n,i))>LEG?1:0),L=H.flatMap(regs).filter(i=>!baseNo(n,i)).map(i=>[i,w(i)+rnd()]).sort((a,b)=>b[1]-a[1])[0];if(!L)return;
 const i=L[0],h=S.R[i].o,q=.9+rnd()*.5,inc=income(n),fit=k=>x.mo>=baseFair(n,i,k)*q*1.5&&inc.net>=baseRent(n,i,k)&&baseRent(n,i,k)<=inc.base*.08&&(!k||BASEK[k-1].m<mv);let k=BASEK.length-1;while(k>=0&&!fit(k))k--;if(k<0)return;const c=r10(baseFair(n,i,k)*q),r=baseRent(n,i,k);
 if(h===S.me){if(!S.of.length)S.of.push({f:n,ty:'base',i,c,r,k})}else if(rnd()*100<baseP(n,i,c,k))baseDeal(n,i,c,k)}
const baseBid=o=>!baseNo(o.f,o.i)&&S.R[o.i].o===S.me&&S.N[o.f].mo>=o.c; // 相手の申し込みがまだ有効か

/* ---- 大義名分 ---- */
// 攻める側に理由があるか。あれば、開戦しても当事者でない国の友好度は下がりにくく、なければ大きく下がる。奇襲で下がる分(PREP)は、大義があっても変わらない
// all:どの国も kin:攻められた国と仲のよい国(友好度30超)の、開戦で下がる友好度。[大義あり,大義なし] pal:攻められたときに助ける理由になる友好度 y:攻め込まれた恨みが続く月数 ai:コンピューターの国が、大義のある相手をねらいやすくなる倍率
const CAUSE={all:[0,8],kin:[6,20],pal:20,y:120,ai:1.25};
// S.gv={'攻められた国>攻めた国':開戦した月}。終わった戦争も、CAUSE.y か月のあいだ残す
const grudge=(n,e)=>{const t=S.gv[n+'>'+e];return t!==undefined&&S.t-t<CAUSE.y};
// a が b を攻める理由の一覧。強い順の [{k:種類,x:短い説明,s:掲げる言葉}]。b が属国なら宗主国とも戦うので、その側の国をまとめて見る
function causes(a,b){const top=S.N[b].vs&&S.N[S.N[b].vs].al?S.N[b].vs:b,E=[...new Set([b,top,...vassals(top)])].filter(z=>z!==a&&!friend(a,z)),L=[],R=E.flatMap(regs),cnt=I=>`${M[I[0]].n}${I.length>1?`など${I.length}地域`:''}`,by=I=>I.sort((p,q)=>value(q)-value(p));
 if(S.N[a].vs===b)L.push({k:'ind',x:`${nm(b)}の属国になっている`,s:'独立の回復'});
 const own=by(R.filter(i=>hm(i)===a));if(own.length)L.push({k:'land',x:`もとの自国の領土(${cnt(own)})を持っている`,s:'奪われた領土の回復'});
 const at=E.find(e=>(e+'>'+a)in S.wp);if(at)L.push({k:'told',x:`${nm(at)}から宣戦布告されている`,s:'自国の防衛'});
 // 味方か、友好国(友好度 CAUSE.pal 以上)に攻め込んだ戦争が続いているか、宣戦している
 for(const e of E){const z=alive().filter(z=>z!==a&&!E.includes(z)&&!war(a,z)&&(friend(a,z)||rel(a,z)>=CAUSE.pal)).sort((p,q)=>friend(a,q)-friend(a,p)).find(z=>((S.iv[z]||{})[e]!==undefined&&S.iv[z][e]===S.war[K(z,e)]||(e+'>'+z)in S.wp));if(z){L.push({k:'pal',x:`${friend(a,z)?'味方':'友好国'}の${nm(z)}を${war(z,e)?'攻めている':'攻めようとしている'}`,s:`${nm(z)}の救援`});break}}
 const g=E.find(e=>grudge(a,e));if(g)L.push({k:'gr',x:`${CAUSE.y/12}年以内に、${nm(g)}から攻め込まれた`,s:'侵略への報復'});
 const pl=by(R.filter(i=>hm(i)!==a&&S.N[hm(i)].al&&friend(a,hm(i))&&!E.includes(hm(i))));if(pl.length)L.push({k:'free',x:`味方の${nm(M[pl[0]].g)}のもとの領土(${cnt(pl.filter(i=>hm(i)===M[pl[0]].g))})を持っている`,s:`${nm(M[pl[0]].g)}の領土の解放`});
 if(S.co&&S.co.st&&E.includes(S.co.h))L.push({k:'coal',x:`世界の脅威として、${nm(S.co.h)}に包囲網が結ばれている`,s:'世界の脅威への対抗'});
 return L}
// 宣戦したときに掲げた大義は、準備期間のあいだに理由がなくなっても使える。S.wc={'宣戦した国>された国':{t:開戦する月,s:掲げた言葉}}
const claimed=(a,b)=>{const c=S.wc[a+'>'+b];return c&&c.t===S.wp[a+'>'+b]?c.s:null};
const causeOf=(a,b)=>claimed(a,b)||(causes(a,b)[0]||{}).s||null;

/* ---- 宣戦の準備期間と奇襲 ---- */
// 宣戦布告しても、すぐには戦争にならない。PREP.k か月の準備期間のあとに開戦する。S.wp={'宣戦した国>された国':開戦する月}。包囲網の宣戦は S.co.d に開戦する月を持つ
// 期間を待たずに攻めると「奇襲」になり、世界の国々の、攻めた国への友好度が下がる。宣戦された側が先に攻めても奇襲になる
// 奇襲で下がる友好度(ふつうの開戦で下がる分に足す) all:どの国も kin:攻められた国と仲のよい国(友好度30超) pal:攻めた国の味方 ten:緊張度
// off:コンピューターの国が、準備中に宣戦を取り消す国力の比(me は自国が相手のとき) ai:コンピューターの国が奇襲を選ぶ見込み。攻撃性が高いほど大きい
const PREP={k:3,all:15,kin:25,pal:8,ten:3,off:.8,me:1.1,ai:n=>clamp((agg(n)-30)/150,.05,.4)};
// a と b のあいだの、まだ始まっていない宣戦。{by:宣戦した国,to:された国,t:開戦する月,left:あと何か月}
const prepOf=(a,b)=>{for(const[p,q]of[[a,b],[b,a]]){const t=S.wp[p+'>'+q];if(t!==undefined)return{by:p,to:q,t,left:Math.max(0,t-S.t)}}return null};
const preps=n=>Object.keys(S.wp).map(k=>k.split('>')).filter(x=>x.includes(n)).map(([a,b])=>a===n?b:a);
// 自国の属国が宣戦されたときも、自国の戦争になるので知らせる
const prepNote=(a,b,t)=>{if([a,b].flatMap(camp).includes(S.me)||S.N[b].vs===S.me)log(`${nm(a)}と${nm(b)}は${PREP.k}か月の準備期間に入った。${2027+Math.floor(t/12)}年${t%12+1}月に開戦する`,1,[...new Set([a,b,S.me])]);
 if(helpers(a,b).includes(S.me))log(`同盟国の${nm(a)}が${nm(b)}と開戦すると、自国も参戦を求められる。参戦するかは、そのときに選べる`,1,[a,b,S.me])};
// t:準備を数え始める月。月の終わりに動くコンピューターの国は、次の月から数える
function proclaim(a,b,t=S.t){if(prepOf(a,b)||war(a,b))return false;const s=causeOf(a,b);S.wp[a+'>'+b]=t+PREP.k;if(s)S.wc[a+'>'+b]={t:t+PREP.k,s};log(`${nm(a)}が${nm(b)}に宣戦布告した`,1,[a,b]);causeNote(a,b,s);prepNote(a,b,t+PREP.k);addRel(a,b,-20);return true}
const causeNote=(a,b,s)=>log(s?`${nm(a)}は「${s}」を大義に掲げた`:`${nm(a)}の宣戦には大義名分がなく、世界の国々から批判を浴びた`,[a,b].flatMap(camp).includes(S.me)?1:0,[a,b]);
function callOff(a,b){if(!((a+'>'+b)in S.wp))return false;delete S.wp[a+'>'+b];log(`${nm(a)}が${nm(b)}への宣戦を取り消した`,1,[a,b]);return true}
// 奇襲で a が失う友好度。すでに a と戦っている国と、a の属国は変わらない
function shame(a,b){tension(PREP.ten);for(const n of alive())if(n!==a&&n!==b&&!vassalOf(n,a)&&!war(n,a))addRel(n,a,-(friend(n,a)?PREP.pal:rel(n,b)>30?PREP.kin:PREP.all))}
// 毎月、準備期間の終わった戦争を始める。条約・同盟・属国化などで戦えなくなった宣戦は消える。コンピューターの国は、仲がよくなるか、勝ち目が薄くなると取り消す
function prepStep(){for(const k in S.wc)if(S.wc[k].t!==S.wp[k])delete S.wc[k];for(const k in S.gv)if(S.t-S.gv[k]>=CAUSE.y)delete S.gv[k];
 for(const k of Object.keys(S.wp)){const[a,b]=k.split('>');if(!(k in S.wp))continue;if(!S.N[a].al||!S.N[b].al||war(a,b)){delete S.wp[k];continue}
  if(can('war',a,b,'now')){delete S.wp[k];log(`${nm(a)}と${nm(b)}の戦争は、開戦の前に避けられた`,1,[a,b]);continue}
  if(a!==S.me&&(rel(a,b)>35||hitOdds(a,b)<(b===S.me?PREP.me:PREP.off))){callOff(a,b);continue}
  if(S.t>=S.wp[k])declare(a,b,'held')}}

/* ---- 外交 ---- */
const ACT={good:'親善使節',aid:'資金援助',trade:'貿易協定',nap:'不可侵条約',ally:'同盟',call:'参戦要請',buy:'スキルを教わる',give:'スキルを教える',peace:'講和',vassal:'属国化の要求',annex:'併合',war:'宣戦布告',brk:'同盟を解消',cond:'非難'};
const pwr=n=>S.N[n].pw||1;
// 答える b は、見える範囲で a の国力を測る。v を渡すと、a が見える範囲で測った見込みになる
function chance(ty,a,b,v){const r=rel(a,b),R=v?pwr(a)/est(a,b):est(b,a)/pwr(b),x=S.N[b],c=v=>Math.round(clamp(v,0,95));
 switch(ty){case'trade':return c(35+r*.8+WU.pol.ai.pact(a,b,ty));case'nap':return c(25+r*.7+WU.pol.ai.pact(a,b,ty)-((b+'>'+a)in S.wp?40:0)+Math.min(25,Math.log2(Math.max(1,R))*8)-agg(b)*.15);
 case'ally':{const e=enemies(b).filter(z=>war(a,z)).length;return c(r*.9-25+WU.pol.ai.pact(a,b,ty)-((b+'>'+a)in S.wp?40:0)+(e?35:0)-(enemies(a).length&&!e?25:0)+(enemies(b).length?15:0))}
 case'call':return c(40+r*.5-(enemies(b).length>1?20:0));case'buy':return c(15+r*.8);
 case'peace':return c(warEdge(a,b,v?a:b)+WU.pol.ai.yes(b));
 case'vassal':return enemies(b).some(z=>friend(z,b))?0:c(Math.log2(Math.max(.1,R))*16-20-resist(b)*.55+r*.2);
 case'annex':return S.t-(x.vt||0)<12||r<20?0:c(35+r*.5-resist(b)*.25);default:return 100}}
// a が b に教えられるスキルと国の技術。b がまだ持たず、すぐに取れるものだけ
const teach=(a,b)=>[...SKS.filter(c=>has(a,c)&&!has(b,c)&&opened(b,c)),...CIVS.filter(c=>S.N[a].rs[c]>S.N[b].rs[c])].filter(c=>inLane(b,c)!==c);
// 非難。費用はかからず、1つの国に月1回。相手との友好度が COND.rel 下がるだけで、ほかの国は応じない。交戦中の相手にもできるが、味方の国にはできない
const COND={rel:10};
// 資金援助。金額は自由に決められる。友好度は、相手の経済力で決まる目安の額で AID.r 上がる。目安までは額に比例し、超えた分は伸びにくく、AID.top で止まる
const AID={min:100,r:16,top:30},aidBase=b=>Math.round(400+S.N[b].v*30),aidGain=(b,c)=>{const q=c/aidBase(b);return clamp(Math.round(AID.r*(q>1?Math.sqrt(q):q)),1,AID.top)};
// cls:スキルなら種類、資金援助なら金額
const price=(ty,a,b,cls)=>ty==='aid'?Math.max(AID.min,Math.round(+cls)||AID.min):ty==='buy'?Math.round((cls?tCost(a,cls):0)*.06)*10:ty==='annex'?Math.round(600+S.N[b].v*500):ty==='vassal'?Math.round(300+S.N[b].v*500):0;
function can(ty,a,b,cls){const x=S.N[a],y=S.N[b];if(!y.al||a===b)return'相手がいない';if(x.mo<price(ty,a,b,cls))return'資金が足りない';if(ty!=='war'&&ty!=='brk'&&x.dn[b+ty])return ty==='aid'?'今月は援助済み':ty==='good'?'今月は派遣済み':ty==='cond'?'今月は非難済み':'今月は提案済み';const w=war(a,b);
 if(ty==='cond')return y.vs===a?'自国の属国':friend(a,b)?'味方の国':'';
 if(ty==='peace')return w?'':'交戦していない';if(w)return'交戦中';const mine=y.vs===a;
 if(ty==='annex')return!mine?'属国ではない':S.t-(y.vt||0)<12?`あと${12-S.t+(y.vt||0)}か月必要`:rel(a,b)<20?'友好度20以上が必要':'';
 if(ty==='war'&&cls!=='now'&&prepOf(a,b))return`宣戦布告ずみ(あと${prepOf(a,b).left}か月で開戦)`;
 if(ty==='war')return x.vs===b?'':mine?'自国の属国':ally(a,b)?'同盟を先に解消':nap(a,b)?`条約があと${S.nap[K(a,b)]-S.t}か月`:pact(a,b)||pact(b,a)?`通行協定があと${Math.max(pleft(a,b),pleft(b,a))}か月`:sameSide(a,b)&&!sameBloc(a,b)?'大戦で同じ側':friend(a,b)?'同じ陣営':barred(a,b)?QUIT:'';
 if(ty==='trade')return trade(a,b)?'締結済み':listOf(S.tr,a).length>=6?'協定は6件まで':'';if(ty==='nap')return friend(a,b)?'すでに友好国':nap(a,b)?'締結済み':'';
 if(ty==='ally')return friend(a,b)?'すでに友好国':y.vs?'属国は独自に結べない':member(a)&&member(b)?'対立する陣営の国':'';if(ty==='brk')return!ally(a,b)?'同盟していない':sameBloc(a,b)?'同じ陣営にいる':sameSide(a,b)?'大戦で同じ側':'';
 if(ty==='call')return!ally(a,b)&&!mates(a).includes(b)?'同盟国ではない':enemies(a).some(e=>!war(b,e)&&!friend(b,e)&&!barred(b,e))?'':enemies(a).some(e=>barred(b,e))?QUIT:'要請する戦争がない';
 if(ty==='vassal')return x.vs?'自国が属国のあいだは求められない':mine?'すでに属国':y.vs?'他国の属国':ally(a,b)||sameBloc(a,b)||sameSide(a,b)?'味方の国には求められない':'';
 if(ty==='buy')return cls&&teach(b,a).includes(cls)?'':'教わるスキルがない';if(ty==='give')return cls&&teach(a,b).includes(cls)?'':'教えるスキルがない';return''}
function setWar(a,b){if(a===b||war(a,b)||!S.N[a].al||!S.N[b].al)return;if(mates(a).includes(b))blocOut(b,'',true);for(const x of[b,a])if(sameSide(a,b))delete S.bj[S.N[x].vs||x];const k=K(a,b);wearOpen(a);wearOpen(b);S.war[k]=S.t;ec={};delete S.al[k];delete S.nap[k];delete S.tr[k];forget();delete S.ps[a+'>'+b];delete S.ps[b+'>'+a];delete S.wp[a+'>'+b];delete S.wp[b+'>'+a];S.due=S.due.filter(d=>K(d.f,d.to)!==k);const rl=Math.round(rel(a,b));addRel(a,b,-60);if(a===S.me||b===S.me){const e=a===S.me?b:a,l=S.wr.length;warOpen(e,S.t);newsOpen(e,S.wr.length===l,rl)}}
// a が b に宣戦すると、a の側で参戦する国々。同盟国と陣営の仲間のうち、b の味方や、b と条約・通行協定のある国、すでに b と戦っている国を除く。コンピューターの国は必ず続き、自国は参戦するかを選べる
const overlord=n=>S.N[n].vs&&S.N[S.N[n].vs].al?S.N[n].vs:n,helpers=(a,b)=>{const top=overlord(b);return backers(a).filter(m=>S.N[m].al&&!can('war',m,b,'now')&&!can('war',m,top,'now'))};
// out:降伏した大戦に戻ることになる国か。味方でも加わらず、断ったことにもならない
// 戦争を始める。how:held 準備期間が終わった、sneak 期間を待たない奇襲、なし 前触れなしの開戦
function declare(a,b,how){const told=(a+'>'+b)in S.wp,why=causeOf(a,b);delete S.wc[a+'>'+b];delete S.wc[b+'>'+a];delete S.wp[a+'>'+b];delete S.wp[b+'>'+a];if(how==='sneak'){log(`${nm(a)}が準備期間を待たずに${nm(b)}へ奇襲をかけ、各国からの評価を落とした`,1,[a,b]);shame(a,b)}
 if(S.N[a].vs===b){S.N[a].vs=null;forget()}tension(1+Math.min(5,S.N[b].v/4));log(how==='held'||told?`${nm(a)}と${nm(b)}の戦争が始まった`:`${nm(a)}が${nm(b)}に宣戦布告した`,1,[a,b]);if(!told)causeNote(a,b,why);
 const top=overlord(b),H=helpers(a,b),MA=mates(a),A=[a,...vassals(a)],B=[...new Set([b,top,...vassals(top)])].filter(z=>z!==a),X=member(a),Y=member(top),two=!!X&&!!Y&&X!==Y&&!bigWar(X,Y),way=two?bigWay(a,top):null,big=two?!firstBig():!!X&&!!Y&&X!==Y,out=(m,e)=>barred(m,e)||!!way&&quitWar(m),C=()=>S.co&&S.co.w&&S.co.h===a&&S.co.m.includes(S.me)&&b!==S.me?{by:a,to:b,co:1}:{by:a,to:b,cs:why||'',...(how?{[how==='held'?'hd':'sn']:1}:{})};let ask=null;
 // 陣営の国が別の陣営の国を攻めると、両方の陣営の大戦になる。大戦がすでにあれば、新しい大戦にはせず、両方の陣営がその大戦のそれぞれの側に加わる(way)
 const fresh=way&&[[X,way[0]],[Y,way[1]]].filter(([x,w])=>sideOf(x.h)!==w);
 if(way)cued(C(),()=>{for(const z of new Set([b,top]))if(!war(a,z)){setWar(a,z);if(camp(b).includes(z))invade(z,a)}takeSide([a],way[0])});
 if(big||way){if(big)bigWarOn(X,Y);for(const m of X.m.slice())if(m!==a&&!out(m,top)&&!friend(m,top)&&!war(m,top)&&!(way&&sideOf(m)===way[1])){if(m===S.me)ask={f:a,ty:'join',e:top,on:1};else if(rnd()*100<follow(m,a,way&&way[0]))A.push(m,...vassals(m));else blocOut(m,`${nm(m)}が参戦を拒み、${X.n}を脱退した`)}}
 // 宣戦した国の同盟国。大戦では、陣営の加盟国は上で決めたとおりにする
 const J=H.filter(m=>!A.includes(m)&&!out(m,top)&&!((big||way)&&MA.includes(m))&&!(way&&sideOf(m)===way[1]));
 if(J.includes(S.me))ask={f:a,ty:'join',e:top,on:1};const JA=J.filter(m=>m!==S.me);if(JA.length){A.push(...JA.flatMap(camp));log(`${JA.map(nm).join('、')}が${nm(a)}側で参戦した`,1,[...JA,a,b])}
 for(const al of backers(top))if(!friend(al,a)&&!B.includes(al)&&!war(al,a)&&!out(al,a)){const mate=Y&&Y.m.includes(al);if(al===S.me){ask={f:top,ty:'join',e:a};continue}if(mate){if(rnd()*100<follow(al,top,way&&way[1])){B.push(al,...vassals(al));if(!big&&!way)log(`${nm(al)}が${nm(top)}側で参戦した`,1,[al,a])}else blocOut(al,`${nm(al)}が参戦を拒み、${Y.n}を脱退した`);continue}if(rnd()*100<55+rel(al,top)*.4){B.push(al,...vassals(al));log(`${nm(al)}が${nm(top)}側で参戦した`,1,[al,a])}else if(rel(al,top)<50)delete S.al[K(al,top)]}
 // 包囲網の相手が加盟国を攻めたら、全加盟国が加わる
 if(S.co&&S.co.st&&S.co.h===a&&S.co.m.includes(b)){S.co.w=1;for(const m of S.co.m)if(!B.includes(m)&&!out(m,a)&&!friend(m,a)){B.push(m);if(m===S.me)log(`包囲網の約束により、${nm(m)}も${nm(a)}と交戦状態になった`,1,[m,a])}}
 cued(C(),()=>{const V=camp(b);for(const p of A)for(const q of B)if(!friend(p,q)||(p===a&&(q===b||q===top))){const was=war(p,q);setWar(p,q);if(!was&&war(p,q)&&V.includes(q))invade(q,p)}});patrNote();
 if(big){tagSide(A,X);tagSide(B,Y)}
 if(way){const me=S.me,in2=L=>[...new Set(L)].filter(n=>n!==me||n===a||n===top);cued([a,top].some(n=>camp(n).includes(me))?C():{mute:1},()=>{takeSide([top],way[1]);takeSide(in2([...A,...X.m]),way[0]);takeSide(in2([...B,...Y.m]),way[1])});
  for(const[x,w]of fresh)log(`${x.n}が、${sideNm(w)}の側で${wwName()||'大戦'}に加わった`,1,[...new Set([...x.m,...way.map(z=>z.h),...(way.includes(sideOf(me))?[me]:[])])]);strain(X,-15);strain(Y,-15);S.bh[BK(X,Y)]=40;tension(3);
  if(!ask)for(const[x,w]of[[X,way[0]],[Y,way[1]]])if(x.m.includes(me)&&sideOf(me)!==w)wwAsk(w)}
 if(ask){const L=(way?foesL(way[ask.on?0:1]):ask.on?B:A).filter(z=>!friend(z,S.me));if(L.some(z=>!war(z,S.me)))S.of.push({...ask,...(big||way||L.length>1?{L}:{})})} // L:敵になる国
 for(const n of alive())if(n!==a&&!A.includes(n)&&!B.includes(n))addRel(n,a,-CAUSE[rel(n,b)>30?'kin':'all'][why?0:1])}
// 講和。条件 T(下の「講和会議」)がなければ、占領した地域がそのまま領土になるだけ
// 陣営に入っている国の講和は、同じ相手と戦う加盟国の全員に及ぶ。大戦なら、どの加盟国がまとめても大戦全体が終わる
const camp=n=>[n,...vassals(n)];
// n が e と講和するとき、n と一緒に戦いを終える国々(属国を除く)。大戦なら n の側の全員、ほかの戦争なら e と戦っている加盟国
const team=(n,e)=>{const q=member(n);return!q?[n]:sideOf(n)===q&&bigWar(q,sideOf(e))?sideN(q):[n,...mates(n).filter(m=>war(m,e))]};
// a と b の講和で、ともに戦いを終える国々。W:大戦を終わらせる2つの陣営 mine:加盟せずに参戦した自国がついている陣営(投票できない自国は、講和に加わるかをあとで選ぶ)
function sides(a,b){const x=member(a),y=member(b),W=bigWar(x,y)&&sideOf(a)===x&&sideOf(b)===y?[x,y]:null,mine=W&&W.find(w=>S.bj[S.me]===w.id&&!w.m.includes(S.me)),all=(n,e)=>[...new Set(team(n,e).filter(m=>!mine||m!==S.me).flatMap(camp))];return{W,mine,A:all(a,b),B:all(b,a)}}
/* 講和の投票 */
// 陣営に入っている国 n が e との講和をまとめると、e の側と戦っている加盟国の多数決にかける。同数なら盟主の票で決まる。戦っている加盟国が n だけなら、投票はない
// ok:賛成に必要な点 luck:国ごとの考えの違いの幅
const VOTE={ok:15,luck:6};
// 加盟国 m が、n のまとめた条件 T(n から見た形)の講和に賛成する度合い。負けているほど、戦いが長く疲れているほど、n と仲がよいほど大きい。国力は w の国から見える範囲で測る
function wish(m,n,e,T,A,B,w=m){const pow=L=>L.reduce((a,o)=>a+est(w,o),0),sc=surrenderParts(m),d=S.t-Math.min(S.t,...B.filter(o=>war(m,o)).map(o=>S.war[K(m,o)]));
 return-10+clamp(Math.log2(pow(B)/Math.max(1,pow(A)))*12,-30,30)+sc.lost*70-surrenderParts(e).lost*30+wearWant(sc.we)+Math.min(25,d*1.2)+rel(m,n)*.2+(S.ww&&wwOpen()&&bigWar(member(n),member(e))?WW.sway:0)+(T.vs<0?-30:isDemand(T)?10:isYield(T)?-5:0)+(seq(CODES.indexOf(m)*7919+(S.war[K(n,e)]||0)*31+CODES.indexOf(e))*2-1)*VOTE.luck}
// n の陣営の投票。{b:陣営,n:まとめた国,e:相手,L:[{n:加盟国,y:賛成か(自国がこれから投票するなら null)}]}。投票がいらなければ null
function ballot(n,e,T,w){const b=member(n);if(!b||T.vs&&wwHold(n,e))return null;const A=team(n,e).flatMap(camp),B=team(e,n).flatMap(camp),V=A.filter(m=>b.m.includes(m)&&(m===n||B.some(o=>war(m,o))));if(V.length<2)return null;
 return{b,n,e,L:V.map(m=>({n:m,y:m===n||(m===S.me?null:wish(m,n,e,T,A,B,w)>=VOTE.ok)}))}}
const yeas=v=>v.L.filter(x=>x.y).length;
function passed(v){const k=yeas(v)*2,c=v.L.find(x=>x.n===v.b.h);return k===v.L.length?!c||!!c.y:k>v.L.length}
const voteX=v=>`賛成${yeas(v)}・反対${v.L.length-yeas(v)}`,voteWho=v=>[...new Set([v.n,v.e,...v.b.m.filter(m=>m===S.me)])];
const voteOk=v=>log(`${v.b.n}は投票で、${nm(v.e)}との講和を認めた(${voteX(v)})`,voteWho(v).includes(S.me)?1:0,voteWho(v));
// 否決。まとめた国と反対した国の仲が悪くなり、亀裂が少し広がる
function voteNo(v){strain(v.b,3);for(const x of v.L)if(!x.y)addRel(x.n,v.n,-3);log(`${v.b.n}は投票で、${nm(v.n)}がまとめた${nm(v.e)}との講和を否決した(${voteX(v)})`,voteWho(v).includes(S.me)?1:0,voteWho(v))}
// 他国どうしの a と b がまとめた講和を、両方の陣営の投票にかける。どちらも認めれば講和する。自国に票があるときは、自国の投票(S.of の vote)を待つ
function settleBy(a,b,T){if(wwHold(a,b))return;const V=[ballot(a,b,T),ballot(b,a,flip(T))].filter(Boolean),mine=V.find(v=>v.L.some(x=>x.n===S.me)),no=V.find(v=>v!==mine&&!passed(v));if(no)return voteNo(no);
 if(mine){if(!S.of.some(o=>o.ty==='vote'))S.of.push({f:mine.n,ty:'vote',e:mine.e,T:mine.n===a?T:flip(T)});return}
 V.forEach(voteOk);peace(a,b,T)}
// 自国の投票。結果が出ると、反対した自国も従う
const voteOn=o=>war(o.f,o.e)&&!wwHold(o.f,o.e)?ballot(o.f,o.e,fitTerms(o.f,o.e,o.T)):null;
function castVote(o,yes){const v=voteOn(o);if(!v)return null;for(const x of v.L)if(x.n===S.me)x.y=yes;const ok=passed(v);if(ok){voteOk(v);peace(o.f,o.e,fitTerms(o.f,o.e,o.T))}else voteNo(v);return{ok,v}}
/* 終戦のときの返還 */
// 国々 X と Y の戦いが終わるとき、Y が占領していて、もとの国に戻る地域 [[地域,もとの国]]。自国の講和なら自国と味方のすべての国の地域、ほかの国の講和なら、その国が味方のときのその国の地域。どちらも、講和する国の立場が優勢なときだけ戻る(lead:講和をまとめた国。自国の陣営の仲間がまとめたときは、その国の立場で決まる。win:false なら、優勢でないので戻らない地域を返す)。前の講和で持ち主が決まった地域(own0)は戻らない
const owedBy=(X,Y,win=true,lead=S.me)=>{if(!X.some(n=>friend(n,S.me)))return[];const memo={},mine=X.includes(S.me),fav=(o,n)=>memo[n+o]??=favor(o,n);
 return Y.filter(o=>!friend(o,S.me)).flatMap(regs).map(i=>[i,S.own0[i]]).filter(([i,z])=>z!==S.R[i].o&&S.N[z].al&&friend(z,S.me)&&(mine||X.includes(z))&&fav(S.R[i].o,mine?lead:z)===win)};
// 国 o との会議で、国 n の立場が FAVOR を超えて優勢か。画面に出す立場と同じく、n から見える範囲で測る
const FAVOR=20,standing=(o,n=S.me)=>talkEdge(n,o,n)-talkEdge(o,n,n),favor=(o,n)=>standing(o,n)>FAVOR;
const owed=(a,b,win)=>{const{A,B}=sides(a,b);return owedBy(A,B,win,a)},missed=(a,b)=>owed(a,b,false);
// 戻る地域を文にする。もとの国ごとに1行
const owedText=(L,end='戻る')=>[...new Set(L.map(x=>x[1]))].map(z=>{const R=L.filter(x=>x[1]===z).map(x=>x[0]);return`占領されて${end==='戻る'?'いる':'いた'}${nm(z)}の${R.slice(0,4).map(i=>M[i].n).join('・')}${R.length>4?`など${R.length}地域`:''}は、もとの国に${end}`});
// 地域を返す。首都を占領地に移していた国は、残りの地域へ首都を移す。最後の1地域は返さない。返した分を文にして返す
function giveBack(L){const cap=([i])=>S.N[S.R[i].o].cap===i,done=[];for(const[i,z]of L.slice().sort((p,q)=>cap(p)-cap(q))){const o=S.R[i].o,x=S.N[o],rest=regs(o).filter(j=>j!==i);if(S.own0[i]!==z||!rest.length)continue;if(x.cap===i)x.cap=newCap(o,rest);cede(i,z);done.push([i,z,o])}
 const t=owedText(done,'戻った');if(t.length)log(`終戦により、${t.join('。')}`,1,[...new Set(done.flatMap(d=>[d[1],d[2]]))]);return t}
// 自国が持っている、もとは同盟国(同じ陣営の国も。属国は除く)の地域 i の、もとの国。なければ null
const allied=z=>S.N[z].al&&z!==S.me&&(ally(z,S.me)||sameBloc(z,S.me))&&!vassalOf(z,S.me)&&!vassalOf(S.me,z);
const allyHome=i=>hm(i)===S.me?null:[S.own0[i],hm(i)].find(allied)||null;
const heldBack=()=>regs(S.me).map(i=>[i,allyHome(i)]).filter(x=>x[1]);
const heldText=(L,end='戻る')=>owedText(L,end).map(x=>x.replace(/^占領されて(いる|いた)/,end==='戻る'?'自国が持つ':'自国が持っていた'));
// 自国の戦争が終わると(S.hb)、持っている同盟国の地域を返す。部隊と将軍はそこに駐留し、負傷兵は自国で療養する
function homeBack(){delete S.hb;const n=S.me,x=S.N[n],done=[];if(!x.al)return;for(const[i,z]of heldBack().sort((p,q)=>(x.cap===p[0])-(x.cap===q[0]))){const r=S.R[i],rest=regs(n).filter(j=>j!==i),{m,fm,w}=r;if(!rest.length)continue;if(x.cap===i)x.cap=newCap(n,rest);
  own(r,z);r.od=0;r.m=0;r.fm=0;S.own0[i]=z;S.R[near1(n,i)].w+=w;if(m){const g=box(i,n);g.m+=m;g.fm+=fm}if(i===seat(z)){S.N[z].cl=0;S.N[z].cap=i}done.push([i,z])}
 vc={};const t=heldText(done,'戻った');if(!t.length)return;log(`終戦により、${t.join('。')}`,1,[n,...new Set(done.map(d=>d[1]))]);const r=S.wd[S.wd.length-1];if(r&&r.e===S.t&&Object.values(r.E).includes('講和'))(r.x=r.x||[]).push(...t)}
function peace(a,b,T){const{W,mine,A,B}=sides(a,b);wearPeace(a,b,A,B,T);const bk=[...owedBy(A,B,true,a),...owedBy(B,A,true,b)],x=T?termText(a,b,T):[],[win,los]=T&&T.g<0?[b,a]:[a,b],due=T&&T.g?opDue(los,win,Math.abs(T.g)):[]; // 賠償金は、共同作戦をした国にも活躍に応じて分ける
 for(const[z,c]of due)if(z!==win)x.push(`賠償金のうち${fmt(c)}は、活躍に応じて${nm(z)}が受け取る`);
 if(x.length&&(a===S.me||b===S.me))for(const r of S.wr)if(fighting(r,a===S.me?b:a)){(r.x=r.x||[]).push(...x);const d=isDemand(T),y=isYield(T);r.xs=d===y?0:d===(a===S.me)?1:-1} // xs:自国が得をした条件なら1、譲った条件なら-1
 const foe=a===S.me?b:b===S.me?a:null,my=foe&&S.wr.find(r=>fighting(r,foe)); // 自国の戦争の記録
 for(const p of A)for(const q of B){const k=K(p,q);if(k in S.war){endWar(k,`${nm(a)}と${nm(b)}の講和により`);S.nap[k]=S.t+12;addRel(p,q,20);if(p===S.me||q===S.me)warOver(p===S.me?q:p,'講和')}}
 freeAll(p=>A.includes(p.by)&&B.includes(p.o)||B.includes(p.by)&&A.includes(p.o),`${nm(a)}と${nm(b)}の講和により`);
 if(T){for(const i of T.take)cede(i,a);for(const i of T.give)cede(i,b);for(const[z,c]of due)S.due.push({f:los,to:z,c:c/DUEN,k:DUEN})}
 const bt=giveBack(bk);if(my&&bt.length)(my.x=my.x||[]).push(...bt);
 bt.push(...giveBack([...landDrop(A,B),...landDrop(B,A)]));
 for(const n of[...A,...B])if(!enemies(n).length)settle(n);tension(-3);log(`${nm(a)}と${nm(b)}が講和した。${x.map(l=>l+'。').join('')}${bt.length?'ほかの':''}占領した地域はそのまま領土になる`,1,[a,b]);
 if(!W)return void sideTrim();const k=BK(...W),L=mine&&sideN(W.find(w=>w!==mine));if(k in S.bw){delete S.bw[k];S.bh[k]=20;if(!S.ww||S.ww.k!==k)log(`${W[0].n}と${W[1].n}の大戦が終わった`,1,[...W[0].m,...W[1].m])}
 sideTrim();if(mine&&L.flatMap(camp).some(e=>war(e,S.me)))S.of.push({f:mine.h,ty:'bpeace',L})}
// 加盟せずに参戦した自国が、投票で決まった大戦の講和に加わる。L:相手の側の国
function followPeace(L,f){const A=camp(S.me),B=L.flatMap(camp).filter(e=>S.N[e].al),bk=[...owedBy(A,B),...owedBy(B,A)];let c=0;for(const p of A)for(const q of B){const k=K(p,q);if(!(k in S.war))continue;c++;endWar(k,'大戦の講和により');S.nap[k]=S.t+12;addRel(p,q,10);if(p===S.me)warOver(q,'講和')}
 if(!c)return;freeAll(p=>A.includes(p.by)&&B.includes(p.o)||B.includes(p.by)&&A.includes(p.o),'大戦の講和により');giveBack(bk);giveBack([...landDrop(A,B),...landDrop(B,A)]);for(const n of[...A,...B])if(!enemies(n).length)settle(n);log(`${nm(S.me)}も${nm(f)}のまとめた講和に加わった`,1,[S.me,f])}
// 講和後は今の領土を基準にする
function settle(n){for(let i=0;i<M.length;i++)if(S.own0[i]===n&&S.R[i].o!==n&&!war(S.R[i].o,n))S.own0[i]=S.R[i].o;for(const i of regs(n))S.own0[i]=n;S.N[n].cl=0}
function act(ty,a,b,cls){const z=act0(ty,a,b,cls);recall();return z}
function act0(ty,a,b,cls){const no=can(ty,a,b,cls);if(no)return{ok:false,x:no};const x=S.N[a],y=S.N[b],c=price(ty,a,b,cls);if(ty!=='war'&&ty!=='brk')x.dn[b+ty]=1;
 const p=chance(ty,a,b);if(ty==='war'){if(cls==='now')declare(a,b,'sneak');else proclaim(a,b);return{ok:true,x:cls==='now'?`${nm(b)}に奇襲をかけ、戦争になった`:`${nm(b)}に宣戦布告した。${PREP.k}か月後に開戦する`}}
 if(ty==='good'){const d=6+Math.floor(rnd()*7);addRel(a,b,d);return{ok:true,x:`友好度が${d}上がった`}}
 if(ty==='cond'){const r=rel(a,b);addRel(a,b,-COND.rel);log(`${nm(a)}が${nm(b)}を非難した`,0,[a,b]);return{ok:true,x:`${nm(b)}を非難した${rel(a,b)<r?`。友好度が${r-rel(a,b)}下がった`:''}`}}
 if(ty==='aid'){const r=rel(a,b);x.mo-=c;y.mo+=c;addRel(a,b,aidGain(b,c));log(`${nm(a)}が${nm(b)}に資金${fmt(c)}を援助した`,0,[a,b]);return{ok:true,x:`資金${fmt(c)}を援助${rel(a,b)>r?`し、友好度が${rel(a,b)-r}上がった`:'した'}`}}
 if(ty==='give'){gain(b,cls);addRel(a,b,18);return{ok:true,x:'スキルを教え、友好度が18上がった'}}
 if(ty==='brk'){delete S.al[K(a,b)];forget();S.nap[K(a,b)]=S.t+3;addRel(a,b,-30);return{ok:true,x:'同盟を解消した。3か月は攻撃できない'}}
 if(rnd()*100>=p){addRel(a,b,ty==='vassal'?-25:-3);return{ok:false,x:'断られた'}}
 agree(ty,a,b,cls);if(ty==='buy'||ty==='annex'||ty==='vassal')x.mo-=c;if(ty==='buy')y.mo+=c;return{ok:true,x:'受け入れられた'}}
function agree(ty,a,b,cls){const k=K(a,b);if(ty==='trade'){S.tr[k]=1;forget();addRel(a,b,8)}if(ty==='nap'){S.nap[k]=S.t+24;addRel(a,b,10)}if(ty==='ally'){S.al[k]=1;forget();addRel(a,b,15);log(`${nm(a)}と${nm(b)}が同盟を結んだ`,1,[a,b])}
 if(ty==='call'&&sideOf(a)&&inBigWar(sideOf(a))&&sideOk(b,sideOf(a)))warJoin(b,sideOf(a));
 if(ty==='call'){let on=0;for(const e of enemies(a))if(!war(b,e)&&!friend(b,e)&&!barred(b,e)){setWar(b,e);for(const v of vassals(b))setWar(v,e);on=1}if(on)log(`${nm(b)}が${nm(a)}側で参戦した`,1,[a,b])} // 敵が何か国いても、知らせは1件
 if(ty==='buy')gain(a,cls);if(ty==='peace')peace(a,b);
 if(ty==='vassal'){wearWin(a,b,WEAR.end.fall);blocOut(b,member(b)?`${nm(b)}が${member(b).n}から外れた`:'',true);delete S.bj[b];const y=S.N[b],V=[b,...vassals(b)];for(const v of vassals(b))S.N[v].vs=a;for(const T of[S.al,S.nap])for(const q in T)if(other(q,b))delete T[q];forget();const E=V.flatMap(v=>enemies(v).map(e=>[v,e])),F=[...new Set(E.map(x=>x[1]))],bk=[...owedBy(V,F),...owedBy(F,V)]; // b の属国も、b と一緒に a の属国になる
  for(const[v,e]of E)endWar(K(v,e),`${nm(b)}が属国になり`);for(const v of V)warOver(v,`${nm(a)}の属国に`);y.vs=a;forget();y.vt=S.t;giveBack(bk);giveBack([...landDrop(V,F),...landDrop(F,V)]);for(const v of V)if(!enemies(v).length)settle(v);
  freeAll(p=>p.by===a&&p.o===b||p.by===b&&p.o===a||E.some(([v,e])=>p.by===v&&p.o===e||p.by===e&&p.o===v),`${nm(b)}が属国になり`);addRel(a,b,20);for(const e of enemies(a))setWar(b,e);log(`${nm(b)}が${nm(a)}の属国になった`,1,[a,b])}
 if(ty==='annex'){DM.merge(a,b);for(const i of regs(b)){const r=S.R[i],w=r.w;if(native(i))r.od=r.dr; // 兵ごと引き継ぐので、集め済みの人数も引き継ぐ
  own(r,a);r.w=w;r.fm=r.m}for(const f of S.mv)if(f.n===b)f.n=a;for(const g of S.gs.filter(g=>g.n===b)){S.gs=S.gs.filter(q=>q!==g);add(box(g.i,a),g,true)}for(const g of gens(b).sort((p,q)=>q.lv-p.lv))if(used(a)<slots(a)){S.G[a].push(g);for(const id of PS.own(g))PS.mark(a,id)}S.N[b].al=0;S.N[b].vs=null;forget();warOver(b,`${nm(a)}に併合`);unlink(b);log(`${nm(a)}が${nm(b)}を併合した`,1,[a,b])}}
function answer(k,yes){const z=answer0(k,yes);recall();return z}
// 他国からの同盟の申し出を、いまは受けられない理由。届いたあとに、対立する陣営に入ったり属国になったりしたとき。自分から申し込むとき(can)と同じ決まり
const offerNo=o=>o.ty!=='ally'?'':S.N[S.me].vs?'属国は独自に結べない':S.N[o.f].vs?'相手はいま他国の属国':member(o.f)&&member(S.me)&&!sameBloc(o.f,S.me)?'対立する陣営の国':'';
function answer0(k,yes){const o=S.of.splice(k,1)[0];if(!o||!S.N[o.f].al)return;if(o.ty==='deal'){const d=yes&&deal(o.g);return d?haggle(o.g,d.f):null}if(o.ty==='join'){const b=mates(S.me).includes(o.f)?member(S.me):null,X=sideOf(o.f),E=[...new Set([...(o.L||[o.e]),...(b&&inBigWar(b)?foesL(b):[])])].filter(e=>S.N[e].al&&!friend(e,S.me));if(yes)cued({sd:o.f,to:o.e,...(b?{bl:b.n}:{})},()=>{for(const e of E)setWar(S.me,e);if(X&&X!==b){if(b)takeSide([S.me],X);else if(sideOk(S.me,X))joinSide(S.me,X)}}),vassals(S.me).forEach(v=>E.forEach(e=>{if(!friend(v,e))setWar(v,e)}));else if(b){delete S.al[K(S.me,o.f)];forget();addRel(S.me,o.f,-20);blocOut(S.me,`${nm(S.me)}が参戦を拒み、${b.n}を脱退した`)}else{delete S.al[K(S.me,o.f)];forget();addRel(S.me,o.f,-35);log(`${nm(o.f)}との同盟が破れた`,1,[S.me])}return}
 if(o.ty==='bpeace'){if(yes)followPeace(o.L,o.f);return}
 if(o.ty==='vote')return castVote(o,yes);
 if(o.ty==='bloc'){const b=blocId(o.b);if(!b||member(S.me)||!blocOk(S.me,b)||S.N[S.me].vs)return;if(yes){blocJoin(b,S.me);log(`${nm(S.me)}が${b.n}に加わった`,1,b.m)}else addRel(S.me,b.h,-3);return}
 if(o.ty==='ww'){const b=blocId(o.b);if(!b||!sideOk(S.me,b))return;if(yes)cued({ss:sideNm(b),to:foeB(b)[0].h},()=>warJoin(S.me,b));else addRel(S.me,b.h,-3);return}
 if(o.ty==='op'){if(yes)opJoin(o.f,o.i,o.k);else addRel(S.me,o.f,-2);return}
 if(o.ty==='pass'){if(!yes)addRel(S.me,o.f,-3);else if(!passNo(o.f,S.me)&&S.N[o.f].mo>=o.c)passDeal(o.f,S.me,o.k,o.c);return}
 if(o.ty==='base'){if(!yes)addRel(S.me,o.f,-3);else if(baseBid(o))baseDeal(o.f,o.i,o.c,o.k,o.r);return}
 if(o.ty==='coal'){if(yes&&S.co&&S.co.h===o.e)coalJoin(S.me);return}
 if(yes&&(o.ty==='peace')===war(o.f,S.me)){if(o.ty!=='peace'){const x=offerNo(o);if(x)return{ok:false,x}}if(o.ty!=='peace')return void agree(o.ty,o.f,S.me);if(wwHold(o.f,S.me))return{ok:false};const T=fitTerms(o.f,S.me,o.T||noTerms()),v=ballot(S.me,o.f,flip(T));if(v&&!passed(v)){voteNo(v);return{ok:false,v}}if(v)voteOk(v);conclude(o.f,S.me,T);return{ok:true}}else if(!yes)addRel(S.me,o.f,-4)}

/* ---- 国家の統合 ---- */
// 超大国の誕生と自主併合に共通の処理。国 a が L の国々を受けつぐ。a の記号を使い続け、L の国はなくなる。o={n:新しい国名(なければ a の名前のまま),join:自主併合か}
// S.nn={国:{n:新しい名前,t:統合した月,m:[これまでに加わった国],o:統合の前の名前}} S.ur={なくなった国:受けついだ国} S.uh=[{t,a,m:[加わった国],n:国名,k:'union'か'join'}]
// 領土・人口・兵(負傷・移動中・国外・捕虜)・資金・将軍・建物は、足し合わせるだけで、増やしも減らしもしない
// 1.事前確認:できない理由を返す。できれば ''
const inBig=n=>S.bj[S.N[n].vs||n]!==undefined||!!blocOf(n)&&inBigWar(blocOf(n));
// 大戦中の統合。同じ側で戦っている国どうしだけ。盟主と主要国は動かさず、陣営の国の数が足りなくなる統合もしない。戦死者の記録(S.bt)は、もとの国の名前で残る
function uniteWar(a,L){const G=[a,...L],s=sideOf(a);if(!s||G.some(n=>!inBig(n)||sideOf(n)!==s||quitWar(n)))return'大戦で同じ側に立っていない';if(L.some(n=>S.bl.some(b=>b.h===n)||S.ww&&S.ww.M&&S.ww.M.some(m=>m.includes(n))))return'大戦の中心の国';return S.bl.some(b=>L.some(n=>b.m.includes(n))&&b.m.filter(n=>!L.includes(n)).length<BLOC.min)?'陣営が保てなくなる':''}
function uniteNo(a,L,join){const G=[a,...L],X=S.N;if(!L.length||new Set(G).size!==G.length)return'相手の国がない';if(L.includes(S.me)||!join&&a===S.me)return'自国は統合の対象にならない';
 const d=G.find(n=>!X[n]||!X[n].al);if(d)return`${nm(d)}はもう存在しない`;const v=G.find(n=>X[n].vs);if(v)return`${nm(v)}は他国の属国`;
 if(S.dq.some(q=>G.includes(q.n)||q.P.some(p=>L.includes(p[0]))))return'降伏した国の領土を分けている途中';if(L.some(n=>preps(n).length||S.rd[n])||!join&&preps(a).length)return'開戦の準備が進んでいる';
 if(join?L.some(inBig):G.some(inBig)){if(join)return'大戦に加わっている';const w=uniteWar(a,L);if(w)return w}if(S.co&&L.includes(S.co.h))return'包囲網の対象になっている';
 if(join){const w=L.find(n=>enemies(n).length);return w?`${nm(w)}は戦争中`:''}
 if(S.co&&S.co.h===a)return'包囲網の対象になっている';for(const n of G)if(G.some(m=>m!==n&&war(n,m)))return'交戦中の国どうし';
 if(L.some(n=>war(n,S.me))&&!war(a,S.me))return'自国との戦争に、知らせなく国が加わることになる';
 const E=new Set(G.flatMap(enemies)),V=G.flatMap(vassals);for(const e of E)for(const n of[...G,...V])if(friend(e,n))return`${nm(e)}は${nm(n)}の味方`;
 if(E.has(S.me)&&V.some(v=>!war(v,S.me)))return'属国が自国と戦っていない';return''}
// 移した前後で変わってはいけない数。兵は、移動中・国外・負傷・捕虜も入れる
function uniteSum(G){let w=0,pop=0,land=0;S.R.forEach(r=>{pop+=r.pop+(r.rb||0)/1e6;if(G.includes(r.o)){w+=r.w||0;land++}});const c=captive(),t=(k)=>G.reduce((a,n)=>a+(S.N[n][k]||0),0);
 return{men:G.reduce((a,n)=>a+men(n),0)+w,cap:G.reduce((a,n)=>a+(c[n]||0),0),pop,land,mo:t('mo')+G.slice(1).reduce((a,n)=>a+(S.N[n].sv||0),0),kd:t('kd'),gen:G.reduce((a,n)=>a+gens(n).length,0)+S.jl.filter(p=>G.includes(p.o)).length,mil:G.reduce((a,n)=>a+DM.sum(S.dm.mil[n]),0)}}
// 途中でうまくいかなかったときに戻すための控え
function uniteKeep(){const{dm,...o}=S,D=S.dm,c=x=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,v.slice()])),b={s:JSON.stringify(o),M:D.M.slice(),F:D.F.slice(),tot:D.tot.slice(),mil:c(D.mil),dead:c(D.dead)};
 return()=>{const z=JSON.parse(b.s);for(const k of Object.keys(S))if(k!=='dm'&&!(k in z))delete S[k];Object.assign(S,z);D.M.set(b.M);D.F.set(b.F);D.tot.set(b.tot);Object.assign(D.mil,b.mil);Object.assign(D.dead,b.dead);D.touch(-1);oc=null;vc={};ec={};forget()}}
function unite(a,L,o={}){const no=uniteNo(a,L,o.join);if(no)return{ok:false,x:no};const G=[a,...L],undo=uniteKeep(),b=uniteSum(G),was=nm(a),old=L.map(nm);let z;
 try{uniteMove(a,L,o);z=uniteSum([a]);const near=(p,q)=>Math.abs(p-q)<=1e-6*Math.max(1,Math.abs(p))+.01;for(const k in b)if(!near(b[k],z[k]))throw Error(`統合の前後で ${k} が合わない:${b[k]} → ${z[k]}`);
  if(Object.keys(S.war).some(k=>k.split('|').some(n=>L.includes(n)))||war(a,a))throw Error('なくなった国の戦争が残っている')}
 catch(e){undo();console.error('国家の統合を取りやめ、元に戻した',e);return{ok:false,x:'手続きが整わず、見送られた',e}}
 const name=nm(a);(S.uh=S.uh||[]).push({t:S.t,a,m:L.slice(),n:name,k:o.join?'join':'union',was:[was,...old]});if(S.uh.length>120)S.uh.shift();
 recall();const ms=S.uh[S.uh.length-1];return{ok:true,a,L,n:name,was:ms.was,sum:z}}
function uniteMove(a,L,o){const X=S.N,x=X[a],join=!!o.join,up=n=>L.includes(n)?a:n,name=o.n||nm(a),w0={};for(const n of[a,...L])w0[n]=Math.max(1,pwr(n));
 for(const n of L)blocOut(n,'',true);if(!join)for(const n of L)delete S.bj[n];
 /* 戦争。受けつぐ国がもう戦っている相手なら、その戦争に合わせる */
 const gone={};for(const k of Object.keys(S.war)){const p=k.split('|'),n=p.find(z=>L.includes(z));if(!n)continue;const e=p[0]===n?p[1]:p[0];(gone[e]=gone[e]||[]).push([n,S.war[k],S.ws[k]])}
 for(const e in gone){const k=K(a,e),had=k in S.war,Q=gone[e],t=had?S.war[k]:Math.min(...Q.map(q=>q[1])),A=Q.map(([n,s,w])=>w&&w.t===s?[n,w]:null).filter(Boolean),mine=S.ws[k]&&S.ws[k].t===S.war[k]?[[a,S.ws[k]]]:[],W=[...mine,...A];
  if(!had){S.war[k]=t;delete S.al[k];delete S.nap[k];delete S.tr[k];forget()}
  if(W.length){const w={t,l:Math.max(...W.map(q=>q[1].l??q[1].t))},f=W.map(q=>q[1].f).filter(v=>v!==undefined);if(f.length)w.f=Math.max(...f);for(const[n,q]of W){if(q[n])w[a]=(w[a]||[0,0,0]).map((v,j)=>v+q[n][j]);if(q[e])w[e]=(w[e]||[0,0,0]).map((v,j)=>v+q[e][j])}S.ws[k]=w}
  for(const[n,s]of Q){const kn=K(n,e);if(!had){if((S.iv[n]||{})[e]===s)(S.iv[a]=S.iv[a]||{})[e]=t;if((S.iv[e]||{})[n]===s)S.iv[e][a]=t}if(S.iv[e])delete S.iv[e][n];delete S.war[kn];forget();delete S.ws[kn];
   if(S.cp[e]&&S.cp[e][n]!==undefined){S.cp[e][a]=(S.cp[e][a]||0)+S.cp[e][n];delete S.cp[e][n]}if(S.cp[n]&&S.cp[n][e]!==undefined)(S.cp[a]=S.cp[a]||{})[e]=(S.cp[a][e]||0)+S.cp[n][e]}}
 for(const n of L){delete S.cp[n];delete S.iv[n]}for(const r of S.R)if(r.oc&&L.includes(r.oc[0])){const t=S.war[K(a,r.o)];r.oc=t!==undefined&&r.o!==a?[a,t]:null}
 if(!join){for(const n of L)warOver(n,`${name}に統合`);for(const e of Object.keys(S.js)){const j=S.js[e],q=up(e);for(const f of['p','b','m'])for(const n of L)if(j[f]&&n in j[f]){j[f][a]=f==='m'?1:(j[f][a]||0)+j[f][n];delete j[f][n]}if(q!==e){const t=S.js[q];if(t)for(const f of['p','b','m'])for(const n in j[f])t[f][n]=f==='m'?1:(t[f][n]||0)+j[f][n];else S.js[q]=j;delete S.js[e]}}}
 forget();
 /* 条約。自主併合では、なくなる国の条約を自国に引きつがない */
 for(const T of[S.al,S.nap,S.tr])for(const k of Object.keys(T)){const p=k.split('|'),n=p.find(z=>L.includes(z));if(!n)continue;const e=up(p[0]===n?p[1]:p[0]),v=T[k];delete T[k];if(join||e===a||!S.N[e].al||war(a,e))continue;const q=K(a,e);if(T!==S.al){T[q]=Math.max(T[q]||0,v);continue}
  const A=member(a),B=member(e);if(A&&B&&A!==B||S.N[e].vs)S.nap[q]=Math.max(S.nap[q]||0,S.t+SUR.nap);else{T[q]=v;delete S.nap[q]}}
 const pair=(T,f)=>{for(const k of Object.keys(T)){const[p,q]=k.split('>');if(!L.includes(p)&&!L.includes(q))continue;const v=T[k],i=up(p),j=up(q);delete T[k];if(!join&&i!==j)T[i+'>'+j]=f(T[i+'>'+j],v)}},hi=(p,q)=>p===undefined?q:Math.max(p,q);pair(S.ps,hi);pair(S.gv,hi);
 if(!join){const R={};for(const k in S.rel){const p=k.split('|'),n=p.find(z=>L.includes(z));if(n){const e=p[0]===n?p[1]:p[0];if(e!==a&&!L.includes(e))R[e]=(R[e]||0)+w0[n]*S.rel[k]}}const W=Object.values(w0).reduce((p,q)=>p+q,0);for(const e of CODES)if(e!==a&&!L.includes(e)&&(R[e]||S.rel[K(a,e)]))S.rel[K(a,e)]=clamp(Math.round(((S.rel[K(a,e)]||0)*w0[a]+(R[e]||0))/W),-100,100)}
 for(const k of Object.keys(S.rel))if(k.split('|').some(n=>L.includes(n)))delete S.rel[k];
 for(const v of CODES)if(L.includes(X[v].vs)){X[v].vs=join?null:a;X[v].vt=S.t}forget();
 S.due=S.due.map(d=>({...d,f:up(d.f),to:up(d.to)})).filter(d=>d.f!==d.to);S.of=S.of.filter(q=>!L.includes(q.f)&&!L.includes(q.e)&&!(q.L||[]).some(n=>L.includes(n)));
 if(S.co){const c=S.co;c.m=[...new Set(join?c.m.filter(n=>!L.includes(n)):c.m.map(up))]}
 S.jo=S.jo.filter(j=>!join||!L.includes(j.e)).map(j=>{j.e=up(j.e);for(const n of L)delete j.z[n];return j});
 /* 領土と人口。地域の数字はそのままで、持ち主だけを書きかえる */
 S.ur=S.ur||{};for(const g in S.ur)if(L.includes(S.ur[g]))S.ur[g]=a;for(const n of L)S.ur[n]=a;
 S.R.forEach((r,i)=>{if(L.includes(r.rg))r.rg=a;if(L.includes(r.o)){r.o=a;r.nx=(r.nx||0)+1}if(r.o===a&&r.rb&&rebG(i)===a){DM.back(i,r.rb);r.rb=r.rh=r.rc=0;delete r.rg;delete r.ql}});S.own0=S.own0.map(up);oc=null;vc={};ec={};
 S.rw=S.rw.map(w=>({...w,g:up(w.g),n:up(w.n),by:w.by&&up(w.by)})).filter(w=>w.g!==w.n);
 for(const n of L)DM.merge(a,n);
 /* 部隊 */
 for(const f of S.mv)f.n=up(f.n);const Q=S.gs;S.gs=[];for(const g of Q){g.n=up(g.n);const r=S.R[g.i];if(r.o===g.n&&g.n===a){r.m+=g.m;r.fm=(r.fm||0)+(g.fm||0);continue}const h=S.gs.find(q=>q.i===g.i&&q.n===g.n);if(h){h.m+=g.m;h.fm=(h.fm||0)+(g.fm||0)}else S.gs.push(g)}
 S.sy=S.sy.map(y=>({...y,n:up(y.n),h:up(y.h),e:up(y.e)})).filter(y=>y.n!==y.h);const B=new Set;S.bs=S.bs.map(b=>({...b,n:up(b.n),h:up(b.h)})).filter(b=>b.n!==b.h&&!B.has(b.i)&&B.add(b.i));
 /* 将軍と捕虜。枠を超えても失わず、新しい登用だけが止まる */
 S.G[a]=S.G[a]||[];for(const n of L){for(const g of gens(n)){S.G[a].push(g);for(const id of PS.own(g))PS.mark(a,id)}S.G[n]=[]}for(const p of S.jl){p.o=up(p.o);p.by=up(p.by)}for(const p of S.jl.filter(p=>p.o===p.by)){unjail(p);const at=X[a].cap;S.G[a].push(Object.assign(p.g,{at,to:-1,t:0,f:S.t,k:0}))}
 /* 国の数字 */
 const pa=w0[a],pw=L.reduce((t,n)=>t+w0[n],pa);x.we=clamp((x.we*pa+L.reduce((t,n)=>t+X[n].we*w0[n],0))/pw,0,100);
 for(const n of L){const y=X[n];for(const k of['mo','kd','ls','pk'])x[k]=(x[k]||0)+(y[k]||0);x.mo+=y.sv||0;Object.assign(y,{al:0,vs:null,mo:0,sv:0,kd:0,ls:0,pk:1,v:0,pw:0,we:0,cl:0,ln:{},cur:null});delete y.rl;delete S.rd[n];if(S.yr)for(const f of['v','r'])if(n in S.yr[f]&&a in S.yr[f]){S.yr[f][a]+=S.yr[f][n];S.yr[f][n]=0}
  if(S.wt){if(S.wt.m[n])S.wt.m[a]=(S.wt.m[a]||0)+S.wt.m[n];delete S.wt.m[n];delete S.wt.on[n];for(const i in S.wt.b){const q=S.wt.b[i];if(q&&q[n]){q[a]=(q[a]||0)+q[n];delete q[n]}}}}
 forget();x.v=regs(a).reduce((t,i)=>t+value(i),0);x.pw=Math.max(20,power(a)+x.v*1500);x.pk=Math.max(x.pk,men(a),1);const q=S.po&&S.po.c[a]&&S.po.c[a].q;if(q&&q.n!==undefined)q.n=regs(a).length;S.ms=avgMs();
 if(o.n){const m=S.nn&&S.nn[a];(S.nn=S.nn||{})[a]={n:o.n,t:S.t,m:[...new Set([...(m?m.m:[]),...L])],o:m?m.o:NAT[a][0]}}for(const n of L)if(S.nn&&S.nn[n]){if(S.nn[a])S.nn[a].m=[...new Set([...S.nn[a].m,...S.nn[n].m])];delete S.nn[n]}}

/* ---- 講和会議 ---- */
// 条件 T={g:賠償金の総額(正なら b が a に、負なら a が b に払う),take:[b が a に譲る地域],give:[a が b に譲る地域],vs:1なら b が a の属国に、-1なら a が b の属国に}
// 属国化は、ほかの条件と組み合わせない。賠償金は DUEN か月に分けて毎月払う。月の支払いは国の基本の収入の DUEMAX 倍まで。S.due=[{f:払う国,to:受け取る国,c:月額,k:残りの月数}]
const DUEN=12,DUEMAX=.4,PTRY=3,SURE=90;
const noTerms=()=>({g:0,take:[],give:[],vs:0}),flip=T=>({g:-T.g||0,take:T.give,give:T.take,vs:-T.vs||0}),isDemand=T=>T.g>0||T.take.length>0||T.vs>0,isYield=T=>T.g<0||T.give.length>0||T.vs<0;
function dueStep(){for(const d of S.due)if(!--d.k&&(d.f===S.me||d.to===S.me))log(`${nm(d.f)}から${nm(d.to)}への賠償金の支払いが終わった`,1,[d.f,d.to]);S.due=S.due.filter(d=>d.k>0)}
// n が約束できる賠償金の総額。すでに払っている分は除く
const dueMax=n=>Math.max(0,Math.floor((income(n).base*DUEMAX-S.due.reduce((a,d)=>a+(d.f===n?d.c:0),0))*DUEN/10)*10);
// b が a に譲れる地域。首都と、終戦でひとりでにもとの国へ戻る地域は除く。価値の高い順。自国が求めるときは相手の領土全体、コンピューターの国が求めるときは closeTo だけ
// closeTo:a の領土の隣か、もとは a の領土だった地域。コンピューターの国が条件を組むときは、自国に譲る分もここから選ぶ(遠い飛び地を押しつけない)
const claim=(a,i)=>hm(i)===a||S.own0[i]===a,closeTo=(a,i)=>claim(a,i)||nb(i).some(j=>S.R[j].o===a),
 cedable=(a,b,all=a===S.me)=>{const O=new Set(owed(a,b).map(x=>x[0]));return regs(b).filter(i=>i!==S.N[b].cap&&!O.has(i)&&(all||closeTo(a,i))).sort((x,y)=>value(y)-value(x))};
// b が、a との戦争を条件なしで終わらせたい度合い。負けているほど、戦争が長く疲れているほど大きい。国力は w の国から見える範囲で測る。ふつうは答える b
function warEdge(a,b,w=b){const sc=surrenderParts(b),me=surrenderParts(a),d=S.t-(S.war[K(a,b)]||0);return-10+Math.min(30,Math.log2(est(w,a)/est(w,b))*12)+sc.lost*60-me.lost*60+wearWant(S.N[b].we)-Math.max(0,S.N[a].we-S.N[b].we)*WEAR.gap+Math.min(25,d*1.2)-(sc.rs-50)*.25+((w===b||clear(a,b))&&manShort(b)?DEMOC.tired:0)}
// 会議での b の弱み。a が優勢なら、その差の半分だけ強く出られる
function talkEdge(a,b,w=b){const e=warEdge(a,b,w);return e+Math.max(0,e-warEdge(b,a,w))/2}
// 条件が b の応じる見込みを何点変えるか。求める分は b の国の大きさに対して重く、差し出す分は小さい方の国の大きさに対して重い。求めながら差し出すときは、交換で得をしすぎないよう b の大きさで数える
const vOf=n=>Math.max(.1,S.N[n].v),lossPts=(a,b,i)=>(6+170*value(i)/vOf(b))*(claim(a,i)?.5:1),giftPts=(a,b,i,dem)=>(4+150*value(i)/(dem?vOf(b):Math.min(vOf(a),vOf(b))))*(claim(b,i)?1.5:1);
const duePts=(a,b,g,dem)=>g>0?-110*g/(DUEN*income(b).base||1):g<0?-90*g/(DUEN*(dem?income(b).base:Math.min(income(a).base,income(b).base))||1):0;
const vsPts=(a,b,w)=>Math.log2(Math.max(.1,est(w,a)/est(w,b)))*4-30-resist(b)*.55;
// a が b に求める地域の代金。a の貢献ポイントで払う。資金では買えない(fitTerms)。{c:必要なポイント,use:貢献ポイントで払う分,have:持っているポイント,rest:足りない分}
// ポイントで払った割合だけ、相手にとっての重さが軽くなる(全部払えば DEAL の割合だけ軽い)。会議で使うポイントは、講和で戦争が終わると消える
const DEAL=.6;
function landDeal(a,b,L){const have=Math.round(netPt(b,a)),up=landUp(b),c=L.reduce((s,i)=>s+landCost(i,b,up),0),use=Math.min(c,have);return{c,use,have,rest:c-use}}
const takePts=(a,b,L)=>{if(!L.length)return 0;const d=landDeal(a,b,L);return L.reduce((s,i)=>s+lossPts(a,b,i),0)*(1-DEAL*d.use/d.c)};
function termPts(a,b,T,w=b){if(T.vs)return T.vs>0?vsPts(a,b,w):75;const dem=isDemand(T);return duePts(a,b,T.g,dem)-takePts(a,b,T.take)+T.give.reduce((s,i)=>s+giftPts(a,b,i,dem),0)}
// 疲れきった国も、条件を求められたときは、疲労度だけでは何でも受け入れない
// 画面に出す見込みは、w に自国を渡して自国から見える範囲で計算する
const peaceP=(a,b,T,w=b)=>Math.round(clamp(talkEdge(a,b,w)+termPts(a,b,T,w)-(isDemand(T)?Math.max(0,wearWant(S.N[b].we)-WEAR.soft)/2:0)+(chiefs(a,b)&&wwStill()?WW.still[2]:0),0,95));
// 戦況が変わって譲れなくなった地域や、払えなくなった額を条件から除く。領土は資金で買えないので、領土を受け取る側は賠償金を払えない
function fitTerms(a,b,T){const t=cedable(a,b),g=cedable(b,a),take=T.take.filter(i=>t.includes(i)),give=T.give.filter(i=>g.includes(i));return{g:clamp(T.g,take.length?0:-dueMax(a),give.length?0:dueMax(b)),take,give,vs:T.vs&&!vsNo(a,b,T.vs)?T.vs:0}}
const vsNo=(a,b,v)=>{const[l,w]=v>0?[b,a]:[a,b];return S.N[l].vs?'すでに他国の属国':S.N[w].vs?`${nm(w)}が他国の属国`:''};
const r10d=x=>Math.max(0,Math.floor(x/10)*10);
// a が b に求める条件を、b にとっての重さが sum 点に収まるように組む。もとは a の領土だった地域と価値の高い地域から L のうち max か所まで選び、残りを賠償金にする
// コンピューターの国 a は、治める値打ちのない地域を求めず、その分を賠償金に回す
function askTerms(a,b,sum,{L=a===S.me?cedable(a,b,false):landWant(a,cedable(a,b)),max=2,g=Infinity}={}){const T=noTerms(),all=Math.max(0,sum);let left=all;for(const i of L.slice().sort((x,y)=>claim(a,y)-claim(a,x)||value(y)-value(x))){if(T.take.length>=max)break;const c=takePts(a,b,[...T.take,i]);if(c<=all){T.take.push(i);left=all-c}}
 T.g=r10d(Math.min(g,dueMax(b),left/110*DUEN*income(b).base));return T}
// a が b に need 点以上を差し出す条件を組む。b のもとの領土、賠償金、ほかの地域の順に使う。足りなければ null
function yieldTerms(a,b,need){const T=noTerms();let left=need;const L=cedable(b,a,false),put=f=>{for(const i of L)if(left>0&&T.give.length<4&&f(i)&&!T.give.includes(i)){T.give.push(i);left-=giftPts(a,b,i)}};
 put(i=>claim(b,i));if(left>0){const m=dueMax(a),p=duePts(a,b,-m);if(p>0){T.g=-Math.min(m,Math.ceil(m*Math.min(1,left/p)/10)*10);left-=duePts(a,b,T.g)}}put(()=>true);return left<=1e-6?T:null}
// n から e へ講和を持ちかけるときの条件。勝っていれば求め、負けていれば差し出す
function aiTerms(n,e){const up=talkEdge(n,e,n),dn=talkEdge(e,n,n);return up-dn>25&&up>50?askTerms(n,e,Math.min(60,(up-30)*WU.pol.ai.greed(n))):dn-up>25&&dn>50?flip(askTerms(e,n,Math.min(50,(dn-40)*.5))):noTerms()}
// a の案 T を断った b が、応じられる条件を返す。なければ null
// 優勢な a には求めを減らすよう言い、足りなければ条件なしの講和か、拒む。劣勢の a には差し出すよう求める
function counter(a,b,T){const t=talkEdge(a,b),e=t-SURE;if(e>=0)return!isDemand(T)?noTerms():T.vs>0?askTerms(a,b,e):askTerms(a,b,e,{L:T.take,max:T.take.length,g:Math.max(0,T.g)});
 return t-talkEdge(b,a,b)>20?t>=40?noTerms():null:yieldTerms(a,b,-e)}
function conclude(a,b,T){S.of=S.of.filter(o=>o.ty!=='peace'||o.f!==a&&o.f!==b);if(T.vs)agree('vassal',T.vs>0?a:b,T.vs>0?b:a);else peace(a,b,T);recall()}
// 自国と b の会議。1か月に PTRY 回断られると、その月は打ち切り。b の返した案 c は、その月のうちなら必ず通る
const talk=b=>S.N[S.me].dn['pc'+b]||{k:0,c:null};
// 使者 o の示した条件から会議を始める。その条件のままなら必ず通る
const openTalk=o=>{S.N[S.me].dn['pc'+o.f]={k:talk(o.f).k,c:flip(fitTerms(o.f,S.me,o.T||noTerms()))}};
// 陣営に入っていれば、まず自国の陣営の投票、次に相手の返事と相手の陣営の投票。own・foe:否決した投票
function propose(b,T0){const a=S.me,x=S.N[a],no=can('peace',a,b);if(no)return{ok:false,x:no};if(!T0.vs&&wwHold(a,b))return{ok:false,x:'主要国が降伏するか、戦線が止まるまで講和できない'};const T=fitTerms(a,b,T0),q=talk(b),p=peaceP(a,b,T),k=q.k+1,own=ballot(a,b,T),miss=(c,z)=>{x.dn['pc'+b]={k,c};if(k>=PTRY)x.dn[b+'peace']=1;return{ok:false,c,end:k>=PTRY,...z}};
 if(own&&!passed(own)){voteNo(own);return miss(q.c,{own})}
 const same=!!q.c&&sameTerms(q.c,T),yes=same||rnd()*100<p,foe=yes&&!same?ballot(b,a,flip(T)):null;
 if(yes&&(!foe||passed(foe))){if(own)voteOk(own);if(foe)voteOk(foe);conclude(a,b,T);return{ok:true,T}}
 if(foe)voteNo(foe);else addRel(a,b,T.vs>0?-10:-2);const c=wwHold(a,b)?null:counter(a,b,T),cv=c&&ballot(b,a,flip(c));return miss(cv&&!passed(cv)?null:c,foe?{foe}:{})} // 相手の返す案は、相手の陣営の投票も通るものだけ
const sameTerms=(p,q)=>p.g===q.g&&p.vs===q.vs&&['take','give'].every(k=>p[k].length===q[k].length&&p[k].every(i=>q[k].includes(i)));
// 地域 i を to へ譲る。いた部隊・負傷兵・将軍は、一番近い自国の地域へ引き揚げる。建物は残る
function cede(i,to){const r=S.R[i],n=r.o,f={m:r.m},w=r.w;if(n===to)return;
 own(r,to);r.od=0;r.m=0;r.fm=0;S.own0[i]=to;const j=near1(n,i);add(S.R[j],f,true);S.R[j].w+=w;evac(n,i);if(i===seat(to)){S.N[to].cl=0;S.N[to].cap=i}}
// 条件を文にする。[1行ずつ]
function termText(a,b,T){const A=nm(a),B=nm(b),L=[],l=(x,y,R)=>R.length&&L.push(`${x}が${y}に${R.slice(0,4).map(i=>M[i].n).join('・')}${R.length>4?`など${R.length}地域`:''}を譲る`);if(T.vs)return[T.vs>0?`${B}が${A}の属国になる`:`${A}が${B}の属国になる`];
 l(B,A,T.take);l(A,B,T.give);if(T.g)L.push(`${T.g>0?B:A}が${T.g>0?A:B}に賠償金${fmt(Math.abs(T.g))}を${DUEN}か月に分けて払う`);return L}

/* ---- 世界の戦況 ---- */
// 2国ずつの交戦を、同じ陣営どうしの1つの戦争にまとめる。[{id,t:始まった月,A,B:両陣営の国(自国から見た国力順),k:2国の組,ta,tb:相手から奪った地域,cas:国ごとの[戦死,負傷,捕虜],f:前線の地域の組}]
// 自国のいる側、いなければ国力の大きい側を A にする
// 国のランキング。V から見た順位を [国,値,順位] で返す。同じ値は同じ順位。国力は、見えない地域があれば推定(est)
const RANK={pw:(n,V)=>est(V,n),men:n=>men(n),pop:n=>regs(n).reduce((a,i)=>a+S.R[i].pop,0)*1e6,eco:n=>regs(n).reduce((a,i)=>a+value(i),0),land:n=>regs(n).length,mo:n=>Math.round(S.N[n].mo),mp:n=>manpower(n).left,young:n=>DM.sum(demoStat(n).five.M.slice(0,3))+DM.sum(demoStat(n).five.F.slice(0,3)),age:n=>+demoStat(n).age.toFixed(1),old:n=>+(demoStat(n).old*100).toFixed(1),kd:n=>Math.round(S.N[n].kd)};
// 大戦を戦う陣営 b の側の国を、国力の順に [{n,men:兵士の合計,eco:経済力,ty:head(盟主)・own(加盟国)・join(参戦国)・vs(属国)}] で返す。属国は宗主国とともに戦うので入れる
WU.sideList=(b,V=S.me)=>[...new Set(sideN(b).flatMap(camp))].map(n=>({n,pw:est(V,n),men:men(n),eco:RANK.eco(n),ty:n===b.h?'head':b.m.includes(n)?'own':S.N[n].vs?'vs':'join'})).sort((x,y)=>y.pw-x.pw);
// 将軍のランキング。いま軍にいる世界中の将軍(捕虜と戦没者は入らない)の順位を [国,将軍,値,順位] で返す。値が0の将軍は載せない。同じ値は同じ順位で、並びは経験の多い順
// pa:最も高いレア度から順に比べる(UR1つは、SSR3つより上) lv:段階と経験 w:勝利数 r:勝率(GRMIN戦以上) k:連勝
const GRMIN=5,GRANK={pa:g=>PS.own(g).filter(id=>PS.BY[id]).map(id=>PS.rank(id)+1).sort((a,b)=>b-a).reduce((a,v,i)=>a+v*6**(PS.CFG.max-1-i),0),lv:g=>g.lv*1e6+g.xp,w:g=>g.w,r:g=>g.b>=GRMIN?g.w/g.b:0,k:g=>g.k||0};
WU.GRMIN=GRMIN;WU.genRanking=k=>{const L=alive().flatMap(n=>gens(n).map(g=>[n,g,GRANK[k](g),0])).filter(x=>x[2]>0).sort((a,b)=>b[2]-a[2]||b[1].xp-a[1].xp||b[1].w-a[1].w);L.forEach((x,i)=>x[3]=i&&L[i-1][2]===x[2]?L[i-1][3]:i+1);return L};
WU.ranking=(k,V=S.me)=>{const L=alive().map(n=>[n,RANK[k](n,V),0]).sort((a,b)=>b[1]-a[1]);L.forEach((x,i)=>x[2]=i&&L[i-1][1]===x[1]?L[i-1][2]:i+1);return L};
// 大戦 k で陣営 b の側が出した損害の合計 {c:[戦死,負傷,捕虜],N:{国:その国の分},p:途中からの記録}
WU.wwFrom=wwFrom;WU.bigCas=(k,b)=>{const r=S.bt[k]||{L:{}},N=r.L[b.id]||{};return{c:[0,1,2].map(j=>Object.values(N).reduce((a,c)=>a+c[j],0)),N,p:!!r.p}};
// skip:この大戦(S.bw の組)の両側どうしの戦いを除く
WU.wars=skip=>{const L=[],pm={},pwr=n=>pm[n]??=est(S.me,n),pw=X=>X.reduce((a,n)=>a+pwr(n),0),fits=(n,X,Y)=>X.includes(n)||!Y.includes(n)&&!X.some(x=>war(x,n))&&X.some(x=>friend(x,n));
 const P=Object.keys(S.war).map(k=>[S.war[k],...k.split('|')]).filter(p=>S.N[p[1]].al&&S.N[p[2]].al&&!(skip&&bigPair(p[1],p[2])===skip)).sort((a,b)=>a[0]-b[0]||pwr(b[1])+pwr(b[2])-pwr(a[1])-pwr(a[2]));
 for(const[t,a,b]of P){let w=null;for(const x of L){if(fits(a,x.A,x.B)&&fits(b,x.B,x.A))w=[x,a,b];else if(fits(b,x.A,x.B)&&fits(a,x.B,x.A))w=[x,b,a];if(w)break}
  if(!w){L.push({id:K(a,b),t,A:[a],B:[b],k:[K(a,b)]});continue}const[x,p,q]=w;if(!x.A.includes(p))x.A.push(p);if(!x.B.includes(q))x.B.push(q);x.k.push(K(a,b))}
 for(const x of L){if(x.B.includes(S.me)||!x.A.includes(S.me)&&pw(x.B)>pw(x.A))[x.A,x.B]=[x.B,x.A];for(const X of[x.A,x.B])X.sort((a,b)=>pwr(b)-pwr(a));
  x.cas={};for(const n of[...x.A,...x.B])x.cas[n]=[0,1,2].map(j=>x.k.reduce((a,k)=>a+((S.ws[k]&&S.ws[k][n]||[])[j]||0),0));x.ta=[];x.tb=[];x.f=[];S.R.forEach((r,i)=>{const o=S.own0[i];if(x.A.includes(r.o)){if(x.B.includes(o))x.ta.push(i);for(const j of nb(i))if(x.B.includes(S.R[j].o)&&war(r.o,S.R[j].o))x.f.push([i,j])}else if(x.B.includes(r.o)&&x.A.includes(o))x.tb.push(i)})}
 return L.sort((a,b)=>b.A.includes(S.me)-a.A.includes(S.me)||pw([...b.A,...b.B])-pw([...a.A,...a.B]))};

/* ---- AI(委任でも使う) ---- */
// 自国の分は、見えている兵だけをそのまま数え、見えない地域は推定に置きかえる。任せているあいだも、画面に出ない数を使わない
const threat=(n,i)=>{let t=0;for(const j of nb(i)){const o=S.R[j].o;if(o!==n&&war(n,o))t+=strength(o,n===S.me&&!seen(n,j)?guess(j,1).m:S.R[j].m)*(isSea(i,j)?.35:1)+50;}
 for(const g of S.gs)if(war(n,g.n)&&nb(i).includes(g.i))t+=strength(g.n,g.m)*(isSea(i,g.i)?.35:1)+50;return t};
function fronts(n,R){const f=[];for(const i of R){const t=threat(n,i);if(t)f.push([i,t/(strength(n,S.R[i].m)+100)])}return f.sort((a,b)=>b[1]-a[1])}
// 地域ごとに残す守備隊。国の兵(向かっている分も含む)を、地域の価値の比(首都は cap 倍)で分けた人数を基準に、敵と向き合う地域は fr、ほかは in の割合を残す
// 出兵・移動・集結・派遣のどれも、これより減らさない。基準の thin 倍を下回った地域へは、余っている地域から毎月 n か所まで兵を回す(near か月以内に着く所だけ)
const POST={in:.4,fr:.5,cap:2,thin:.5,n:8,near:3,min:300};
function garrison(n){const R=regs(n),fr=POST.fr*WU.pol.ai.guard(n),w=i=>(value(i)+.5)*(S.N[n].cap===i?POST.cap:1);let m=0,W=0;for(const i of R){m+=S.R[i].m;W+=w(i)}for(const f of marching(n))if(!f.h&&!f.q)m+=f.m;return(i,front)=>S.R[i].o===n?m*w(i)/W*(front?fr:POST.in):0}
// 地域 i から出せる割合。守備隊を残せる範囲で、多くても p まで。他国の領土にいる部隊は、守備隊を残さない
const spare=(n,i,p,keep)=>{const v=movable(i,n).m;return v>0?clamp((troop(i,n).m-keep)/v,0,p):0};
// 薄くなった地域へ、近くの余っている地域から兵を回す
function refill(n,B={c:S.N[n].mo*MVF.ai}){const R=regs(n),P=garrison(n),D=new Map(R.map(i=>[i,P(i,!!threat(n,i))])),to=new Set(marching(n).map(f=>f.j));
 const T=R.filter(i=>D.get(i)>POST.min&&S.R[i].m<D.get(i)*POST.thin&&!to.has(i)).sort((a,b)=>S.R[a].m/D.get(a)-S.R[b].m/D.get(b)||D.get(b)-D.get(a)).slice(0,POST.n);if(!T.length)return;
 const extra=i=>Math.min(movable(i).m,S.R[i].m-D.get(i)),L=R.filter(i=>!locked(n,i)&&extra(i)>=POST.min);
 for(const t of T){const q=D.get(t)-S.R[t].m,c=L.filter(i=>i!==t&&extra(i)>=Math.min(q,POST.min)).sort((a,b)=>dist(a,t)-dist(b,t)).slice(0,6).sort((a,b)=>Math.min(q,extra(b))-Math.min(q,extra(a))||dist(a,t)-dist(b,t)).find(i=>turns(i,t,n)<=POST.near);
  if(c!==undefined)moveBy(B,c,t,Math.min(q,extra(c))/movable(c).m,n)}}
// 補充が追いつかない国か。人的資源の残りが少なく、いまの戦死が続くと1年で尽きる
const manRate=n=>{const p=S.N[n].mp;return p&&p[1]>0?p[0]/p[1]:1},manShort=n=>{const x=S.N[n];return manRate(n)<DEMOC.low&&((x.fa||{}).k||0)*12>x.mp[0]};
// 戦死者が、動員できる人数に比べて多すぎる国。立て直すまで、自分から新しい戦争を始めない
const manSpent=n=>{const x=S.N[n];return!!x.mp&&DM.sum(S.dm.dead[n])>x.mp[1]*.5};
// コンピューターの国の徴兵対象年齢と人口政策。選べる条件と、変えたあとの待ち時間は自国と同じ
// 年齢は、補充が追いつかないか、侵略されて残りが少ないときだけ1段階ずつ広げ、平和になるか余裕が戻れば標準に近づける
function aiMan(n,atW){const x=S.N[n],k=lawAge(n),q=manRate(n);
 if(!ageWait(n)){if(atW){if(manShort(n)||invaded(n)&&q<DEMOC.low/2){if(k+1<AGEL.length&&!ageNo(n,k+1)&&agePlan(n,k+1).add>0)setAge(n,k+1)}else if(k>1&&q>.6)setAge(n,k-1)}else if(k!==1)setAge(n,1)}
 if((S.t+CODES.indexOf(n))%3)return;const i=income(n),f=popFx(n),np=WU.pol.ai.natal(n),rich=i.net>i.base*.15*(1-.35*np),on=(p,want)=>{if(want)x.pol[p]=true;else delete x.pol[p]};let gap=0;const P=regs(n).reduce((a,j)=>{const w=S.R[j].pop;gap+=w*popRate(j);return a+w},0);gap/=P||1;
 // どれも、得るものが費用(収入の割合)を上回りそうなときだけ。women と elder は、付いていないときの減りに直して比べる
 const L=DEMOC.lab,cut=Math.max(f.law/(x.pol.women?L.women:1),f.lab/(x.pol.women?L.women:1)/(x.pol.elder?L.elder:1)),old=f.old/(x.pol.elder?DEMOC.old.elder:1);
 on('women',cut*(1-L.women)>POL.women.c*1.1);on('elder',old*(1-DEMOC.old.elder)+(f.lab>=f.law?cut*(1-L.elder):0)>POL.elder.c*1.1);
 on('natal',x.pol.natal?i.net>0&&gap<.0002+.002*np:rich&&!atW&&gap<-.0002+.0014*np);on('care',x.pol.care?i.net>0&&(gap<.0002+.0008*np||(x.wb??1)<.9):rich&&(gap<-.0004+.0006*np||(x.wb??1)<.85))}
// o:自国の「おまかせ国家運営」(steward.js)の任せ方 {men:徴兵の重み,mx:集める人数の上限,dev:開発の重み,bld:砦と建物も建てるか,cut:赤字なら兵を減らすか}。渡さなければ、これまでと同じ
function aiEcon(n,o){const x=S.N[n],R=regs(n);if(!R.length)return;const f=fronts(n,R),atW=enemies(n).length>0,pre=!atW&&preps(n).length>0,base=x.cap>=0&&S.R[x.cap].o===n?x.cap:R[0];
 if(n!==S.me)aiMan(n,atW);
 const PA=WU.pol.ai,lw=PA.law(n,atW);for(let l=4;l>=0;l--)if(l<=(atW?(surrenderParts(n).lost>.2?4:x.we>=WEAR.ai.stop&&!invaded(n)?2:lw??3):pre?3:lw??(agg(n)>50?2:1))&&S.ten>=lawReq(n,l)){x.law=l;break}
 // 戦争中は、前線の部隊で攻めるための資金を、手持ちの7割まで残す
 const keep=atW?Math.min(x.mo*.7,strikeCost(n,f.map(a=>[a[0],.88]),take,(f[0]||[])[0])):0;let bud=(x.mo-keep)*(atW||pre?.95:.6*PA.save(n));if(bud<20)return;const ups=income(n);if(ups.net<0&&!atW&&!pre){const p=PA.trim(n);if(p&&!S.rd[n]&&(!o||o.cut))disbandAll(n,p,true);return}if(ups.net<-x.mo*.3)return;
 // 平和な小国は、徴兵を毎月の黒字の一部までに抑えて、開発の資金をためる
 const sm=atW||pre?0:Math.min(1,(1-devRate(devEco(n)))*SDEV.ai.k),dk=PA.draft(n)*(o?o.men:1),ds=bud*.42*dk;let dm=Math.min(ds,ds*(1-sm)+ups.net*SDEV.ai.draft*sm);if(sm&&ups.up>(ups.net+ups.up)*(1-SDEV.ai.pay*sm))dm=0;const order=[...f.slice(0,4).map(a=>a[0]),...R.map(i=>[i,quota(i)]).sort((a,b)=>b[1]-a[1]).slice(0,8).map(a=>a[0])];
 let mx=o?o.mx:Infinity;for(const i of order){if(dm<10||mx<10)break;const c=draft(n,i,Math.min(mx,dm/draftCost(i),quota(i)*.35*Math.min(1,dk)));mx-=c;dm-=c*draftCost(i)}
 const left=x.mo-keep;for(const k in DEV)aiDev(n,R,k,left*Math.min(.9,(DEV[k].ai[atW?1:0]+SDEV.ai[k]*sm)*PA.dev(n,k)*(o?o.dev:1)));if(o&&!o.bld)return;if(atW&&f.length&&x.mo>1500&&rnd()<.25)fort(n,f[0][0]);
 if(atW&&f.length&&x.mo>1500&&rnd()<.25)raise(n,f[0][0],rnd()<.5?'def':'hosp');else if(!atW&&x.mo>3000&&rnd()<.2){const i=R[Math.floor(rnd()*R.length)],L=PA.build(n);raise(n,i,L[Math.floor(rnd()*L.length)])}
 // 国防を重んじる政権は、平和なうちに、友好国でない国との国境へ砦を築く
 const fp=atW?0:PA.forts(n);if(fp&&rnd()<fp){const i=R.filter(i=>S.R[i].f<3&&fortCost(i)<x.mo*.2&&nb(i).some(j=>S.R[j].o!==n&&!friend(n,S.R[j].o))).sort((a,b)=>value(b)-value(a)||S.R[a].f-S.R[b].f)[0];if(i!==undefined)fort(n,i)}
 // 技術を重んじる政権は、研究所を増やして訓練を早める
 const lp=atW?0:PA.labs(n);if(lp&&rnd()<lp){const i=R.filter(i=>!canRaise(n,i,'lab')&&bcost(i,'lab')<x.mo*.25).sort((a,b)=>bcost(a,'lab')-bcost(b,'lab'))[0];if(i!==undefined)raise(n,i,'lab')}}
/* スキル選び。コンピューターの国と、任せた自国 */
// 国の状況から、効果の種類ごとに値打ちを何倍に見るかを決める。ふだんの値打ちは data.js の SKU。見えない兵力は est の推定で数える
// PICK:左から、費用を重く見る度合い、次の段の値打ちを見込む割合、好みの列の倍率、同じ枝を続けたときの1個あたりの上乗せ(最大10個)、くじの幅、枝の釣り合い(値打ちの見積もりは枝で少しずれるので、3つの枝が同じくらい選ばれるように合わせる)
const PICK={cost:.55,next:.4,col:1.8,run:.03,dice:.3,br:{at:1.4,df:1,sp:1.05}},AKEY=['at','sg','rg','pn','fh','tw','pu','tk','sv','sc','dash'],DKEY=['df','fs','ct','fg','nb','cd','fc','es','sr'],SEAK=['ld','sa','sea','hn','hr','cv','cd'];
function aiWant(n){const x=S.N[n],R=regs(n),E=enemies(n),atW=E.length>0,has=R.length||1,m=Object.fromEntries(Object.keys(SKU).map(k=>[k,1])),up=(v,...L)=>{for(const k of L)m[k]*=v};
 const near=[...new Set(R.flatMap(i=>M[i].a))].filter(j=>{const o=S.R[j].o;return o!==n&&(atW?war(n,o):!friend(n,o))}),part=(L,t)=>L.length?L.filter(i=>t.includes(M[i].t)).length/L.length:0,cs=R.filter(i=>COAST[i]).length/has,isl=!R.some(i=>M[i].a.some(j=>S.R[j].o!==n));
 const foes=atW?E:[...new Set(near.map(j=>S.R[j].o))],me=pwr(n)||1,gap=(atW?foes.reduce((a,e)=>a+est(n,e),0):Math.max(0,...foes.map(e=>est(n,e))))/me,hurtN=invaded(n)||surrenderParts(n).lost>.05,ag=agg(n)/50,inc=income(n);
 // 攻めるか守るか。攻撃的な国と勝っている国は攻め、攻めこまれた国と、強い国に囲まれた国は守り
 const A=clamp(ag,.5,1.6)*(hurtN?.6:atW?1.25:1)*(gap>2?.7:1),D=clamp(2-ag,.5,1.6)*(hurtN?1.7:1)*clamp(.7+gap*.4,.8,1.6);
 up(A,...AKEY,...Object.keys(SIT.a).filter(k=>k!=='mb'));up(D,...DKEY,...Object.keys(SIT.d).filter(k=>k!=='mb'));
 // 地形。攻める先と自国の土地の割合
 const F=near.length?near:R;up(part(F,'pd')/.4,'ap');up(part(F,'fj')/.25,'af');up(part(F,'ma')/.25,'ah');up(part(F,'c')/.2+.3,'ac');up(part(F,'fjmac')/.6,'rg');up(part(R,'pd')/.4,'ob');up(part(R,'fjma')/.45,'dw');up(part(R,'c')/.2+.2,'dc');up((part(F,'pd')+part(R,'pd'))/.8,'mb');
 // 海。海のない国には値打ちがなく、島国には大きい
 up(cs?(isl?3:.3+cs*1.2):0,...SEAK);if(!cs&&!isl)up(.3,'hi');if(isl)up(.3,'en','nw');
 // 兵力の差、国の広さ
 up(clamp(1.6-gap*.6,.3,1.5),'nu','pu');up(clamp(gap,.4,2),'ud','ut','rp','nb');up(clamp(has/12,.25,2),'kmx','mv','qk','ra','far');up(clamp(has/6,.4,1.4),'mu','ms','dash','st');if(has<=6)up(2,'cp','hm');
 // 占領地・建物・同盟・貿易・維持費・疲労
 const got=R.filter(i=>!native(i)).length/has;up(.4+got*4,'nw','rb');up(.4+R.reduce((a,i)=>a+S.R[i].f+lvl(i,'def'),0)/has*2,'fs','fg');up(.6+near.filter(j=>seen(n,j)&&(S.R[j].f||lvl(j,'def'))).length/(near.length||1)*3,'sg');up(1+Math.min(3,allies(n).length+mates(n).length)*.8,'aj');
 up(clamp(listOf(S.tr,n).length/3,.2,2.5),'td');up(clamp(inc.up/(inc.base||1)/.35,.4,2.5),'uk');up(atW?.4:1.3,'dv');up(atW?1.5:.8,'md','hu','rv','sc','wr');up(1+x.we/30,'wr');return m}
// 国ごとの好み。枝ごとに左・中・右のどの列を好むかを、国とゲームのくじ(攻撃性)から決める。保存データには何も足さない
const tasteOf=(n,b)=>{let h=Math.round(agg(n)*997)|0;for(const c of n+b)h=Math.imul(h^c.charCodeAt(0),16777619);return Math.floor(seq(h)*3)-1};
const SKN={};for(const k of SKS)for(const q of SK[k].r)(SKN[q]=SKN[q]||[]).push(k);
const civWant=(n,c)=>c==='ind'?(enemies(n).length?.11:.2):c==='gov'?.03+.35*Math.min(1,regs(n).filter(i=>hm(i)!==n).length/(regs(n).length||1)*2):.05;
// 次に取るもの。値打ちを費用で割り、国の好みと少しのくじを掛けて、一番高いもの。その先に取れるようになるスキルの値打ちも少し見る
function pickRes(n){const o=[...SKS.filter(c=>!has(n,c)&&opened(n,c)),...CIVS.filter(c=>tCost(n,c))].filter(c=>inLane(n,c)!==c);if(!o.length)return null;const m=aiWant(n),T={},c0={};for(const b in SKB){T[b]=tasteOf(n,b);c0[b]=SKS.filter(k=>SK[k].b===b&&has(n,k)).length}
 const e=skf(n),val=k=>{const s=SK[k];let v=0;for(const f in s.f){const room=SKX[f]===undefined?s.f[f]:Math.max(0,Math.min(s.f[f],SKX[f]-e[f]));v+=room*SKU[f]*m[f]}return v*PICK.br[s.b]*(Math.abs(s.x-T[s.b])<.1?PICK.col:1)*(1+PICK.run*Math.min(10,c0[s.b]))},sc=k=>val(k)/SK[k].c**PICK.cost;
 return o.map(c=>[c,(SK[c]?sc(c)+PICK.next*Math.max(0,...(SKN[c]||[]).filter(k=>!has(n,k)).map(sc)):civWant(n,c)/tBase(n,c)**PICK.cost)*(1-PICK.dice/2+PICK.dice*rnd())]).sort((a,b)=>b[1]-a[1])[0][0]}
// 自分で選ぶ国は、取れるものができた月に知らせる。任せた国は、選んだものの費用を黒字の半分までずつ積み立て(x.sv)、足りたら訓練を始める。ほかの訓練が終わるまでは、積み立てたまま待つ
// 予約があれば、それを先に進める。徴兵と建設を任せているときは、資金を使いきられないように、予約の分も同じように積み立てる
function study(n,net){const x=S.N[n],me=n===S.me;train(n);const put=c=>{const v=clamp(tCost(n,c)-x.sv,0,Math.max(0,Math.min(x.mo,net*Math.min(.8,.5*WU.pol.ai.study(n)))));x.mo-=v;x.sv+=v};
 if(me&&!S.auto.res&&rvOf(n).length){x.cn=false;if(S.auto.econ)put(x.rv[0]);else{x.mo+=x.sv;x.sv=0}rvGo(n);return}
 if(me&&!S.auto.res){x.mo+=x.sv;x.sv=0;const c=SKS.some(c=>!learnNo(n,c));if(c&&!x.cn)log('新しいスキルを取れるようになった',1,[n]);x.cn=c;return}
 if(rvOf(n).length)x.cur=x.rv[0];else if(!x.cur||!tCost(n,x.cur)||SK[x.cur]&&!opened(n,x.cur)||inLane(n,x.cur)===x.cur)x.cur=pickRes(n);const c=x.cur;if(!c){x.mo+=x.sv;x.sv=0;return}
 put(c);if(x.sv<tCost(n,c)||nowOn(n))return;
 x.mo+=x.sv;x.sv=0;learn(n,c);x.cur=null}
// 他国の領土を使った出兵。自分の領土から攻められる敵がいないとき、敵に隣り合う味方や協定国の領土へ、後方の部隊を送る。役目がなくなれば帰す
const GUEST={far:5,pct:.5,max:.4},spots=(n,h)=>regs(h).filter(i=>nb(i).some(j=>war(n,S.R[j].o)));
function aiGuest(n){const out=[];if(!enemies(n).length&&!S.gs.some(g=>g.n===n))return;for(const g of abroad(n))if(!locked(n,g.i)&&!staying(n,g.i)&&!baseOf(n,g.i)&&!nb(g.i).some(j=>war(n,S.R[j].o))){const j=near1(n,g.i);if(j>=0)move(g.i,j,1,n)}else out.push(g);
 if(!enemies(n).length||regs(n).some(i=>threat(n,i)))return;const i=regs(n).filter(i=>!locked(n,i)).sort((a,b)=>movable(b).m-movable(a).m)[0];if(i===undefined||movable(i).m<1000)return;
 const gone=[...abroad(n),...S.mv.filter(f=>f.n===n&&f.h)].reduce((a,f)=>a+f.m,0);if(gone>men(n)*GUEST.max)return;
 const L=hosts(n).flatMap(h=>spots(n,h)).filter(j=>turns(i,j,n)<=GUEST.far).sort((a,b)=>dist(i,a)-dist(i,b)),on=out.map(g=>g.i),j=L.find(j=>on.includes(j))??L[Math.floor(rnd()*Math.min(3,L.length))];
 if(j===undefined)return aiPass(n,i);const pg=spare(n,i,GUEST.pct,garrison(n)(i));if(!pg||!move(i,j,pg,n))return;const g=gens(n).find(g=>ready(g)&&g.at===i);if(g)genMove(n,g.id,j)}
// 通れる国がないとき、敵に隣り合う近くの国へ通行協定を持ちかける。着くまでの月数より長く、手持ちの7割で払える期間にする
function aiPass(n,i){if(rnd()>=.12)return;const E=enemies(n).filter(e=>pwr(n)>est(n,e)*.7),near={};for(const e of E)for(const j of regs(e).flatMap(nb)){const h=S.R[j].o,k=turns(i,j,n);if(k<=GUEST.far)near[h]=Math.min(near[h]||99,k)}
 const h=Object.keys(near).filter(h=>!passNo(n,h)&&rel(n,h)>-20&&!E.some(e=>friend(e,h))).map(h=>[h,rel(n,h)-near[h]*5+rnd()*20]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0];if(!h)return;const z=.8+rnd()*.5,cost=k=>Math.round(passFair(n,h,k)*z/10)*10,k=[12,9,6,4].find(k=>k>near[h]+2&&cost(k)<=S.N[n].mo*.7);if(!k)return;const c=cost(k);
 if(h===S.me){if(!S.of.length)S.of.push({f:n,ty:'pass',k,c})}else if(rnd()*100<passP(n,h,k,c,h))passDeal(n,h,k,c)}
// 月の移動に使う資金は、手持ちの MVF.ai まで。B.c が残り
const moveBy=(B,i,j,p,n)=>{const a=S.N[n].mo,f=move(i,j,p,n,B.c);B.c-=a-S.N[n].mo;return f};
// 将軍を、敵と向き合う地域へ1人ずつ送る
function aiGens(n,fr=fronts(n,regs(n))){const L=fr.map(f=>f[0]),on=new Set(L),has=new Set(gens(n).map(g=>g.at>=0?g.at:g.to));let k=0;if(L.length)for(const g of gens(n))if(ready(g)&&!on.has(g.at)&&!(pool&&!pool.ok(g.at))){const j=L.find(i=>!has.has(i))??L[0];if(genMove(n,g.id,j)){has.add(j);k++}}return k}
function aiMove(n){const B={c:S.N[n].mo*MVF.ai},R=regs(n),own=new Set(R),fr=fronts(n,R);if(fr.length||n!==S.me)refill(n,B);if(!fr.length)return;const P=garrison(n);const d=new Map(fr.map(f=>[f[0],0])),q=fr.map(f=>f[0]);
 while(q.length){const a=q.shift();for(const b of nb(a))if(own.has(b)&&!d.has(b)){d.set(b,d.get(a)+1);q.push(b)}}
 const need=new Map(fr);
 if(!(n===S.me&&S.auto.st))aiGens(n,fr);
 for(const i of R){const r=S.R[i],D=d.get(i);if(D===undefined||r.m-r.fm<200||locked(n,i))continue;
  if(D>0){let j=i;for(let s=0;s<3;s++){const c=nb(j).filter(b=>own.has(b)&&d.get(b)<d.get(j)&&(s===0||!isSea(j,b)));if(!c.length)break;j=c.sort((a,b)=>(need.get(b)||0)-(need.get(a)||0))[0];if(d.get(j)===0)break}
   const p=spare(n,i,S.N[n].cap===i?.55:.9,P(i));if(j!==i&&p>.15)moveBy(B,i,j,p,n)}
  else{const j=nb(i).filter(b=>own.has(b)&&need.has(b)).sort((a,b)=>need.get(b)-need.get(a))[0];if(j!==undefined&&need.get(j)>need.get(i)*2.2&&need.get(i)<.7){const p=spare(n,i,.35,P(i,true));if(p>.05)moveBy(B,i,j,p,n)}}}}
// 着いた月にまた動けるスキル(qk)があれば、もう一度動かす
const aiMoves=n=>{aiMove(n);if(skf(n).qk>0&&S.N[n].al)aiMove(n)};
// 自国が攻められて、守りの戦術を任せていないときは {def:1,…} を渡して止まる。next({dtac,dsp,help}) で続き、結果を {res} で渡す
// 大差で負けそうでも、ほかの地域や、まだ頼んでいない同盟国の援軍で守れる見込みがあれば聞く
const asks=(t,g,D,foes)=>S.R[t].o===S.me&&!S.auto.def&&(Math.min(g.tm,D.tm)>=100&&Math.min(g.tm,D.tm)>.08*Math.max(g.tm,D.tm)||g.tm>=100&&g.tm>D.tm&&aiders(t,foes).filter(z=>!S.N[S.me].dn['rf'+z]).reduce((a,z)=>a+aidMen(aidSrc(S.me,z,t)),D.tm+aidMen(afford(S.me,ownSrc(t),take)))>.4*g.tm);
// 首都のある陸地と陸続きで隣り合っていない敵には、海を渡って上陸する。前線でない沿岸の部隊のうち、遠さで弱まる分を引いても多い順に4地域から出す
const AILAND={n:4,m:1000,p:.6,km:8000,t:12};
function aiLand(n,tg){const c=LAND[S.N[n].cap],E=enemies(n).filter(e=>![...tg].some(([t,s])=>S.R[t].o===e&&s.some(i=>LAND[i]===c&&!isSea(i,t))));if(!E.length)return;const P=regs(n).filter(i=>COAST[i]&&movable(i).m>AILAND.m&&!locked(n,i)&&!threat(n,i));if(!P.length)return;
 for(const e of E)for(const[t]of regs(e).filter(t=>COAST[t]&&!tg.has(t)).map(t=>[t,value(t)/(1+Math.min(...P.map(i=>dist(i,t)))/1000)]).sort((a,b)=>b[1]-a[1]).slice(0,AILAND.t)){const s=P.filter(i=>lands(i,t)&&dist(i,t)<=AILAND.km).map(i=>[i,movable(i,n).m*(1-farCut(i,t,n))]).sort((a,b)=>b[1]-a[1]).slice(0,AILAND.n).map(x=>x[0]);if(s.length)tg.set(t,s)}}
const AITOP=40; // 自動の攻撃が、1か月に勝てるかを調べる地域の数。価値の高い順と、そのほかで勝てそうな所から、それぞれこの数まで
// 着いた船団の上陸と、海の上での迎撃。自国の船団が襲われた戦いは、画面で見せる
function* aiFleet(n){yield* landing(n);if(!S.N[n].al)return;const h=aiHunt(n);if(h&&h.fight.d===S.me&&!S.auto.def)yield{res:h.fight}}
// 攻められた側が自国なら、守りの戦術を尋ねるか。own:任せていない自国の地域か ask:画面に渡す問い
const foeAsk=(n,src,t,gid)=>{const own=S.R[t].o===S.me&&!S.auto.def,g=own&&gather(n,src,t,gid);return{own,ask:own&&g.A.m&&asks(t,g,defender(t,[],undefined,n),[n])?{def:1,n,src,t,gid,foes:[n]}:null}};
// fleet:船団の分が済んでいれば1
function* aiAttackG(n,cap=8,fleet=0){if(n!==S.me&&!fleet){yield* aiFleet(n);if(!S.N[n].al)return}
 const tg=new Map(),wl=n===S.me?0:wearLv(S.N[n].we),tired=n!==S.me&&manShort(n),pa=WU.pol.ai.atk(n),hold=WEAR.ai.atk[wl],bold=n===S.me?1:1+(S.dif-1)*.06;if(tired||wl>=3)cap=Math.ceil(cap/2);for(const i of[...regs(n),...abroad(n).map(g=>g.i)])for(const j of nb(i))if(war(n,S.R[j].o)){if(!tg.has(j))tg.set(j,[]);tg.get(j).push(i)}
 aiLand(n,tg);const P=garrison(n),face=(i,t)=>nb(i).some(j=>j!==t&&war(n,S.R[j].o)); // 攻める先のほかにも敵が隣にいるか
 const L=[...tg].map(([t,s])=>[t,s,value(t)*(S.N[S.R[t].o].cap===t?2:1)/(1+(d=>strength(d.n,d.m))(seen(n,t)?{...S.R[t],n:S.R[t].o}:{...guess(t,1),n:S.R[t].o})/40000)]).sort((a,b)=>b[2]-a[2]);let c=0;
 // 前線が広いと、価値の高い順の上位が固い所ばかりになる。それだけを見て止まらないよう、下位からも、兵力で上回る所を加える
 if(L.length>AITOP)L.push(...L.splice(AITOP).filter(([t,s])=>{const d=seen(n,t)?S.R[t].m*might(S.R[t].o):guess(t,1).m*might(S.R[t].o);return strength(n,s.reduce((a,i)=>a+(locked(n,i)?0:movable(i,n).m),0))>d*1.2}).slice(0,AITOP));
 for(const[t,s]of L){if(c>=cap)break;if(!war(n,S.R[t].o)||opAt(t)&&opAt(t).z[n])continue;const src=afford(n,s.filter(i=>movable(i,n).m>150&&!locked(n,i)).map(i=>[i,spare(n,i,lands(i,t)?AILAND.p:tired?.7:.88,P(i,face(i,t))),n]).filter(x=>x[1]>0),take,t);if(!src.length)continue;
  const gid=genBest(n,src.map(x=>x[0]),t);let g=gather(n,src,t,gid);const D=defender(t,[],n,n);if(!g.A.m||g.A.m<300&&D.m>50)continue;let sm=sim(g.A,D,ctxOf(t,g.sea,g.far,n,g.dirs),null);
  // 1国で勝てないときは、同じ敵と戦う同盟国に出兵を頼む
  if(!sm.win&&sm.pd<.85&&n!==S.me){const h=partners(n,t).filter(z=>z!==S.me&&war(z,S.R[t].o)&&rnd()*100<coChance(n,z,t,'ask'));if(h.length){for(const z of h)for(const i of coRegs(z,t))src.push([i,.45]);g=gather(n,src,t,gid);sm=sim(g.A,D,ctxOf(t,g.sea,g.far,n,g.dirs),null)}}
  const shy=agg(n)<50&&n!==S.me&&hm(t)!==n,must=hm(t)===n||S.N[S.R[t].o].cap===t||D.tm<g.tm*.1||sm.pa>=WEAR.ai.sure,good=()=>sm.win&&sm.pa*bold>(shy?.74:.66)+pa+(Math.max(tired?.1:0,must?0:hold)),own=S.R[t].o===S.me&&!S.auto.def;
  // 援軍が来そうなら、それも数えて決める。ただし、読みが外れて数えないことも半分ある。自国が援軍を出すかは、任せていなければ分からない
  if(good()&&!own&&rnd()<.5){const c=ctxOf(t,g.sea,g.far,n,g.dirs),h=resPlan(g.A,t,c,n);if(h.length)sm=sim(g.A,defender(t,h,n,n),c,null)}
  if(good()){if(n!==S.me&&!g.A.co.length&&src.every(([i])=>crosses(i,t))){if(!S.mv.some(f=>f.a&&f.n===n&&f.j===t)){sail(n,src,t);c++}continue}
   let dt,ask=false;const foes=[n,...g.A.co.map(z=>z.n)];if(asks(t,g,defender(t,[],undefined,n),foes)){ask=true;dt=yield{def:1,n,src,t,gid,foes}}const res=attack(n,src,t,undefined,gid,dt||(own&&!ask?{help:[]}:undefined));c++;if(res&&dt)yield{res};yield* draftAsk();
   // 「電撃侵攻」などのスキルがあれば、奪った地域の部隊で、その先も続けて攻める
   if(res&&res.took&&skf(n).dash>0&&S.N[n].al&&S.R[t].o===n)for(const j of M[t].a)if(war(n,S.R[j].o))L.push([j,[t],0])}}}
function aiAttack(n,cap){for(const _ of aiAttackG(n,cap));}
function aiDip(n){const x=S.N[n],E=enemies(n),ag=agg(n),wl=wearLv(x.we);x.dn={};if(readyStep(n))return;
 if(!E.length)for(const o of preps(n))muster(n,o,{t:prepOf(n,o).t,mv:[]}); // 準備期間のあいだに、宣戦した国もされた国も、国境へ兵を集める
 if(E.length&&!x.vs)for(const e of E){if(S.N[e].vs||!war(n,e)||wwHold(n,e))continue;const d=S.t-S.war[K(n,e)],gw=bigWar(sideOf(n),sideOf(e))&&!chiefs(n,e),lead=z=>member(z)&&member(z).h===z;if(gw&&(S.bj[n]!==undefined&&!lead(e)||S.bj[e]!==undefined&&!lead(n)))continue;if(bigWar(member(n),member(e))&&!(chiefs(n,e)&&e===S.me))continue; // 大戦の講和は、盟主どうしがまとめる(rivalry)
  if(d>(wl>=4?6:10)&&rnd()<(e===S.me?.2:.12)*WEAR.ai.dip[wl]*(gw?.25:1)*(manShort(n)?1.6:clear(n,e)&&manShort(e)?.6:1)*WU.pol.ai.peace(n,e)){ // 兵が足りなければ講和を急ぎ、相手の兵が足りないと分かっていれば粘る
  
  if(e===S.me){const want=Math.max(talkEdge(e,n),talkEdge(n,e,n)>60?50:0,chiefs(n,e)&&wwStill()?70:0);if(rnd()*100<want&&!S.of.some(o=>o.f===n)){const T=aiTerms(n,e),v=ballot(n,e,T);if(v&&!passed(v))voteNo(v);else S.of.push({f:n,ty:'peace',T})}} // 勝っている国は、条件を突きつけてくる
  else if(rnd()*100<chance('peace',e,n)&&rnd()*100<chance('peace',n,e)){const w=warEdge(n,e,n)>=warEdge(e,n,n)?n:e,l=w===n?e:n;settleBy(w,l,askTerms(w,l,Math.min(45,(talkEdge(w,l)-60)*WU.pol.ai.greed(w))))}}}
 if(E.length&&(manShort(n)||wl>=3)&&rnd()<.15){const b=[...new Set([...allies(n),...mates(n)])].find(b=>b!==S.me&&!can('call',n,b));if(b)act('call',n,b)} // 補充が追いつかなければ、戦っていない同盟国に参戦を頼む
 if(x.vs){if(pwr(n)>pwr(x.vs)*.8&&rnd()<.08){log(`${nm(n)}が${nm(x.vs)}からの独立を宣言した`,1,[n,x.vs]);x.vs=null;forget()}return}
 {const g=WU.pol.ai.aid(n);if(g)act('aid',n,...g)}
 if(rnd()<.05*WU.pol.ai.dip(n)){const c=alive().filter(b=>b!==n&&!war(n,b)&&!friend(n,b)&&!prepOf(n,b));if(c.length){const b=rnd()<.6?c.reduce((p,q)=>rel(n,q)>rel(n,p)?q:p):c[Math.floor(rnd()*c.length)];const ty=rel(n,b)>WU.pol.ai.allyAt(n)?'ally':rel(n,b)>10?(rnd()<.5?'trade':'nap'):'good';if(b===S.me&&ty!=='good'){if(!S.of.length&&!(ty==='trade'?trade(n,b):ty==='nap'&&nap(n,b)))S.of.push({f:n,ty})}else act(ty,n,b)}}
 if(S.t<6||rnd()*100>ag*.022*(.5+S.ten/100)*WEAR.ai.war[wl]*WU.pol.ai.war(n))return;if(hitBusy(n)||manShort(n)||manSpent(n))return;
 const c=new Set(),mb=member(n);for(const i of regs(n))for(const j of nb(i)){const o=S.R[j].o,ob=mb&&blocOf(o);if(ob&&(heat(mb,ob)<BLOC.war||n!==mb.h&&rnd()<.7))continue;if(hitable(n,o))c.add(o)}
 let b=null,bs=0;const lim=WEAR.ai.odds[wl]*WU.pol.ai.odds(n),fw=WU.pol.ai.far(n);for(const o of c){if(o===S.me&&S.t<8)continue;const r=hitOdds(n,o);if(r<lim||rel(n,o)>35)continue;const s=Math.min(r,6)*(1-rel(n,o)/80)*(1+S.N[o].v/20)*(manSpent(o)?1.3:1)*(fw!==1&&!edge(n,o).some(i=>nb(i).some(j=>S.R[j].o===o&&!isSea(i,j)))?fw:1)*(causes(n,o).length?CAUSE.ai:1)*(.5+rnd());if(s>bs){bs=s;b=o}}
 if(!b)return;const sn=rnd()<PREP.ai(n);if(!sn)proclaim(n,b,S.t+1);else if(b===S.me){S.rd[n]={t:S.t+2+Math.floor(rnd()*2),mv:[]};muster(n)}else declare(n,b,'sneak')}
/* ---- 国境への集結と警告 ---- */
// コンピューターの国が自国(S.me)に奇襲をかけると決めると、宣戦しないまま、2〜3か月かけて国境へ部隊を集める。S.rd={国:{t:奇襲する月,mv:[[どこから,どこへ,人数]]}}
// 集めているあいだに条件が崩れると(仲がよくなる、不可侵条約を結ぶ、守りを固めるなど)、あきらめて引き揚げる
const RDY={pct:.6,cap:.3,min:500,odds:1.4},hitable=(n,o)=>o!==n&&!prepOf(n,o)&&!friend(n,o)&&!barred(n,o)&&!nap(n,o)&&!pact(n,o)&&!pact(o,n)&&!S.bs.some(b=>b.n===n&&b.h===o||b.n===o&&b.h===n)&&!war(n,o);
// n が o を攻めるときの、国力の比。o の味方の国も数える
const hitOdds=(n,o)=>{let P=est(n,o);const top=S.N[o].vs;if(top)P+=est(n,top);for(const a of backers(top||o))P+=est(n,a)*(war(n,a)?0:mates(top||o).includes(a)?.8:.5);return(pwr(n)+(blocOf(o)?mates(n).reduce((a,m)=>a+pwr(m),0)*.7:0))/P};
const hitBusy=n=>{const x=S.N[n],E=enemies(n);return E.length+preps(n).length>=(agg(n)>70&&x.we<40?3:1)||x.we>=WEAR.ai.stop||over(n)>=OVER.stop||E.some(e=>est(n,e)>pwr(n)*.6&&!M_far(n,e))};
const edge=(n,o)=>regs(n).filter(i=>nb(i).some(j=>S.R[j].o===o));
function muster(n,o=S.me,P=S.rd[n]){const G=garrison(n),F=edge(n,o),on=new Set(F);for(const i of regs(n)){if(on.has(i)||locked(n,i)||threat(n,i)||movable(i).m<RDY.min)continue;
  const j=F.map(j=>[j,turns(i,j,n),dist(i,j)]).filter(x=>S.t+x[1]<=P.t).sort((a,b)=>a[2]-b[2])[0];if(!j)continue;const f=move(i,j[0],spare(n,i,S.N[n].cap===i?RDY.cap:RDY.pct,G(i)),n);if(f&&f.m)P.mv.push([i,j[0],f.m])}}
function standDown(n){const P=S.rd[n];delete S.rd[n];for(const[i,j,m]of P.mv)if(S.R[i].o===n&&S.R[j].o===n){const v=movable(j).m;if(v>0)move(j,i,Math.min(1,m/v),n)}}
// 準備を1か月進める。続けているなら true
function readyStep(n){const P=S.rd[n];if(!P)return false;const o=S.me;if(war(n,o)){delete S.rd[n];return false}
 if(S.N[n].vs||!hitable(n,o)||!edge(n,o).length||rel(n,o)>35||hitBusy(n)||hitOdds(n,o)<RDY.odds){standDown(n);return false}
 if(S.t<P.t)muster(n);else{delete S.rd[n];declare(n,o,'sneak')}return true}
// 警告は、自国の隣の地域にいる他国の兵の数だけで決める。隣はいつでも見えるので、隠れた兵力は漏れない
// S.wt={b:{自国の隣の地域:{国:ふだんの兵の数}},m:{国:兵士の合計},on:{国:{t:始まった月,a:前の人数,z:今の人数,at:[集まっている地域]}}}
// 国全体の兵が増えた分は、集結に数えない。ふだんの数は、毎月すこしずつ今の数に近づける
const WATCH={up:1.35,min:3000,face:.2,ease:.3,keep:3,max:8};
function borderMen(){const me=S.me,b={};for(const i of regs(me))for(const j of nb(i))if(!b[j]&&S.R[j].o!==me)b[j]={};for(const j in b){const o=S.R[j].o;if(!friend(me,o))b[j][o]=S.R[j].m}for(const g of S.gs)if(b[g.i]&&!friend(me,g.n)&&g.m)b[g.i][g.n]=g.m;return b}
function watch(){const me=S.me,now=borderMen(),was=S.wt,on=was?was.on:{},W=S.wt={b:{},m:{},on:{}},by={};if(!S.N[me].al)return;
 for(const j in now)for(const o in now[j]){const m=now[j][o],k=by[o]=by[o]||{z:0,a:0,at:[],near:new Set()},g=was&&was.m[o]?Math.max(1,men(o)/was.m[o]):1,p=was&&was.b[j]?(was.b[j][o]||0)*g:m;k.z+=m;k.a+=p;if(m-p>=500)k.at.push([+j,m-p]);for(const i of nb(+j))if(S.R[i].o===me)k.near.add(i);(W.b[j]=W.b[j]||{})[o]=m>p?p+(m-p)*WATCH.ease:m}
 for(const j in now)W.b[j]=W.b[j]||{};
 for(const o in by){const k=by[o],face=[...k.near].reduce((a,i)=>a+S.R[i].m,0),up=k.z>=k.a*WATCH.up&&k.z-k.a>=WATCH.min&&k.z>=face*WATCH.face,P=S.rd[o],old=on[o],at=k.at.sort((a,b)=>b[1]-a[1]).map(x=>x[0]);W.m[o]=men(o);
  if(old){const c=old.z=Math.round(k.z),gone=!P&&(c<old.a+(old.p-old.a)*.5||old.a>=old.p);old.p=Math.max(old.p,c);old.at=[...new Set([...old.at,...at])].filter(i=>now[i]&&now[i][o]);
   if(!P&&S.t-old.t>=WATCH.keep&&(gone||S.t-old.t>=WATCH.max)||gone&&!war(me,o)){if(gone&&!war(me,o))log(`${nm(o)}の軍が、${nm(me)}との国境から引き揚げた`,1,[me,o])}else W.on[o]=old;continue}
  if(!up&&!P)continue;const w=W.on[o]={t:S.t,a:Math.round(k.a),z:Math.round(k.z),p:Math.round(k.z),at:up&&at.length?at:Object.keys(now).filter(j=>now[j][o]).map(Number)};
  log(up?`${nm(o)}が${nm(me)}との国境近くに軍を集めている(${M[w.at[0]].n}${w.at.length>1?'など':''}・兵${fmt(w.a)}人から${fmt(w.z)}人に)`:`${nm(o)}の国境の部隊が、${nm(me)}に向けて戦いの準備を始めた`,1,[me,o]);S.log[S.log.length-1].wn=o;w.up=up}}
const alarms=()=>S.wt?Object.entries(S.wt.on).filter(([o])=>S.N[o].al&&!friend(S.me,o)).map(([n,w])=>({n,...w,at:w.at.filter(i=>S.R[i].o!==S.me)})):[];
const M_far=(n,e)=>!regs(n).some(i=>M[i].a.some(j=>S.R[j].o===e));

/* ---- ターン ---- */
function refresh(roll){ec={};recall();demoClose(roll);for(const n of CODES){const x=S.N[n];x.v=0}for(let i=0;i<M.length;i++)S.N[S.R[i].o].v+=value(i);for(const n of CODES){const x=S.N[n];if(!x.al)continue;x.pw=Math.max(20,power(n)+x.v*1500);x.pk=Math.max(x.pk*.99,men(n),1)}S.ms=avgMs()}
// 毎月の資金の増減。コンピューターの国は難しさで変わる。賠償金と基地の維持費は、払う額と受け取る額をそろえるので変えない
const flow=(n,inc=income(n))=>(inc.net-inc.rep-inc.bas)*(n===S.me?1:[.8,1,1.25][S.dif])+inc.rep+inc.bas;
function monthly(n){const x=S.N[n],inc=income(n);x.mo+=flow(n,inc);spent(n,'u',inc.up);spent(n,'b',bases(n).reduce((a,b)=>a+b.c,0));
 if(x.mo<0){baseBroke(n);{let c=0;for(const i of regs(n)){const r=S.R[i],m=Math.floor(r.m*.97);c+=r.m-m;r.m=m;r.fm=Math.min(r.fm,m)}discharge(n,c)}x.mo=0;if(n===S.me)log('資金が尽き、兵士の一部が離れた。「国勢」の「経済・収支」で軍を解散すると、維持費を減らせる',1,[n])}
 study(n,inc.net);
 if(n===S.me){const v=over(n);if(v>0&&!x.ox){x.ox=1;log('占領地が増えすぎて治めきれず、軍の維持費と反乱が増え始めた',1,[n])}else if(!v&&burden(n)<OVER.free*.7)x.ox=0}
 wearIn[n]=[inc.net,inc.base,inc.up,x.mo];if(n===S.me&&inc.wear)for(const r of S.wr)if(r.wy)r.wy.m+=inc.wear;x.dn={};
 for(const i of regs(n))heal(i);demoMonth(n)}
function check(){if(S.end)return S.end;if(!S.N[S.me].al)S.end='lose';else if(alive().every(n=>n===S.me||S.N[n].vs===S.me)){S.end='win';S.nw.push({uni:1,t:S.t,no:issue(),E:[]})}return S.end}
// いまの世界情勢に見合う緊張度(0〜100)。戦争中の国の経済力の割合、1国への経済力の集中、包囲網、陣営どうしの対立で決まる
// 毎月、緊張度はここへ近づく。宣戦や降伏が減る終盤でも、戦争や対立が続くかぎり0にはならない
const TEN={war:35,top:25,coal:10,bloc:15,dn:.9,up:1};
function tenBase(){const L=alive(),sum=L.reduce((a,n)=>a+S.N[n].v,0)||1,atW=L.reduce((a,n)=>a+(enemies(n).length?S.N[n].v:0),0)/sum,top=Math.max(0,...L.filter(n=>!S.N[n].vs).map(ecoShare));
 let h=0;for(let i=0;i<S.bl.length;i++)for(let j=i+1;j<S.bl.length;j++)h=Math.max(h,bigWar(S.bl[i],S.bl[j])?100:heat(S.bl[i],S.bl[j]));
 return TEN.war*atW+TEN.top*clamp((top-.2)/.5,0,1)+(S.co&&S.co.st?TEN.coal:0)+TEN.bloc*h/100}
function tenStep(){const b=tenBase();S.ten=S.ten>b?Math.max(b,S.ten-TEN.dn):Math.min(b,S.ten+TEN.up)}
// 覚え書き(tc)は、UI へ渡すあいだは使わない。問い合わせや戦いを渡したあとは、作り直す(途中経過を知らせるだけなら、続きから使う)
function* turnSteps(){const g=turnRun();tk=null;for(let a;;){let r;tc=tk||memo();try{r=g.next(a)}finally{tk=tc;tc=null}if(r.done){tk=null;return}if(typeof r.value!=='string')tk=null;a=yield r.value}}
function* turnRun(){ // 国の記号か、守りの戦術の問い合わせ(aiAttackG)を渡す。 UIが途中経過を出せるよう、国ごとに区切る
 const me=S.me;pool=null;draftFlush();WU.invade?.step();if(S.auto.st&&WU.steward)WU.steward.step();else{if(S.auto.econ)aiEcon2();if(S.auto.move){aiQuell(me);aiMoves(me)}}if(S.auto.st||S.inv)yield* draftAsk();const mark=S.lc||0;
 fundWin();const od=alive().filter(n=>n!==me);for(let i=od.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[od[i],od[j]]=[od[j],od[i]]}
 for(const n of od){if(!S.N[n].al)continue;aiDip(n);recall();if(!S.N[n].al)continue;opInvite(n);aiGuest(n);aiBase(n);aiQuell(n);aiRel(n);PS.ai(n);aiEcon(n);if(enemies(n).length){const lim=1+Math.floor(S.N[n].v/50*TOTAL/worldV());yield* aiAttackG(n,lim);if(S.N[n].al)aiMoves(n)}else if(!S.rd[n]&&!preps(n).length)refill(n);yield n}
 // だれも損害を与えていない国は降伏しない。戦わずに全土が手に入るのを防ぐ
 for(const n of alive()){if(n===me)continue;const p=surrender(n);if(p&&merits(n).length&&rnd()*100<p*.35){capitulate(n);yield* draftAsk()}}
 S.t++;if(S.t%12===0)DM.shift();passStep();baseStep();recall();arrive();genArrive();PS.step();for(const n of alive())monthly(n);rebelStep();wearStep();dueStep();for(const r of[...S.R,...S.gs])r.fm=0;for(const r of S.R)if(r.dc)delete r.dc;
 refresh(1);demoNote();tenStep();patrStep();for(const k in S.nap)if(S.nap[k]<=S.t)delete S.nap[k];for(const k in S.ws)if(S.ws[k].t!==S.war[k])delete S.ws[k];S.of=S.of.filter(o=>S.N[o.f].al&&(o.ty!=='deal'||prisoner(o.g))&&(o.ty!=='bloc'||blocId(o.b))&&(o.ty!=='vote'||voteOn(o))&&(o.ty!=='peace'||!wwHold(o.f,me))&&(o.ty!=='ww'||blocId(o.b)&&sideOk(me,blocId(o.b)))&&(o.ty!=='pass'||!passNo(o.f,me)&&passUse(o.f,me))&&(o.ty!=='op'||!opNo(o.f,o.i))&&(o.ty!=='base'||baseBid(o)));dealStep();
 prepStep();relStep();coalStep();blocStep();recall();opStep();goalStep();WU.pol.step();watch();S.pl={};S.hist.push([S.N[me].v,regs(me).length]);WU.nations?.step();WU.we?.step();WU.invade?.report();S.rep=S.log.filter(l=>l.k>mark&&l.i);if(!check()&&S.t%12===0)yearEnd()}
function endTurn(){for(const _ of turnSteps());}
function aiEcon2(o){const me=S.me,x=S.N[me],l=x.law;aiEcon(me,o);x.law=l}

/* ---- 開始・保存 ---- */
// 兵器の世代の平均が g の国に持たせるスキル(古い保存データ用)。海軍の強い国は海上輸送も持つ
const skillsOf=(n,g)=>Object.fromEntries([...skillsAt(g),...(WU.NAVY[n]>=25?['sp3','sp6','sp9']:[])].map(k=>[k,1]));
// 装備があったころ(v1.49.0まで)の保存データを、スキルに直す。兵器の世代の平均から持っているスキルを決め、装備と注文は消し、途中の研究は資金に直す
function toSkills(o){const C=['inf','at','art','arm','ftr','bmb','aa','nav'];for(const n in o.N){const x=o.N[n],g=Math.round(C.reduce((a,c)=>a+(x.rs[c]||1),0)/C.length);x.sk=skillsOf(n,g);x.mo+=Math.round((Object.values(x.pr||{}).reduce((a,b)=>a+b,0)+(x.save||0))*SKP*(V0[n]||.1)**SKV);x.sv=0;x.rs={ind:x.rs.ind,gov:x.rs.gov,sat:x.rs.sat};x.cur=null;for(const k of['q','cr','pr','save','bank','rp'])delete x[k]}
 o.mv=(o.mv||[]).filter(f=>f.m>0);o.gs=o.gs.filter(g=>g.m>0);for(const r of[...o.R,...o.mv,...o.gs]){delete r.e;delete r.fe}o.auto.res=false;o.old=1}
// 貢献ポイントのない古い保存データでは、続いている戦争で与えた損害と、いま占領している地域から求める
function meritFill(o){const c=o.cp={},put=(e,z,p)=>{if(p>0){c[e]=c[e]||{};c[e][z]=(c[e][z]||0)+p}};for(const k in o.ws||{}){const w=o.ws[k],[a,b]=k.split('|');if(w.t===o.war[k])for(const[e,z]of[[a,b],[b,a]])put(e,z,(w[e]||[]).reduce((s,x)=>s+x,0))}
 o.R.forEach((r,i)=>{const e=o.own0[i];if(K(e,r.o)in o.war)put(e,r.o,1000+2000*(M[i].v+(r.dv||0)+.1))})}
// 古い保存データを今の形に合わせる。建物・戦死・負傷の記録を足し、なくなった反乱度を消す
// 祖国防衛がなかった版(v1.78.0まで)から続く戦争にも、宣戦の記録が残っていれば効果をつける。1つの保存データに1回だけ
// 宣戦した国のほか、その属国と同じ陣営の国が同じ月に加わった戦争も、侵略に数える(invade と同じ)
function patrFill(o){o.ib=1;const D=[...(o.log||[]),...(o.yl||[])].map(l=>({t:l.t,w:l.w||[],y:/に宣戦布告した$/.test(l.x)})).filter(l=>l.y&&l.w.length===2),on=(q,e,t)=>o.war[K(q,e)]===t;
 for(const{t,w:[a,b]}of D){const X=(o.bl||[]).find(q=>q.m.includes(a));for(const q of CODES)if(q===b||o.N[q].vs===b)for(const e of CODES)if((e===a||o.N[e].vs===a||X&&X.m.includes(e))&&on(q,e,t)&&!D.some(l=>l.t===t&&l.w[0]===q&&l.w[1]===e))(o.iv[q]=o.iv[q]||{})[e]=t}}
// 方面軍と軍団(v3.4.0まで)をやめたので、読みこんだデータから、その印だけを消す。兵・将軍・資金・領土・移動中の部隊には触れない。進めていた攻撃は引きつがない
function noArmy(o){const had=!!(o.ta&&(o.ta.L||[]).length||o.am&&(o.am.L||[]).length);delete o.ta;delete o.am;for(const h of[...o.R,...(o.gs||[]),...(o.mv||[])]){delete h.th;delete h.ar;delete h.af;delete h.wa;delete h.ak}for(const y of o.sy||[])delete y.a;if(had)o.noam=1}
const fill=o=>{PS.fill(o);noArmy(o);o.auto=o.auto||{};o.auto.fill??=true;o.vx=o.vx||{u:'',L:[],w:o.vc?o.t:0};o.wp=o.wp||{};o.wc=o.wc||{};o.bl=o.bl||[];o.bh=o.bh||{};o.bw=o.bw||{};o.bj=o.bj||{};o.bf=o.bf||{};o.ww=o.ww||null;o.ws=o.ws||{};o.nw=o.nw||[];o.due=o.due||[];o.gs=o.gs||[];o.sy=o.sy||[];o.ps=o.ps||{};o.jo=o.jo||[];o.bs=o.bs||[];o.od=o.od||[];o.rd=o.rd||{};o.wt=o.wt||null;o.js=o.js||{};o.dv=o.dv||[];o.dq=(o.dq||[]).filter(q=>!q.au);if(!o.cp)meritFill(o);o.iv=o.iv||{};if(!o.ib)patrFill(o);if(!o.gv){o.gv={};for(const n in o.iv)for(const e in o.iv[n])o.gv[n+'>'+e]=o.iv[n][e]}o.jl=o.jl||[];o.rw=o.rw||[];o.dd=o.dd||0;if(!o.hr){o.hr=1;if(!Object.keys(o.war).some(k=>other(k,o.me)))o.hb=1}for(const r of o.R){delete r.u;r.b=r.b||{};for(const k in r.b)if(!BLD[k])delete r.b[k];r.w=r.w||0;r.od=r.od||0}
 o.R.forEach((r,i)=>{if(r.oc===undefined){const z=o.own0[i],t=o.war[K(r.o,z)];r.oc=t===undefined?null:[z,t]}});for(const n in o.N){o.N[n].kd=o.N[n].kd||0;o.N[n].rs.sat=o.N[n].rs.sat||0;o.N[n].ln=o.N[n].ln||{}}if(Object.values(o.N).some(x=>!x.sk))toSkills(o);return o};
function newGame(me,dif=1,seed){S={v:2,t:0,me,dif,sd:seed===undefined?(Math.random()*2**31)|0:seed,ten:12,R:[],N:{},rel:{},war:{},al:{},nap:{},tr:{},log:[],of:[],own0:M.map(r=>r.o),G:{},gu:{},gk:0,gd:[],ev:[],co:null,cx:0,ag:{},pl:{},mv:[],auto:{econ:false,move:false,res:false,fill:true},hist:[],rep:[],end:null,wr:[],wd:[],nw:[],due:[],yl:[],yr:null,no:0,gs:[],sy:[],ps:{},bl:[],bh:{},bw:{},bk:0,bj:{},bf:{},bt:{},ww:null,jo:[],js:{},cp:{},iv:{},bd:{},dv:[],dq:[],bs:[],od:[],hr:1,wv:1};oc=null;
 for(const n of CODES)S.ag[n]=5+Math.floor(rnd()**1.6*85);
 for(const n of CODES){const rs=Object.fromEntries(CIVS.map(c=>[c,0])),sk={}; // どの国も、スキルなしで始まる
  S.N[n]={al:CAP0[n]!==undefined?1:0,mo:0,rs,sk,ln:{},sv:0,cur:null,law:1,pol:{},we:0,cl:0,cap:CAP0[n]??-1,vs:null,vt:-12,dn:{},pk:1,ls:0,v:0}}
 const hv={},fixed={};M.forEach((r,i)=>{if(root(i)!==i)return;if(r.n in POPX)fixed[r.o]=(fixed[r.o]||0)+POPX[r.n];else hv[r.o]=(hv[r.o]||0)+FV[i]+1});
 S.R=M.map((r,i)=>({o:r.o,m:0,fm:0,f:0,pop:part(i)*(M[root(i)].n in POPX?POPX[M[root(i)].n]:r.w?NAT[r.o][6]*r.w:Math.max(.0005,NAT[r.o][6]-(fixed[r.o]||0))*(FV[i]+1)/hv[r.o]),dr:0,dv:0}));oc=null;fill(S);
 // 平和な世界:同盟も戦争もなく、隣国との友好度は小さなくじで決まる
 M.forEach((r,i)=>{for(const j of nb(i)){const a=r.o,b=M[j].o;if(a<b&&!(K(a,b)in S.rel))S.rel[K(a,b)]=Math.round(rnd()*30-8)}});
 for(const n of CODES){if(!S.N[n].al)continue;const R=regs(n),men=NAT[n][5]*1000;if(enemies(n).length)S.N[n].law=2;
  const w=R.map(i=>{let q=(M[i].v+.5)*(HOME[i]?1:.3);for(const j of nb(i))if(war(n,S.R[j].o)&&!isSea(i,j)){q*=2.6;break}if(S.N[n].cap===i)q*=1.4;return q}),W=w.reduce((a,b)=>a+b,0);
  const T=R.reduce((a,i)=>a+S.R[i].pop,0);
  R.forEach((i,k)=>{const r=S.R[i],s=w[k]/W;r.m=Math.max(20,Math.round(men*s/10)*10);r.dr=men*r.pop/T})}
 DM.open(S,men);for(const n in CAP0)if(M[CAP0[n]].v>=2)S.R[CAP0[n]].f=M[CAP0[n]].v>=5?2:1;
 genInit();refresh();for(const n of alive())S.N[n].hy=[demoRow(n)];S.p0={};for(const n of alive())S.p0[n]=Math.round((pwr(n)-S.N[n].v*1500)/(S.N[n].v||1));for(const n of alive()){S.N[n].mo=Math.max(80,income(n).base*1.5)}
 log(`${nm(me)}の指揮を始めた。世界統一を目指そう`,1,[me]);S.hist.push([S.N[me].v,regs(me).length]);yearStart();watch();WU.pol.init();WU.we?.open();return S}
// 地域を州や都市に分ける前(v1.54.0まで)の保存データを、今の地図に合わせる。もとの番号は中心の地域がそのまま引き継ぐので、将軍・建物・砦・移動中の軍は動かさない。人口・兵・徴兵の記録だけを分ける
function toParts(o){const sh=(x,L,w)=>{const W=L.reduce((a,i)=>a+w(i),0),z=L.map(i=>Math.floor(x*w(i)/W));z[0]+=x-z.reduce((a,b)=>a+b,0);return z},num={};
 for(const k in FAM){const L=FAM[k],r=o.R[k];if(L.length<2)continue;const w=i=>(M[i].v+.5)*(o.N[r.o].cap===i?1.4:1),m=sh(r.m||0,L,w),fm=sh(r.fm||0,L,w),z={...r};num[r.o]=(num[r.o]||0)+L.length-1;
  L.forEach((i,j)=>{const t=j?{o:z.o,f:0,b:{},w:0,od:0}:r;t.m=m[j];t.fm=Math.min(fm[j],m[j]);for(const p of['pop','dr','dv'])t[p]=(z[p]||0)*part(i);if(j){if(z.oc!==undefined)t.oc=z.oc&&z.oc.slice();o.R[i]=t;o.own0[i]=o.own0[k]}})}
 if(o.yr&&o.yr.r)for(const n in num)if(n in o.yr.r)o.yr.r[n]+=num[n];o.cut=1}
const load=o=>{const was=S;pool=null;try{return load0(o)}catch(e){S=was;oc=null;vc={};ec={};if(was)DM.open(was,()=>0);throw e}};
const load0=o=>{if(o&&o.v===2&&Array.isArray(o.R)&&o.R.length===OLDN&&OLDN<M.length&&NAT[o.me])toParts(o);if(!o||o.v!==2||!Array.isArray(o.R)||o.R.length!==M.length||!NAT[o.me])throw Error('保存データを読めません');oc=null;vc={};ec={};o.mv=o.mv||[];S=fill(o);const born=!o.dm;DM.open(S,n=>men(n)+wounded(n)+(captive()[n]||0));if(born){demoClose();for(const n of alive())S.N[n].hy=[demoRow(n)]}if(!o.wr)warFill();if(!o.wv)wearFill();if(!o.bd)bdFill();if(!o.bt)btFill();if(S.ww)S.ww.t0=wwFrom();if(!o.G){Object.assign(o,{G:{},gu:{},gk:0,gd:[],ev:[],co:null,cx:o.t+6});genInit()}S.p0=S.p0||{};if(S.ms===undefined)S.ms=avgMs();if(!S.yr)yearStart();if(S.old){delete S.old;S.p0={};refresh();for(const n of alive())S.p0[n]=Math.round(power(n)/(S.N[n].v||1));log('装備がなくなり、国ごとのスキルに変わった。これまでの兵器の世代に応じたスキルを持っている',1,[S.me])}if(S.cut){delete S.cut;refresh();log('地図の区切りが細かくなり、広かった地域が州や都市に分かれた。兵と人口も、それぞれの地域に分けた',1,[S.me])}if(S.noam){delete S.noam;log('方面軍はなくなり、兵と将軍はいまいる場所に残った。これからは、交戦中の国を選んで「自動侵攻」を始められる',1,[S.me])}// 前の版で、滅んだ国に残ってしまった地域を、隣り合う地域がいちばん多い国に渡す
 for(const n of CODES)if(!S.N[n].al)for(let L=regs(n),k=L.length;k;){for(const i of L){const c={};for(const j of nb(i)){const o=S.R[j].o;if(S.N[o].al)c[o]=(c[o]||0)+1}const o=Object.keys(c).sort((a,b)=>c[b]-c[a])[0];if(o)own(S.R[i],o)}oc=null;L=regs(n);if(L.length===k)break;k=L.length}
 bigFold();WU.pol.init();WU.we?.open();return S};
Object.defineProperty(WU,'S',{get:()=>S});
Object.assign(WU,{sail,crosses,manShort,foeAsk,realFight,draftAsk,guess,occupied,setPool,withPool,getPool:()=>pool,cut,troop,box,threat,near1,homeward,hosts,abroad,guests,spent,staying,moveUnit,strikeBase,payMove,send,fronts,yearEnd,seq,log,pwr,hitOdds,borders,sore});
Object.assign(WU,{seat,relCost,relWait,relStop,relNo,relList,relocate,relStay,relStep,aiRel,keepAt,PREP,prepOf,preps,proclaim,callOff,prepStep,shame});
Object.assign(WU,{rnd,dist,heir,hm,unite,uniteNo,uniteSum,inBig,carveUp,issue,withVs,tension,sendOff,wearWin});
Object.assign(WU,{CAUSE,causes,causeOf,claimed,grudge,PREP,prepOf,preps,proclaim,callOff,prepStep,shame});
Object.assign(WU,{devBatch,offerNo,SHOREG,nearLand,seaField,devSum,skSum,rawP,waves,hits,encOf,ownKm,escP,sitOn,aiWant,SIT,KEEP,keepFree,keepNo,capKm,keepDist,keepBase,keepMul,keepCost,keepSum,keepLeft,landInc,realm,realmAdd,landPlan,landWorth,landPick,landWant,landDrop,draftAi,draftRealm,firstBig,stakes,wwWhy,follow,STAKE,foesL,bigWay,bigFold,takeSide,netPt,MARCH,rebG,march,marchTo,marchOk,marchFrom,marchHold,wearFx,wearLv,wearStep,wearNow,wearLeft,wearWant,wearHit,wearWin,wearFill,wearNews,lawLeft,demoStat,demoType,aheadMen,manRate,manShort,manSpent,lawAge,mobRate,manAt,manpower,manLeft,ageReq,ageWait,ageNo,setAge,agePlan,crisis,birthMul,popFx,SDEV,devEco,devRate,devPlan,ageEff,demoSync,demoClose,demoRow,manEnd,captive,OVER,DEV,devLv,popRate,worldV,hitBusy,burden,over,FUND,incCan,incList,incWho,incSum,incNo,incite,study,rvOf,rvLv,rvNo,rvPath,rvPlan,reserve,unreserve,SIDES,bigKeys,bigPair,toll,setWar,sideAx,sideNm,sideMap,quitWar,barred,PATR,invaded,defends,native,firstNet,COND,helpers,AID,aidBase,aidGain,landPt,merit,merits,carve,landW,landCost,landDeal,draftGuess,draftNew,draftCan,draftTurn,draftBest,draftNear,draftTake,draftStop,draftRun,draftEnd,draftFlush,flow,monthly,upkeep,upkeepAdd,menFor,ARMY0,disbandNo,disband,cutFrom,cutMen,disbandAll,TEN,tenBase,tenStep,REB,alien,rebNeed,rebRisk,rebLeft,rebWar,rise,riseAll,revive,rebelStep,rebels,rebAid,rebOn,quellLoss,quellNeed,quellPlan,quell,POST,garrison,spare,refill,train,nowOn,labSpd,tTime,tLeft,laneOf,inLane,hitKm,seeL,heal,alarms,watch,readyStep,muster,RDY,seaTurns,onLand,HIT,EYEKM,EYEG,EYEW,EYEH,eyeKm,eyeCell,seaSeen,seaEye,fleetAt,isOpen,seaKm:()=>legKm(S.me),seaName,seaNo,seaPlan,seaReach,seaFoes,seaGo,seaPort,seaSrc,seaStrike,seaCut,kmTo,fleetSeen,fleets,hunters,huntCost,huntMen,huntOdds,seaFight,huntNo,hunt,aiHunt,sail,landing,homeKm,farX,coast,crosses,lands,landSrc,farCut,LANDN,aiAttackG,moveSplit,BLOC,WW,sideOf,sameSide,sideN,wwShare,joiners,sideOk,sideCut,joinSide,warJoin,wwAsk,wwWill,wwStep,wwName,FORM,form,formTop,formX,formStep,warName,urgeP,foeB,blocOf,sameBloc,member,mates,backers,blocId,blocNames,blocNew,blocJoin,blocOut,blocEnd,blocStep,rupture,quarrel,cracks,heat,addHeat,bigWar,inBigWar,bond,pull,blocCost,founders,blocNo,blocAct,joinP,inviteP,OPMAX,OPPIN,OPMIN,OPBAD,opAt,opNow,opSrc,opMen,opPlan,opNo,opChance,opWhen,opJoin,opAsk,opCancel,opStep,opPart,opDue,opTake,backTo,owed,missed,owedText,heldBack,heldText,allyHome,standing,favor,followPeace,team,wish,ballot,passed,yeas,voteOn,settleBy,VOTE,majors,fallen,wwLost,wwHold,wwStill,wwMoved,rivalry,opInvite,locked,enter,BASEK,baseCap,baseRoom,growCost,growNo,baseGrow,BASEN,BASEX,baseAt,bases,baseOf,baseRent,baseFair,baseNo,baseP,baseTalk,baseAsk,baseDeal,baseClose,baseBid,baseStep,pact,pass,hosts,abroad,guests,troop,recall,seenG,PMON,pleft,passFair,passUse,passNo,passP,passTalk,passAsk,passOpen,passDeal,SEE,sight,seen,clear,est,DUEN,DUEMAX,PTRY,noTerms,flip,isDemand,isYield,dueMax,claim,cedable,closeTo,warEdge,talkEdge,termPts,peaceP,fitTerms,vsNo,askTerms,yieldTerms,aiTerms,counter,talk,openTalk,sameTerms,propose,conclude,cede,termText,warCost,built,SPCD,SPLUCK,spReady,spOf,TACS,TACP,versus,lvl,bslots,bcost,canRaise,raise,raze,BMAX,care,healing,wounded,TERM,partners,coRegs,coChance,coCost,coAsk,coSrc,aiders,aidSrc,aidMen,AIDSEA,RESP,RESN,ownSrc,aidPart,staying,aidCost,threat,aidChance,aidAsk,pledge,agg,M,ID,HOME,CAP0,CODES,ACT,newGame,load,rel,war,ally,nap,trade,friend,enemies,allies,vassals,alive,regs,nb,isSea,year,month,nm,resist,value,income,tCost,SKS,CIVS,has,opened,kitOf,learn,learnNo,teach,skf,atP,dfP,might,legKm,seaT,quota,draft,draftAll,draftCost,occupied,OCC,lawReq,setLaw,fort,fortCost,develop,devCost,strength,power,sim,movable,take,gather,strikeCost,strikeBase,forecast,attack,surrender,surrenderParts,capitulate,reach,move,arrive,turns,dist,overseas,marching,men,chance,price,can,act,answer,declare,peace,turnSteps,endTurn,refresh,check,fmt,aiAttack,aiDip,aiMove,aiMoves,aiGens,aiQuell,aiEcon,aiEcon2,aiDev,fortCost,addRel,capture,GSLOT,LVX,gens,gname,ready,slots,genAt,guardOf,genMod,streak,STK,CATCH,FREE,KILL,used,jail,lost,prisoner,enlist,release,execute,worth,deal,dealP,haggle,dealStep,fund,TALKS,swaps,swap,genRisk,genMove,genBest,hire,recruit,scout,coal,coalLim,infl,coalStep,coalLeave,menace,coalWant,coalNo,coalJoin,genArrive,goals,goalAdd,goalReady,goalDone,movePlan,moveFee,moveUnit,MVF,defNeed});
})(globalThis);
