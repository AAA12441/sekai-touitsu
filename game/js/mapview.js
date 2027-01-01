// 地図の表示と指の操作
(function(G){'use strict';const WU=G.WU,D=WU.MAP,M=WU.M;
const cv=document.getElementById('map'),cx=cv.getContext('2d'),off=document.createElement('canvas'),ox=off.getContext('2d');
// 線(arcs)は1/200度きざみの差分。詳しい形と、引きで使う粗い形の2通りを持つ
const poly=p=>{const q=new Path2D();p.forEach((a,i)=>i?q.lineTo(a[0],a[1]):q.moveTo(a[0],a[1]));q.closePath();return q};
const full=D.arcs.map(([a,b,d])=>{const o=[];let x=0,y=0;for(let i=0;i<d.length;i+=2){x+=d[i];y+=d[i+1];o.push([x/200,y/200])}return o});
const thin=full.map(p=>{const o=[p[0]];for(let i=1;i<p.length-1;i++){const l=o[o.length-1];if(Math.abs(p[i][0]-l[0])+Math.abs(p[i][1]-l[1])>.22)o.push(p[i])}if(p.length>1)o.push(p[p.length-1]);return o});
const box=M.map(()=>[1e9,1e9,-1e9,-1e9]),abox=full.map(p=>{const b=[1e9,1e9,-1e9,-1e9];for(const[x,y]of p){if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y}return b});
M.forEach((r,i)=>r.r.forEach(g=>g.forEach(z=>{const b=abox[z<0?~z:z],c=box[i];c[0]=Math.min(c[0],b[0]);c[1]=Math.min(c[1],b[1]);c[2]=Math.max(c[2],b[2]);c[3]=Math.max(c[3],b[3])})));
const ringPts=(g,A)=>{const o=[];for(const z of g){const p=A[z<0?~z:z];if(z<0)for(let i=p.length-1;i>=0;i--)o.push(p[i]);else for(const q of p)o.push(q)}return o};
const cells=[thin,full].map(A=>{const c=[];return i=>c[i]||(c[i]=(()=>{const q=new Path2D();for(const g of M[i].r)q.addPath(poly(ringPts(g,A)));return q})())});
// 一番大きい陸のかたまりの大きさ(文字を出すかの目安)
const span=M.map(r=>Math.max(...r.r.map(g=>{const p=ringPts(g,thin);let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const[x,y]of p){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}return Math.sqrt((b-a)*(d-c))})));
const lakes=D.lakes.map(poly),decor=D.decor.map(([i,L])=>[i,L.map(poly)]),dot=M.map((r,i)=>r.k===1),dotR=5;
const on=k=>!WU.prefs||WU.prefs.on(k),calm=()=>WU.prefs?WU.prefs.rm():matchMedia('(prefers-reduced-motion:reduce)').matches; // on:設定(uiPrefs.js) calm:動きを減らすか
const V={ms:null,drawing:false,dp:null,rb:null,x:10,y:-40,z:3,mode:0,sel:-1,tg:null,src:null,pk:null,to:null,fo:null,nx:null,at:null,sf:null,sp:null,sl:0,al:null,cr:null,ui:[],ready:false};let fl=[],W=0,H=0,dp=1,base=null,dirty=true,raf=0,idle=0,moving=false,held=false;
// 地図は360度で一周する。turn:横の差を、近いほうの向き(-180〜180)に直す
const turn=d=>d-Math.round(d/360)*360,xl=Math.min(...abox.map(b=>b[0])),xr=Math.max(...abox.map(b=>b[2]));
const MODES=['国別','友好','人口','視界','陣営','大戦','政治体制','国家方針','作戦図'],SCOL=['#b03a2a','#2f6ea8'],BCOL=['#3f6f9b','#a8442e','#5d8442','#7d5a94','#c08a2e']; // BCOL:陣営の色 SCOL:大戦の枢軸国と同盟国の色
const COL={me:'#c79a45',foe:'#a93222',fr:'#4d7a99',mid:'#b9b292',good:'#5b8a55',bad:'#b06a3a',few:'#c6bf9f',many:'#2f4a3a',see:'#9aa67c',hid:'#41463d',lone:'#e8d48a',other:'#8d7a9c',sea:'#35606a',dark:'#1a282b'};
// 反乱軍のいる地域は、反乱軍の色に塗り替える。人口と視界の表示では、もとの意味が分からなくなるので塗り替えない
const REBC='#6f4585',rebOn=()=>V.mode!==2&&V.mode!==3,armyOn=()=>V.mode===8&&!!WU.S&&!!WU.amap; // armyOn:作戦図(armyMap.js)
// 表示ごとの凡例。[名前,色]
// 大戦の表示。sm:WU.sideMap() の結果(地図を描くたびに調べ直す) sideC:X の i 番目の側の色
let sm=null;const sideC=(m,i)=>SCOL[m.ax[i]<0?i:m.ax[i]];
const sideL=S=>{const m=WU.sideMap();if(!m)return[['いま大戦は起きていない',COL.mid]];const L=m.X.map((b,i)=>[m.ax[i]<0?`${b.n}の側`:`${WU.SIDES[m.ax[i]]}(${m.ax[i]?'宣戦された側':'宣戦した側'})`,sideC(m,i)]);if(m.ax[0]===1)L.reverse();return[...L,...(Object.values(m.of).includes(2)?[['ほかの大戦の国',COL.other]]:[]),...(m.of[S.me]===undefined?[['自国(中立)',COL.lone]]:[]),['中立',COL.mid]]};
const legend=()=>[...legend0(),...(WU.S&&rebOn()&&WU.S.R.some(r=>r.rb)?[['反乱軍',REBC]]:[])];
// 政治体制と、政権の方針の色分け。いまある色だけを説明に出す
const polC=o=>{const S=WU.S;if(o===S.me)return COL.me;const c=WU.pol.C(o);return!c||!WU.pol.on(o)?COL.mid:V.mode===6?WU.REG[c.r].c:WU.IDEO[WU.pol.typeOf(c)].c},polL=S=>{const L=WU.alive().filter(n=>WU.pol.on(n)).map(n=>WU.pol.C(n));return[['自国',COL.me],...(V.mode===6?Object.keys(WU.REG).filter(k=>L.some(c=>c.r===k)).map(k=>[WU.REG[k].n,WU.REG[k].c]):WU.IDEO.map((x,i)=>[x.s,x.c,i]).filter(x=>L.some(c=>WU.pol.typeOf(c)===x[2])))]};
const legend0=()=>{const S=WU.S;return!S||!V.mode?[]:V.mode===8?WU.amap.legend():V.mode===5?sideL(S):V.mode>5?polL(S):V.mode===1?[['自国',COL.me],['味方',COL.fr],['交戦中',COL.foe],['仲がよい',COL.good],['ふつう',COL.mid],['仲が悪い',COL.bad]]:V.mode===2?[['人口が多い',COL.many],['中くらい',mix(COL.few,COL.many,.5)],['人口が少ない',COL.few]]:V.mode===3?[['自国',COL.me],['味方',COL.fr],['兵力が見える',COL.see],['見えない',COL.hid],['見える海',COL.sea],['見えない海',COL.dark]]:[...S.bl.flatMap(b=>[[b.n,BCOL[b.c]],...(WU.joiners(b).length?[['その側の参戦国',mix(BCOL[b.c],'#ffffff',.42)]]:[])]),...(WU.sideOf(S.me)?[]:[['自国',COL.lone]]),['陣営に入っていない',COL.mid]]};
const mix=(a,b,t)=>{const h=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),p=h(a),q=h(b);return`rgb(${p.map((v,i)=>Math.round(v+(q[i]-v)*t))})`};
// 国の色は、印刷した地図の調子にそろえるため、少しだけ土色を混ぜて使う
const natC={},natOf=o=>natC[o]||(natC[o]=mix(WU.NAT[o][2],'#77735c',.2));
function color(i){const S=WU.S,r=S?S.R[i]:{o:M[i].o,pop:1},o=r.o;if(S&&r.rb&&rebOn())return REBC;if(!S||V.mode===0)return natOf(o);
 if(V.mode===1){if(o===S.me)return COL.me;if(WU.war(o,S.me))return COL.foe;if(WU.friend(o,S.me))return COL.fr;const v=WU.rel(o,S.me);return v>=0?mix(COL.mid,COL.good,Math.min(1,v/70)):mix(COL.mid,COL.bad,Math.min(1,-v/60))}
 if(V.mode===8)return WU.amap.color(i,mix);if(V.mode>5)return polC(o);
 if(V.mode===5){const k=sm?sm.of[o]:undefined;return k===undefined?o===S.me?COL.lone:COL.mid:k===2?COL.other:sideC(sm,k)}
 if(V.mode===4){const b=WU.blocOf(o),w=WU.sideOf(o);return w&&w!==b?mix(BCOL[w.c],'#ffffff',.42):b?BCOL[b.c]:o===S.me?COL.lone:COL.mid}
 if(V.mode===3)return o===S.me?COL.me:WU.friend(o,S.me)?COL.fr:WU.seen(S.me,i)?COL.see:COL.hid;
 return mix(COL.few,COL.many,Math.min(1,Math.log10(1+r.pop*4)/2.3))}
