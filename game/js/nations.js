// 終盤の外交。超大国の誕生(コンピューターの国どうしの統合)・降伏勧告・自主併合を決める。領土や兵を移す処理は engine.js の unite、降伏のあとの領土分配は capitulate をそのまま使う
/* S.un=最後に統合があった月 S.sn={国:次に降伏を勧告できる月} S.ax=[{f:併合を申し出た国,t:月}] S.axn={国:次に申し出てよい月}。どれも、ないときは「まだ起きていない」と読む
   S.nn・S.ur・S.uh は engine.js の「国家の統合」 */
(function(G){'use strict';const WU=G.WU,{LATE,AREA,AREAOF,LANDNAME,SPANNAME}=WU,U=LATE.union,A=LATE.call,J=LATE.join,S=()=>WU.S,me=()=>WU.S.me,nm=n=>WU.nm(n),N=n=>WU.S.N[n],cl=(v,a,b)=>Math.max(a,Math.min(b,v)),lg=Math.log2;
const names=L=>L.length<4?L.map(nm).join('・'):`${L.slice(0,3).map(nm).join('・')}など${L.length}か国`;
/* ---- 世界国力シェア ---- */
// いちばん大きい国とそのシェア。属国は宗主国に入れる
function leader(){let T=0;const p={};for(const n of WU.alive()){const w=WU.pwr(n),h=N(n).vs||n;T+=w;p[h]=(p[h]||0)+w}let n=null;for(const k in p)if(!n||p[k]>p[n])n=k;return{n,s:n&&T?p[n]/T:0,T,p:n?p[n]:0}}
const share=n=>WU.infl(n);
/* ---- 超大国 ---- */
// シェア s のときの、1回の判定でまとまる確率
function chance(s){let p=0;for(const[a,q]of U.p)if(s>=a)p=q;return p}
const lords=()=>Object.keys(S().nn||{}).filter(n=>N(n).al);
// 国 m が、国 h を中心とする統合に加わりたい度合い。友好・同盟・共通の敵・近さ・同じ地域・首位の国への警戒で増え、対立・過去の戦争・国力が近いことで減る
function want(h,m,L,B){const s=S(),b=B.get(m),gv=k=>s.gv&&s.gv[k]!==undefined,bm=WU.blocOf(m),bh=WU.blocOf(h);let v=WU.bond(h,m)+(b?b.l?18:8:0);const am=AREAOF[m],ah=AREAOF[h];v+=am===ah?12:AREA[ah].near.includes(am)?4:-25;
 if(WU.sameSide(h,m)||bm&&bm===bh)v+=15;else if(bm&&bh)v-=40;v+=cl((L.s-U.from)*90,0,30)+(WU.war(m,L.n)||WU.war(h,L.n)?12:0)+(WU.borders(m).has(L.n)?10:0)-Math.max(0,WU.rel(m,L.n))*.25+Math.min(12,Math.max(0,lg(L.p/Math.max(1,WU.pwr(m))))*1.5);
 if(gv(h+'>'+m)||gv(m+'>'+h))v-=30;const r=WU.pwr(m)/Math.max(1,WU.pwr(h));if(r>.7)v-=(r-.7)*70;return v}
// 参加国と地理に合う名前。すでに使われている名前は避ける
function nameOf(G,rnd=WU.rnd){const s=S(),h=G[0],all=[...new Set(G.flatMap(n=>[n,...((s.nn||{})[n]||{m:[]}).m]))],R=[...new Set(all.map(n=>AREAOF[n]))],C=[...new Set(R.map(r=>AREA[r].c))].sort(),used=new Set([...WU.CODES.filter(n=>n!==h).map(nm),...WU.CODES.map(n=>WU.NAT[n][0])]);
 const own=(s.nn||{})[h];let P=R.length===1?AREA[R[0]].u:C.length===1?LANDNAME[C[0]]:SPANNAME[R.slice().sort().join('|')]||SPANNAME[C.join('|')];if(!P&&C.every(c=>['as','ca','me'].includes(c)))P=LANDNAME.as;P=(P||[]).filter(x=>!used.has(x));if(own&&P.includes(own.n))return own.n;
 if(P.length)return P[Math.floor(rnd()*P.length)];const z=G.slice(1).sort((a,b)=>WU.pwr(b)-WU.pwr(a))[0];return`${WU.NAT[h][0]}・${WU.NAT[z][0]}連邦`}
// 統合の組み合わせを1つ選ぶ。まとまらなければ null。全部の組み合わせは調べず、力のある国を中心に、近い国だけを見る
function pickUnion(L,rnd=WU.rnd){const s=S(),ok=n=>n!==me()&&n!==L.n&&!N(n).vs&&!s.rd[n]&&!(s.co&&s.co.h===n)&&!((s.nn||{})[n]&&s.t-s.nn[n].t<U.rest),X=WU.alive().filter(ok),H=X.slice().sort((a,b)=>WU.pwr(b)-WU.pwr(a)).slice(0,U.cand).map(n=>[n,Math.sqrt(WU.pwr(n))*(.3+rnd())]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
 for(const h of H.slice(0,6)){if(WU.preps(h).length)continue;const B=WU.borders(h),ah=AREAOF[h],pool=X.filter(m=>m!==h&&WU.pwr(m)<=WU.pwr(h)&&(AREAOF[m]===ah||AREA[ah].near.includes(AREAOF[m])||B.has(m)&&B.get(m).l)),c=pool.map(m=>[m,want(h,m,L,B)]).filter(x=>x[1]>=U.want).map(x=>[x[0],x[1]+rnd()*30]).sort((a,b)=>b[1]-a[1]);if(!c.length)continue;
  const size=U.size[0]+Math.floor(rnd()*(U.size[1]-U.size[0]+1)),G=[];let p=WU.pwr(h);for(const[m]of c){if(G.length+1>=size)break;if(p+WU.pwr(m)>L.p*U.top||G.some(g=>WU.rel(g,m)<-25)||WU.uniteNo(h,[...G,m]))continue;G.push(m);p+=WU.pwr(m)}
  if(G.length+1>=U.size[0]&&p/L.T>=U.min)return{a:h,L:G}}return null}
// 統合を行い、記録と号外を残す
function form(a,G,n,L=leader()){const s=S(),was=[a,...G].map(nm),no=s.no,r=WU.unite(a,G,{n});if(!r.ok)return r;s.un=s.t;const c=x=>x.length<5?x.join('・'):`${x.slice(0,4).join('・')}など${x.length}か国`;WU.tension(3);
 WU.log(`${c(was)}が統合し、「${r.n}」が誕生した`,1,[a,...(WU.war(a,me())||WU.friend(a,me())?[me()]:[])]);s.nw.push({mg:1,t:s.t,no:WU.issue(),E:[],...facts(a),was,h:L.n,hn:nm(L.n),hs:Math.round(L.s*100),war:WU.war(a,me())?1:0});return r}
// 号外に載せる、統合した国の数字。その月の実際の値を写しておく
function facts(a){const P=WU.alive().sort((x,y)=>WU.pwr(y)-WU.pwr(x)),T=P.reduce((t,n)=>t+WU.pwr(n),0),R=WU.regs(a);return{a,n:nm(a),land:R.length,pop:Math.round(R.reduce((t,i)=>t+S().R[i].pop,0)*1e6),men:WU.men(a),gen:WU.gens(a).length,rk:P.indexOf(a)+1,sh:+(WU.pwr(a)/T*100).toFixed(1)}}
function unionStep(){const s=S();if(s.t%U.every||s.t<U.first||s.un!==undefined&&s.t-s.un<U.calm)return;const L=leader();if(L.s<U.from||lords().length>=U.max)return;if(WU.rnd()>=chance(L.s))return;const z=pickUnion(L);if(!z)return;form(z.a,z.L,nameOf([z.a,...z.L]),L)}
/* ---- 降伏勧告 ---- */
const ratio=n=>WU.est(me(),me())/Math.max(1,WU.est(me(),n));
// 勧告できない理由。できれば ''
function callNo(n){const s=S();if(n===me()||!N(n)||!N(n).al)return'もう存在しない国';if(!WU.war(n,me()))return'交戦中の国にだけ勧告できる';if(s.dq.some(q=>q.n===n))return'降伏の手続き中';const k=((s.sn||{})[n]||0)-s.t;if(k>0)return`拒否されたため、あと${k}か月は勧告できない`;const r=ratio(n);return r<A.ratio?`国力が相手の${A.ratio}倍以上必要(いまは約${r.toFixed(1)}倍)`:''}
// 受諾の見込み(%)と、その理由。画面の表示と判定は、どちらもこれを使う。乱数は使わない。兵の減り方は、全部見えているときだけ数える
function callP(n){const s=S(),x=N(n),k=me(),r=ratio(n),p=WU.surrenderParts(n),L=[],put=(v,t)=>{v=Math.round(v);if(v)L.push([v,t])},E=WU.enemies(n),F=WU.alive().filter(z=>z!==n&&WU.friend(z,n)),R=WU.regs(n),T=WU.alive().reduce((a,z)=>a+WU.pwr(z),0);
 put(cl(lg(r/A.ratio)*A.power,0,A.powerMax),'国力の差が大きい');put(cl(lg(Math.max(.01,N(k).v)/Math.max(.01,x.v))*A.econ,0,A.econMax),'経済力の差が大きい');if(WU.clear(k,n))put(p.ad*A.army,'兵力を大きく失った');
 put(p.cl?A.cap:-A.capHeld,p.cl?'首都を失った':'首都が健在');put(p.lost*A.lost,'本土を占領された');if(p.lost<.05)put(-A.intact,'本土がほとんど無傷');put(p.we*A.tired,'戦争に疲れている');if(p.we<15)put(-A.fresh,'まだ疲れていない');
 const near=new Set;for(const i of R)for(const j of WU.nb(i))if(s.R[j].o!==n)near.add(j);const mine=[...near].filter(j=>E.includes(s.R[j].o)).length;if(near.size)put(mine/near.size*A.around,'敵に囲まれている');
 const help=F.reduce((a,z)=>a+WU.pwr(z),0)/Math.max(1,WU.est(k,k));if(!F.length)put(A.alone,'助ける国がない');else put(-Math.min(A.friendMax,help*A.friend),'同盟国の救援を期待している');const d=s.t-s.war[k<n?k+'|'+n:n+'|'+k];if(d>=A.longAt)put(A.long,'戦争が長引いている');
 const c=s.cp||{},won=(c[k]||{})[n]||0,lost=(c[n]||{})[k]||0;if(won>lost*1.1&&won>2000)put(-A.winning,'自国との戦いで優勢');const big=Math.max(0,WU.pwr(n)/Math.max(1,T)-.03);put(-Math.min(A.bigMax,big*A.big*3),'大国としての力が残っている');
 const q=(1.25-p.rs/100),up=L.filter(z=>z[0]>0).reduce((a,z)=>a+z[0],0)*cl(q+.35,.6,1.15),dn=L.filter(z=>z[0]<0).reduce((a,z)=>a+z[0],0),v=Math.round(cl(up+dn,A.lo,A.hi));L.sort((a,b)=>Math.abs(b[0])-Math.abs(a[0]));
 return{p:v,up:L.filter(z=>z[0]>0),dn:L.filter(z=>z[0]<0),r,we:p.we,cl:p.cl,lost:p.lost}}
// 勧告する。受け入れれば、ふつうの降伏と同じ手続き(貢献ポイントでの領土の分配)に入る
function call(n){const no=callNo(n);if(no)return{ok:false,no};const s=S(),k=me(),{p}=callP(n);if(WU.rnd()*100>=p){(s.sn=s.sn||{})[n]=s.t+A.cool;WU.log(`${nm(n)}政府は降伏勧告を拒否した。「我々にはまだ戦う力が残されている」`,0,[k,n]);return{ok:false,p,t:s.sn[n]}}
 WU.log(`${nm(n)}が${nm(k)}の降伏勧告を受け入れた`,1,[k,n]);if(s.sn)delete s.sn[n];
 /* まだだれも貢献していないときは、ポイントのないまま手続きをする。領土は相手に残り、戦争だけが終わる */if(WU.merits(n).length)WU.capitulate(n);else WU.carveUp(n,[[k,1,0,0,0]]);WU.recall();WU.invade?.tidy();return{ok:true,p}}
/* ---- 自主併合 ---- */
const offers=()=>S().ax||[];
// 併合を申し出られる状態か。申し出るときと、受け入れる直前の両方で確かめる
function joinNo(n,s0=share(me())){const s=S(),k=me();if(n===k||!N(n).al)return'もう存在しない国';if(s0<J.from)return`自国の世界国力シェアが${Math.round(J.from*100)}%を下回った`;if(N(n).vs)return'他国の属国になった';if(WU.enemies(n).length)return'戦争中';if(WU.pwr(k)/Math.max(1,WU.pwr(n))<J.ratio)return'国力の差が縮まった';return WU.uniteNo(k,[n],1)}
// 申し出る見込み(1か月あたり)。世界を広く治めるほど、どの国との友好度も下がるので、友好だけでは決めない。嫌われていても、差がとても大きければ、あきらめて申し出る
function joinP(n,s0=share(me())){const s=S(),k=me(),r=WU.rel(k,n),t=WU.pwr(k)/Math.max(1,WU.pwr(n)),F=WU.alive().filter(z=>z!==n&&z!==k&&WU.friend(z,n)),near=new Set;if(r<J.hate&&t<J.awe)return 0;for(const i of WU.regs(n))for(const j of WU.nb(i))if(s.R[j].o!==n)near.add(j);const my=near.size?[...near].filter(j=>s.R[j].o===k).length/near.size:0,x=N(n),help=F.reduce((a,z)=>a+WU.pwr(z),0)/Math.max(1,WU.pwr(k));
 return Math.min(J.cap,J.p*cl(1+r/40,J.cold,3)*cl(J.grow[0]+(s0-J.from)*J.grow[1],J.grow[0],J.grow[2])*(1+my*2)*(F.length?cl(1-help*6,.15,.7):1.4)*cl(1+lg(t/J.ratio)*.2,1,2.4)*(x.mo<WU.income(n).base?1.3:1)*(N(k).we>50?.5:1)*(WU.friend(k,n)?1.5:1))}
function joinStep(){const s=S(),k=me();for(const n in s.axn||{})if(s.axn[n]<=s.t)delete s.axn[n];for(const n in s.sn||{})if(s.sn[n]<=s.t||!N(n).al)delete s.sn[n];if(!N(k).al||N(k).vs)return;const s0=share(k);
 if(s.ax){s.ax=s.ax.filter(o=>{const no=s.t-o.t>=J.keep?'返事がないまま時が過ぎた':joinNo(o.f,s0);if(no&&N(o.f).al)WU.log(`${nm(o.f)}が自国への併合の申し出を取り下げた(${no})`,1,[k,o.f]);return!no});if(!s.ax.length)delete s.ax}
 if(s0<J.from||s.end)return;const P=WU.pwr(k),L=WU.alive().filter(n=>n!==k&&!N(n).vs&&P/Math.max(1,WU.pwr(n))>=J.ratio&&!((s.axn||{})[n]>s.t)&&!offers().some(o=>o.f===n)&&!joinNo(n,s0));let c=0;for(const n of L){if(WU.rnd()>=joinP(n,s0))continue;(s.ax=s.ax||[]).push({f:n,t:s.t});WU.log(`${nm(n)}政府が自国への併合を申し出た`,1,[k,n]);if(++c>=J.max)break}}
// 併合すると増えるもの。どれもいまの実際の数
function joinInfo(n){const s=S(),k=me(),R=WU.regs(n),m=WU.men(n);return{n,land:R.length,pop:R.reduce((a,i)=>a+s.R[i].pop,0)*1e6,men:m,gen:WU.gens(n).length,mo:N(n).mo,inc:R.reduce((a,i)=>a+WU.landInc(i,k),0),up:WU.upkeepAdd(k,m)}}
// 受け入れる。1国ずつ条件を確かめ直し、だめになった国は理由を返して残りを進める。併合のあとに世界統一を判定する
function accept(L){const s=S(),k=me(),ok=[],ng=[];const was=[];for(const n of L){if(!offers().some(o=>o.f===n))continue;const name=nm(n),no=joinNo(n),r=no?{ok:false,x:no}:WU.unite(k,[n],{join:1});s.ax=offers().filter(o=>o.f!==n);if(r.ok){ok.push(n);was.push(name);WU.log(`${name}が${nm(k)}に自主的に併合された`,1,[k,n])}else ng.push([n,r.x])}
 if(s.ax&&!s.ax.length)delete s.ax;if(ok.length){s.nw.push({mg:2,t:s.t,no:WU.issue(),E:[],...facts(k),was,hn:nm(k)});WU.invade?.tidy();WU.check()}return{ok,ng}}
function refuse(L){const s=S();for(const n of L){if(!offers().some(o=>o.f===n))continue;(s.axn=s.axn||{})[n]=s.t+J.hold;s.ax=offers().filter(o=>o.f!==n);WU.log(`${nm(n)}からの併合の申し出を断った`,0,[me(),n])}if(s.ax&&!s.ax.length)delete s.ax}
const step=()=>{if(S().end)return;unionStep();joinStep()};
WU.nations={leader,share,chance,lords,want,nameOf,pickUnion,form,facts,step,unionStep,joinStep,ratio,callNo,callP,call,offers,joinNo,joinP,joinInfo,accept,refuse};
})(globalThis);
