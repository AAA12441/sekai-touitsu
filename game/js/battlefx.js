// 戦闘と習得の演出の土台。設定、重ねる画面、時間の進め方、粒、絵の部品をまとめる
// 演出は「始まってからの秒数」だけで絵が決まる clip として作る。止める・飛ばす・早送りは、秒数の進め方を変えるだけでよく、あとに何も残らない
// くじは演出だけの列(rnd)を使い、ゲームのくじには触れない
(function(G){'use strict';const WU=G.WU,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2;
let sd=20270101;const rnd=(a=1,b)=>{sd=(sd+0x6D2B79F5)|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;t=((t^t>>>14)>>>0)/4294967296;return b===undefined?t*a:a+t*(b-a)},pick=l=>l[rnd(l.length)|0];
// 動きの緩急。out:勢いよく出て止まる back:行きすぎて戻る in:だんだん速く seg:p のうち a〜b の区間を0〜1に
const E3={out:x=>1-(1-clamp(x))**3,out5:x=>1-(1-clamp(x))**5,in:x=>clamp(x)**3,io:x=>{x=clamp(x);return x*x*(3-2*x)},back:x=>{x=clamp(x)-1;return 1+2.7*x*x*x+1.7*x*x}},seg=(p,a,b)=>clamp((p-a)/(b-a)),fade=(p,i=.12,o=.75)=>Math.min(seg(p,0,i),1-seg(p,o,1));

/* ---- 設定 ---- fx:豪華さ fxp:パッシブ fxs:必殺技 fxl:習得 fxk:画面の振動 fxf:閃光。どれも ui.js の設定(sekai2027ui)に入る。0なら出さない */
// p:粒の上限 k:粒や線の多さ dpr:文字の層の細かさ sh:揺れの強さ
const LEVEL={lux:{n:'豪華',p:360,k:1,dpr:2,sh:1},std:{n:'標準',p:220,k:.65,dpr:2,sh:.8},light:{n:'軽量',p:60,k:.25,dpr:1.25,sh:.35},off:{n:'OFF',p:0,k:0,dpr:1,sh:0}};
const opt=()=>{const u=WU.fxUi?WU.fxUi():{},calm=!!G.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches,q=LEVEL[u.fx]?u.fx:calm?'light':'std',off=q==='off';
 return{q,...LEVEL[q],off,calm,lite:q==='light',lux:q==='lux',pas:!off&&u.fxp!==0,sp:!off&&u.fxs!==0,lrn:!off&&u.fxl!==0,shake:!calm&&u.fxk!==0,flash:!calm&&u.fxf!==0}};

/* ---- 色 ---- c:明るい色 d:暗い地 e:差し色 m:文字の金属の色(上から下) */
const RAR={N:{c:'#f2efe4',d:'#3a3f3b',e:'#aeb4ab',m:['#ffffff','#f4f1e6','#cfd2ca','#ffffff']},R:{c:'#8fd0ff',d:'#16405e',e:'#4d9fd6',m:['#ffffff','#bfe4ff','#79bdf0','#eaf6ff']},SR:{c:'#d9b3ff',d:'#3d2459',e:'#9a62d8',m:['#ffffff','#e6ccff','#b583ec','#f6eaff']},SSR:{c:'#ffdc7a',d:'#5a3a08',e:'#ff9a2e',m:['#fffbe4','#ffd76a','#b8761a','#fff0b4']},UR:{c:'#ff6a4a',d:'#5e0f0c',e:'#ffd257',m:['#fffbe0','#ffd257','#d8371f','#ffe9a0']}};
const OWN='#ffd98a',FOE='#ff5a48',INK='#14120f';
const TTL='"Zen Antique","Zen Kaku Gothic New",serif',BODY='"Zen Kaku Gothic New","Hiragino Sans","Noto Sans JP",sans-serif',NUM='Oswald,"Zen Kaku Gothic New",sans-serif';

/* ---- 絵の部品 ---- g:描く先。戦場と同じ粗さの層に描くので、端は点にそろえる。色はすべて呼ぶ側から渡す */
const R=Math.round,P2={};const D={
 line(g,x0,y0,x1,y1,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()},
 poly(g,L,c,s,w=1){g.beginPath();L.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();if(c){g.fillStyle=c;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke()}},
 // 曲がる進軍矢印。q:どこまで伸びたか(0〜1) c の縁を暗くして、戦場の上でも読めるようにする
 arrow(g,x0,y0,x1,y1,q,c,w=6,bend=0){if(q<=.02)return;const mx=(x0+x1)/2-(y1-y0)*bend,my=(y0+y1)/2+(x1-x0)*bend,at=t=>[(1-t)**2*x0+2*t*(1-t)*mx+t*t*x1,(1-t)**2*y0+2*t*(1-t)*my+t*t*y1],n=12,L=[];for(let i=0;i<=n;i++)L.push(at(q*i/n));const[ex,ey]=L[n],[bx,by]=at(Math.max(0,q-.12)),a=Math.atan2(ey-by,ex-bx),h=w*1.9;
  const hd=[[ex+Math.cos(a)*h,ey+Math.sin(a)*h],[ex+Math.cos(a+2.3)*h,ey+Math.sin(a+2.3)*h],[ex+Math.cos(a-2.3)*h,ey+Math.sin(a-2.3)*h]];g.lineCap='butt';g.lineJoin='round';for(const[k,s]of[[INK,w+4],[c,w]]){g.strokeStyle=k;g.lineWidth=s;g.beginPath();L.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();if(k===INK)D.poly(g,hd,INK,INK,4)}D.poly(g,hd,c)},
 chev(g,x,y,f,s,c,w=4){g.lineCap='butt';g.lineJoin='miter';for(const[k,z]of[[INK,w+3],[c,w]]){g.strokeStyle=k;g.lineWidth=z;g.beginPath();g.moveTo(x-f*s*.6,y-s);g.lineTo(x+f*s*.4,y);g.lineTo(x-f*s*.6,y+s);g.stroke()}},
 ring(g,x,y,r,c,w=3,sq=.45){if(r<=0)return;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,r,r*sq,0,0,TAU);g.stroke()},
 disc(g,x,y,r,c,sq=1){g.fillStyle=c;g.beginPath();g.ellipse(x,y,Math.max(0,r),Math.max(0,r*sq),0,0,TAU);g.fill()},
 hexP:(x,y,r)=>Array.from({length:6},(_,i)=>[x+Math.cos(i*TAU/6+TAU/12)*r,y+Math.sin(i*TAU/6+TAU/12)*r]),
 hex(g,x,y,r,c,fill,w=2){D.poly(g,D.hexP(x,y,r),fill,c,w)},
 star(g,x,y,r,c,s,rot=0,n=5,k=.42){D.poly(g,Array.from({length:n*2},(_,i)=>{const a=rot-Math.PI/2+i*Math.PI/n,q=i%2?r*k:r;return[x+Math.cos(a)*q,y+Math.sin(a)*q]}),c,s,2)},
 // 放射状の集中線。中心の r0 より内側は空ける
 rays(g,x,y,r0,r1,n,c,s,w=.05){g.fillStyle=c;g.beginPath();for(let i=0;i<n;i++){const h=Math.sin(i*127.1+s*311)*43758.5,q=h-Math.floor(h),a=(i+q)/n*TAU,v=w*(.4+q),r=r0*(1+q*.7);g.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);g.lineTo(x+Math.cos(a-v)*r1,y+Math.sin(a-v)*r1);g.lineTo(x+Math.cos(a+v)*r1,y+Math.sin(a+v)*r1);g.closePath()}g.fill()},
 // 横に流れる速度線
 speed(g,W,y0,y1,n,c,t,f=1){g.fillStyle=c;for(let i=0;i<n;i++){const h=Math.sin(i*78.2)*43758.5,q=h-Math.floor(h),l=W*(.15+q*.4),v=(q*1.7+.9)*W*2.2,x=((t*v+q*W*3)%(W+l*2))-l;g.fillRect(R(f>0?x:W-x-l),R(y0+(y1-y0)*((i*.618)%1)),R(l),q>.7?3:q>.3?2:1)}},
 reticle(g,x,y,r,c,rot=0,w=2){g.strokeStyle=c;g.lineWidth=w;for(let i=0;i<4;i++){g.beginPath();g.arc(x,y,r,rot+i*TAU/4+.25,rot+(i+1)*TAU/4-.25);g.stroke()}for(let i=0;i<4;i++){const a=i*TAU/4,b=Math.cos(a),d=Math.sin(a);D.line(g,x+b*r*.55,y+d*r*.55,x+b*r*1.35,y+d*r*1.35,c,w)}g.fillStyle=c;g.fillRect(R(x)-1,R(y)-1,2,2)},
 // 角だけの囲み。ロックオン
 lock(g,x,y,r,c,w=2){for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){D.line(g,x+i*r,y+j*r,x+i*r*.5,y+j*r,c,w);D.line(g,x+i*r,y+j*r,x+i*r,y+j*r*.5,c,w)}},
 radar(g,x,y,r,t,c,sq=.5){for(const k of[.35,.68,1])D.ring(g,x,y,r*k,c,1,sq);const a=t*5;for(let i=0;i<9;i++){g.globalAlpha*=.8;D.line(g,x,y,x+Math.cos(a-i*.07)*r,y+Math.sin(a-i*.07)*r*sq,c,2)}},
 flag(g,x,y,h,c,t,f=1,s=1,emb){g.fillStyle='#2a211b';g.fillRect(R(x)-1,R(y-h),3,R(h));const w=R(24*s),k=R(16*s);for(let i=0;i<w;i++){const d=R(Math.sin(i*.35-t*9)*2*(i/w));g.fillStyle=Math.cos(i*.35-t*9)>.25?c[1]:c[0];g.fillRect(R(x+f*(2+i)),R(y-h+1)+d,1,k)}if(emb)D.star(g,x+f*(w*.5+2),y-h+k*.55,k*.3,emb)},
 shield(g,x,y,s,c,fill){D.poly(g,[[x-s*.75,y-s*.8],[x,y-s],[x+s*.75,y-s*.8],[x+s*.7,y+s*.15],[x,y+s],[x-s*.7,y+s*.15]],fill,c,3)},
 cross(g,x,y,s,c){g.fillStyle=INK;g.fillRect(R(x-s)-1,R(y-s*.36)-1,R(s*2)+2,R(s*.72)+2);g.fillRect(R(x-s*.36)-1,R(y-s)-1,R(s*.72)+2,R(s*2)+2);g.fillStyle=c;g.fillRect(R(x-s),R(y-s*.36),R(s*2),R(s*.72));g.fillRect(R(x-s*.36),R(y-s),R(s*.72),R(s*2))},
 // 地面に寝かせた方眼。作戦図
 grid(g,W,y0,y1,c,q=1,t=0){g.strokeStyle=c;g.lineWidth=1;const cx=W/2;g.beginPath();for(let i=-9;i<=9;i++){const a=cx+i*W*.07,b=cx+i*W*.16;if(Math.abs(i)/9>q)continue;g.moveTo(a,y0);g.lineTo(b,y1)}for(let i=0;i<9;i++){const z=(i+t%1)/9,y=y0+(y1-y0)*z*z;g.moveTo(cx-W*.8*q,y);g.lineTo(cx+W*.8*q,y)}g.stroke()},
 surf(g,W,y,amp,c,t,f=1,h=5){g.fillStyle=c;for(let x=0;x<W;x+=2){const v=Math.sin(x*.045+t*6*f)+Math.sin(x*.11-t*4)*.4,q=R(y+v*amp);g.fillRect(x,q,2,h+R(v*2))}},
 ship(g,x,y,s,f,c){D.poly(g,[[x-f*26*s,y-6*s],[x+f*30*s,y-6*s],[x+f*22*s,y+4*s],[x-f*22*s,y+4*s]],c,INK,2);D.poly(g,[[x-f*10*s,y-6*s],[x-f*8*s,y-16*s],[x+f*6*s,y-16*s],[x+f*10*s,y-6*s]],c);g.fillStyle=c;g.fillRect(R(x-1),R(y-25*s),2,R(10*s));g.fillRect(R(f>0?x+10*s:x-26*s),R(y-11*s),R(16*s),R(2.500*s))},
 zig(g,x0,y0,x1,y1,c,w,s,n=7,k=9){g.strokeStyle=c;g.lineWidth=w;g.lineJoin='miter';g.beginPath();g.moveTo(x0,y0);for(let i=1;i<n;i++){const h=Math.sin((i+s*7.3)*91.7)*43758.5,q=(h-Math.floor(h)-.5)*2*k,z=i/n;g.lineTo(x0+(x1-x0)*z-q*Math.sign(y1-y0||1)*.6,y0+(y1-y0)*z+q)}g.lineTo(x1,y1);g.stroke()},
 // icons.js の24×24の印
 icon(g,k,x,y,s,c){const p=P2[k]||(P2[k]=WU.GLYPH&&WU.GLYPH[k]?new Path2D(WU.GLYPH[k]):null);if(!p)return;g.save();g.translate(x-s/2,y-s/2);g.scale(s/24,s/24);g.fillStyle=c;g.fill(p,'evenodd');g.restore()}};

