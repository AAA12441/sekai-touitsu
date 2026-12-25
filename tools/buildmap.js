// Natural Earth(パブリックドメイン)の行政区画から game/js/map.js を作る:node tools/buildmap.js データのフォルダ
const fs=require('fs'),path=require('path'),R0=require('./regions-modern.js'),SP=require('./regions-split.js'),dir=process.argv[2],t0=Date.now();
const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')).features;
const my=l=>1.25*Math.log(Math.tan(Math.PI/4+.4*l*Math.PI/180))*180/Math.PI,pr=([x,y])=>[x,-my(y)];
const a3=c=>R0.A3[c]||c,code=Object.fromEntries(Object.keys(R0.REG).map(c=>[a3(c),c]));
const seeds={};for(const[c,s]of Object.entries(R0.REG))seeds[c]=s.split(' ').map(t=>{const[n,x,y,v,te,...k]=t.split(',');return{n,p:pr([+x,+y]),v:+v,te,cap:k.includes('*'),g:(k.find(z=>z[0]==='@')||'@'+c).slice(1)}});
const M=[],key=new Map(),decor=[];
const area=r=>{let a=0;for(let i=0,j=r.length-1;i<r.length;j=i++)a+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return a/2};
const inside=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[d,e]=p[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
const miss={};
for(const f of read('admin1.geojson')){const p=f.properties;let a=p.adm0_a3;if(!f.geometry||a==='ATA')continue;a=R0.JOIN[a]||a;const c=code[a];
 let polys=(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates);
 polys=polys.map(q=>q.map(r=>{const m=r.reduce((s,z)=>s+z[0],0)/r.length,sh=m<-100&&['RUS','FJI','WSM','TON','KIR','TUV','NZL'].includes(a)||(a==='WSM')?360:0;return r.map(z=>[Math.round((z[0]+sh)*1e5)/1e5,Math.round(z[1]*1e5)/1e5])})).filter(q=>{const[x,y]=q[0][0];return y>-56.5&&y<84&&x<192});
 if(!polys.length)continue;polys=polys.map(q=>q.map(r=>r.map(z=>{const w=pr(z);return[Math.round(w[0]*1e4),Math.round(w[1]*1e4)]})));
 if(!c){miss[a]=1;continue}
 const big=polys.map(q=>[Math.abs(area(q[0])),q]).sort((x,y)=>y[0]-x[0])[0][1][0],cx=big.reduce((s,z)=>s+z[0],0)/big.length/1e4,cy=big.reduce((s,z)=>s+z[1],0)/big.length/1e4;
 let iso=p.iso_3166_2||p.adm1_code;if(p.adm0_a3==='HKG')iso='CN-HK';if(p.adm0_a3==='MAC')iso='CN-HK';if(['PRI','VIR'].includes(p.adm0_a3))iso='US-PR';if(['GUM','MNP'].includes(p.adm0_a3))iso='US-GU';if(p.adm0_a3==='KAS')iso='IN-LA';iso=R0.MERGE[iso]||iso;
 let k,mk;
 if(R0.PROV[c]||R0.HELD[iso]){const org=/^UA-/.test(iso)?'UKR':c,own=org;k=org+iso;if(!/^[A-Z]{2}-/.test(iso)||(!p.name_ja&&!R0.NAME[iso])){k=null;const L=M.filter(m=>m.o===c);if(!L.length){decor.push([c,polys]);continue}const m=L.sort((u,v)=>Math.hypot(u.x-cx,u.y-cy)-Math.hypot(v.x-cx,v.y-cy))[0];m.polys.push(...polys);continue}
  const lab=[p.longitude<-168.5&&c==='RUS'?p.longitude+360:p.longitude,p.latitude];mk=()=>({n:R0.NAME[iso]||p.name_ja.replace(/（.*/,''),iso,o:own,g:org,x:pr(lab)[0],y:pr(lab)[1],prov:1,sz:0})}
 else{const L=seeds[c].map(s=>[Math.hypot(s.p[0]-cx,s.p[1]-cy),s]).sort((u,v)=>u[0]-v[0]);if(L[0][0]>22&&seeds[c].length<99){decor.push([c,polys]);continue}const s=p.adm0_a3==='SAH'||iso==='MA-16'?seeds[c].find(z=>z.n==='西サハラ'):L[0][1];k=c+s.n;mk=()=>({n:s.n,o:c,g:s.g,x:s.p[0],y:s.p[1],v:s.v,t:s.te,c:s.cap?1:0,sz:0})}
 let i=key.get(k);if(i===undefined){i=M.length;key.set(k,i);M.push({...mk(),polys:[]})}const m=M[i];m.polys.push(...polys);(m.units=m.units||[]).push({polys,x:cx,y:cy,n:p.name_ja&&p.name_ja.replace(/（.*/,''),e:p.name});
 if(m.prov&&iso===(p.iso_3166_2||'')){m.x=pr([p.longitude<-168.5&&c==='RUS'?p.longitude+360:p.longitude,p.latitude])[0];m.y=pr([0,p.latitude])[1]}}
for(const c in seeds)if(!R0.PROV[c])for(const s of seeds[c])if(!key.has(c+s.n))console.log('形なし',c,s.n);
if(Object.keys(miss).length)console.log('対象外',Object.keys(miss).join(' '));
// 首都・経済力・人口の重み
const find=(c,q)=>{const x=q[0]*1e4,y=q[1]*1e4;let i=M.findIndex(m=>m.o===c&&m.polys.some(p=>inside(p[0],x,y)));if(i<0){let b=1e9;M.forEach((m,k)=>{if(m.o!==c&&m.g!==c)return;const d=Math.hypot(m.x-q[0],m.y-q[1]);if(d<b){b=d;i=k}})}return i};
for(const c in R0.PROV){const L=M.filter(m=>m.g===c&&m.prov),W=R0.PROV[c],cap=L.find(m=>R0.CAP[c].split(' ').includes(m.iso))||(console.log('首都の指定なし',c,L.map(m=>m.iso+m.n).join(' ')),L[0]);cap.c=1;const w=m=>W[m.iso.split('-')[1]]||(m===cap?3:1),T=L.reduce((a,m)=>a+w(m),0),V=seeds[c].reduce((a,s)=>a+s.v,0);
 for(const m of L){m.w=w(m)/T;m.v=Math.max(.05,V*(.8*m.w+.2/L.length));const s=seeds[c].map(s=>[Math.hypot(s.p[0]-m.x,s.p[1]-m.y),s]).sort((a,b)=>a[0]-b[0])[0][1];m.t=s.te==='c'&&m!==cap&&m.w<2.2/L.length?'p':s.te;m.c=m.c||0}}
for(const m of M)m.v=+m.v.toFixed(2);
// 広すぎる地域を、州や都市の単位に分ける。分ける前の地域は番号のまま残し、増えた分は後ろに付ける(u:分ける前の地域の番号,q:その地域に占める割合)
const BASE=M.length,old=M.map(m=>m.n),NATN={},fam=M.map((_,i)=>[i]);globalThis.WU={MAP:{color:{}}};require('../game/js/data.js');for(const c in WU.NAT)NATN[c]=WU.NAT[c][0];
const town=read('places.geojson').map(f=>({p:pr([+f.properties.LONGITUDE,+f.properties.LATITUDE]),v:Math.max(1e3,+f.properties.POP_MAX||0)}));
const boxes=new Map(),boxOf=r=>{let b=boxes.get(r);if(!b){b=[1e9,1e9,-1e9,-1e9];for(const[x,y]of r){b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}boxes.set(r,b)}return b};
const hit=(ps,[x,y])=>{x*=1e4;y*=1e4;return ps.some(q=>{const b=boxOf(q[0]);return x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]&&inside(q[0],x,y)&&!q.slice(1).some(r=>inside(r,x,y))})},far=(u,[x,y])=>Math.hypot(u.x-x,u.y-y),size=ps=>ps.reduce((a,q)=>a+Math.abs(area(q[0]))/1e8,0);
for(const[kind,T]of[['UNIT',SP.UNIT],['CITY',SP.CITY]])for(const c in T){const C=T[c].split(' ').map(t=>{const[n,x,y,s]=t.split(',');return{n,p:pr([+x,+y]),main:s&&(s.slice(1)||n)}}),R=[];M.slice(0,BASE).forEach((m,i)=>m.o===c&&R.push(i));
 const near=C.map(q=>{const k=R.find(i=>hit(M[i].polys,q.p));if(k!==undefined)return k;return R.map(i=>[Math.min(...M[i].units.map(u=>far(u,q.p))),i]).sort((a,b)=>a[0]-b[0])[0][1]});
 for(const i of R){const m=M[i],main=C.find(q=>q.main===m.n);if(!main){console.log('引き継ぐ都市の指定なし',c,m.n);continue}const G=new Map(),add=(n,u)=>{if(!G.has(n))G.set(n,[]);G.get(n).push(u)},ren=SP.RENAME[c]||{};
  const L=C.filter((q,k)=>q===main||!q.main&&near[k]===i);
  for(const u of m.units){if(kind==='UNIT')add(ren[u.e.replace(/ /g,'_')]||ren[u.n]||u.n||m.units.filter(z=>z.n).sort((a,b)=>far(a,[u.x,u.y])-far(b,[u.x,u.y]))[0].n,u);else add((L.find(q=>hit(u.polys,q.p))||L.slice().sort((a,b)=>far(u,a.p)-far(u,b.p))[0]).n,u)}
  if(kind==='CITY')for(const q of L)if(!G.has(q.n))console.log('形なし',c,q.n);
  const S=[...G].map(([n,us])=>{const polys=us.flatMap(u=>u.polys),q=L.find(q=>q.n===n),big=us.slice().sort((a,b)=>size(b.polys)-size(a.polys))[0],in_=town.filter(t=>hit(polys,t.p));return{n,polys,at:q&&hit(polys,q.p)?q.p:[big.x,big.y],pop:in_.reduce((a,t)=>a+t.v,0),area:size(polys)}});
  let h=S.findIndex(s=>hit(s.polys,main.p));if(h<0)h=S.findIndex(s=>s.n===main.n);if(h<0)h=S.map((s,k)=>[Math.min(...s.polys.flatMap(q=>q[0]).map(z=>Math.hypot(z[0]/1e4-main.p[0],z[1]/1e4-main.p[1]))),k]).sort((a,b)=>a[0]-b[0])[0][1];
  S.unshift(...S.splice(h,1));const P=S.reduce((a,s)=>a+s.pop,0)||1,W=S.reduce((a,s)=>a+Math.sqrt(s.area),0),v=m.v,te=m.t;
  S.forEach((s,k)=>{const q=.7*s.pop/P+(S.some(z=>z.pop)?.3:1)*Math.sqrt(s.area)/W,z={n:s.n,polys:s.polys,x:k||!m.c?s.at[0]:main.p[0],y:k||!m.c?s.at[1]:main.p[1],v:Math.max(.01,+(v*q).toFixed(3)),t:te==='c'&&k?'p':te,u:i,q};if(k){fam[i].push(M.length);M.push({o:c,g:m.g,c:0,sz:0,...z})}else Object.assign(m,z)})}}
{const n={};M.forEach((m,i)=>(n[m.n]=n[m.n]||[]).push(i));for(const k in n)if(n[k].length>1)n[k].forEach(i=>{const m=M[i];if(m.u!==undefined&&(i>=BASE||m.n!==old[i]))m.n+=`(${NATN[m.o]})`})}
const names={};M.forEach(m=>{names[m.n]=(names[m.n]||0)+1});M.forEach(m=>{if(names[m.n]>1)console.log('同名',m.n,m.iso||m.o)});
console.log('地域',M.length,'国',new Set(M.map(m=>m.o)).size,'首都',M.filter(m=>m.c).length,(Date.now()-t0)+'ms');
// 辺を集め、2地域の境目ごとの線に組み直す
const VX=new Map(),pts=[],vid=z=>{const k=z[0]*4194304+z[1];let i=VX.get(k);if(i===undefined){i=pts.length;VX.set(k,i);pts.push(z)}return i},E=new Map(),big=2**22;
M.forEach((m,i)=>{for(const q of m.polys)for(const r of q){let a=vid(r[0]);for(let j=1;j<r.length;j++){const b=vid(r[j]);if(a===b)continue;const k=a<b?a*big+b:b*big+a,e=E.get(k);if(e)e.push(i);else E.set(k,[i]);a=b}}});
const nbr=new Map(),pair=new Map();for(const[k,L]of E){const u=L.length===1?L:[...new Set(L)];if(L.length>1&&u.length===1)continue;const a=Math.floor(k/big),b=k%big,p=u.length>1?Math.min(u[0],u[1])*2000+Math.max(u[0],u[1]):u[0]*2000+1999;pair.set(k,p);for(const[x,y]of[[a,b],[b,a]]){let l=nbr.get(x);if(!l)nbr.set(x,l=[]);l.push(y)}}
const ek=(a,b)=>a<b?a*big+b:b*big+a,node=v=>{const l=nbr.get(v);return l.length!==2||pair.get(ek(v,l[0]))!==pair.get(ek(v,l[1]))},used=new Set(),arcs=[];
const walk=(a,b)=>{const o=[a];let p=a,c=b;const pp=pair.get(ek(a,b));for(;;){used.add(ek(p,c));o.push(c);if(c===a||node(c))break;const l=nbr.get(c),n=l[0]===p?l[1]:l[0];if(used.has(ek(c,n)))break;p=c;c=n}arcs.push({a:Math.floor(pp/2000),b:pp%2000===1999?-1:pp%2000,p:o})};
for(const v of nbr.keys())if(node(v))for(const n of nbr.get(v))if(!used.has(ek(v,n)))walk(v,n);for(const[v,l]of nbr)for(const n of l)if(!used.has(ek(v,n)))walk(v,n);
const dp=(P,t)=>{const n=P.length;if(n<3)return P;const keep=new Uint8Array(n);keep[0]=keep[n-1]=1;const st=[[0,n-1]];if(P[0]===P[n-1]){let b=0,bi=0;for(let i=1;i<n-1;i++){const d=Math.hypot(pts[P[i]][0]-pts[P[0]][0],pts[P[i]][1]-pts[P[0]][1]);if(d>b){b=d;bi=i}}keep[bi]=1;st.length=0;st.push([0,bi],[bi,n-1])}
 while(st.length){const[a,b]=st.pop(),A=pts[P[a]],B=pts[P[b]],dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy)||1;let m=0,mi=-1;for(let i=a+1;i<b;i++){const q=pts[P[i]],d=Math.abs((q[0]-A[0])*dy-(q[1]-A[1])*dx)/L;if(d>m){m=d;mi=i}}if(m>t){keep[mi]=1;st.push([a,mi],[mi,b])}}return P.filter((_,i)=>keep[i])};
