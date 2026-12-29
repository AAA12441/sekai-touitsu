// 新聞の声の計測。いろいろな国と戦況で1,000号を超える新聞を作り、同じ声の出かた・一度も出ない声・不自然な組み合わせを調べる
// 使い方:node tools/newssim.js [ひとつの組で作る歴史の数 7]   4つに分けて同時に走らせ、結果をまとめて出す
const{fork}=require('node:child_process');
const NATION=['JPN','GER','USA','CHN','MON','LUX','UK','BRA','KEN','IND','POL','JPN','NZL','NIG','JPN','FRA','EGY','SAU'],STAGED=['JPN','POL','FRA','JPN','USA','ITA','NIG','IND'],MODE=['','grow','lose','ww','calm'];
// 1号ずつの決まりを調べる。破れていれば文を返す
function watch(N,W){const past=[],bad=[],say=(k,q,x)=>{if(bad.length<40)bad.push(`${k} 第${q.no}号 ${x}`)},H=N.COLS,LAND=/港町|漁師|水兵|灯台|岬の|桟橋|海沿い|貨物船|海産/;
 return{bad,past,check(q,a){const V=a.L.filter(b=>b.k==='vox'),R=V.flatMap(b=>b.L.map(x=>[b.h,...x])),T=R.map(r=>r[1]),S=W.S,n=S.me,has=h=>V.some(b=>b.h===h),en=W.enemies(n);
  if(/undefined|NaN|null|[{}|]/.test(JSON.stringify(T.concat(R.map(r=>r[2])))))say('埋まらない印',q,T.find(x=>/undefined|NaN|[{}|]/.test(x))||'');
  if(new Set(T).size!==T.length)say('同じ号の重なり',q,T.find((x,i)=>T.indexOf(x)!==i));const y=R.map(r=>r[2].split('・').pop());if(new Set(y).size!==y.length)say('同じ話し手',q,y.find((x,i)=>y.indexOf(x)!==i));
  const near=new Set(past.slice(-10).flatMap(p=>p.T));let again=0;for(const x of T)if(near.has(x))again++;
  const gone=/滅亡$|に降伏$/.test(Object.values(q.E||{}).find(x=>typeof x==='string'&&x.startsWith('自国が'))||''),E=Array.isArray(q.E)?q.E:Object.keys(q.E||{});
  if(has(H.front)&&!en.length&&a.k!=='世界統一特別号'&&!q.k&&R.some(r=>r[0]===H.front&&/塹壕の間取り|昨日まで隣にいた/.test(r[1])))say('平時に前線の声',q,'');
  if(has(H.enemy)&&!E.length&&!en.length&&!q.ww)say('敵がいないのに敵国の声',q,'');
  if(has(H.ally)&&!gone&&S.N[n].al&&!W.alive().some(c=>c!==n&&W.friend(c,n)))say('同盟国がないのに同盟国の声',q,'');
  if(has(H.occ)&&S.N[n].al&&!W.regs(n).some(i=>W.M[i].g!==n||(S.R[i].nx||0)>1))say('占領地がないのに占領地の声',q,'');
  for(const[h,x,w]of R)if(h!==H.far&&LAND.test(w)){const p=w.split('・')[0].replace(/^.*(?:占領した|から)/,'').replace(/へ$/,'').replace(/\(.*\)/,''),i=W.M.findIndex(r=>r.n.replace(/\(.+\)$/,'')===p);if(i>=0&&!W.M.some((r,j)=>r.n.replace(/\(.+\)$/,'')===p&&W.coast(j))&&h!==H.town)say('海のない町に港の人',q,w)}
  if(has(H.wit)&&(a.p==='lost'))say('敗戦の号に笑い話',q,'');const c=T.length,ok=a.k==='世界統一特別号'?c<=80&&c>=60:a.k==='世界大戦号外'?c>=36&&c<=62:a.k==='号外'?c>=30&&c<=62:c>=20&&c<=62;if(!ok)say('人数',q,`${a.k} ${c}人`);if(V.length<4||V.length>16)say('欄の数',q,V.length);
  past.push({k:a.k,T,n:c,cols:V.map(b=>b.h)});return again}}}