// 海のマス目。1マスの大きさは地図の座標で20・10・5・2.5の4段階(行き先を選ぶときは10から。gridNow は、国旗と人数の札が入る広さを保つ)で、拡大すると細かくなる。陸はあとから上に塗るので、海だけに見える
const gridOf=z=>z<9?10:z<30?5:2.5,gridNow=z=>V.tg||V.to||V.sp?gridOf(z):z<5.6?20:z<11.2?10:z<30?5:2.5,TOP=-180,LOW=90,cellKey=(g,x,y)=>Math.floor((x-360*Math.floor((x+180)/360)+180)/g)+','+Math.floor((y-TOP)/g);
// 移動の出発地。行き先を選ぶ画面(V.tg)と、割合を決める画面(V.to)のときだけある。海の上の部隊を動かすときは、その座標(V.sf)
const moveSrc=()=>V.sf&&!V.sl?V.sf:V.tg?V.sel:V.to&&V.src?V.src[0]:-1;
// 地域の番号か海の上の座標を、座標に直す
const ptOf=i=>typeof i==='number'?[M[i].x,M[i].y]:i;
// 出発地から選んだ行き先まで、矢印の通るマス
function route(i,to,g){const o=new Set(),[a,b]=ptOf(i);for(const j of to){const[u,v]=ptOf(j),dx=turn(u-a),dy=v-b,n=Math.ceil(Math.hypot(dx,dy)/g*12)+1;for(let k=0;k<=n;k++)o.add(cellKey(g,a+dx*k/n,b+dy*k/n))}return o}
// マスの真ん中に数字を置けるか(陸にかからないか)
const openC={},open=(g,x,y)=>openC[g+','+x+','+y]??(openC[g+','+x+','+y]=![[0,0],[-.2,-.15],[.2,-.15],[-.2,.15],[.2,.15]].some(([a,b])=>WU.onLand(x+a*g,y+b*g)));
// 着くまでのターン数の色。1ターンが一番明るい
const TURNC=['#5a9c9d','#417a80','#305d66','#264a53','#1f3b43'];
// vx:見えている範囲 [左,上,右,下]
function seaGrid(c,z,vx){const g=gridNow(z),px=1/z,x0=Math.max(-180,Math.floor(vx[0]/g)*g),x1=Math.min(180,vx[2]),y0=Math.max(TOP,Math.floor(vx[1]/g)*g),y1=Math.min(LOW,vx[3]),i=moveSrc();
 // 行き先を選んでいないとき:見える海だけを明るくして、見えない海との境に線を引く。見える範囲は WU.seaEye と同じマス
 const eye=()=>{const E=WU.seaEye(WU.S.me),e=WU.EYEG,w=WU.EYEW,h=WU.EYEH,on=new Path2D(),rim=new Path2D();for(let r=0;r<h;r++)for(let k=0,s=-1;k<=w;k++){const v=k<w&&E[r*w+k];if(v&&s<0)s=k;if(!v&&s>=0){on.rect(s*e-180,r*e+TOP,(k-s)*e,e);s=-1}if(k===w)break;const x=k*e-180,y=r*e+TOP;if(!v!==!E[r*w+(k+1)%w]){rim.moveTo(x+e,y);rim.lineTo(x+e,y+e)}if(r+1<h&&!v!==!E[(r+1)*w+k]){rim.moveTo(x,y+e);rim.lineTo(x+e,y+e)}}
  c.fillStyle=COL.sea;c.fill(on);c.strokeStyle='#8fb9ba';c.lineWidth=1.4*px;c.stroke(rim)};
 const line=()=>{c.beginPath();for(let x=x0;x<=x1;x+=g){c.moveTo(x,y0);c.lineTo(x,y1)}for(let y=y0;y<=y1;y+=g){c.moveTo(x0,y);c.lineTo(x1,y)}c.strokeStyle='#c9d6c41f';c.lineWidth=px;c.stroke()};
 // 部隊のいるマス。敵は赤、自国は黄色。ほかの国の部隊は、札だけにする
 const here=()=>{const done=new Set();for(const{f,at:[x,y]}of fl){const foe=WU.war(f.n,WU.S.me);if(!foe&&f.n!==WU.S.me)continue;const X=x-360*Math.floor((x+180)/360);const q=foe+cellKey(g,x,y);if(done.has(q))continue;done.add(q);c.fillStyle=foe?'#e2331d70':'#e8b53c59';c.fillRect(Math.floor((X+180)/g)*g-180,Math.floor((y-TOP)/g)*g+TOP,g,g)}};
 // 海の上の行き先のマス
 const goal=()=>{if(!V.sp)return;const x=Math.floor((turn(V.sp[0])+180)/g)*g-180,y=Math.floor((V.sp[1]-TOP)/g)*g+TOP;c.fillStyle='#e8b53c66';c.fillRect(x,y,g,g);c.strokeStyle='#ffe59a';c.lineWidth=2.6*px;c.strokeRect(x,y,g,g)};
 if(typeof i==='number'&&i<0){if(WU.S)eye();here();line();return goal()}
 // 移動のとき:着くまでのターン数で塗り分け、境目に太い線を引く。近いほど明るい
 const way=route(i,V.sp?[V.sp]:V.pk||V.to||[],g),T=(x,y)=>WU.seaTurns(i,x+g/2,y+g/2),edge=new Path2D(),on=new Path2D(),txt=[],spare=new Map(),every=Math.ceil(100/(g*z));
 for(let x=x0;x<x1;x+=g)for(let y=y0;y<y1;y+=g){const k=T(x,y),hit=way.has(cellKey(g,x+g/2,y+g/2));c.fillStyle=TURNC[Math.min(k,TURNC.length)-1];c.fillRect(x,y,g,g);if(hit)on.rect(x,y,g,g);
  if(T(x+g,y)!==k){edge.moveTo(x+g,y);edge.lineTo(x+g,y+g)}if(T(x,y+g)!==k){edge.moveTo(x,y+g);edge.lineTo(x+g,y+g)}
  if(Math.round((x+180)/g)%every===0&&Math.round((y-TOP)/g)%every===0){if(open(g,x+g/2,y+g/2)){txt.push([x+g/2,y+g/2,k]);spare.set(k,null)}}else if(!spare.has(k)&&open(g,x+g/2,y+g/2))spare.set(k,[x+g/2,y+g/2,k])}
 // 間を空けたために数字が1つも出ないターン数には、1か所だけ出す
 for(const s of spare.values())if(s&&!txt.some(t=>Math.abs(t[0]-s[0])*z<60&&Math.abs(t[1]-s[1])*z<20))txt.push(s);
 here();line();c.fillStyle='#e8b53c66';c.fill(on);c.strokeStyle='#e8b53c';c.lineWidth=px;c.stroke(on);c.strokeStyle='#d9f0ee';c.lineWidth=2*px;c.stroke(edge);goal();
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.strokeStyle='#142425';c.lineJoin='round';
 for(const[x,y,k]of txt){c.save();c.translate(x,y);c.scale(px,px);c.font='600 14px Oswald,"Zen Kaku Gothic New",sans-serif';const s=k+'ターン';c.lineWidth=3;c.strokeText(s,0,1);c.fillText(s,0,1);c.restore()}}
