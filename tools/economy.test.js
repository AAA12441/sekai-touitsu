// 始めの収支の試験。全197か国が黒字で始まり、何もしなければ破綻せず、軍を増やしすぎれば赤字になることを確かめる。使い方: node --test tools/economy.test.js(20秒ほど)
const test=require('node:test'),A=require('node:assert');for(const f of['map','data','generals','passives','demodata','demography','engine','politicsData','partiesData','partyNames','election','politics','politicsAI'])require(`../game/js/${f}.js`);
const W=globalThis.WU,C=W.ARMY,ng=(n='JPN')=>W.newGame(n,1,7),near=(a,b,x)=>A.ok(Math.abs(a-b)<1e-6*Math.max(1,Math.abs(b)),`${x} ${a} ${b}`);
// 直す前に赤字で始まっていた24か国
const RED=['PRK','ERI','LKA','SSD','AFG','CAM','NEP','YEM','JOR','PAK','UKR','LBN','BDI','SYR','ETH','EGY','MMR','SDN','MAR','RWA','IRN','VIE','PSE','ANG'];
// 国 n の兵を、首都に d 人足す(資金や人口の枠に関わらず、維持費だけを見る)
const add=(n,d)=>{W.S.R[W.S.N[n].cap].m+=d};

test('全197か国が黒字で始まり、収入の1割か、小さな国でも使える額が毎月残る',()=>{ng();A.equal(W.CODES.length,197);for(const n of W.CODES){const i=W.income(n);A.ok(i.net>0,`${n} ${i.net}`);A.ok(i.net>=i.base*C.room*C.keep,`${n} ${i.net}/${i.base}`);A.ok(i.net>=C.min*C.keep-.1,`${n} ${i.net}`);
 // 1年の黒字で、住宅の開発かスキルのどれかには手が届く
 A.ok(W.S.N[n].mo+i.net*12>=Math.min(...W.regs(n).map(r=>W.devCost(n,r,'home')),...Object.keys(W.SK).map(k=>W.tCost(n,k)).filter(c=>c>0)),n)}});
test('国選びの収支(firstNet)は、始めたときの実際の収支と資金に合う。どの国を選んでも同じ',()=>{for(const me of['JPN','PRK','TUV']){ng(me);for(const n of W.CODES){const f=W.firstNet(n),i=W.income(n);A.ok(Math.abs(f.net-i.net)<=Math.max(1,Math.abs(i.net)*.01),`${n} ${f.net} ${i.net}`);A.ok(Math.abs(f.mo-W.S.N[n].mo)<1,n)}near(W.flow(me),W.income(me).net,me)}});
test('割引は軍の重い国だけ。直す前の赤字の国はすべて入り、収入の8割までに収まる国は何も変わらない',()=>{ng();for(const n of RED)A.ok(W.firstNet(n).tight,n);for(const n of W.CODES){const q=W.ARMY0[n],full=q.m*C.man;A.ok(q.k>0&&q.k<=1,n);if(full<=q.g-Math.max(q.g*C.room,C.min)){A.equal(q.k,1,n);near(W.upkeep(n,W.men(n)),W.men(n)*C.man,n)}else A.ok(q.k<1,n)}
 for(const n of['USA','CHN','RUS','IND','JPN','GER','FRA','UK','KOR','TUR','BRA'])A.equal(W.ARMY0[n].k,1,n)});
test('軍の重い国ほど、始めの余裕が少ない(国ごとの特色が残る)',()=>{ng();const L=W.CODES.map(n=>({n,...W.ARMY0[n]})).filter(q=>q.g*C.room>=C.min).map(q=>({n:q.n,w:q.m*C.man/q.g,r:W.firstNet(q.n).net/q.g})).sort((a,b)=>a.w-b.w);A.ok(L.length>80);for(let i=1;i<L.length;i++)A.ok(L[i].r<=L[i-1].r+1e-9,`${L[i-1].n} ${L[i].n}`)});
test('始めの兵の数を超えた分には割引がなく、軍を増やしすぎるとどの国も赤字になる',()=>{for(const n of W.CODES){ng(n);const i=W.income(n),q=W.ARMY0[n],c=W.menFor(n,i.net);add(n,Math.max(0,q.m-W.men(n)));const u=W.income(n).up;add(n,10000);near(W.income(n).up-u,10000*C.man,n);add(n,c);A.ok(W.income(n).net<0,`${n} ${c}人`);A.ok(W.flow(n)<0,n)}
 // 割引のある国は、軍を1割5分増やすだけで赤字になる
 ng();for(const n of['PRK','UKR','PAK','EGY','LKA']){add(n,Math.round(W.men(n)*.15));A.ok(W.income(n).net<0,n)}});
