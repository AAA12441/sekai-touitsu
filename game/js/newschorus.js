// 新聞に載せる「声」を選ぶ。文は newslinesLife.js・newslinesWar.js・newslinesForeign.js・newslinesPolitics.js・newslinesGeneral.js・newslinesSpecial.js。はじめからある街の声と戦地の外国人の声(newsvoice.js)に、15の欄を足す
// くじは号数と国で決まり、ゲームのくじ(S.sd)は使わない。選んだ声は記事の材料(S.nw・S.wd の1件)と S.vx に残すので、開き直しても、保存して読み直しても変わらない
(function(G){'use strict';const WU=G.WU,{M,nm}=WU,N=WU.news,S=()=>WU.S,me=()=>WU.S.me,P=i=>M[i].n.replace(/\(.+\)$/,'');
/* 印(marks)の一覧。声の一覧の「#」の行と、3つ目の「|」に書く。空白は「すべて」、/ は「どれか」、! は「ではない」、@ は意見の組
 場面  S 開戦(A 攻めた D 攻められた J 味方として加わった) M 戦争中 E 終戦(W 勝ち C 講和 L 敗れた) P 平時 Y 年始 U 世界統一 war いまも戦争中 WS 世界大戦の始まり WE 終わり WW 自国も戦っている大戦 WN 自国は中立の大戦
 長さ  t0 3か月未満 t3 3か月から t6 半年から t12 1年から t36 3年から t60 5年から t120 10年から
 形勢  lead2 圧倒的に優勢 lead1 やや優勢 even 互角 back1 やや劣勢 back2 圧倒的に劣勢 inv 本土に敵がいる capdg 首都に敵が迫る caplost 首都が落ちた capback 首都を取り返した turn 大逆転 multi 別々の戦争を同時に many 敵が3か国以上 foecap 敵の首都を占領 nohome その国はもう無い
 犠牲  dd0 1万人未満 dd1 1万人 dd5 5万人 dd10 10万人 dd50 50万人 dd100 100万人 dd500 500万人 dd1000 1000万人(いちばん上の段だけ) rr2 人口の1%以上 rr3 3%以上 cost 見合わない犠牲 good・bad 損害の比(世界の声では、自国との仲)
 国    rise 成り上がり top10・top3・top1 経済力の順位 q4・half・q75 治める地域の割合 fewleft 残る国が少ない black・red 毎月の収支 poor 蓄えが少ない boom・slump 経済力の伸び mil 維持費が重い army 兵が多い draftlow 徴兵できる人が少ない trade・notrade 貿易の相手 gain 領土を得た landfee 遠い領土の維持費 popdn・popup 人口 old・young 年齢 tired 戦争の疲れ enpop 出生が減り戦死が増えた
 外交  ally・alone 同盟国の有無 allynew・allyend 結んだ・切れた relup・reldn 仲の変化 arms 自国の軍が大きく増えた coal 自国への包囲網 coalby 包囲網の参加国 tense 世界の緊張 nbwar 隣の国の戦争 p60 平和が5年以上 vet 昔の戦争の記憶 pals 味方の国 near 戦場の隣 third 中立の国 mapmany 地図が大きく変わった ww 世界大戦中 felect 選挙の近い国
 占領  occ0・occ6・occ12・occ36 取ってからの月数 freed 取り返した reocc 何度も持ち主が変わった occsur もとの国が降伏 occgone もとの国が無い occreb 反乱軍がいる inpeace もとの国と戦争していない occ1 自国が占領地を持つ enref 敵国から来た homeref 自国の失った地域から来た nbref よその戦争から来た nearfront 前線に近い町 farref 遠い町
 将軍  g1 初勝利 gst 連勝 glose 連敗 gup 数で劣る勝ち gbig 大敗 gcost 犠牲の多い勝ち gdef 首都を守った gcap 敵の首都を取った gsp 必殺技で勝った gspb 大成功 glost 必殺技でも敗れた glv 階級が上がった gpa 珍しい技 gtn 修行中 gvet 歴戦 gfame 名高い gdead 戦死 gnew まだ戦っていない gany だれでも hero 名高い将軍がいる enemy 敵国から見た自国の将軍
 政治  f で始まる印は外国の政治。turn 政権交代 keep 続投 coal 連立 mino 少数与党 low・high 支持率 coup 軍事政権 vote 選挙が近い mon 絶対君主制 war 戦争中。atC・atF は話す人がその国にいること */
const COLS={town:'街の声',front:'前線から',family:'帰りを待つ人々',far:'戦地の外国人の声',enemy:'敵国の街から',occ:'占領地のいま',ref:'故郷を離れて',ally:'同盟国から',third:'世界の声',expert:'専門家はこう見る',pol:'政界の反応',econ:'暮らしと経済',youth:'若い世代は',kids:'子どもたちの声',gen:'将軍の評判',wit:'読者のひとこと'},ORDER=Object.keys(COLS);
/* ---- 声の一覧を読む ---- */
const JP=/銭湯|番頭|落語|七夕|お年玉|ランドセル|柔道|剣道|碁|将棋|年賀|豆腐|そば屋|和菓子|居酒屋|書道|習字|漢字|短冊|柿|味噌|漬物|仏前|みこし|神輿|お米|定食|(?<!石)畳|初夢|縁側|駄菓子|そろばん|福引|成人の祝い/,SEA=/(?<!空)港|船|漁|水兵|灯台|海辺|海沿い|海産|桟橋|岬|艦|造船|海峡/,COLD=/雪|凍|寒い|冬|手袋|暖房/,FARM=/農|牧|牛|羊|畑|村|鉱山/,HILL=/山(?!の前|積)/,CROSS=/教会|修道|牧師|司祭/,WINE=/酒|ワイン/,VOTE=/選挙|投票|一票|野党|与党|連立|会派/,RAIL=/鉄道|駅員|列車|電車|操車|の駅/;
const NOCROSS=new Set('SAU YEM AFG OMA QAT UAE KWT BHR IRN SOM MRT LBY MDV COM ALG MAR TUN TUR UZB TKM TJK BGD PAK BHU NEP MON PRK KSA'.split(' ')),NOWINE=new Set('SAU KWT IRN AFG SOM LBY YEM MDV BRN MRT SDN PAK BGD'.split(' ')),NORAIL=new Set('MDV TUV NRU KIR MHL FSM PLW TON WSM VUT SLB TLS BRB GRD VCT LCA DMA ATG KNA BAH STP CPV COM SYC MLT ICE AND SMR VAT BHU'.split(' ')),CITY=new Set(['VAT','MCO','SGP']);
const h32=x=>{let h=2166136261;for(const c of x)h=Math.imul(h^c.codePointAt(0),16777619);h^=h>>>13;h=Math.imul(h,1540483477);return(h^h>>>15)>>>0},AB='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_',key=x=>{let h=h32(x),s='';for(let k=0;k<4;k++){s+=AB[h&63];h>>>=6}return s};
const PHASE=/^!?(S|M|E|W|C|L|P|U|war|pals|third|enref|homeref|occ\d+|inpeace|enemy)$/;
const cond=x=>{const c=[],g=[];for(const w of x.trim().split(/\s+/))if(w)w[0]==='@'?g.push(w):c.push(w.split('/'));return{c,g:g[0]||''}};
const old=y=>/老|祖|隠居|年金|百歳|最年長|元/.test(y)?'o':/児童|小学|[五六七八九]歳|園児|子$/.test(y)?'k':/学生|高校|若|見習|新人|新任|十.歳|青年|アルバイト/.test(y)?'y':'m';
const BOOK={};let ALL=null;
function book(){if(ALL)return BOOK;ALL=[];for(const cat in N.more){let q=cond('');BOOK[cat]=[];for(const l of N.more[cat].split('\n')){if(!l.trim())continue;if(l[0]==='#'){q=cond(l.slice(1));continue}const[x,y,z]=l.split('|'),e=z?cond(z):{c:[]},c=q.c.concat(e.c.filter(a=>a[0]!=='atC'&&a[0]!=='atF')),a=x+'|'+y,at=(z||'').match(/at[CF]/);
 const o={cat,x,y,h:key(x),c,g:q.g,n:1+1.6*c.filter(a=>!a.every(t=>PHASE.test(t))).length,at:at?at[0]:'',old:old(y),job:y.slice(-2),vars:[...new Set((x+y).match(/\{\w\}/g)||[])].map(v=>v[1]),
  need:{jp:JP.test(a),sea:SEA.test(x),port:SEA.test(y),cold:COLD.test(a),farm:FARM.test(y),hill:HILL.test(y),cross:CROSS.test(a),wine:WINE.test(a),vote:VOTE.test(a)&&cat!=='wit'&&!at&&!/町内会|公約を聞いた/.test(a),rail:RAIL.test(a)}};
 if(o.c.some(a=>a.length===1&&a[0]==='jp')){o.need.jp=true;o.c=o.c.filter(a=>a[0]!=='jp')}o.any=Object.values(o.need).some(Boolean);BOOK[cat].push(o);ALL.push(o)}}return BOOK}
const holds=(l,f)=>l.c.every(a=>a.some(t=>t[0]==='!'?!f.has(t.slice(1)):f.has(t)));
/* 話す人が、その国・その地域に実際にいそうか。i が -1 なら国だけを見る */
const coastal=new Map(),sea=c=>{if(!coastal.has(c))coastal.set(c,M.some((r,i)=>(r.g===c||r.o===c)&&WU.coast(i)));return coastal.get(c)},votes=c=>{const s=S(),p=s.po&&s.po.c&&s.po.c[c];return p?WU.REG[p.r].v!=='':WU.POLN&&WU.POLN[c]?!!WU.POLN[c].el:true};
function fits(l,i,c){if(!l.any)return true;const q=l.need;return!(q.jp&&c!=='JPN'||q.sea&&!sea(c)||q.port&&(i<0?!sea(c):!WU.coast(i))||q.cold&&(i<0?M.every(r=>r.g!==c||Math.abs(r.y)<25):Math.abs(M[i].y)<25)||q.farm&&(CITY.has(c)||i>=0&&M[i].t==='c')||q.hill&&i>=0&&M[i].t!=='m'||q.cross&&NOCROSS.has(c)||q.wine&&NOWINE.has(c)||q.vote&&!votes(c)||q.rail&&NORAIL.has(c))}
/* ---- 使った声の記録 ---- */
// S.vx={u:使った声の印を古い順に4字ずつ,L:[最近の10号。{no,t,k,b,h,s,x,V:[[欄の見出し,[[文,話した人]]]],q:載せた声の印}],w:最後に戦争をしていた月,a:[前の年始の同盟国],r:{国:前の年始の友好度},m:前の年始の兵力}
const KEEP=10,store=()=>S().vx=S().vx||{u:'',L:[],w:0},recent=()=>new Set(store().L.flatMap(p=>p.q.match(/.{4}/gs)||[]));
/* ---- いまの状況 ---- */
const num=n=>n>=1e8?`${Math.round(n/1e7)/10}億`:n>=1e4?`${Math.round(n/1e4).toLocaleString('en-US')}万`:n>=1e3?`${Math.round(n/100)*100}`:String(Math.round(n)),worth=L=>L.slice().sort((a,b)=>M[b].v-M[a].v),land=c=>{const s=S(),L=[];for(let i=0;i<M.length;i++)if(s.own0[i]===c)L.push(i);if(L.length)return L;for(let i=0;i<M.length;i++)if(WU.hm(i)===c||M[i].o===c)L.push(i);return L},held=c=>{const L=land(c).filter(i=>S().R[i].o===c);return L.length?L:land(c)};
const band=t=>t<3?'t0':t<6?'t3':t<12?'t6':t<36?'t12':t<60?'t36':t<120?'t60':'t120',DEAD=[[1e7,'dd1000'],[5e6,'dd500'],[1e6,'dd100'],[5e5,'dd50'],[1e5,'dd10'],[5e4,'dd5'],[1e4,'dd1'],[1,'dd0']];
// 平均年齢
const ages=n=>{const T=WU.DM.total(n);let a=0,t=0;for(let k=0;k<T.M.length;k++){const v=T.M[k]+T.F[k];a+=v*(k+.5);t+=v}return t?a/t:30};
const foesOf=n=>WU.enemies(n);
/* kind:場面(newsvoice.js と同じ。uni は世界統一) q:記事の材料 o:newsvoice.js に渡すもの。{f:印,v:文に入れる言葉,…} を返す */
function scene(kind,q,o){const s=S(),n=me(),x=s.N[n],f=new Set(),v={W:nm(n)},add=(c,...k)=>{if(c)for(const z of k)f.add(z)},en=foesOf(n),live=x.al,uni=kind==='uni',close=/^(won|calm|lost)$/.test(kind),open=/^(attack|defend|joined)$/.test(kind),A=WU.alive(),R=WU.regs(n),wr=s.wr||[],r=close?q:null;
 const sc={f,v,kind,n,E:(o.E||[]).slice(),lost:kind==='lost',R};
 if(uni){f.add('U');add(s.t>=84,'longago');const L=R.filter(i=>WU.hm(i)!==n);if(L.length)v.G=P(L[h32(n+s.t)%L.length]);return sc}
 {const L=sc.E.filter(e=>s.N[e]&&(!close||s.N[e].al));if(L.length)v.F=nm(L[(q.no||0)%L.length])}
 if(kind==='lost'){add(1,'E','L')}
 else if(close)add(1,'E',kind==='won'?'W':'C');
 else if(open)add(1,'S',{attack:'A',defend:'D',joined:'J'}[kind]);
 else if(kind==='wwend'){if(en.length)f.add('M');else if(o.E)add(1,'E','C');else f.add('P')}
 else f.add(en.length?'M':'P');
 if(open&&q.add)f.add('M');if(f.has('M')&&!open)f.add(WU.invaded(n)?'D':'A');if(live&&en.length)f.add('war');
 if(q.y)f.add('Y');add(kind==='ww'&&q.ww===1,'WS');add(kind==='wwend','WE');
 if(s.ww){f.add('ww');const mine=[s.ww.a,s.ww.b].some(z=>z&&z.L.includes(n));add(mine&&en.length,'WW');add(!mine&&!en.length,'WN')}
 // 戦争の長さと犠牲
 const W=r?[r]:wr,t0=Math.min(...(r?[r.t]:wr.map(z=>z.t)),r?r.e:s.t),len=(r?r.e:s.t)-t0,sum=(k,j)=>W.reduce((a,z)=>a+(z.k?z.k[k][j]:0),0),dead=sum('me',0),kill=sum('en',0),cp=sum('me',2);
 if(W.length&&!(open&&!q.add)){add(1,band(len));add(len>=60,'longago');v.M=len;const d=DEAD.find(d=>dead>=d[0]);add(d,d&&d[1]);v.D=num(dead);if(kill>=1)v.X=num(kill);
  const pop=live?WU.demoRow(n)[1]+x.kd:0;sc.rr=pop?dead/pop:0;add(sc.rr>=.03,'rr3');add(sc.rr>=.01&&sc.rr<.03,'rr2');add(dead>=1e4&&(dead>kill||sc.rr>=.003),'cost');add(dead>=1e3&&kill>dead*1.3,'good');add(dead>=1e3&&dead>kill*1.3,'bad');add(cp>=100,'capt')}
 sc.dead=dead;sc.t=len;
 if(!live)return sc;
 v.n=en.length;v.U=Math.round(x.we);add(x.we>=40,'tired');
 // 形勢
 if(en.length){const team=[n,...A.filter(c=>c!==n&&WU.friend(c,n)&&en.some(e=>WU.war(c,e)))],us=team.reduce((a,c)=>a+WU.est(n,c),0),th=en.reduce((a,c)=>a+WU.est(n,c),0),p=us/(us+th||1);v.p=Math.max(1,Math.min(99,Math.round(p*100)));f.add(p>=.8?'lead2':p>=.6?'lead1':p>.4?'even':p>.2?'back1':'back2');
  add(wr.length>1,'multi');add(en.length>2,'many');add(wr.some(z=>{const y=(z.y||[]).map(a=>a[1]);if(y.length<3)return false;const lo=Math.min(...y),e=y[y.length-1];return lo<=-2&&e>0&&e-lo>=4}),'turn');
  const cap=x.cap,h=x.wx&&x.wx.h;add(x.cl||h&&h[1]===1&&s.R[h[0]].o!==n,'caplost');add(h&&h[1]===2&&!x.cl,'capback');add(!f.has('caplost')&&cap>=0&&s.R[cap].o===n&&M[cap].a.some(j=>en.includes(s.R[j].o)),'capdg');
  add(wr.some(z=>(z.b||[]).some(b=>b.s&&b.a&&s.t-b.t<=12)),'sea');
  const pal=team.slice(1);if(pal.length){f.add('pals');v.A=nm(pal[(q.no||0)%pal.length])}}
 const gone=worth(land(n).concat(M.map((_,i)=>i).filter(i=>WU.hm(i)===n)).filter((i,k,a)=>a.indexOf(i)===k&&s.R[i].o!==n&&en.includes(s.R[i].o)));sc.gone=gone;if(gone.length){f.add('inv');v.L=P(gone[(q.no||0)%Math.min(8,gone.length)])}
 add(en.some(e=>{const w=s.N[e].wx,i=w&&w.h?w.h[0]:-1;return i>=0&&s.R[i].o===n}),'foecap');
 // 国の力
 const val=c=>s.N[c].v,rank=1+A.filter(c=>val(c)>val(n)).length,H=s.hist||[],h1=H[H.length-13],h0=H[0],share=R.length/M.length,free=A.filter(c=>c!==n&&s.N[c].vs!==n),inc=WU.income(n);
 v.R=rank;v.Q=Math.round(share*100);v.K=free.length;add(rank===1,'top1');add(rank===2||rank===3,'top3');add(rank>3&&rank<11,'top10');add(share>=.25&&share<.5,'q4');add(share>=.5&&share<.75,'half');add(share>=.75||free.length<=3,'q75');add(free.length<=30,'fewleft');add(h0&&val(n)>=h0[0]*3&&s.t>=24,'rise');
 add(h1&&val(n)>h1[0]*1.12,'boom');add(h1&&h1[0]>0&&val(n)<h1[0]*.93,'slump');add(inc.net>0,'black');add(inc.net<0,'red');v.v=num(Math.max(1,Math.abs(inc.net)));add(x.mo<inc.base,'poor');const k=inc.up/Math.max(1,inc.net+inc.up+inc.wear);v.k=Math.round(k*100);add(k>=.3&&k<1,'mil');
 const pop=WU.demoRow(n),men=WU.men(n);add(men>=pop[1]*.012,'army');add(WU.manRate(n)<WU.DEMOC.low,'draftlow');add(WU.keepSum(n)>inc.base*.04,'landfee');const Y=(x.hy||[]),y=Y[Y.length-1],y1=Y[Y.length-2];if(y&&y[4]>0&&y[5]>0){add(y[4]<y[5],'popdn');add(y[4]>y[5],'popup');v.b=num(y[4]);v.d=num(y[5]);add(y1&&y1[4]>0&&y[4]<y1[4]&&dead>0,'enpop')}
 const age=ages(n);v.O=Math.round(age);add(age>=41,'old');add(age<=24,'young');
 const tr=Object.keys(s.tr||{}).filter(z=>s.tr[z]&&z.split('|').includes(n)).map(z=>z.split('|').find(c=>c!==n)).filter(c=>s.N[c].al&&!WU.war(c,n));v.t=tr.length;add(tr.length,'trade');add(!tr.length,'notrade');if(tr.length)v.B=nm(tr[(q.no||0)%tr.length]);
 // 領土。got:よその国から得た地域
 const got=R.filter(i=>WU.hm(i)!==n&&M[i].o!==n);sc.got=got;const fresh=(r?Object.keys(r.z||{}).filter(i=>r.z[i]===1&&s.R[i].o===n).map(Number):got.filter(i=>s.R[i].tk>s.t-12));add(got.length,'occ1');add(fresh.length,'gain');v.g=fresh.length;if(fresh.length)v.G=P(worth(fresh)[(q.no||0)%Math.min(6,fresh.length)]);
 // 外交。前の年始の記録と比べる
 const X=store(),pals=A.filter(c=>c!==n&&WU.ally(c,n)),pick=L=>L[(q.no||0)%L.length];add(pals.length,'ally');add(!pals.length&&!A.some(c=>c!==n&&WU.friend(c,n)),'alone');
 if(X.a){const a=pals.filter(c=>!X.a.includes(c)),b=X.a.filter(c=>s.N[c].al&&!pals.includes(c)&&!WU.war(c,n));add(a.length,'allynew');add(b.length&&!a.length,'allyend');if(a.length)v.A=nm(pick(a));if(b.length&&!a.length)v.C=nm(pick(b));else if(X.r){const d=Object.keys(X.r).filter(c=>s.N[c].al&&!WU.war(c,n)).map(c=>[c,WU.rel(c,n)-X.r[c]]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))[0];if(d&&Math.abs(d[1])>=20){f.add(d[1]>0?'relup':'reldn');v.C=nm(d[0])}}
  add(X.m&&men>X.m*1.3,'arms')}
 const bd=[...new Set(R.flatMap(i=>WU.nb(i)).map(i=>s.R[i].o))].filter(c=>c!==n&&foesOf(c).length&&!WU.war(c,n)).sort();sc.bd=bd;if(bd.length&&!v.C){f.add('nbwar');v.C=nm(pick(bd))}
 add(s.co&&s.co.st&&s.co.h===n,'coal');add(s.ten>=50,'tense');add(!en.length&&s.t-(X.w||0)>=60,'p60');add((s.vc||0)>0&&s.t-(X.w||0)>=60,'vet');add((q.p&&q.p.f||s.yr&&s.yr.f||0)>=3,'mapmany');
 // 将軍
 const gs=WU.gens(n);add(gs.some(g=>g.tn),'gtn');const hero=gs.filter(g=>g.w>=5).sort((a,b)=>b.w-a.w||a.id-b.id)[0];if(hero){f.add('hero');v.N=WU.gname(hero)}const fell=(s.gd||[]).filter(g=>g.t>=(r?r.t:s.t-12)).slice(-1)[0];sc.fell=fell;sc.hero=hero;if(fell){f.add('gdead')}
 return sc}
/* ---- 欄ごとの、話す人のいる場所と印 ---- */
// 1つの欄は [{f:印,v:言葉,c:話す人の国,at:[地域],w:地域から場所の書き方を作る関数}] のどれかから選ぶ。at が無ければ場所を書かない
const with_=(sc,F,V)=>{const f=new Set(sc.f);for(const k of F)if(k)k[0]==='-'?f.delete(k.slice(1)):f.add(k);return{f,v:{...sc.v,...V}}},mix=(L,r)=>L.map(x=>[r(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
const past0=i=>P(i)===nm(WU.hm(i))?P(i):`${P(i)}(もと${nm(WU.hm(i))})`,spot=(i,c)=>P(i)===nm(c)?P(i):`${P(i)}(${nm(c)})`;
const home=(sc,r)=>{const s=S(),n=sc.n;if(sc.f.has('U')){const by={};for(const i of sc.R)(by[WU.hm(i)]=by[WU.hm(i)]||[]).push(i);return mix(Object.keys(by),r).slice(0,60).map(c=>mix(by[c],r)[0])}const own=sc.R.filter(i=>s.own0[i]===n),L=own.length?own:sc.R.length?sc.R:land(n);return mix(worth(L).slice(0,60),r)};
const CTX={
 // 自国の暮らし。まだ別の戦争が続いているときの終戦の号外では、戦争中の声にする
 life(sc,r){const s=sc.f.has('E')&&sc.f.has('war')?with_(sc,['-E','-W','-C','M'],{}):sc;return[{f:s.f,v:s.v,c:sc.n,at:home(sc,r),w:i=>sc.f.has('U')&&WU.hm(i)!==sc.n?past0(i):P(i),u:sc.f.has('U')}]},
 desk(sc){return[{f:sc.f,v:sc.v,c:sc.n}]},
 enemy(sc,r){const s=S();return mix(sc.E.filter(e=>s.N[e]),r).slice(0,5).map(e=>{const L=land(e),x=s.N[e],near=L.filter(i=>WU.nb(i).some(j=>s.R[j].o===sc.n)),h=x.wx&&x.wx.h,now=x.al?held(e):L,gone=!x.al||!WU.regs(e).length;return{...with_(sc,['-foecap','-nohome','-occreb',h&&s.R[h[0]].o===sc.n&&s.R[h[0]].o!==e&&'foecap',gone&&'nohome',L.some(i=>s.R[i].o===sc.n&&s.R[i].rb>0)&&'occreb'],{}),c:e,at:mix([...new Set([...worth(near).slice(0,8),...worth(now).slice(0,14)])],r),w:i=>spot(i,e)}})},
 occ(sc,r){const s=S(),n=sc.n,out=[];if(sc.lost)return out;const put=(L,F,V,w)=>{if(L.length)out.push({...with_(sc,F,V),c:WU.hm(L[0]),at:mix(L,r),w})},by={};
  for(const i of sc.R){const g=WU.hm(i),q=s.R[i];if(g===n||M[i].o===n&&!sc.f.has('U')){if(q.tk!==undefined&&q.tk>s.t-13&&q.oc&&q.oc[0]!==n&&!sc.f.has('U')){(by['f'+q.oc[0]]=by['f'+q.oc[0]]||[]).push(i)}continue}const a=s.t-(q.tk??0),k=[g,a<6?'occ0':a<12?'occ6':a<36?'occ12':'occ36',(q.nx||0)>=3?'reocc':'',q.rb>0?'occreb':''].join(' ');(by[k]=by[k]||[]).push(i)}
  for(const k of mix(Object.keys(by).sort(),r).slice(0,sc.f.has('U')?14:7)){const L=worth(by[k]).slice(0,12);if(k[0]==='f'){const o=k.slice(1);put(L,['freed'],{F:nm(o)},P);continue}const[g,...F]=k.split(' '),x=s.N[g],at=WU.war(n,g),late=!at;put(L,[...F,!x.al&&'occgone',x.al&&x.su>=0&&'occsur',late&&x.al&&'inpeace'],{F:nm(g)},i=>sc.f.has('U')||late?past0(i):`${nm(n)}が占領した${P(i)}`)}return out},
 ref(sc,r){const s=S(),n=sc.n,out=[],L=worth(sc.R.filter(i=>s.own0[i]===n)),en=foesOf(n),all=[...new Set([...sc.E,...en])].filter(e=>s.N[e]);if(sc.lost){const o=[...new Set(land(n).flatMap(i=>WU.nb(i)))].filter(i=>!sc.E.includes(s.R[i].o)&&WU.hm(i)!==n);return o.length?[{...with_(sc,['homeref'],{}),c:n,at:mix(o,r).slice(0,20),w:i=>`${nm(n)}から${spot(i,s.R[i].o)}へ`}]:out}if(!L.length)return out;if(sc.f.has('U'))return[{f:sc.f,v:sc.v,c:n,at:mix(L.slice(0,30),r),w:P}];
  const bd=L.filter(i=>WU.nb(i).some(j=>all.includes(s.R[j].o))),far=L.filter(i=>!bd.includes(i)),put=(A,F,V,w)=>{if(A.length)out.push({...with_(sc,F,V),c:n,at:mix(A.slice(0,20),r),w})};
  for(const e of mix(all,r).slice(0,3)){const w=i=>`${nm(e)}から${P(i)}へ`,a=bd.filter(i=>WU.nb(i).some(j=>land(e).includes(j)||s.R[j].o===e));put(a,['enref',WU.war(n,e)&&'nearfront'],{E:nm(e)},w);put(far,['enref','farref'],{E:nm(e)},w)}
  const g=(sc.gone||[]).slice(0,6);for(const l of mix(g,r).slice(0,2)){put(far.length?far:L,['homeref'],{L:P(l)},i=>`${P(l)}から${P(i)}へ`);put(bd,['homeref','nearfront'],{L:P(l)},i=>`${P(l)}から${P(i)}へ`)}
  for(const c of(sc.bd||[]).slice(0,4))put(L.filter(i=>WU.nb(i).some(j=>s.R[j].o===c)).concat(L.slice(0,6)),['nbref'],{C:nm(c)},P);if(sc.f.has('vet'))put(L,[],{},P);return out},
 // 友好国。戦争中は、いっしょに戦っている国と、見守っている国を分ける
 ally(sc,r){const s=S(),n=sc.n,U=sc.f.has('U'),F=sc.lost?[...new Set((sc.r&&sc.r.b||[]).flatMap(b=>b.h||[]))].filter(z=>s.N[z].al):WU.alive().filter(z=>z!==n&&WU.friend(z,n)&&!sc.E.includes(z)),fought=z=>sc.E.some(e=>WU.war(z,e))||(sc.f.has('E')&&(sc.kind==='wwend'||(sc.r&&(sc.r.b||[]).some(b=>(b.h||[]).includes(z)))));
  return mix(F,r).sort((a,b)=>fought(b)-fought(a)).slice(0,5).flatMap(z=>{const g=fought(z);if(sc.f.has('E')&&!g&&!U)return[];return[{...with_(sc,['pals',sc.f.has('M')&&!g&&'-M',sc.f.has('M')&&!g&&'S'],{}),c:z,at:mix(worth(held(z)).slice(0,14),r),w:i=>spot(i,z)}]})},
 third(sc,r){const s=S(),n=sc.n,U=sc.f.has('U'),co=s.co&&s.co.st&&s.co.h===n?s.co.m:[],front=new Set(sc.E.concat(n));let F=WU.alive().filter(z=>z!==n&&!WU.war(z,n)&&!sc.E.includes(z)&&(U?s.N[z].vs===n:(co.includes(z)||!WU.friend(z,n)&&!foesOf(z).length)));
  const nb=z=>WU.regs(z).some(i=>WU.nb(i).some(j=>front.has(s.R[j].o)));F=mix(F,r);const big=F.filter(z=>co.includes(z)).slice(0,3),near=F.filter(z=>!co.includes(z)&&nb(z)).slice(0,3),L=[...new Set([...big,...near,...F])].slice(0,9);
  return L.map(z=>{const l=WU.rel(z,n),p=s.po&&s.po.c&&s.po.c[z];return{...with_(sc,['-good','-bad','-nbwar',co.includes(z)?'coalby':'third',near.includes(z)&&'near',l>20&&'good',l<-15&&'bad',p&&p.x>=s.t&&p.x-s.t<=6&&'felect',!co.includes(z)&&WU.regs(z).some(i=>WU.nb(i).some(j=>foesOf(s.R[j].o).length))&&'nbwar'],{C:(()=>{const c=WU.regs(z).flatMap(i=>WU.nb(i)).map(j=>s.R[j].o).find(c=>c!==z&&foesOf(c).length);return c?nm(c):undefined})()}),c:z,at:mix(worth(held(z)).slice(0,14),r),w:i=>spot(i,z)}})},
 // 政界。自国の政治家のほかに、政治の動いた外国の話を入れる
 pol(sc,r){const out=[{f:sc.f,v:sc.v,c:sc.n}],s=S(),Q=s.po&&s.po.c;if(!Q||sc.lost)return out;const L=[];for(const c of Object.keys(Q).sort()){const p=Q[c];if(!s.N[c].al||c===sc.n||(sc.f.has('S')||sc.f.has('E'))&&!sc.E.includes(c)&&!WU.friend(c,sc.n))continue;const F=[],party=WU.REG[p.r].f==='政党'&&p.P.length&&p.g&&p.g.length;
   if(p.E&&s.t-p.E.t<=12&&party)F.push(p.E.r==='turn'?'fturn':/^(keep|lead)$/.test(p.E.r)?'fkeep':'');if(party&&p.y==='coal')F.push('fcoal');if(party&&p.y==='mino')F.push('fmino');if(p.a<30&&party)F.push('flow');if(p.a>=65&&party)F.push('fhigh');if(p.r==='J'&&p.r0!=='J')F.push('fcoup');if(p.x>=s.t&&p.x-s.t<=4&&votes(c))F.push('fvote');if(p.r==='M')F.push('fmon');
   const G=F.filter(Boolean);if(!G.length)continue;const w=(G.includes('fturn')?3:0)+(G.includes('fcoup')?3:0)+(WU.friend(c,sc.n)||sc.E.includes(c)?1:0)+Math.min(2,s.N[c].v/2000)+r()*3;L.push([w,{f:new Set([...G,foesOf(c).length&&'fwar']),v:{...sc.v,C:nm(c),a:Math.round(p.a),P:party?WU.pol.pname(p,p.P[p.g[0]]):undefined},c}])}
  if(!sc.f.has('U'))out.push(...L.sort((a,b)=>b[0]-a[0]).slice(0,5).map(x=>x[1]));return out},
 // 将軍。記録のある戦いだけを話題にする。b:{g:[将軍,必殺技(1 使った 2 大成功),階級が上がった],f:[自軍,敵軍],c:首都の戦い}
 gen(sc,r){const s=S(),n=sc.n,at=home(sc,r),out=[],gs=WU.gens(n),W=sc.r?[sc.r]:s.wr||[],P0=sc.f.has('P'),put=(g,F,V={})=>out.push({...with_(sc,['-hero','-gdead',...F],{N:WU.gname(g),w:g.w,b:g.b,k:g.k,l:g.lv,...V}),c:n,at,w:P});if(sc.lost&&!gs.length&&!sc.fell)return out;
  const B=W.flatMap(z=>z.b||[]).filter(b=>b.g&&(sc.r||s.t-b.t<=12)).sort((a,b)=>b.t-a.t),done={};
  for(const b of B){const g=gs.find(g=>g.id===b.g[0]);if(!g||(done[g.id]=(done[g.id]||0)+1)>3)continue;const mine=B.filter(z=>z.g[0]===g.id),F=[],[own,foe]=b.f||[0,0],l=b.l?b.l[0]:0;
   if(b.w){if(g.w===1)F.push('g1');if(own&&own<foe*.8)F.push('gup');if(l>=2e4||l>=5e3&&l>own*.4)F.push('gcost');if(b.c&&!b.a)F.push('gdef');if(b.c&&b.a&&b.k)F.push('gcap');if(b.g[1])F.push('gsp');if(b.g[1]>1)F.push('gspb')}
   else{if(l>=5e3&&l>own*.5)F.push('gbig');if(b.g[1])F.push('glost');if(mine[0]===b&&mine[1]&&!mine[1].w)F.push('glose')}if(b.g[2])F.push('glv');if(F.length)put(g,F,{T:P(b.i)})}
  for(const g of gs){const F=[],hi=(g.pa||[]).find(id=>WU.PS&&WU.PS.BY[id]&&/^(SR|SSR|UR)$/.test(WU.PS.BY[id].rarity));if(g.k>=3)F.push('gst');if(hi)F.push('gpa');if(g.tn)F.push('gtn');if(g.b>=8)F.push('gvet');if(g.w>=5)F.push('gfame');if(F.length)put(g,F,{s:hi?WU.PS.BY[hi].name:undefined,k:g.k>=3?g.k:undefined});if(sc.f.has('U'))put(g,['gany'])}
  if(sc.fell)out.push({...with_(sc,['-hero','gdead'],{N:sc.fell.nm}),c:n,at,w:P});if(P0&&gs.length&&gs.every(g=>!g.b))for(const g of gs)put(g,['gnew']);
  if(sc.hero&&sc.f.has('war')&&sc.E.length)for(const e of mix(sc.E,r).slice(0,2))out.push({...with_(sc,['enemy','hero'],{N:WU.gname(sc.hero),F:nm(e)}),c:e});return out}};
Object.assign(CTX,{town:CTX.life,front:CTX.life,family:CTX.life,youth:CTX.life,kids:CTX.life,econ:CTX.life,wit:CTX.life,expert:CTX.desk});
/* ---- 選ぶ ---- */
const dice=x=>{let a=h32(x);return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}},put=(x,v)=>x.replace(/\{(\w)\}/g,(_,c)=>v[c]);
// cat の欄に、声を k 人まで足す。Z:この号でもう使ったもの{h:文,y:話す人,i:地域} old:使った声の順番 near:最近の10号の声
function choose(cat,k,C,Z,rank,near,r,L=[],loose){const B=book()[cat],tag={},age={},job={},n0=L.length;let miss=0;if(!C.length)return L;
 for(let j=0;L.length<k&&miss<C.length;j++){const c=C[j%C.length],U=[],V=[];
  for(const l of B){if(Z.h.has(l.h)||near.has(l.h)&&!loose||!holds(l,c.f)||l.vars.some(q=>c.v[q]===undefined))continue;const y=put(l.y,c.v);if(Z.y.has(l.y)||Z.y.has(y))continue;let i=-1;if(c.at&&!l.at){const T=c.at.length;i=-2;for(let q=0;q<T;q++){const a=c.at[(q+j)%T];if(fits(l,a,c.u?WU.hm(a):c.c)){if(!Z.i.has(a)){i=a;break}if(i<0)i=a}}if(i===-2)continue}else if(!fits(l,-1,c.c))continue;
   (rank.has(l.h)?V:U).push([l,y,i])}
  let e=null;if(U.length){const w=U.map(([l])=>l.n*.4**(tag[l.g]||0)*.65**(age[l.old]||0)*.4**(job[l.job]||0)),t=w.reduce((a,b)=>a+b,0);let z=r()*t;e=U[U.length-1];for(let q=0;q<U.length;q++)if((z-=w[q])<0){e=U[q];break}}
  else if(V.length)e=V.reduce((a,b)=>rank.get(b[0].h)<rank.get(a[0].h)?b:a);
  if(!e){miss++;continue}miss=0;const[l,y,i]=e;Z.h.add(l.h);Z.y.add(l.y);Z.y.add(y);if(i>=0)Z.i.add(i);tag[l.g]=(tag[l.g]||0)+1;age[l.old]=(age[l.old]||0)+1;job[l.job]=(job[l.job]||0)+1;
  const bare=i<0||/\{[TLC]\}/.test(l.y)||/\{F\}/.test(l.y)&&!/^(occ|enemy|third)$/.test(cat);L.push([put(l.x,c.v),bare?y:`${c.w(i)}・${y}`,l.h])}
 return L}
/* 欄の選び方。数が大きいほど先に選ぶ */
const RANK={S:'enemy10 expert9 family8 front8 pol7 econ7 third7 ally7 youth6 ref6 kids5 occ5 gen5 wit4',M:'front9 family9 enemy8 occ8 ref7 gen7 expert7 econ7 ally7 youth6 kids6 pol6 wit6 third5',E:'family9 front9 enemy9 occ8 ref8 expert8 gen8 pol7 econ7 ally7 third6 youth6 kids6 wit5',P:'econ8 youth8 kids8 wit8 third8 expert7 pol7 occ7 ally7 front6 family6 ref6 gen6',U:'occ9 front9 family9 ref9 youth9 kids9 econ9 expert9 pol9 wit9 gen9 third8 ally8'};
for(const k in RANK)RANK[k]=RANK[k].split(' ').map(x=>[x.replace(/\d+$/,''),+x.match(/\d+$/)[0]]);
// 号の大きさ。[合計の人数,欄の数,街の声の人数]
const SIZE={normal:[26,6,11],edge:[38,8,13],major:[50,11,17],uni:[80,15,20]},LOW={normal:20,edge:30,major:40,uni:60};
function sizeOf(sc,q,kind){if(kind==='uni')return'uni';if(kind==='lost'||kind==='wwend'||kind==='ww'&&q.ww)return'major';if(/^(won|calm)$/.test(kind))return Object.values(q.E||{}).some(x=>x&&x!=='講和')?'major':'edge';if(/^(attack|defend|joined)$/.test(kind))return'edge';return sc.f.has('caplost')||sc.f.has('capback')||sc.f.has('turn')?'major':'normal'}
/* 場面の声をすべて選んで、記事の箱にして返す。q は S.nw か S.wd の1件。k と o は voice に渡す */
function chorus(kind,q,k,o={}){if(q.vx)return boxes(q.vx);const s=S(),X=store(),no=q.no||q.vn||k,sc=scene(kind,q,o);if(/^(won|calm|lost)$/.test(kind))sc.r=q;const r=dice(`${me()}:${no}:${kind}`),old10=new Set(X.L.flatMap(p=>p.V.flatMap(v=>v[1].map(x=>x[0])))),near=recent(),rank=new Map();for(let i=0;i<X.u.length;i+=4)rank.set(X.u.substr(i,4),i);
 // 大きな犠牲や敗北の直後には、笑い話を載せない
 const grave=sc.lost||sc.f.has('caplost')||sc.dead>=1e5||sc.rr>=.005||!!sc.fell&&sc.f.has('E'),size=sizeOf(sc,q,kind),[tot,cats,town]=SIZE[size],Z={h:new Set(),y:new Set(),i:new Set()},V={},used=[];
 const mem={has:x=>near.has(key(x)),put:x=>used.push(key(x))},base=kind==='uni'?[]:N.voice(kind,k,{...o,mem,grave});{const Y=[...(mem.who||[])],seen=new Set();let j=0;for(const b of base){const c=b.h===COLS.far?'far':'town',L=b.L.filter(x=>{const y=Y.filter(y=>x[1].endsWith(y)).sort((a,b)=>b.length-a.length)[0],bad=old10.has(x[0])||seen.has(y);seen.add(y);return!bad});if(L.length>1)V[c]=L.map(x=>[x[0],c==='town'?x[1].replace(`(${nm(me())})・`,'・'):x[1]]);for(const x of L)used.push(key(x[0]))}for(const y of Y)Z.y.add(y)}for(const h of used)Z.h.add(h);
 const ctx={},C=c=>ctx[c]||(ctx[c]=CTX[c](sc,dice(`${me()}:${no}:${c}`))),fill=(c,n,loose)=>{const L=V[c]||[],b=L.length;choose(c,n,C(c),Z,rank,near,r,L,loose);if(L.length)V[c]=L;return L.length-b};
 fill('town',Math.min(town+Math.floor(r()*3)-1,20));const past=X.L.slice(-2).map(p=>new Set(p.V.map(v=>v[0]))),W=RANK[kind==='uni'?'U':sc.f.has('E')?'E':sc.f.has('S')?'S':sc.f.has('M')?'M':'P'].filter(([c])=>!(c==='wit'&&grave)).map(([c,w])=>[w+r()*5-(past.length&&past[past.length-1].has(COLS[c])?5:0)-(past[1]&&past[0].has(COLS[c])?2:0)-(c==='third'&&sc.f.has('coal')?-3:0)-(c==='ref'&&sc.f.has('inv')?-2:0),c]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
 const count=()=>Object.values(V).reduce((a,L)=>a+L.length,0);let left=cats-Object.keys(V).length;const per=Math.max(3,Math.min(8,Math.round((tot-count())/Math.max(1,left)))),rest=[];
 for(const c of W){if(left<=0){rest.push(c);continue}const n=c==='wit'?Math.min(5,per):per,Zs=[...Z.y],g=fill(c,Math.max(3,n+Math.floor(r()*3)-1));if(g<2){if(g&&V[c]){for(const l of V[c]){Z.h.delete(l[2])}delete V[c];Z.y=new Set(Zs)}continue}left--}
 // 足りないときは、載せた欄の人を増やし、それでも足りなければ欄を増やす。最近の号の声は最後まで使わない
 const least=LOW[size]+2;for(const loose of[false,true]){for(const c of ORDER)if(V[c]&&c!=='far'&&count()<least)fill(c,Math.min(c==='town'?20:8,V[c].length+3),loose);for(const c of rest)if(count()<least)fill(c,5,loose)}
 const out=ORDER.filter(c=>V[c]&&V[c].length).map(c=>[COLS[c],V[c].map(l=>[l[0],l[1]])]),mine=Object.values(V).flat().map(l=>l[2]).filter(Boolean);
 // 使った順番を書きかえる
 const S1=new Set(mine);let u='';for(let i=0;i<X.u.length;i+=4){const h=X.u.substr(i,4);if(!S1.has(h))u+=h}X.u=u+mine.join('');q.vx=out;q.vq=[...new Set([...used,...mine])].join('');
 if(q.y){const n=me(),A=WU.alive();X.a=A.filter(c=>c!==n&&WU.ally(c,n));X.r={};for(const c of A.filter(c=>c!==n).sort((a,b)=>s.N[b].v-s.N[a].v).slice(0,40))X.r[c]=Math.round(WU.rel(c,n));X.m=WU.men(n)}
 if(WU.enemies(me()).length||sc.f.has('E'))X.w=s.t;
 return boxes(out)}
const boxes=V=>V.map(([h,L])=>({k:'vox',h,L}));
/* ---- 過去の新聞 ---- */
// 載せた号を S.vx.L に残す。文は出来上がったまま残すので、あとで国の名前や状況が変わっても同じ紙面になる
function file(q,a){if(!q.vx||q.vf)return a;const X=store();q.vf=1;X.L.push({no:q.no||0,t:q.e??q.t,k:a.k,b:a.b,h:a.h,s:a.s,x:a.x,f:a.p,V:q.vx,q:q.vq});if(X.L.length>KEEP)X.L.splice(0,X.L.length-KEEP);delete q.vq;return a}
const past=()=>store().L.slice().reverse(),again=p=>({k:p.k,no:p.no,b:p.b,h:p.h,s:p.s,x:p.x,f:p.f,p:null,L:boxes(p.V)});
Object.assign(N,{chorus,file,past,again,scene,voices:book,COLS,holds,fits,key,CTX});
})(globalThis);