const shape=i=>{if(dot[i]&&span[i]*V.z<14){const q=new Path2D();q.arc(M[i].x,M[i].y,dotR/V.z,0,7);return q}return cells[V.z>=9?1:0](i)};
// 下絵に出るもの(地域の色と持ち主・交戦相手・船団・見える海)をまとめた文字列。前と同じなら描き直さない。行き先を選んでいるあいだは null(いつも描く)
function look(){const S=WU.S;if(!S||V.tg||V.to||V.sp||V.sf)return null;const a=[V.mode,S.me],N=new Set(),rb=rebOn();S.R.forEach((r,i)=>{N.add(r.o);a.push(color(i),r.rb&&rb?WU.rebG(i):r.o)});for(const n of N)if(WU.war(n,S.me))a.push(n);for(const{f,at}of fl)a.push(f.n,at);return a.join()+WU.seaEye(S.me).join('')}
const scan=()=>{sm=WU.S&&V.mode===5?WU.sideMap():null;fl=WU.S?WU.fleets(WU.S.me):[]},near0=()=>V.z===base.z&&Math.abs(turn(V.x-base.x))*V.z<W*.15&&Math.abs(V.y-base.y)*V.z<H*.15;
// lite:指で動かしている途中の下絵。半分の細かさで、岸の浅瀬と地域ごとのふちを省く。指が止まったら、ふつうに描き直す
function drawBase(lite,sig=null){const w=W*1.5,h=H*1.5,q=lite?dp/2:dp;off.width=w*q;off.height=h*q;base={x:V.x,y:V.y,z:V.z,w,h,sig};const c=ox,z=V.z;c.setTransform(q,0,0,q,0,0);const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1e2f31');g.addColorStop(1,'#182629');c.fillStyle=g;c.fillRect(0,0,w,h);
 c.translate(w/2,h/2);c.scale(z,z);c.translate(-V.x,-V.y);c.lineJoin='round';const px=1/z,S=WU.S,A=z>=9?full:thin,cell=cells[z>=9?1:0];
 // 一周した先も見えるように、360度ずらした同じ地図を並べる
 for(const o of[-360,0,360]){const vx=[V.x-w/2/z-o,V.y-h/2/z,V.x+w/2/z-o,V.y+h/2/z];if(vx[2]<Math.min(xl,-180)||vx[0]>Math.max(xr,180))continue;c.save();c.translate(o,0);const inv=b=>b[0]<vx[2]&&b[2]>vx[0]&&b[1]<vx[3]&&b[3]>vx[1];
 seaGrid(c,z,vx);
 const own=i=>S?S.R[i].rb&&rebOn()?'反'+WU.rebG(i):S.R[i].o:M[i].o,coast=new Path2D(),inner=new Path2D(),nat=new Path2D(),mine=new Path2D(),hos=new Path2D(),foeC={},isFoe=o=>S&&(foeC[o]??=S.N[o]?!!WU.war(o,S.me):false),put=(q,p)=>{q.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)q.lineTo(p[i][0],p[i][1])};
 D.arcs.forEach(([a,b],k)=>{if(!inv(abox[k]))return;if(b<0)return put(coast,A[k]);const p=own(a),q=own(b);put(p===q?inner:S&&(p===S.me||q===S.me)?isFoe(p)||isFoe(q)?hos:mine:nat,A[k])});
 const st=(p,col,lw)=>{c.strokeStyle=col;c.lineWidth=lw*px;c.stroke(p)};
 // 岸に沿って、海図の浅瀬のように3段の線を重ねる
 if(!lite)for(const[k,l]of z>=9?[['#26393a',17],['#2f4545',10],['#3b5352',4.6]]:[['#26393a',8],['#324847',3.6]])st(coast,k,l);st(coast,'#0f1615',2.4);
 for(const[i,L]of decor){c.fillStyle=color(i);for(const p of L)c.fill(p)}
 M.forEach((r,i)=>{if(!inv(box[i]))return;const p=cell(i);c.fillStyle=color(i);c.fill(p);if(!lite)st(p,c.fillStyle,.7)});
 st(inner,z>=6?'#0f12104d':'#0f121026',z>=6?.8:.5);if(z>=6)st(nat,'#0f121038',6);st(nat,'#12150f',z>=6?2:1.1);if(z>=6)st(mine,'#12150f',4.4);st(mine,'#ece0b8',z>=6?2.2:1.7);st(hos,'#2a0b09',z>=6?5:3.4);st(hos,'#ff6a5c',z>=6?2.8:1.9); // 交戦中の国との境は赤

 c.fillStyle='#20302f';for(const l of lakes){c.fill(l);st(l,'#131812',.8)}st(coast,'#131812',z>=6?1.3:.8);
 if(z>=6)M.forEach((r,i)=>{if(!dot[i]||span[i]*z>14)return;c.beginPath();c.arc(r.x,r.y,dotR*px,0,7);c.fillStyle=color(i);c.fill();c.strokeStyle=S&&S.R[i].o===S.me?'#ece0b8':'#10140f';c.lineWidth=1.4*px;c.stroke()});
 // 移動先(選んだ所 pk は赤)。攻められる敵の地域 fo は、薄い赤で赤い枠。数が多いので、動かすたびに描かず下絵に入れる
 if(V.tg)for(const i of V.tg.keys()){const p=shape(i),foe=V.fo&&V.fo.has(i),on=V.pk&&V.pk.has(i);c.fillStyle=on?'#e2331dc0':foe?'#e2331d59':'#fff6';c.fill(p);if(!foe||on)st(p,'#fff',z>=6?2.4:1)}if(V.tg&&V.fo)for(const i of V.fo.keys())if(!V.pk||!V.pk.has(i))st(shape(i),'#ff8d78',z>=6?2:1);c.restore()}dirty=!!lite}
const sx=x=>turn(x-V.x)*V.z+W/2,sy=y=>(y-V.y)*V.z+H/2;
// 指で動かして下絵の端が見えたら、指を離す前でも描き直す
const bare=()=>P.size===1&&(Math.abs(turn(V.x-base.x))*V.z+W/2>base.w*V.z/base.z/2||Math.abs(V.y-base.y)*V.z+H/2>base.h*V.z/base.z/2);
const title=document.getElementById('title');
// 表紙を出しているあいだの空き時間に、地域の形を少しずつ作り、下絵を1回だけ描いておく。始めるを押したあとの最初の1枚を待たせないため
let warmI=0;const warm=()=>{if(title.hidden||warmI<0)return;const t=performance.now();while(warmI<M.length&&performance.now()-t<8)cells[0](warmI++);if(warmI<M.length)return setTimeout(warm,16);warmI=-1;if(W&&!base){drawBase();dirty=true}};
function draw(){raf=0;if(!W||!title.hidden)return; // 表紙に隠れているあいだは描かない
 if(!base||(dirty&&!moving)){scan();const s=look();if(base&&s&&s===base.sig&&near0())dirty=false;else drawBase(false,s)}else if(bare()||held){scan();drawBase(true)}held=false;cx.setTransform(dp,0,0,dp,0,0);cx.fillStyle='#1b2a2d';cx.fillRect(0,0,W,H);const k=V.z/base.z;cx.drawImage(off,W/2+turn(base.x-V.x)*V.z-base.w*k/2,H/2+(base.y-V.y)*V.z-base.h*k/2,base.w*k,base.h*k);
 const S=WU.S;if(!S)return;
 // 攻める相手につける、四隅のかぎ
 const cross=i=>{const x=sx(M[i].x),y=sy(M[i].y),b=box[i],w=Math.min(90,Math.max(26,(b[2]-b[0])*V.z/2+8)),h=Math.min(90,Math.max(26,(b[3]-b[1])*V.z/2+8)),l=11;for(const[c,k]of[['#0b141a',6],['#f0573f',3]]){cx.strokeStyle=c;cx.lineWidth=k;cx.lineCap='square';cx.lineJoin='miter';cx.beginPath();for(const u of[-1,1])for(const v of[-1,1]){cx.moveTo(x+u*w,y+v*(h-l));cx.lineTo(x+u*w,y+v*h);cx.lineTo(x+u*(w-l),y+v*h)}cx.stroke()}};
 const ring=(i,col,lw)=>{cx.save();cx.translate(W/2,H/2);cx.scale(V.z,V.z);cx.translate(turn(M[i].x-V.x)-M[i].x,-V.y);cx.strokeStyle=col;cx.lineWidth=lw*2/V.z;cx.stroke(shape(i));cx.restore()};
 const aim=V.sel>=0&&V.src&&!V.to&&S.R[V.sel].o!==S.me;if(V.sel>=0){ring(V.sel,'#0f1210',4);ring(V.sel,aim?'#f0573f':'#e6cb86',2.8);ring(V.sel,'#fff',.9);if(aim)cross(V.sel)}if(V.at&&V.at[2]>=0)ring(V.at[2],'#ffe59a',2.6); // V.at:選んだ船団の [x,y,行き先の地域。海の上なら-1]
  // 一括操作で選んだ地域(V.ms)。青く塗って白い線で囲む。画面の外は描かない
  if(V.ms&&V.ms.size){const inV=i=>{const b=box[i],x=sx(M[i].x),y=sy(M[i].y),w=(b[2]-b[0])*V.z,h=(b[3]-b[1])*V.z;return x+w>0&&x-w<W&&y+h>0&&y-h<H};for(const i of V.ms){if(!inV(i))continue;cx.save();cx.translate(W/2,H/2);cx.scale(V.z,V.z);cx.translate(turn(M[i].x-V.x)-M[i].x,-V.y);const q=shape(i);cx.fillStyle='#e6cb8688';cx.fill(q);cx.lineWidth=4.4/V.z;cx.strokeStyle='#0b1016';cx.stroke(q);cx.lineWidth=2/V.z;cx.strokeStyle='#fff';cx.stroke(q);cx.restore();if(dot[i]||span[i]*V.z<18){const x=sx(M[i].x),y=sy(M[i].y);cx.beginPath();cx.arc(x,y,6,0,7);cx.fillStyle='#c4a96f';cx.fill();cx.lineWidth=2;cx.strokeStyle='#fff';cx.stroke()}}}
 // 矢印。to:行き先が複数のとき。なければ、選んだ地域へ向かう
 const arrow=(x,y,u,v,col,lw=5)=>{const L=Math.hypot(u-x,v-y);if(L<16)return;const c=(u-x)/L,n=(v-y)/L,B=Math.min(26,L*.12),e=L-9,h=Math.min(20,L*.45),q=(d,w)=>{const k=d/L,m=4*k*(1-k)*B;return[x+c*d-n*(w-m),y+n*d+c*(w-m)]},up=[],lo=[];
  for(let j=0;j<=8;j++){const d=(e-h)*j/8,w=lw*(.35+.75*j/8);up.push(q(d,-w));lo.unshift(q(d,w))}cx.beginPath();[...up,q(e-h-4,-lw*2.5),q(e,0),q(e-h-4,lw*2.5),...lo].forEach((p,j)=>j?cx.lineTo(...p):cx.moveTo(...p));cx.closePath();cx.lineJoin='miter';cx.strokeStyle='#12150f';cx.lineWidth=3;cx.stroke();cx.fillStyle=col;cx.fill();cx.strokeStyle='#ece3cb99';cx.lineWidth=.8;cx.stroke()};
 if(V.src&&V.sel>=0)for(const[i,t]of V.src.flatMap(i=>(V.to||[V.sel]).map(t=>[i,t]))){const u=sx(M[t].x),v=sy(M[t].y),x=u+turn(M[i].x-M[t].x)*V.z,y=sy(M[i].y);arrow(x,y,u,v,V.to&&!WU.war(S.R[t].o,S.me)?'#7c9458':!(V.al&&V.al.has(i))&&(S.R[i].o===S.me||WU.troop(i,S.me).m)?'#c2412c':'#4f7f9c')}
 if(V.to&&V.nx){const[i,t]=V.nx,u=sx(M[t].x),v=sy(M[t].y);cx.save();arrow(u+turn(M[i].x-M[t].x)*V.z,sy(M[i].y),u,v,'#d3b263',4);cx.restore()} // 進軍:手前の地域から、着いたあとに攻める地域へ
 if(V.at){const u=sx(V.at[0]),v=sy(V.at[1]);for(const i of V.src||[])arrow(u+turn(M[i].x-V.at[0])*V.z,sy(M[i].y),u,v,'#c2412c',3)} // 迎撃:出す地域から船団へ
 // 海の上の部隊の矢印。V.sf から、選んだ海のマス(V.sp)か地域へ
 {const a=V.sf||V.sp&&V.sel>=0&&[M[V.sel].x,M[V.sel].y],L=V.sp?[V.sp]:V.sf?[...(V.pk||V.to||[])].map(ptOf):[];if(a)for(const[u,v]of L){const x=sx(u);arrow(x+turn(a[0]-u)*V.z,sy(a[1]),x,sy(v),V.sl?'#c2412c':'#7c9458',4)}}
 for(const o of S.jo)if(o.i!==V.sel)ring(o.i,'#e8b53c',2.2); // 共同作戦の目標
 const ae=armyOn()&&{sx,sy,turn,z:V.z,W,H,V,ring,fill:(i,col)=>{cx.save();cx.translate(W/2,H/2);cx.scale(V.z,V.z);cx.translate(turn(M[i].x-V.x)-M[i].x,-V.y);cx.fillStyle=col;cx.fill(shape(i));cx.restore()},arcs:V.z>=9?full:thin};if(ae)WU.amap.under(cx,ae);labels(S);if(ae)WU.amap.over(cx,ae);
  if(V.dp&&V.dp.length>1){for(const[c,w]of[['#0f1210',9],[V.dc||'#f2cf3f',5]]){cx.strokeStyle=c;cx.lineWidth=w;cx.lineCap=cx.lineJoin='round';cx.beginPath();V.dp.forEach((p,j)=>j?cx.lineTo(...p):cx.moveTo(...p));cx.stroke()}} // なぞっている線
  if(V.rb){const[a,b,c,d]=V.rb;cx.fillStyle='#e6cb8633';cx.fillRect(a,b,c-a,d-b);cx.strokeStyle='#fff';cx.lineWidth=2;cx.setLineDash([6,4]);cx.strokeRect(a,b,c-a,d-b);cx.setLineDash([])} // 範囲で選ぶ枠
 // キーで動かしているときの、真ん中の印
 if(V.cr){const[x,y]=V.cr;for(const[c,k]of[['#0b141a',5],['#fff',2]]){cx.strokeStyle=c;cx.lineWidth=k;cx.beginPath();for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){cx.moveTo(x+u*5,y+v*5);cx.lineTo(x+u*15,y+v*15)}cx.stroke()}}}
