// 新聞の声(街の声・前線・家族・海外など)だけのテスト。node --test tools/newsvoices.test.js
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const{W,story,dice,STAGE,flush}=require('./newsscene.js'),{sim}=require('./newssim.js'),N=W.news,H=N.COLS;
const B=N.voices(),ALL=Object.values(B).flat(),OLD=[];(function walk(o){if(typeof o==='string')o.split('\n').forEach(l=>{const x=l.split('|')[0];if(x.length>6)OLD.push(x)});else if(o&&typeof o==='object')Object.values(o).forEach(walk)})(N.lines);
const vox=a=>a.L.filter(b=>b.k==='vox'),texts=a=>vox(a).flatMap(b=>b.L.map(x=>x[0])),col=(a,h)=>(vox(a).find(b=>b.h===h)||{L:[]}).L,copy=x=>JSON.parse(JSON.stringify(x));
const gather=f=>{const L=[];f((q,a)=>L.push({q,a:copy(a)}));return L};
test('新しい声が2,000種以上あり、欄ごとの目標の数を満たす',()=>{A.ok(ALL.length>=2000,String(ALL.length));
 const want={town:300,front:160,family:120,enemy:180,occ:150,ref:100,ally:100,third:100,expert:100,youth:100,kids:80,econ:100,pol:100,gen:120,wit:190};
 for(const c in want)A.ok(B[c].length>=want[c],`${c} ${B[c].length}/${want[c]}`);
});
test('はじめからある声を消していない',()=>{A.ok(OLD.length>=950,String(OLD.length))});
test('同じ文がなく、言葉を差し替えただけの文もない',()=>{const g=s=>{s=s.replace(/\{.\}|[、。『』]/g,'');const r=new Set();for(let i=0;i<s.length-2;i++)r.add(s.substr(i,3));return r},flat=x=>x.replace(/\{.\}|[、。『』!?]/g,'');
 const X=ALL.map(l=>l.x);A.equal(new Set(X).size,X.length);const seen=new Map(OLD.map(x=>[flat(x),x]));for(const x of X){const k=flat(x);A.ok(!seen.has(k),`${x} = ${seen.get(k)}`);seen.set(k,x)}
 const L=[...X.map(x=>[x,g(x)]),...OLD.map(x=>[x,g(x)])],bad=[];for(let i=0;i<X.length;i++)for(let j=i+1;j<L.length;j++){const[a,b]=[L[i][1],L[j][1]];if(a.size<4||b.size<4)continue;let n=0;for(const z of a)if(b.has(z))n++;if(n/Math.min(a.size,b.size)>.55)bad.push(L[i][0]+' / '+L[j][0])}A.deepEqual(bad,[])});
test('印と言葉の書きまちがいがなく、記録の印も重ならない',()=>{const src=fs.readFileSync(require.resolve('../game/js/newschorus.js'),'utf8');A.equal(new Set(ALL.map(l=>l.h)).size,ALL.length);const K=new Set(ALL.map(l=>l.h));for(const x of OLD)A.ok(!K.has(N.key(x)),x);
 for(const l of ALL){A.match(l.x,/^[^|{}]*(\{\w\}[^|{}]*)*$/);A.ok(l.y&&l.y.length<=26,l.x);A.ok(l.x.length<=60,l.x+l.x.length);for(const a of l.c)for(const t of a)A.ok(src.includes(t.replace('!','')),`${t} ${l.x}`)}});
test('1,000号を超える新聞で、すべての声に出番があり、重なりと矛盾がない',{timeout:6e5},async t=>{const o=await sim(9);t.diagnostic(`${o.issues}号 のべ${o.people}人 直近10号と同じ文${o.again} 記録${o.vx}文字`);A.ok(o.issues>=1000,String(o.issues));A.deepEqual(o.bad,[]);A.equal(o.again,0);
 A.deepEqual(ALL.filter(l=>!o.seen.has(l.h)).map(l=>l.x),[]);A.ok(o.vx<45000,String(o.vx));const top=Math.max(...Object.values(o.used));A.ok(top<=o.issues*.12,String(top));for(const c of Object.values(H))A.ok(o.cols[c]>0,c)});
test('同じ戦況なら、作り直しても、保存して読み直しても同じ紙面になる',()=>{const f=()=>gather(e=>story('JPN',5,6,e)).map(x=>texts(x.a));const a=f();A.deepEqual(f(),a);
 // 出る前の号を保存して読み直す
 W.newGame('FRA',1,3);W.S.sd;W.declare('FRA','GER');const s=copy(W.S),sd=W.S.sd,p=texts(W.news.open(W.S.nw[0]));A.equal(W.S.sd,sd);A.ok(p.length>=30);const mid=copy(W.S);
 W.load(s);A.deepEqual(texts(W.news.open(W.S.nw[0])),p);W.load(mid);A.deepEqual(texts(W.news.open(W.S.nw[0])),p);A.deepEqual(texts(W.news.open(W.S.nw[0])),p);A.equal(W.S.vx.L.length,1)});
