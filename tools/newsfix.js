// 新聞の見本。ブラウザの中で、本物のゲームの計算を使っていろいろな号を作る。ふだんのセーブには触れない(まっさらなブラウザで使う)。使うのは tools/newstest.js
// それぞれの関数は、開く号が S.nw か S.wd に1件だけ入った状態を作る
(()=>{const S=()=>WU.S,R=n=>WU.M.findIndex(m=>m.n===n),start=(n,seed=7)=>{WU.newGame(n,1,seed);S().al={};S().of=[];S().nw=[];S().wd=[]},only=k=>{const s=S();s.of=[];s.ev=[];s.dq=[];s.dv=[];if(k==='wd'){s.nw=[];s.wd=s.wd.slice(-1)}else{s.wd=[];s.nw=s.nw.slice(-1)}},BE={GER:['FRA','BEL','ITA','ESP','NED','POL','SWE','NOR','DEN'],RUS:['BLR','KAZ','CHN','PRK','IRN','MGL']};
const blocs=(me,seed)=>{start(me,seed);S().bl=[];const L=Object.entries(BE).map(([h,m])=>WU.blocNew(h,m.filter(n=>S().N[n])));for(const b of L)for(const x of b.m)for(const y of b.m)if(x<y)S().rel[x+'|'+y]=100;return L};
const ww=(me)=>{const[a,b]=blocs(me);WU.declare('GER','RUS');const s=S(),k=s.of.findIndex(o=>o.ty==='join');if(k>=0)WU.answer(k,true);s.of=[];s.ww={k:Object.keys(s.bw)[0],t:0,no:3,d:0,a:{n:a.n,h:a.h,L:a.m.slice()},b:{n:b.n,h:b.h,L:b.m.slice()},M:[a.m.slice(0,3),b.m.slice(0,3)]};s.wn=3;s.t=40;s.nw=[];return[s.ww,WU.form(s.ww.k)]};
// 戦争を進める。w:自国の兵の倍率 T:月数
const fight=(n,e,T,w,z=9)=>{const s=S();s.auto={econ:true,move:true,res:true,def:true};for(const i of WU.regs(n))s.R[i].m=Math.round(s.R[i].m*w);WU.declare(n,e);for(let t=0;t<T&&WU.war(n,e)&&!s.end;t++){s.of=[];if(w>=1)WU.aiAttack(n,z);WU.endTurn();s.nw=[];s.dq=[]}};
const peace=(n,e)=>{if(WU.war(n,e))WU.peace(n,e)};
const years=(n,T,seed)=>{start(n,seed);const s=S();s.auto={econ:true,move:true,res:true,def:true};let y;for(let t=0;t<T&&!s.end;t++){s.of=[];s.nw=[];s.wd=[];s.dq=[];if(t%7===3&&WU.enemies(n).length<1){const b=[...new Set(WU.regs(n).flatMap(WU.nb).map(i=>s.R[i].o))].find(o=>o!==n&&!WU.can('war',n,o));if(b)WU.act('war',n,b)}if(T>12)WU.aiAttack(n,9);WU.endTurn();y=s.nw.find(q=>q.y)||y}s.nw=[y]};
globalThis.NEWSFIX={
 open:['開戦号外(攻める)',()=>{start('GER');WU.declare('GER','POL');only('nw')}],
 defend:['開戦号外(攻められる・海)',()=>{start('JPN');WU.declare('KOR','JPN');only('nw')}],
 long:['開戦号外(一番長い国名)',()=>{start('BIH');WU.declare('KNA','BIH');only('nw')}],
 join:['開戦号外(大戦に参戦・敵が多い)',()=>{blocs('BEL');WU.declare('GER','RUS');const k=S().of.findIndex(o=>o.ty==='join');WU.answer(k,true);only('nw')}],
 won:['終戦号外(勝利)',()=>{start('GER');fight('GER','POL',30,6);if(WU.war('GER','POL'))WU.capitulate('POL');only('wd')}],
 peace:['終戦号外(長い戦争のあとの講和)',()=>{start('FRA',3);fight('FRA','GER',44,1.3,2);peace('FRA','GER');only('wd')}],
 short:['終戦号外(戦わずに終わる)',()=>{start('JPN');WU.declare('JPN','KOR');WU.peace('JPN','KOR');only('wd')}],
 lost:['終戦号外(敗北)',()=>{start('POL');fight('POL','GER',6,.3);const r=S().wr.find(r=>r.E&&'GER'in r.E)||S().wd[0];if(WU.war('POL','GER')){const o={...S().N.POL};for(const i of WU.regs('POL').slice(1))WU.capture(i,'GER');WU.peace('POL','GER')}only('wd');const x=S().wd[0];x.E={GER:'自国が降伏'}}],
 many:['終戦号外(敵が多い)',()=>{const[a,b]=blocs('GER');WU.declare('GER','RUS');fight('GER','RUS',14,2);for(const e of WU.enemies('GER').slice())if(WU.war('GER',e))WU.peace('GER',e);only('wd')}],
 ww:['世界大戦号外(始まり)',()=>{const[w]=ww('JPN');S().nw=[{ww:1,t:40,no:3,E:[],n:3,t0:0,a:w.a,b:w.b,dd:0,M:w.M,f:WU.form(w.k)}]}],
 wwend:['世界大戦号外(終わり)',()=>{const[w]=ww('BEL');const f=WU.form(w.k);S().nw=[{ww:2,t:44,no:9,E:[],n:3,t0:2,a:w.a,b:w.b,dd:1234567,M:w.M,f}]}],
 bf:['大戦特報',()=>{const[,f]=ww('FRA');S().nw=[{bf:f,t:42,no:5,E:[]}]}],
 year:['年始特別号(5年目)',()=>years('GER',60,3)],
 calm:['年始特別号(静かな年)',()=>{start('KNA');S().t=12;S().nw=[{y:1,t:12,no:1,E:[],p:S().yr,ev:[]}]}],
 pol:['政治特集',()=>{start('JPN');for(let t=0;t<9;t++){S().auto={econ:true,move:true,res:true,def:true};S().of=[];WU.endTurn()}S().nw=[];S().wd=[]}],
 uni:['世界統一特別号',()=>{start('JPN');const s=S();s.t=100;let q=0;for(const c of WU.alive())if(c!=='JPN'&&q<30&&WU.regs(c).length>3){s.N[c].vs='JPN';q++}for(let i=0;i<WU.M.length;i++)if(s.R[i].o!=='JPN'&&s.N[s.R[i].o].vs!=='JPN')WU.capture(i,'JPN');s.nw=[];s.wd=[];WU.check();only('nw')}],
 past:['過去の新聞(開戦号外を読み返す)',()=>{start('GER');WU.declare('GER','POL');only('nw');WU.news.open(S().nw[0]);S().nw=[];S().wd=[]}]};
})();