// 砦と建物と海外基地の小さな印。段階は下の点の数。基地の色は、置いた国に合わせる
const chipG={},chipP=k=>chipG[k]||(chipG[k]=new Path2D(WU.GLYPH[k]));
// 部隊の札の色 [地,文字,上の帯]。自国=生成り 味方=青 敵=赤 ほか=墨
const tone=(o,S)=>o===S.me?['#ece3cb','#1b1d18','#6d7d55']:WU.war(o,S.me)?['#9c2f20','#fff','#e08a76']:WU.friend(o,S.me)?['#31566b','#fff','#8db4cb']:['#2b2f2a','#ecebe3','#79806f'];
// 札の上の印。兵の数で変わる(II=大隊 III=連隊 X=旅団 XX=師団 XXX=軍団 XXXX=軍)
const ECH=[[4e4,'XXXX'],[2e4,'XXX'],[8e3,'XX'],[3e3,'X'],[1e3,'III'],[300,'II']],ech=m=>(ECH.find(e=>m>=e[0])||[0,''])[1];
function mark(x,y,t,col){const w=5.4,g=t[0]==='X'?6.6:3.6,x0=x-(t.length-1)*g/2;cx.beginPath();for(let j=0;j<t.length;j++){const u=x0+j*g;if(t[j]==='X'){cx.moveTo(u-w/2,y-2.7);cx.lineTo(u+w/2,y+2.7);cx.moveTo(u+w/2,y-2.7);cx.lineTo(u-w/2,y+2.7)}else{cx.moveTo(u,y-2.8);cx.lineTo(u,y+2.8)}}cx.lineCap='butt';cx.strokeStyle='#0f1210';cx.lineWidth=3.6;cx.stroke();cx.strokeStyle=col;cx.lineWidth=1.5;cx.stroke()}
// 角を落とした札
const plate=(x,t,w,h,bg,line,k=3)=>{cx.beginPath();cx.moveTo(x-w/2+k,t);cx.lineTo(x+w/2-k,t);cx.lineTo(x+w/2,t+k);cx.lineTo(x+w/2,t+h-k);cx.lineTo(x+w/2-k,t+h);cx.lineTo(x-w/2+k,t+h);cx.lineTo(x-w/2,t+h-k);cx.lineTo(x-w/2,t+k);cx.closePath();cx.fillStyle=bg;cx.fill();cx.strokeStyle=line;cx.lineWidth=1.2;cx.stroke()};
function chip(x,y,k,l,s,[bg,ink]){cx.fillStyle=bg;cx.strokeStyle='#0c0e0a';cx.lineWidth=1;cx.beginPath();cx.rect(x,y,s,s+3);cx.fill();cx.stroke();cx.fillStyle=ink;cx.save();cx.translate(x+1.5,y+1);cx.scale((s-3)/24,(s-3)/24);cx.fill(chipP(k),'evenodd');cx.restore();
 for(let j=0;j<l;j++)cx.fillRect(x+s/2-l*2+.5+j*4,y+s-.5,3,2)}
// 兵数の札を置いたあとに、空いている所へ置く。1列で入らなければ2列、それも無理なら、まとめて1つの印にする。at:札を置いた地域の [上端,下端]
function chips(S,hit,box,at){if(V.z<9)return;const s=V.z>=22?17:14,h=s+3,g=s+1,q=[];
 M.forEach((r,i)=>{const x=sx(r.x),y=sy(r.y);if(x<-30||y<40||x>W+30||y>H-40)return;const L=WU.built(i);if(L.length)q.push([(i===V.sel?1e4:0)+(S.R[i].o===S.me?1e3:0)+(S.N[S.R[i].o].cap===i?500:0)+M[i].v,i,x,y,L])});
 q.sort((a,b)=>b[0]-a[0]);
 for(const[,i,x,y,L]of q){const a=at.get(i),put=(L,n)=>{const w=n*g-1,H=Math.ceil(L.length/n)*(h+1)-1;for(const t of a?[a[1]+1,a[0]-H-1]:[y-H/2]){const b=[x-w/2-1,t-1,x+w/2+1,t+H+1];if(hit(b))continue;box.push(b);L.forEach(([k,l,o],j)=>chip(x-w/2+j%n*g,t+Math.floor(j/n)*(h+1),k,l,s,tone(o||S.R[i].o,S)));return true}return false};
  put(L,L.length)||L.length>2&&put(L,Math.ceil(L.length/2))||L.length>1&&put([L.find(c=>c[0]==='base')||['building',0]],1)}}
