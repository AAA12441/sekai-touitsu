// 必殺技の名乗り・大成功・相打ち・技ごとの攻撃と、1つの戦いの演出の進行
// 成功か大成功かは engine.js の結果(res.tac)をそのまま使う。ここでは引き直さない
(function(G){'use strict';const WU=G.WU,F=WU.fx,{RAR,OWN,FOE,INK,D,E3,seg,fade,clamp,rnd,pick,TAU,M}=F,R=Math.round,PS=WU.PS;
const GOLD='#ffd257',WHT='#fff6df',RED='#ff5340',GM=['#fffbe0','#ffd257','#b8761a','#fff0b4'],BM=['#fffbe0','#ffd257','#d8371f','#ffe9a0'],FM=['#fff4ec','#ffb39a','#c23a26','#ffdccd'],SIDE=[{a:'#0c2526',b:'#1d5450',l:'#ffd98a',e:'#6fd6c2',m:GM},{a:'#2c080a',b:'#7a1c16',l:'#ff8a5c',e:'#ff5a3c',m:FM}];
/* ---- 名乗りの帯 ---- o={mine,g:{c,x,n,nm},ty:技,y0,y1,sl:傾き,big,vs}  時刻 t は0〜。出る .12〜.42、技名 .45、光 .85、去る d-.16 */
function band(S,h,o,t,d){const w=S.w,C=SIDE[o.mine?0:1],f=o.mine?1:-1,H=o.y1-o.y0,cal=S.O.calm,q=cal?seg(t,0,.1):E3.out5(seg(t,.1,.4)),out=E3.in(seg(t,d-.17,d)),yc=(o.y0+o.y1)/2,hh=H*q*(1-out*.85),sl=o.sl,T=o.big?RAR.UR:null,sp=WU.TAC[o.ty].sp,vs=o.vs;if(q<=.01)return;
 h.save();h.translate(cal?0:out*f*w*.5,0);h.globalAlpha=1-out*.6;const edge=(k,dy=0)=>[[-60,(k<0?yc-hh/2:yc+hh/2)+sl+dy],[w+60,(k<0?yc-hh/2:yc+hh/2)-sl+dy]],a=edge(-1),b=edge(1);
 h.save();h.beginPath();h.moveTo(...a[0]);h.lineTo(...a[1]);h.lineTo(...b[1]);h.lineTo(...b[0]);h.closePath();const gr=h.createLinearGradient(f>0?0:w,0,f>0?w:0,0);gr.addColorStop(0,o.big?'#6e120d':C.b);gr.addColorStop(.55,C.a);gr.addColorStop(1,o.big?'#5a3a08':C.a);h.fillStyle=gr;h.fill();h.clip();
 // 国旗を、地の色に沈めて敷く
 const fl=F.flag(o.g.n);if(fl.complete&&fl.width){h.save();h.globalAlpha*=.2;const fw=w*.72,fh=fw*fl.height/fl.width;h.transform(1,-sl/w*2,0,1,0,sl);h.drawImage(fl,f>0?w-fw:0,yc-fh/2,fw,fh);h.restore()}
 const pw=Math.min(w*(vs?.42:.46),H*1.02),px=f>0?pw*.52:w-pw*.52;
 // 顔のうしろの集中線
 if(!cal){h.save();h.globalAlpha*=o.big?.55:.34;h.fillStyle=o.big?GOLD:C.l;h.beginPath();const n=S.O.lite?16:38,v=(t*18)|0;for(let i=0;i<n;i++){const z0=Math.sin(i*91.7+v*3.1)*43758.5,z=z0-Math.floor(z0),u=(i+z)/n*TAU,l=w*1.3,r=H*(.38+z*.2),k=.006+z*.016;h.moveTo(px+Math.cos(u)*r,yc+Math.sin(u)*r);h.lineTo(px+Math.cos(u-k)*l,yc+Math.sin(u-k)*l);h.lineTo(px+Math.cos(u+k)*l,yc+Math.sin(u+k)*l)}h.fill();h.restore()}
 // 肖像。画面の外から突っ込み、止まったあともわずかに寄り続ける
 const pq=cal?1:E3.back(seg(t,.16,.42)),X=f>0?-pw*1.2*(1-pq):w-pw+pw*1.2*(1-pq),sk=H*.16;h.save();h.beginPath();h.moveTo(X-(f>0?60:0)+(f>0?0:sk),yc-H*.7);h.lineTo(X+pw+(f>0?sk:60),yc-H*.7);h.lineTo(X+pw-(f>0?sk:-60),yc+H*.7);h.lineTo(X-(f>0?60:sk),yc+H*.7);h.closePath();h.clip();const ph=H*1.16,z=1+(cal?0:.09*seg(t,.4,d));S.face(o.g,X-sk,yc-ph*.5+H*.06,pw+sk*2,ph,{flip:!o.mine,z});
 h.restore();const ex=f>0?X+pw:X,ln=(c,k,g)=>{h.strokeStyle=c;h.lineWidth=k;h.beginPath();h.moveTo(ex+f*g+sk,yc-H*.7);h.lineTo(ex+f*g-sk,yc+H*.7);h.stroke()};ln(o.big?GOLD:C.l,4,0);ln(o.big?'#d8371f':C.e,2,6);
 // 言葉。名前・技名・種類
 const tx=f>0?pw+sk*.55+10:w-pw-sk*.55-10,tw=w-pw-sk*.55-24,ax=f>0?0:1,nq=cal?1:E3.out5(seg(t,.4,.52)),fy=H*(o.big&&!vs?.3:.27);h.save();h.globalAlpha*=nq;const tz=Math.min(16,H*.11);S.say(`${o.mine?'':'敵将 '}${o.g.nm}`,tx+(1-nq)*f*40,yc-fy-(o.mine?1:-1)*0,tz+1,'#f7f0df',{ax,max:tw,edge:'#0008'});h.restore();
 const cx=f>0?tx+13:tx-13,ny=yc-H*(o.big&&!vs?.045:.0);let nz=S.fitZ(sp,Math.min(H*.36,62),tw+6);const e=S.text(sp,nz,o.big?BM:C.m,{edge:o.big?'#3a0806':INK,ew:o.big?.16:.13}),sq=seg(t,.45,.6),sc=cal?1:1+1.7*(1-E3.out5(sq)),pad=nz*.22;
 if(sq>0||cal){if(!cal&&sq<1)for(let i=2;i>0;i--)S.put(e,tx-f*pad+f*i*18*(1-sq),ny,{ax,al:.22,sc:sc*1.05,sk:-.14});S.put(e,tx-f*pad,ny,{ax,sc,sk:-.14,al:cal?1:seg(t,.45,.5),sh:seg(t,.8,1.12)});
  // 名前の下の金の線
  const lq=E3.out(seg(t,.55,.8));h.fillStyle=o.big?GOLD:C.l;h.fillRect(f>0?tx:tx-tw*lq,ny+nz*.62,tw*lq,2)}
 if(!vs&&(t>.55||cal)){const y=yc+H*(o.big&&!vs?.2:.3);h.save();h.globalAlpha*=seg(t,.55,.7);D.icon(h,'k_'+o.ty,cx,y,24,o.big?GOLD:C.l);S.say(`必殺技・${WU.TAC[o.ty].n}`,cx+f*17,y+1,14,o.big?GOLD:C.l,{ax,wt:700,max:tw-34,edge:'#0008'});h.restore()}
 // 溜めの光
 const gq=seg(t,.84,1.08);if(gq>0&&gq<1&&!cal){h.save();h.globalCompositeOperation='lighter';h.globalAlpha=.34*Math.sin(gq*Math.PI);h.fillStyle=o.big?'#ff9a3c':C.e;h.fillRect(0,o.y0-40,w,H+80);h.restore()}h.restore();
 // 縁。光が端から端へ走る
 for(const[L,k]of[[a,-1],[b,1]]){const c1=o.big?GOLD:C.l;D.line(h,L[0][0],L[0][1],L[1][0],L[1][1],INK,8);D.line(h,L[0][0],L[0][1],L[1][0],L[1][1],c1,o.big?5:3);D.line(h,L[0][0],L[0][1]+k*7,L[1][0],L[1][1]+k*7,o.big?'#d8371f':C.e,2);const u=(t*1.6+(k>0?.4:0))%1,X0=(f>0?u:1-u)*w,Y=L[0][1]+(L[1][1]-L[0][1])*(X0+60)/(w+120);h.fillStyle=WHT;h.fillRect(X0-34,Y-2,68,4)}
 h.restore()}
// 大成功の判。縁は金、字は赤い地に抜く
function stamp(S,h,x,y,z,t,at){const q=seg(t,at,at+.13);if(q<=0)return;const e=S.text('大成功',z,BM,{edge:'#5a0d08',ew:.2}),sc=S.O.calm?1:1+2.4*(1-E3.out5(q)),k=1+.03*Math.sin((t-at)*18)*Math.max(0,1-(t-at)*3);h.save();h.translate(x,y);h.rotate(-.07);h.scale(sc*k,sc*k);h.globalAlpha*=Math.min(1,q*2);const w=e.w*.5+4,H=z*.74;D.poly(h,[[-w-14,-H],[w+4,-H],[w+14,H],[-w-4,H]],'#8c140d',GOLD,3);D.poly(h,[[-w-6,-H+6],[w-1,-H+6],[w+6,H-6],[-w+1,H-6]],null,'#ffd25799',1);S.put(e,0,0,{ax:.5,sh:seg(t,at+.25,at+.6)});h.restore()}
/* 名乗り(1人)。大成功は長く、大きく */
function cutin(S,o){const big=o.big,d=big?1.620:1.260,cal=S.O.calm,Hb=()=>Math.min(S.h*(big?.62:.52),big?300:236),lay=()=>{const H=Hb(),y=S.h*.47;return{...o,y0:y-H/2,y1:y+H/2,sl:(o.mine?1:-1)*S.w*.045}},c=()=>[S.W/2,S.H*.47],f=o.mine?1:-1;
 return{name:'cutin',d,hold:true,front:true,rate:t=>cal?0:t<.15?.3:.05,dim:t=>.68*Math.min(E3.out(seg(t,0,.18)),1-seg(t,d-.2,d)),mono:t=>big&&t>.02&&t<.24,zoom:t=>1+.07*E3.out(seg(t,0,.4))*(1-seg(t,d-.2,d)),
  low(g,t){const q=seg(t,.02,.2),W=S.W,H=S.H;if(q>0&&q<1&&!cal){g.globalAlpha=1-q;const y=H*.47;g.fillStyle=big?GOLD:WHT;g.fillRect(R(f>0?0:W*(1-E3.out(q*1.4))),R(y-2),R(W*E3.out(q*1.4)),q<.5?5:2)}if(!cal){g.globalAlpha=.2*fade(t/d,.2,.85);D.speed(g,W,0,H,18*S.O.k+4,o.mine?'#bfe9df':'#ffb9a4',t,f)}
   if(big){const z=E3.out(seg(t,.98,1.5));if(z>0&&z<1){g.globalAlpha=1-z;D.ring(g,W/2,H*.5,z*W*.9,GOLD,9*(1-z)+2,.8);D.ring(g,W/2,H*.5,z*W*.66,'#ff5a3c',6*(1-z)+1,.8)}}},
  top(h,t){band(S,h,lay(),t,d);if(big){const l=lay(),H=l.y1-l.y0,z=Math.min(S.w*.115,H*.2,46);h.globalAlpha=1-seg(t,d-.14,d);stamp(S,h,S.w*(o.mine?.7:.3),l.y1-H*.1,z,t,.96)}},
  cue:[[0,()=>S.snd('fxslash')],[.03,()=>{if(big)S.flash('#ff5a2c',.4,.25)}],[.42,()=>S.snd('fxcut')],[.47,()=>{S.shake(big?6:4);S.flash(big?GOLD:o.mine?'#fff3cf':'#ffd0bd',.38,.16);S.burst(S.W*(o.mine?.68:.32),S.H*.47,big?46:28,[WHT,GOLD,o.mine?'#8fe6d2':'#ff6a4a'],{v:260,l:.5,g:160,r:30,ry:6,tail:.02})}],...(big?[[.94,()=>S.snd('fxbig')],[.98,()=>{S.shake(9);S.flash('#ffd257',.5,.25);S.burst(S.W/2,S.H*.62,80,[WHT,GOLD,'#ff6a2c'],{v:360,l:.8,g:220,r:20,tail:.02})}]]:[])]}}
/* 両軍の必殺技がぶつかる名乗り */
function versus(S,A,B){const big=A.big||B.big,d=big?1.900:1.560,cal=S.O.calm,lay=()=>{const H=Math.min(S.h*.86,430),y=S.h*.49,sl=S.w*.07;return[H,y,sl]};
 return{name:'versus',d,hold:true,front:true,rate:t=>cal?0:t<.15?.22:.02,dim:t=>.74*Math.min(E3.out(seg(t,0,.16)),1-seg(t,d-.2,d)),mono:t=>big&&t>.02&&t<.22,zoom:t=>1+.06*E3.out(seg(t,0,.4))*(1-seg(t,d-.2,d)),
  low(g,t){const z=E3.out(seg(t,1.02,1.5)),x=S.W/2,y=S.H*.49;if(z>0&&z<1){g.globalAlpha=1-z;D.ring(g,x,y,z*S.W*.85,WHT,9*(1-z)+2,.7);D.ring(g,x,y,z*S.W*.6,GOLD,6*(1-z)+1,.7)}},
  top(h,t){const[H,y,sl]=lay();band(S,h,{...A,vs:1,y0:y-H/2,y1:y-3,sl},t,d);band(S,h,{...B,vs:1,y0:y+3,y1:y+H/2,sl},t,d);const o=1-seg(t,d-.16,d);h.globalAlpha=o;
   // 境目の火花と VS
   const q=E3.out(seg(t,.3,.5));if(q>0&&!cal){for(let i=0;i<(S.O.lite?1:3);i++)D.zig(h,S.w*(.5-.55*q),y+sl*q,S.w*(.5+.55*q),y-sl*q,[WHT,GOLD,'#ff7a4a'][i],[2,3,1.500][i],i+((t*16)|0),13,[7,12,18][i])}
   const v=seg(t,.62,.76);if(v>0){const z=Math.min(S.w*.2,H*.2,84),e=S.text('VS',z,BM,{font:F.NUM,wt:600,edge:INK,ew:.16}),k=cal?1:1+2*(1-E3.out5(v)),hit=t>1?1+.14*Math.max(0,1-(t-1)*4):1;S.put(e,S.w/2,y,{ax:.5,sc:k*hit,sk:-.14,al:Math.min(1,v*2),sh:seg(t,1.02,1.4)})}
   const z=Math.min(S.w*.085,30);if(A.big)stamp(S,h,S.w*.81,y-H*.085-sl*.55,z,t,1.120);if(B.big)stamp(S,h,S.w*.25,y+H*.405+sl*.5,z,t,1.120)},
  cue:[[0,()=>S.snd('fxslash')],[.42,()=>S.snd('fxcut')],[.47,()=>{S.shake(4);S.burst(S.W*.65,S.H*.3,18,[WHT,GOLD],{v:220,l:.4});S.burst(S.W*.35,S.H*.68,18,[WHT,'#ff6a4a'],{v:220,l:.4})}],[1,()=>S.snd(big?'fxbig':'fxhit')],[1.02,()=>{S.shake(big?9:7);S.flash('#fff0c0',.5,.24);S.burst(S.W/2,S.H*.49,big?90:60,[WHT,GOLD,'#ff6a2c'],{v:340,l:.75,g:200,tail:.02})}]]}}

/* ---- 技ごとの攻撃 ---- 本物の戦場の上で動かす。位置は戦場の座標で決め、描くときに画面の点へ直す */
// 火球の粒。2ドット刻みの丸を色と大きさごとに1度だけ作って使い回す。lv は網点の抜け方(0=べた 1=市松 2=まばら)
const PUFF=new Map(),NC=['#2b2738','#6b2a1c','#d2521a','#ff9a2e','#ffd968','#fffbe0'];
function puff(n,j,lv){const id=n*24+j*3+lv;let e=PUFF.get(id);if(e)return e;e=document.createElement('canvas');e.width=e.height=n*2;const g=e.getContext('2d');g.fillStyle=NC[j];
 for(let y=0;y<n;y++){const v=y+.5-n/2,h=Math.sqrt(Math.max(0,n*n/4-v*v)),a=R(n/2-h),b=R(n/2+h);if(!lv)g.fillRect(a*2,y*2,(b-a)*2,2);else for(let x=a;x<b;x++)if(lv===1?!(x+y&1):!(x&1||y&1))g.fillRect(x*2,y*2,2,2)}
 PUFF.set(id,e);return e}
// 命中の瞬間の火の芯。大きさ r、進み q(0〜1)。すぐに消え、あとは戦場側の爆発の絵(mega)と煙が引きつぐ
function nova(g,x,y,r,q,s=0){q*=3.4;if(q<=0||q>=1)return;const h=k=>{const v=Math.sin(k*127.1+s*311.7)*43758.5;return v-Math.floor(v)},n=10,grow=E3.out(q*1.9),L=[];for(let i=0;i<n;i++){const u=i*2.4+h(i),d=i?r*(.2+h(i+20)*.68)*grow:0,late=h(i+40)*.2;L.push([x+Math.cos(u)*d,y+Math.sin(u)*d*.72-q*q*r*(.35+h(i+60)*.5),r*(i?.24+h(i+80)*.2:.5)*E3.out((q-late)*2.6),q-late])}
 for(let j=0;j<6;j++)for(const[X,Y,z,p]of L){if(p<=0)continue;const k=z*(1-j*.15)*(1-Math.max(0,p-(.5-j*.085))*(j?4.4:1.5)),m=k<8?R(k):R(k/3)*3;if(m<2)continue;const lv=j?0:p>.6?2:p>.42?1:0;g.drawImage(puff(m,j,lv),R((X-m)/2)*2,R((Y-j*k*.07-m)/2)*2)}}
const W2=(S,p)=>S.view.toS(p.x,p.y);
// 大爆発。戦場の爆発の絵を、中心から外へ少しずつ遅らせて n 個重ねる。a=始まる時刻 side=受ける側 r=広がり
const mega=(S,a,side,n,r)=>Array.from({length:S.O.lite?Math.ceil(n/2):n},(_,i)=>[a+i*.034,()=>{const V=S.view,p=V.at(side),u=i*2.4+1,d=r*Math.sqrt(i/n);V.blast(p.x+Math.cos(u)*d,p.y+Math.sin(u)*d*.55,i<n*.6?2:1)}]);
const ATK={
 rush(S,o){const s=o.mine?0:1,f=o.mine?1:-1,big=o.big,V=S.view,h2=big?1.320:0,d=big?2:1.250,I=[.64,...(big?[1.300]:[])],cal=S.O.calm;let dust=0;const env=()=>[S.at(s),S.at(1-s)];
  return{d,rate:t=>{if(cal)return 1;for(const i of I){if(t>i-.13&&t<i)return .3;if(t>=i&&t<i+.075)return .03}return 1.15},zoom:t=>1+.1*Math.max(0,...I.map(i=>E3.io(seg(t,i-.4,i))*(1-seg(t,i+.1,i+.4)))),
   act(a,t){const e=1-seg(t,d-.3,d),k=E3.out(seg(t,.04,.5));a.flank[s]=-12*k*e;a.sp[s]=1+4.500*k*e;a.off[s]=(56+(big&&t>.8?22:0))*k*e;a.ghost[s]=(big?1:.8)*k*e;a.glow[s]=[big?GOLD:'#ffb35c',.8*k*e]},
   low(g,t){const[A,B]=env(),W=S.W,gy=S.gy(),H=S.H,a=fade(t/d,.05,.72);g.globalAlpha=a*.8;if(!cal)D.speed(g,W,gy-10,H,26*S.O.k+6,big?'#ffd98a':WHT,t,f);
    // 前へ伸びる進軍矢印。突き当たると砕ける
    const q=E3.out(seg(t,0,.5)),o2=1-seg(t,I[0]-.02,I[0]+.16);if(o2>0){g.globalAlpha=o2;for(let i=0;i<(big?5:3);i++){const n=big?5:3,y=A.y+10+(i-(n-1)/2)*(H-gy)*(big?.17:.24);D.arrow(g,A.x-f*70,y,A.x-f*70+f*(Math.abs(B.x-A.x)+50)*q,y,1,i%2?'#ff9a3c':RED,i===(n-1)/2?11:7)}}
    I.forEach((i,k)=>{const z=E3.out(seg(t,i,i+.45));if(z>0&&z<1){const x=B.x-f*20,y=B.y+8;g.globalAlpha=1-z;D.ring(g,x,y,z*W*(k||!big?.62:.4),WHT,10*(1-z)+2,.5);D.ring(g,x,y,z*W*.42,'#ffb13c',7*(1-z)+1,.5);if(z<.4&&!cal){g.globalAlpha=.8*(1-z*2.5);D.rays(g,x,y,26,W*.8,18,WHT,k,.05)}}g.globalAlpha=1;nova(g,B.x-f*14,B.y,(k?58:36)*(S.O.lite?.7:1),seg(t,i+.02,i+.5),k)})},
   cue:[[0,()=>S.snd('fxrush')],...Array.from({length:8},(_,i)=>[.08+i*.07,()=>{const p=V.at(s);for(let j=0;j<(S.O.lite?1:4);j++)V.dust(p.x+rnd(-34,20)*f,V.LY(rnd()),1)}]),...I.flatMap((i,k)=>[[i-.02,()=>S.snd('fxhit')],[i,()=>{const b=V.at(1-s);V.push(1-s,k?20:13);V.shake(big?9:7);S.shake(big?7:5);S.flash('#fff0c8',.42,.18);const[x,y]=W2(S,b);S.burst(x-f*16,y-10,big?70:44,[WHT,GOLD,'#ff8a2e'],{v:320,l:.7,g:240,a:f>0?-.3:Math.PI+.3,w:1.300,tail:.02,ry:30});}],...mega(S,i,1-s,k?7:3,k?34:20),...Array.from({length:big?6:4},(_,j)=>[i+.07+j*.075,()=>{const b=V.at(1-s);V.blast(b.x+f*(j*13-26)+rnd(-5,5),V.LY(((j*.382+k*.21+.12)%1)),j%3===1?1:0);S.shake(2)}])]),...Array.from({length:big?16:9},(_,i)=>[.5+i*.07,()=>{const p=V.at(s);if(!S.O.lite)V.dust(p.x-f*rnd(0,60),V.LY(rnd()),2)}])]}},
 fire(S,o){const s=o.mine?0:1,f=o.mine?1:-1,big=o.big,V=S.view,n=big?9:5,d=big?2.050:1.700,cal=S.O.calm;let P=null;const pts=()=>P||(P=V.spots(1-s,n,()=>rnd())),t0=.5,fl=.42,land=i=>t0+fl+.08+i*(big?.055:.07),fin=land(n)+.06;
  return{d,rate:t=>cal?1:t>t0+fl-.05&&t<t0+fl+.05?.15:t>=fin&&t<fin+.07?.04:1,zoom:t=>1+.06*E3.io(seg(t,.1,.45))*(1-seg(t,t0,t0+.4)),dim:t=>.28*fade(t/(t0+fl),.2,.7),
   act(a,t){a.glow[s]=['#ffb35c',.6*(1-seg(t,.6,1))]},
   low(g,t){const L=pts().map(p=>W2(S,p)),A=S.at(s),W=S.W,H=S.H,gy=S.gy(),k=1-seg(t,land(0)-.06,land(0)+.1);
    if(k>0){g.globalAlpha=k*.85;const B=S.at(1-s);D.radar(g,B.x,B.y+10,Math.min(W*.3,100)*E3.out(seg(t,0,.25)),t,'#ff7a5a',.5);L.forEach(([x,y],i)=>{const q=E3.out(seg(t,i*.035,.24+i*.035));if(q<=0)return;const lk=t>.36+i*.012;g.globalAlpha=k*q;D.reticle(g,x+(1-q)*50*(i%2?1:-1),y-8-(1-q)*40,(big?18:15)+(1-q)*26,lk?RED:GOLD,t*4*(1-seg(t,.3,.4)),2);if(lk)D.lock(g,x,y-8,(big?22:19)+4*(1-seg(t,.36,.46)),RED,3)})}
    // 砲弾。煙の尾を引いて山なりに落ちる
    g.globalAlpha=1;L.forEach(([x,y],i)=>{const a0=t0+i*.018,q=clamp((t-a0)/(land(i)-a0));if(q<=0||q>=1)return;const x0=A.x-f*(W*.12+i%3*10),y0=A.y+6-(i%4)*10,ht=Math.min(gy*.9+40,170)+i*5,N=S.O.lite?5:13;for(let j=N;j>=0;j--){const u=q-j*.018;if(u<=0)continue;const X=x0+(x-x0)*u,Y=y0+(y-y0)*u-Math.sin(u*Math.PI)*ht;if(!j){g.globalAlpha=1;g.fillStyle=INK;g.fillRect(R(X)-7,R(Y)-7,14,14);g.fillStyle='#ff9a2e';g.fillRect(R(X)-5,R(Y)-5,10,10);g.fillStyle='#fff3b0';g.fillRect(R(X)-3,R(Y)-3,6,6)}else{g.globalAlpha=.9*(1-j/N);g.fillStyle=j<3?'#ffb04a':j%2?'#d6cfc4':'#a79f95';const z=5+j*.5;g.fillRect(R(X-z/2),R(Y-z/2+j*.4),R(z),R(z))}}});
    g.globalAlpha=1;L.forEach(([x,y],i)=>{const z=seg(t,land(i),land(i)+.3);if(z>0&&z<1){g.globalAlpha=1-z;D.ring(g,x,y,z*46,WHT,3);g.globalAlpha=1}});
    const B=S.at(1-s),z=seg(t,fin,fin+.55);nova(g,B.x,B.y-4,big?W*.24:W*.14,z,3);if(z>0&&z<1){const e=E3.out(z);g.globalAlpha=1-e;D.ring(g,B.x,B.y+8,e*W*(big?.85:.6),WHT,9*(1-e)+2,.45);D.ring(g,B.x,B.y+8,e*W*(big?.6:.4),'#ff8a2e',6*(1-e)+1,.45);g.globalAlpha=1}},
   cue:[[0,()=>S.snd('fxlock')],[t0-.04,()=>S.snd('fxvolley')],[t0,()=>{const p=V.at(s);V.recoil(s);S.shake(3);const[x,y]=W2(S,p);S.burst(x-f*S.W*.1,y-8,26,['#fff3b0','#ffae3c','#cfc6ba'],{v:170,a:f>0?-1:Math.PI+1,w:.8,l:.5,ry:26});for(let i=0;i<(S.O.lite?1:5);i++)V.dust(p.x-f*rnd(20,50),V.LY(rnd()),1)}],...Array.from({length:n},(_,i)=>[land(i),()=>{const p=pts()[i];V.blast(p.x,p.y,i%2?1:2);S.shake(big?5:4);if(i%2===0)S.snd('fxboom');const[x,y]=W2(S,p);S.burst(x,y-6,14,['#ffcf5a','#ff7a2a','#5b4a46'],{v:190,l:.7,g:240})}]),...Array.from({length:S.O.lite?3:big?14:8},(_,i)=>[land(i%n)+.22+i*.03,()=>{const p=pts()[i%n];V.smoke(p.x+rnd(-8,8),p.y)}]),...(big?[.16,.3,.46]:[.2]).map(z=>[fin+z,()=>{const p=pick(pts());V.blast(p.x+rnd(-14,14),p.y+rnd(-6,6),big?1:0)}]),[fin-.02,()=>S.snd('fxblast')],...mega(S,fin,1-s,big?11:6,big?46:30),[fin,()=>{const p=V.at(1-s);if(!S.O.lite)for(let i=0;i<6;i++)V.smoke(p.x+rnd(-44,44),p.y+rnd(-18,18));V.push(1-s,big?13:8);V.duck(1-s);S.shake(big?10:7);V.shake(big?11:8);S.flash('#ffd9a0',.5,.24);const[x,y]=W2(S,p);S.burst(x,y,big?90:54,['#fff0a0','#ffb13c','#ff6a2c','#5b4a46'],{v:360,l:1,g:260,tail:.015})}]]}},
 ambush(S,o){const s=o.mine?0:1,f=o.mine?1:-1,big=o.big,V=S.view,d=big?2.050:1.480,cal=S.O.calm,nr=big?3:1,dirs=big?10:6,cv=.96,ct=big?1.440:1.140;let P=null;const pts=()=>P||(P=V.spots(1-s,big?7:5,()=>rnd()));
  const from=(i,B)=>{const u=(i+.5)/dirs*TAU;return[B.x+Math.cos(u)*S.W*.46,B.y+Math.sin(u)*(S.H-S.gy())*.52]};
  return{d,rate:t=>cal?1:t<.6?.5:t>ct-.12&&t<ct?.2:t>=ct&&t<ct+.075?.03:1,dim:t=>.42*Math.min(seg(t,0,.15),1-seg(t,ct,ct+.2)),zoom:t=>1+.09*E3.io(seg(t,.3,ct))*(1-seg(t,ct+.1,d)),
   act(a,t){const k=E3.io(seg(t,.2,.62))*(1-seg(t,d-.35,d));if(k>0){a.sp[s]=1+1.5*k;a.flank[s]=(big?64:46)*k;a.off[s]=-6*k}a.glow[s]=['#8fe0b8',.7*fade(t/d,.1,.7)];a.glow[1-s]=[RED,.75*Math.min(seg(t,.12,.3),1-seg(t,ct,ct+.2))]},
   low(g,t){const A=S.at(s),B=S.at(1-s),W=S.W,H=S.H,gy=S.gy(),k=1-seg(t,ct,ct+.22);
    // 戦場が作戦図に変わる
    if(k>0){g.globalAlpha=k*.6;D.grid(g,W,gy,H,'#7fe0c0',E3.out(seg(t,0,.3)));const sy=gy+(H-gy)*seg(t,.02,.4);if(t<.4){g.fillStyle='#bff5e0';g.fillRect(0,R(sy),W,3)}g.globalAlpha=k;pts().forEach((p,i)=>{const[x,y]=W2(S,p),q=E3.back(seg(t,.12+i*.03,.3+i*.03));if(q>0){D.poly(g,[[x,y-34*q],[x-7,y-46*q],[x+7,y-46*q]],RED,INK,2);D.lock(g,x,y-12,14*q,RED,2)}});
     // 左右から回り込む道と、退路を断つ線
     const w=E3.io(seg(t,.22,.68)),x1=B.x+f*Math.min(54,W*.13),dy=(H-gy)*.34;for(const j of[1,-1])for(let i=0;i<(big?2:1);i++)D.arrow(g,A.x-f*10,A.y,x1-f*i*46,B.y+j*(dy*.55-i*8),w,i?'#7fe0c0':GOLD,i?5:8,j*f*.42);const r=E3.out5(seg(t,.6,.78));if(r>0){D.line(g,x1+f*12,B.y-dy*.9*r,x1+f*12,B.y+dy*.9*r,INK,9);D.line(g,x1+f*12,B.y-dy*.9*r,x1+f*12,B.y+dy*.9*r,RED,5);for(let i=-1;i<2;i++){const y=B.y+i*dy*.5*r;D.line(g,x1+f*12-6,y-6,x1+f*12+6,y+6,WHT,3);D.line(g,x1+f*12+6,y-6,x1+f*12-6,y+6,WHT,3)}}}
    // 四方からの射撃と、縮む包囲の輪
    if(t>.72&&t<ct)for(let i=0;i<dirs;i++){const[x,y]=from(i,B),q=((t-.72)*5+i*.31)%1,X=x+(B.x-x)*q,Y=y+(B.y-y)*q;g.globalAlpha=1;D.line(g,X,Y,X+(x-B.x)*.1,Y+(y-B.y)*.1,'#ffe37a',3);if(q<.3){D.star(g,x,y,10,'#fff3b0',null,i,4,.3);D.disc(g,x,y,3,'#ff9a2e')}}
    for(let i=0;i<nr;i++){const q=E3.in(seg(t,.7+i*.1,ct)),r=(1-q)*W*(.5+i*.1)+10;if(t>.7+i*.1&&t<ct){g.globalAlpha=.95;D.ring(g,B.x,B.y+4,r,INK,9,.62);D.ring(g,B.x,B.y+4,r,i%2?RED:GOLD,5,.62)}}
    const z=E3.out(seg(t,ct,ct+.5));if(z>0&&z<1){g.globalAlpha=1-z;D.ring(g,B.x,B.y+4,z*W*(big?.85:.62),WHT,10*(1-z)+2,.55);D.ring(g,B.x,B.y+4,z*W*.45,GOLD,7*(1-z)+1,.55);g.globalAlpha=1}nova(g,B.x,B.y,big?W*.2:W*.115,seg(t,ct,ct+.5),1);if(big)for(let i=0;i<4;i++){const u=i*TAU/4+.7;nova(g,B.x+Math.cos(u)*W*.15,B.y+Math.sin(u)*W*.09,30,seg(t,ct+.08+i*.05,ct+.5+i*.05),i)}},
   cue:[[0,()=>S.snd('fxlock')],[.45,()=>V.duck(1-s)],[.6,()=>S.snd('fxring')],[.74,()=>S.snd('fxguns')],...Array.from({length:big?7:4},(_,i)=>[.8+i*.085,()=>{const p=pts()[i%pts().length];V.blast(p.x+rnd(-8,8),p.y,i%2)}]),[ct-.02,()=>S.snd('fxblast')],...mega(S,ct,1-s,big?8:4,big?38:24),[ct,()=>{const p=V.at(1-s);V.push(1-s,big?9:5);V.duck(1-s);V.shake(big?11:8);S.shake(big?9:6);S.flash('#eafff2',.45,.22);const[x,y]=W2(S,p);S.burst(x,y,big?80:50,[WHT,GOLD,'#ff7a3c','#8fe0b8'],{v:330,l:.8,g:180,tail:.02})}],
    // 輪の外側から内側へ、順に崩れる
    ...Array.from({length:big?7:3},(_,i)=>[ct+.07+i*.065,()=>{const p=V.at(1-s),u=i*2.4,r=(1-i/8)*46;V.blast(p.x+Math.cos(u)*r,p.y+Math.sin(u)*r*.6,big&&i%2===0?1:0)}])]}}};

/* ---- 1つの戦いの進行 ----
   box:絵を重ねる場所 view:戦場 o={r:戦いの結果, meA, D:戦いの長さ}。t は戦いの時計(必殺技の名乗りのあいだは進まない) */
F.direct=(box,view,o)=>{const S=F.stage(box,view),O=S.O,{r,meA}=o,g=r.gen||{},tac=r.tac,man=k=>({...g[k],n:r[k]}),mine=k=>(k==='a')===meA,sps=tac?['a','d'].filter(k=>tac['s'+k]&&g[k]):[],start=[];S.terr=WU.M?WU.M[r.t].t:'p';let lead=0;
 // 顔と国旗は、先に読んでおく
 for(const k of['a','d'])if(g[k]){F.face(g[k].c,g[k].x,r[k]);F.flag(r[k])}
 if(O.sp&&sps.length){const L=sps.map(k=>({mine:mine(k),g:man(k),ty:tac['s'+k],big:!!tac['b'+k]})).sort((a,b)=>b.mine-a.mine),c=L.length>1?versus(S,L[0],L[1]):cutin(S,L[0]);S.add(c);L.forEach((q,i)=>{const a=ATK[q.ty](S,q);a.name=q.ty;a.front=true;a.t=-(c.d-.1)-i*.3;S.add(a);lead=Math.max(lead,a.d+i*.3)})}
 // 効いたパッシブを、見せる時と軍ごとにまとめる。同じ時なら、いちばん高いレア度を主役にする
 const Q=[];if(O.pas)for(const k of['a','d']){const G1={};for(const e of r.fx||[])if(e.side===k&&g[k])(G1[F.PHASE(e,!!tac['s'+k])]=G1[F.PHASE(e,!!tac['s'+k])]||[]).push(e);let free=0;const rank=e=>PS.RAR.indexOf(PS.BY[e.id].rarity);for(const ph of['sp','open','tac','atk','def','und','loss','end']){const L=G1[ph];if(!L)continue;L.sort((a,b)=>rank(b)-rank(a));const at=Math.max(free,ph==='sp'?.05:ph==='end'?o.D-1.050:F.WHEN[ph]+lead*.85),ex=(L.length-1)*.28;Q.push({at,k,ph,L,ex});free=at+Math.max(.95,F.DUR[PS.BY[L[0].id].rarity]+.05)+ex+.05}}
 // 両軍が重なるときは、少しずらす
 Q.sort((a,b)=>a.at-b.at||(mine(b.k)-mine(a.k)));for(let i=1;i<Q.length;i++){const p=Q[i-1],n=S.h<330?Math.max(.95,F.DUR[PS.BY[p.L[0].id].rarity])+p.ex-.05:.22;if((S.h<330||Q[i].k!==p.k)&&Q[i].at-p.at<n)Q[i].at=p.at+n} // 戦場が低い画面では、札で埋まらないよう1つずつ
 let done=false;const seen=[];
 return{S,seen,plan:Q,busy:()=>S.busy()||Q.length>0&&!done,step(dt,t){if(!done)while(Q.length&&Q[0].at<=t){const q=Q.shift(),m=mine(q.k),other=S.clips.some(c=>c.side!==undefined&&c.side!==q.k)||Q.some(z=>z.k!==q.k&&z.at-q.at<.9);S.add(Object.assign(F.passClip(S,q.L[0],m,man(q.k),{ex:q.ex,subs:q.L.slice(1),room:S.h*(other?.5:.75)}),{side:q.k}));seen.push(...q.L.map(e=>e.id))}return S.step(dt)},
  // 飛ばす。残りもすべてやめる
  skip(){done=true;Q.length=0;S.clear()},destroy(){done=true;Q.length=0;S.destroy()}}};
Object.assign(F,{cutin,versus,ATK,stamp,nova});
})(globalThis);
