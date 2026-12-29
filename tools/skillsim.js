// スキルの釣り合いを測る。使い方: node tools/skillsim.js [比べる版のフォルダ …]
// 何も付けなければ今の版だけ。前の版と比べるときは、git worktree などで取り出したフォルダを並べる
// 型(枝ごとの全取得、費用の近い組など)どうしを戦わせ、互角になる兵力の比・勝率・損害・2国だけの24か月の戦争を表にする。1つの版で1分ほど
const path=require('path'),{fork}=require('child_process'),dirs=process.argv.slice(2);
if(!process.env.SKILLSIM){const L=dirs.length?dirs:[path.join(__dirname,'..')];(async()=>{for(const d of L)await new Promise(r=>fork(__filename,[path.resolve(d)],{env:{...process.env,SKILLSIM:1}}).on('exit',r))})();return}
const W=require('./landsim/loader.js')(dirs[0]),{SK,SKS}=W,num=k=>+k.slice(2),B=b=>SKS.filter(k=>SK[k].b===b),pc=v=>Math.round(v*100)+'%',row=L=>console.log('| '+L.join(' | ')+' |'),head=L=>{row(L);row(L.map((_,i)=>i?'---:':'---'))};
const seq=q=>()=>(q=q*16807%2147483647)/2147483647,T=['rush','fire','ambush'];
W.newGame('ZZZ',1,1);const put=(n,L)=>{W.S.N[n].sk=Object.fromEntries(L.map(k=>[k,1]))};
const col=(b,x)=>B(b).filter(k=>SK[k].y===1||SK[k].x===x||num(k)===(x<1?29:30));
const SET={スキルなし:[],攻撃30個:B('at'),防御30個:B('df'),速度30個:B('sp'),'3枝を6段目まで(48個)':SKS.filter(k=>num(k)<=16),全部90個:SKS};
for(const[b,n]of[['at','攻撃'],['df','防御'],['sp','速度']])['左','中','右'].forEach((c,i)=>SET[`${n}の${c}の列(11個)`]=col(b,i-1));
const base={terr:'p',fort:0,def:0,home:true,sea:0,far:0,inv:false,ret:false,dirs:1,cap:false,nw:false,rep:0,new:false,wave:0,enc:false};
const SC={平原:{},森林:{terr:'f'},山岳:{terr:'m'},市街地:{terr:'c'},'砦3・防衛施設3':{fort:3,def:3},'合同攻撃(3地域)':{dirs:3},上陸:{sea:1}};
const go=(am,dm,c,r,ga,gd)=>W.sim({n:'ARG',m:am,co:[],gen:ga,tac:r&&T[Math.floor(r()*3)]},{n:'BRA',m:dm,co:[],gen:gd,tac:r&&T[Math.floor(r()*3)]},{...base,...c},r||null);
const par=(a,d,c)=>{put('ARG',a);put('BRA',d);let lo=.02,hi=60;for(let i=0;i<26;i++){const x=Math.sqrt(lo*hi);go(2e4*x,2e4,c).win?hi=x:lo=x}return hi};
const many=(a,d,am,dm,c={},ga,gd,N=400)=>{put('ARG',a);put('BRA',d);const r=seq(7);let w=0,la=0,ld=0;for(let k=0;k<N;k++){const s=go(am,dm,c,r,ga,gd);w+=s.win;la+=1-s.a.m/am;ld+=1-s.d.m/dm}return[w/N,la/N,ld/N].map(pc)};
console.log(`\n# ${dirs[0]}(${W.VER?W.VER.n||W.VER:''})\n\n## 合計\n`);head(['型','費用のもと','月数','攻撃','守り','1ターンの距離']);
for(const s in SET){put('ARG',SET[s]);row([s,SET[s].reduce((a,k)=>a+SK[k].c,0),SET[s].reduce((a,k)=>a+SK[k].w,0),W.atP('ARG').toFixed(2),W.dfP('ARG').toFixed(2),Math.round(W.legKm('ARG'))+'km'])}
const S6=Object.keys(SET).slice(0,6);console.log('\n## 互角になる兵力の比(攻める側÷守る側)。小さいほど攻める側が強い\n');
head(['状況',...S6.map(s=>s+'→なし'),...S6.slice(1).map(s=>'なし→'+s),'攻撃→防御','速度→防御','48個→防御','攻撃→48個','全部→全部']);
for(const s in SC)row([s,...S6.map(k=>par(SET[k],[],SC[s]).toFixed(2)),...S6.slice(1).map(k=>par([],SET[k],SC[s]).toFixed(2)),...[[1,2],[3,2],[4,2],[1,4],[5,5]].map(([a,d])=>par(SET[S6[a]],SET[S6[d]],SC[s]).toFixed(2))]);
console.log('\n列ごと(平原)\n');head(['列','攻めるとき','守るとき']);for(const s of Object.keys(SET).slice(6))row([s,par(SET[s],[],{}).toFixed(2),par([],SET[s],{}).toFixed(2)]);
console.log('\n## 勝率・攻める側の損害・守る側の損害(平原、400回)\n');const Q=[['同じ兵力',2e4,2e4],['攻める側が2倍',4e4,2e4],['攻める側が3倍',6e4,2e4],['守る側が2倍',2e4,4e4],['守る側が3倍',2e4,6e4]];head(['攻める側→守る側',...Q.map(q=>q[0])]);
for(const[a,d]of[[0,0],[1,0],[0,2],[1,2],[3,0],[3,2],[4,4],[1,4],[4,2],[5,0],[5,5]])row([S6[a]+'→'+S6[d],...Q.map(([,am,dm])=>many(SET[S6[a]],SET[S6[d]],am,dm).join(' / '))]);
const G={tr:'assault',lv:5,k:5,f:-1,h:0};console.log('\n## 将軍(段階5・猛将)との重なり。3倍の敵を攻めたときの勝率\n');head(['スキル','将軍なし','将軍あり']);for(const s of S6)row([s,many(SET[s],[],2e4,6e4)[0],many(SET[s],[],2e4,6e4,{},G)[0]]);
// 2国だけの24か月の戦争。コンピューターの国の攻め方を、そのまま使う。毎月、兵の8割を前線に均等に並べ直す。増援と徴兵はなく、負傷兵の復帰だけがある
const war=(a,b,sa,sb)=>{const R=[0,0,0];const N=12;for(let q=1;q<=N;q++){W.newGame('ZZZ',1,q);const S=W.S;for(const n of W.CODES)S.N[n].mo=1e7;put(a,sa);put(b,sb);W.declare(a,b);for(const k in S.al)delete S.al[k];for(const k in S.war)if(k!==[a,b].sort().join('|'))delete S.war[k];W.refresh();const ra=W.regs(a).length,rb=W.regs(b).length,m=n=>W.regs(n).reduce((x,i)=>x+S.R[i].m,0),ma=m(a),mb=m(b);
 for(let t=0;t<24&&S.N[a].al&&S.N[b].al;t++){for(const n of[a,b])if(S.N[n].al){const L=W.regs(n),T=m(n),F=L.filter(i=>W.M[i].a.some(j=>S.R[j].o===(n===a?b:a))),z=F.length;if(z)for(const i of L)S.R[i].m=Math.round(F.includes(i)?T*(z===L.length?1:.8)/z:T*.2/(L.length-z))}W.refresh();for(const n of[a,b])if(S.N[n].al&&W.enemies(n).length){for(const _ of W.aiAttackG(n,3));}for(const n of[a,b])for(const i of W.regs(n)){S.R[i].fm=0;W.heal(i)}S.t++;S.of.length=S.ev.length=0}
 R[0]+=(W.regs(a).length-ra)/rb/N;R[1]+=1/N*(1-m(a)/ma);R[2]+=1/N*(1-m(b)/mb)}return R.map(pc).join(' / ')};
console.log('\n## 長期戦(24か月、12回の平均)。攻めた国が広げた土地(相手の領土に対する割合) / 攻めた国の兵の減り / 攻められた国の兵の減り\n');const X=[[0,0],[1,0],[0,2],[1,2],[3,2],[4,2],[5,5]],P=[['RUS','UKR','大国→小国'],['UKR','RUS','小国→大国'],['IND','PAK','山と平原']];head(['攻めた国→攻められた国',...P.map(p=>p[2]+' '+p[0]+'→'+p[1])]);
for(const[x,y]of X)row([S6[x]+'→'+S6[y],...P.map(([a,b])=>{try{return war(a,b,SET[S6[x]],SET[S6[y]])}catch(e){return e.message}})]);