// 他国の領土にいる軍の札。持ち主の兵数の札の下に、国旗と兵数を国ごとに並べる
const flagI={},flagOf=n=>{let f=flagI[n];if(!f){f=flagI[n]=new Image();f.onload=()=>req();f.src=WU.FLAG[n]}return f};
function armies(S,hit,box,at){if(V.z<9)return;const by=new Map();for(const g of S.gs)if(g.m&&WU.seenG(S.me,g))by.set(g.i,[...(by.get(g.i)||[]),g]);
 for(const[i,L]of by){const x=sx(M[i].x),y=sy(M[i].y);if(x<-30||y<40||x>W+30||y>H-40)continue;const a=at.get(i);let t=a?a[1]+2:y-9;L.sort((a,b)=>(b.n===S.me)-(a.n===S.me)||b.m-a.m);
  for(const g of L){const s=WU.man(g.m);cx.font='600 12px Oswald,sans-serif';const w=cx.measureText(s).width+30,b=[x-w/2-2,t-1,x+w/2+2,t+18];if(hit(b))break;box.push(b);const[bg,ink]=tone(g.n,S);
   plate(x,t,w,17,bg,'#d3b263');const f=flagOf(g.n);if(f.complete&&f.naturalWidth)cx.drawImage(f,x-w/2+7,t+4,12,9);cx.strokeStyle='#0008';cx.lineWidth=.7;cx.strokeRect(x-w/2+7,t+4,12,9);cx.fillStyle=ink;cx.fillText(s,x+9,t+9.5);t+=19}
  if(a)at.set(i,[a[0],t])}}
let vis=[];
// 海の上の船団。いるマスの真ん中に、陸の部隊と同じ色の四角い札で、国旗と人数を出す。札はマスからはみ出さない
// 同じマスにいる部隊は、敵・自国・ほかの国(味方も)ごとに1つの札にまとめ、合計の人数を出す。国旗は人数の多い国から、入るだけ並べ、入らない国があれば + を付ける。押すと一覧が開く。行き先を選んでいるときは、ほかの国の札を出さない。marks:押せる札の [船団の一覧,x,y,幅の半分,高さの半分]
let marks=[];
function convoys(S,box){marks=[];const go=!!(V.tg||V.to||V.sp),g=gridNow(base.z),c=g*V.z,Q=new Map();
 for(const{f,at}of fl){if(!S.mv.includes(f))continue;const k=WU.war(f.n,S.me)?0:f.n===S.me?1:2;if(go&&k>1)continue;const X=Math.floor((turn(at[0])+180)/g)*g-180+g/2,Y=Math.floor((at[1]-TOP)/g)*g+TOP+g/2,x=sx(X),y=sy(Y);if(x<-c||y<40-c/2||x>W+c||y>H-40+c/2)continue;const q=X+','+Y;Q.has(q)||Q.set(q,{x,y,L:[[],[],[]]});Q.get(q).L[k].push(f)}
 cx.lineJoin='miter';for(const{x,y,L}of Q.values()){const R=L.filter(l=>l.length),H=(c-4)/R.length-1,up=R.length===1,e=Math.min(1,c/50),h=up?36*e:Math.min(20,H);R.forEach((l,j)=>{l.sort((a,b)=>b.m-a.m);const s=WU.man(l.reduce((a,f)=>a+f.m,0)),by={};for(const f of l)by[f.n]=(by[f.n]||0)+f.m;const N=Object.keys(by).sort((a,b)=>by[b]-by[a]),[bg,ink,band]=tone(N.find(n=>!WU.friend(n,S.me))||N[0],S),t=y+(j-(R.length-1)/2)*(h+1)-h/2,font=v=>{cx.font=`600 ${v}px Oswald,sans-serif`;return cx.measureText(s).width};
  // up:国旗を上、人数を下に置く。2つ以上の札が並ぶマスでは、横に1つだけ置く
  const fw=(up?18:14)*e,fh=fw*2/3,fit=up?Math.max(1,Math.min(4,Math.floor((c-14)/(fw+2)))):1,F=N.slice(0,fit),more=N.length>fit,fs=F.length*(fw+2)-2+(more?8*e:0),room=c-10-(up?0:fs+3);
  let z=Math.min(13*(up?e:1),h-5),w=font(z);if(w>room){z*=room/w;w=font(z)}const bw=Math.min(c-4,(up?Math.max(w,fs):w+fs+3)+10*e);
  cx.fillStyle=bg;cx.fillRect(x-bw/2,t,bw,h);cx.fillStyle=band;cx.fillRect(x-bw/2,t,bw,Math.min(3,h/6));cx.strokeStyle='#0f1210';cx.lineWidth=1;cx.strokeRect(x-bw/2,t,bw,h);cx.fillStyle=ink;
  const fx=x-(up?fs:w+fs+3)/2,fy=up?t+5*e:t+h/2+1-fh/2;cx.fillText(s,up?x:x+(fs+3)/2,up?t+h-9.5*e:t+h/2+1.5);
  F.forEach((n,i)=>{const g=flagOf(n),X=fx+i*(fw+2);if(g.complete&&g.naturalWidth)cx.drawImage(g,X,fy,fw,fh);cx.strokeStyle='#000a';cx.lineWidth=.7;cx.strokeRect(X,fy,fw,fh)});
  if(more){const X=fx+fs-3*e,Y=fy+fh/2;cx.strokeStyle=ink;cx.lineWidth=1.5;cx.beginPath();cx.moveTo(X-3*e,Y);cx.lineTo(X+3*e,Y);cx.moveTo(X,Y-3*e);cx.lineTo(X,Y+3*e);cx.stroke()}
  box.push([x-bw/2-2,t-1,x+bw/2+2,t+h+1]);marks.push([l,x,t+h/2,bw/2,h/2])})}}
