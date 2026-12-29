// 将軍のポートレートの割り当ての試験。node --test tools/portraits.test.js
const test=require('node:test'),A=require('node:assert'),fs=require('fs'),path=require('path');for(const f of['map','data','generals','passives','demodata','demography','engine','politicsData','partiesData','partyNames','election','politics','politicsAI','portraits'])require(`../game/js/${f}.js`);
const W=WU,ng=(n='JPN')=>W.newGame(n,1,7),areas=n=>W.areasOf(n).sort(),pa=g=>{const id=W.portrait(g.c,g.x);return id&&W.PORTRAITS[id].area};
const give=(L,n)=>{for(const i of L)W.S.R[i].o=n},land=a=>W.AREA.map((x,i)=>x===a?i:-1).filter(i=>i>=0);
const bare=()=>{const o=JSON.parse(JSON.stringify(W.S));delete o.gp;return JSON.stringify(o)};
test('30シート・480人が、重ならない識別子で登録されている',()=>{const P=Object.values(W.PORTRAITS);A.equal(P.length,480);A.equal(new Set(P.map(p=>p.sheet)).size,30);A.equal(new Set(P.map(p=>p.area)).size,14);
 for(const p of P){A.match(p.id,/^[A-Za-z]+_\d\d_\d\d$/);A.equal(p.id,`${p.sheet}_${String(p.cell).padStart(2,'0')}`);A.ok(p.cell>=0&&p.cell<16);A.ok(p.sheet.startsWith(p.area+'_'))}
 for(const s of new Set(P.map(p=>p.sheet)))A.ok(fs.existsSync(path.join(__dirname,`../game/assets/generals/${s}.webp`)),s)});
test('すべての領土に地域が決まっていて、持ち主が変わっても変わらない',()=>{ng();A.deepEqual(W.areaGaps(),[]);A.equal(W.AREA.length,W.M.length);const b=W.AREA.join();give(W.regs('KOR'),'FRA');A.equal(W.AREA.join(),b);
 const at=(g,n)=>W.AREA[W.M.findIndex(r=>r.g===g&&r.n===n)];A.equal(at('FRA','仏領ギアナ'),'LatinAmerica');A.equal(at('USA','ハワイ州'),'Oceania');A.equal(at('DEN','クヤレック'),'NorthAmerica')});
test('全197か国で、将軍の画像が、いまの領土の地域のものになる。同じ国では重ならない',()=>{ng();for(const n of W.CODES){const L=W.gens(n).map(g=>W.portrait(g.c,g.x)),K=areas(n);A.equal(new Set(L).size,L.length,n);for(const id of L)A.ok(K.includes(W.PORTRAITS[id].area),n)}});
test('東アジアだけなら東アジアだけ。東南アジアを得ると候補が増え、失うと除かれる。増えただけでは変わらない',()=>{ng();A.deepEqual(areas('JPN'),['EastAsia']);const G=W.gens('JPN'),b=G.map(g=>W.portrait(g.c,g.x)),t=W.regs('VIE').slice(0,1);
 give(t,'JPN');A.deepEqual(areas('JPN'),['EastAsia','SoutheastAsia']);A.deepEqual(G.map(g=>W.portrait(g.c,g.x)),b);
 const id=Object.keys(W.PORTRAITS).find(k=>k.startsWith('SoutheastAsia'));W.S.gp['JPN:0']=[id,'JPN'];A.equal(W.portrait('JPN',0),id);give(t,'VIE');A.equal(pa(G[0]),'EastAsia');A.equal(W.S.gp['JPN:0'][0].split('_')[0],'EastAsia')});
