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
const V={x:10,y:-40,z:3,mode:0,sel:-1,tg:null,src:null,ready:false};let W=0,H=0,dp=1,base=null,dirty=true,raf=0,idle=0,moving=false;
const MODES=['国別','友好','人口','視界'];
const mix=(a,b,t)=>{const h=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),p=h(a),q=h(b);return`rgb(${p.map((v,i)=>Math.round(v+(q[i]-v)*t))})`};
function color(i){const S=WU.S,r=S?S.R[i]:{o:M[i].o,pop:1},o=r.o;if(!S||V.mode===0)return WU.NAT[o][2];
 if(V.mode===1){if(o===S.me)return'#d9b24a';if(WU.war(o,S.me))return'#a93222';if(WU.friend(o,S.me))return'#4d7a99';const v=WU.rel(o,S.me);return v>=0?mix('#b9b292','#5b8a55',Math.min(1,v/70)):mix('#b9b292','#b06a3a',Math.min(1,-v/60))}
 if(V.mode===3)return o===S.me?'#d9b24a':WU.friend(o,S.me)?'#4d7a99':WU.seen(S.me,i)?'#9aa67c':'#41463d';
 return mix('#c6bf9f','#2f4a3a',Math.min(1,Math.log10(1+r.pop*4)/2.3))}
const shape=i=>{if(dot[i]&&span[i]*V.z<14){const q=new Path2D();q.arc(M[i].x,M[i].y,dotR/V.z,0,7);return q}return cells[V.z>=9?1:0](i)};
function drawBase(){const w=W*1.5,h=H*1.5;off.width=w*dp;off.height=h*dp;base={x:V.x,y:V.y,z:V.z,w,h};const c=ox,z=V.z;c.setTransform(dp,0,0,dp,0,0);const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#20393a');g.addColorStop(1,'#162829');c.fillStyle=g;c.fillRect(0,0,w,h);
 c.translate(w/2,h/2);c.scale(z,z);c.translate(-V.x,-V.y);c.lineJoin='round';const px=1/z,S=WU.S,A=z>=9?full:thin,cell=cells[z>=9?1:0],vx=[V.x-w/2/z,V.y-h/2/z,V.x+w/2/z,V.y+h/2/z],inv=b=>b[0]<vx[2]&&b[2]>vx[0]&&b[1]<vx[3]&&b[3]>vx[1];
 c.strokeStyle='#ffffff10';c.lineWidth=px;c.beginPath();for(let x=-180;x<=200;x+=15){c.moveTo(x,-175);c.lineTo(x,90)}for(let y=-165;y<=90;y+=15){c.moveTo(-180,y);c.lineTo(200,y)}c.stroke();
 const own=i=>S?S.R[i].o:M[i].o,coast=new Path2D(),inner=new Path2D(),nat=new Path2D(),mine=new Path2D(),put=(q,p)=>{q.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)q.lineTo(p[i][0],p[i][1])};
 D.arcs.forEach(([a,b],k)=>{if(!inv(abox[k]))return;if(b<0)return put(coast,A[k]);const p=own(a),q=own(b);put(p===q?inner:S&&(p===S.me||q===S.me)?mine:nat,A[k])});
 const st=(p,col,lw)=>{c.strokeStyle=col;c.lineWidth=lw*px;c.stroke(p)};st(coast,'#0d1c1c',4);
 for(const[i,L]of decor){c.fillStyle=color(i);for(const p of L)c.fill(p)}
 M.forEach((r,i)=>{if(!inv(box[i]))return;const p=cell(i);c.fillStyle=color(i);c.fill(p);st(p,c.fillStyle,.7)});
 st(inner,z>=6?'#0005':'#0002',z>=6?.8:.5);st(nat,'#191c15',z>=6?1.8:1.1);st(mine,'#fff3c4',z>=6?2.6:1.8);
 c.fillStyle='#1c3233';for(const l of lakes){c.fill(l);st(l,'#20251d',.8)}st(coast,'#20251d',z>=6?1.1:.7);
 if(z>=6)M.forEach((r,i)=>{if(!dot[i]||span[i]*z>14)return;c.beginPath();c.arc(r.x,r.y,dotR*px,0,7);c.fillStyle=color(i);c.fill();c.strokeStyle=S&&S.R[i].o===S.me?'#fff3c4':'#10140f';c.lineWidth=1.4*px;c.stroke()});
 // 移動先。数が多いので、動かすたびに描かず下絵に入れる
 if(V.tg)for(const i of V.tg.keys()){const p=shape(i);c.fillStyle='#fff6';c.fill(p);st(p,'#fff',z>=6?2.4:1)}dirty=false}
