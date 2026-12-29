// 新聞の声のテストと計測に使う、いろいろな戦況の作り方。node から読む
for(const f of['map','data','generals','passives','demodata','demography','engine','politicsData','partiesData','partyNames','election','politics','politicsAI','news','newsdesk','newslines','newslinesLife','newslinesWar','newslinesForeign','newslinesPolitics','newslinesGeneral','newslinesSpecial','newsvoice','newschorus','newspage'])require(`../game/js/${f}.js`);
const W=WU,M=W.M;W.mark=n=>`<i>${n}</i>`;W.face=()=>'<svg></svg>';W.man=n=>String(Math.round(n));
const dice=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// 1国ぶんの長い歴史を早回しで作る。戦い・占領・講和・同盟・政変を、くじで直接起こす。each(記事の材料,記事) を号ごとに呼ぶ
// mode:grow 世界を統一するまで領土を広げる lose 国が滅びる ww 世界大戦が起こる calm 戦争をしない 空なら成り行きまかせ
function story(n,seed,years,each,mode=''){const r=dice(seed),pick=L=>L[Math.floor(r()*L.length)];W.newGame(n,1,seed);const s=W.S;s.al={};const D=mode==='grow'?3:mode==='lose'?0:[.2,1,1.8][seed%3],near=seed%2?.75:1.3;
 const flush=()=>{for(const k of['nw','wd'])while(s[k].length){const q=s[k][0];const a=k==='nw'?W.news.open(q):W.news.close(q);each(q,a);s[k].shift()}};
 // 自国の戦い。攻める側の将軍と必殺技は、くじで決める
 const fight=(w,foe)=>{const mine=W.regs(n),edge=mine.flatMap(i=>W.nb(i)).filter(i=>s.R[i].o===foe),their=edge.length?edge:W.regs(foe);if(!their.length)return;const win=r()<.35+D*.18,atk=r()<.7||!W.regs(foe).some(i=>W.nb(i).some(j=>s.R[j].o===n)),t=atk?pick(their):pick(mine),cap=s.N[atk?foe:n].cap===t,k=(win===atk)&&r()<.6&&(atk?W.regs(foe).length>0:mine.length>2),gs=W.gens(n),g=gs.length?pick(gs):null,own=2e3+r()*9e4,them=2e3+r()*9e4,L=[Math.round(own*r()*.8*(seed%4===3?14:1)),Math.round(them*r()*.8)];
  if(g){g.b++;if(win){g.w++;g.k++}else g.k=0;if(r()<.12)g.lv=Math.min(5,g.lv+1)}s.N[n].kd+=L[0];w.k.me[0]+=L[0];w.k.me[2]+=Math.round(L[0]*r()*.3);w.k.en[0]+=L[1];
  (w.b=w.b||[]).push({t:s.t,i:t,a:atk?1:0,w:win?1:0,k:k?1:0,m:Math.round(own+them),l:L,e:foe,x:['assault','guard'],...(r()<.15?{s:1}:{}),...(g?{g:[g.id,r()<.3?r()<.4?2:1:0,...(r()<.2?[1]:[])],f:[Math.round(own),Math.round(them)]}:{}),...(cap?{c:1}:{})});if(w.b.length>24)w.b.splice(1,1);w.z=w.z||{};
  if(k){const v=atk?1:-1;if(w.z[t]===-v)delete w.z[t];else w.z[t]=v;(w.y=w.y||[]).push([s.t,Object.values(w.z).reduce((a,x)=>a+x,0)]);W.capture(t,atk?n:foe)}};
 for(let m=0;m<years*12;m++){const en=W.enemies(n);if(!s.N[n].al||s.end)break;
  if(mode!=='calm'&&en.length<4&&r()<(en.length?.03:.07)){const L=W.alive().filter(c=>c!==n&&!W.war(c,n)&&!W.friend(c,n)),nx=L.filter(c=>W.regs(c).some(i=>W.nb(i).some(j=>s.R[j].o===n)));if(L.length){const e=pick(nx.length&&r()<.85?nx:L);if(r()<.6)W.declare(n,e);else W.declare(e,n)}}
  if(r()<.03){const L=W.alive().filter(c=>c!==n&&!W.war(c,n)&&!s.al[[c,n].sort().join('|')]);if(L.length){const z=pick(L);s.al[[z,n].sort().join('|')]=1}}
  if(r()<.02){const k=Object.keys(s.al).filter(k=>k.split('|').includes(n));if(k.length)delete s.al[pick(k)]}
  if(r()<.05){const L=W.alive().filter(c=>c!==n);W.addRel(n,pick(L),Math.round(r()*120-60))}
  if(r()<.03&&!s.ww){const L=W.alive();const[a,b]=[pick(L),pick(L)];if(a!==b&&!W.war(a,b)&&!W.friend(a,b)&&a!==n&&b!==n)W.declare(a,b)}
  for(const e of W.enemies(n)){const w=s.wr.find(w=>w.E[e]===null);if(w&&r()<.55)for(let z=mode==='grow'?6:mode==='lose'?3:1;z&&s.N[n].al&&s.N[e].al&&W.war(n,e);z--)fight(w,e);if(!s.N[n].al)break;if(s.N[e].al&&W.war(n,e)&&r()<(mode==='lose'?.004:.035))W.peace(n,e)}
  if(!s.N[n].al)break;s.N[n].we=Math.max(0,Math.min(100,s.N[n].we+(W.enemies(n).length?1.2:-1.5)));
  s.t++;for(const c of[n]){const x=s.N[c];x.v*=1+(r()-.45)*.03}s.hist.push([s.N[n].v,W.regs(n).length]);if(r()<.02)s.ten=r()*100;if(r()<.02)for(const i of W.regs(n))s.R[i].m*=1.4;if(r()<.02)s.R[pick(W.regs(n))].rb=500;
  if(s.t%12===0){const p=W.demoRow(n)[1];s.N[n].fy={b:p*(.01+r()*.004)*near,d:p*(.01+r()*.004),k:0};W.refresh(1);if(!W.check())W.yearEnd()}
  if(!s.N[n].al||s.end){flush();break}
  // 貿易・修行・技・将軍の死・包囲網・政治・世界大戦
  if(r()<.06){const L=W.alive().filter(c=>c!==n&&!W.war(c,n));if(L.length)s.tr[[pick(L),n].sort().join('|')]=1}
  {const G=W.gens(n);if(G.length){const g=pick(G);if(r()<.05)g.tn=g.tn?null:{t:s.t,e:s.t+99,c:0};if(r()<.03)(g.pa=g.pa||[]).push(pick(W.PS.LIST).id);if(r()<.012&&W.enemies(n).length&&G.length>1){s.gd.push({nm:W.gname(g),c:g.c,x:g.x,tr:g.tr,lv:g.lv,b:g.b,w:g.w,t:s.t,i:0});s.G[n]=G.filter(z=>z!==g)}}}
  if(r()<.01&&!s.co)s.co={h:n,m:W.alive().filter(c=>c!==n&&!W.friend(c,n)).slice(0,60).filter(()=>r()<.15),st:1,t:s.t,w:0};else if(s.co&&r()<.03)s.co=null;
  if(r()<.1&&s.po){const k=Object.keys(s.po.c).filter(c=>s.N[c].al);if(k.length){const c=s.po.c[pick(k)];if(r()<.5)c.a=r()*100;if(c.P.length&&r()<.6)c.E={t:s.t,r:pick(['turn','keep','lead'])};if(c.P.length>1&&r()<.4)c.y=pick(['single','coal','mino']);if(r()<.04)c.r='J'}}
  if(mode==='ww'){if(!s.ww&&r()<.04){const L=W.alive().sort((a,b)=>s.N[b].v-s.N[a].v).slice(0,40).filter(c=>c!==n),a={n:'甲条約',h:L[0],L:L.filter((_,i)=>i%2===0)},b={n:'乙条約',h:L[1],L:L.filter((_,i)=>i%2)};if(r()<.6){a.L.push(n);W.declare(n,b.h);if(r()<.5)W.declare(b.L[1],n)}s.ww={k:'x',t:s.t,no:3,d:0,a,b,M:[a.L.slice(0,2),b.L.slice(0,2)]};s.nw.push({ww:1,t:s.t,no:++s.no,E:[],n:3,t0:s.t,a,b,dd:0,M:s.ww.M})}
   else if(s.ww&&r()<.04){const w=s.ww;s.ww=null;if(r()<.7)for(const e of W.enemies(n))W.peace(n,e);s.nw.push({ww:2,t:s.t,no:++s.no,E:[],n:3,t0:w.t,a:w.a,b:w.b,dd:4e6,M:w.M})}}
  // 世界の終盤まで早回しする
  if(mode==='grow'&&m%6===5&&m>30){const L=W.M.map((_,i)=>i).filter(i=>s.R[i].o!==n),k=Math.ceil(L.length*.16);for(const i of m>years*10?L:L.slice().sort(()=>r()-.5).slice(0,k))if(s.R[i].o!==n&&s.N[n].al)W.capture(i,n);s.t<9&&0;W.check()}
  flush()}
 flush();return s}