test('過去の新聞は、戦況が変わっても変わらない',()=>{const L=gather(e=>story('POL',4,10,e)),P=N.past();A.equal(P.length,10);const last=L.slice(-10).reverse();
 W.load(copy(W.S));W.S.t+=50;for(const e of W.alive().slice(0,20))if(e!=='POL'&&W.S.N.POL.al&&!W.war(e,'POL'))W.S.rel=W.S.rel||{};N.past().forEach((p,i)=>{const a=N.again(p);A.equal(a.b,last[i].a.b);A.deepEqual(vox(a),vox(last[i].a))})});
test('前の版のセーブでも新聞が作れる',()=>{W.newGame('KOR',1,8);W.declare('KOR','JPN');const s=copy(W.S);delete s.vx;for(const r of s.R)delete r.nx;s.wr[0].b=[{t:0,i:W.regs('KOR')[0],a:0,w:1,k:0,m:5e4,l:[9e3,1e4],e:'JPN',x:['guard','assault']}];W.load(s);const a=W.news.open(W.S.nw[0]);A.ok(texts(a).length>=30);W.S.nw.shift();W.S.t=9;W.peace('KOR','JPN');const b=W.news.close(W.S.wd[0]);A.ok(texts(b).length>=30);A.equal(new Set(texts(b)).size,texts(b).length)});
test('戦争が長引くと、選べる声が変わる',()=>{const at=t=>{W.newGame('GER',1,6);W.declare('GER','FRA');W.S.nw=[];W.S.t=t;W.S.wr[0].k.me=[t*3e3+1,1,1];const sc=N.scene('warry',{y:1,no:9,t},{E:['FRA']});return ALL.filter(l=>['town','front','family','expert'].includes(l.cat)&&N.holds(l,sc.f)).map(l=>l.x)};
 const[a,b,c]=[at(1),at(24),at(130)];const num=[a.length,b.length,c.length];const only=(p,q)=>p.filter(x=>!q.includes(x)).length;A.ok(only(b,a)>=20,`${num} ${[only(b,a),only(c,b),only(a,c)]}`);A.ok(only(c,b)>=20,String(only(c,b)));A.ok(only(a,c)>=3,String(only(a,c)))});
test('平時の年始の号だけが続いても、声が足りて重ならない',()=>{const L=gather(e=>story('KEN',9,25,e,'calm'));A.ok(L.length>=24);for(const{a}of L){const n=texts(a).length;A.ok(n>=20,String(n));A.ok(vox(a).length>=4)}
 for(let i=0;i<L.length;i++){const near=new Set(L.slice(Math.max(0,i-10),i).flatMap(x=>texts(x.a)));A.equal(texts(L[i].a).filter(x=>near.has(x)).length,0)}});
test('大きな犠牲や敗戦の号には、笑い話を載せない',()=>{let n=0;for(let k=0;k<6;k++){STAGE.lost(['POL','JPN','ITA'][k%3],k);flush((q,a)=>{if(/滅亡|降伏/.test(a.b)){n++;A.equal(col(a,H.wit).length,0)}})}A.ok(n>=4)
 ;W.newGame('JPN',1,2);W.declare('JPN','CHN');W.S.nw=[];for(let y=1;y<9;y++){W.S.t=y*12;W.S.wr[0].k.me=[2e5,0,0];W.S.nw.push({y:1,t:W.S.t,no:++W.S.no,p:W.S.yr,ev:[],f:null,E:[]});flush((q,a)=>A.equal(col(a,H.wit).length,0))}});
test('海のない国には漁師も水兵も出ず、島国には出てよい',()=>{const f=n=>gather(e=>story(n,8,12,e,'calm')).flatMap(x=>vox(x.a)).filter(b=>[H.town,H.econ,H.front,H.family].includes(b.h)).flatMap(b=>b.L.map(x=>x[1])),R=/漁師|水兵|灯台|港の|船長|海辺/;const m=f('MON');A.ok(m.length>150);A.deepEqual(m.filter(x=>R.test(x)&&x.startsWith('モンゴル')),[]);const o=f('NZL').concat(f('JPN'));A.ok(o.some(x=>R.test(x)))});
test('同盟国と中立国と敵国の話し手が、本当の関係と合う',()=>{let n=0;for(const[c,s]of[['FRA',2],['TUR',7],['USA',12]])story(c,s,12,(q,a)=>{if(q.e!==undefined||q.ww)return;const place=x=>{const m=x.match(/\((.+?)\)/);return m&&Object.keys(W.S.N).find(z=>W.nm(z)===m[1])};
  for(const x of col(a,H.ally)){const z=place(x[1]);if(z){n++;A.ok(W.friend(z,c),x[1])}}for(const x of col(a,H.third)){const z=place(x[1]);if(z){n++;A.ok(!W.war(z,c),x[1])}}for(const x of col(a,H.enemy)){const z=place(x[1]);if(z){n++;A.ok(W.war(z,c)||q.E&&q.E.includes(z),x[1])}}});A.ok(n>60,String(n))});
test('世界を統一した月に、特別号が一度だけ出る',()=>{for(const[n,k]of[['JPN',1],['MON',2],['NRU',3]]){STAGE.unite(n,k);W.check();W.check();A.equal(W.S.end,'win');A.equal(W.S.nw.filter(q=>q.uni).length,1);const L=gather(flush);A.equal(L.length,1);A.equal(L[0].a.k,'世界統一特別号');const t=texts(L[0].a);A.ok(t.length>=60&&t.length<=80,String(t.length));A.equal(new Set(t).size,t.length)}});
