// 作戦図。方面軍の担当地域・前線・攻撃線・防衛線・部隊の動き・危ない所を、地図の上に重ねる。下の地図と指の操作は mapview.js のまま
// 色だけでなく形でも見分ける:前線=黄の太線 攻撃線=赤の太い矢印(計画は破線) 防衛線=青の囲み 後退線=橙の破線の囲み 増援=緑の矢印 移動=水色の矢印
// 描くものの下調べ(model)は、月か計画が変わったときだけ作り直す。指で動かしているあいだは使い回す
(function(G){'use strict';const WU=G.WU,U=WU.army,M=WU.M,ARC=WU.MAP.arcs,S=()=>WU.S;
const COL={front:'#f2cf3f',war:'#f2cf3f',go:'#d8361f',def:'#4f93d8',fall:'#ec8a34',aid:'#58b368',mv:'#7cc6e6',ret:'#ec8a34',bad:'#e0402e',plain:'#c9c1a4'},F='"Zen Kaku Gothic New",sans-serif';let mdl=null,hits=[];
const clear=()=>{if(mdl&&(mdl.s!==S()||mdl.v!==U.ver||mdl.t!==S().t))mdl=null};
const mid=L=>{const x=L.reduce((t,i)=>t+M[i].x,0)/L.length,y=L.reduce((t,i)=>t+M[i].y,0)/L.length;return L.reduce((p,i)=>(M[i].x-x)**2+(M[i].y-y)**2<(M[p].x-x)**2+(M[p].y-y)**2?i:p)};
// 地域の集まり R の、外側の境目の線。海岸は除く
const edge=(R,out)=>{const on=new Set(R),L=[];ARC.forEach(([a,b],k)=>{if(b<0)return;const x=on.has(a),y=on.has(b);if(x!==y&&(!out||out(x?b:a)))L.push([k,x?a:b])});return L};
function model(){const s=S(),n=s.me;if(mdl)return mdl;const A=[],by=new Map();if(U.am())for(const a of U.list(n)){const R=U.regsOf(a);if(!R.length)continue;const v=U.look(a),q={a,R,v,c:mid(R),m:v.m,fr:[],ln:[],df:[],bad:v.short.filter(z=>z.hard).slice(0,8).map(z=>z.i),low:v.short.filter(z=>!z.hard).slice(0,8).map(z=>z.i)};by.set(a.id,q);
  for(const f of a.fr){if(!f.R.length)continue;const O=new Set(f.o);q.fr.push({f,E:edge(f.R,j=>O.has(s.R[j].o)),c:mid(f.R),war:f.o.some(o=>WU.war(n,o))})}
  for(const l of a.ln){const x=v.ln.get(l.id),g=U.left(a,l),p=x&&x.r.p||[];if(l.s==='win')continue;q.ln.push({l,p,g:g.length>12?g.slice(0,12):g,end:p[p.length-1]??g[0]??-1,pg:x?x.pg:0,no:x&&x.r.no})}
  for(const d of a.df){const R=d.R.filter(i=>U.mine(a,i));if(R.length)q.df.push({d,E:edge(R),c:mid(R),fall:d.k==='fall'})}A.push(q)}
 const mv=s.mv.filter(f=>f.n===n&&f.i>=0&&f.j>=0&&f.m>=100).sort((a,b)=>b.m-a.m).slice(0,60);return mdl={s,t:s.t,v:U.ver,A,by,mv}}
// 地域の色。担当地域は、方面軍の色を薄く重ねる。V.dim:選んだ方面軍のほかを、さらに薄くする
function color(i,mix){const s=S(),r=s.R[i],o=r.o;if(o!==s.me)return WU.war(o,s.me)?'#96655a':WU.prepOf(s.me,o)?'#93795c':WU.friend(o,s.me)?'#5d7684':'#8f8b76';const a=r.th&&U.get(r.th),V=WU.map.V;if(!a)return COL.plain;return mix(WU.ACOLOR[a.c],COL.plain,V.dim&&V.am&&V.am!==a.id?.78:.42)}
const legend=()=>[['前線',COL.front],['攻撃線',COL.go],['防衛線',COL.def],['後退線',COL.fall],['増援',COL.aid],['移動',COL.mv],['危険',COL.bad]];
const sym=(cx,x,y,t,bg,r=9,ink='#0f1210')=>{cx.beginPath();cx.arc(x,y,r,0,7);cx.fillStyle=bg;cx.fill();cx.strokeStyle='#0f1210';cx.lineWidth=1.5;cx.stroke();cx.fillStyle=ink;cx.font=`700 ${Math.round(r*1.3)}px ${F}`;cx.textAlign='center';cx.textBaseline='middle';cx.fillText(t,x,y+.5)};
const tri=(cx,x,y)=>{cx.beginPath();cx.moveTo(x,y-10);cx.lineTo(x+10,y+7);cx.lineTo(x-10,y+7);cx.closePath();cx.fillStyle=COL.bad;cx.fill();cx.strokeStyle='#fff';cx.lineWidth=1.6;cx.stroke();cx.fillStyle='#fff';cx.font='700 13px Oswald,sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText('!',x,y+1.5)};
// 画面の点の並びを、なめらかな矢印で結ぶ。pts:[[x,y]]
function arrow(cx,pts,col,w,dash=[]){const P=pts.filter((p,k)=>!k||Math.hypot(p[0]-pts[k-1][0],p[1]-pts[k-1][1])>3);if(P.length<2)return;const e=P[P.length-1],q=P[P.length-2],L=Math.hypot(e[0]-q[0],e[1]-q[1]),h=w*2.1+5,a=Math.atan2(e[1]-q[1],e[0]-q[0]),k=Math.min(h*.7,L*.8),z=[e[0]-Math.cos(a)*k,e[1]-Math.sin(a)*k];cx.save();cx.lineJoin='round';
 const path=()=>{cx.beginPath();cx.moveTo(...P[0]);for(let j=1;j<P.length-1;j++)cx.quadraticCurveTo(...P[j],(P[j][0]+(j===P.length-2?z[0]:P[j+1][0]))/2,(P[j][1]+(j===P.length-2?z[1]:P[j+1][1]))/2);cx.lineTo(...z)};
 const head=(c,o)=>{cx.save();cx.translate(...e);cx.rotate(a);cx.beginPath();cx.moveTo(o,0);cx.lineTo(-h-o*.6,-h*.66-o);cx.lineTo(-h-o*.6,h*.66+o);cx.closePath();cx.fillStyle=c;cx.fill();cx.restore()};
 cx.lineCap='butt';cx.strokeStyle='#0f1210d0';cx.lineWidth=w+3.5;cx.setLineDash(dash);path();cx.stroke();cx.setLineDash([]);head('#0f1210',2.5);cx.strokeStyle=col;cx.lineWidth=w;cx.setLineDash(dash);path();cx.stroke();cx.setLineDash([]);head(col,0);cx.restore()}
// 地域を順に結ぶ点。経度180度をまたいでも、つながって見えるようにする
const trail=(e,L)=>{let x=e.sx(M[L[0]].x),p=M[L[0]].x;return L.map(i=>{x+=e.turn(M[i].x-p)*e.z;p=M[i].x;return[x,e.sy(M[i].y)]})};
function lines(cx,e,E,col,w,dash){if(!E.length)return;const draw=(c,lw,d)=>{cx.strokeStyle=c;cx.lineWidth=lw;cx.lineJoin=cx.lineCap='round';cx.setLineDash(d);cx.beginPath();for(const[k,a]of E){const X=e.sx(M[a].x),Y=e.sy(M[a].y);if(X<-400||X>e.W+400||Y<-400||Y>e.H+400)continue;e.arcs[k].forEach((p,j)=>{const x=X+e.turn(p[0]-M[a].x)*e.z,y=e.sy(p[1]);j?cx.lineTo(x,y):cx.moveTo(x,y)})}cx.stroke();cx.setLineDash([])};draw('#0f1210c0',w+3,[]);draw(col,w,dash||[])}
const flag=(cx,x,y,col)=>{cx.save();cx.translate(x,y);cx.strokeStyle='#0f1210';cx.lineWidth=4.5;cx.lineCap='round';cx.beginPath();cx.moveTo(0,0);cx.lineTo(0,-24);cx.stroke();cx.strokeStyle='#fff';cx.lineWidth=2;cx.stroke();cx.beginPath();cx.moveTo(1,-24);cx.lineTo(18,-18);cx.lineTo(1,-12);cx.closePath();cx.fillStyle=col;cx.fill();cx.strokeStyle='#0f1210';cx.lineWidth=1.5;cx.stroke();cx.restore()};
const on=k=>!WU.prefs||WU.prefs.on(k),out=(e,x,y,m=60)=>x<-m||y<-m||x>e.W+m||y>e.H+m;
// 札の下に描くもの。e:mapview.js が渡す道具 {sx,sy,z,W,H,turn,ring,fill,V,arcs}
function under(cx,e){const m=model(),V=e.V,sel=V.am,ed=WU.amed&&WU.amed.view();hits=[];const faint=q=>sel&&q.a.id!==sel?(V.dim?.22:.6):1;
 if(ed){for(const i of ed.cand||[])e.fill(i,'#ffffff2e');for(const i of ed.on||[]){e.fill(i,ed.col+'a0');e.ring(i,'#0f1210',3);e.ring(i,'#fff',1.4)}}
 for(const q of m.A){cx.globalAlpha=faint(q);const me=q.a.id===sel;if(e.z>=4||me)for(const x of q.df)lines(cx,e,x.E,x.fall?COL.fall:COL.def,me?4:3,x.fall?[9,7]:[]);
  for(const x of q.fr){lines(cx,e,x.E,COL.front,(me?6:4.5)*(e.z<5?.7:1),x.war?[]:[3,8]);if(!x.E.length)for(const i of x.f.R)e.ring(i,COL.front,2.4)}}
 if(on('mv'))for(const f of m.mv){if(e.z<5)break;const P=trail(e,[f.i,f.j]);if(P.every(p=>out(e,...p)))continue;cx.globalAlpha=.9;const k=f.ak==='go'||f.ak==='aid'?'aid':f.ak==='ret'?'ret':'mv',[a,b]=P,L=Math.hypot(b[0]-a[0],b[1]-a[1]),c=[(a[0]+b[0])/2+(b[1]-a[1])*.12,(a[1]+b[1])/2-(b[0]-a[0])*.12];if(L>18)arrow(cx,[a,c,b],COL[k],k==='mv'?2.5:3.5,k==='ret'?[6,4]:[])}
 for(const q of m.A){cx.globalAlpha=faint(q);for(const x of q.ln)if(x.p.length>1&&!(ed&&ed.l===x.l.id)){const live=x.l.go&&!x.l.ps,main=x.l.k==='main'||x.l.k==='ring';arrow(cx,trail(e,x.p),COL.go,(main?8:5.5)*(e.z<5?.6:1),live&&x.l.on?[]:[12,8])}}cx.globalAlpha=1;
 if(ed){if(ed.path&&ed.path.length>1)arrow(cx,trail(e,ed.path),COL.go,8,ed.go?[]:[12,8]);if(ed.line&&ed.line.length)lines(cx,e,ed.line,ed.lc||COL.front,7)}}
// 札の上に描くもの。方面軍の名札、攻撃線の旗と進み具合、危ない所の印
function over(cx,e){const m=model(),V=e.V,sel=V.am,big=e.z>=7,ed=WU.amed&&WU.amed.view(),box=[],hit=(x,y,w,h)=>box.some(b=>Math.abs(b[0]-x)<b[2]+w&&Math.abs(b[1]-y)<b[3]+h);const tap=(x,y,w,h,k,a,id)=>hits.push([x,y,Math.max(w,22),Math.max(h,22),{k,a,id}]);
 for(const q of m.A){const a=q.a;if(sel&&sel!==a.id&&V.dim)continue;
  for(const x of q.ln){if(x.end<0)continue;const X=e.sx(M[x.end].x),Y=e.sy(M[x.end].y);if(out(e,X,Y))continue;if(big)for(const i of x.g)if(i!==x.end)e.ring(i,COL.go,2);flag(cx,X+(big?16:0),Y-(big?12:0),COL.go);box.push([X+(big?24:8),Y-22,14,14]);tap(X+(big?24:8),Y-(big?28:14),20,20,'l',a.id,x.l.id);
   if(big&&x.p.length>1){const P=trail(e,x.p),h=P[Math.floor(P.length/2)],g=P.length===2?[(P[0][0]+P[1][0])/2,(P[0][1]+P[1][1])/2]:h,t=x.l.ps?'停止':!x.l.go?'計画':x.l.s==='mass'?'集結':x.l.s==='fix'?'立直':x.pg+'%';if(!out(e,...g)){cx.font=`700 13px ${F}`;const w=cx.measureText(t).width/2+7;cx.fillStyle='#0f1210';cx.fillRect(g[0]-w-1,g[1]-11,w*2+2,22);cx.fillStyle=x.l.go&&!x.l.ps?COL.go:'#5c5f52';cx.fillRect(g[0]-w,g[1]-10,w*2,20);cx.fillStyle='#fff';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(t,g[0],g[1]+.5);tap(g[0],g[1],w,11,'l',a.id,x.l.id);box.push([g[0],g[1],w,11])}}}
  if(big)for(const x of q.fr){const X=e.sx(M[x.c].x),Y=e.sy(M[x.c].y)+26;if(out(e,X,Y)||hit(X,Y,10,10))continue;sym(cx,X,Y,x.f.enc?'囲':x.war?'前':'境',x.f.enc?'#f0a08c':COL.front);tap(X,Y,11,11,'f',a.id,x.f.id);box.push([X,Y,10,10])}
  if(big&&(!sel||sel===a.id))for(const x of q.df){const X=e.sx(M[x.c].x)+20,Y=e.sy(M[x.c].y)+26;if(out(e,X,Y)||hit(X,Y,10,10))continue;sym(cx,X,Y,x.fall?'退':'守',x.fall?COL.fall:'#9cc4ee');tap(X,Y,11,11,'d',a.id,x.d.id);box.push([X,Y,10,10])}
  if(big&&(!sel||sel===a.id))for(const i of q.v.rs.at){if(q.v.rs.have<100)break;const X=e.sx(M[i].x)-22,Y=e.sy(M[i].y)+26;if(out(e,X,Y)||hit(X,Y,10,10))continue;sym(cx,X,Y,'予','#dfe6c8');box.push([X,Y,10,10])}
  for(const i of q.bad){const X=e.sx(M[i].x)+(big?30:0),Y=e.sy(M[i].y)-(big?14:0);if(!out(e,X,Y,0))tri(cx,X,Y)}if(big)for(const i of q.low){const X=e.sx(M[i].x)+30,Y=e.sy(M[i].y)-12;if(!out(e,X,Y,0))sym(cx,X,Y,'少','#f2d98a')}}
 if(on('ma')&&!ed)for(const q of m.A.slice().sort((p,z)=>(z.a.id===sel)-(p.a.id===sel)||z.m-p.m)){const a=q.a,X=e.sx(M[q.c].x),me=a.id===sel;let Y=e.sy(M[q.c].y)-(big?40:0);if(out(e,X,Y,10))continue;const g=U.gen(a.n,a.ld),sub=big?`${WU.man(q.m)}人・${g?WU.gname(g):'司令官不在'}`:'';cx.font=`900 14px ${F}`;let w=cx.measureText(a.nm).width;if(sub){cx.font=`500 12px ${F}`;w=Math.max(w,cx.measureText(sub).width)}w=w/2+12;const h=big?19:12;let ok=0;for(const d of[0,-44,44,-80])if(!hit(X,Y+d,w,h)){Y+=d;ok=1;break}if(!ok)continue;
  if(me){cx.fillStyle='#fff';cx.fillRect(X-w-3,Y-h-3,w*2+6,h*2+6)}cx.fillStyle='#0f1210';cx.fillRect(X-w-1,Y-h-1,w*2+2,h*2+2);cx.fillStyle='#ece3cb';cx.fillRect(X-w,Y-h,w*2,h*2);cx.fillStyle=WU.ACOLOR[a.c];cx.fillRect(X-w,Y-h,7,h*2);cx.fillStyle='#1b1d18';cx.textAlign='center';cx.textBaseline='middle';cx.font=`900 14px ${F}`;cx.fillText(a.nm,X+3,Y-(sub?7:-.5));if(sub){cx.font=`500 12px ${F}`;cx.fillText(sub,X+3,Y+9)}if(U.paused(a))sym(cx,X+w,Y-h,'止','#e6cb86');box.push([X,Y,w,h]);tap(X,Y,w,h,'a',a.id)}
 if(ed){for(const[i,t]of ed.mark||[]){const X=e.sx(M[i].x),Y=e.sy(M[i].y);if(!out(e,X,Y))sym(cx,X,Y,t,'#fff',11)}if(ed.goal)for(const i of ed.goal)flag(cx,e.sx(M[i].x),e.sy(M[i].y),COL.go)}}
// 押した所にある印。線の印を、方面軍の名札より先に見る
const hit=([x,y])=>{const L=hits.filter(h=>Math.abs(h[0]-x)<=h[2]&&Math.abs(h[1]-y)<=h[3]).sort((a,b)=>Math.hypot(a[0]-x,a[1]-y)-Math.hypot(b[0]-x,b[1]-y));return L.length?L[0][4]:null};
WU.amap={clear,color,legend,under,over,hit,model,edge};
})(globalThis);