const FINE=new Set('JPN KOR TWN SGP ISR PSE LBN BEL NED LUX SUI LIE MCO SMR VAT AND MLT KOS MNE BHR QAT KWT GMB BRN DEN CYP JAM TTO BRB GRD VCT LCA DMA ATG KNA MUS SYC COM STP MDV NRU TUV PLW FSM MHL KIR TON WSM CPV'.split(' '));
const bySize=M.map(m=>m.polys.map(q=>Math.abs(area(q[0]))/1e8)),mx=bySize.map(a=>Math.max(...a));
// 地域ごとに輪を組む。小さすぎる島は省く
const outA=[],rings=M.map(()=>[]),adjA=M.map(()=>[]);arcs.forEach((r,i)=>{adjA[r.a].push(i);if(r.b>=0)adjA[r.b].push(i)});
const need=new Set();M.forEach((m,i)=>{const L=adjA[i],at=new Map();L.forEach(k=>{const p=arcs[k].p;for(const e of[p[0],p[p.length-1]]){if(!at.has(e))at.set(e,[]);at.get(e).push(k)}});const u=new Set();for(const k of L){if(u.has(k))continue;const ring=[];let c=k,rev=false;const s0=arcs[k].p[0];for(;;){u.add(c);ring.push(rev?~c:c);const p=arcs[c].p,e=rev?p[0]:p[p.length-1];if(e===s0)break;const n=(at.get(e)||[]).find(z=>!u.has(z));if(n===undefined)break;rev=arcs[n].p[0]!==e;c=n}
  const P=ring.flatMap(z=>z<0?arcs[~z].p.slice().reverse():arcs[z].p).map(v=>pts[v]);const A=Math.abs(area(P))/1e8;const lim=FINE.has(m.o)?.0025:.012;if(A<lim&&A<mx[i]*.5&&ring.every(z=>arcs[z<0?~z:z].b<0))continue;rings[i].push(ring);ring.forEach(z=>need.add(z<0?~z:z))}});
