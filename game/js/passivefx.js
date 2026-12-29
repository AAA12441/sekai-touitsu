// パッシブスキルの発動演出。150種類それぞれの絵の組み合わせ、レア度ごとの見せ方、発動の順番
// どのスキルが効いたかは engine.js の attack が res.fx に書いたものだけを使い、ここでは条件も効果も計算しない
(function(G){'use strict';const WU=G.WU,F=WU.fx,{RAR,OWN,FOE,INK,D,E3,seg,fade,clamp,rnd,pick,TAU}=F,R=Math.round,PS=WU.PS;
const BODY1=F.BODY,RED='#ff5340',GOLD='#ffd257',WHT='#fff6df',BLU='#7fc8ff',GRN='#9fe08a',RANK=['N','R','SR','SSR','UR'];
/* ---- 絵の題材 ----
   e={A:味方(効果を受ける側)の真ん中, B:相手の真ん中, f:向き, T:レア度の色, W,H,gy:地平線, k:粒の多さ, terr:地形, S:舞台, n:何番目の題材か}
   p:0〜1の進み a:濃さ(出入りで薄くなる) s:秒 v:「:」のあとの指定 */
const M={
 // 攻撃:進軍矢印・銃口の光・突き破る
 arrows(g,e,p,a,s,v){const n=parseInt(v)||1,wd=v.endsWith('w')?2:1;for(let i=0;i<n;i++){const o=(i-(n-1)/2)*34*wd;D.arrow(g,e.A.x+e.f*4,e.A.y+o,e.B.x-e.f*22,e.B.y+o*(wd===2?.8:.35),E3.out(seg(p,i*.07,.5+i*.07)),e.red,n>2?5:7,.08*(i-(n-1)/2))}},
 wedge(g,e,p,a,s){const x=e.A.x+e.f*(20+E3.out(p)*(Math.abs(e.B.x-e.A.x)*.75));for(let i=0;i<3;i++){g.globalAlpha=a*(1-i*.28);D.poly(g,[[x-e.f*(i*24+26),e.A.y-26+i*4],[x-e.f*i*24+e.f*16,e.A.y],[x-e.f*(i*24+26),e.A.y+26-i*4],[x-e.f*(i*24+12),e.A.y]],i?e.T.e:e.red,INK,2)}},
 muzzle(g,e,p,a,s){for(let i=0;i<7;i++){if((p*3+i*.37)%1>.32)continue;const x=e.A.x+e.f*(18+(i*13)%22),y=e.A.y-42+i*15,r=6+(i*7)%5;D.poly(g,[[x,y-3],[x+e.f*r*2.2,y],[x,y+3]],'#fff3b0');D.poly(g,[[x,y-r*.7],[x+e.f*r,y],[x,y+r*.7]],'#ffae3c')}},
 crack(g,e,p,a,s,v){const n=+v||1,q=E3.out(seg(p,.25,.7)),x=e.B.x-e.f*24,b=15;for(let j=0;j<4;j++)for(let i=0;i<3;i++){const k=(i*7+j*13)%10/10,d=q*(18+k*26)*n*.6;g.fillStyle=(i+j)%2?'#a89a86':'#867a69';const X=x+(i-1)*b+(j%2?5:0)+e.f*d,Y=e.B.y-20+j*11-q*k*22+q*q*24*k;g.fillRect(R(X-6),R(Y-4),R(12*(1-q*.35)),R(9*(1-q*.35)))}if(q>0&&q<1)for(let i=0;i<n+1;i++)D.zig(g,x-e.f*18,e.B.y-14+i*16,x+e.f*30,e.B.y-20+i*20,WHT,2,i+n);D.arrow(g,e.A.x+e.f*14,e.A.y,x-e.f*6,e.B.y,E3.out(seg(p,0,.35)),e.red,6)},
 waves(g,e,p,a,s,v){const n=+v||3;for(let i=0;i<n;i++){const q=(p*1.5+i/n)%1,x=e.A.x+(e.B.x-e.A.x)*q;g.globalAlpha=a*Math.sin(q*Math.PI);for(let j=-1;j<2;j++)D.chev(g,x,e.A.y+j*26,e.f,9,i%2?e.T.c:e.red,4)}},
 shot(g,e,p,a,s,v){const n=+v||1;for(let i=0;i<n;i++){const q=seg(p,i*.12,.3+i*.12),y=e.A.y-10+(i-(n-1)/2)*18,x=e.A.x+(e.B.x-e.A.x)*q;if(q>0&&q<1){g.fillStyle='#fffbe0';g.fillRect(R(e.f>0?x-40:x),R(y),40,2);g.fillStyle=e.T.e;g.fillRect(R(e.f>0?x-70:x+30),R(y)+1,40,1)}const z=seg(p,.3+i*.12,.65+i*.12);if(z>0&&z<1)D.ring(g,e.B.x,y,z*26,WHT,3*(1-z)+1,1)}},
 chase(g,e,p,a,s,v){const n=parseInt(v)||2;for(let i=0;i<n+1;i++){const q=E3.io(seg(p,i*.12,.75+i*.12)),x=e.B.x-e.f*30+e.f*q*70;g.globalAlpha=a*(1-q*.5);D.chev(g,x,e.B.y+(i-n/2)*22,e.f,11,e.red,5)}g.globalAlpha=a*.7;D.speed(g,e.W,e.B.y-34,e.B.y+34,6*e.k+2,WHT,s,e.f)},
 dash(g,e,p,a,s,v){const n=+v||2;for(let j=0;j<n;j++){const y=e.A.y+(j-(n-1)/2)*26,x=e.A.x+e.f*E3.out(seg(p,j*.08,.6+j*.08))*90;for(let i=3;i>=0;i--){g.globalAlpha=a*(1-i*.24);D.chev(g,x-e.f*i*14,y,e.f,10-i,i?e.T.e:WHT,4)}}},
 speed(g,e,p,a,s){g.globalAlpha=a*.75;D.speed(g,e.W,e.gy,e.H,14*e.k+4,WHT,s,e.f)},
 hunt(g,e,p,a,s){const q=E3.out(seg(p,0,.5)),x=e.B.x+Math.sin(s*9)*8*(1-q),y=e.B.y-8+Math.cos(s*7)*8*(1-q);D.icon(g,'general',x,y,24,'#f7d9b0');D.reticle(g,x,y,46-q*24,RED,s*3*(1-q),3);if(p>.5)D.lock(g,x,y,26,RED,3)},
 plant(g,e,p,a,s,v){const own=v==='own',n=+v||1,P=own?e.A:e.B;for(let i=0;i<n;i++){const x=P.x+(i-(n-1)/2)*34+(own?-e.f*14:0),y=P.y+26-(1-E3.back(seg(p,.1+i*.14,.45+i*.14)))*50;D.flag(g,x,y,42,own?[e.T.d,e.T.e]:['#8c2016',RED],s,e.f,1,WHT)}},
 // 防御:六角形の陣・土のう・杭
 hex(g,e,p,a,s,v){const n=+v||3,x0=e.A.x+e.f*34,r=n>6?11:13,row=n>6?4:Math.min(n,4);for(let i=0;i<n;i++){const c=Math.floor(i/row),j=i%row-(row-1)/2+(c%2?.5:0),q=E3.back(seg(p,i*.035,.28+i*.035)),h=.5+.5*Math.sin(s*14-i);if(q<=0)continue;g.globalAlpha=a*(.55+h*.45);D.hex(g,x0-e.f*c*r*1.55,e.A.y+j*r*1.8,r*q,e.T.c,e.T.d+'99',2)}},
 bags(g,e,p,a,s,v){const n=+v||3;for(let j=0;j<n;j++)for(let i=0;i<4;i++){const q=E3.out(seg(p,j*.07+i*.03,.3+j*.07+i*.03)),x=e.A.x+e.f*(20+i*3)+(j%2)*5,y=e.A.y-34+i*22-j*7*q+(1-q)*20;g.globalAlpha=a*q;g.fillStyle=INK;g.fillRect(R(x-10),R(y-5),20,10);g.fillStyle=j%2?'#c4a878':'#a98d5f';g.fillRect(R(x-9),R(y-4),18,8);g.fillStyle='#e6cf9c';g.fillRect(R(x-8),R(y-4),14,2)}},
 pins(g,e,p,a,s,v){const n=+v||3;for(let i=0;i<n;i++){const q=E3.in(seg(p,i*.1,.25+i*.1)),x=e.A.x+(i-(n-1)/2)*24,y=e.A.y+18-(1-q)*70;D.poly(g,[[x-5,y-34],[x+5,y-34],[x+3,y-6],[x,y+4],[x-3,y-6]],e.T.c,INK,2);if(q>=1)D.ring(g,x,y+4,seg(p,.25+i*.1,.6+i*.1)*22,e.T.e,2)}},
 shield(g,e,p,a,s,v){const z=(v==='big'?46:28)*E3.back(seg(p,0,.35)),x=e.A.x+e.f*20;D.shield(g,x,e.A.y-4,z,e.T.c,e.T.d+'b0');const q=seg(p,.35,.7);if(q>0&&q<1){g.globalAlpha=a*(1-q);D.shield(g,x,e.A.y-4,z*(1+q*.6),WHT)}D.star(g,x,e.A.y-8,z*.34,e.T.c)},
 tower(g,e,p,a,s){const q=E3.out(seg(p,.05,.45)),x=e.A.x-e.f*22,y=e.A.y+24,h=54*q;g.fillStyle=INK;g.fillRect(R(x-9),R(y-h),18,R(h));g.fillStyle='#8f8a78';g.fillRect(R(x-7),R(y-h),14,R(h));g.fillStyle='#c9c2a6';for(let i=-1;i<2;i++)g.fillRect(R(x+i*7-3),R(y-h-6),5,7);g.globalAlpha=a*.6;D.poly(g,[[x,y-h+6],[x+e.f*90,y-h+30+Math.sin(s*3)*14],[x+e.f*90,y-h+58+Math.sin(s*3)*14]],'#fff0b055')},
 spark(g,e,p,a,s){for(let i=0;i<5;i++){const q=(p*2.2+i*.2)%1,x=e.A.x+e.f*(40+(1-q)*4),y=e.A.y-30+i*15;if(q<.5){D.star(g,x,y,9*(1-q*2)+2,WHT,null,i,4,.25)}}},
 layers(g,e,p,a,s,v){const n=+v||3;for(let i=0;i<n;i++){const q=E3.out(seg(p,i*.14,.35+i*.14)),x=e.A.x+e.f*(38-i*22);g.globalAlpha=a*q;for(let j=-2;j<3;j++)D.line(g,x-e.f*4,e.A.y+j*15-7,x+e.f*5,e.A.y+j*15,i%2?e.T.e:e.T.c,4),D.line(g,x+e.f*5,e.A.y+j*15,x-e.f*4,e.A.y+j*15+7,i%2?e.T.e:e.T.c,4)}},
 surf(g,e,p,a,s){for(let i=0;i<3;i++){g.globalAlpha=a*(.75-i*.18);D.surf(g,e.W,e.base-4-i*13-Math.sin(p*Math.PI)*10,4-i*.6,['#f3fbff','#8cc8dc','#3f7d98'][i],s+i,e.f,i?10:6)}},
 star(g,e,p,a,s){const q=E3.back(seg(p,0,.4));D.star(g,e.A.x,e.A.y-6,34*q,e.T.d+'cc',e.T.c,(1-q)*2);D.star(g,e.A.x,e.A.y-6,17*q,e.T.c,null,(1-q)*2)},
 // 戦術:作戦図・索敵・照準
 map(g,e,p,a,s,v){const q=E3.out(seg(p,0,.35)),c=e.T.c;g.save();g.globalAlpha=a*.5;D.grid(g,e.W,e.gy+6,e.H,c,q);g.restore();g.globalAlpha=a;const z=seg(p,.2,.7),A=e.A,B=e.B,f=e.f,all=v==='all';if(v==='rush'||all){D.arrow(g,A.x+f*8,A.y,B.x,B.y,E3.out(z),RED,7);for(let i=0;i<3;i++)D.chev(g,A.x+f*(10+i*16)*z,A.y-26,f,7,c,3)}
  if(v==='fire'||all)for(let i=0;i<3;i++)D.reticle(g,B.x+(i-1)*24,B.y-14+(i%2)*24,20-z*8,RED,s*2,2);
  if(v==='ambush'||all){D.arrow(g,A.x,A.y,B.x+f*6,B.y-22,E3.out(z),RED,5,-.55);D.arrow(g,A.x,A.y,B.x+f*6,B.y+22,E3.out(z),RED,5,.55)}
  if(v==='win'){D.arrow(g,B.x,B.y,(A.x+B.x)/2,(A.y+B.y)/2,E3.out(seg(p,.1,.4)),'#8b8f8a',5);D.arrow(g,A.x,A.y-14,B.x,B.y-14,E3.out(seg(p,.35,.8)),RED,8,-.2)}},
 reticle(g,e,p,a,s,v){const n=+v||2;for(let i=0;i<n;i++){const q=E3.out(seg(p,i*.1,.4+i*.1));g.globalAlpha=a*q;D.reticle(g,e.B.x+((i*29)%50)-22,e.B.y-28+i*22,34-q*20,RED,s*2,2)}},
 radar(g,e,p,a,s,v){const P=v==='a'?e.A:e.B;D.radar(g,P.x,P.y+10,54*E3.out(seg(p,0,.3)),s,GRN,.55);for(let i=0;i<4;i++)if((s*3+i*.4)%1<.5){g.globalAlpha=a;g.fillStyle=RED;g.fillRect(R(P.x-28+(i*37)%56),R(P.y-6+(i*17)%30),4,4)}},
 steady(g,e,p,a,s){for(let i=0;i<3;i++)D.ring(g,e.A.x,e.A.y+16,20+i*16+(1-E3.out(p))*30*(i+1),i?e.T.e:e.T.c,2);D.line(g,e.A.x-40,e.A.y-34,e.A.x+40,e.A.y-34+Math.sin(s*20)*10*(1-E3.out(p)),WHT,3)},
 lock(g,e,p,a,s){const x=(e.A.x+e.B.x)/2,y=e.A.y,q=E3.out(seg(p,0,.4)),z=seg(p,.45,.8);D.arrow(g,e.A.x,y,x-e.f*8,y,q,OWN,7);D.arrow(g,e.B.x,y,x+e.f*(8+z*20),y,q,'#9a9c96',7);if(q>.9){D.star(g,x+e.f*z*24,y,16*(1-z)+5,WHT,null,s*4,4,.3);D.ring(g,x,y,z*40,e.T.c,3)}},
 hide(g,e,p,a,s){for(let i=0;i<9;i++){const x=e.A.x-38+(i*31)%76,y=e.A.y-24+(i*19)%56;g.globalAlpha=a*(.8+.2*Math.sin(s*5+i));D.disc(g,x,y,16,INK,.62);D.disc(g,x,y,14,['#6f8a45','#93ad5a','#55703a'][i%3],.6)}for(let i=0;i<2;i++){g.globalAlpha=a;if((s*2.2+i*.5)%1>.25){g.fillStyle=e.T.c;g.fillRect(R(e.A.x-10+i*22),R(e.A.y-6),5,2);g.fillRect(R(e.A.x-2+i*22),R(e.A.y-6),5,2)}}},
 swap(g,e,p,a,s){const K=['k_rush','k_fire','k_ambush'];for(let i=0;i<3;i++){const t=(i/3+E3.io(p))*TAU,x=e.A.x+e.f*10+Math.cos(t)*36,y=e.A.y-8+Math.sin(t)*18,q=.6+.4*Math.sin(t);D.disc(g,x,y,13*q+4,INK);D.icon(g,K[i],x,y,22*q+4,Math.sin(t)>.7?WHT:e.T.c)}},
 clockhit(g,e,p,a,s){const x=e.B.x,y=e.B.y-10;D.disc(g,x,y,25,INK+'aa');D.ring(g,x,y,25,e.T.c,3,1);const t=-Math.PI/2-(1-E3.out(seg(p,0,.5)))*4;D.line(g,x,y,x+Math.cos(t)*20,y+Math.sin(t)*20,WHT,3);D.line(g,x,y,x,y-13,e.T.e,3);if(p>.5){const q=seg(p,.5,.9);D.star(g,x,y-24,18*(1-q)+2,WHT,null,0,4,.25);D.ring(g,x,y,25+q*26,RED,3,1)}},
 decoy(g,e,p,a,s){for(let i=0;i<3;i++){g.globalAlpha=a*(i===1?1:.35);const x=e.A.x+e.f*(40+E3.out(p)*24),y=e.A.y+(i-1)*30;D.icon(g,'soldier',x,y,24,i===1?e.T.c:'#b9bdb4');if(i!==1&&p>.55)D.line(g,x-9,y-9,x+9,y+9,RED,3)}},
 // 地形
 ter(g,e,p,a,s,v){const t=v==='*'||!v?e.terr:v.includes(e.terr)?e.terr:v[0],q=E3.out(seg(p,0,.4)),gy=e.base;if(t==='m'){for(let i=0;i<4;i++){const x=e.W*(.1+i*.27),h=(46+(i*23)%34)*q;D.poly(g,[[x-44,gy],[x,gy-h],[x+44,gy]],i%2?'#6c6a76d0':'#85828fd0',INK,2);D.poly(g,[[x-11,gy-h*.75],[x,gy-h],[x+11,gy-h*.75],[x,gy-h*.66]],'#f2f5f8')}for(let i=0;i<5*e.k+2;i++){const z=(p*1.4+i*.21)%1;g.fillStyle='#a39a8f';g.fillRect(R(e.W*((i*.37)%1)),R(e.gy+z*z*(e.H-e.gy)),5,4)}}
  else if(t==='f'||t==='j')for(let i=0;i<30*e.k+12;i++){const z=(p*.9+i*.173)%1,x=e.W*((i*.29+z*.3*e.f+1)%1),y=e.gy*.6+z*(e.H-e.gy*.6),w=Math.sin(s*7+i)*4;g.fillStyle=(t==='f'?['#8fc45a','#c9e07a','#e0a63c']:['#4fc060','#9be86a','#2f9a58'])[i%3];const z2=t==='j'?2.2:1.900;g.fillRect(R(x+w),R(y),R((t==='j'?9:6)*z2),R(3*z2));g.fillRect(R(x+w+2*z2),R(y-2*z2),R(3*z2),R(7*z2))}
  else if(t==='a'){for(let i=0;i<34*e.k+8;i++){const z=(p*1.3+i*.137)%1;g.fillStyle=i%3?'#ffffff':'#bfe0f5';g.fillRect(R(e.W*((i*.23+z*.5*e.f+1)%1)),R(e.H*z),i%4?2:4,i%4?2:4)}for(let i=0;i<6;i++){const u=i*TAU/6;D.line(g,e.A.x,e.A.y-10,e.A.x+Math.cos(u)*26*q,e.A.y-10+Math.sin(u)*26*q,'#e4f6ff',3)}}
  else if(t==='c'){for(let i=0;i<9;i++){const w=e.W/9,h=(30+(i*41)%58)*q,x=i*w;g.fillStyle='#262b33e8';g.fillRect(R(x),R(gy-h),R(w-3),R(h));g.fillStyle=e.T.c;for(let j=0;j<4;j++)if((i*3+j*5)%4<2)g.fillRect(R(x+5+(j%2)*9),R(gy-h+6+j*9),4,4)}}
  else if(t==='d'){for(let i=0;i<3;i++){g.globalAlpha=a*(.8-i*.18);g.fillStyle=['#e6c07a','#c99a55','#a87a40'][i];g.beginPath();g.moveTo(0,e.H);for(let x=0;x<=e.W;x+=6)g.lineTo(x,gy-i*12-14*q-Math.sin(x*.018+i*2+s*.8)*9);g.lineTo(e.W,e.H);g.fill()}for(let i=0;i<20*e.k+4;i++){g.globalAlpha=a*.7;g.fillStyle='#f3d99a';g.fillRect(R(e.W*((i*.31+s*1.1*e.f+9)%1)),R(e.gy+(i*47)%(e.H-e.gy)),12,1)}}
  else{for(let i=0;i<4;i++){const y=e.gy+(e.H-e.gy)*(.3+i*.19),x=e.A.x;g.globalAlpha=a*q;for(let j=0;j<6;j++)D.line(g,x+e.f*(j*26-10),y,x+e.f*(j*26+4+q*6),y,i%2?e.T.e:e.T.c,3)}D.chev(g,e.A.x+e.f*q*90,e.A.y,e.f,16,WHT,5)}},
 contour(g,e,p,a,s){for(let i=0;i<5;i++){const r=(14+i*15)*E3.out(seg(p,i*.05,.45+i*.05));g.strokeStyle=i%2?e.T.e:e.T.c;g.lineWidth=2;g.beginPath();for(let k=0;k<=24;k++){const u=k/24*TAU,z=r*(1+.16*Math.sin(u*3+i*.6)+.08*Math.sin(u*5));k?g.lineTo(e.B.x+Math.cos(u)*z,e.B.y+Math.sin(u)*z*.6):g.moveTo(e.B.x+Math.cos(u)*z,e.B.y+Math.sin(u)*z*.6)}g.stroke()}},
 path(g,e,p,a,s){const n=9,q=p*1.3;for(let i=0;i<n;i++)if(i/n<q){const z=i/(n-1),x=e.A.x+(e.B.x-e.A.x)*z,y=e.A.y+Math.sin(z*9)*20;D.disc(g,x,y,6,INK);D.disc(g,x,y,4,i===Math.min(n-1,q*n|0)?WHT:e.T.c)}},
 storm(g,e,p,a,s){g.globalAlpha=a*.5;for(let i=0;i<4;i++){const x=e.B.x+Math.sin(s*3+i*2)*24,y=e.B.y-20+i*16;D.ring(g,x,y,18+i*7,'#f0cf8c',4,.4)}},
 // 損害軽減・衛生
 trench(g,e,p,a,s){const q=E3.out(seg(p,0,.4));g.globalAlpha=a*.85;for(let i=0;i<5;i++){const x=e.A.x-50+i*22,y=e.A.y+18+(i%2)*9;g.fillStyle='#2c2219';g.fillRect(R(x),R(y),24,R(12*q));g.fillStyle='#b39162';g.fillRect(R(x),R(y-4*q),24,4)}for(let i=0;i<4;i++){const z=(p*2+i*.25)%1;g.fillStyle='#ffe9a0';g.fillRect(R(e.B.x+(e.A.x-e.B.x)*z*1.2),R(e.A.y-22+i*3),16,2)}},
 cross(g,e,p,a,s,v){const n=+v||1;for(let i=0;i<n;i++){const q=E3.back(seg(p,i*.14,.35+i*.14)),y=e.A.y-10-seg(p,.3+i*.1,1)*22;if(q>0)D.cross(g,e.A.x+(i-(n-1)/2)*34,y+(i%2)*12,(n>1?9:14)*q,i%2?'#ffffff':'#ff5b4d')}},
 retreat(g,e,p,a,s){for(let i=0;i<3;i++){const q=E3.io(seg(p,i*.12,.7+i*.1));D.arrow(g,e.A.x+e.f*34,e.A.y+(i-1)*22,e.A.x-e.f*44,e.A.y+(i-1)*22,q,i===1?e.T.c:e.T.e,5)}for(let j=-2;j<3;j++)D.line(g,e.A.x+e.f*48,e.A.y+j*14-5,e.A.x+e.f*48,e.A.y+j*14+5,WHT,4)},
 camp(g,e,p,a,s){const q=E3.out(seg(p,0,.35)),x=e.A.x,y=e.A.y+22;D.poly(g,[[x-34*q,y],[x,y-34*q],[x+34*q,y]],'#6f7750',INK,2);D.poly(g,[[x-9*q,y],[x,y-20*q],[x+9*q,y]],'#2b2f22');for(let i=0;i<4;i++){const z=(s*1.3+i*.25)%1;g.globalAlpha=a*(1-z);g.fillStyle=i%2?'#ffb13c':'#ffe37a';g.fillRect(R(x+46+Math.sin(i*9+s*8)*4),R(y-z*22),4,5)}},
 link(g,e,p,a,s,v){const run=v==='run',n=run?3:+v||2,L=v==='back'?[[e.A.x-e.f*90,e.A.y-26],[e.A.x-e.f*90,e.A.y+26]]:Array.from({length:n+1},(_,i)=>[e.A.x+Math.cos(i*2.4)*44,e.A.y+Math.sin(i*2.4)*32]);for(const[i,q]of L.entries()){const z=E3.out(seg(p,i*.08,.4+i*.08));D.line(g,e.A.x,e.A.y,e.A.x+(q[0]-e.A.x)*z,e.A.y+(q[1]-e.A.y)*z,INK,5);D.line(g,e.A.x,e.A.y,e.A.x+(q[0]-e.A.x)*z,e.A.y+(q[1]-e.A.y)*z,i%2?e.T.e:e.T.c,2);const u=(s*2.4+i*.3)%1;D.disc(g,e.A.x+(q[0]-e.A.x)*u*z,e.A.y+(q[1]-e.A.y)*u*z,3,WHT);if(z>.9)D.disc(g,q[0],q[1],7,INK),D.disc(g,q[0],q[1],5,e.T.c);if(run)D.icon(g,'news',e.A.x+(q[0]-e.A.x)*u*z,e.A.y+(q[1]-e.A.y)*u*z-9,18,WHT)}D.disc(g,e.A.x,e.A.y,8,INK);D.disc(g,e.A.x,e.A.y,6,WHT)},
 cover(g,e,p,a,s){for(let i=0;i<8;i++){const z=(p*1.8+i*.13)%1,y0=e.A.y-30+i*8;g.globalAlpha=a*(1-z*.5);g.fillStyle=i%2?'#ffe37a':'#ffb13c';const x=e.A.x+(e.B.x-e.A.x)*z;g.fillRect(R(x),R(y0-Math.sin(z*Math.PI)*36),12,2)}for(let i=0;i<3;i++)D.arrow(g,e.A.x+e.f*20,e.A.y+16+i*9,e.A.x-e.f*18,e.A.y+16+i*9,E3.out(p),e.T.c,3)},
 plate(g,e,p,a,s){const x=e.A.x+e.f*32;for(let i=0;i<4;i++){const q=E3.out5(seg(p,i*.06,.25+i*.06)),y=e.A.y-33+i*22;D.poly(g,[[x-9,y-10],[x+9,y-10+e.f*2],[x+9,y+9+e.f*2],[x-9,y+9]].map(([X,Y])=>[X-e.f*(1-q)*60,Y]),'#7d8788',INK,2);g.fillStyle='#d6dedd';g.fillRect(R(x-7-e.f*(1-q)*60),R(y-8),12,2)}M.rico(g,e,p,a,s)},
 rico(g,e,p,a,s){const x=e.A.x+e.f*42;for(let i=0;i<4;i++){const q=(p*1.7+i*.27)%1,y=e.A.y-26+i*17;if(q<.5)D.line(g,x+e.f*(90*(1-q*2)+16),y,x+e.f*90*(1-q*2),y,'#ffe9a0',2);else{const z=(q-.5)*2;D.line(g,x+e.f*z*24,y-z*(26-i*12),x+e.f*(z*24+9),y-z*(26-i*12)-6,'#ffd45e',2);if(z<.4)D.star(g,x,y,9*(1-z),WHT,null,i,4,.25)}}},
 pulse(g,e,p,a,s){const x0=e.A.x-56,n=56,q=p*1.25;g.strokeStyle=INK;for(const[c,w]of[[INK,6],[GRN,3]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(let i=0;i<=n;i++){const z=i/n;if(z>q)break;const u=(z*3)%1,y=u>.42&&u<.5?-22:u>=.5&&u<.58?14:u>.3&&u<.36?-5:0;i?g.lineTo(x0+z*112,e.A.y-8+y):g.moveTo(x0,e.A.y-8+y)}g.stroke()}},
 count(g,e,p,a,s){for(let i=0;i<10;i++){const q=E3.out(seg(p,i*.03,.2+i*.03));g.globalAlpha=a*q;D.icon(g,'soldier',e.A.x-44+(i%5)*22,e.A.y-14+(i/5|0)*26,20,i<8?e.T.c:'#8d928a')}},
 ranks(g,e,p,a,s){for(let j=0;j<3;j++)for(let i=0;i<5;i++){const q=E3.out(seg(p,j*.1,.35+j*.1)),x=e.A.x-e.f*(j*20)+e.f*30*q,y=e.A.y-32+i*16;g.globalAlpha=a*(1-j*.2);g.fillStyle=INK;g.fillRect(R(x-6),R(y-6),13,13);g.fillStyle=(i+j)%2?'#aab4b6':'#d8e0e0';g.fillRect(R(x-5),R(y-5),11,11)}},
 // 海
 beach(g,e,p,a,s){const q=E3.out(p),x=e.A.x+(e.B.x-e.A.x)*.62;M.surf(g,e,p,a,s);D.arrow(g,e.A.x-e.f*30,e.A.y+20,x,e.B.y,q,BLU,8,.12);D.lock(g,x+e.f*12,e.B.y,16-Math.sin(s*12)*2,RED,3);D.chev(g,x+e.f*12,e.B.y,e.f,7,WHT,3)},
 compass(g,e,p,a,s){const x=e.A.x,y=e.A.y-6,r=32*E3.back(seg(p,0,.35)),t=(1-E3.out(p))*7;D.disc(g,x,y,r,INK+'b0');D.ring(g,x,y,r,e.T.c,3,1);for(let i=0;i<8;i++)D.line(g,x+Math.cos(i*TAU/8)*r*.8,y+Math.sin(i*TAU/8)*r*.8,x+Math.cos(i*TAU/8)*r*.95,y+Math.sin(i*TAU/8)*r*.95,e.T.c,2);D.poly(g,[[x+Math.cos(t)*r*.75*e.f,y+Math.sin(t)*r*.75],[x+Math.cos(t+1.57)*6,y+Math.sin(t+1.57)*6],[x+Math.cos(t-1.57)*6,y+Math.sin(t-1.57)*6]],RED)},
 route(g,e,p,a,s){const n=11;for(let i=0;i<n;i++){const z=i/(n-1);if(z>p*1.4)break;const x=e.A.x-e.f*50+(e.B.x-e.A.x+e.f*30)*z,y=e.A.y+24-Math.sin(z*Math.PI)*46;g.fillStyle=INK;g.fillRect(R(x-4),R(y-3),9,6);g.fillStyle=i%2?BLU:WHT;g.fillRect(R(x-3),R(y-2),7,4)}const z=clamp(p*1.4);D.ship(g,e.A.x-e.f*50+(e.B.x-e.A.x+e.f*30)*z,e.A.y+16-Math.sin(z*Math.PI)*46,.7,e.f,'#cfe6ee')},
 ships(g,e,p,a,s,v){const n=+v||2;for(let i=0;i<n;i++){const x=e.A.x-e.f*(70-E3.out(p)*70)-e.f*i*34,y=e.gy+16+i*20+Math.sin(s*4+i)*2;D.ship(g,x,y,.9,e.f,'#b9cbd2');if((s*2.2+i*.45)%1<.22)D.star(g,x+e.f*26,y-10,9,'#fff3b0',null,0,4,.3)}},
 // 劣勢・逆転
 alert(g,e,p,a,s,v){const n=+v||1,b=.35+.3*Math.sin(p*Math.PI*3);g.globalAlpha=a*b;const w=6+n*4;g.fillStyle='#e0281a';g.fillRect(0,0,e.W,w);g.fillRect(0,e.H-w,e.W,w);if(n>1){g.fillRect(0,0,w,e.H);g.fillRect(e.W-w,0,w,e.H)}g.globalAlpha=a;for(let i=0;i<n;i++)D.zig(g,e.A.x+e.f*(30-i*12),e.A.y-46,e.A.x+e.f*(20-i*12),e.A.y+46,'#ff4a35',3,i+n,8,8)},
 rise(g,e,p,a,s){for(let i=0;i<6;i++){const q=E3.out(seg(p,i*.06,.5+i*.06)),x=e.A.x-42+i*17;g.globalAlpha=a*(1-q*.4);D.poly(g,[[x-6,e.A.y+26-q*52],[x,e.A.y+16-q*52],[x+6,e.A.y+26-q*52]],i%2?e.T.c:WHT);g.fillStyle=e.T.e;g.fillRect(R(x-2),R(e.A.y+26-q*52),4,R(q*26))}},
 fewmany(g,e,p,a,s){for(let i=0;i<3;i++)D.icon(g,'soldier',e.A.x+e.f*(4+E3.out(p)*18)-e.f*i*4,e.A.y+(i-1)*24,26,e.T.c);for(let i=0;i<12;i++){g.globalAlpha=a*.55;D.icon(g,'soldier',e.B.x-20+(i%4)*15,e.B.y-28+(i/4|0)*24,18,'#b7655a')}},
 turn(g,e,p,a,s){D.arrow(g,e.B.x-e.f*20,e.B.y-28,e.A.x+e.f*30,e.A.y-24,E3.out(seg(p,0,.35)),'#8d928a',5);D.arrow(g,e.A.x+e.f*24,e.A.y-10,e.B.x,e.B.y+12,E3.out(seg(p,.35,.85)),RED,8,.25)},
 // 指揮
 multi(g,e,p,a,s,v){const n=+v||2;for(let i=0;i<n;i++){const u=Math.PI*(n===2?[.8,1.2][i]:.55+i*.9/(n-1)),x=e.B.x+Math.cos(u)*e.f*88,y=e.B.y+Math.sin(u)*62;D.arrow(g,x,y,e.B.x+Math.cos(u)*e.f*22,e.B.y+Math.sin(u)*16,E3.out(seg(p,i*.08,.5+i*.08)),i%2?e.T.c:e.red,6)}D.lock(g,e.B.x,e.B.y,17,RED,2)},
 tally(g,e,p,a,s,v){const n=+v||2,x0=e.A.x-n*7;for(let i=0;i<n;i++){const q=E3.out5(seg(p,i*.08,.2+i*.08)),x=x0+i*13;if(i===4){D.line(g,x0-6,e.A.y+12,x0-6+58*q,e.A.y-20,RED,5);continue}D.line(g,x,e.A.y-20,x,e.A.y-20+34*q,INK,8);D.line(g,x,e.A.y-19,x,e.A.y-20+33*q,e.T.c,4)}},
 banner(g,e,p,a,s){D.flag(g,e.A.x-e.f*10,e.A.y+26,64*E3.back(seg(p,0,.4)),[e.T.d,e.T.e],s,e.f,1.500,WHT)},
 columns(g,e,p,a,s,v){const n=+v||3;for(let j=0;j<n;j++)for(let i=0;i<5;i++){const x=e.A.x-e.f*60+e.f*(i*20+p*60),y=e.A.y+(j-(n-1)/2)*26;g.globalAlpha=a*(.4+i*.14);D.chev(g,x,y,e.f,8,j%2?e.T.e:e.T.c,4)}},
 focus(g,e,p,a,s){for(let i=0;i<3;i++){const q=1-E3.out(seg(p,i*.12,.6+i*.12));D.ring(g,e.B.x,e.B.y+6,14+q*70,i%2?e.T.e:RED,3,.6)}},
 // 育成
 xp(g,e,p,a,s,v){const n=(+v||1)*5;for(let i=0;i<n;i++){const q=E3.in(seg(p,(i%5)*.06,.55+(i%5)*.08)),x=e.A.x-60+(i*37)%120,y=e.A.y-30+(i*23)%70,X=x+(e.A.x-x)*q,Y=y+(e.A.y-20-y)*q;g.globalAlpha=a*(1-q*.3);D.star(g,X,Y,7-q*2,i%2?GOLD:e.T.c,INK,s*3+i)}const z=seg(p,.55,.95);if(z>0)D.ring(g,e.A.x,e.A.y-20,z*30,GOLD,3,1)},
 book(g,e,p,a,s){const q=E3.out(seg(p,0,.35)),x=e.A.x,y=e.A.y-20;D.poly(g,[[x,y-14],[x+30*q,y-19],[x+30*q,y+13],[x,y+18]],'#efe6cc',INK,2);D.poly(g,[[x,y-14],[x-30*q,y-19],[x-30*q,y+13],[x,y+18]],'#dccfa9',INK,2);for(let i=0;i<4;i++)D.line(g,x+5,y-7+i*6,x+5+20*q*seg(p,.25+i*.08,.5+i*.08),y-9+i*6,'#6b5b3a',2)},
 scar(g,e,p,a,s){for(let i=0;i<2;i++)D.zig(g,e.A.x-20+i*18,e.A.y-40,e.A.x-8+i*18,e.A.y+4,i?e.T.c:RED,3,i,6,6)},
 duel(g,e,p,a,s){const x=(e.A.x+e.B.x)/2,y=e.A.y-10,q=E3.out(seg(p,0,.4));for(const f of[1,-1]){D.line(g,x-f*60*(1-q)-f*24,y+22,x-f*60*(1-q)+f*24,y-24,INK,9);D.line(g,x-f*60*(1-q)-f*24,y+22,x-f*60*(1-q)+f*24,y-24,f>0?OWN:'#c9d2d6',5)}if(q>.95)D.star(g,x,y,18*(1-seg(p,.4,.8))+3,WHT,null,s*3,4,.25)},
 // 必殺技補助
 gauge(g,e,p,a,s){const x=e.A.x-40,y=e.A.y-38;g.fillStyle=INK;g.fillRect(R(x-2),R(y-2),84,13);for(let i=0;i<6;i++){g.fillStyle=i/6<p*1.2?i>4?WHT:e.T.c:'#4a4f4a';g.fillRect(R(x+i*13.500),R(y),11,9)}D.chev(g,x+92,y+4,1,7,e.T.c,3)},
 spot(g,e,p,a,s){for(const f of[1,-1]){g.globalAlpha=a*.4;D.poly(g,[[e.A.x+f*70,e.gy*.2],[e.A.x+f*70+10,e.gy*.2],[e.A.x+34-f*6,e.A.y+30],[e.A.x-34-f*6,e.A.y+30]],'#fff2c0')}g.globalAlpha=a;D.ring(g,e.A.x,e.A.y+28,38,WHT,3,.3)},
 breath(g,e,p,a,s){for(let i=0;i<4;i++){const q=(p+i*.25)%1;g.globalAlpha=a*(1-q);D.ring(g,e.A.x,e.A.y-4,12+q*44,i%2?e.T.e:e.T.c,3,1)}},
 luck(g,e,p,a,s){const q=E3.out(p),x=e.A.x,y=e.A.y-10;for(let i=0;i<8;i++){const u=i*TAU/8+q*9;D.star(g,x+Math.cos(u)*36,y+Math.sin(u)*22,i===0?12:6,i===0?GOLD:e.T.c,INK,u)}if(p>.6)D.star(g,x,y,22*E3.back(seg(p,.6,.8)),GOLD,WHT)},
 // 特殊
 eye(g,e,p,a,s){const x=e.A.x,y=e.A.y-14,q=E3.out(seg(p,.1,.35))*(1-.8*Math.max(0,Math.sin(p*9-4)));g.fillStyle=WHT;g.beginPath();g.ellipse(x,y,28,Math.max(1,15*q),0,0,TAU);g.fill();g.strokeStyle=INK;g.lineWidth=3;g.stroke();if(q>.3){D.disc(g,x+Math.sin(s*6)*9,y,8*q,e.T.d);D.disc(g,x+Math.sin(s*6)*9,y,4*q,INK)}},
 steps(g,e,p,a,s){for(let i=0;i<7;i++){if(i/7>p*1.3)break;g.globalAlpha=a*(1-Math.max(0,p*1.3-i/7)*.6);const x=e.A.x+e.f*40-e.f*i*18,y=e.A.y+4+(i%2)*16;g.fillStyle=INK;g.fillRect(R(x-10),R(y-5),20,11);g.fillStyle=e.T.c;g.fillRect(R(x-8),R(y-3),11,7);g.fillRect(R(x+5),R(y-3),3,7)}},
 beam(g,e,p,a,s){const x=e.A.x-50+E3.io(p)*90,y=e.A.y+10;g.globalAlpha=a*.4;D.poly(g,[[e.A.x-6,e.gy*.3],[e.A.x+6,e.gy*.3],[x+24,y],[x-24,y]],'#fff2b8');g.globalAlpha=a;D.ring(g,x,y,24,WHT,2,.35);if(p>.5){D.icon(g,'general',e.A.x+34,y-14,30*E3.back(seg(p,.5,.75)),GOLD)}},
 net(g,e,p,a,s){const q=E3.out(seg(p,.1,.55)),x=e.B.x,y=e.B.y-4,r=60-q*28;g.strokeStyle=e.T.c;g.lineWidth=2;for(let i=0;i<8;i++){const u=i*TAU/8;D.line(g,x,y,x+Math.cos(u)*r,y+Math.sin(u)*r*.8,e.T.c,2)}for(const k of[.4,.7,1])D.poly(g,Array.from({length:8},(_,i)=>[x+Math.cos(i*TAU/8)*r*k,y+Math.sin(i*TAU/8)*r*.8*k]),null,e.T.c,2)},
 checks(g,e,p,a,s,v){for(let i=0;i<3;i++){const q=seg(p,i*.15,.25+i*.15),x=e.A.x-36+i*36,y=e.A.y-14;g.fillStyle=INK;g.fillRect(R(x-13),R(y-13),26,26);g.strokeStyle='#d8d4c4';g.lineWidth=2;g.strokeRect(R(x-11),R(y-11),22,22);if(q>0){D.line(g,x-7,y,x-7+5*Math.min(1,q*2),y+6*Math.min(1,q*2),GRN,4);if(q>.5)D.line(g,x-2,y+6,x-2+10*(q-.5)*2,y+6-14*(q-.5)*2,GRN,4)}}},
 jam(g,e,p,a,s){for(let i=0;i<9;i++){const y=e.B.y-42+i*10,h=Math.sin(s*30+i*5)*14;g.globalAlpha=a*(.4+.5*((i*3+(s*12|0))%3)/2);g.fillStyle=i%3===0?BLU:i%3===1?RED:WHT;g.fillRect(R(e.B.x-34+h),R(y),R(40+Math.sin(s*17+i)*26),3)}D.radar(g,e.B.x,e.B.y+8,44,-s,e.T.c,.5)}};

/* ---- N・R・SR の120種類 ---- 印|題材:指定,… 同じ組み合わせは2つとない(tools/battlefx.test.js で確かめる) */
const V={};for(const l of`atk_basics attack|arrows:1
bold_step attack|arrows:3w
opening_shot k_fire|shot:1
spearhead front|wedge
pursuit_drill move|chase:2
breaching brk|crack:1
fierce_attack attack|arrows:3,muzzle
hit_and_run tank|dash:2,arrows:1
wave_attack attack|waves:3
siege_captain fort|crack:2,muzzle
general_hunter general|hunt
blitz k_rush|speed,dash:3,muzzle
breakthrough brk|wedge,crack:3
conqueror capture|arrows:3,plant:2
relentless attack|waves:5,dash:1
def_basics def|hex:3
dig_in fort|bags:3
alertness satellite|radar:a,shot:1
homeland home|hex:3,plant:own
tenacity t_guard|pins:3
repulse def|shield,chase:1
stout_defense def|hex:6
fortress_captain fort|tower,bags:5
counter_stance t_guard|shield,arrows:2
capital_guard capital|star,hex:3
relief_anchor trade|link:back,shield
iron_wall def|hex:12,spark
defense_in_depth layers|layers:4
shore_guardian t_sea|surf,hex:6
national_shield nation|plant:own,shield:big
rush_drill k_rush|map:rush
fire_drill k_fire|map:fire
ambush_drill k_ambush|map:ambush
mind_reading satellite|map:win
composure good|steady
deadlock front|lock
stealth k_ambush|hide
fire_captain k_fire|map:fire,reticle:4
rush_captain k_rush|map:rush,dash:2
ambush_captain k_ambush|map:ambush,shot:3
adaptation research|swap
seize_chance endturn|clockhit
tactician research|map:win,radar
combined_arms tank|map:all
trickster k_ambush|map:ambush,decoy
plains t_plain|ter:p
mountains t_wild|ter:m
forests t_wild|ter:f
deserts t_plain|ter:d
jungles t_wild|ter:j
cold t_wild|ter:a
urban t_city|ter:c
field_master t_plain|ter:pd,arrows:2
high_ground t_wild|ter:ma,hex:3
green_hunter t_wild|ter:fj,reticle:2
street_captain t_city|ter:c,muzzle
pathfinder move|path
terrain_reader t_wild|contour,radar
city_master t_city|ter:c,crack:2
sandstorm t_plain|ter:pd,storm,dash:2
protect_men soldier|shield
shelter fort|trench
first_aid hosp|cross:1
orderly_retreat reserve|retreat
field_camp home|camp
rescue_system hosp|cross:3,link:2
covering_fire k_fire|cover
armored_shield tank|plate
medical_corps hosp|camp,cross:2
field_doctor hosp|pulse,cross:3
preserve_force reserve|count,shield
steel_ranks soldier|ranks,spark
landing_drill t_sea|beach
navigation ship|compass
beach_watch satellite|surf,radar:a
marine_command t_sea|beach,arrows:3
expedition_prep ship|route
port_seizure capture|surf,plant:2
sea_overlord ship|surf,ships:3
amphibious t_sea|beach,hex:3,route
fighting_spirit t_assault|alert:1,arrows:1
small_elite soldier|fewmany
stand_ground def|alert:1,pins:4
adversity tension|alert:2,rise
comeback capture|turn
endurance good|pulse,rise
indomitable t_guard|alert:3,rise,shield
guerrilla k_ambush|hide,shot:3
rearguard reserve|alert:2,hex:6
cooperation trade|link:2
two_fronts front|multi:2
messengers news|link:run
encouragement medal|banner,tally:2
liaison ally|link:4,cross:1
encirclement k_ambush|multi:3
large_army population|columns:4
chief_of_staff satellite|map:win,link:3
converging front|multi:5,focus
diligence log|xp:1,book
lesson log|scar,xp:1
rivalry general|duel,xp:1
instructor research|book,xp:3
survivor medal|pulse,xp:1
veteran medal|tally:5,xp:3
next_move endturn|gauge
showtime tension|spot
steady_breath good|breath
finishing_stance k_rush|spot,shield
strong_luck plus|luck
caution satellite|eye
escape_artist move|steps
talent_scout general|beam
tough_body hosp|pulse
winning_air medal|tally:3
captor captive|net
full_readiness good|checks
spear_and_shield attack|shield,arrows:1
momentum t_assault|waves:4,tally:4
occupation_chief capture|tower,plant:own
info_warfare satellite|jam`.split('\n')){const[h,m]=l.split('|'),[id,ic]=h.split(' ');V[id]={ic,m:m.split(',').map(x=>x.split(':'))}}

/* ---- SSR・UR の30種類 ---- 1つずつ別の絵。[印, 描き方] */
const crest=(g,x,y,r,c1,c2)=>{D.star(g,x,y,r*1.15,INK);D.star(g,x,y,r,c1,c2);D.star(g,x,y,r*.45,c2)},laurel=(g,x,y,r,q,c)=>{for(const f of[1,-1])for(let i=0;i<9;i++){if(i/9>q)break;const l=r*.34;for(const k of[-1,1]){const u=Math.PI/2+f*(.2+i*.28),X=x+Math.cos(u)*r,Y=y+Math.sin(u)*r,a=u+f*(Math.PI/2+k*.62),e=[Math.cos(a),Math.sin(a)];D.poly(g,[[X,Y],[X+e[0]*l*.5-e[1]*l*.28,Y+e[1]*l*.5+e[0]*l*.28],[X+e[0]*l,Y+e[1]*l],[X+e[0]*l*.5+e[1]*l*.28,Y+e[1]*l*.5-e[0]*l*.28]],c,INK,1.500)}}};
const U={
 // 軍神:交わる金の剣と、面で押し出す5本の矢印
 military_god:['t_assault',(g,e,p,a,s)=>{const q=E3.out5(seg(p,0,.25)),x=e.A.x+e.f*10,y=e.A.y-12;for(let i=0;i<5;i++)D.arrow(g,e.A.x+e.f*20,e.A.y+(i-2)*21,e.B.x+e.f*6,e.B.y+(i-2)*15,E3.out(seg(p,.25+Math.abs(i-2)*.05,.7+Math.abs(i-2)*.05)),i===2?GOLD:'#ff8a2e',i===2?9:5);for(const f of[1,-1]){const d=(1-q)*70*f;D.line(g,x-f*30-d,y+34,x+f*26-d,y-36,INK,11);D.line(g,x-f*30-d,y+34,x+f*26-d,y-36,GOLD,7);D.line(g,x-f*28-d,y+20,x-f*14-d,y+32,'#8a5a14',6)}if(q>.95)crest(g,x,y,13+4*Math.sin(s*12),GOLD,WHT)}],
 // 殲滅の名将:三重の斬線と、逃げ道をふさぐ囲い
 annihilator:['dead',(g,e,p,a,s)=>{for(let i=0;i<3;i++){const q=E3.out5(seg(p,i*.13,.2+i*.13)),o=(i-1)*26;if(!q)continue;const x=e.B.x-e.f*56,y=e.B.y+o-(i%2?-26:26);D.poly(g,[[x,y],[x+e.f*112*q,y+(i%2?-52:52)*q-5],[x+e.f*112*q,y+(i%2?-52:52)*q+5]],i===1?WHT:e.T.c)}const z=E3.out(seg(p,.45,.7));if(z){D.lock(g,e.B.x,e.B.y,60-z*24,RED,4);M.chase(g,e,seg(p,.5,1),a,s,'3')}}],
 // 完全防衛:半球の六角陣が何重にも重なり、弾がすべて散る
 perfect_defense:['def',(g,e,p,a,s)=>{for(let c=0;c<3;c++)for(let i=-3;i<4;i++){const u=i*.34,r=46+c*18,q=E3.back(seg(p,c*.1+Math.abs(i)*.03,.3+c*.1+Math.abs(i)*.03)),x=e.A.x+e.f*Math.cos(u)*r,y=e.A.y+Math.sin(u)*r*1.1;if(q>0){g.globalAlpha=a*(.65+.35*Math.sin(s*10-c*2+i));D.hex(g,x,y,11*q,GOLD,'#6b440cb0',2)}}g.globalAlpha=a;M.spark(g,{...e,A:{x:e.A.x+e.f*46,y:e.A.y}},p,a,s);M.spark(g,{...e,A:{x:e.A.x+e.f*30,y:e.A.y-20}},(p+.4)%1,a,s)}],
 // 逆襲の将:敵の矢印を受け止め、倍の太さで返す
 counteroffensive:['t_guard',(g,e,p,a,s)=>{const x=e.A.x+e.f*30;D.arrow(g,e.B.x,e.B.y,x+e.f*12,e.A.y,E3.in(seg(p,0,.28))*(p<.36?1:0),'#9b9d97',7);D.shield(g,x,e.A.y,26+8*Math.sin(seg(p,.28,.45)*Math.PI),GOLD,'#6b440cc0');const q=E3.out(seg(p,.36,.75));D.arrow(g,x,e.A.y-8,e.B.x+e.f*16,e.B.y-8,q,'#ff7a2a',15,-.12);if(p>.28&&p<.5)D.star(g,x+e.f*12,e.A.y,30*(1-seg(p,.28,.5)),WHT,null,s,4,.25)}],
 // 天才戦略家:盤の目が次々と裏返り、手筋がつながる
 genius_strategist:['research',(g,e,p,a,s)=>{const n=7,m=5,w=e.W*.74/n,h=w*.62,x0=e.W*.13,y0=e.gy+(e.H-e.gy)*.2;for(let j=0;j<m;j++)for(let i=0;i<n;i++){const d=(e.f>0?i:n-1-i)+j*.6,q=seg(p,d*.055,.18+d*.055),k=Math.abs(Math.cos(q*Math.PI));g.globalAlpha=a*.72;g.fillStyle=q>.5?(i+j)%2?'#d79a2b':'#f3cf73':(i+j)%2?'#5a1d17':'#7e2b21';g.fillRect(R(x0+i*w+w*(1-k)/2),R(y0+j*h),R(w*k)-1,R(h)-1)}g.globalAlpha=a;const L=[[0,2],[2,1],[3,3],[5,2],[6,0]].map(([i,j])=>[x0+((e.f>0?i:n-1-i)+.5)*w,y0+(j+.5)*h]),q=seg(p,.35,.85)*4;for(let i=0;i<4;i++){const z=clamp(q-i);if(z>0)D.line(g,L[i][0],L[i][1],L[i][0]+(L[i+1][0]-L[i][0])*z,L[i][1]+(L[i+1][1]-L[i][1])*z,WHT,4)}L.forEach((q2,i)=>{if(q>=i)D.disc(g,q2[0],q2[1],7,INK),D.disc(g,q2[0],q2[1],5,i===4?RED:WHT)})}],
 // 火砲の王:冠の形に並ぶ照準へ、砲弾の弧が降る
 artillery_king:['k_fire',(g,e,p,a,s)=>{for(let i=0;i<5;i++){const x=e.B.x+(i-2)*21,y=e.B.y-20-[0,-10,14,-10,0][i],q=E3.out(seg(p,i*.05,.3+i*.05));D.reticle(g,x,y,26-q*14,i===2?WHT:GOLD,s*2,2);const z=seg(p,.3+i*.06,.62+i*.06);if(z>0&&z<1)for(let k=0;k<9;k++){const t=clamp(z-k*.022),X=e.A.x+(x-e.A.x)*t,Y=e.A.y+(y-e.A.y)*t-Math.sin(t*Math.PI)*(80+i*9);g.globalAlpha=a*(1-k*.1);g.fillStyle=k?k<4?'#ffb13c':'#a59a90':WHT;g.fillRect(R(X)-2,R(Y)-2,k?4:6,k?4:6)}g.globalAlpha=a;const b=seg(p,.62+i*.06,.85+i*.05);if(b>0&&b<1){D.disc(g,x,y,14*Math.sin(b*Math.PI),'#ffb13c');D.ring(g,x,y,b*26,WHT,3,1)}}}],
 // 全地形の覇者:6つの地形の印が文字盤のように回って1つにそろう
 all_terrain:['t_plain',(g,e,p,a,s)=>{const x=e.A.x+e.f*14,y=e.A.y-6,q=E3.out(p),r=52*E3.back(seg(p,0,.3));D.disc(g,x,y,r+12,INK+'90',.8);D.ring(g,x,y,r+12,GOLD,4,.8);['t_plain','t_wild','t_city','t_sea','fort','front'].forEach((k,i)=>{const u=i*TAU/6+q*TAU-Math.PI/2,X=x+Math.cos(u)*r*.78,Y=y+Math.sin(u)*r*.62;D.disc(g,X,Y,13,i===0&&p>.7?GOLD:'#4a3410');D.icon(g,k,X,Y,20,i===0&&p>.7?INK:'#ffe7a6')});crest(g,x,y,12,GOLD,WHT);g.globalAlpha=a*.6;M.ter(g,e,p,a*.6,s,'*')}],
 // 精鋭部隊:くさび形の編隊が光の尾を引いて前へ出る
 elite_unit:['soldier',(g,e,p,a,s)=>{const x=e.A.x+e.f*(E3.out(p)*66-10);for(let i=0;i<7;i++){const k=Math.abs(i-3),X=x-e.f*k*17,Y=e.A.y+(i-3)*17;g.globalAlpha=a*.45;g.fillStyle=GOLD;const l=(40+k*8)*seg(p,.1,.5);g.fillRect(R(e.f>0?X-l:X),R(Y-1),R(l),3);g.globalAlpha=a;D.poly(g,[[X+e.f*11,Y],[X-e.f*8,Y-8],[X-e.f*3,Y],[X-e.f*8,Y+8]],k?e.T.c:WHT,INK,2)}for(let i=0;i<3;i++)D.star(g,e.A.x-22+i*22,e.A.y-52,8*E3.back(seg(p,.3+i*.1,.5+i*.1)),GOLD,INK)}],
 // 兵の守り神:両翼の光が部隊を包む
 soldiers_guardian:['hosp',(g,e,p,a,s)=>{const q=E3.out(seg(p,0,.45)),x=e.A.x,y=e.A.y+18;for(const f of[1,-1])for(let i=0;i<6;i++){const u=-Math.PI/2+f*(.28+i*.27)*q,l=(58-i*3)*q;g.globalAlpha=a*(.92-i*.08);D.poly(g,[[x+f*4,y-20],[x+Math.cos(u-.09)*l,y-16+Math.sin(u-.09)*l],[x+Math.cos(u+.09)*l*1.08,y-16+Math.sin(u+.09)*l*1.08]],i%2?'#ffe9ad':'#ffd05e',INK,1)}g.globalAlpha=a;D.cross(g,x,y-22,11*q,'#ff5b4d');for(let i=0;i<10;i++){const z=(p*1.1+i*.1)%1;g.globalAlpha=a*(1-z);g.fillStyle='#fff2c4';g.fillRect(R(x-54+(i*41)%108),R(y+10-z*70),3,5)}}],
 // 制海権:海図の方眼と3隻の艦、敵側まで届く大波
 sea_control:['ship',(g,e,p,a,s)=>{g.globalAlpha=a*.5;D.grid(g,e.W,e.gy,e.H,BLU,E3.out(seg(p,0,.3)),s*.4);g.globalAlpha=a;const q=E3.io(seg(p,.15,.9)),x=(e.f>0?-40:e.W+40)+e.f*(e.W+60)*q;for(let i=0;i<5;i++){g.fillStyle=['#f4fcff','#bfe5f0','#74b9d0','#3f86a3','#2a627e'][i];g.beginPath();g.moveTo(x-e.f*i*9,e.H);for(let y=e.H;y>=e.gy;y-=6){const h=(y-e.gy)/(e.H-e.gy);g.lineTo(x-e.f*(i*9+(1-h)*40)+Math.sin(y*.09+s*9)*4,y)}g.lineTo(x-e.f*(i*9+60),e.gy);g.lineTo(x-e.f*(i*9+70),e.H);g.fill()}for(let i=0;i<3;i++)D.ship(g,x-e.f*(74+i*26),e.gy+34+i*34,1,e.f,i===1?'#ffe2a0':'#c4d8de')}],
 // 背水の陣:後ろから赤い壁が迫り、最後に一本の太い矢印が抜ける
 last_stand:['tension',(g,e,p,a,s)=>{const q=E3.out(seg(p,0,.45)),b=e.f>0?0:e.W,x=b+e.f*(e.A.x-b)*(e.f>0?1:-1)*q*.86;for(let i=0;i<4;i++){g.globalAlpha=a*(.75-i*.16);g.fillStyle=['#7d120b','#b3231a','#e23c28','#ff7a4a'][i];const X=x+e.f*i*7;g.beginPath();g.moveTo(b,0);for(let y=0;y<=e.H;y+=9)g.lineTo(X+((y/9|0)%2?6:-6),y);g.lineTo(b,e.H);g.fill()}g.globalAlpha=a;const z=E3.out5(seg(p,.45,.7));D.arrow(g,e.A.x,e.A.y,e.B.x+e.f*26,e.B.y,z,GOLD,20);if(z>.9)for(let i=0;i<3;i++)D.ring(g,e.B.x,e.B.y,seg(p,.6+i*.06,.95)*70,i?GOLD:WHT,4-i,.6)}],
 // 大物食い:のしかかる巨大な影に、小さな矢印が刺さって割れる
 giant_killer:['t_assault',(g,e,p,a,s)=>{const q=seg(p,.42,.8),x=e.B.x,y=e.B.y+30,z=E3.out(seg(p,0,.25));for(const f of[-1,1]){g.save();g.translate(f*q*22,q*q*26);g.rotate(f*q*.18);g.globalAlpha=a*(1-q*.6);D.poly(g,[[x,y],[x,y-112*z],[x+f*13,y-108*z],[x+f*15,y-88*z],[x+f*36,y-76*z],[x+f*42,y-30*z],[x+f*28,y]],'#1c1518','#7e2a22',2);D.disc(g,x+f*6,y-96*z,2.500,RED);g.restore()}if(p>.4&&p<.75)D.zig(g,x,y-114,x,y,WHT,4,2,9,10);D.arrow(g,e.A.x+e.f*10,e.A.y+14,x-e.f*4,y-44,E3.in(seg(p,.2,.42)),GOLD,7,-.15);if(q>0)D.ring(g,x,y-46,q*64,GOLD,4,1)}],
 // 連合軍総司令官:旗の輪が中央の司令部へつながる
 allied_marshal:['ally',(g,e,p,a,s)=>{const x=e.A.x+e.f*12,y=e.A.y+4,C=[['#2b5f96','#5da0dc'],['#a3311f','#e2604a'],['#2f7a48','#65b97c'],['#8a6a1f','#dcb24a'],['#5f3f8c','#a27cd4'],['#36403c','#8d9a92']];for(let i=0;i<6;i++){const u=i*TAU/6-.5,q=E3.out(seg(p,i*.06,.35+i*.06)),X=x+Math.cos(u)*56,Y=y+Math.sin(u)*36;D.line(g,X,Y,x+(X-x)*(1-q),y+(Y-y)*(1-q),INK,5);D.line(g,X,Y,x+(X-x)*(1-q),y+(Y-y)*(1-q),GOLD,2);D.flag(g,X,Y+6,30*E3.back(seg(p,i*.05,.3+i*.05)),C[i],s+i,e.f,.75)}if(p>.4){crest(g,x,y,18*E3.back(seg(p,.4,.6)),GOLD,WHT);D.ring(g,x,y,seg(p,.5,.95)*86,GOLD,3)}}],
 // 大兵団の統率者:画面の奥から手前まで隊列が埋める
 army_group:['population',(g,e,p,a,s)=>{const n=7;for(let j=0;j<n;j++){const z=(j+1)/n,y=e.gy+8+(e.H-e.gy-10)*z*z,w=6+z*9;for(let i=0;i<9;i++){const q=seg(p,j*.03+i*.02,.25+j*.03+i*.02),x=e.A.x-e.f*(110-i*w*1.7-E3.out(p)*60);g.globalAlpha=a*q*(.45+z*.55);D.chev(g,x,y,e.f,w*.75,(i+j)%3?e.T.e:GOLD,2+z*2.500)}}D.flag(g,e.A.x-e.f*14,e.A.y+30,70*E3.back(seg(p,.15,.45)),['#a5641a','#f0b440'],s,e.f,1.500,WHT)}],
 // 天賦の才:星が結ばれて、駆け上がる線になる
 prodigy:['research',(g,e,p,a,s)=>{const L=[[-58,30],[-34,10],[-16,20],[8,-14],[26,-8],[56,-48]].map(([x,y])=>[e.A.x+e.f*8+x,e.A.y-2+y]),q=E3.io(seg(p,.1,.7))*5;for(let i=0;i<5;i++){const z=clamp(q-i);if(z>0){D.line(g,L[i][0],L[i][1],L[i][0]+(L[i+1][0]-L[i][0])*z,L[i][1]+(L[i+1][1]-L[i][1])*z,INK,9),D.line(g,L[i][0],L[i][1],L[i][0]+(L[i+1][0]-L[i][0])*z,L[i][1]+(L[i+1][1]-L[i][1])*z,'#ffe27a',5)}}L.forEach((v,i)=>{if(q>=i-.05)D.star(g,v[0],v[1],i===5?26*E3.back(seg(p,.7,.9)):11,i===5?GOLD:WHT,INK,s+i,i===5?5:4,i===5?.42:.3)});M.xp(g,e,p,a,s,'2')}],
 // 奥義の使い手:筆でひと息に描いた円と、一点への集中
 secret_master:['tension',(g,e,p,a,s)=>{const x=e.A.x+e.f*8,y=e.A.y-10,q=E3.io(seg(p,0,.55)),n=44;for(let i=0;i<n*q;i++){const u=-2+i/n*TAU*.94,w=9*Math.sin(Math.min(1,i/n*3)*1.57)*(1-i/n*.75)+1.500,r=44+Math.sin(i*2.1)*1.500;D.disc(g,x+Math.cos(u)*r,y+Math.sin(u)*r,w,i%5===0?'#fff1bf':GOLD)}const z=seg(p,.55,.95);if(z>0){D.star(g,x,y,30*(1-z)+6,WHT,null,s*2,4,.2);for(let i=0;i<8;i++){const u=i*TAU/8;D.line(g,x+Math.cos(u)*(20+z*60),y+Math.sin(u)*(20+z*60),x+Math.cos(u)*(36+z*70),y+Math.sin(u)*(36+z*70),GOLD,3)}}}],
 // 必殺封じ:敵の紋章に二重の封鎖線が掛かり、砕ける
 special_breaker:['brk',(g,e,p,a,s)=>{const x=e.B.x,y=e.B.y-8,q=E3.out5(seg(p,.2,.42)),b=seg(p,.5,.95);for(let i=0;i<6;i++){const u=i*TAU/6;g.save();g.translate(Math.cos(u+.5)*b*40,Math.sin(u+.5)*b*40+b*b*20);g.globalAlpha=a*(1-b*.7);D.poly(g,[[x,y],[x+Math.cos(u)*36,y+Math.sin(u)*36],[x+Math.cos(u+TAU/6)*36,y+Math.sin(u+TAU/6)*36]],i%2?'#a32a1c':'#c9422e',INK,2);g.restore()}g.globalAlpha=a;for(const f of[1,-1]){const l=66*q;D.line(g,x-l,y-f*l*.7,x+l,y+f*l*.7,INK,14);D.line(g,x-l,y-f*l*.7,x+l,y+f*l*.7,GOLD,9);D.line(g,x-l,y-f*l*.7,x+l,y+f*l*.7,'#6b440c',2)}}],
 // 歴戦の猛将:三本の刀傷と、勲章の列
 battle_ace:['medal',(g,e,p,a,s)=>{for(let i=0;i<3;i++){const q=E3.out5(seg(p,i*.09,.16+i*.09)),x=e.A.x+e.f*20+(i-1)*21,L=80*q;D.poly(g,[[x+16,e.A.y-46],[x+20-L*.32,e.A.y-46+L],[x+10-L*.32,e.A.y-46+L*.9]],WHT,'#ff8a2e',3)}for(let i=0;i<5;i++){const q=E3.back(seg(p,.35+i*.08,.55+i*.08)),x=e.A.x-44+i*22,y=e.A.y-54;if(q>0){g.fillStyle=['#a3311f','#2b5f96','#a3311f','#2f7a48','#a3311f'][i];g.fillRect(R(x-4),R(y-12*q),8,R(13*q));D.disc(g,x,y+6,7*q,INK);D.star(g,x,y+6,6*q,GOLD)}}}],
 // 疾風迅雷:風の帯の中を稲妻が突き抜ける
 gale_force:['k_rush',(g,e,p,a,s)=>{for(let i=0;i<6;i++){const y=e.gy+10+(e.H-e.gy-20)*((i*.37)%1),q=(p*1.7+i*.19)%1.300;g.globalAlpha=a*.7;g.strokeStyle=i%2?'#ffeab0':'#e9f3f5';g.lineWidth=3+i%3*2;g.beginPath();for(let k=0;k<=16;k++){const z=q-k*.035,x=e.f>0?z*e.W:e.W-z*e.W;k?g.lineTo(x,y+Math.sin(z*14+i)*9):g.moveTo(x,y+Math.sin(z*14+i)*9)}g.stroke()}g.globalAlpha=a;for(let i=0;i<2;i++){const q=E3.out5(seg(p,.25+i*.22,.36+i*.22)),o=1-seg(p,.42+i*.22,.7+i*.22);if(q>0&&o>0){g.globalAlpha=a*o;const X=e.A.x+(e.B.x+e.f*30-e.A.x)*q;D.zig(g,e.A.x-e.f*20,e.A.y-10+i*24,X,e.B.y-10+i*18,'#ff9a2e',9,i+3,8,15);D.zig(g,e.A.x-e.f*20,e.A.y-10+i*24,X,e.B.y-10+i*18,WHT,4,i+3,8,15)}}}],
 // 心理戦の大家:大きな眼が敵を見すえ、敵の列がゆがむ
 psywar:['satellite',(g,e,p,a,s)=>{const x=e.B.x,y=e.gy+4,o=E3.out(seg(p,.05,.35));g.globalAlpha=a*.9;g.fillStyle='#fff0c8';g.beginPath();g.ellipse(x,y,58,Math.max(1,27*o),0,0,TAU);g.fill();g.strokeStyle='#7a4d0c';g.lineWidth=5;g.stroke();if(o>.4){D.disc(g,x,y,21*o,'#c97a18');D.disc(g,x,y,11*o,INK);D.disc(g,x-5,y-6,4,WHT)}g.globalAlpha=a;for(let i=0;i<4;i++){const q=(p*1.6+i*.25)%1;g.globalAlpha=a*(1-q);g.strokeStyle=i%2?GOLD:'#ff9a2e';g.lineWidth=3;g.beginPath();for(let k=0;k<=28;k++){const u=k/28*TAU,r=(16+q*56)*(1+.13*Math.sin(u*6+s*9));k?g.lineTo(x+Math.cos(u)*r,e.B.y+12+Math.sin(u)*r*.5):g.moveTo(x+r,e.B.y+12)}g.stroke()}}],
 /* UR */
 // 世界征服者:世界地図の影に、自軍から伸びる進軍線が広がる
 world_conqueror:['nation',(g,e,p,a,s)=>{const m=F.world('#e0782c'),m2=F.world('#1a0806'),q=E3.out(seg(p,0,.3)),w=e.W*.98,h=w*.47,x=(e.W-w)/2,y=e.gy*.35;g.globalAlpha=a*.95*q;g.imageSmoothingEnabled=false;for(const[i,j]of[[-3,0],[3,0],[0,-3],[0,3],[0,6]])g.drawImage(m2,x+i,y+j,w,h);g.drawImage(m,x,y,w,h);const O=[x+w*(e.f>0?.2:.86),y+h*.45],L=[[.5,.3],[.58,.62],[.76,.36],[.86,.42],[.34,.72],[.9,.8],[.12,.28]];L.forEach(([u,v],i)=>{const X=x+w*u,Y=y+h*v,z=E3.out(seg(p,.2+i*.05,.55+i*.05));g.globalAlpha=a;D.arrow(g,O[0],O[1],X,Y,z,i%2?GOLD:'#ff5a3c',4,(i%2?1:-1)*.22);if(z>.95){D.ring(g,X,Y,6+((s*2+i*.2)%1)*14,GOLD,2,1);D.disc(g,X,Y,4,WHT)}});crest(g,O[0],O[1],14*q,GOLD,'#d8371f');const z=seg(p,.62,1);if(z>0)for(let i=0;i<3;i++)D.ring(g,e.A.x,e.A.y+14,E3.out(z)*e.W*(.95-i*.16),i%2?'#ff5a3c':GOLD,7-i*2,.42)}],
 // 不敗神話:戦場いっぱいの六角の大城壁に、敵の弾がことごとく砕ける
 invincible:['def',(g,e,p,a,s)=>{const r=e.W*.052,x0=(e.A.x+e.B.x)/2-e.f*14;for(let c=0;c<4;c++)for(let j=0;j<9;j++){const y=e.gy-10+(j+(c%2?.5:0))*r*1.78;if(y>e.H+r)continue;const q=E3.back(seg(p,.05+j*.025+c*.04,.28+j*.025+c*.04));if(q<=0)continue;const h=.5+.5*Math.sin(s*9+j*1.3-c);g.globalAlpha=a*(.92-c*.17);D.hex(g,x0-e.f*c*r*1.56,y,r*q*.97,h>.75?WHT:GOLD,c%2?'#6e120ed0':'#8c1712d0',3)}g.globalAlpha=a;for(let i=0;i<7;i++){const q=(p*2.1+i*.143)%1,y=e.gy+16+(e.H-e.gy-30)*((i*.41)%1),X=x0+e.f*r;if(q<.45)D.line(g,X+e.f*(e.W*.5*(1-q/.45)+22),y,X+e.f*e.W*.5*(1-q/.45),y,'#ffe9a0',3);else{const z=(q-.45)/.55;D.star(g,X,y,20*(1-z)+2,z<.3?WHT:'#ffb13c',null,i,6,.35);D.ring(g,X,y,z*26,GOLD,2,1)}}crest(g,x0-e.f*r*1.5,e.gy+(e.H-e.gy)*.45,24*E3.back(seg(p,.3,.5)),GOLD,'#d8371f')}],
 // 戦場の支配者:戦場全体が作戦図になり、敵の線は止まり、味方の線だけが通る
 battlefield_ruler:['satellite',(g,e,p,a,s)=>{const q=E3.out(seg(p,0,.3));g.globalAlpha=a*.45;g.fillStyle='#1a0d0a';g.fillRect(0,R(e.gy),R(e.W*q),e.H);g.globalAlpha=a*.8;D.grid(g,e.W,e.gy,e.H,'#ffb13c',q,s*.25);g.globalAlpha=a;const sy=e.gy+(e.H-e.gy)*((s*.9)%1);g.fillStyle='#ffd25766';g.fillRect(0,R(sy),e.W,3);for(let i=0;i<3;i++){const y=e.B.y+(i-1)*34,z=E3.out(seg(p,.15+i*.05,.4+i*.05));D.arrow(g,e.B.x,y,e.B.x-e.f*56,y+(i-1)*10,z,'#8f8a86',5);if(p>.42+i*.05){const X=e.B.x-e.f*66,Y=y+(i-1)*12;D.line(g,X-9,Y-9,X+9,Y+9,RED,5);D.line(g,X+9,Y-9,X-9,Y+9,RED,5)}}for(let i=0;i<2;i++)D.arrow(g,e.A.x,e.A.y,e.B.x+e.f*20,e.B.y+(i?48:-48),E3.out(seg(p,.4,.8)),GOLD,9,(i?1:-1)*.4);for(let i=0;i<5;i++){const z=E3.out(seg(p,.5+i*.05,.7+i*.05));if(z)D.lock(g,e.B.x+((i*31)%62)-28,e.B.y-44+i*22,24-z*12,'#ff5a3c',3)}}],
 // 不死身の軍団:倒れた光が立ち上がり、鼓動とともに隊列へ戻る
 undying_corps:['soldier',(g,e,p,a,s)=>{for(let i=0;i<11;i++){const q=E3.out(seg(p,(i%4)*.05,.4+(i%4)*.06)),x=e.A.x-66+i*13,y=e.A.y+34+(i%3)*7,h=(84+(i*17)%30)*q;g.globalAlpha=a*.5;D.poly(g,[[x-6,y],[x-4,y-h],[x+4,y-h],[x+6,y]],i%2?'#ff6a3c':GOLD);g.globalAlpha=a;D.icon(g,'soldier',x,y-10-Math.sin(q*1.57)*12,24*q,i%2?WHT:'#ffe7a6')}M.pulse(g,{...e,A:{x:e.A.x,y:e.A.y-54}},p,a,s);const z=(s*1.8)%1;g.globalAlpha=a*(1-z);D.ring(g,e.A.x,e.A.y+30,30+z*70,'#ff5a3c',4)}],
 // 七つの海の王:七重の波と羅針盤、一斉に火を噴く艦隊
 seven_seas:['ship',(g,e,p,a,s)=>{const q=E3.out(seg(p,0,.35)),C=['#0f3f58','#175873','#22728e','#3a90aa','#67b2c6','#a2d6e0','#eefaff'],x=e.W/2,y=e.gy*.62;D.disc(g,x,y,42*q,'#2b0b08c0');D.ring(g,x,y,42*q,GOLD,4,1);D.star(g,x,y,40*q,GOLD,INK,(1-E3.out(p))*5,8,.3);D.star(g,x,y,20*q,'#d8371f',GOLD,(1-E3.out(p))*5,4,.35);for(let i=0;i<7;i++){const Y=e.gy+(e.H-e.gy)*(.12+i*.14)+(1-E3.out(seg(p,i*.04,.4+i*.04)))*e.H*.6;g.globalAlpha=a*.72;D.surf(g,e.W,Y,6,C[i],s+i*.7,i%2?-1:1,11);if(i===1||i===3||i===5){g.globalAlpha=a;const X=e.A.x-e.f*90+e.f*E3.out(p)*(100+i*10);D.ship(g,X,Y-4,.8+i*.1,e.f,i===3?'#ffe2a0':'#d3e2e6');if((s*2.4+i*.3)%1<.25)D.star(g,X+e.f*32,Y-16,13,'#fff3b0',null,0,4,.3)}}}],
 // 奇跡の指揮:赤い警告が割れ、そこから光の反撃が噴き出す
 miracle_command:['tension',(g,e,p,a,s)=>{const b=seg(p,.42,.55);if(p<.5){g.globalAlpha=a*(1-b)*.5;g.fillStyle='#b3170c';for(let i=0;i<9;i++)D.poly(g,[[i*e.W/8-20,0],[i*e.W/8-4,0],[i*e.W/8-40,14],[i*e.W/8-56,14]],'#ff4030'),D.poly(g,[[i*e.W/8-20,e.H-14],[i*e.W/8-4,e.H-14],[i*e.W/8-40,e.H],[i*e.W/8-56,e.H]],'#ff4030');g.globalAlpha=a;M.alert(g,e,p,a,s,'3');for(let i=0;i<9;i++)D.arrow(g,e.B.x,e.B.y+(i-4)*16,e.A.x+e.f*(34+p*8),e.A.y+(i-4)*13,E3.out(seg(p,0,.35)),'#74221a',4)}const z=E3.out(seg(p,.46,.85));if(z>0){g.globalAlpha=a;D.rays(g,e.A.x,e.A.y,10,e.W*1.1*z,16,'#ffe79a',Math.floor(s*8)%3,.075);for(let i=0;i<5;i++)D.arrow(g,e.A.x,e.A.y+(i-2)*12,e.B.x+e.f*30,e.B.y+(i-2)*30,z,i===2?WHT:i%2?GOLD:'#ff5a3c',i===2?14:7);D.ring(g,e.A.x,e.A.y+10,z*e.W*.8,WHT,6*(1-z)+2,.5)}}],
 // 元帥の威光:交差する元帥杖と五つ星、左右に並ぶ軍旗
 supreme_marshal:['general',(g,e,p,a,s)=>{const x=e.W/2,y=e.gy+(e.H-e.gy)*.36,q=E3.out5(seg(p,.05,.3));for(let i=0;i<6;i++){const f=i%2?1:-1,k=i>>1;D.flag(g,x+f*(66+k*44),y+66+k*7,(76-k*6)*E3.back(seg(p,k*.07,.35+k*.07)),i%4<2?['#7e120d','#d8371f']:['#9a6a14','#f0bf4a'],s+i*.4,f,1.350,GOLD)}for(const f of[1,-1]){g.save();g.translate(x-f*(1-q)*140,y+10);g.rotate(f*.72);g.fillStyle=INK;g.fillRect(-8,-54,16,108);g.fillStyle='#b3231a';g.fillRect(-6,-50,12,100);g.fillStyle=GOLD;for(let j=0;j<5;j++)g.fillRect(-6,-46+j*22,12,4);g.fillRect(-8,-56,16,9);g.fillRect(-8,47,16,9);g.restore()}for(let i=0;i<5;i++){const z=E3.back(seg(p,.3+i*.06,.48+i*.06)),u=-Math.PI/2+(i-2)*.42;if(z>0)crest(g,x+Math.cos(u)*62,y+4+Math.sin(u)*62,13*z,GOLD,WHT)}const z=seg(p,.6,1);if(z>0)D.ring(g,e.A.x,e.A.y+20,E3.out(z)*e.W*.7,GOLD,5)}],
 // 生ける伝説:月桂冠が閉じ、星へ戦歴の光が吸い込まれる
 living_legend:['medal',(g,e,p,a,s)=>{const x=e.A.x+(e.W/2-e.A.x)*.5,y=e.A.y-22,q=seg(p,.05,.55);g.globalAlpha=a*.55;D.rays(g,x,y,40,e.W*.75,20,'#ffcf5e',1,.05+.02*Math.sin(s*5));g.globalAlpha=a;laurel(g,x,y,58,q*1.1,GOLD);const z=E3.back(seg(p,.45,.65));if(z>0){D.star(g,x,y-4,36*z,'#b3231a',GOLD);D.star(g,x,y-4,24*z,GOLD,WHT);D.star(g,x,y-4,10*z,WHT)}for(let i=0;i<14;i++){const t=(p*1.5+i*.071)%1,u=i*2.4,r=(1-t)*130;g.globalAlpha=a*t;D.star(g,x+Math.cos(u)*r,y+Math.sin(u)*r*.7,5,i%2?GOLD:WHT,null,s*4)}}],
 // 覚醒:何重もの輪が一点に縮み、光の柱になって抜ける
 awakening:['tension',(g,e,p,a,s)=>{const x=e.A.x,y=e.A.y-4,c=seg(p,0,.5);if(p<.52)for(let i=0;i<6;i++){const r=(1-E3.in(clamp(c*1.2-i*.05)))*(40+i*24);if(r>2){g.globalAlpha=a*(1-i*.12);D.ring(g,x,y,r,i%2?GOLD:'#ff5a3c',4,1);for(let k=0;k<3;k++){const u=s*(5-i*.5)*(i%2?1:-1)+k*TAU/3;D.disc(g,x+Math.cos(u)*r,y+Math.sin(u)*r,5,WHT)}}}const z=E3.out5(seg(p,.5,.68));if(z>0){g.globalAlpha=a;const w=34*(1-seg(p,.7,1)*.6);D.poly(g,[[x-w*z,e.H],[x-w*.55*z,0],[x+w*.55*z,0],[x+w*z,e.H]],'#d8371fcc');D.poly(g,[[x-w*.62*z,e.H],[x-w*.34*z,0],[x+w*.34*z,0],[x+w*.62*z,e.H]],GOLD);D.poly(g,[[x-w*.28*z,e.H],[x-w*.14*z,0],[x+w*.14*z,0],[x+w*.28*z,e.H]],WHT);for(let i=0;i<4;i++)D.ring(g,x,e.A.y+24-i*30,(30+i*6)*z+seg(p,.6,1)*30,i%2?'#ff5a3c':WHT,3,.3)}}],
 // 覇王の器:左右に赤と金の大旗が落ち、地を這う金の波が前へ走る
 overlord:['capital',(g,e,p,a,s)=>{const q=E3.out5(seg(p,0,.3));for(const f of[-1,1]){const w=e.W*.16,x=e.W/2+f*e.W*.37,h=e.H*.72*q;g.fillStyle=INK;g.fillRect(R(x-w/2-2),0,R(w+4),R(h+3));for(let i=0;i<w;i+=2){const d=Math.sin(i*.16+s*4)*5;g.fillStyle=Math.cos(i*.16+s*4)>.2?'#c32a1b':'#96160f';g.fillRect(R(x-w/2+i),0,2,R(h+d))}g.fillStyle=GOLD;g.fillRect(R(x-w/2),0,4,R(h));g.fillRect(R(x+w/2-4),0,4,R(h));if(q>.6)crest(g,x,h*.55,w*.3,GOLD,'#7a120c')}const z=E3.io(seg(p,.25,.9)),n=e.W;for(let i=0;i<4;i++){const X=e.A.x+e.f*z*n*.95-e.f*i*18;g.globalAlpha=a*(.95-i*.22);g.fillStyle=i?i%2?'#ff8a2e':GOLD:WHT;g.beginPath();g.moveTo(X,e.H);for(let y=e.H;y>=e.gy+10;y-=8)g.lineTo(X-e.f*((e.H-y)*.22+Math.sin(y*.08+s*12)*5),y);g.lineTo(X-e.f*(e.H-e.gy)*.22-e.f*13,e.gy+10);g.lineTo(X-e.f*20,e.H);g.fill()}g.globalAlpha=a;const c=E3.back(seg(p,.2,.42)),x=e.W/2,y=e.gy*.5;D.poly(g,[[x-30*c,y+16*c],[x-36*c,y-14*c],[x-16*c,y],[x,y-26*c],[x+16*c,y],[x+36*c,y-14*c],[x+30*c,y+16*c]],GOLD,INK,3)}]};

/* ---- 言葉 ---- 効果の短い説明。me:効果を受ける軍の呼び名 op:相手の呼び名 */
const pc=v=>+(v*100).toFixed(1)+'%',SAY={power:(v,m)=>`${m}の戦力 +${pc(v)}`,loss:(v,m)=>`${m}の損害 −${pc(v)}`,sea:v=>`渡海の不利 −${pc(v)}`,tacLose:v=>`戦術の不利 −${pc(v)}`,rough:v=>`地形の不利 −${pc(v)}`,siege:(v,m,o)=>`${o}の砦 −${pc(v)}`,wall:(v,m)=>`${m}の砦 +${pc(v)}`,first:(v,m,o)=>`先制 ${o}の${pc(v)}を倒す`,chase:(v,m,o)=>`追い打ち ${o}の残兵 −${pc(v)}`,take:v=>`占領の確率 +${pc(v)}`,keep:v=>`奪われる確率 −${pc(v)}`,wound:v=>`負傷で済む割合 +${pc(v)}`,dash:v=>`部隊の${pc(v)}が続けて動ける`,exp:v=>`獲得経験値 +${pc(v)}`,safe:v=>`将軍の死傷 −${pc(v)}`,slip:v=>`捕虜になる確率 −${pc(v)}`,snare:v=>`敵将の捕獲 +${pc(v)}`,heal:v=>`傷の回復 ${v}か月早い`,care:v=>`負傷兵の復帰 +${pc(v)}`,scout:v=>`人材発掘 +${pc(v)}`,spCool:v=>`必殺技の待ち −${v}か月`,spLuck:v=>`大成功の確率 +${pc(v)}`,spGuard:(v,m,o)=>`${o}の必殺技 −${pc(v)}`,streak:v=>`連勝の${pc(v)}が残る`,jam:(v,m,o)=>`${o}将のスキル −${pc(v)}`};
const say=(e,mine,sep=' ・ ')=>{const m=mine?'自軍':'敵軍',o=mine?'敵軍':'自軍';return e.fx.map(([k,v])=>SAY[k](v,m,o)).join(sep)};

/* ---- いつ見せるか ---- 計算で効く場面に合わせる。open:戦いの始まり sp:必殺技 tac:戦術 atk:攻めかかる時 def:攻められる時 und:劣勢 loss:損害が出る時 end:決着 */
const LATE=new Set(['chase','take','keep','dash','exp','safe','slip','snare','heal','care','scout','streak']),CP={atk:'atk',def:'def',tac:'tac',ter:'open',sea:'open',cmd:'open',mix:'open',und:'und',los:'loss',exp:'end',sp:'open'};
const phase=(e,sp)=>{const q=PS.BY[e.id];if(e.fx.every(x=>LATE.has(x[0]))||q.category==='exp')return'end';if(q.category==='sp')return sp?'sp':'open';if(q.category==='sea'&&q.effects.some(x=>x.when.includes('shore'))&&!q.effects.some(x=>x.when.includes('sea')))return'def';return CP[q.category]};
const WHEN={open:.2,tac:.75,atk:1.500,def:1.900,und:2.500,loss:3.300},DUR={N:.4,R:.5,SR:.7,SSR:.9,UR:1.200};

/* ---- 発動の絵 ---- 1つのスキル分の clip。mine:左の軍か gen:{c,x,n,nm} */
function clip(S,ev,mine,gen,{deco=false,ex=0,subs=[],room}={}){const q=PS.BY[ev.id],r=q.rarity,T=RAR[r],hi=r==='SSR'||r==='UR',ur=r==='UR',d=DUR[r]+ex,k=S.O.k,f=mine?1:-1,s=mine?0:1,uq=U[q.id],v=V[q.id],ic=uq?uq[0]:v.ic,red=mine?RED:'#ff8a4a',tx=say(ev.fx.length>2?{...ev,fx:ev.fx.slice(0,2)}:ev,mine)+(ev.fx.length>2?' ほか':''),seed=q.id.length*7+q.id.charCodeAt(1),cal=S.O.calm;
 const env=()=>({A:S.at(s),B:S.at(1-s),f,T,red,W:S.W,H:S.H,gy:S.gy(),k:Math.max(.4,k),terr:S.terr||'p',S,base:mine&&!deco?S.H-(Math.min(BH[r],S.h*.4)+12+subs.length*27)*S.K:S.H*.97});let E=null;
 const X=.28; // 名乗りが消えたあとも、戦場の絵だけ少し残す
 const pd=Math.max(d,.95+ex); // 名前を読めるだけ、札は残す。動きの長さは d のまま
 const c={d:Math.max(d+X,pd),front:true,name:q.id,rar:r,low(g,t){if(t>=d+X)return;E=env();const p=clamp(t/(d+X)),a=fade(p,.08,.78);
   if(hi){// 斜めの閃光と集中線
    const z=E3.out(seg(t,0,.22)),o=1-seg(t,.1,.45);if(o>0){g.globalAlpha=o*.85;const x=f>0?-S.W*.3+z*S.W*1.6:S.W*1.3-z*S.W*1.6;for(const[w,cc]of[[34,T.e],[16,T.c],[6,WHT]])D.poly(g,[[x-w,0],[x+w,0],[x+w-S.H*.45,S.H],[x-w-S.H*.45,S.H]],cc)}
    if(ur&&!cal){g.globalAlpha=a*.32;D.speed(g,S.W,0,S.H,16*k+5,'#ffb13c',t,f)}}
   else if(r==='R'&&t<.3){const z=E3.out(t/.3);g.globalAlpha=(1-z)*.9;g.fillStyle=T.c;g.fillRect(R(f>0?0:S.W*(1-z)),R(E.A.y-2),R(S.W*z),4);g.fillStyle=WHT;g.fillRect(R(f>0?S.W*z-30:S.W*(1-z)),R(E.A.y-1),30,2)}
   else if(r==='N'&&t<.18){D.star(g,E.A.x,E.A.y-8,22*(1-t/.18)+4,WHT,null,0,4,.22)}
   // 部隊をとりまく光。戦場の絵はその上に重ねる
   if(r!=='N'){const z=E3.out(seg(t,.08,.5));g.globalAlpha=(1-z)*.9;D.ring(g,E.A.x,E.A.y+14,z*(r==='R'?46:r==='SR'?70:ur?150:105),T.c,(r==='R'?2:4)*(1-z)+1.500);if(r==='SR'||hi)D.ring(g,E.A.x,E.A.y+14,z*(hi?82:48),T.e,2)}
   if(r==='SR'){g.globalAlpha=a*.75;for(let i=0;i<4;i++){const u=t*7+i*TAU/4;D.zig(g,E.A.x+Math.cos(u)*18,E.A.y+Math.sin(u)*12,E.A.x+Math.cos(u)*56,E.A.y+Math.sin(u)*34,i%2?T.c:T.e,2,i+(t*14|0),4,7)}}
   g.save();g.globalAlpha=a;const sh=(seed%5-2)*3;const lo=Math.max(E.gy+34,Math.min(E.base-48,E.gy+(S.H-E.gy)*.62)),W=S.W,cx=(x,own)=>own===(f>0)?clamp(x,W*.15,W*.4):clamp(x,W*.62,W*.84);E.A={x:cx(E.A.x,true),y:clamp(E.A.y,E.gy+34,lo)};E.B={x:cx(E.B.x,false),y:clamp(E.B.y+sh*.3,E.gy+34,lo)};if(uq)uq[1](g,E,p,a,t);else v.m.forEach(([n,arg=''],i)=>{g.save();g.globalAlpha=a;M[n](g,E,clamp(p*(1+i*.12)-i*.1),a,t+i*.1,arg);g.restore()});g.restore()},
  act(a,t){const z=Math.sin(clamp(t/(d+X))*Math.PI);if(r!=='N')a.glow[s]=[T.c,Math.max(a.glow[s]?a.glow[s][1]:0,z*(hi?1:.75))];if(q.category==='atk'||q.category==='mix'&&q.effects.some(x=>x.when.includes('at'))){a.off[s]=Math.max(a.off[s],10*z)}else if(q.category==='und'&&hi)a.off[s]=Math.max(a.off[s],14*z)},
  cue:[[0,()=>{S.snd(ur?'fxur':hi?'fxssr':r==='N'?'fxn':'fxp');const e=env();S.burst(e.A.x,e.A.y-6,{N:5,R:12,SR:20,SSR:36,UR:56}[r],[T.c,T.e,WHT],{v:hi?230:130,r:18,ry:22,l:hi?.8:.5,g:hi?60:120,tail:hi?.03:0})}],...(hi?[[.12,()=>{S.flash(T.c,ur?.5:.35);S.shake(ur?5:3)}]]:[]),...(ur?[[.62,()=>{const e=env();S.burst(e.A.x,e.A.y,34,[T.e,WHT,T.c],{v:260,l:.7,g:80});S.shake(3)}]]:[])]};
 if(hi){c.dim=t=>(ur?.62:.42)*fade(t/d,.1,.72);if(ur)c.rate=t=>cal?1:t<.09?0:t<.3?.35:1;else c.rate=t=>cal||t>.05?1:.1}
 if(deco)return c;
 c.top=(h,t)=>{if(t<pd)plate(S,h,{r,T,t,d:pd,f,mine,gen,name:q.name,tx,ic,cal,subs,room})};return c}
// 名乗りの札。レア度が上がるほど大きく、顔も大きくなる。自軍は左下から、敵軍は右上から
const BH={N:58,R:62,SR:74,SSR:104,UR:136};
function plate(S,h,o){const{r,T,t,d,f,mine,gen,name,tx,ic,cal}=o,w=S.w,hh=S.h,hi=r==='SSR'||r==='UR',ur=r==='UR',room=o.room||hh*.5,sb=o.subs?o.subs.length*27:0,B=Math.max(40,Math.min(BH[r],hh*.4,room-sb-14)),q=cal?1:E3.out5(seg(t,0,.16)),out=seg(t,d-.13,d),x0=(1-q)*-f*w*.7,al=(1-out)*Math.min(1,t/.05),W1=hi?w:Math.min(w*.86,r==='SR'?330:300),y=o.y!==undefined?o.y:mine?hh-B-9:9,xl=(f>0?0:w-W1)+x0-out*f*30,sl=B*.32;
 h.globalAlpha=al;h.save();const P=[[xl-(f>0?20:0),y],[xl+W1+(f>0?0:20),y],[xl+W1+(f>0?-sl:20),y+B],[xl-(f>0?20:-sl),y+B]];if(f<0){P[0][0]=xl+sl;P[3][0]=xl}else{P[1][0]=xl+W1;P[2][0]=xl+W1-sl}if(hi){P[f>0?1:0][0]+=f*30;P[f>0?2:3][0]+=f*30}
 h.beginPath();P.forEach((p,i)=>i?h.lineTo(p[0],p[1]):h.moveTo(p[0],p[1]));h.closePath();const G1=h.createLinearGradient(xl,0,xl+W1,0),a=hi?'f4':'ec';G1.addColorStop(f>0?0:1,T.d+a);G1.addColorStop(.62,'#171412'+a);G1.addColorStop(f>0?1:0,hi?T.d+'cc':'#17141200');h.fillStyle=G1;h.fill();h.clip();
 if(hi){h.save();h.globalAlpha=al*(ur?.5:.34);const cx=f>0?xl+W1*.2:xl+W1*.8;h.fillStyle=T.e;h.beginPath();const n=S.O.lite?14:30;for(let i=0;i<n;i++){const g=Math.sin(i*91.7+(t*20|0)*3.1)*43758.5,z=g-Math.floor(g),u=(i+z)/n*F.TAU,l=w*1.2;h.moveTo(cx+Math.cos(u)*B*.55,y+B/2+Math.sin(u)*B*.55);h.lineTo(cx+Math.cos(u-.018)*l,y+B/2+Math.sin(u-.018)*l);h.lineTo(cx+Math.cos(u+.018)*l,y+B/2+Math.sin(u+.018)*l)}h.fill();h.restore()}
 // 顔
 const fw=r==='N'?B*.8:r==='R'?B*.86:r==='SR'?B*1.05:B*(ur?1.12:1.08),fz=hi?1+.1*(1-E3.out(seg(t,0,.5))):1,fx=f>0?xl+(hi?4:6)-(1-q)*60:xl+W1-fw-(hi?4:6)+(1-q)*60;if(r==='N'){D.icon(h,ic,fx+fw/2,y+B/2,B*.62,T.c)}else{h.save();h.beginPath();const k=B*.2*f;h.moveTo(fx+(f>0?0:-k*0)+Math.max(0,k),y);h.lineTo(fx+fw+Math.max(0,k),y);h.lineTo(fx+fw+Math.min(0,k),y+B);h.lineTo(fx+Math.min(0,k),y+B);h.closePath();h.clip();S.face(gen,fx-Math.abs(k),y,fw+Math.abs(k)*2,B,{flip:!mine,z:fz});h.restore();h.strokeStyle=T.c;h.lineWidth=2;h.beginPath();const ex=f>0?fx+fw:fx;h.moveTo(ex+Math.max(0,k)*(f>0?1:0)+(f<0?0:0),y);h.lineTo(ex+Math.min(0,k)*(f<0?1:0),y+B);h.stroke()}
 // 文字
 const L=fw+(hi?16:14)+(r==='N'?0:B*.1),tw=W1-L-(hi?14:sl+12),X=f>0?xl+L:xl+W1-L,ax=f>0?0:1,bz=hi?17:13,tiny=B<56,ny=y+B*(hi?.24:.25),bw=S.widthOf(r,bz,F.NUM,600)+12,bx=f>0?X:X-bw;if(!tiny){h.fillStyle=T.c;h.fillRect(bx,ny-bz*.62,bw,bz*1.3)}if(!tiny)S.say(r,bx+bw/2,ny+1,bz,'#17130f',{font:F.NUM,wt:600,ax:.5});if(!tiny)S.say(`${mine?'':'敵将 '}${gen.nm}`,f>0?bx+bw+8:bx-8,ny+1,hi?15:13,'#f4efe0',{ax,max:tw-bw-8});
 const nz=S.fitZ(name,Math.min({N:20,R:22,SR:27,SSR:36,UR:44}[r],B*(tiny?.5:.39)),tw),e=S.text(name,nz,T.m,{ew:nz<30?.09:.13}),z=cal?1:hi?1+1.1*(1-E3.out5(seg(t,.1,.26))):1+.25*(1-E3.out(seg(t,.04,.18))),ty=y+B*(tiny?.36:hi?.565:.56);if(r==='SR'&&!cal){for(let i=2;i>0;i--)S.put(e,X-f*i*9*(1-seg(t,.1,.45))-(f>0?nz*.22:-nz*.22),ty,{ax,al:.3/i})}if(!hi||t>.08||cal)S.put(e,X-(f>0?nz*.22:-nz*.22),ty,{ax,sc:z,sk:hi?-.12:0,al:hi&&!cal?seg(t,.08,.14):1,sh:hi||r==='SR'?seg(t,d*.35,d*.75):-1});
 S.say(tx,X,y+B*(tiny?.79:hi?.86:.84),hi?15:13,ur?'#ffe3a6':T.c,{ax,max:tw,edge:'#120f0dcc'});h.restore();
 // 同じ時に効いた、ほかのスキル。主役の札のとなりに小さく重ねる
 (o.subs||[]).forEach((e,i)=>{const p=PS.BY[e.id],C=RAR[p.rarity],u=cal?1:E3.out5(seg(t,.1+i*.06,.26+i*.06)),bw=Math.min(w*.8,330),by=mine?y-(i+1)*27-2:y+B+5+i*27,bx=(f>0?0:w-bw)-(1-u)*f*bw-out*f*30;h.globalAlpha=al*u;h.fillStyle='#171412ea';D.poly(h,f>0?[[bx,by],[bx+bw,by],[bx+bw-9,by+24],[bx,by+24]]:[[bx+9,by],[bx+bw,by],[bx+bw,by+24],[bx,by+24]],'#171412ea');h.fillStyle=C.c;h.fillRect(f>0?bx:bx+bw-4,by,4,24);D.icon(h,(U[e.id]||[V[e.id]&&V[e.id].ic])[0],f>0?bx+20:bx+bw-20,by+12,18,C.c);const nw=S.widthOf(p.name,14,BODY1,700),X1=f>0?bx+34:bx+bw-34;S.say(p.name,X1,by+13,14,C.c,{ax});S.say(w<360&&e.fx.length>1?say({...e,fx:e.fx.slice(0,1)},mine)+' ほか':say(e,mine),X1+f*(nw+8),by+13,12,'#d9d3c2',{ax,max:bw-nw-60})});
 // 縁の線
 h.globalAlpha=al;h.fillStyle=T.c;const lw=hi?3:2;h.fillRect(f>0?xl-20:xl+(hi?-30:sl),y-lw/2,(W1+(hi?50:0))*q,lw);h.fillStyle=ur?RAR.UR.e:T.e;h.fillRect(f>0?xl-20:xl+(hi?-30:0),y+B-lw/2,(W1+(hi?50:0))*q,lw);if(ur){for(let i=0;i<5;i++){const u=seg(t,.2+i*.05,.34+i*.05);if(u>0)D.star(h,(f>0?xl+W1-22-i*22:xl+22+i*22),y+(mine?-1:B+1),9*E3.back(u),RAR.UR.e,'#5e0f0c')}}}

Object.assign(F,{passClip:clip,PHASE:phase,WHEN,DUR,BH,plate,motif:id=>U[id]?'U:'+id:V[id]&&V[id].ic+'|'+V[id].m.map(x=>x.join(':')).join(),unique:Object.keys(U),icons:id=>U[id]?U[id][0]:V[id]&&V[id].ic,sayFx:say,M,crest,laurel,RANK});
})(globalThis);