// 押した所の船団。まとめた札なら、船団の一覧(配列)を返す
const fleetHit=(px,py)=>{let b=null,d=14;for(const[L,x,y,w,h]of marks){const q=Math.max(Math.abs(px-x)-w,0)+Math.max(Math.abs(py-y)-h,0)+Math.abs(py-y)/100;if(q<d){d=q;b=L.length>1?L:L[0]}}return b};
function labels(S){const gm=new Set();for(const n in S.G)if(n===S.me||WU.war(n,S.me))for(const g of S.G[n])if(g.at>=0&&WU.seen(S.me,g.at))gm.add(g.at);const box=V.ui.slice(),at=new Map();vis=[];const hit=(a)=>box.some(b=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]);cx.textAlign='center';cx.textBaseline='middle';convoys(S,box);const q=[],big=i=>V.z>=9&&(span[i]*V.z>30||V.z>90||(dot[i]&&V.z>=36));
 M.forEach((r,i)=>{const x=sx(r.x),y=sy(r.y);if(x<-30||y<40||x>W+30||y>H-40)return;const o=S.R[i].o,cap=S.N[o].cap===i;const p=(i===V.sel?1e4:0)+(cap?S.N[o].v+30:0)+(o===S.me?(cap?999:25):WU.war(o,S.me)?12:0)+M[i].v*2;if(big(i)||cap||i===V.sel)q.push([p,i,x,y,cap,o])});const LN=on('mn'),LR=on('mr'),LT=on('mt')||!!V.tg;
 q.sort((a,b)=>b[0]-a[0]);for(const[,i,x,y,cap,o]of q){const r=S.R[i],near=V.z>=9&&(big(i)||i===V.sel);if(!near){if(!LN)continue;const t=WU.nm(o);cx.font=`400 ${S.N[o].v>30?17:14}px "Zen Antique","Zen Kaku Gothic New",serif`;const w=cx.measureText(t).width/2+3,b=[x-w,y-10,x+w,y+10];if(hit(b))continue;box.push(b);at.set(i,[y-10,y+10]);cx.strokeStyle='#12150fb0';cx.lineWidth=4;cx.lineJoin='round';cx.strokeText(t,x,y);cx.fillStyle=o===S.me?'#f0d68c':'#f3efe1';cx.fillText(t,x,y);continue}
  const t=V.tg&&V.tg.has(i)?V.fo&&V.fo.has(i)&&!V.tg.get(i)?'攻撃':V.tg.get(i)+'ターン':WU.seen(S.me,i)?WU.man(r.m):'?';cx.font='600 13px Oswald,sans-serif';const w=cx.measureText(t).width/2+6,named=i===V.sel||LR&&span[i]*V.z>(cap?22:46),nw=named?Math.max(w,M[i].n.length*6.8):w,b=[x-nw-2,y-11,x+nw+2,y+(named?28:12)];if(!LT&&i!==V.sel&&!named||hit(b))continue;box.push(b);const[bg,ink,band]=tone(o,S);at.set(i,[gm.has(i)||cap||V.z>=22?y-18:y-11,b[3]]);
  if(LT||i===V.sel){cx.fillStyle='#0f121066';cx.fillRect(x-w+1.5,y-7,w*2+1,18);cx.fillStyle=bg;cx.fillRect(x-w,y-9,w*2,18);cx.fillStyle=band;cx.fillRect(x-w,y-9,w*2,3);cx.strokeStyle='#0f1210';cx.lineWidth=1;cx.strokeRect(x-w,y-9,w*2,18);cx.fillStyle=ink;cx.fillText(t,x,y+2);if(V.z>=22&&!gm.has(i)&&!cap&&!V.tg&&WU.seen(S.me,i)){const e=ech(r.m);if(e)mark(x,y-14,e,'#f3efe1')}}
  if(cap){cx.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,R=k%2?3:7;cx.lineTo(x-w+Math.cos(a)*R,y-9+Math.sin(a)*R)}cx.fillStyle='#d3b263';cx.fill();cx.strokeStyle='#0f1210';cx.lineWidth=1.2;cx.stroke()}
  if(gm.has(i)){cx.beginPath();cx.moveTo(x+w-6,y-16);cx.lineTo(x+w+6,y-16);cx.lineTo(x+w+6,y-7);cx.lineTo(x+w,y-2);cx.lineTo(x+w-6,y-7);cx.closePath();cx.fillStyle=o===S.me||S.G[S.me].some(g=>g.at===i)?'#d3b263':'#d9432c';cx.fill();cx.strokeStyle='#0c0e0a';cx.stroke()} // 将軍のいる地域
  if(named){cx.font='700 13px "Zen Kaku Gothic New",sans-serif';cx.strokeStyle='#12150fc0';cx.lineWidth=3.5;cx.strokeText(M[i].n,x,y+19);cx.fillStyle='#fff';cx.fillText(M[i].n,x,y+19)}}
 if(V.z>=9)for(const o of S.jo){const i=o.i,x=sx(M[i].x),y=sy(M[i].y),a=at.get(i);if(x<-30||y<40||x>W+30||y>H-40)continue;const s=`共同作戦 ${o.t%12+1}月`;cx.font='700 12px "Zen Kaku Gothic New",sans-serif';const w=cx.measureText(s).width+14,t=(a?a[0]:y)-20;box.push([x-w/2,t,x+w/2,t+18]);if(a)at.set(i,[t,a[1]]);plate(x,t,w,18,'#d3b263','#0f1210');cx.fillStyle='#1b1a12';cx.fillText(s,x,t+9.5)}
 if(V.z>=9)for(const w of WU.alarms())for(const i of w.at){const x=sx(M[i].x),y=sy(M[i].y),a=at.get(i);if(x<-30||y<40||x>W+30||y>H-40)continue;cx.font='700 13px "Zen Kaku Gothic New",sans-serif';const k=cx.measureText('集結').width+14,t=(a?a[0]:y)-20;box.push([x-k/2,t,x+k/2,t+18]);if(a)at.set(i,[t,a[1]]);plate(x,t,k,18,'#9c2f20','#ece3cb');cx.fillStyle='#fff';cx.fillText('集結',x,t+9.5)} // 国境に軍を集めている国
 if(V.z>=9)M.forEach((_,i)=>{if(!S.R[i].rb)return;const x=sx(M[i].x),y=sy(M[i].y),a=at.get(i);if(x<-30||y<40||x>W+30||y>H-40)return;cx.font='700 13px "Zen Kaku Gothic New",sans-serif';const k=cx.measureText('反乱').width+14,t=(a?a[0]:y)-20;box.push([x-k/2,t,x+k/2,t+18]);if(a)at.set(i,[t,a[1]]);plate(x,t,k,18,'#1b1d18','#d3b263');cx.fillStyle='#ecd58f';cx.fillText('反乱',x,t+9.5)}); // 反乱軍のいる地域
 armies(S,hit,box,at);chips(S,hit,box,at);ticks(hit)}
// 地図の縁の目盛り。経度は上、緯度は左。線は海のマス目と同じもの。V.fr:[左,上] 画面の部品を除いた地図の角
const LATI=y=>2.5*(Math.atan(Math.exp(-.8*y*Math.PI/180))-Math.PI/4)*180/Math.PI;
function ticks(hit){const g=gridNow(base.z),[l,t]=V.fr||[0,54],out=(s,x,y)=>{const w=cx.measureText(s).width/2+3;if(hit([x-w,y-7,x+w,y+7]))return;cx.strokeStyle='#12150fb0';cx.lineWidth=3;cx.strokeText(s,x,y);cx.fillStyle='#c9d1bf';cx.fillText(s,x,y)},n=v=>+Math.abs(v).toFixed(1);cx.font='500 12px Oswald,sans-serif';cx.lineJoin='round';let k=Math.ceil(64/(g*V.z));
 for(let a=Math.ceil(((-W/2)/V.z+V.x)/g/k)*g*k;(a-V.x)*V.z<W/2;a+=g*k){const x=(a-V.x)*V.z+W/2,v=turn(a);if(x>l+44&&x<W-12)out(n(v)+'°'+(v%180?v>0?'E':'W':''),x,t+11)}
 for(let a=Math.ceil(((t-H/2)/V.z+V.y)/g/k)*g*k;(a-V.y)*V.z<H/2;a+=g*k){const y=(a-V.y)*V.z+H/2,v=LATI(a);if(y>t+30&&y<H-70)out(n(v)+'°'+(n(v)?v>0?'N':'S':''),l+22,y)}}
const req=()=>{if(!raf)raf=requestAnimationFrame(draw)};
const refresh=()=>{if(WU.amap)WU.amap.clear();dirty=true;req()};
function lim(){V.z=Math.max(2.4,Math.min(260,V.z));V.x=turn(V.x);V.y=Math.max(-150,Math.min(62,V.y))}
function size(){const r=cv.getBoundingClientRect();dp=Math.min(2.5,G.devicePixelRatio||1);W=r.width;H=r.height;cv.width=W*dp;cv.height=H*dp;base=null;refresh()}
setTimeout(warm,250);
// 動きが止まったら、下絵をふつうの細かさで描き直す。指を置いているあいだは引っかかるので待ち、倍率が変わっていれば粗い下絵だけ作る
const settle=()=>{clearTimeout(idle);idle=setTimeout(()=>{if(P.size){if(base&&V.z!==base.z){held=true;req()}return settle()}moving=false;dirty=true;req()},110)};
let anim=0;function go(x,y,z,quick){cancelAnimationFrame(anim);z=z||V.z;const a={...V};x=a.x+turn(x-a.x);const t0=performance.now(),d=quick||calm()?0:300;moving=true;const f=t=>{const k=d?Math.min(1,(t-t0)/d):1,e=1-(1-k)**3;V.x=a.x+(x-a.x)*e;V.y=a.y+(y-a.y)*e;V.z=a.z*(z/a.z)**e;lim();req();if(k<1)anim=requestAnimationFrame(f);else settle()};f(performance.now())}
const inside=(p,x,y)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[d,e]=p[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)r=!r}return r};
// 地図の座標 x,y が入っている地域
const cellAt=(x,y)=>{for(let i=0;i<M.length;i++){const c=box[i];if(x<c[0]||x>c[2]||y<c[1]||y>c[3])continue;let k=false;for(const g of M[i].r)if(inside(ringPts(g,full),x,y))k=!k;if(k)return i}return-1};
function at(px,py,tol=22){const x=(px-W/2)/V.z+V.x,y=(py-H/2)/V.z+V.y;let b=-1,bd=(13/V.z)**2;if(V.z>=6){M.forEach((r,i)=>{if(!dot[i]||span[i]*V.z>26)return;const d=turn(r.x-x)**2+(r.y-y)**2;if(d<bd){bd=d;b=i}});if(b>=0)return b}
 const xs=[x,x-360,x+360].filter(x=>x>xl-15&&x<xr+15);
 for(const x of xs){const i=cellAt(x,y);if(i>=0)return i}
 bd=(tol/V.z)**2;for(const x of xs)M.forEach((r,i)=>{const c=box[i],u=Math.max(c[0]-x,0,x-c[2]),v=Math.max(c[1]-y,0,y-c[3]);if(u*u+v*v>=bd)return;for(const g of r.r)for(const q of ringPts(g,thin)){const d=(q[0]-x)**2+(q[1]-y)**2;if(d<bd){bd=d;b=i}}});return b}