function work(j,many){const{W,story,eligible,STAGE,flush}=require('./newsscene.js'),N=W.news,seen=new Set(),used={},c0=N.chorus,out={issues:0,people:0,again:0,bad:[],kinds:{},size:{},cols:{},t:0,vx:0};N.chorus=(k,q,n,o)=>{if(!q.vx)eligible(k,q,o,seen);const t=performance.now(),r=c0(k,q,n,o);out.t+=performance.now()-t;return r};
 const run=f=>{const w=watch(N,W);f((q,a)=>{out.issues++;const g=w.check(q,a),p=w.past[w.past.length-1];out.people+=p.n;out.again+=g;out.kinds[p.k]=(out.kinds[p.k]||0)+1;const z=out.size[p.k]=out.size[p.k]||[1e9,0];z[0]=Math.min(z[0],p.n);z[1]=Math.max(z[1],p.n);for(const h of p.cols)out.cols[h]=(out.cols[h]||0)+1;for(const x of p.T)used[x]=(used[x]||0)+1;out.vx=Math.max(out.vx,JSON.stringify(W.S.vx).length)});out.bad.push(...w.bad)};
 let z=0;for(const k in STAGE)for(let i=0;i<8;i++)if(z++%4===j)run(each=>{STAGE[k](STAGED[i],i);flush(each)});
 for(let s=j,c=0;c<many;c++,s+=4)run(each=>story(NATION[s%NATION.length],s,s%7===4?30:13,each,MODE[s%5]));return{...out,seen:[...seen],used}}
async function sim(many=7){const L=await Promise.all([0,1,2,3].map(j=>new Promise((ok,no)=>{const p=fork(__filename,[],{env:{...process.env,NEWSSIM:`${j}:${many}`}});let r=null;p.on('message',m=>{r=m});p.on('exit',c=>r?ok(r):no(Error('計測が途中で止まった '+c)))})));
 const o={issues:0,people:0,again:0,bad:[],kinds:{},size:{},cols:{},t:0,vx:0,seen:new Set(),used:{}};for(const r of L){for(const k of['issues','people','again','t'])o[k]+=r[k];o.vx=Math.max(o.vx,r.vx);o.bad.push(...r.bad);for(const k of['kinds','cols','used'])for(const x in r[k])o[k][x]=(o[k][x]||0)+r[k][x];for(const x in r.size){const z=o.size[x]=o.size[x]||[1e9,0];z[0]=Math.min(z[0],r.size[x][0]);z[1]=Math.max(z[1],r.size[x][1])}for(const h of r.seen)o.seen.add(h)}return o}
module.exports={sim};
if(process.env.NEWSSIM){const[j,m]=process.env.NEWSSIM.split(':').map(Number);process.send(work(j,m),()=>process.exit(0))}
else if(require.main===module)sim(+process.argv[2]||7).then(o=>{const B=require('./newsscene.js').W.news.voices(),all=Object.values(B).flat(),miss=all.filter(l=>!o.seen.has(l.h)),top=Object.entries(o.used).sort((a,b)=>b[1]-a[1]).slice(0,8);
 console.log(`${o.issues}号 のべ${o.people}人 1号あたり${(o.people/o.issues).toFixed(1)}人 声を選ぶ時間 平均${(o.t/o.issues).toFixed(1)}ミリ秒`);console.log('号の種類',o.kinds,'人数の幅',o.size);console.log('欄の出た号',o.cols);console.log(`直近10号と同じ文 ${o.again}(${(o.again/o.people*100).toFixed(2)}%)`,`使われた文の種類 ${Object.keys(o.used).length}`,`記録の大きさ ${o.vx}文字`);console.log('よく出た文',top);console.log(`一度も条件に合わない声 ${miss.length}`,miss.map(l=>l.cat+':'+l.x));console.log(`不自然な組み合わせ ${o.bad.length}`,o.bad.slice(0,30))});