/* ---- 世界地図の影 ---- 地域の点を並べる。最初の1回だけ作る */
let earth=null;const world=()=>{if(earth)return earth;const c=document.createElement('canvas');c.width=180;c.height=84;const g=c.getContext('2d');g.fillStyle='#fff';for(const m of WU.MAP.reg){const x=(m.x+180)/2,y=(m.y+78)/138*84;g.fillRect(R(x),R(y),2,2)}return earth=c};
// 色をつけた地図。1色につき1枚だけ作る
const earths={},worldIn=c=>{if(earths[c])return earths[c];const m=world(),e=document.createElement('canvas');e.width=m.width;e.height=m.height;const g=e.getContext('2d');g.drawImage(m,0,0);g.globalCompositeOperation='source-in';g.fillStyle=c;g.fillRect(0,0,e.width,e.height);return earths[c]=e};

/* ---- 顔と国旗 ---- 読めたものだけ使う。読めなければ軍帽の印になる */
const faces=new Map(),face=(c,x,n)=>{const k=c+x+'|'+(n||'');let e=faces.get(k);if(!e){e={img:null};faces.set(k,e);if(faces.size>24)faces.delete(faces.keys().next().value);if(WU.facePic)WU.facePic(c,x,n).then(m=>e.img=m).catch(()=>faces.delete(k))}return e},flags={},flag=n=>{if(!flags[n]){const m=flags[n]=new Image();if(WU.FLAG&&WU.FLAG[n])m.src=WU.FLAG[n]}return flags[n]};