// 押した所のまわりに集まっている、小さくて押しにくい地域。近い順
const near=(px,py,i)=>{if(V.z<5)return[];const d=j=>Math.hypot(sx(M[j].x)-px,sy(M[j].y)-py);return M.map((_,j)=>j).filter(j=>(j===i||span[j]*V.z<30||dot[j])&&Math.abs(M[j].y-V.y)*V.z<H&&d(j)<30).sort((a,b)=>d(a)-d(b)).slice(0,5)};
// 行き先を選んでいるとき、画面の px,py が海なら、その海の座標。マスの真ん中が海なら真ん中、陸にかかるマスなら押した所。陸のすぐそばは、地域を選んだとみなす
function sea(px,py){if(!V.tg||at(px,py,7)>=0)return null;const x=turn((px-W/2)/V.z+V.x),y=(py-H/2)/V.z+V.y,g=gridOf(V.z),c=[Math.floor((x+180)/g)*g-180+g/2,Math.floor((y-TOP)/g)*g+TOP+g/2];return WU.isOpen(...c)?c:WU.isOpen(x,y)?[x,y]:null}
// 指の通り道 L(画面の点の並び)が通った地域。順番のまま、続けて同じ地域は1つにする
const along=L=>{const o=[];let a=L[0];for(const b of L){const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(d/7));for(let k=1;k<=n;k++){const i=at(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,6);if(i>=0&&o[o.length-1]!==i)o.push(i)}a=b}return o};
const P=new Map();let st=null,tap=null;
// 長押し(WU.onHold)・ダブルタップ(WU.onDbl)・範囲の枠(WU.onRect)は ui.js が受け取る。使わない場面では false が返り、ふつうのタップになる
let hold=0,last=null,vel=null,rect=null;const spot=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]},unhold=()=>{clearTimeout(hold);hold=0};
const pressed=q=>!!WU.onHold&&WU.onHold(at(...q),fleetHit(...q),q);
cv.addEventListener('pointerdown',e=>{cancelAnimationFrame(anim);if(moving)settle();cv.setPointerCapture(e.pointerId);const q=spot(e);P.set(e.pointerId,q);unhold();tap=P.size===1?[e.clientX,e.clientY,e.timeStamp]:null;st=null;vel=null;
 if(V.ranging&&P.size===1)rect=q;else if(rect){rect=V.rb=null;req()}
 // なぞって線を引く(V.drawing)。2本目の指が触れたら、線をやめて地図の移動と拡大に切り替える
 if(V.drawing&&P.size===1)V.dp=[q];else if(V.dp){V.dp=null;req()}
 if(tap&&!rect&&!e.button&&on('lp'))hold=setTimeout(()=>{hold=0;if(tap&&P.size===1&&pressed(q))tap=null},WU.prefs?WU.prefs.get('lpt'):450)});
cv.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const n=spot(e),o=P.get(e.pointerId);if(tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])>9){tap=null;unhold();if(!rect&&!V.dp)P.set(e.pointerId,n)}else if(!tap)P.set(e.pointerId,n);if(tap)return;
 if(rect&&P.size===1){V.rb=[Math.min(rect[0],n[0]),Math.min(rect[1],n[1]),Math.max(rect[0],n[0]),Math.max(rect[1],n[1])];return req()}
 if(V.dp&&P.size===1){V.dp.push(n);return req()}
 moving=true;if(P.size===1){V.x-=(n[0]-o[0])/V.z;V.y-=(n[1]-o[1])/V.z;const t=performance.now();vel=vel&&t-vel.t<60?{x:vel.x*.6+(n[0]-o[0])/Math.max(4,t-vel.t)*.4,y:vel.y*.6+(n[1]-o[1])/Math.max(4,t-vel.t)*.4,t}:{x:0,y:0,t}}else{vel=null;const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(st){const wx=(st.m[0]-W/2)/V.z+V.x,wy=(st.m[1]-H/2)/V.z+V.y;V.z*=d/st.d;lim();V.x=wx-(m[0]-W/2)/V.z;V.y=wy-(m[1]-H/2)/V.z}st={d,m}}lim();req();settle()});
// 指を離したあとの、短い慣性。速さは指の最後の動きから決め、すぐに弱まる
const glide=v=>{let t0=performance.now();const f=t=>{const d=Math.min(40,t-t0),k=Math.exp(-d/110);t0=t;V.x-=v.x*d/V.z;V.y-=v.y*d/V.z;v.x*=k;v.y*=k;lim();req();if(Math.hypot(v.x,v.y)>.03){moving=true;anim=requestAnimationFrame(f)}else settle()};anim=requestAnimationFrame(f)};
const up=e=>{if(!P.delete(e.pointerId))return;st=null;unhold();const q=spot(e),ok=e.type==='pointerup';
 if(rect){const r=V.rb;rect=V.rb=null;req();if(r&&ok){tap=null;return WU.onRect&&WU.onRect(M.reduce((a,m,i)=>{const x=sx(m.x),y=sy(m.y);if(x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3])a.push(i);return a},[]))}}
 if(V.dp){const L=V.dp;V.dp=null;req();if(ok&&!tap&&L.length>1){vel=null;return WU.onTrace&&WU.onTrace(along(L))}}
 if(tap&&ok&&e.timeStamp-tap[2]<600){/* 画面を組む遅れに左右されないよう、指が離れた時刻で測る */const now=e.timeStamp;if(on('dt')&&last&&now-last.t<300&&Math.hypot(q[0]-last.q[0],q[1]-last.q[1])<26&&WU.onDbl&&WU.onDbl(last.i,q)){last=null;tap=null;return}
  const i=at(...q);last={t:now,q,i};WU.lastTap={t:now,x:e.clientX,y:e.clientY,i};WU.onTap&&WU.onTap(i,fleetHit(...q),sea(...q),q)}
 else if(ok&&!tap&&!P.size&&vel&&on('inr')&&!calm()&&performance.now()-vel.t<50&&Math.hypot(vel.x,vel.y)>.25){const c=Math.min(1,2.2/Math.hypot(vel.x,vel.y));glide({x:vel.x*c,y:vel.y*c})}
 vel=null;tap=null};
