// おまかせ国家運営と、ワンタップ操作の計画。どの地域に何をするかを決めるだけで、費用・戦い・徴兵・移動の計算は、すべて engine.js の関数を使う
// 画面には触れない。1回の操作は「計画(…Plan)を作る → 見せる → run… で行う」の順で、計画を作るだけでは何も変わらない
// 敵の兵は、見えている分(seen)と推定(guess)だけを使う。宣戦・同盟破棄・領土の放棄は、ここからは決して行わない
(function(G){'use strict';const WU=G.WU,M=WU.M,S=()=>WU.S,me=()=>WU.S.me,N=()=>WU.S.N[WU.S.me],fmt=x=>WU.fmt(Math.round(x)),nm=n=>WU.nm(n);
/* 方針 */
// f:自動で行うこと w:予算の重み up:軍の維持費を、収入の何割まで許すか(平和なとき) atk:攻撃に踏み切る勝率
const KEYS=['dev','men','move','gen','def','res','fin','atk'];
const POL={
 bal:{n:'バランス型',d:'開発と軍備を均等に進め、国境を守る',f:{dev:1,men:1,move:1,gen:1,def:1,res:1,fin:1,atk:0},w:{dev:1,men:1},up:.35},
 eco:{n:'経済重視',d:'産業を優先し、兵は守りに要る分だけ集める',f:{dev:1,men:1,move:1,gen:1,def:1,res:1,fin:1,atk:0},w:{dev:1.7,men:.35},up:.25},
 mil:{n:'軍事重視',d:'徴兵を優先し、前線へ兵を送る',f:{dev:1,men:1,move:1,gen:1,def:1,res:1,fin:1,atk:0},w:{dev:.6,men:1.7},up:.55},
 dfn:{n:'防衛重視',d:'国境の守りと砦を優先し、攻めには出ない',f:{dev:1,men:1,move:1,gen:1,def:1,res:1,fin:1,atk:0},w:{dev:1,men:1.25},up:.45},
 exp:{n:'領土拡大重視',d:'交戦中の国を、勝てる所から自動で攻める',f:{dev:1,men:1,move:1,gen:1,def:1,res:1,fin:1,atk:1},w:{dev:.7,men:1.5},up:.55},
 hand:{n:'完全手動',d:'何も自動で行わない',f:{dev:0,men:0,move:0,gen:0,def:0,res:0,fin:0,atk:0},w:{dev:1,men:1},up:.5}};
const KEYT={dev:['開発','産業・住宅・建物に資金を使う','develop'],men:['徴兵','前線と人の多い地域で兵を集める','draft'],move:['部隊の配置','後方の兵を国境へ送り、反乱を鎮める','move'],gen:['将軍の配置','将軍を前線へ送り、見いだした兵を取り立てる','general'],def:['防衛','攻められたとき、戦術と自国の援軍を任せる','fort'],res:['研究','スキルを選んで訓練する','research'],fin:['財政の管理','最低残高と毎月の予算を守る。赤字なら平時に兵を減らす','money'],atk:['攻撃','交戦中の敵を、勝てる所だけ攻める。宣戦はしない','attack']};
// いまの任せ方。古い保存データと、これまでの自動運営(S.auto.econ など)は、そのまま読みかえる
const ST0={keep:1,bd:100,cap:0},LOGM=12;
const get=()=>{const a=S().auto,s=a.st;return s?{...ST0,...s,move:!!a.move,def:!!a.def,res:!!a.res}:{...ST0,p:a.econ||a.move||a.def||a.res?'own':'hand',dev:!!a.econ,men:!!a.econ,gen:!!a.move,fin:0,atk:0,move:!!a.move,def:!!a.def,res:!!a.res,L:[]}};
// st を書きこむ。engine.js が見る econ・move・def・res も、いっしょに合わせる
const put=o=>{const a=S().auto,c={...get(),...o};a.st={p:c.p,dev:c.dev?1:0,men:c.men?1:0,gen:c.gen?1:0,fin:c.fin?1:0,atk:c.atk?1:0,keep:c.keep,bd:c.bd,cap:c.cap,L:(a.st&&a.st.L)||[]};a.econ=!!(c.dev||c.men);a.move=!!c.move;a.def=!!c.def;a.res=!!c.res};
const policy=p=>{if(!POL[p])return;put({p,...POL[p].f})},toggle=k=>{const c=get();if(KEYS.includes(k))put({[k]:c[k]?0:1,p:'own'})},on=()=>{const c=get();return KEYS.some(k=>c[k])};
/* 予算 */
// 毎月の収入(支出を引く前)。最低残高と予算は、これの何か月分・何割かで決めるので、国が大きくなっても決め直さなくてよい
const gross=()=>{const i=WU.income(me());return Math.max(1,i.base+Math.max(0,i.trade||0)+Math.max(0,i.trib||0))};
const floorOf=(c=get())=>c.fin?gross()*c.keep:0,purse=(c=get())=>{const free=Math.max(0,N().mo-floorOf(c));return c.fin&&c.bd?Math.min(free,gross()*c.bd/100):free};
// 使ってよい分だけを手元に出して f を行う。残りは取り分けておき、終わったら戻す
const withPurse=(b,f)=>{const x=N(),hold=Math.max(0,x.mo-Math.max(0,b));x.mo-=hold;try{return f()}finally{x.mo+=hold}};
const men=()=>WU.men(me());
// あと何人まで集めてよいか。兵力の上限と、維持費の割合(平和なとき)か、赤字で資金が尽きるまでの長さ(戦争中)で決める
function room(c=get()){let q=Infinity;if(c.cap)q=Math.max(0,c.cap-men());if(!c.fin)return q;const i=WU.income(me()),one=WU.upkeepAdd(me(),1000)/1000;if(!(one>0))return q;const w=WU.enemies(me()).length>0,P=POL[c.p]||POL.bal,top=w?i.net+N().mo/12:Math.min(i.net*.8,gross()*P.up-(i.up||0));return Math.min(q,Math.max(0,top/one))}
/* 兵の要る所 */
const see=j=>WU.seen(me(),j),foeM=j=>see(j)?S().R[j].m:WU.guess(j,1).m,foes=()=>{const n=me();return new Set([...WU.enemies(n),...WU.alive().filter(o=>o!==n&&WU.prepOf(n,o))])};
// 敵か、開戦の準備をしている相手と接する地域。e:隣のいちばん多い敵の兵と、ほかの敵の3割の合計
function fronts(){const E=foes(),A=new Set(WU.alarms().flatMap(w=>w.at)),L=[];for(const i of WU.regs(me())){const r=S().R[i];if(r.rb)continue;const Q=WU.nb(i).filter(j=>E.has(S().R[j].o)||A.has(j)).map(foeM).sort((a,b)=>b-a);if(Q.length)L.push({i,e:Q[0]+Q.slice(1).reduce((a,b)=>a+b,0)*.3})}return L}
const coming=()=>{const m=new Map;for(const f of WU.marching(me()))if(!f.q&&!f.h)m.set(f.j,(m.get(f.j)||0)+f.m);return m};
// 残しておく守備兵を引いた、ほかへ回せる人数
const extraOf=(P,F)=>i=>{const r=S().R[i],keep=Math.max(P(i,F.has(i)),F.has(i)?F.get(i).e*.8:0);return WU.locked(me(),i)||r.rb?0:Math.max(0,Math.min(WU.movable(i,me()).m,r.m-keep))};
// 行き先 T([{i,q:足りない人数}])へ、近くで余っている地域から送る計画。near:着くまでの月数の上限 cost:使ってよい資金
function carry(T,ex,near,cost,min=300){const L=WU.regs(me()).map(i=>[i,ex(i)]).filter(x=>x[1]>=min),left=new Map(L),out=[];let c=0;
 for(const t of T){let q=t.q;const C=L.filter(x=>x[0]!==t.i&&left.get(x[0])>=min).map(([i])=>[i,WU.dist(i,t.i)]).sort((a,b)=>a[1]-b[1]).slice(0,24);for(const[i]of C){if(q<min)break;const k=WU.turns(i,t.i,me());if(k>near)continue;const u=WU.moveUnit(i,t.i,me()),m=Math.floor(Math.min(q,left.get(i),Math.max(0,cost-c)/u));if(m<min)continue;out.push({f:i,to:t.i,m,c:m*u,k});c+=m*u;left.set(i,left.get(i)-m);q-=m}t.r=q}
 return{mv:out,c}}
const sum=(L,k)=>L.reduce((a,x)=>a+x[k],0),uniq=L=>[...new Set(L)];
// 前線の補充。まず近くの余った兵を回し、足りない分をその地域で集める。b:使ってよい資金
function fillPlan(b=N().mo*.5,{move=true,draft=true,mx=Infinity}={}){const P=WU.garrison(me()),L=fronts(),F=new Map(L.map(x=>[x.i,x])),C=coming(),T=L.map(({i,e})=>({i,q:Math.max(P(i,true),e)*1.05-S().R[i].m-(C.get(i)||0)})).filter(t=>t.q>=300).sort((a,b)=>b.q-a.q).slice(0,24);
 let c=0,mv=[];if(move&&T.length){const r=carry(T,extraOf(P,F),3,b*.6);mv=r.mv;c+=r.c}else for(const t of T)t.r=t.q;const dr=[];
 if(draft)for(const t of T){if(!(t.r>=10)||mx<10)continue;const u=WU.draftCost(t.i),q=Math.floor(Math.min(t.r,WU.quota(t.i),mx,Math.max(0,b-c)/u)/10)*10;if(q<10)continue;dr.push({i:t.i,m:q,c:q*u});c+=q*u;mx-=q}
 return{at:uniq([...mv.map(x=>x.to),...dr.map(x=>x.i)]),need:T.length,front:L.length,mv,dr,c,m:sum(mv,'m')+sum(dr,'m'),short:Math.max(0,sum(T,'q'))}}
// 国境へ兵を寄せるだけの計画。守りが足りていても、後方の余った兵を、敵の多い国境へ送る
function shiftPlan(b=N().mo*.5){const P=WU.garrison(me()),L=fronts(),F=new Map(L.map(x=>[x.i,x]));if(!L.length)return{at:[],mv:[],dr:[],c:0,m:0,front:0};const ex=extraOf(P,F),free=sum(WU.regs(me()).filter(i=>!F.has(i)).map(i=>({m:ex(i)})),'m'),W=sum(L,'e')||L.length,T=L.map(x=>({i:x.i,q:free*(x.e||1)/W})).sort((a,b)=>b.q-a.q).slice(0,16),r=carry(T,i=>F.has(i)?0:ex(i),4,b);return{at:uniq(r.mv.map(x=>x.to)),mv:r.mv,dr:[],c:r.c,m:sum(r.mv,'m'),front:L.length}}
// 地域 t へ、周りの余った兵を集める計画
function gatherPlan(t,b=N().mo*.5){const P=WU.garrison(me()),F=new Map(fronts().map(x=>[x.i,x])),r=carry([{i:t,q:Infinity}],extraOf(P,F),2,b,100);r.mv=r.mv.slice(0,8);return{at:[t],mv:r.mv,dr:[],c:sum(r.mv,'c'),m:sum(r.mv,'m'),k:Math.max(0,...r.mv.map(x=>x.k))}}
// 全国での徴兵。月収が赤字にならない範囲で、前線を先に
function draftPlan(b=N().mo*.5,mx=Infinity){const i=WU.income(me()),one=WU.upkeepAdd(me(),1000)/1000,w=WU.enemies(me()).length>0,safe=one>0?Math.max(0,(w?i.net+N().mo/12:i.net*.7)/one):Infinity;let q=Math.min(mx,safe),c=0;const F=new Map(fronts().map(x=>[x.i,x.e])),L=WU.regs(me()).filter(i=>!S().R[i].rb).map(i=>({i,q:WU.quota(i),u:WU.draftCost(i)})).filter(x=>x.q>=10).sort((a,b)=>(F.has(b.i)?1+F.get(b.i):0)-(F.has(a.i)?1+F.get(a.i):0)||a.u-b.u||b.q-a.q),dr=[];
 for(const x of L){if(q<10)break;const m=Math.floor(Math.min(x.q*.6,q,Math.max(0,b-c)/x.u)/10)*10;if(m<10)continue;dr.push({i:x.i,m,c:m*x.u});c+=m*x.u;q-=m}return{at:dr.map(x=>x.i),mv:[],dr,c,m:sum(dr,'m'),up:WU.upkeepAdd(me(),sum(dr,'m'))}}
// 計画を行う。送った・集めた人数と、使った資金を返す
function runMen(p){let m=0,d=0;const a=N().mo,hit=new Set;for(const x of p.mv){const v=WU.movable(x.f,me()).m;if(v>0&&WU.move(x.f,x.to,Math.min(1,x.m/v+1e-9),me())){m+=Math.min(v,x.m);hit.add(x.to);}}for(const x of p.dr){const c=WU.draft(me(),x.i,x.m);if(c){d+=c;hit.add(x.i)}}return{m,d,c:a-N().mo,at:[...hit]}}
/* 開発 */
// how rec:おすすめ(産業を中心に、人口の減る地域は住宅) roi:費用の安い産業から low:開発の少ない地域から。b:使ってよい資金
const DEVH={rec:['おすすめ','収入が増える順に、人口の減る地域には住宅も'],roi:['収益を優先','産業だけを、費用の安い地域から'],low:['遅れた地域を優先','開発の少ない地域から、産業と住宅を']};
function devPlan(b=N().mo*.5,how='rec',L=WU.regs(me())){const n=me(),R=L.filter(i=>S().R[i].o===n&&!S().R[i].rb),Q=[];if(!R.length)return{L:[],c:0,at:[]};const f=i=>WU.hm(i)===n?1:1.25,push=(k,A)=>A.forEach(i=>Q.push({i,k,w:WU.devCost(n,i,k)*f(i)}));push('ind',R);if(how==='low')push('home',R);else if(how==='rec')push('home',R.filter(i=>WU.popRate(i)<0));
 const lv=x=>WU.devLv(x.i,'ind')+WU.devLv(x.i,'home');Q.sort(how==='low'?(a,b)=>lv(a)-lv(b)||a.w-b.w:how==='rec'?(a,b)=>(a.k==='home'?a.w*1.6:a.w)-(b.k==='home'?b.w*1.6:b.w):(a,b)=>a.w-b.w||S().R[b.i].pop-S().R[a.i].pop);
 // 費用は、先に開発した分だけ上がっていくので、種類ごとにまとめて devBatch で数える
 let c=0;const out=[];for(const k of['ind','home']){const A=Q.filter(x=>x.k===k).slice(0,400),top=k==='home'?b-c:A.length===Q.length?b:Math.min(b,Math.max(b*(how==='low'?.5:.75),A.length?WU.devCost(n,A[0].i,k)+1:0)),C=WU.devBatch(n,A.map(x=>x.i),k,1,Math.max(0,top));A.forEach((x,j)=>{if(C[j]!==null){out.push({i:x.i,k,c:C[j]});c+=C[j]}})}
 return{L:out,c,at:uniq(out.map(x=>x.i)),how}}
const runDev=p=>{const a=N().mo,at=new Set;let k=0;for(const x of p.L)if(WU.develop(me(),x.i,x.k)){k++;at.add(x.i)}return{k,at:[...at],c:a-N().mo}};
/* 攻撃 */
// 敵の地域 t を攻める、おすすめの組み合わせ。守備兵を残した余りの兵を使い、足りなければ海からも足す。勝てるなら、多すぎる兵は出さない
// safe:守備兵を残せる分だけで考える(自動の攻撃用)。返り:src=出兵元 gid=将軍 tac=戦術 c=費用 f=見込み thin=守備兵が少なくなるか
// sb:出兵の基本の費用 P:残す守備兵の計算。何か所も続けて調べるときに、先に求めて渡す
function atkPlan(t,{safe,N:K=40,sb,P}={}){const n=me(),o=S().R[t].o;if(!WU.war(o,n))return null;P=P||WU.garrison(n);sb=sb??WU.strikeBase(n,t);const own=i=>WU.troop(i,n).m>0&&WU.movable(i,n).m>0&&!WU.locked(n,i),A=WU.nb(t).filter(own),face=i=>WU.nb(i).some(j=>j!==t&&WU.war(n,S().R[j].o)),mo=N().mo;
 const mk=(L,pf)=>{let src=L.map(i=>[i,pf(i),n]).filter(x=>x[1]>.02&&WU.movable(x[0],n).m*x[1]>=1);const c=WU.strikeCost(n,src,undefined,t,sb);if(c>mo){const b=WU.strikeCost(n,src.map(x=>[x[0],1e-9,n]),undefined,t,sb),k=(mo*.98-b)/Math.max(1e-9,c-b);if(k<=.02)return null;src=src.map(x=>[x[0],x[1]*k,n])}return src.length?src:null};
 const odds=(src,tac,q=K)=>{if(!src)return null;const gid=WU.genBest(n,src.map(x=>x[0]),t),f=WU.forecast(n,src,t,q,gid,{tac,sp:false});return f&&{src,gid,tac,f,c:WU.strikeCost(n,src,undefined,t,sb)}},better=(a,b)=>!a?b:!b?a:b.f.p>a.f.p+.005?b:a;
 const keep=i=>WU.spare(n,i,.95,P(i,face(i))),full=()=>.8,tac0=WU.TACS[0];
 const build=pf=>{let on=A.slice(),z=odds(mk(on,pf),tac0);if(!z||z.f.p<.85){const w=i=>WU.movable(i,n).m*pf(i)*(1-WU.farCut(i,t,n)),L=WU.landSrc(n,t).filter(i=>!on.includes(i)&&own(i)&&w(i)>200).sort((a,b)=>w(b)-w(a)).slice(0,6);for(const j of L){const q=odds(mk([...on,j],pf),tac0);if(q&&(!z||q.f.p>z.f.p+.02)){z=q;on.push(j)}if(z&&z.f.p>=.85)break}}return z};
 let z=build(keep),thin=0;if(!safe&&(!z||z.f.p<.75)){const y=build(full);if(y&&(!z||y.f.p>z.f.p+.08)){z=y;thin=1}}if(!z)return null;
 // 楽に勝てるなら、いちばん少ない兵の地域から外す
 for(let k=0;k<4&&z.src.length>1&&z.f.p>=.97;k++){const s=z.src.slice().sort((a,b)=>WU.movable(a[0],n).m*a[1]-WU.movable(b[0],n).m*b[1]).slice(1),q=odds(s,tac0);if(!q||q.f.p<.97)break;z=q}
 if(z.f.p<.99)for(const q of WU.TACS)if(q!==tac0)z=better(z,odds(z.src,q));
 return{t,o,...z,thin,lack:z.c>mo}}
const runAtk=p=>{return WU.attack(me(),p.src,p.t,undefined,p.gid,{tac:p.tac,sp:false})};
// いま攻められる敵の地域。値打ちと、見えている守備兵(見えなければ推定)で並べる
// auto:自動運営が選ぶとき。自動侵攻に任せた国は、そちらが攻めるので除く
function targets(k=12,auto){const n=me(),L=new Set,E=new Set(WU.enemies(n).filter(e=>!(auto&&S().inv&&S().inv[e])));if(!E.size)return[];for(const i of[...WU.regs(n),...WU.abroad(n).map(g=>g.i)])if(WU.movable(i,n).m>150)for(const j of WU.nb(i))if(E.has(S().R[j].o))L.add(j);return[...L].map(t=>[t,(WU.value(t)+.3)*(S().N[S().R[t].o].cap===t?2:1)/(1+foeM(t)/4e4)]).sort((a,b)=>b[1]-a[1]).slice(0,k).map(x=>x[0])}
// いちばん攻めやすい所。p0:これより低い勝率なら出さない
function bestAtk(p0=.7,k=6,o={}){let z=null;for(const t of targets(k,o.auto)){const p=atkPlan(t,{safe:1,N:24});if(p&&!p.lack&&p.f.p>=p0&&(!z||p.f.p*(WU.value(t)+.3)>z.f.p*(WU.value(z.t)+.3)))z=p}return z}
/* 毎月の自動運営 */
// engine.js の turnRun が、月の始めに1回呼ぶ。徴兵・建設・移動は、コンピューターの国と同じ判断(aiEcon・aiMoves)に、方針の重みと予算を渡して使う
const rec=(L,k,x,y)=>L.push({k,x,y});
function step(){const n=me(),x=N(),a=S().auto,c=get(),P=POL[c.p]||POL.bal,L=[],q0=x.mo,war=WU.enemies(n).length>0;if(!x.al||!on())return;let b=purse(c);if(S().inv)b*=.5;/* 自動侵攻の費用を、翌月に残す */const R=WU.regs(n),lv=()=>R.reduce((a,i)=>a+(S().R[i].o===n?WU.devLv(i,'ind')+WU.devLv(i,'home'):0),0),use=f=>{const m=x.mo;f();b=Math.max(0,b-Math.max(0,m-x.mo));return m-x.mo};
 // 反乱の鎮圧は、ほかより先に
 if(c.move&&WU.rebels(n).length)use(()=>{const m=WU.marching(n).length;WU.aiQuell(n);const k=WU.marching(n).length-m;if(k>0)rec(L,'move',`反乱の鎮圧に${k}部隊を送った`,'反乱中は収入と徴兵が止まるため')});
 if(b>20&&(c.dev||c.men)){const m0=WU.men(n),v0=lv(),mx=c.men?room(c):0,red=WU.income(n).net<0;
  use(()=>withPurse(b,()=>{if(red&&!war&&c.dev){runDev(devPlan(x.mo*.6,'roi'));if(c.fin&&c.men)WU.aiEcon2({men:0,mx:0,dev:0,bld:0,cut:1})}else WU.aiEcon2({men:c.men?P.w.men:0,mx,dev:c.dev?P.w.dev:0,bld:c.dev,cut:c.fin&&c.men});/* 平和なあいだ、予算が残っていれば開発に回す */if(!red&&!war&&c.dev)runDev(devPlan(x.mo*.7,'rec'))}));const dm=Math.round(WU.men(n)-m0),dv=Math.round(lv()-v0);
  if(c.p==='dfn'&&c.dev&&b>200){const F=fronts().map(f=>f.i).filter(i=>S().R[i].f<3&&WU.fortCost(i)<b*.5).sort((a,b)=>S().R[a].f-S().R[b].f)[0];if(F!==undefined)use(()=>{if(WU.fort(n,F))rec(L,'dev',`${M[F].n}の砦を強化した`,'防衛重視の方針で、敵と接しているため')})}
  if(dv>0)rec(L,'dev',`${dv}回開発した`,red?'赤字を減らすため、費用の安い産業から':`「${P.n}」の予算の範囲で、費用の安い地域から`);if(dm>0)rec(L,'men',`${fmt(dm)}人を徴兵した`,war?'前線と、人の多い地域で補充':'収支の余裕の範囲で補充');if(dm<0)rec(L,'men',`後方の兵 ${fmt(-dm)}人を解散した`,'毎月の収支が赤字だったため');if(c.men&&mx<10&&war)rec(L,'men','徴兵を見送った',c.cap&&men()>=c.cap?'兵力の上限に達しているため':'維持費で資金が尽きるおそれがあるため');
  }
 else if((c.dev||c.men)&&c.fin&&q0<floorOf(c))rec(L,'fin','開発と徴兵を見送った',`資金を最低残高(${fmt(floorOf(c))})まで残すため`);
 if(c.move&&b>1){const m=new Set(WU.marching(n)),fm=R.reduce((t,i)=>t+S().R[i].fm,0);use(()=>withPurse(b,()=>{if(war)WU.aiMoves(n);else if((WU.preps(n).length||WU.alarms().length))runMen(shiftPlan(x.mo*.6));else WU.refill(n)}));const Q=WU.marching(n).filter(f=>!m.has(f)),k=Q.length,t=sum(Q,'m')+Math.max(0,R.reduce((t,i)=>t+S().R[i].fm,0)-fm);if(k||t>100)rec(L,'move',`${fmt(t)}人を動かした`,war?'敵の多い前線へ、後方の余った兵を送るため':WU.preps(n).length?'開戦に備えて、国境へ集めるため':'守りの薄い地域を補うため')}
 if(c.gen&&war){const k=WU.aiGens(n);if(k)rec(L,'gen',`将軍${k}人を前線へ送った`,'敵と向き合う地域に将軍がいないため')}
 if(c.atk&&war){let k=0;const top=1+Math.min(5,Math.floor(R.length/25)),got=[],bad=[];for(let g=0;g<top;g++){const p=withPurse(Math.max(b,c.fin?0:x.mo),()=>bestAtk(.8,6,{auto:1}));if(!p)break;use(()=>{const r=runAtk(p);if(r){k++;(r.took?got:bad).push(p.t)}else k=99});if(k>=99||!x.al)break}
  if(got.length)rec(L,'atk',`${got.slice(0,3).map(i=>M[i].n).join('・')}${got.length>3?`など${got.length}地域`:''}を占領した`,'守備兵を残しても、勝率が8割を超えたため');if(bad.length)rec(L,'atk',`${bad.map(i=>M[i].n).join('・')}を攻めたが、占領できなかった`,'勝率は8割を超えていた');if(!k)rec(L,'atk','攻撃を見送った','守備兵を残して、勝率が8割を超える相手がいない')}
 const u=q0-x.mo;a.st.L=[...(a.st.L||[]),{t:S().t,c:Math.round(u),L}].slice(-LOGM)}
// 将軍の配置を任せているとき、判断の要らない知らせを片付ける。枠が空いていれば取り立て、捕虜はそのまま留める
function settle(){const c=get();if(!c.gen||!S().auto.st)return[];const n=me(),out=[];for(let k=0;k<20&&S().ev.length;k++){const e=S().ev[0];if(e.ty!=='cap'&&WU.used(n)<WU.slots(n)){const g=WU.hire(0);if(!g){S().ev.shift();continue}out.push(`${WU.gname(g)}が将軍になった`)}else WU.hire(-1)}return out}
const last=()=>{const L=(S().auto.st||{}).L||[];return L[L.length-1]||null};
/* おすすめの行動 */
// いまいちばん役に立つことを、上から順に出す。k:名前 g:絵 t:すること y:理由 b:ボタン p:計画 c:費用。行うのは ui 側(quickPlay.js)
function advise(skip=new Set){const n=me(),x=N(),i=WU.income(n),L=[],c=get(),war=WU.enemies(n).length>0,prep=WU.preps(n).length>0,mo=Math.max(0,x.mo-(c.fin?floorOf(c):0)),add=o=>{if(!skip.has(o.k))L.push(o)};
 const R=WU.rebels(n).filter(i=>WU.quellPlan(n,i).length)[0];if(R!==undefined)add({k:'quell',g:'attack',t:`${M[R].n}の反乱を鎮める`,y:'反乱中は収入と徴兵が止まる',b:'鎮圧する',i:R});
 const F=war||prep||WU.alarms().length?fillPlan(mo*.6):null;if(F&&F.m>=300&&F.at.length)add({k:'fill',g:'soldier',t:'前線に兵を補充する',y:`${M[F.at[0]].n}${F.at.length>1?`など${F.at.length}地域`:''}へ${fmt(F.m)}人・資金${fmt(F.c)}`,b:'補充する',p:F});
 if(war&&!c.atk){const p=bestAtk(.75,5);if(p)add({k:'atk',g:'attack',t:`${M[p.t].n}を攻撃する`,y:`${p.f.label}・勝率 約${Math.round(p.f.p*100)}%・資金${fmt(p.c)}`,b:'攻撃する',p})}
 if(!c.res&&!WU.nowOn(n)&&!WU.rvOf(n).length){const s=WU.SKS.filter(k=>!WU.learnNo(n,k));if(s.length){const m=WU.aiWant(n),w=k=>Object.entries(WU.SK[k].f).reduce((a,[f,v])=>a+v*(WU.SKU?.[f]||0)*(m[f]||1),0)/WU.tCost(n,k)**.55,k=s.sort((a,b)=>w(b)-w(a))[0];add({k:'learn',g:'research',t:`スキル「${WU.SK[k].n}」を取る`,y:`資金${fmt(WU.tCost(n,k))}・${WU.SK[k].d}`,b:'取る',s:k})}}
 if(!c.dev){const p=devPlan(mo*(i.net<0?.7:war?.25:.5));if(p.L.length)add({k:'dev',g:'economy',t:i.net<0?'産業を伸ばして赤字を減らす':'おすすめの開発を行う',y:`${p.at.length}地域・資金${fmt(p.c)}`,b:'開発する',p})}
 if(!c.men&&!war&&i.net>gross()*.15&&(i.up||0)<gross()*.35){const p=draftPlan(mo*.3);if(p.m>=1000)add({k:'draft',g:'draft',t:'全国で兵を集める',y:`${fmt(p.m)}人・資金${fmt(p.c)}・維持費 毎月+${fmt(p.up)}`,b:'集める',p})}
 if((war||prep)&&!c.move){const p=shiftPlan(mo*.4);if(p.m>=2000)add({k:'shift',g:'move',t:'余った兵を国境へ送る',y:`${p.mv.length}部隊・${fmt(p.m)}人・資金${fmt(p.c)}`,b:'送る',p})}
 add({k:'end',g:'endturn',t:'問題なし。次の月へ進む',y:war?'前線の守りは足りている':'いま急いで行うことはない',b:'進める'});return L}
WU.steward={foeM,extraOf,carry,POL,KEYS,KEYT,DEVH,ST0,get,put,policy,toggle,on,gross,floorOf,purse,withPurse,room,fronts,fillPlan,shiftPlan,gatherPlan,draftPlan,runMen,devPlan,runDev,atkPlan,runAtk,targets,bestAtk,step,settle,last,advise};
})(globalThis);
