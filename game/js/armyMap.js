// 地図の「軍団」表示。軍団の印・矢印・守る戦線・目標・担当地域を、地図の上に重ねる。下の地図と指の操作は mapview.js のまま
// 色の意味は形でも分かるようにする:進=青の太い線 移=水色の点線 援=緑の破線 退=オレンジの点線 戦線=黄色の線 危=赤い三角
(function(G){'use strict';const WU=G.WU,U=WU.army,M=WU.M,S=()=>WU.S;
const COL={go:['#3d7fd6','進',[]],mv:['#7cc6e6','移',[2,5]],aid:['#58b368','援',[9,5]],ret:['#ec8a34','退',[2,6]],line:'#f2cf3f',bad:'#e0402e'};let mdl=null,hits=[];
const clear=()=>{mdl=null};
// 画面に出すものの下調べ。地図を動かしているあいだは使い回す
function model(){const s=S(),n=s.me;if(mdl&&mdl.s===s&&mdl.t===s.t)return mdl;const cs=U.census(n),A=[],R=[];for(const a of U.list(n)){const c=cs[a.id],i=U.main(c),p=U.plan(a),o=p.obj[p.ox],L=[];if(i<0)continue;const j=o&&U.judge(n,o),T=j&&(j.R&&j.R.length?j.R:j.at)||[];if(o&&o.r!==undefined)L.push(o.r);else if(T.length)L.push(T.reduce((x,y)=>WU.dist(i,y)<WU.dist(i,x)?y:x));A.push({a,c,i,goal:L[0]??-1,war:!!j&&j.s==='ok',atk:!!WU.POLICY[p.pol].atk||p.pol==='hand'})}
 for(const f of s.mv)if(f.n===n&&f.ar){const id=Object.keys(f.ar).sort((x,y)=>f.ar[y]-f.ar[x])[0],a=U.get(id);if(a&&f.j>=0&&f.i>=0)R.push({f,a,k:COL[f.ak]?f.ak:'mv'})}
 const bad=[],line=[];if(U.list(n).length)WU.MAP.arcs.forEach(([a,b],k)=>{if(b<0)return;const x=s.R[a].o,y=s.R[b].o;if(x===y||x!==n&&y!==n)return;if(WU.war(x,y))line.push([k,a])});for(const i of new Set(line.flatMap(([k])=>WU.MAP.arcs[k].slice(0,2)).filter(i=>s.R[i].o===n)))if(WU.threat(n,i)>WU.strength(n,s.R[i].m)*1.2)bad.push(i);return mdl={s,t:s.t,A,R,bad,line}}
// 地域の色。自国の地域は、いちばん多くいる軍団の色
function color(i,mix){const s=S(),o=s.R[i].o;if(o!==s.me)return WU.war(o,s.me)?'#7e3b32':WU.friend(o,s.me)?'#4a6577':'#8f8b76';const r=s.R[i];let id=0,v=0;for(const k in r.ar||{})if(r.ar[k]>v){v=r.ar[k];id=k}if(!id){const a=U.list(s.me).find(a=>a.hm.includes(i));return a?mix(WU.ACOLOR[a.c],'#c9c1a4',.62):'#c9c1a4'}return mix(WU.ACOLOR[U.get(id).c],'#ffffff',.12)}
const legend=()=>[['進軍',COL.go[0]],['移動',COL.mv[0]],['援軍',COL.aid[0]],['撤退',COL.ret[0]],['戦線',COL.line],['危険',COL.bad]];
const sym=(cx,x,y,t,bg)=>{cx.beginPath();cx.arc(x,y,9,0,7);cx.fillStyle=bg;cx.fill();cx.strokeStyle='#0f1210';cx.lineWidth=1.5;cx.stroke();cx.fillStyle='#0f1210';cx.font='700 12px "Zen Kaku Gothic New",sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(t,x,y+.5)};
// 矢印。x,y から u,v へ
function route(cx,x,y,u,v,[col,t,dash],lw){const L=Math.hypot(u-x,v-y);if(L<22)return;const c=(u-x)/L,n=(v-y)/L,B=Math.min(30,L*.14),mx=(x+u)/2+n*B,my=(y+v)/2-c*B,a=Math.atan2(v-my,u-mx),ex=u-Math.cos(a)*10,ey=v-Math.sin(a)*10,h=lw*2.4+4;cx.save();cx.lineCap=dash[0]===2?'round':'butt';for(const[k,w]of[['#0f1210cc',lw+3],[col,lw]]){cx.strokeStyle=k;cx.lineWidth=w;cx.setLineDash(k===col?dash.map(d=>d*lw/3):[]);cx.beginPath();cx.moveTo(x,y);cx.quadraticCurveTo(mx,my,ex-Math.cos(a)*h*.6,ey-Math.sin(a)*h*.6);cx.stroke()}cx.setLineDash([]);cx.translate(ex,ey);cx.rotate(a);cx.beginPath();cx.moveTo(0,0);cx.lineTo(-h,-h*.62);cx.lineTo(-h,h*.62);cx.closePath();cx.fillStyle=col;cx.fill();cx.strokeStyle='#0f1210';cx.lineWidth=1.2;cx.stroke();cx.restore();if(L>70)sym(cx,(x+2*mx+u)/4,(y+2*my+v)/4,t,col)}
// 札の下に描くもの。e:mapview.js が渡す道具 {sx,sy,z,W,H,turn,ring,V,arcs}
function under(cx,e){const m=model(),V=e.V,sel=V.am&&U.get(V.am),out=(x,y)=>x<-200||y<-200||x>e.W+200||y>e.H+200;hits=[];
 if(m.line.length){for(const[col,w]of[['#0f1210aa',6],[COL.line,3]]){cx.strokeStyle=col;cx.lineWidth=w;cx.lineJoin='round';cx.setLineDash(col===COL.line?[10,4]:[]);cx.beginPath();for(const[k,a]of m.line){const X=e.sx(M[a].x);if(out(X,e.sy(M[a].y))&&e.z>12)continue;e.arcs[k].forEach((p,j)=>{const x=X+e.turn(p[0]-M[a].x)*e.z,y=e.sy(p[1]);j?cx.lineTo(x,y):cx.moveTo(x,y)})}cx.stroke()}cx.setLineDash([])}
 const from=(i,u)=>[u+e.turn(M[i].x-e.V.x-(u-e.W/2)/e.z)*e.z,e.sy(M[i].y)];
 if(V.ap)for(const i of V.ap)e.ring(i,'#fff',2.4);if(sel){for(const i of sel.hm)e.ring(i,WU.ACOLOR[sel.c],2.2);const q=m.A.find(x=>x.a===sel);if(q&&q.goal>=0){e.ring(q.goal,'#0f1210',4);e.ring(q.goal,'#fff',2.2)}}
 for(const x of m.A){if(x.goal<0||x.goal===x.i||e.z<4&&x.a!==sel)continue;const u=e.sx(M[x.goal].x),v=e.sy(M[x.goal].y),[a,b]=from(x.i,u);if(out(u,v)&&out(a,b))continue;cx.globalAlpha=!sel||x.a===sel?1:.4;route(cx,a,b,u,v,x.war?COL.go:COL.mv,x.a===sel?6:4)}
 for(const{f,a,k}of m.R){const u=e.sx(M[f.j].x),v=e.sy(M[f.j].y),[x,y]=from(f.i,u);if(out(u,v)&&out(x,y))continue;cx.globalAlpha=!sel||a===sel?1:.4;route(cx,x,y,u,v,COL[k],3)}cx.globalAlpha=1}
// 札の上に描く軍団の印。引いた地図では、重なる軍団を1つにまとめる
function over(cx,e){const m=model(),V=e.V,Q=[],big=e.z>=9;for(const x of m.A.slice().sort((p,q)=>(q.a.id===V.am)-(p.a.id===V.am)||q.c.m-p.c.m)){const X=e.sx(M[x.i].x),Y=e.sy(M[x.i].y)-(big?34:16);if(X<-40||Y<20||X>e.W+40||Y>e.H)continue;const w=big?46:30,h=big?24:20,o=Q.find(q=>Math.abs(q.X-X)<w&&Math.abs(q.Y-Y)<h+2);if(o){o.L.push(x);continue}Q.push({X,Y,L:[x]})}
 cx.textAlign='center';cx.textBaseline='middle';for(const q of Q){const x=q.L[0],a=x.a,on=q.L.some(y=>y.a.id===V.am),n=q.L.length,s=WU.man(q.L.reduce((t,y)=>t+y.c.m,0));cx.font='600 13px Oswald,sans-serif';const w=big?Math.max(66,cx.measureText(s).width+42):32,h=22,l=q.X-w/2,t=q.Y-h/2;if(on){cx.fillStyle='#fff';cx.fillRect(l-3,t-3,w+6,h+6)}cx.fillStyle='#0f1210';cx.fillRect(l-1,t-1,w+2,h+2);cx.fillStyle=WU.ACOLOR[a.c];cx.fillRect(l,t,big?24:w,h);
  cx.fillStyle='#fff';cx.strokeStyle='#0f1210';cx.lineWidth=2.5;cx.font='700 13px "Zen Kaku Gothic New",sans-serif';const mk=n>1?String(n):WU.AMARK[a.mk];const cxm=big?l+12:q.X-(n>1?0:6);cx.strokeText(mk,cxm,q.Y+.5);cx.fillText(mk,cxm,q.Y+.5);if(!big&&n===1){cx.strokeText(a.no,q.X+8,q.Y+.5);cx.fillText(a.no,q.X+8,q.Y+.5)}
  if(big){cx.fillStyle='#ece3cb';cx.fillRect(l+24,t,w-24,h);cx.fillStyle='#1b1d18';cx.font='600 13px Oswald,sans-serif';cx.fillText(n>1?s:`${a.no}・${s}`,l+24+(w-24)/2,q.Y+1)}
  // 進んでいる・守っている・退いている。印の右上の小さな字
  const k={atk:'戦',ret:'退',help:'援',poor:'金',pause:'止'}[U.paused(a)?'pause':a.s];if(k&&n===1)sym(cx,l+w,t,k,k==='戦'||k==='退'?'#f0a08c':'#e6cb86');
  if(big&&n===1&&(e.z>=22||on)){const g=U.gen(a.n,a.ld),T=g?WU.gname(g):'軍団長不在';cx.font='700 12px "Zen Kaku Gothic New",sans-serif';cx.lineWidth=3.5;cx.strokeStyle='#12150fd0';cx.strokeText(T,q.X,t-9);cx.fillStyle='#fff';cx.fillText(T,q.X,t-9)}hits.push([q.X,q.Y,Math.max(22,w/2+4),22,q.L.map(y=>y.a.id)])}
 for(const i of m.bad){const x=e.sx(M[i].x)+(big?30:0),y=e.sy(M[i].y)-(big?14:0);if(x<0||y<20||x>e.W||y>e.H)continue;cx.beginPath();cx.moveTo(x,y-9);cx.lineTo(x+9,y+7);cx.lineTo(x-9,y+7);cx.closePath();cx.fillStyle=COL.bad;cx.fill();cx.strokeStyle='#fff';cx.lineWidth=1.5;cx.stroke();cx.fillStyle='#fff';cx.font='700 12px Oswald,sans-serif';cx.fillText('!',x,y+2)}}
const hit=([x,y])=>{const h=hits.find(h=>Math.abs(h[0]-x)<=h[2]&&Math.abs(h[1]-y)<=h[3]);return h?h[4]:null};
WU.amap={clear,color,legend,under,over,hit,model};
})(globalThis);