/* ---- 重ねる画面 ----
   box:入れ物 view:戦場(battlescene.js の fx)。なければ演出だけの画面(習得)
   clip={d:長さ, t:いま何秒目か(負なら待つ), hold:戦いを止めるか, rate(t):戦場の時間の速さ, dim(t):暗さ, mono(t), zoom(t), low(g,t):粗い層, top(h,t):文字と顔の層, under(c,t):部隊の下, act(a,t):部隊への指図, cue:[[秒,すること],…], end} */
function stage(box,view){const O=opt(),mk=c=>{const e=document.createElement('canvas');e.className=c;e.setAttribute('aria-hidden','true');box.append(e);return e},lo=mk('fxlo'),hi=mk('fxhi'),g=lo.getContext('2d'),h=hi.getContext('2d'),dpr=Math.min(O.dpr,G.devicePixelRatio||1);
 const S={O,D,view,W:0,H:0,w:0,h:0,K:1,time:0,clips:[],box};let live=0,dirty=false,mono=false,zoom=1,fl=null,flAt=-9,sndAt={},texts=new Map();
 const pool=Array.from({length:O.p},()=>({on:false}));let pn=0;
 const fit=()=>{const w=box.clientWidth,q=box.clientHeight;if(!w||!q)return false;let W,H;if(view){const v=view.view();W=v.w;H=v.h}else{const d=G.devicePixelRatio||1,dot=Math.max(1,R(w*d/368));W=Math.ceil(w*d/dot);H=Math.ceil(q*d/dot)}
  if(W!==S.W||H!==S.H){S.W=lo.width=W;S.H=lo.height=H;g.imageSmoothingEnabled=false}if(w!==S.w||q!==S.h){S.w=w;S.h=q;hi.width=R(w*dpr);hi.height=R(q*dpr)}S.K=S.W/w;return true};
 S.fit=fit;fit();
 /* 粒。角ばった点で、戦場の破片とそろえる。to があれば、そこへ吸い寄せられる */
 S.burst=(x,y,n,cols,o={})=>{n=Math.ceil(n*O.k);while(n-->0&&pool.length){let p=null;for(let i=0;i<pool.length;i++){pn=(pn+1)%pool.length;if(!pool[pn].on){p=pool[pn];break}}if(!p)return;const a=o.a===undefined?rnd(TAU):o.a+rnd(-1,1)*(o.w??.5),v=rnd(.35,1)*(o.v||120);Object.assign(p,{on:true,x:x+rnd(-1,1)*(o.r||0),y:y+rnd(-1,1)*(o.ry??o.r??0),vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:o.g??160,drag:o.drag??1.500,l:rnd(.6,1)*(o.l||.6),t:-rnd(o.late||0),c:pick(cols),s:rnd()<.3?3:2,to:o.to||null,tail:o.tail||0})}};
 const stepP=dt=>{live=0;for(const p of pool){if(!p.on)continue;p.t+=dt;if(p.t<0){live++;continue}if(p.t>=p.l){p.on=false;continue}live++;if(p.to){const k=clamp(p.t/p.l)**2;p.vx+=((p.to[0]-p.x)*9*k-p.vx*k)*dt*8;p.vy+=((p.to[1]-p.y)*9*k-p.vy*k)*dt*8}else{p.vy+=p.g*dt;const d=Math.exp(-p.drag*dt);p.vx*=d;p.vy*=d}p.x+=p.vx*dt;p.y+=p.vy*dt}};
 const drawP=()=>{for(const p of pool){if(!p.on||p.t<0)continue;const q=p.t/p.l,s=q>.7?Math.max(1,p.s-1):p.s;g.fillStyle=p.c;g.fillRect(R(p.x),R(p.y),s,s);if(p.tail){g.globalAlpha=.4;g.fillRect(R(p.x-p.vx*p.tail),R(p.y-p.vy*p.tail),s,s);g.globalAlpha=1}}};
 // 閃光。続けて強く光らないよう、0.4秒は次を受けつけない
 S.flash=(c,a=.5,l=.22)=>{if(!O.flash||S.time-flAt<.4)return;flAt=S.time;fl={c,a:Math.min(.6,a)*(O.lite?.5:1),l,t:0}};
 S.shake=n=>{if(O.shake){if(view)view.shake(n*O.sh);S.jolt=Math.max(S.jolt||0,n*O.sh)}};
 S.jolt=0;S.snd=k=>{if(S.time-(sndAt[k]??-9)<.1)return;sndAt[k]=S.time;WU.snd&&WU.snd.play(k)};
 /* 金属の文字。1度だけ絵にして使い回す。m:上から下への色 */
 S.text=(s,z,m,{font=TTL,wt=400,edge=INK,ew=.13}={})=>{z=Math.max(8,R(z));const k=[s,z,m.join(),font,edge].join('|');let e=texts.get(k);if(e)return e;const F0=document.fonts,ff=`${wt} 20px ${font}`;if(F0&&!F0.check(ff,s))F0.load(ff,s).then(()=>{if(!S.dead)texts.delete(k)},()=>{});const mk1=fill=>{const c=document.createElement('canvas'),x=c.getContext('2d'),f=`${wt} ${z*dpr}px ${font}`;x.font=f;const w=x.measureText(s).width,p=z*dpr*.22;c.width=Math.ceil(w+p*2);c.height=Math.ceil(z*dpr*1.36);x.font=f;x.textBaseline='middle';x.lineJoin='round';const y=c.height*.52;if(fill===null){x.fillStyle='#fff';x.fillText(s,p,y);return c}
   x.strokeStyle=edge;x.lineWidth=z*dpr*ew*2;x.strokeText(s,p,y);const q=x.createLinearGradient(0,c.height*.14,0,c.height*.88);[0,.46,.54,1].forEach((v,i)=>q.addColorStop(v,m[i%m.length]));x.fillStyle=m.length>1?q:m[0];x.fillText(s,p,y);return c};
  const c=mk1(1);e={c,wh:mk1(null),w:c.width/dpr,h:c.height/dpr};texts.set(k,e);if(texts.size>80)texts.delete(texts.keys().next().value);return e};
 S.widthOf=(s,z,font=TTL,wt=400)=>{h.save();h.font=`${wt} ${z}px ${font}`;const w=h.measureText(s).width;h.restore();return w*1};
 // 幅に収まる大きさにする
 S.fitZ=(s,z,max,font,wt)=>{const w=S.widthOf(s,z,font,wt)+z*.44;return w>max?Math.max(10,z*max/w):z};
 // 文字を置く。x は ax(0左 .5中 1右) sk:傾き sc:大きさ sh:光の走る位置(0〜1)
 S.put=(e,x,y,{ax=0,sc=1,al=1,sk=0,sh=-1}={})=>{if(al<=0)return;h.save();h.globalAlpha*=al;h.translate(x,y);h.transform(1,0,sk,1,0,0);h.scale(sc,sc);h.drawImage(e.c,-e.w*ax,-e.h/2,e.w,e.h);if(sh>0&&sh<1){const X=-e.w*ax+e.w*1.4*sh-e.w*.2;h.beginPath();h.moveTo(X,-e.h);h.lineTo(X+e.h*.5,-e.h);h.lineTo(X-e.h*.1,e.h);h.lineTo(X-e.h*.6,e.h);h.clip();h.globalAlpha*=.85;h.drawImage(e.wh,-e.w*ax,-e.h/2,e.w,e.h)}h.restore()};
 S.say=(s,x,y,z,c,{font=BODY,wt=700,ax=0,max=0,edge}={})=>{if(max)z=S.fitZ(s,z,max,font,wt);h.font=`${wt} ${z}px ${font}`;h.textAlign=ax===1?'right':ax?'center':'left';h.textBaseline='middle';if(edge){h.strokeStyle=edge;h.lineWidth=z*.24;h.lineJoin='round';h.strokeText(s,x,y)}h.fillStyle=c;h.fillText(s,x,y);h.textAlign='left'};
 // 顔。(x,y,w,h)の枠いっぱいに、顔の高さを合わせて切り抜く。flip:向きを変える
 S.face=(q,x,y,w,H,{flip=false,al=1,z=1}={})=>{const m=q&&face(q.c,q.x,q.n).img;h.save();h.globalAlpha*=al;if(m){const r=w/H,sw=r>1?m.width:m.width*r,sh0=r>1?m.height/r:m.height,zw=sw/z,zh=sh0/z,sx=(m.width-zw)/2,sy=clamp(m.height*.36-zh*.42,0,m.height-zh);if(flip){h.translate(x+w,y);h.scale(-1,1);h.drawImage(m,sx,sy,zw,zh,0,0,w,H)}else h.drawImage(m,sx,sy,zw,zh,x,y,w,H)}else{h.fillStyle='#2b302c';h.fillRect(x,y,w,H);D.icon(h,'general',x+w/2,y+H/2,Math.min(w,H)*.8,'#c4a96f')}h.restore()};
 S.at=s=>{if(!view)return{x:S.W*(s?.75:.25),y:S.H*.6};const q=view.at(s),[x,y]=view.toS(q.x,q.y);return{x,y:y-14}};
 S.gy=()=>view?view.toS(0,view.HZ)[1]:S.H*.4;
 S.add=c=>{c.t=c.t??0;c.ci=0;c.cue=(c.cue||[]).slice().sort((a,b)=>a[0]-b[0]);S.clips.push(c);return c};
 S.busy=()=>S.clips.length>0;
 // 全部やめる。絵も粒も、これから鳴るはずの音も残さない
 S.clear=()=>{S.clips.length=0;for(const p of pool)p.on=false;live=0;fl=null;S.jolt=0;if(view)view.reset();paintOff();box.classList.remove('mono');mono=false;setZoom(1)};
 const paintOff=()=>{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,S.W,S.H);h.setTransform(1,0,0,1,0,0);h.clearRect(0,0,hi.width,hi.height);dirty=false},setZoom=z=>{if(Math.abs(z-zoom)<.002&&z!==1||z===zoom)return;zoom=z;const v=z===1?'':`scale(${z.toFixed(3)})`;lo.style.transform=v;if(view)view.canvas.style.transform=v};
 S.destroy=()=>{S.clear();lo.remove();hi.remove();texts.clear();S.dead=true};
 /* dt 秒進めて描く。返す値:{hold:戦いを止めるか, rate:戦場の時間の速さ} */
 S.step=dt=>{if(S.dead||!fit())return{hold:false,rate:1};S.time+=dt;let hold=false,rate=1,dim=0,mo=false,z=1;
  for(const c of S.clips.slice()){c.t+=dt;while(c.ci<c.cue.length&&c.cue[c.ci][0]<=c.t)c.cue[c.ci++][1](S);if(c.t>=c.d){S.clips.splice(S.clips.indexOf(c),1);c.end&&c.end()}}
  const L=S.clips.filter(c=>c.t>=0);for(const c of S.clips)if(c.hold)hold=true;
  if(view){const a=view.act;a.sp[0]=a.sp[1]=1;a.off[0]=a.off[1]=0;a.flank[0]=a.flank[1]=0;a.ghost[0]=a.ghost[1]=0;a.glow[0]=a.glow[1]=null;a.hold=hold;a.front=S.clips.some(c=>c.front);const U=L.filter(c=>c.under);a.under=U.length?c=>{for(const u of U)u.under(c,u.t)}:null}
  for(const c of L){if(c.rate)rate=Math.min(rate,c.rate(c.t));if(c.dim)dim=Math.max(dim,c.dim(c.t));if(c.mono&&c.mono(c.t))mo=true;if(c.zoom)z=Math.max(z,c.zoom(c.t));if(c.act&&view)c.act(view.act,c.t)}
  if(mo!==mono){mono=mo;box.classList.toggle('mono',mo)}setZoom(O.calm?1:z);stepP(dt);if(fl){fl.t+=dt;if(fl.t>=fl.l)fl=null}S.jolt=Math.max(0,S.jolt-dt*22);
  if(!L.length&&!live&&!fl){if(dirty)paintOff();return{hold,rate}}
  dirty=true;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,S.W,S.H);h.setTransform(dpr,0,0,dpr,0,0);h.globalAlpha=1;h.clearRect(0,0,S.w,S.h);
  if(dim>0){g.fillStyle=`rgba(10,9,8,${dim})`;g.fillRect(0,0,S.W,S.H)}
  for(const c of L)if(c.low){g.save();c.low(g,c.t,S);g.restore()}drawP();
  const j=S.jolt;if(j>.4)h.translate(rnd(-j,j)*.7,rnd(-j,j)*.5);for(const c of L)if(c.top){h.save();c.top(h,c.t,S);h.restore()}
  if(fl){g.globalAlpha=fl.a*(1-fl.t/fl.l)**1.500;g.fillStyle=fl.c;g.fillRect(0,0,S.W,S.H);g.globalAlpha=1}
  return{hold,rate}};
 S.stats=()=>({clips:S.clips.length,parts:live,texts:texts.size,mono,zoom});
 return S}
// 時間の進み方。確かめる道具(tools/battlefx-test.html)が、止める・遅くする・少しずつ進めるのに使う。ふだんは等速
const ctl={rate:1,add:0},tick=d=>{const x=d*ctl.rate+ctl.add;ctl.add=0;return x};
WU.fx={ctl,tick,LEVEL,opt,stage,RAR,OWN,FOE,INK,TTL,BODY,NUM,D,E3,seg,fade,clamp,rnd,pick,TAU,world:worldIn,face,flag};
})(globalThis);