const sx=x=>(x-V.x)*V.z+W/2,sy=y=>(y-V.y)*V.z+H/2;
function draw(){raf=0;if(!W)return;if(!base||(dirty&&!moving))drawBase();cx.setTransform(dp,0,0,dp,0,0);cx.fillStyle='#1b2f2f';cx.fillRect(0,0,W,H);const k=V.z/base.z;cx.drawImage(off,W/2+(base.x-V.x)*V.z-base.w*k/2,H/2+(base.y-V.y)*V.z-base.h*k/2,base.w*k,base.h*k);
 const S=WU.S;if(!S)return;
 const ring=(i,col,lw,dash)=>{cx.save();cx.translate(W/2,H/2);cx.scale(V.z,V.z);cx.translate(-V.x,-V.y);cx.strokeStyle=col;cx.lineWidth=lw*2/V.z;if(dash)cx.setLineDash([6/V.z,5/V.z]);cx.stroke(shape(i));cx.restore()};
 if(V.sel>=0)ring(V.sel,'#e2331d',2.6);
 if(V.src&&V.sel>=0)for(const i of V.src){const x=sx(M[i].x),y=sy(M[i].y),u=sx(M[V.sel].x),v=sy(M[V.sel].y),a=Math.atan2(v-y,u-x),L=Math.hypot(u-x,v-y),e=Math.max(10,L-14);cx.strokeStyle=cx.fillStyle=S.R[i].o===S.me?'#e2331d':'#2f6f9a';cx.lineWidth=5;cx.lineCap='round';cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+Math.cos(a)*(e-8),y+Math.sin(a)*(e-8));cx.stroke();cx.beginPath();cx.moveTo(x+Math.cos(a)*(e+4),y+Math.sin(a)*(e+4));for(const s of[2.5,-2.5])cx.lineTo(x+Math.cos(a)*(e+4)+Math.cos(a+s)*17,y+Math.sin(a)*(e+4)+Math.sin(a+s)*17);cx.fill()}
 labels(S)}
// 砦と建物の小さな印。段階は下の点の数
const chipG={},chipP=k=>chipG[k]||(chipG[k]=new Path2D(WU.GLYPH[k]));
const tone=(o,S)=>o===S.me?['#fff3c4','#1c1d16']:WU.war(o,S.me)?['#a82b1a','#fff']:WU.friend(o,S.me)?['#2f566e','#fff']:['#2a2c23','#fff'];
function chip(x,y,k,l,s,[bg,ink]){cx.fillStyle=bg;cx.strokeStyle='#0c0e0a';cx.lineWidth=1;cx.beginPath();cx.rect(x,y,s,s+3);cx.fill();cx.stroke();cx.fillStyle=ink;cx.save();cx.translate(x+1.5,y+1);cx.scale((s-3)/24,(s-3)/24);cx.fill(chipP(k),'evenodd');cx.restore();
 for(let j=0;j<l;j++)cx.fillRect(x+s/2-l*2+.5+j*4,y+s-.5,3,2)}
// 兵数の札を置いたあとに、空いている所へ置く。1列で入らなければ2列、それも無理なら、まとめて1つの印にする。at:札を置いた地域の [上端,下端]
function chips(S,hit,box,at){if(V.z<9)return;const s=V.z>=22?17:14,h=s+3,g=s+1,q=[];
 M.forEach((r,i)=>{const x=sx(r.x),y=sy(r.y);if(x<-30||y<40||x>W+30||y>H-40)return;const L=WU.built(i);if(L.length)q.push([(i===V.sel?1e4:0)+(S.R[i].o===S.me?1e3:0)+(S.N[S.R[i].o].cap===i?500:0)+M[i].v,i,x,y,L])});
 q.sort((a,b)=>b[0]-a[0]);
 for(const[,i,x,y,L]of q){const a=at.get(i),put=(L,n)=>{const w=n*g-1,H=Math.ceil(L.length/n)*(h+1)-1;for(const t of a?[a[1]+1,a[0]-H-1]:[y-H/2]){const b=[x-w/2-1,t-1,x+w/2+1,t+H+1];if(hit(b))continue;box.push(b);L.forEach(([k,l],j)=>chip(x-w/2+j%n*g,t+Math.floor(j/n)*(h+1),k,l,s,tone(S.R[i].o,S)));return true}return false};
  put(L,L.length)||L.length>2&&put(L,Math.ceil(L.length/2))||L.length>1&&put([['building',0]],1)}}
