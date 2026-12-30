// 海の戦いの絵。沿岸戦(coast:陸から船団を撃つ)と海上戦(open:艦隊どうし)の、海面・海岸・船・水柱・沈没を受け持つ
// 舞台の全体(空・兵士・車両・カメラ・爆発)は battlescene.js のものをそのまま使い、足りない所だけをここで足す。勝敗や損害には関わらない
(function(G){'use strict';const WU=G.WU,{Px,sprite,ramp,mix,fbm,hash,bayer,clamp,smooth,INK,char,flip,cut,band}=WU.px;
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=l=>l[Math.random()*l.length|0],face=s=>s?-1:1,half=x=>Math.round(x*2)/2;
/* 船の種類。どれも右向き
   img:絵(もとの絵から列を抜いたり繰り返したりして作る) wl:水に沈んで見えない長さ red:喫水線の帯(国の色)の上端と下端の行 gun・mis:砲口と発射筒の位置(船の真ん中の水面から) mast:船尾の旗ざおの根もと */
const KIND={
 dd:{img:o=>sprite('ship1',o),wl:1,red:[48,51],gun:[30,10],mis:[[-26,11],[-10,11]],mast:[-33,7]},          // 軍艦
 ff:{img:o=>cut(sprite('ship1',o),[[0,18],[54,146]]),wl:1,red:[48,51],gun:[39,10],mis:[[-15,11]],mast:[-25,7]}, // 護衛艦
 tr:{img:o=>sprite('land0',o),wl:2,red:[42,46],gun:[-12,14],mis:[],mast:[-27,9]},                       // 上陸用の小さい輸送艦
 cg:{img:o=>cut(sprite('land0',o),[[0,86],[46,117]]),wl:2,red:[42,46],gun:[-20,14],mis:[],mast:[-37,9]}};   // 大きい輸送艦
// 前に出る船から順。船団は輸送艦を軍艦が守り、迎え撃つ艦隊は軍艦だけ
const FLEET=['dd','cg','ff','tr','dd','cg'],HUNT=['dd','ff','dd','ff','dd','ff'];

/* e:battlescene.js が渡す道具。o・c・大きさ・色のほか、anim(コマ絵を置く)・after・blast・shot・targets(s)(その側の生きている標的)など */
WU.seaScene=e=>{const{o,c,SW,SH,HZ,VW,LY,fx0,anim,after,bits,SND,spr,shadeOf,shoreX,isSea,sun,rs}=e,coast=o.nav==='coast',fs=o.atkL?1:0,as=face(1-fs),H=SH-HZ; // fs:船団の側 as:沿岸戦で海のある向き
 const afloat=s=>!coast||s===fs,dusk=e.dusk,ice=o.t==='a';
 const tone=h=>shadeOf(ice?mix(h,'#7d97a8',.22):h),DEEP=['#0f2a47','#153a5a','#1c4b6c','#2a627f','#437f95'].map(tone),SHAL=['#2f7f8e','#4a9fa2','#78bfb4','#a9d8c4'].map(tone),FOAM=dusk?'#ffe9dc':'#f1fafa',PALE=mix(DEEP[4],FOAM,.45),LIT=mix(DEEP[4],FOAM,.16),DARK=mix(DEEP[0],INK,.25);
 /* ---- 動かない海 ---- 水平線の近くは明るく、手前ほど深い色。岸に近い浅瀬は緑がかる */
 const paint=p=>{for(let Y=HZ*2;Y<SH*2;Y++){const y=Y/2,t=(y-HZ)/H,z=1+t*1.6,sx=coast?shoreX(y):0;for(let X=0;X<SW*2;X++){const x=X/2,d=coast?(x-sx)*as:999;if(d<=0)continue;const b=bayer(X,Y)-.5,n=fbm(x*.022/z+o.seed,(y-HZ)*.1/z+7,3),near=1-d/Math.max(8,24+t*16+(n-.5)*70);
   let k;if(near+b*.16>0)k=SHAL[clamp(near*4.2+b*.9|0,0,3)];else k=DEEP[clamp(3.9-Math.sqrt(t)*3.7+(n-.5)*4.2+b*.8,0,4)|0];if(y<HZ+1)k=mix(DEEP[4],e.sky[3],.45);p.set(X,Y,k)}}};
 /* ---- 動く波 ---- */
 const WAVES=Array.from({length:o.lite?150:430},()=>{const t=Math.random()**1.25;return{x:rnd(SW),y:half(HZ+2+t*(H-3)),t,ph:rnd(1),sp:rnd(.22,.5),l:3+t*rnd(5,13),cap:Math.random()<.2}}).filter(w=>!coast||(w.x-shoreX(w.y))*as>10);
 const GLIT=sun?Array.from({length:o.lite?14:34},()=>({x:rnd(-1,1),t:Math.random()**1.4,ph:rnd(9)})):[];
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
 const ships=[[],[]],rings=[],foam=[],lobs=[],FMAX=o.lite?50:150,all=()=>[...ships[0],...ships[1]],alive=s=>ships[s].filter(q=>!q.dead);
 // 船の並び。奥行きを等間隔に分け、前後2列に互い違いに置く。船団の数は兵の数で変わる(3〜6隻)
 {const lanes=clamp(Math.floor(H/21),3,6),big=Math.max(1,...o.men);for(const s of[0,1])if(afloat(s)&&o.men[s]>0){const n=clamp(Math.round(lanes*(o.men[s]/big)**.4),Math.min(3,lanes),lanes),L=s===fs?FLEET:HUNT;for(let i=0;i<n;i++){const k=L[i%6],a=art(k,s),y=Math.round(LY(clamp((i+.35)/n+(rs()-.5)*.05,.02,.97))),ox=(i%2?16:0)+rs()*4+(s===fs&&(k==='cg'||k==='tr')?4:0);
   ships[s].push({s,k,a,y,ox,x:0,vx:0,dir:face(s),wan:0,next:rnd(1,3),ph:rs()*6,cool:rnd(.6,2.4),rec:0,jolt:0,hurt:0,sm:0,fl:rs()*4,wk:0,dead:0})}}
  for(const q of all())q.x=goal(q)-q.dir*(coast?46:58+rs()*14)}
 // 船のいる所。海上戦では前線から、沿岸戦では岸から、へさきが離れるように決める
 function goal(q){const f=face(q.s);return coast?shoreX(q.y)+as*(q.a.w/2+21+q.ox)+q.wan:e.fr()-f*(q.a.w/2+6+q.ox)+q.wan}
 const splash=(x,y,n)=>{for(let i=0;i<n*(o.lite?.4:1);i++)bits.push({x:x+rnd(-2,2),y,h:2,vx:rnd(-34,34),vy:rnd(-6,6),vh:rnd(40,105),c:pick([FOAM,FOAM,PALE]),s:Math.random()<.3?1.5:1,t:0})};
 // 水柱。k:大きさ0〜2
 function plume(x,y,k=1){y=clamp(y,HZ+3,SH+3);SND.splash(k);anim(fx0.water,x,y+1,y+1,9);if(k)after(.05,()=>{anim(fx0.water,x-4-k,y+2,y+2,10);anim(fx0.water,x+4+k,y,y,11,{flip:true})});splash(x,y,[7,13,20][k]);if(rings.length<24)rings.push({x,y,t:0,k:1+k*.5})}
 // 船への命中
 function strike(q,x,k){const y=q.y-rnd(4,q.a.h*.42);e.shake([1,2,4][k]);SND.boom([.4,.65,1][k]);anim([fx0.small,fx0.mid,fx0.big][k],x,y+4,q.y+1.5,10,{flip:Math.random()<.5});for(let i=0;i<2+k*2;i++)after(.12+i*.07,()=>anim(pick(fx0.dark),x+rnd(-6,6),y-rnd(6),q.y+1,rnd(4,6),{vy:rnd(-24,-12),vx:e.wind()}));for(let i=0;i<(6+k*7)*(o.lite?.4:1);i++)bits.push({x,y:q.y+1,h:q.y-y,vx:rnd(-48,48),vy:rnd(-5,5),vh:rnd(20,80),c:i%3?pick(['#fff3b0','#ffb13c','#f0701f']):'#3a3f4a',s:Math.random()<.4?1.5:1,t:0});q.hurt=Math.min(1,q.hurt+.1+k*.07);q.jolt=1}
 // 標的 q への着弾。船なら、当たるか、すぐ横に水柱が立つ。陸の部隊なら、いつもの爆発(海に落ちれば水柱)
 function land(q,k){if(!q.ship){return e.blast(q.x+rnd(-11,11),q.y+rnd(-4,4),k)}if(Math.random()<.5&&!(q.dead>1))strike(q,q.x+rnd(-.34,.34)*q.a.w,k);else plume(q.x+rnd(-.65,.65)*q.a.w,q.y+rnd(-6,8),k)}
 /* 弧をえがく砲弾(shell)とミサイル(mis)。(x,y)から標的 q へ飛び、着いたら land */
 function lob(x,y,q,ty,z){if(lobs.length>26)return;const mis=ty==='mis',X=q.x+rnd(-8,8),Y=q.y-(q.ship?8:3),d=Math.hypot(X-x,Y-y);lobs.push({x,y,X,Y,q,mis,t:0,T:mis?.55+d/190:.3+d/260,h:mis?16+d*.17:5+d*.1,z:z??Math.max(q.y,y)+2,sm:0})}
 const at=(b,u)=>[b.x+(b.X-b.x)*u*(b.mis?.35+.65*u:1),b.y+(b.Y-b.y)*u-b.h*4*u*(1-u)];
 function fire(q){const T=e.targets(1-q.s);if(!T.length)return;const t=pick(T),K=q.a,f=q.dir,mis=K.mis.length&&Math.random()<(q.k==='dd'?.5:.35);
  if(mis){const n=q.k==='dd'?2:1;for(let i=0;i<n;i++)after(i*.22,()=>{if(q.dead)return;const[a,b]=K.mis[i%K.mis.length],x=q.x+f*a,y=q.y-b;SND.jet();for(let j=0;j<5;j++)anim(pick(fx0.pale),x-f*(3+j*4),y+rnd(-1,4),q.y+1,8,{vx:-f*14,vy:rnd(-8,0)});lob(x,y,t,'mis')})}
  else if(K.mis.length){const n=2+(q.k==='dd');for(let i=0;i<n;i++)after(i*.16,()=>{if(q.dead)return;const x=q.x+f*K.gun[0],y=q.y-K.gun[1];q.rec=1;SND.cannon();anim(fx0.mf[1],x-f,y,q.y+2,18,{flip:f<0});anim(pick(fx0.pale),x+f*7,y,q.y+1,8,{vx:f*8,vy:-7});lob(x,y,t,'shell')})}
  else for(let i=0;i<5;i++)after(i*.09,()=>{if(q.dead)return;const x=q.x+f*K.gun[0],y=q.y-K.gun[1];anim(fx0.mf[0],x,y,q.y+1,26,{flip:f<0});e.shot(x,y,t.x+rnd(-9,9),t.y-rnd(1,8),q.y+1,1);if(i%2)SND.gun();if(i===4)after(.2,()=>land(t,0))})}
 function sink(q){q.dead=.001;q.lean=(Math.random()<.5?-1:1)*rnd(.2,.34);strike(q,q.x,2);after(.22,()=>strike(q,q.x-q.dir*q.a.w*.25,1));after(.7,()=>strike(q,q.x+q.dir*q.a.w*.2,1));after(1.5,()=>plume(q.x,q.y+2,1));after(2.4,()=>{for(let i=0;i<3;i++)rings.push({x:q.x+rnd(-14,14),y:q.y,t:-i*.2,k:2})})}
 /* 1コマ進める。st.al・st.ar(残っている強さの割合)に合わせて沈める。早送りとスキップでも、最後の数は同じになる
    船団が敗れたとき(全滅)は1隻も残らず、それ以外で敗れた側は、向きを変えて引き揚げる */
 let gap=0;function step(dt,st,over,winL,clock){gap-=dt;const pw=[st.al,st.ar];for(const s of[0,1]){if(!ships[s].length)continue;const lose=over&&(winL?s===1:s===0),wipe=lose&&s===fs,A=alive(s),keep=wipe?0:Math.max(1,Math.round(ships[s].length*pw[s]));
   if(A.length>keep&&gap<=0){sink(A.slice().sort((a,b)=>b.hurt-a.hurt||a.ox-b.ox)[0]);gap=over?.16:.3}
   for(const q of ships[s]){q.rec=Math.max(0,q.rec-dt*3);q.jolt=Math.max(0,q.jolt-dt*1.6);q.fl+=dt*9;
    if(q.dead){q.dead+=dt;q.x+=q.vx*dt*.5;q.vx*=1-dt;q.sm-=dt;if(q.sm<=0&&q.dead<3.6){q.sm=.17;anim(pick(fx0.dark),q.x+rnd(-.3,.3)*q.a.w,q.y-9,q.y+1,3.8,{vy:rnd(-30,-16),vx:e.wind()+rnd(-2,2)});if(q.dead>.8)foamAdd(q.x+rnd(-.5,.5)*q.a.w,q.y+rnd(-1,3),rnd(3,7))}continue}
    q.next-=dt;if(q.next<=0){q.next=rnd(2,4.2);q.wan=rnd(-7,7)}const away=lose&&!wipe;let tx=away?q.x+face(1-s)*60:goal(q);if(over&&!lose&&!coast)tx+=face(s)*22;if(away)q.dir=face(1-s);
    const v=clamp((tx-q.x)*.55,-1,1)*(away?30:Math.abs(tx-q.x)>30?27:9);q.vx+=(v-q.vx)*Math.min(1,dt*1.7);q.x+=q.vx*dt;
    q.wk-=dt*Math.abs(q.vx);if(q.wk<=0&&Math.abs(q.vx)>2.500){q.wk=2.2;const b=Math.sign(q.vx);foamAdd(q.x-b*q.a.w*.47,q.y+rnd(-1.500,2),rnd(3,7));if(Math.abs(q.vx)>12&&Math.random()<.35)bits.push({x:q.x+b*q.a.w*.45,y:q.y+1,h:2,vx:-b*rnd(4,14),vy:rnd(-2,4),vh:rnd(18,42),c:FOAM,s:1,t:0})}
    const hurt=Math.max(q.hurt*.8,(1-pw[s])*.75);q.bad=hurt;q.sm-=dt;if(hurt>.3&&q.sm<=0){q.sm=.62-hurt*.42;anim(pick(fx0.dark),q.x-q.dir*q.a.w*.12+rnd(-4,4),q.y-q.a.h*.55,q.y+1,3.6,{vy:rnd(-26,-15),vx:e.wind()+rnd(-2,2)})}
    q.cool-=dt;if(q.cool<=0&&!over){q.cool=q.a.mis.length?rnd(1.500,3):rnd(1.300,2.600);fire(q)}}}
  for(let i=lobs.length-1;i>=0;i--){const b=lobs[i];b.t+=dt/b.T;if(b.t>=1){lobs.splice(i,1);if(!over||b.q.ship)land(b.q,b.mis?1+(Math.random()<.4):Math.random()<.6?1:0);continue}if(b.mis){b.sm-=dt;if(b.sm<=0){b.sm=o.lite?.12:.05;const[x,y]=at(b,Math.max(0,b.t-.04));anim(fx0.pale[b.t*9&1],x,y,b.z-1,11,{vy:-3})}}}
  for(const L of[rings,foam])for(let i=L.length-1;i>=0;i--)if((L[i].t+=dt)>(L===rings?1.300:2.600))L.splice(i,1)}
 const foamAdd=(x,y,l)=>{if(foam.length<FMAX&&(!coast||(x-shoreX(y))*as>2))foam.push({x,y:half(y),l,t:0})};
 // 海面に寝ているもの。航跡の泡と、着弾の輪
 function flat(){for(const f of foam){const k=1-f.t/2.600,l=half(f.l*(.5+k*.5)),s=f.t*2.2;c.fillStyle=k>.55?FOAM:PALE;c.fillRect(half(f.x-l/2),half(f.y-s*.4),k>.3?l:1,k>.6?1:.5);if(k<.8)c.fillRect(half(f.x-l/2+2),half(f.y+s),Math.max(1,l-3),.5)}
  for(const r of rings){if(r.t<0)continue;const q=r.t/1.300,R=(3+q*15)*r.k;c.fillStyle=q<.5?FOAM:PALE;for(let i=0;i<22;i++){if(hash(i,r.x|0)<q*.9)continue;const a=i/22*Math.PI*2;c.fillRect(half(r.x+Math.cos(a)*R),half(r.y+Math.sin(a)*R*.32),q<.4?2:1.5,.5)}}}
 // 船体。波に合わせて列ごとに上下にずらし、水面より下は描かない。傾けても点の大きさが変わらない
 function hull(q,clock){const a=q.a,k=q.dead?clamp((q.dead-.5)/3.1,0,1):0,go=k*k*(3-2*k),f=q.dir<0?1:0,im=(q.dead>.25?a.bad:a.im)[f],roll=Math.sin(clock*1.25+q.ph)*.016+Math.sin(clock*9)*q.jolt*.012+(q.dead?q.lean*Math.min(1,k*1.8)*q.dir:0),off=Math.sin(clock*1.500+q.ph*2)*.7+go*a.h*1.250,x0=half(q.x-a.w/2-q.dir*q.rec*q.rec*2),top=q.y+a.wl-a.h,W=im.width,O=i=>half(off+roll*(i-W/2)/2);
  // 水に映る影
  c.fillStyle=DARK;const L=a.w*(1-go*.75);for(let j=0;j<3;j++){const l=L*(.94-j*.13);c.globalAlpha=.55-j*.13;c.fillRect(half(q.x-l/2+Math.sin(clock*2.4+j*2+q.ph)*1.500),q.y+j*1.500,half(l),1.500)}c.globalAlpha=1;
  for(let i=0;i<W;){const s=O(i);let j=i+1;while(j<W&&O(j)===s)j++;const y=top+s,h=Math.min(a.h,q.y-y);if(h>0)c.drawImage(im,i,0,j-i,h*2,x0+i/2,y,(j-i)/2,h);i=j}
  // 喫水線の白い泡と、へさきの波
  if(k<1){const T=clock*4|0,v=Math.abs(q.vx),l=L*.96;for(let x=-l/2;x<l/2;x+=2){const h=hash(x+90|0,T+q.y);if(h<(q.dead?.25:.5))continue;c.fillStyle=h>.72?FOAM:PALE;c.fillRect(half(q.x+x),q.y-(h>.86?1:.5),h>.8?3:2,1)}if(v>3&&!q.dead){const b=Math.sign(q.vx),x=q.x+b*a.w*(b===q.dir?.42:.46);c.fillStyle=FOAM;for(let j=0;j<4;j++){const w=2+(T+j&1);c.fillRect(half(x-b*j*2.500-w/2),q.y-3+j-(v>14?1:0),w,1)}}}
  if(q.dead){if(k<.75)for(const[z,x]of[[0,-.22],[2,.14]]){const F=fx0.fire[(q.fl+z)%4|0],y=q.y-a.h*.3+go*a.h*1.1;if(y<q.y+2)spr(F,q.x+x*a.w,y,z>0)}return}
  if(q.bad>.55)spr(fx0.fire[q.fl%4|0],q.x-q.dir*a.w*.16,q.y-a.h*.3+O(W/2),false);
  // 国の色の旗
  const X=q.x+q.dir*a.mast[0],Y=q.y-a.mast[1]-9+O(q.dir>0?0:W);c.fillStyle=INK;c.fillRect(half(X),half(Y),1,10);for(let i=0;i<9;i++){const w=half(Math.sin(i*.6-clock*7)*.8*(i/9));c.fillStyle=Math.cos(i*.6-clock*7)>.1?mix(o.col[q.s],'#ffffff',.22):o.col[q.s];c.fillRect(half(X-q.dir*(i+1)),half(Y)+w,1,5.500)}}
 function lobDraw(b){const[x,y]=at(b,b.t),[u,v]=at(b,Math.max(0,b.t-.03)),d=Math.hypot(x-u,y-v)||1,X=(x-u)/d,Y=(y-v)/d;if(b.mis){for(let k=0;k<11;k++){c.fillStyle=k<2?'#c8412e':k<7?'#eef1f2':k<9?'#ffd45e':'#ff8a2a';c.fillRect(half(x-X*k),half(y-Y*k),1.500,1.500)}}else for(let k=0;k<8;k++){c.fillStyle=k<3?'#fffbe0':k<5?'#ffc23c':'#e8752a';c.fillRect(half(x-X*k),half(y-Y*k),k<4?2:1,k<4?1.500:1)}}
 // 奥行きの順に描くもの
 const put=(L,clock,cx,vw)=>{for(const q of all())if(!(q.dead>3.7)&&q.x>cx-60&&q.x<cx+vw+60)L.push([q.y,()=>hull(q,clock)]);for(const r of rocks)L.push([r.y,()=>rockDraw(r,clock)]);for(const b of lobs)L.push([b.z,()=>lobDraw(b)])};
 // 部隊のほかへの、あてのない砲撃。船のいる側なら船のまわりの海、陸なら岸の内側
 const stray=s=>{if(afloat(s)){const A=alive(s);if(A.length){const q=pick(A);plume(q.x+rnd(-.8,.8)*q.a.w,q.y+rnd(-10,12),Math.random()<.4?1:0)}}else{const y=LY(rnd(-.02,1));e.blast(shoreX(y)-as*rnd(12,82),y,Math.random()<.4?1:0)}};
 for(const q of all())q.ship=1;
 return{coast,fs,as,paint,water,flat,step,put,plume,lob,land,stray,alive,ships,afloat,busy:()=>foam.length+rings.length+lobs.length}};
})(globalThis);