test('赤字は切り捨てられず、資金を減らし、尽きると兵が離れる',()=>{ng('UKR');const x=W.S.N.UKR;add('UKR',400000);const f=W.flow('UKR'),a=x.mo;A.ok(f<-400);W.monthly('UKR');near(x.mo,a+f,'資金');x.mo=1;const m=W.men('UKR');W.monthly('UKR');A.equal(x.mo,0);A.ok(W.men('UKR')<m*.98)});
test('戦争疲労度・徴兵制度・政策・領土の喪失でも、赤字になり得る',()=>{const f=g=>{ng('UKR');W.S.N.UKR.mo=1e5;g(W.S.N.UKR);return W.income('UKR').net};A.ok(f(x=>{x.we=100})<0);A.ok(f(x=>{x.law=4})<0);A.ok(f(x=>{for(const p of['women','elder','natal','care','moral'])x.pol[p]=true})<0);
 // 兵を首都へ下げてから、国土の多くを奪われる
 A.ok(f(x=>{for(const i of W.regs('UKR').filter(i=>i!==x.cap).slice(0,8)){add('UKR',W.S.R[i].m);W.S.R[i].m=0;W.capture(i,'RUS')}})<0)});
test('自国にもコンピューターの国にも、同じ式が使われる',()=>{const L=['PRK','JPN','PAK','BDI'],g=me=>{ng(me);return L.map(n=>[W.ARMY0[n].k,W.upkeep(n,1e6),W.upkeep(n,1e3)])},a=g('PRK');for(const me of['JPN','BDI'])A.deepEqual(g(me),a)});
test('徴兵と解散の見積もり(upkeepAdd・menFor)は、始めの兵の数をまたいでも実際の収支に合う',()=>{for(const n of['PRK','JPN','ERI'])for(const at of[.5,.99,1,1.3]){ng(n);const m=W.men(n);add(n,Math.round(m*(at-1)));for(const d of[20000,-2000]){const u=W.income(n).up,e=W.upkeepAdd(n,d);add(n,d);near(W.income(n).up-u,e,n);add(n,-d)}for(const mo of[1,50,5000]){const c=W.menFor(n,mo);near(W.upkeepAdd(n,c),mo,`${n} ${at} ${mo}`)}A.equal(W.menFor(n,-5),0)}});
// コンピューターの国は、黒字の一部をスキルの積み立てに回す(monthly の study)ので、資金の増え方は収支より小さい
test('支出がなければ、どの国も12か月のあいだ資金が減らず、兵も離れない',()=>{for(const me of['JPN','PRK']){ng(me);const mo=Object.fromEntries(W.CODES.map(n=>[n,W.S.N[n].mo]));for(let k=1;k<=12;k++){W.S.t++;if(W.S.t%12===0)W.DM.shift();for(const n of W.CODES){const inc=W.income(n).net,b=W.S.N[n].mo,f=W.flow(n),m=W.men(n);A.ok(inc>0,`${n} ${k}か月目 ${inc}`);W.monthly(n);A.ok(W.men(n)>=m,n);if(n===me)near(W.S.N[n].mo,b+f,n)}W.refresh(1)}for(const n of W.CODES)A.ok(W.S.N[n].mo>mo[n],n)}});
test('ターンを12か月進めても、何もしない国が、戦争がないのに赤字になったり資金を尽かせたりしない',()=>{for(const n of['PRK','ERI','LKA','UKR','PAK','BDI','PSE','SSD']){ng(n);const mo=W.S.N[n].mo;let war=0;for(let k=0;k<12;k++){W.endTurn();war||=W.enemies(n).length;if(war)break;A.ok(W.income(n).net>0,`${n} ${k} ${W.income(n).net}`)}if(!war)A.ok(W.S.N[n].mo>mo*.5,`${n} ${W.S.N[n].mo}`);A.ok(!W.S.log.some(l=>/資金が尽き/.test(l.x)&&!war),n)}});
test('保存データには何も足さない。保存して読み直しても維持費は同じ',()=>{ng('PRK');W.endTurn();const s=JSON.stringify(W.S),u=W.income('PRK').up;A.ok(!/ARMY/.test(s));W.load(JSON.parse(s));A.equal(JSON.stringify(W.S),s);near(W.income('PRK').up,u,'維持費')});