let vis=[];
function labels(S){const gm=new Set();for(const n in S.G)if(n===S.me||WU.war(n,S.me))for(const g of S.G[n])if(g.at>=0&&WU.seen(S.me,g.at))gm.add(g.at);const box=[],at=new Map();vis=[];const hit=(a)=>box.some(b=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]);cx.textAlign='center';cx.textBaseline='middle';const q=[],big=i=>V.z>=9&&(span[i]*V.z>30||V.z>90||(dot[i]&&V.z>=36));
 M.forEach((r,i)=>{const x=sx(r.x),y=sy(r.y);if(x<-30||y<40||x>W+30||y>H-40)return;const o=S.R[i].o,cap=S.N[o].cap===i;const p=(i===V.sel?1e4:0)+(cap?S.N[o].v+30:0)+(o===S.me?(cap?999:25):WU.war(o,S.me)?12:0)+M[i].v*2;if(big(i)||cap||i===V.sel)q.push([p,i,x,y,cap,o])});
 q.sort((a,b)=>b[0]-a[0]);for(const[,i,x,y,cap,o]of q){const r=S.R[i],near=V.z>=9&&(big(i)||i===V.sel);if(!near){const t=WU.nm(o);cx.font=`900 ${S.N[o].v>30?15:13}px "Zen Kaku Gothic New",sans-serif`;const w=cx.measureText(t).width/2+3,b=[x-w,y-10,x+w,y+10];if(hit(b))continue;box.push(b);at.set(i,[y-10,y+10]);cx.strokeStyle='#14181599';cx.lineWidth=4;cx.lineJoin='round';cx.strokeText(t,x,y);cx.fillStyle=o===S.me?'#ffe59a':'#fff';cx.fillText(t,x,y);continue}
  const t=V.tg&&V.tg.has(i)?V.tg.get(i)+'ターン':WU.seen(S.me,i)?WU.man(r.m):'?';cx.font='600 13px Oswald,sans-serif';const w=cx.measureText(t).width/2+6,named=i===V.sel||span[i]*V.z>(cap?22:46),nw=named?Math.max(w,M[i].n.length*6.8):w,b=[x-nw-2,y-11,x+nw+2,y+(named?28:12)];if(hit(b))continue;box.push(b);const[bg,ink]=tone(o,S);at.set(i,[gm.has(i)||cap?y-17:y-11,b[3]]);
  cx.fillStyle=bg;cx.fillRect(x-w,y-9,w*2,18);cx.strokeStyle='#0c0e0a';cx.lineWidth=1;cx.strokeRect(x-w,y-9,w*2,18);cx.fillStyle=ink;cx.fillText(t,x,y+1);
  if(cap){cx.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,R=k%2?3:7;cx.lineTo(x-w+Math.cos(a)*R,y-9+Math.sin(a)*R)}cx.fillStyle='#e8b53c';cx.fill();cx.stroke()}
  if(gm.has(i)){cx.beginPath();cx.moveTo(x+w-6,y-16);cx.lineTo(x+w+6,y-16);cx.lineTo(x+w+6,y-7);cx.lineTo(x+w,y-2);cx.lineTo(x+w-6,y-7);cx.closePath();cx.fillStyle=o===S.me?'#e8b53c':'#e2331d';cx.fill();cx.strokeStyle='#0c0e0a';cx.stroke()} // 将軍のいる地域
  if(named){cx.font='700 13px "Zen Kaku Gothic New",sans-serif';cx.strokeStyle='#141815aa';cx.lineWidth=3.5;cx.strokeText(M[i].n,x,y+19);cx.fillStyle='#fff';cx.fillText(M[i].n,x,y+19)}}
 chips(S,hit,box,at)}