const ren=new Map();let np=0;for(const i of[...need].sort((a,b)=>a-b)){const r=arcs[i],f=FINE.has(M[r.a].o)||(r.b>=0&&FINE.has(M[r.b].o)),small=mx[r.a]<.4;let P=dp(r.p,small?40:f?90:200);if(P.length<4&&P[0]===P[P.length-1])P=dp(r.p,5);ren.set(i,outA.length);const o=[];let px=0,py=0;for(const v of P){const x=Math.round(pts[v][0]/50),y=Math.round(pts[v][1]/50);if(o.length&&x===px&&y===py)continue;o.push(x-px,y-py);px=x;py=y}np+=o.length/2;outA.push([r.a,r.b,o])}
rings.forEach(R=>R.forEach(r=>r.forEach((z,j)=>{r[j]=z<0?~ren.get(~z):ren.get(z)})));
// 陸の隣接:境目の共有か、岸がごく近い(約3km)
const L=M.map(()=>new Set()),S=M.map(()=>new Set()),link=(T,a,b)=>{if(a!==b){T[a].add(b);T[b].add(a)}};arcs.forEach(r=>r.b>=0&&link(L,r.a,r.b));
const gr=new Map();arcs.forEach(r=>r.p.forEach(v=>{const[x,y]=pts[v],k=Math.floor(x/300)*100000+Math.floor(y/300);let s=gr.get(k);if(!s)gr.set(k,s=new Set());s.add(r.a);if(r.b>=0)s.add(r.b)}));const nr=new Map();for(const s of gr.values())if(s.size>1){const l=[...s];for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const k=Math.min(l[i],l[j])*2000+Math.max(l[i],l[j]);nr.set(k,(nr.get(k)||0)+1)}}for(const[k,n]of nr)if(n>=2)link(L,Math.floor(k/2000),k%2000);
const byName=n=>{let i=old.indexOf(n);if(i>=0)return i;for(const c in R0.PROV){const s=seeds[c].find(s=>s.n===n);if(s)return find(c,s.p)}throw Error('名前なし '+n)};
const coast=M.map(()=>[]);arcs.forEach(r=>{if(r.b<0){const k=Math.max(1,Math.floor(r.p.length/60));r.p.forEach((v,i)=>i%k===0&&coast[r.a].push([pts[v][0]/1e4,pts[v][1]/1e4]))}});const thin=coast.map(c=>{const k=Math.max(1,Math.ceil(c.length/60));return c.filter((_,i)=>i%k===0)});
// 名前で決めたつながりは、分ける前の地域どうし。分けたあとは、いちばん近い組をつなぐ。もうつながっていれば足さない
const closest=(a,b)=>{let m=1e9,o=null;for(const i of fam[a])for(const j of fam[b]){if(L[i].has(j))return null;for(const p of thin[i])for(const q of thin[j]){const d=(p[0]-q[0])**2+(p[1]-q[1])**2;if(d<m){m=d;o=[i,j]}}}return o||[a,b]};
for(const p of R0.LAND){const o=closest(...p.map(byName));if(o)link(L,...o)}
const comp=()=>{const c=M.map(()=>-1);let n=0;M.forEach((_,i)=>{if(c[i]>=0)return;const q=[i];c[i]=n;while(q.length){const a=q.pop();for(const b of[...L[a],...S[a]])if(c[b]<0){c[b]=n;q.push(b)}}n++});return[c,n]};
const mass=comp()[0],D=[];for(let a=0;a<M.length;a++)for(let b=a+1;b<M.length;b++){if(L[a].has(b)||!thin[a].length||!thin[b].length||Math.hypot(M[a].x-M[b].x,M[a].y-M[b].y)>45)continue;let m=1e9;for(const p of thin[a])for(const q of thin[b]){const d=(p[0]-q[0])**2+(p[1]-q[1])**2;if(d<m)m=d}m=Math.sqrt(m);if(m<30)D.push([m,a,b])}D.sort((a,b)=>a[0]-b[0]);
for(const[d,a,b]of D)if(d<(mass[a]===mass[b]?1.2:3.6)&&S[a].size<4&&S[b].size<4&&![...L[a]].some(z=>L[b].has(z)))link(S,a,b);
for(const p of R0.LINKS){if(!p)continue;const o=closest(...p.split('-').map(byName));if(o)link(S,...o)}
for(let k=0;k<200;k++){const[c,n]=comp();if(n===1)break;const main=c[0],e=D.find(([,a,b])=>c[a]!==c[b]);if(!e){console.log('孤立',M.filter((_,i)=>c[i]!==main).map(m=>m.n).join(' '));break}link(S,e[1],e[2])}
L.forEach((s,a)=>s.forEach(b=>S[a].delete(b)));
// 飛び地(遠い海外領)は色だけ付ける
const dec=decor.map(([c,ps])=>[M.findIndex(m=>m.o===c&&m.c),ps.filter(q=>Math.abs(area(q[0]))/1e8>.004).map(q=>q[0].filter((_,i)=>i%Math.max(1,Math.floor(q[0].length/40))===0).map(z=>[+(z[0]/1e4).toFixed(3),+(z[1]/1e4).toFixed(3)]))]).filter(x=>x[1].length&&x[0]>=0);
const lakes=read('lakes.geojson').filter(f=>f.properties.scalerank<=1).flatMap(f=>(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(q=>q[0])).map(r=>r.map(pr).filter((_,i)=>i%Math.max(1,Math.floor(r.length/120))===0).map(z=>[+z[0].toFixed(3),+z[1].toFixed(3)]));
// 国の色:隣どうしが似ないように順に選ぶ
const pal=['#8a9a5e','#b87a5c','#6f8fa8','#a88a4a','#8f7396','#5f9383','#b36a63','#93906c','#6d7fa3','#a5764f','#7f9f7a','#b28a9a','#5d8796','#a39a55','#86694f','#9c5f55'],nat=Object.keys(R0.REG),col={},near={};M.forEach((m,i)=>[...L[i],...S[i]].forEach(j=>{const a=m.o,b=M[j].o;if(a!==b)(near[a]=near[a]||new Set()).add(b)}));
nat.sort((a,b)=>(near[b]?.size||0)-(near[a]?.size||0)).forEach((n,i)=>{if(SP.COLOR[n])return void(col[n]=SP.COLOR[n]);const u=new Set([...(near[n]||[])].map(b=>col[b]));let k=(i*7)%pal.length;for(let t=0;t<pal.length&&u.has(pal[k]);t++)k=(k+1)%pal.length;col[n]=pal[k]});
const out={arcs:outA,lakes,decor:dec,color:col,reg:M.map((m,i)=>({n:m.n,x:+m.x.toFixed(3),y:+m.y.toFixed(3),v:m.v,t:m.t,o:m.o,g:m.g,c:m.c||0,w:m.w?+m.w.toFixed(5):0,...(m.u===undefined?{}:{u:m.u,q:+m.q.toFixed(5)}),k:mx[i]<.12?1:0,r:rings[i],a:[...L[i]],s:[...S[i]]}))};
fs.writeFileSync(path.join(__dirname,'../game/js/map.js'),'// tools/buildmap.js が Natural Earth から作るファイル。手で直さない\n(globalThis.WU=globalThis.WU||{}).MAP='+JSON.stringify(out).replace(/\{"n":/g,'\n{"n":').replace(/"lakes"/,'\n"lakes"')+';\n');
console.log('線',outA.length,'点',np,'大きさ',fs.statSync(path.join(__dirname,'../game/js/map.js')).size,(Date.now()-t0)+'ms');console.log('輪なし',M.filter((m,i)=>!rings[i].length).map(m=>m.n).join(' '));
console.log('日本の隣接',['東京都','大阪府','福岡県','北海道','沖縄県'].map(n=>{const i=M.findIndex(m=>m.n===n);return n+':'+[...L[i]].map(j=>M[j].n)+' 海:'+[...S[i]].map(j=>M[j].n)}).join(' / '));