// 右クリックは長押しと同じ。指の長押しでブラウザが出すメニューは止める
cv.addEventListener('contextmenu',e=>{e.preventDefault();if(e.pointerType!=='touch'&&!P.size&&e.button===2)pressed(spot(e))});
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
// 指を離したあとにブラウザが送る click を止める。止めないと、開いたばかりの画面の、同じ所にあるボタンまで押される
cv.addEventListener('touchend',e=>{e.preventDefault();const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA)$/.test(a.tagName))a.blur()},{passive:false});
cv.addEventListener('wheel',e=>{e.preventDefault();moving=true;V.z*=Math.exp(-e.deltaY*.0015);lim();req();settle()},{passive:false});
const ro=new ResizeObserver(size);ro.observe(cv);document.fonts&&document.fonts.ready.then(req);
const fit=i=>{if(dot[i])return 42;const L=WU.M[i].a,m=L.length?L.reduce((t,j)=>t+Math.min(span[j],8),0)/L.length:0;return Math.max(7,Math.min(90,62/Math.max(span[i],m*.8,.5)))};
// 新聞や領土の取り合いにのせる地図。画面の位置を地図の座標に直す関数を返す。o:{b:[左,上,右,下] 写す範囲,ids:範囲を決める地域(b がないとき),ink:i=>塗り('#...' か 'hatch' か 'dots'),lab:[[国,x,y]],mk:[印をつける地域],pin:印の文字(なければ番号),v:{x,y,z} 中心と倍率を直接決める,tag:[名前を書く地域]}
const idBox=L=>L.reduce((a,i)=>{const e=box[i][2]-box[i][0]>60?[M[i].x-5,M[i].y-5,M[i].x+5,M[i].y+5]:box[i];return[Math.min(a[0],e[0]),Math.min(a[1],e[1]),Math.max(a[2],e[2]),Math.max(a[3],e[3])]},[1e9,1e9,-1e9,-1e9]),idZoom=(b,w,h)=>Math.min(38,w/(b[2]-b[0])*.86,h/(b[3]-b[1])*.86);
function print(c,o){const d=Math.min(3,G.devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight,x=c.getContext('2d');c.width=w*d;c.height=h*d;
 const b=o.b||(o.v?null:idBox(o.ids));
 const z=o.v?o.v.z:o.b?Math.min(w/(b[2]-b[0]),h/(b[3]-b[1])):idZoom(b,w,h),X=o.v?o.v.x:(b[0]+b[2])/2,Y=o.v?o.v.y:(b[1]+b[3])/2,px=1/z,vw=w/2/z,vh=h/2/z,inv=b=>b[0]<X+vw&&b[2]>X-vw&&b[1]<Y+vh&&b[3]>Y-vh;
 const tile=f=>{const t=document.createElement('canvas');t.width=t.height=6*d;const k=t.getContext('2d');k.scale(d,d);k.fillStyle='#fbfaf5';k.fillRect(0,0,6,6);k.fillStyle=k.strokeStyle='#1c1b18';f(k);const p=x.createPattern(t,'repeat');p.setTransform(new DOMMatrix().scale(1/d/z));return p};
 const P={hatch:tile(k=>{k.lineWidth=1.5;k.beginPath();for(const s of[-6,0,6]){k.moveTo(s-1,7);k.lineTo(s+7,-1)}k.stroke()}),dots:tile(k=>{for(const[a,b]of[[1.5,1.5],[4.5,4.5]]){k.beginPath();k.arc(a,b,.85,0,7);k.fill()}})};
 x.setTransform(d,0,0,d,0,0);x.fillStyle='#d5d2c7';x.fillRect(0,0,w,h);x.strokeStyle='#c4c0b3';x.lineWidth=1;x.beginPath();for(let y=3.5;y<h;y+=5){x.moveTo(0,y);x.lineTo(w,y)}x.stroke();
 x.translate(w/2,h/2);x.scale(z,z);x.translate(-X,-Y);x.lineJoin='round';const cell=cells[z>=9?1:0],A=z>=9?full:thin,own=i=>WU.S.R[i].o,coast=new Path2D(),nat=new Path2D(),inner=new Path2D(),put=(q,p)=>{q.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)q.lineTo(p[i][0],p[i][1])};
 M.forEach((r,i)=>{if(!inv(box[i]))return;const k=o.ink(i);x.fillStyle=P[k]||k;x.fill(cell(i))});
 D.arcs.forEach(([a,b],k)=>{if(inv(abox[k]))put(b<0?coast:own(a)===own(b)?inner:nat,A[k])});
 const st=(p,k,l)=>{x.strokeStyle=k;x.lineWidth=l*px;x.stroke(p)};if(z>=6)st(inner,'#0003',.6);st(nat,'#1c1b18',z>=6?1.8:.8);st(coast,'#1c1b18',z>=6?1.1:.5);
 x.setTransform(d,0,0,d,0,0);const at=(a,b)=>[(a-X)*z+w/2,(b-Y)*z+h/2];
 x.textAlign='center';x.textBaseline='middle';const pin=[];(o.mk||[]).forEach((i,k)=>{let[a,b]=at(M[i].x,M[i].y);a=Math.max(11,Math.min(w-11,a));b=Math.max(11,Math.min(h-11,b));for(let j=0;j<8&&pin.some(q=>Math.hypot(q[0]-a,q[1]-b)<19);j++){a+=9*Math.cos(j*2.4+k);b+=9*Math.sin(j*2.4+k)}pin.push([a,b]);x.beginPath();x.arc(a,b,9,0,7);x.fillStyle='#b22d1c';x.fill();x.strokeStyle='#fbfaf5';x.lineWidth=1.5;x.stroke();x.fillStyle='#fff';x.font='700 13px Oswald,"Zen Kaku Gothic New",sans-serif';x.fillText(o.pin??k+1,a,b+.5)});
 x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';const done=pin.map(([a,b])=>[a,b,9]);
 for(const[t,L]of o.lab||[]){let a=0,b=0,k=0;for(const i of L){const[u,v]=at(M[i].x,M[i].y);if(u>8&&u<w-8&&v>8&&v<h-8){a+=u;b+=v;k++}}if(!k)continue;x.font='700 14px "Zen Kaku Gothic New",sans-serif';const tw=x.measureText(t).width/2+5;if(tw*2>w-8)continue;a=Math.max(tw+3,Math.min(w-tw-3,a/k));b=Math.max(13,Math.min(h-13,b/k));// 印やほかの名前と重ならない所を、近い順にさがす
  let best=null;for(let u=-4;u<=4;u++)for(let v=-6;v<=6;v++){const X=Math.max(tw+3,Math.min(w-tw-3,a+u*18)),Y=Math.max(13,Math.min(h-13,b+v*14)),hit=done.reduce((n,q)=>n+(Math.abs(q[0]-X)<q[2]+tw+1&&Math.abs(q[1]-Y)<(q[2]===9?21:22)?1:0),0),z=hit*1e4+Math.hypot(X-a,Y-b);if(!best||z<best[0])best=[z,X,Y]}[,a,b]=best;
  done.push([a,b,tw]);x.fillStyle='#fbfaf5';x.fillRect(a-tw,b-10,tw*2,20);x.strokeStyle='#1c1b18';x.lineWidth=1;x.strokeRect(a-tw,b-10,tw*2,20);x.fillStyle='#1c1b18';x.fillText(t,a,b+1)}
 // 地域の名前。ほかの文字や印と重なる所には書かない
 if(o.tag){x.font='700 13px "Zen Kaku Gothic New",sans-serif';x.lineWidth=3.5;x.strokeStyle='#fbfaf5';x.fillStyle='#1c1b18';for(const i of o.tag){let[a,b]=at(M[i].x,M[i].y);const tw=x.measureText(M[i].n).width/2;if((o.mk||[]).includes(i))b+=19;if(a<tw+2||a>w-tw-2||b<9||b>h-9||done.some(q=>Math.abs(q[0]-a)<q[2]+tw+3&&Math.abs(q[1]-b)<(q[2]===9?16:15)))continue;done.push([a,b,tw]);x.strokeText(M[i].n,a,b);x.fillText(M[i].n,a,b)}}
 return(u,v)=>[(u-w/2)/z+X,(v-h/2)/z+Y]}
// 画面(ポップアップ)の中で、拡大・移動して地域を選べる地図。o:{ids:はじめに写す地域,can:Set 選べる地域,v:前の位置,paint:()=>print に渡す塗りと印,on:(i,ok)=>地域を押したとき(ok:選べる)}
// 指1本で動かし、2本で拡大。ホイールとボタン(zoom)でも拡大できる。返す v は今の位置
function pickMap(c,o){const b=idBox(o.ids),size=()=>[c.clientWidth||300,c.clientHeight||210],F=()=>{const[w,h]=size();return{x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,z:idZoom(b,w,h)}},v=o.v||F(),Q=new Map();let two=null,tp=null,rq=0;
 const top=()=>Math.max(60,F().z*6),draw=()=>{rq=0;if(!c.isConnected)return ro.disconnect();const f=F();v.z=Math.max(f.z*.8,Math.min(top(),v.z));v.x=Math.max(b[0],Math.min(b[2],v.x));v.y=Math.max(b[1],Math.min(b[3],v.y));const k=o.paint();print(c,{...k,v,tag:v.z>f.z*1.25||o.can.size<9?[...new Set([...(k.mk||[]),...o.can])]:k.mk})},req=()=>{if(!rq)rq=requestAnimationFrame(draw)};
 const ro=new ResizeObserver(req);ro.observe(c);const pos=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]},wld=([a,d])=>{const[w,h]=size();return[(a-w/2)/v.z+v.x,(d-h/2)/v.z+v.y]};
 const zoomAt=(p,k)=>{const q=wld(p),[w,h]=size();v.z=Math.max(F().z*.8,Math.min(top(),v.z*k));v.x=q[0]-(p[0]-w/2)/v.z;v.y=q[1]-(p[1]-h/2)/v.z;req()};
 // 押した所の地域。海なら、すぐ近くの選べる地域を探す。選べない地域の上では、押しにくいほど小さい地域だけを探す
 const hit=p=>{const[x,y]=wld(p),i=cellAt(x,y);if(o.can.has(i))return i;let n=-1,d=(20/v.z)**2;for(const j of o.can){const e=box[j];if(i>=0&&Math.max(e[2]-e[0],e[3]-e[1])*v.z>24)continue;const k=Math.min((M[j].x-x)**2+(M[j].y-y)**2,Math.max(e[0]-x,0,x-e[2])**2+Math.max(e[1]-y,0,y-e[3])**2+((e[2]-e[0])*v.z>30?1e9:0));if(k<d){d=k;n=j}}return n>=0?n:i};
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);Q.set(e.pointerId,pos(e));tp=Q.size===1?[...pos(e),performance.now()]:null;two=null};
 c.onpointermove=e=>{const p=Q.get(e.pointerId);if(!p)return;const n=pos(e);if(tp&&Math.hypot(n[0]-tp[0],n[1]-tp[1])<=9)return;Q.set(e.pointerId,n);tp=null;if(Q.size===1){v.x-=(n[0]-p[0])/v.z;v.y-=(n[1]-p[1])/v.z;return req()}
  const[a,g]=[...Q.values()],d=Math.max(1,Math.hypot(a[0]-g[0],a[1]-g[1])),m=[(a[0]+g[0])/2,(a[1]+g[1])/2];if(two){v.x-=(m[0]-two.m[0])/v.z;v.y-=(m[1]-two.m[1])/v.z;zoomAt(m,d/two.d)}two={d,m}};
 c.onpointerup=e=>{if(!Q.delete(e.pointerId))return;two=null;if(tp&&performance.now()-tp[2]<600){const i=hit(pos(e));if(i>=0)o.on(i,o.can.has(i))}tp=null};c.onpointercancel=e=>{Q.delete(e.pointerId);two=tp=null};
 c.onwheel=e=>{e.preventDefault();zoomAt(pos(e),Math.exp(-e.deltaY*.0015))};
 draw();return{v,draw:req,zoom:k=>{if(!k){Object.assign(v,F());return req()}const[w,h]=size();zoomAt([w/2,h/2],k)},toScreen:i=>{const[w,h]=size();return[(M[i].x-v.x)*v.z+w/2,(M[i].y-v.y)*v.z+h/2]}}}
WU.map={print,pickMap,legend,V,MODES,BCOL,SCOL,fit,refresh,req,go,focus:(i,z)=>go(M[i].x,M[i].y,z||Math.max(V.z,fit(i))),at,near,sea,toScreen:i=>[sx(M[i].x),sy(M[i].y)]};
})(globalThis);