const req=()=>{if(!raf)raf=requestAnimationFrame(draw)};
const refresh=()=>{dirty=true;req()};
function lim(){V.z=Math.max(2.4,Math.min(260,V.z));V.x=Math.max(-168,Math.min(188,V.x));V.y=Math.max(-150,Math.min(62,V.y))}
function size(){const r=cv.getBoundingClientRect();dp=Math.min(2.5,G.devicePixelRatio||1);W=r.width;H=r.height;cv.width=W*dp;cv.height=H*dp;base=null;refresh()}
const settle=()=>{clearTimeout(idle);idle=setTimeout(()=>{moving=false;dirty=true;req()},110)};
let anim=0;function go(x,y,z,quick){cancelAnimationFrame(anim);z=z||V.z;const a={...V},t0=performance.now(),d=quick||matchMedia('(prefers-reduced-motion:reduce)').matches?0:380;moving=true;const f=t=>{const k=d?Math.min(1,(t-t0)/d):1,e=1-(1-k)**3;V.x=a.x+(x-a.x)*e;V.y=a.y+(y-a.y)*e;V.z=a.z*(z/a.z)**e;lim();req();if(k<1)anim=requestAnimationFrame(f);else settle()};f(performance.now())}
const inside=(p,x,y)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[d,e]=p[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)r=!r}return r};
function at(px,py){const x=(px-W/2)/V.z+V.x,y=(py-H/2)/V.z+V.y;let b=-1,bd=(13/V.z)**2;if(V.z>=6){M.forEach((r,i)=>{if(!dot[i]||span[i]*V.z>26)return;const d=(r.x-x)**2+(r.y-y)**2;if(d<bd){bd=d;b=i}});if(b>=0)return b}
 for(let i=0;i<M.length;i++){const c=box[i];if(x<c[0]||x>c[2]||y<c[1]||y>c[3])continue;let k=false;for(const g of M[i].r)if(inside(ringPts(g,full),x,y))k=!k;if(k)return i}
 bd=(22/V.z)**2;M.forEach((r,i)=>{const c=box[i],u=Math.max(c[0]-x,0,x-c[2]),v=Math.max(c[1]-y,0,y-c[3]);if(u*u+v*v>=bd)return;for(const g of r.r)for(const q of ringPts(g,thin)){const d=(q[0]-x)**2+(q[1]-y)**2;if(d<bd){bd=d;b=i}}});return b}
const P=new Map();let st=null,tap=null;
cv.addEventListener('pointerdown',e=>{cancelAnimationFrame(anim);cv.setPointerCapture(e.pointerId);const r=cv.getBoundingClientRect();P.set(e.pointerId,[e.clientX-r.left,e.clientY-r.top]);tap=P.size===1?[e.clientX,e.clientY,performance.now()]:null;st=null});
cv.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const r=cv.getBoundingClientRect(),n=[e.clientX-r.left,e.clientY-r.top],o=P.get(e.pointerId);P.set(e.pointerId,n);if(tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])>9)tap=null;if(tap)return;moving=true;
 if(P.size===1){V.x-=(n[0]-o[0])/V.z;V.y-=(n[1]-o[1])/V.z}else{const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(st){const wx=(st.m[0]-W/2)/V.z+V.x,wy=(st.m[1]-H/2)/V.z+V.y;V.z*=d/st.d;lim();V.x=wx-(m[0]-W/2)/V.z;V.y=wy-(m[1]-H/2)/V.z}st={d,m}}lim();req();settle()});
const up=e=>{if(!P.delete(e.pointerId))return;st=null;if(tap&&e.type==='pointerup'&&performance.now()-tap[2]<600){const r=cv.getBoundingClientRect();WU.onTap&&WU.onTap(at(e.clientX-r.left,e.clientY-r.top))}tap=null};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();moving=true;V.z*=Math.exp(-e.deltaY*.0015);lim();req();settle()},{passive:false});
const ro=new ResizeObserver(size);ro.observe(cv);document.fonts&&document.fonts.ready.then(req);
const fit=i=>{if(dot[i])return 42;const L=WU.M[i].a,m=L.length?L.reduce((t,j)=>t+Math.min(span[j],8),0)/L.length:0;return Math.max(7,Math.min(90,62/Math.max(span[i],m*.8,.5)))};
WU.map={V,MODES,fit,refresh,req,go,focus:(i,z,dy=0)=>{const k=z||Math.max(V.z,fit(i));go(M[i].x,M[i].y+dy/k,k)},at,toScreen:i=>[sx(M[i].x),sy(M[i].y)]};
})(globalThis);