test('東アジアの最後の領土を失い、東南アジアだけになると、全員が東南アジアになる',()=>{ng();const h=W.regs('JPN');give(W.regs('THA'),'JPN');give(h,'KOR');W.fixFaces();for(const g of W.S.G.JPN){A.equal(pa(g),'SoutheastAsia')}});
test('領土がなければ、画像なし',()=>{ng();give(W.regs('JPN'),'KOR');for(const g of W.S.G.JPN)A.equal(W.portrait(g.c,g.x),null);A.deepEqual(areas('JPN'),[])});
test('同盟・属国・通行協定・隣接では、地域が増えない',()=>{ng();const b=areas('JPN');W.S.al['JPN|USA']=1;W.S.tr['JPN|THA']=1;W.S.nap['IND|JPN']=1;W.S.N.VIE.vs='JPN';A.deepEqual(areas('JPN'),b);ng('KOR');A.deepEqual(areas('KOR'),['EastAsia'])});
test('地域の決まっていない領土では、どの画像も使わない',()=>{ng();const S=[];W.regs('JPN').forEach(i=>{S.push([i,W.AREA[i]]);W.AREA[i]=null});A.equal(W.portrait('JPN',0),null);A.equal(W.areaGaps().length,47);S.forEach(([i,a])=>W.AREA[i]=a);A.equal(pa(W.gens('JPN')[0]),'EastAsia')});
test('所属が変わると、移った先の領土に合わせる',()=>{ng();const g=W.S.G.FRA[0];A.notEqual(pa(g),'EastAsia');W.S.G.FRA=W.S.G.FRA.filter(q=>q!==g);const b=JSON.stringify(g);W.S.G.JPN.push(g);A.equal(pa(g),'EastAsia');A.equal(JSON.stringify(g),b)});
test('捕虜は、もとの国の領土に合わせる。登用すると自国に合わせる',()=>{ng();const g=W.S.G.DEU?.[0]||W.S.G.GER[0];W.S.G.GER=W.S.G.GER.filter(q=>q!==g);W.S.jl.push({by:'JPN',o:'GER',g,i:0,t:0});A.equal(pa(g),'WesternEurope');W.enlist(g.id);A.equal(pa(g),'EastAsia')});
test('保存して読み込んでも、割り当てが変わらない',()=>{ng();const b=JSON.stringify(W.S.gp);W.load(JSON.parse(JSON.stringify(W.S)));A.equal(JSON.stringify(W.S.gp),b);W.fixFaces();A.equal(JSON.stringify(W.S.gp),b)});
test('画像の情報がない旧セーブと、対象外・壊れた情報のあるセーブを直す',()=>{ng();const o=JSON.parse(JSON.stringify(W.S));delete o.gp;W.load(o);A.equal(Object.keys(W.S.gp).length,W.CODES.reduce((a,n)=>a+W.gens(n).length,0));
 for(const x of[['Africa_01_00','JPN'],['なし_01','JPN'],'x',null,[]]){const q=JSON.parse(JSON.stringify(W.S));q.gp['JPN:0']=x;q.gp['ZZZ:9']=['Africa_01_00','ZZZ'];W.load(q);A.equal(pa(W.gens('JPN')[0]),'EastAsia');A.ok(!('ZZZ:9' in W.S.gp))}
 const q=JSON.parse(JSON.stringify(W.S));q.gp='x';W.load(q);A.equal(pa(W.gens('JPN')[0]),'EastAsia')});
test('16人の地域に40人いても、地域の外へは出ず、均等に使い回す',()=>{ng('NZL');for(let x=3;x<40;x++)W.S.G.NZL.push({...W.S.G.NZL[0],id:9000+x,x});const n={};for(const g of W.gens('NZL')){const id=W.portrait(g.c,g.x);A.equal(W.PORTRAITS[id].area,'Oceania');n[id]=(n[id]||0)+1}A.equal(Object.keys(n).length,16);A.ok(Math.max(...Object.values(n))<=3)});
test('割り当てても、ゲームの中身と乱数は変わらない。20か月進めても、全員が有効',()=>{ng();const b=bare();W.fixFaces();for(const n of W.CODES)for(const g of W.gens(n))W.portrait(g.c,g.x);A.equal(bare(),b);
 for(let k=0;k<20&&!W.S.end;k++)W.endTurn();W.fixFaces();for(const n of W.CODES)for(const g of W.gens(n)){const id=W.portrait(g.c,g.x);A.ok(areas(n).includes(W.PORTRAITS[id].area),n)}});