// 早回しでは起きにくい場面。それぞれ S を作りかえて、出る号の材料を S.nw か S.wd に入れる
const set=(n,seed=1)=>{W.newGame(n,1,seed);W.S.al={};W.S.t=40;return W.S},open=(o={})=>W.S.nw.push({t:W.S.t,no:++W.S.no,vn:W.S.no,E:[],...o}),year=()=>{W.S.t=Math.ceil(W.S.t/12)*12;open({y:1,p:W.S.yr,ev:[],f:null})},all=(a,b)=>{for(const i of W.regs(b))W.capture(i,a)};
const STAGE={
 // 国が滅びる。周りの同盟国と、降伏しない敵を残す
 lost(n,k){const s=set(n,k),e=W.alive().filter(c=>c!==n&&W.regs(c).some(i=>W.nb(i).some(j=>s.R[j].o===n)))[k%2]||'USA',z=W.alive().find(c=>c!==n&&c!==e&&W.regs(c).length>4);s.al[[z,n].sort().join('|')]=1;W.declare(e,n);if(!W.war(z,e))W.declare(z,e);s.nw=[];s.t+=[4,20,70][k%3];const w=s.wr[0];if(w)w.b=[{t:s.t,i:W.regs(n)[0],a:0,w:0,k:1,m:9e4,l:[3e4,1e4],e,x:['guard','assault'],h:[z]}];if(w&&w.k)w.k.me=[6e4,1e4,900];all(e,n)},
 // 同盟国の求めに応じて参戦する
 join(n,k){const s=set(n,k),L=W.alive().filter(c=>c!==n),a=L[k*7%L.length],b=L[(k*7+40)%L.length];W.declare(b,a);s.nw=[];s.al[[a,n].sort().join('|')]=1;if(k%2)s.ww={k:'x',t:s.t,no:3,d:0,a:{n:'甲条約',h:a,L:[a,n]},b:{n:'乙条約',h:b,L:[b]},M:[[a],[b]]};s.of=[{f:a,ty:'join',e:b}];W.answer(0,true)},
 // 首都を取り返した。人が足りず、生まれる子どもも減った
 back(n,k){const s=set(n,k),e=W.alive().find(c=>c!==n&&W.regs(c).some(i=>W.nb(i).some(j=>s.R[j].o===n)))||'USA';W.declare(k%2?n:e,k%2?e:n);s.nw=[];const x=s.N[n];x.wx={t:s.t,s:0,b:W.demoRow(n)[1],hi:0,h:[x.cap,2]};s.t+=9;s.wr[0].k.me=[2e4,1,1];const p=W.demoRow(n)[1];x.hy.push(Object.assign(W.demoRow(n),{4:p*.02,5:p*.01}),Object.assign(W.demoRow(n),{4:p*.012,5:p*.014}));x.mp=[10,1e6];year()},
 // 敵の国の一つがもう無い。もとの国が降伏した占領地がある
 gone(n,k){const s=set(n,k),L=W.alive().filter(c=>c!==n&&W.regs(c).length>3&&W.regs(c).length<40),[a,b]=[L[k%L.length],L[(k+9)%L.length]];W.declare(n,a);if(!W.war(n,b))W.declare(n,b);const R=W.regs(a);for(const i of R.slice(0,-1))W.capture(i,n);s.N[a].su=s.t;if(k%2)W.capture(R[R.length-1],n);if(k%3===0)s.t+=8;s.nw=[];const w=s.wr.find(w=>a in w.E)||s.wr[0];if(w){w.E[a]=null;w.E[b]=null}W.S.nw=[];open({E:[a,b].filter(c=>W.war(n,c)||c===a),by:n,to:a,add:1})},
 // 平和が長く続き、昔の戦争を覚えている人がいる
 calm(n,k){const s=set(n,k);s.vc=2;s.vx.w=0;s.t=120;s.N[n].wv=[0,0];if(k%2){const p=W.demoRow(n)[1];s.N[n].hy.push(Object.assign(W.demoRow(n),{4:p*(k%4===1?.02:.01),5:p*.015}))}year()},
 // 味方と戦って勝つ、敗れる、講和する
 pals(n,k){const s=set(n,k),L=W.alive().filter(c=>c!==n&&W.regs(c).length>5),e=L[k%L.length],z=L[(k+11)%L.length];s.al[[z,n].sort().join('|')]=1;W.declare(n,e);s.nw=[];s.t+=7;const w=s.wr[0];w.k.me=[1e4,1,1];w.b=[{t:s.t,i:W.regs(e)[0],a:1,w:1,k:1,m:9e4,l:[1e4,2e4],e,x:['guard','assault'],h:[z]}];if(k%2)all(n,e);else W.peace(n,e)},
 // 属国を残して世界を統一する
 unite(n,k){const s=set(n,k);s.t=100;let q=0;for(const c of W.alive())if(c!==n&&q<30&&W.regs(c).length>3){s.N[c].vs=n;q++}for(let i=0;i<M.length;i++)if(s.R[i].o!==n&&s.N[s.R[i].o].vs!==n)W.capture(i,n);s.nw=[];s.wd=[];W.check()}};
// いまの場面で出る号を、すべて開く
const flush=each=>{const s=W.S;for(const k of['nw','wd'])while(s[k].length){const q=s[k][0];each(q,k==='nw'?W.news.open(q):W.news.close(q));s[k].shift()}};
/* いまの場面で選ばれうる声を、すべて調べる。声ごとに条件・言葉・話す人の国を、選ぶときと同じ決まりで見る */
function eligible(kind,q,o,out=new Set()){const N=W.news,sc=N.scene(kind,q,o||{}),B=N.voices();if(/^(won|calm|lost)$/.test(kind))sc.r=q;for(const c in B){const C=N.CTX[c](sc,dice(q.no||1));for(const l of B[c])if(!out.has(l.h)&&C.some(x=>N.holds(l,x.f)&&l.vars.every(v=>x.v[v]!==undefined)&&(x.at&&!l.at?x.at.some(i=>N.fits(l,i,x.u?M[i].g:x.c)):N.fits(l,-1,x.c))))out.add(l.h)}return out}
module.exports={W,story,dice,eligible,STAGE,flush};
