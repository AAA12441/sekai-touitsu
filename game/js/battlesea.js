// 海の戦いの絵。沿岸戦(coast:陸から船団を撃つ)と海上戦(open:艦隊どうし)の、海面・海岸・船・水柱・沈没を受け持つ
// 舞台の全体(空・兵士・車両・カメラ・爆発)は battlescene.js のものをそのまま使い、足りない所だけをここで足す。勝敗や損害には関わらない
(function(G){'use strict';const WU=G.WU,{Px,sprite,ramp,mix,fbm,hash,bayer,clamp,smooth,INK,char,flip,cut,band}=WU.px,{CFG,spring}=WU.mo;
const face=s=>s?-1:1,half=x=>Math.round(x*2)/2;
/* 船の種類。どれも右向き
   img:絵(もとの絵から列を抜いたり繰り返したりして作る) wl:水に沈んで見えない長さ red:喫水線の帯(国の色)の上端と下端の行 gun・mis:砲口と発射筒の位置(船の真ん中の水面から) mast:船尾の旗ざおの根もと */
const KIND={
 dd:{img:o=>sprite('ship1',o),wl:1,red:[48,51],gun:[30,10],mis:[[-26,11],[-10,11]],mast:[-33,7]},          // 軍艦
 ff:{img:o=>cut(sprite('ship1',o),[[0,18],[54,146]]),wl:1,red:[48,51],gun:[39,10],mis:[[-15,11]],mast:[-25,7]}, // 護衛艦
 tr:{img:o=>sprite('land0',o),wl:2,red:[42,46],gun:[-12,14],mis:[],mast:[-27,9]},                       // 上陸用の小さい輸送艦
 cg:{img:o=>cut(sprite('land0',o),[[0,86],[46,117]]),wl:2,red:[42,46],gun:[-20,14],mis:[],mast:[-37,9]}};   // 大きい輸送艦
// 前に出る船から順。船団は輸送艦を軍艦が守り、迎え撃つ艦隊は軍艦だけ
const FLEET=['dd','cg','ff','tr','dd','cg'],HUNT=['dd','ff','dd','ff','dd','ff'];

/* e:battlescene.js が渡す道具。o・c・大きさ・色のほか、R(演出のくじ)・QL(豪華さ)・anim(コマ絵を置く)・after・blast・gun(まっすぐ飛ぶ弾)・arc(山なりの弾)・targets(s)(その側の生きている標的)など */
WU.seaScene=e=>{const{o,c,SW,SH,HZ,VW,LY,fx0,anim,pale,smoke,after,bit,sparks,SND,spr,shadeOf,shoreX,isSea,sun,rs,R,QL,gun,arc}=e,rnd=R,pick=R.pick,coast=o.nav==='coast',fs=o.atkL?1:0,as=face(1-fs),H=SH-HZ; // fs:船団の側 as:沿岸戦で海のある向き
 const afloat=s=>!coast||s===fs,dusk=e.dusk,ice=o.t==='a';
 const tone=h=>shadeOf(ice?mix(h,'#7d97a8',.22):h),DEEP=['#0f2a47','#153a5a','#1c4b6c','#2a627f','#437f95'].map(tone),SHAL=['#2f7f8e','#4a9fa2','#78bfb4','#a9d8c4'].map(tone),FOAM=dusk?'#ffe9dc':'#f1fafa',PALE=mix(DEEP[4],FOAM,.45),LIT=mix(DEEP[4],FOAM,.16),DARK=mix(DEEP[0],INK,.25);
 /* ---- 動かない海 ---- 水平線の近くは明るく、手前ほど深い色。岸に近い浅瀬は緑がかる */
 const paint=p=>{for(let Y=HZ*2;Y<SH*2;Y++){const y=Y/2,t=(y-HZ)/H,z=1+t*1.6,sx=coast?shoreX(y):0;for(let X=0;X<SW*2;X++){const x=X/2,d=coast?(x-sx)*as:999;if(d<=0)continue;const b=bayer(X,Y)-.5,n=fbm(x*.022/z+o.seed,(y-HZ)*.1/z+7,3),near=1-d/Math.max(8,24+t*16+(n-.5)*70);
   let k;if(near+b*.16>0)k=SHAL[clamp(near*4.2+b*.9|0,0,3)];else k=DEEP[clamp(3.9-Math.sqrt(t)*3.7+(n-.5)*4.2+b*.8,0,4)|0];if(y<HZ+1)k=mix(DEEP[4],e.sky[3],.45);p.set(X,Y,k)}}};
 /* ---- 動く波 ---- */
 const WAVES=Array.from({length:o.lite?150:430},()=>{const t=rnd()**1.25;return{x:rnd(SW),y:half(HZ+2+t*(H-3)),t,ph:rnd(1),sp:rnd(.22,.5),l:3+t*rnd(5,13),cap:rnd()<.2}}).filter(w=>!coast||(w.x-shoreX(w.y))*as>10);
 const GLIT=sun?Array.from({length:o.lite?14:34},()=>({x:rnd(-1,1),t:rnd()**1.4,ph:rnd(9)})):[];
 function water(clock,cam,cx,vw){
  for(const w of WAVES){if(w.x<cx-20||w.x>cx+vw+20)continue;const q=(clock*w.sp+w.ph)%1;if(q>.86)continue;const k=Math.sin(q/.86*Math.PI),l=half(w.l*k);if(l<1)continue;const x=half(w.x+(q-.4)*7*(coast?-as:1)-l/2);c.fillStyle=w.cap&&k>.72?FOAM:w.t<.25?LIT:k>.6?PALE:LIT;c.fillRect(x,w.y,l,w.t>.55&&k>.7?1:.5);if(w.t>.3){c.fillStyle=DARK;c.fillRect(x+1,w.y+(w.t>.55&&k>.7?1:.5),Math.max(1,l-1),.5)}}
  // 太陽や空の照り返し。太陽の真下に帯になって光る
  if(sun)for(const g of GLIT){if(Math.sin(clock*5+g.ph*7)<.1)continue;const x=half(cx+sun[0]+g.x*(5+g.t*20)),y=half(HZ+1+g.t*H*.62);if(coast&&(x-shoreX(y))*as<4)continue;c.fillStyle=dusk?'#ffc98a':'#fff6d2';c.fillRect(x,y,2+g.t*5|0,.5)}
  if(coast)surf(clock)}
 // 海岸に打ち寄せる波。沖から2列が寄せ、波打ち際で白く砕けて引く
 // 行ごとの波の遅れは変わらないので、先に求めておく
 const LAG=coast?[0,1].map(j=>Float32Array.from({length:SH},(_,y)=>j*.5+fbm(y*.045,j*9+o.seed,2)*1.1)):null;
 function surf(clock){const T=clock*4|0;for(let y=HZ;y<SH;y++){const s=shoreX(y),big=.45+(y-HZ)/H*.55;for(let j=0;j<2;j++){const ph=clock*.2+LAG[j][y],q=ph%1,d=(1-q)*24*big;if(hash(y>>1,(ph|0)*7+j)<.62-q*.45)continue;c.fillStyle=q>.55?FOAM:PALE;c.fillRect(half(s+as*d)-(as<0?2:0),y,1+q*2.5*big,q>.6?1:.5)}
   const w=s+as*(1+Math.sin(clock*1.3+y*.06)*2.2);c.fillStyle=FOAM;c.fillRect(half(w)-(as<0?2:0),y,2+(hash(y,T>>1)*2|0),1);if(hash(y>>1,T>>2)>.45){c.fillStyle=PALE;c.fillRect(half(w+as*(4+hash(y>>2,3)*4)),y,3,.5)}}}
 /* 岩場。波打ち際と浅瀬に置く。人や車両は通らない所なので、当たりは見ない */
 const rocks=coast?(()=>{const st=ramp(shadeOf(ice?'#93a2b4':o.t==='d'?'#a8845c':'#7d7873')),I=[sprite('rock',{cloth:st}),sprite('stone',{cloth:st}),sprite('stone',{cloth:st})],L=[];for(const base of[.03,.34,.8])for(let i=0;i<4;i++){const y=Math.round(LY(clamp(base+rs()*.13-.05,-.05,1)));L.push({i:I[i%3],x:half(shoreX(y)+as*(rs()*17-3)),y,f:rs()<.5})}return L})():[];
 const rockDraw=(r,clock)=>{spr(r.i,r.x,r.y+1,r.f);if(!isSea(r.x,r.y))return;const w=r.i.width/4,n=Math.sin(clock*1.6+r.y);c.fillStyle=FOAM;for(let x=-w;x<w;x+=2)if(hash(x+40|0,(clock*3|0)+r.y)>.35)c.fillRect(half(r.x+x),r.y+(n>.3?.5:0),2,1)};

 /* ---- 船 ---- */
 const made={},art=(k,s)=>made[k+s]=made[k+s]||(()=>{const K=KIND[k],col=o.col[s],gray=mix(s?'#5f6478':'#93a1af',col,.2),i=band(K.img({cloth:ramp(shadeOf(gray)),flag:col}),K.red[0],K.red[1],mix(shadeOf(col),INK,.12)),d=char(i),w=i.width/2;return{...K,w,h:i.height/2,im:[i,flip(i)],bad:[d,flip(d)]}})();
 const ships=[[],[]],rings=[],foam=[],flot=[],FMAX=o.lite?60:210,all=()=>[...ships[0],...ships[1]],alive=s=>ships[s].filter(q=>!q.dead);
 // 船の並び。奥行きを等間隔に分け、前後2列に互い違いに置く。船団の数は兵の数で変わる(3〜6隻)
 {const lanes=clamp(Math.floor(H/21),3,6),big=Math.max(1,...o.men);for(const s of[0,1])if(afloat(s)&&o.men[s]>0){const n=clamp(Math.round(lanes*(o.men[s]/big)**.4),Math.min(3,lanes),lanes),L=s===fs?FLEET:HUNT;for(let i=0;i<n;i++){const k=L[i%6],a=art(k,s),y=Math.round(LY(clamp((i+.35)/n+(rs()-.5)*.05,.02,.97))),ox=(i%2?16:0)+rs()*4+(s===fs&&(k==='cg'||k==='tr')?4:0);
   ships[s].push({s,k,a,y,ox,x:0,vx:0,dir:face(s),wan:0,next:rnd(1,3),C:CFG.sea[k],ph:rs()*6,cool:rnd(.6,2.4),rec:0,jolt:0,hurt:0,sm:0,fl:rs()*4,wk:0,tl:{x:0,v:0},hv:{x:0,v:0},doom:0,late:0,out:rnd(.7),dead:0})}}
  for(const q of all())q.x=goal(q)-q.dir*(coast?46:58+rs()*14)}
 // 船のいる所。海上戦では前線から、沿岸戦では岸から、へさきが離れるように決める
 function goal(q){const f=face(q.s);return coast?shoreX(q.y)+as*(q.a.w/2+21+q.ox)+q.wan:e.fr()-f*(q.a.w/2+6+q.ox)+q.wan}
 const splash=(x,y,n)=>{for(let i=0;i<n*(QL.smk<.6?.45:1);i++){const up=i%3===0;bit({x:x+rnd(-2,2),y,h:2,vx:rnd(-1,1)*(up?10:36),vy:rnd(-6,6),vh:up?rnd(80,135):rnd(35,90),c:pick([FOAM,FOAM,PALE]),s:rnd()<.3?1.5:1})}},ring=(x,y,k,t=0)=>{if(rings.length<30)rings.push({x,y,t,k})};
 // 水柱。立ち上がり、しぶきが落ち、霧が風に流れる。k:大きさ0〜2
 function plume(x,y,k=1){y=clamp(y,HZ+3,SH+3);SND.splash(k);if(k)e.shake(k*.5);anim(fx0.water,x,y+1,y+1,rnd(7.5,10),{flip:rnd()<.5});if(k)for(let i=0;i<k+1;i++)after(rnd(.03,.16),()=>anim(fx0.water,x+rnd(-5,5)*k,y+rnd(-1,2),y+(i%2?2:0),rnd(9,12),{flip:rnd()<.5}));splash(x,y,[7,14,22][k]);ring(x,y,1+k*.5);if(k)ring(x,y,.7+k*.4,-.25);if(k)after(.35,()=>{for(let i=0;i<k*2*QL.smk;i++)pale(x+rnd(-6,6),y-rnd(4,12)*k,y+1,rnd(4,6),{vy:rnd(-8,2),drag:1.4,up:1,wk:1.8})});
  for(const q of all())if(!q.dead&&Math.abs(q.x-x)<q.a.w*.8&&Math.abs(q.y-y)<16)q.tl.v+=Math.sign(q.x-x)*-.03*(k+.5)}
 // 船への命中。(x,y)は当たった所
 function strike(q,x,y,k){e.shake([.6,1.5,3][k]);SND.boom([.4,.65,1][k]);anim([fx0.small,fx0.mid,fx0.big][k],x,y+4,q.y+1.5,[11,9,7][k],{flip:rnd()<.5,ease:.65});if(k)after(rnd(.05,.14),()=>anim(fx0.small,x+rnd(-9,9),y+rnd(-3,4),q.y+1.6,9,{flip:rnd()<.5,ease:.65}));sparks(x,y,q.y+1,5+k*3);for(let i=0;i<(2+k*2)*QL.smk;i++)after(.14+i*.08,()=>smoke(x+rnd(-6,6),y-rnd(6),q.y+1,k>1&&i%2?1.4:1));for(let i=0;i<(5+k*6)*(QL.smk<.6?.4:1);i++)bit({x,y:q.y+1,h:q.y-y,vx:rnd(-48,48),vy:rnd(-5,5),vh:rnd(20,85),c:i%3?pick(['#fff3b0','#ffb13c','#f0701f']):'#3a3f4a',s:rnd()<.4?1.5:1});q.hurt=Math.min(1,q.hurt+.1+k*.07);q.jolt=1;q.tl.v+=Math.sign(x-q.x||1)*.05*(k+1);q.hv.v+=4+k*4}
 /* 船 q をねらう1発。ty:shell 砲弾・mis ミサイル・flat まっすぐな弾。当たるかどうかは撃つときに決め、弾はその所へ飛ぶ。end があれば必ず当たり、着いたら end を呼ぶ */
 function shell(x,y,q,ty,z,end){const hit=end||rnd()<.5,k=ty==='mis'?1+(rnd()<.35):rnd()<.55?1:0,ox=hit?rnd(-.32,.32)*q.a.w:rnd(-.7,.7)*q.a.w,oy=hit?-rnd(4,q.a.h*.42):rnd()<.5?rnd(4,10):-rnd(5,10),d=Math.hypot(q.x+ox-x,q.y+oy-y),land=(X,Y)=>{if(end)return end(X,Y);if(hit&&!(q.dead>.8))strike(q,X,Y,k);else plume(X,hit?q.y:Y,k)},g={q,ox,oy,z:Math.max(q.y,z)+2,end:land};
  if(ty==='flat')gun(x,y,{...g,big:1,len:9,v:420});else if(ty==='mis')arc(x,y,{...g,ty,h:16+d*.17,T:.55+d/190});else arc(x,y,{...g,h:7+d*.16,T:.36+d/235})}
 // 陸の部隊への1発
 function ashore(x,y,t,ty,z,end){const k=ty==='mis'?1+(rnd()<.35):rnd()<.6?1:0,ox=end?0:rnd(-12,12),oy=end?t.v===1?-t.a.h*.35:0:rnd(-5,5),d=Math.hypot(t.x+ox-x,t.y-y);const g={q:t,ox,oy,z:Math.max(t.y,z)+2,end:end||((X,Y)=>e.blast(X,Y,k))};ty==='mis'?arc(x,y,{...g,ty,h:16+d*.17,T:.55+d/190}):arc(x,y,{...g,h:9+d*.2,T:.4+d/235})}
 // 砲口の位置。船の傾きも入れる
 const port=(q,m)=>[q.x+q.dir*m[0],q.y-m[1]+q.hv.x+q.tl.x*q.dir*m[0]];
 function puffAt(q,x,y,f,big){anim(fx0.mf[big?1:0],x-(big?f:0),y,q.y+2,big?18:26,{flip:f<0});if(!big)return;q.rec=1;q.tl.v-=q.dir*q.C.kick*2.5;SND.cannon();for(let j=0;j<4;j++)pale(x+f*(4+j*4),y+rnd(-1,1),q.y+1,rnd(5,9),{vx:f*rnd(14,44),vy:rnd(-7,-1),drag:3,up:4});ring(x+f*6,q.y+2,.5)}
 // 撃つ。J={q,end} があれば、その相手に必ず当てる
 function fire(q,J){const T=e.targets(1-q.s);if(!J&&!T.length)return;const t=J?J.q:pick(T),K=q.a,f=q.dir,mis=K.mis.length&&rnd()<(q.k==='dd'?.5:.35),to=(x,y,ty,end)=>(t.ship?shell:ashore)(x,y,t,ty,q.y+1,end);
  if(mis){const n=q.k==='dd'?2:1;for(let i=0;i<n;i++)after(i*.24,()=>{const end=i===0&&J&&J.end;if(q.dead&&!end)return;const[x,y]=port(q,K.mis[i%K.mis.length]);SND.jet();q.tl.v+=q.dir*.05;for(let j=0;j<6;j++)pale(x-f*(3+j*4),y+rnd(-1,4),q.y+1,rnd(5,8),{vx:-f*rnd(12,34),vy:rnd(-9,0),drag:2.4,up:6});to(x,y,'mis',end)})}
  else if(K.mis.length){const n=2+(q.k==='dd');for(let i=0;i<n;i++)after(i*.2,()=>{const end=i===0&&J&&J.end;if(q.dead&&!end)return;const[x,y]=port(q,K.gun);puffAt(q,x,y,f,1);to(x,y,'shell',end)})}
  // 輸送艦は機銃だけ。水面に着弾の列ができる
  else for(let i=0;i<6;i++)after(i*.09,()=>{const end=i===5&&J&&J.end;if(q.dead&&!end)return;const[x,y]=port(q,K.gun);puffAt(q,x,y,f,0);if(i%2)SND.gun();gun(x,y,{q:t,ox:end?0:rnd(-14,14),oy:end?-4:rnd(-7,6),z:Math.max(q.y,t.y)+2,big:1,len:7,v:360,end:end||((X,Y)=>{if(t.ship&&!t.dead&&Y<t.y-2&&Math.abs(X-t.x)<t.a.w*.45)sparks(X,Y,t.y+2,3);else if(isSea(X,Y)){splash(X,Y,2);if(i%3===0)ring(X,Y,.4)}else e.blast(X,Y,0)})})})}
 // 倒す役目を引き受ける。撃てる船がなければ false
 function order(s,t,end){if(!afloat(s))return false;const A=alive(s).filter(q=>!q.doom),L=A.filter(q=>!q.J);if(!L.length)return false;let b=L[0];for(let i=0;i<3;i++){const q=pick(L);if(Math.abs(q.y-t.y)+(q.a.mis.length?0:30)<Math.abs(b.y-t.y)+(b.a.mis.length?0:30))b=q}b.J={q:t,end};b.cool=Math.min(b.cool,rnd(.18));return true}
 function salvo(s){if(!afloat(s))return;for(const q of alive(s))if(q.a.mis.length)after(rnd(.18),()=>{if(q.dead)return;const[x,y]=port(q,q.a.gun);puffAt(q,x,y,q.dir,1);q.cool=Math.max(q.cool,.8)})}
 /* 沈む。命中の大爆発→誘爆→傾きながら沈む→泡と漂う破片。どちらへ傾くかは船ごとに違う */
 function sink(q){if(q.dead)return;q.dead=.001;q.lean=(rnd()<.5?-1:1)*rnd(.2,.36);strike(q,q.x+rnd(-6,6),q.y-q.a.h*.3,2);e.freeze();const at=(t,x,k)=>after(t,()=>{if(q.dead)strike(q,q.x+x*q.a.w,q.y-q.a.h*rnd(.12,.3),k)});at(rnd(.18,.3),-q.dir*.25,1);at(rnd(.6,.9),q.dir*.2,1);at(rnd(1.1,1.5),-q.dir*.08,0);after(1.9,()=>plume(q.x+rnd(-12,12),q.y+2,1));
  for(let i=0;i<9;i++)after(2.2+i*.22,()=>{ring(q.x+rnd(-.3,.3)*q.a.w,q.y+rnd(-1,3),rnd(.5,1.4));splash(q.x+rnd(-.25,.25)*q.a.w,q.y+1,2)});if(QL.smk>.6)after(2.6,()=>{for(let i=0;i<6&&flot.length<30;i++)flot.push({x:q.x+rnd(-.4,.4)*q.a.w,y:half(q.y+rnd(-3,5)),v:rnd(-2.5,2.5),l:rnd(1.5,4),ph:rnd(6),t:0})})}
 /* 1コマ進める。st.al・st.ar(残っている強さの割合)に合わせて沈める。早送りとスキップでも、最後の数は同じになる
    船団が敗れたとき(全滅)は1隻も残らず、それ以外で敗れた側は、向きを変えて引き揚げる */
 let gap=0;function step(dt,st,over,winL,clock){gap-=dt;const pw=[st.al,st.ar];for(const s of[0,1]){if(!ships[s].length)continue;const lose=over&&(winL?s===1:s===0),wipe=lose&&s===fs,A=alive(s),keep=wipe?0:Math.max(1,Math.round(ships[s].length*pw[s]));
   // 沈める船を決め、相手の誰かに撃たせる。沈み始めるのは、弾が着いたとき
   const U=A.filter(q=>!q.doom);if(U.length>keep&&gap<=0){const q=U.sort((a,b)=>b.hurt-a.hurt||a.ox-b.ox)[0];gap=over?.16:.3;if(over)sink(q);else{q.doom=2.8;e.doom(q,1-s,()=>sink(q))}}
   for(const q of A)if(q.doom&&(q.doom=Math.min(q.doom,over?.6:9)-dt)<=0&&!q.dead){q.doom=1;sink(q)}
   for(const q of ships[s]){q.rec=Math.max(0,q.rec-dt*3);q.jolt=Math.max(0,q.jolt-dt*1.6);q.fl+=dt*9;spring(q.tl,22,2.1,dt);spring(q.hv,30,3.2,dt);
    if(q.dead){q.dead+=dt;q.x+=q.vx*dt*.5;q.vx*=1-dt;q.sm-=dt;if(q.sm<=0&&q.dead<4.6){q.sm=(q.dead<2.4?.14:.26)/QL.smk;smoke(q.x+rnd(-.3,.3)*q.a.w,q.y-8,q.y+1,q.dead<2.6&&rnd()<.4?1.4:1);if(q.dead>.8)foamAdd(q.x+rnd(-.5,.5)*q.a.w,q.y+rnd(-1,3),rnd(3,7))}continue}
    q.next-=dt;if(q.next<=0){q.next=rnd(2,4.2);q.wan=rnd(-7,7)}const away=lose&&!wipe;if(over&&q.out>0){q.out-=dt}const turn=away&&q.out<=0;let tx=turn?q.x+face(1-s)*60:goal(q);if(over&&!lose&&!coast)tx+=face(s)*22;if(turn&&q.dir!==face(1-s)&&Math.abs(q.vx)<4)q.dir=face(1-s);
    // 船は重く、速さはゆっくりとしか変わらない。速さが変わると、前後に傾く
    const C=q.C,v=clamp((tx-q.x)*.55,-1,1)*(turn?C.v*1.15:Math.abs(tx-q.x)>30?C.v:C.v*.36),dv=(v-q.vx)*Math.min(1,dt*C.acc*1.7);q.vx+=dv;q.x+=q.vx*dt;q.tl.v-=dv*.012;
    const w=Math.abs(q.vx),b=Math.sign(q.vx);q.wk-=dt*w;if(q.wk<=0&&w>2){q.wk=1.9;const x=q.x-b*q.a.w*.47;foamAdd(x,q.y+rnd(-1,1.5),rnd(3,7));if(w>8)for(const d of[-1,1])foamAdd(q.x+b*q.a.w*rnd(.1,.4),q.y+d*1.5,rnd(2,4),d*w*.11);if(w>10&&rnd()<.5)bit({x:q.x+b*q.a.w*.45,y:q.y+1,h:2,vx:-b*rnd(4,14),vy:rnd(-2,4),vh:rnd(18,34+w*.5),c:FOAM})}
    const hurt=Math.max(q.hurt*.8,(1-pw[s])*.75);q.bad=hurt;q.sm-=dt;if(hurt>.3&&q.sm<=0){q.sm=(.62-hurt*.42)/QL.smk;smoke(q.x-q.dir*q.a.w*.12+rnd(-4,4),q.y-q.a.h*.55,q.y+1,hurt>.6&&rnd()<.3?1.4:1)}
    q.cool-=dt;if(q.J&&q.J.q.dead)q.J=null;if(q.cool<=0&&!over&&!e.held()){q.cool=q.a.mis.length?rnd(1.700,3.400):rnd(1.500,2.900);const J=q.J;q.J=null;fire(q,J)}}}
  for(const f of foam)if(f.v)f.y+=f.v*dt;for(let i=flot.length-1;i>=0;i--){const f=flot[i];f.x+=f.v*dt;if((f.t+=dt)>7)flot.splice(i,1)}
  for(const L of[rings,foam])for(let i=L.length-1;i>=0;i--)if((L[i].t+=dt)>(L===rings?1.300:2.600))L.splice(i,1)}
 const foamAdd=(x,y,l,v=0)=>{if(foam.length<FMAX&&(!coast||(x-shoreX(y))*as>2))foam.push({x,y:half(y),l,v,t:0})};
 // 海面に寝ているもの。航跡の泡と、着弾の輪
 function flat(clock){for(const f of flot){const y=half(f.y+Math.sin(clock*1.7+f.ph)*.6),l=half(f.l);if(f.t>6&&(f.t*8|0)%2)continue;c.fillStyle=INK;c.fillRect(half(f.x),y,l,1);c.fillStyle='#5a4a40';c.fillRect(half(f.x),y,l,.5)}for(const f of foam){const k=1-f.t/2.600,l=half(f.l*(.5+k*.5)),s=f.t*2.2;c.fillStyle=k>.55?FOAM:PALE;c.fillRect(half(f.x-l/2),half(f.y-s*.4),k>.3?l:1,k>.6?1:.5);if(k<.8)c.fillRect(half(f.x-l/2+2),half(f.y+s),Math.max(1,l-3),.5)}
  for(const r of rings){if(r.t<0)continue;const q=r.t/1.300,R=(3+q*15)*r.k;c.fillStyle=q<.5?FOAM:PALE;for(let i=0;i<22;i++){if(hash(i,r.x|0)<q*.9)continue;const a=i/22*Math.PI*2;c.fillRect(half(r.x+Math.cos(a)*R),half(r.y+Math.sin(a)*R*.32),q<.4?2:1.5,.5)}}}
 // 船体。波に合わせて列ごとに上下にずらし、水面より下は描かない。傾けても点の大きさが変わらない
 function hull(q,clock){const a=q.a,k=q.dead?clamp((q.dead-.5)/3.7,0,1):0,go=k*k*(3-2*k),f=q.dir<0?1:0,im=(q.dead>.25?a.bad:a.im)[f],sw=Math.sin(clock*1.25+q.ph)*.75+Math.sin(clock*2.05+q.ph*1.7+q.y*.06)*.45,roll=sw*q.C.roll+q.tl.x+(q.dead?q.lean*Math.min(1,k*1.8)*q.dir:0),off=Math.sin(clock*1.250+q.ph+1.3)*(.5+q.C.roll*22)+q.hv.x+go*a.h*1.250,x0=half(q.x-a.w/2-q.dir*q.rec*q.rec*2),top=q.y+a.wl-a.h,W=im.width,O=i=>half(off+roll*(i-W/2)/2);
  // 水に映る影
  c.fillStyle=DARK;const L=a.w*(1-go*.75);for(let j=0;j<3;j++){const l=L*(.94-j*.13);c.globalAlpha=.55-j*.13;c.fillRect(half(q.x-l/2+Math.sin(clock*2.4+j*2+q.ph)*1.500),q.y+j*1.500,half(l),1.500)}c.globalAlpha=1;
  for(let i=0;i<W;){const s=O(i);let j=i+1;while(j<W&&O(j)===s)j++;const y=top+s,h=Math.min(a.h,q.y-y);if(h>0)c.drawImage(im,i,0,j-i,h*2,x0+i/2,y,(j-i)/2,h);i=j}
  // 喫水線の白い泡と、へさきの波
  if(k<1){const T=clock*4|0,v=Math.abs(q.vx),l=L*.96;for(let x=-l/2;x<l/2;x+=2){const h=hash(x+90|0,T+q.y);if(h<(q.dead?.25:.5))continue;c.fillStyle=h>.72?FOAM:PALE;c.fillRect(half(q.x+x),q.y-(h>.86?1:.5),h>.8?3:2,1)}if(v>3&&!q.dead){const b=Math.sign(q.vx),x=q.x+b*a.w*(b===q.dir?.42:.46);c.fillStyle=FOAM;for(let j=0;j<4;j++){const w=2+(T+j&1);c.fillRect(half(x-b*j*2.500-w/2),q.y-3+j-(v>14?1:0),w,1)}}}
  if(q.dead){if(k<.75)for(const[z,x]of[[0,-.22],[2,.14]]){const F=fx0.fire[(q.fl+z)%4|0],y=q.y-a.h*.3+go*a.h*1.1;if(y<q.y+2)spr(F,q.x+x*a.w,y,z>0)}return}
  if(q.bad>.55)spr(fx0.fire[q.fl%4|0],q.x-q.dir*a.w*.16,q.y-a.h*.3+O(W/2),false);
  // 国の色の旗
  const X=q.x+q.dir*a.mast[0],Y=q.y-a.mast[1]-9+O(q.dir>0?0:W);c.fillStyle=INK;c.fillRect(half(X),half(Y),1,10);for(let i=0;i<9;i++){const w=half(Math.sin(i*.6-clock*7)*.8*(i/9));c.fillStyle=Math.cos(i*.6-clock*7)>.1?mix(o.col[q.s],'#ffffff',.22):o.col[q.s];c.fillRect(half(X-q.dir*(i+1)),half(Y)+w,1,5.500)}}
 // 奥行きの順に描くもの
 const drawHull=q=>hull(q,now),drawRock=r=>rockDraw(r,now);let now=0;const put=(add,clock,cx,vw)=>{now=clock;for(const q of all())if(!(q.dead>4.3)&&q.x>cx-60&&q.x<cx+vw+60)add(q.y,drawHull,q,2);for(const r of rocks)add(r.y,drawRock,r)};
 // あてのない砲撃。船のいる側なら船のまわりの海、陸なら岸の内側へ、相手の側から飛んでくる
 const stray=s=>{if(afloat(s)){const A=alive(s);if(A.length){const q=pick(A);e.mortar(1-s,{x:q.x+rnd(-.8,.8)*q.a.w,y:clamp(q.y+(rnd()<.5?rnd(5,13):-rnd(5,11)),HZ+4,SH+2)},rnd()<.4?1:0,(X,Y)=>plume(X,Y,rnd()<.4?1:0))}}else{const y=LY(rnd(-.02,1));e.mortar(1-s,{x:shoreX(y)-as*rnd(12,82),y},rnd()<.4?1:0)}};
 for(const q of all())q.ship=1;
 return{coast,fs,as,paint,water,flat,step,put,plume,shell,scratch:(q,x,y)=>strike(q,x,y,0),order,salvo,stray,alive,ships,afloat,busy:()=>foam.length+rings.length+flot.length}};
})(globalThis);
