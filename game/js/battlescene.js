// 戦闘のドット絵の舞台。battle.js から毎フレーム戦況を受け取って描くだけで、勝敗や損害には関わらない
// 座標は戦場の長さ(1が2点分)。x=舞台の左端から、y=上から。左が自軍で右を向く
(function(G){'use strict';const WU=G.WU,{Px,sprite,frames,thin,ramp,mix,fbm,hash,seeded,bayer,clamp,smooth,tier,INK,FIRE}=WU.px,mo=WU.mo,{CFG,spring,drive,pool}=mo;
const K=[0,1];
// 音のくじ。鳴らせるかどうかは端末で変わるので、動きのくじ(R)とは分ける
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);

/* ---- 音 ---- */
let nbuf=null;
// つなぎ先と音量は sound.js が決める。鳴らせないときは null
function audio(){const o=WU.snd&&WU.snd.out();if(!o)return null;const ac=o.ac;
 if(!nbuf){nbuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nbuf.getChannelData(0);let h=0;for(let i=0;i<d.length;i++){h+=(Math.random()*2-1-h)*.6;d[i]=h*1.3}}return o}
// 鳴っている数。混み合ったら、新しい銃声や爆発は足さない
let busyN=0;const MAXN=14,hold=(n,s)=>{busyN+=n;s.onended=()=>busyN-=n};
// 雑音を絞って鳴らす。低くこもらせると爆発、短く高いと銃声になる
function burst(v,f0,f1,len,type='lowpass'){const q=audio();if(!q||busyN>=MAXN)return;const a=q.ac;const t=a.currentTime,s=a.createBufferSource(),l=a.createBiquadFilter(),g=a.createGain();s.buffer=nbuf;l.type=type;l.frequency.setValueAtTime(f0,t);l.frequency.exponentialRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+len);s.connect(l).connect(g).connect(q.to);hold(1,s);s.start(t,Math.random()*1.2,len+.05)}
function thump(v,len=.45){const q=audio();if(!q||busyN>=MAXN)return;const a=q.ac;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(30,t+len);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+len);o.connect(g).connect(q.to);hold(1,o);o.start(t);o.stop(t+len)}
// 同じ種類の音が、ほぼ同時に重ならないようにする
const lastAt={},once=(k,gap,f)=>{const q=audio();if(!q)return;const t=q.ac.currentTime;if(t-(lastAt[k]??-9)<gap)return;lastAt[k]=t;f()};
const SND={gun:()=>once('gun',.035,()=>burst(rnd(.02,.04),rnd(1500,2600),420,.09)),boom:k=>once(k<.5?'boom0':'boom',k<.5?.07:.05,()=>{burst(.13*k,rnd(700,1100),60,.45+k*.4);thump(.2*k)}),cannon:()=>once('cannon',.06,()=>{burst(.12,rnd(2000,2700),120,.4);thump(.16,.3)}),jet:()=>once('jet',.12,()=>burst(.12,500,2400,1,'bandpass')),splash:k=>once('splash',.06,()=>burst(.05+k*.03,1500,260,.4+k*.15,'bandpass'))};

/* ---- 地形ごとの色 ---- g:地面(暗→明) sky:空(上→地平線) mt:遠くの山 lf:草木 */
const LOOK={
 p:{g:['#4e4a2c','#6a6636','#878044','#a39a55'],sky:['#4a78a8','#7ea6c0','#c3d2c4','#ecdfb4'],mt:['#7f9590','#5f7a6c'],lf:'#66783a',uni:'#6b7340',arm:'#76804a'},
 f:{g:['#36402a','#4b5a30','#61713a','#7b8a48'],sky:['#5c7488','#869ba4','#b3c1bb','#d6dac6'],mt:['#728a88','#4c6a5e'],lf:'#3f6a40',uni:'#5d6a3c',arm:'#66733f'},
 m:{g:['#4d4746','#6a625c','#877d72','#a3988a'],sky:['#3c69a4','#6f9ac4','#aec9da','#e2e7dc'],mt:['#8496ac','#5b6a84'],lf:'#4c6c48',uni:'#726f52',arm:'#7a775a'},
 d:{g:['#94683c','#b98850','#d4a566','#e8c386'],sky:['#4f8cc0','#8ab6cc','#d6d8ba','#f6e2ac'],mt:['#d3aa78','#b5855a'],lf:'#7c8a48',uni:'#a48a56',arm:'#b0935a'},
 j:{g:['#2f4028','#43582c','#587236','#739044'],sky:['#4f8494','#86b0aa','#bcd2b4','#e6e6c0'],mt:['#6f988a','#3f6e58'],lf:'#3f7d3c',uni:'#55693a',arm:'#5e713c'},
 a:{g:['#8fa2ba','#b3c4d6','#d3dfea','#eef4f8'],sky:['#6785a8','#93aec6','#c3d3de','#e8ecec'],mt:['#a9bccf','#7f95b0'],lf:'#4c6e66',uni:'#c3c8c6',arm:'#b0b8ba'},
 c:{g:['#45414a','#5e5860','#776f70','#928884'],sky:['#4e5a74','#7d8090','#b39c94','#e2bd98'],mt:['#847f8e','#5e5a6c'],lf:'#66743c',uni:'#686c58',arm:'#747862'}};
// 絵の大きさを変える。点の細かさはそろえたままにする
const rescale=(i,k)=>{const n=document.createElement('canvas');n.width=Math.max(1,Math.round(i.width*k));n.height=Math.max(1,Math.round(i.height*k));const x=n.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(i,0,0,n.width,n.height);n.u=i.u;n.ax=(i.ax??i.width/2/(i.u||1))*k;n.ay=(i.ay??i.height/2/(i.u||1))*k;return n};
// 銃口の位置。いちばん右の点を探す。足もとの基準点から測る
const muzzle=i=>{const d=i.getContext('2d').getImageData(0,0,i.width,i.height).data;for(let x=i.width-1;x>=0;x--)for(let y=0;y<i.height;y++)if(d[(y*i.width+x)*4+3])return[(x+1)/2-i.ax,y/2-i.ay];return[0,0]};
// 車両の絵を、車体・砲塔・砲身に切り分ける。範囲は battlemotion.js の PART
const split=(a,key)=>{const i=a.i,P=mo.PART[key]||{t:[],tr:0},cp=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.u=i.u;c.ax=i.ax;c.ay=i.ay;return c},cutR=(c,q)=>c.getContext('2d').clearRect(q[0],q[1],q[2]-q[0],q[3]-q[1]),take=(c,q)=>c.getContext('2d').drawImage(i,q[0],q[1],q[2]-q[0],q[3]-q[1],q[0],q[1],q[2]-q[0],q[3]-q[1]);
 a.tr=P.tr;a.hull=cp();a.hull.getContext('2d').drawImage(i,0,0);for(const q of P.t)cutR(a.hull,q);if(P.b){a.B=P.b;cutR(a.hull,P.b);a.bar=cp();take(a.bar,P.b)}if(P.t.length){a.tur=cp();a.tb=Math.max(...P.t.map(q=>q[3]));for(const q of P.t)take(a.tur,q);if(P.b)cutR(a.tur,P.b)}return a};
// 地形の色の土煙。同じ色なら使い回す
const EARTH={},earthOf=(a,b,d)=>EARTH[a+b+d]=EARTH[a+b+d]||[6,7,11].map(s=>WU.px.dust(s===11?8:6,s,[a,b,d]));
let FX=null;const effects=()=>FX=FX||(()=>{const{dust,wisp}=WU.px,boom=n=>{const f=frames(n,6);return[...f,thin(f[5],.5)]},smk=frames('smoke',6);return{big:boom('big'),mid:boom('mid'),small:boom('small'),smoke:[...smk,thin(smk[5],.5)],dark:[0,1,2,3].map(i=>wisp('puff'+i)),dark2:[0,1,2].map(i=>wisp('puff'+i).map(f=>rescale(f,1.4))),trail:[4,5,7].map((s,i)=>dust([3,4,5][i],s+20,['#8a7e7a','#b3a79d','#d8cebf'])),pale:[6,7].map(s=>dust(6,s,['#8a7e7a','#b3a79d','#d8cebf'])),fire:frames('fire',4),mf:[frames('mfa',2),frames('mfb',2)],water:frames('water',6)}})();
// 画像の大きさ(戦場の長さ)
const wd=i=>i.width/(i.u||1),ht=i=>i.height/(i.u||1);

const nav0=o=>(o.nav||'')+(o.atkL?1:0)+(o.sea?1:0);
/* o:{t:地形,seed,sea:海からの攻撃か,navy:艦艇がいるか,atkL:左が攻め手か,col:[左,右]の国の色,kit:[左,右]の[[種類,世代,数],…],men:[左,右]の兵数,took:占領したか,nav:海の戦い(coast 沿岸戦・open 海上戦。攻め手が迎え撃つ側、守り手が船団。battlesea.js が海と船を描く),calm:動きを減らす設定か,still:画面を揺らさないか,lite:煙や破片を減らすか,q:演出の豪華さ(battlemotion.js の Q。なければ標準),flash:爆発の光を出すか} */
WU.battleScene=(cv,o)=>{const R=mo.rng(mo.seedOf(o.seed,o.t,nav0(o),...o.men,...o.col)),rnd=R,pick=R.pick,QL=CFG.Q[o.q]||CFG.Q[o.lite?'light':'std'],calm=!!o.calm,flash=o.flash!==false&&!calm,nav=o.nav,open=nav==='open',coast=nav==='coast',fx0=effects(),L=LOOK[o.t],rs=seeded(o.seed*7919+13),dusk=o.seed%3===0&&o.t!=='a',dpr=G.devicePixelRatio||1,c=cv.getContext('2d');
 // 1点を端末の画素の整数倍にして、点の大きさをそろえる。長さ1を2点で描く
 const box=cv.getBoundingClientRect(),dot=Math.max(1,Math.round(box.width*dpr/368)),zoom=dot*2,VW=Math.ceil(box.width*dpr/zoom),SH=Math.ceil(box.height*dpr/zoom),SW=VW+150,HZ=Math.round(SH*.36);
 cv.style.imageRendering='pixelated';let vw=0,vh=0;const fit=()=>{const w=Math.ceil(cv.clientWidth*dpr/zoom),h=Math.ceil(cv.clientHeight*dpr/zoom);if(w&&h&&(w!==vw||h!==vh)){vw=w;vh=h;cv.width=w*2;cv.height=h*2;c.imageSmoothingEnabled=false}};
 const tone=h=>dusk?mix(h,'#d9683c',.2):h,shadeOf=h=>dusk?mix(tone(h),'#38204a',.16):h,gr=L.g.map(h=>shadeOf(o.t==='a'?h:mix(h,'#2a2230',.1))),leaf=ramp(shadeOf(L.lf)),sky=dusk?['#3b3a6a','#7c4f7c','#d47a5c','#f8c070']:L.sky,as=(o.atkL?-1:1)*(nav?-1:1);
 // 点の細かさで塗る層。f(p,w,h) の w・h は点の数
 const layer=(w,h,f)=>{const p=new Px(Math.round(w*2),Math.round(h*2));f(p,p.w,p.h);const i=p.img();i.u=2;return i},half=x=>Math.round(x*2)/2,D=(g,i,x,y)=>g.drawImage(i,half(x),half(y),wd(i),ht(i));

 // 土くれ・土煙・水しぶき・わだちの色
 const white=o.t==='a',CLOD=white?[gr[2],gr[3],'#ffffff',gr[1]]:[gr[0],gr[1],gr[1],mix(gr[0],INK,.4),gr[2]],earth=earthOf(...(white?['#c4d2e0','#e2ebf3','#ffffff']:[mix(gr[1],'#b8ab98',.25),mix(gr[2],'#d8cebf',.4),mix(gr[3],'#efe6d2',.5)])),SPRAY=['#f3fbff','#e2f3f8','#bcdbe6'],RUT=mix(gr[white?1:0],INK,white?.12:.25),PRINT='da'.includes(o.t)?mix(gr[1],gr[2],white?.2:.45):null;

 /* 海と陸の境。攻め手が海から来るときは、その側を海にする。沿岸戦では、真ん中を入り江と岬のある海岸線が通る。海上戦は全部が海 */
 const line=coast?{}:null,shoreX=coast?y=>{const k=Math.round(clamp(y,HZ-4,SH+8)*2);return line[k]??=SW/2+(k/2-HZ-(SH-HZ)*.5)*.13*-as+(fbm(k*.0125+o.seed*.37,o.seed,3)-.5)*62+(fbm(k*.06,o.seed+9,2)-.5)*13}:y=>SW*(o.atkL?.2:.8)+(y-HZ)*.16*as*-1+(fbm(y*.06,o.seed,3)-.5)*22,isSea=open?()=>true:(x,y)=>(o.sea||coast)&&(x-shoreX(y))*as>0;

 /* 遠景。奥の層ほどゆっくり動かす */
 const back=layer(VW,HZ+4,p=>{const sx=dusk?VW*.68:VW*.76,sy=dusk?HZ*.66:HZ*.24;for(let Y=0;Y<p.h;Y++){const y=Y/2,t=clamp(y/HZ,0,.999)*3,i=t|0;for(let X=0;X<p.w;X++){const x=X/2;let k=sky[bayer(X,Y)<smooth(.1,.9,t-i)?i+1:i];const r=Math.hypot(x-sx,y-sy);if(o.t!=='f'&&o.t!=='a'){if(r<7)k='#fff6d0';else if(r<10&&bayer(X,Y)<.6||r<17&&bayer(X,Y)<.22)k=mix(k,'#fff0b8',.6)}p.set(X,Y,k)}}});
 const clouds=layer(SW+60,HZ,p=>{const hi=mix(sky[3],'#ffffff',.45),mi=mix(sky[2],sky[3],.5),lo=mix(sky[1],sky[2],.5);for(let Y=0;Y<(HZ-14)*2;Y++)for(let X=0;X<p.w;X++){const x=X/2,y=Y/2,f=(a,b)=>fbm(a*.028+o.seed,b*.075+3,4)-Math.abs(b/HZ-.34)*.24,n=f(x,y);if(n>.53)p.set(X,Y,f(x,y-3)<.53?hi:n>.6&&f(x,y+3)>.53?mi:f(x,y+2)<.53?lo:mi)}});
 // 海の戦いでは、陸のある側だけに山や木を置く。x:層の横の位置 v:層の動く速さ
 const inland=(x,v)=>{if(!nav)return 1;if(open)return 0;const c0=(SW-vw0)/2,X=x-c0*v+c0;return smooth(-6,46,(shoreX(HZ)-X)*as)},vw0=VW;
 const ridge=(p,x,sc,am,s)=>o.t==='m'||o.t==='a'?(1-Math.abs(fbm(x*sc+s,s,4)*2-1))*am:o.t==='d'?(.5+.5*Math.sin(x*sc*2.4+s+fbm(x*sc,s)*4))*am*.45:fbm(x*sc+s,s,4)*am*.62;
 const hills=(dp,sc,am,s,col)=>layer(SW+40,HZ,p=>{const c1=dusk?mix(col,'#a0506a',.3):col,hi=mix(c1,sky[3],.42),lo=mix(c1,'#1d2040',.2),snow=o.t==='m'||o.t==='a';for(let X=0;X<p.w;X++){const x=X/2,far=inland(x,.25),dz=dp*far,h=ridge(p,x,sc,am,s)*far,U=[];if(nav&&dz+h<.5)continue;for(let k=0;k<HZ;k++)U.push(k%3?U[k-1]:ridge(p,x+k*.45,sc,am,s)-ridge(p,x+k*.45+3,sc,am,s));for(let Y=Math.round((HZ-dz-h)*2);Y<HZ*2;Y++){const y=Y/2,d=y-(HZ-dz-h),n=fbm(x*.13+s,y*.2,3),up=U[Math.max(0,d|0)]*.66;let k=up*3+(n-.5)*4>.35?lo:c1;if(d<1.500)k=hi;if(snow&&d<am*.26*(.4+n*1.100))k=up>.2?mix('#c6d4e6',c1,.35):mix('#f4f8fb',c1,.12);p.set(X,Y,k)}}});
 const far=o.t==='c'?layer(SW+40,HZ,p=>{let x=-4;while(x<p.w/2){const w=9+rs()*15|0,h=22+rs()*rs()*62|0,k=dusk?mix(L.mt[0],'#a0506a',.3):L.mt[0];if(inland(x,.25)>.5)for(let i=0;i<w*2;i++)for(let y=(HZ-h)*2+(hash(x*2+i>>3,3)*14|0);y<HZ*2;y++)p.set(x*2+i,y,i>w*1.4?mix(k,INK,.18):i%6>2&&i%6<5&&y%8<4?mix(k,INK,.32):k);x+=w+(rs()*4|0)}}):hills(HZ*.08,.011,{m:HZ*.78,a:HZ*.55,d:HZ*.34,p:HZ*.3,f:HZ*.42,j:HZ*.48}[o.t],o.seed%50+1,L.mt[0]);
 const near=(()=>{const base=HZ+7,far1=mix(shadeOf(L.lf),mix(L.mt[0],sky[2],.4),.38),haze=ramp(far1),fade=[mix(L.mt[0],sky[2],.4),.34];
  const hill=layer(SW+40,HZ+8,p=>{if(o.t!=='c')for(let X=0;X<p.w;X++){const k=inland(X/2,.5),h=(6+fbm(X*.015+o.seed,7,3)*15)*k;if(k<.04)continue;for(let Y=Math.round((base-h)*2);Y<(base+1)*2;Y++)p.set(X,Y,Y<(base-h)*2+2?mix(gr[2],sky[3],.35):mix(gr[bayer(X,Y)<.4?1:2],L.mt[1],.42))}});
  const v=document.createElement('canvas');v.width=hill.width;v.height=hill.height;v.u=2;const g=v.getContext('2d'),W=wd(v);g.imageSmoothingEnabled=false;g.scale(2,2);g.drawImage(hill,0,0,W,ht(v));
  // 奥の木は少し小さくし、空の色にかすませる
  const put=(i,x,y,k=1,flip)=>{const w=half(wd(i)*k),h=half(ht(i)*k);g.save();g.translate(half(x),half(y-h));if(flip)g.scale(-1,1);g.drawImage(i,flip?-half(w/2):-half(w/2),0,w,h);g.restore()},made={};
  const n={f:34,j:24,p:9,m:12,a:11,c:0,d:4}[o.t];if(open)return v;for(let i=0;i<n;i++){const k=o.t==='j'?(i%3?'tree':'palm'):o.t==='p'?'tree':o.t==='d'?'palm':'pine',m=made[k]=made[k]||sprite(k,{cloth:haze,haze:fade});const x=rs()*W;if(inland(x,.5)>.7)put(m,x,base+1+rs()*3,.62+rs()*.34,rs()<.5)}
  if(o.t==='p')for(const x of[W*.3,W*.72])if(inland(x,.5)>.8)put(sprite('house',{haze:fade}),x,base+2,.8,x>W/2);
  if(o.t==='c'){const m=['high','shop','ruin'].map(n=>sprite(n,{haze:fade}));let x=-8,i=o.seed;while(x<W){const b=m[i++%3],k=.8+rs()*.3;if(inland(x+wd(b)*k,.5)>.6)put(b,x+wd(b)*k/2,base+1,k,rs()<.5);x+=wd(b)*k+rs()*8-3}}
  return v})();

 /* 地面 */
 const ground=document.createElement('canvas');ground.width=SW*2;ground.height=SH*2;ground.u=2;const gc=ground.getContext('2d');gc.imageSmoothingEnabled=false;
 {const p=new Px(SW*2,SH*2),sand=['#8f7348','#b0905a','#cfae72','#e6cb90'].map(shadeOf);if(!open)for(let Y=HZ*2;Y<SH*2;Y++){const y=Y/2,z=1+(y-HZ)/(SH-HZ)*1.500;for(let X=0;X<SW*2;X++){const x=X/2,v=fbm(x*.045/z+o.seed,(y-HZ)*.13/z,4),b=(bayer(X,Y)-.5)*.13,q=clamp(((v+b-.5)*5.4+1.500),0,3)|0,d=o.sea||coast?-(x-shoreX(y))*as:99;if(coast&&d<-1)continue;let g=gr;if(d<(coast?16:44)+fbm(x*.1,y*.1,2)*26)g=sand;let k=g[q];if(d<4)k=mix(sand[0],'#2c4a5a',.35);const e=hash(X,Y);if(e>.988&&d>4)k=g[Math.min(3,q+1)];else if(e<.012&&d>4)k=mix(g[0],INK,.3);p.set(X,Y,k)}}
  if(!open&&('pjfmc'.includes(o.t)||o.t==='a'))for(let i=0;i<(o.t==='c'||o.t==='a'?40:o.t==='m'?110:300);i++){const x=rs()*SW|0,y=HZ+5+rs()*(SH-HZ-5)|0;if((o.sea||coast)&&-(x-shoreX(y))*as<26)continue;const u=rs()*3|0,k=o.t==='a'?'#7f8f8a':leaf[2+u];const X=x*2,Y=y*2;p.line(X,Y,X-2,Y-4-u,k).line(X+1,Y,X+1,Y-5-u,leaf[3]).line(X+2,Y,X+5,Y-4,leaf[2]).line(X-2,Y,X-5,Y-3,leaf[1])}
  if(o.t==='c'&&!open){for(let y=HZ+20;y<SH;y+=34)for(let X=0;X<SW*2;X++)if(hash(X>>2,y)>.2&&!(coast&&isSea(X/2,y)))p.set(X,y*2+Math.round(fbm(X*.025,y,2)*6),mix(gr[0],INK,.35));for(let x=8;x<SW;x+=26)if(!coast||!isSea(x+14,(HZ+SH)/2))p.rect(x*2,HZ+SH|0,24,3,'#b8ac94')}
  if(o.t==='d'&&!open)for(let i=0;i<70;i++){const x=rs()*SW|0,y=HZ+8+rs()*(SH-HZ)|0,w=8+rs()*20|0;for(let j=0;j<w*2;j++)if(!isSea(x+j/2,y))p.set(x*2+j,y*2+Math.round(Math.sin(j*.2)*2),gr[3])}
  gc.drawImage(p.img(),0,0);gc.scale(2,2)}
 // 弾の跡や焦げを地面に描き込む。大きさごとに3枚だけ作り、使い回す
 const SCARS={},scarImg=(r,n)=>SCARS[r+'_'+n]??=layer(r*4+1,r*2+1,p=>{for(let Y=0;Y<p.h;Y++)for(let X=0;X<p.w;X++){const a=X/2-r*2,b=Y/2-r,d=Math.hypot(a/2,b)/r+(hash(X+n*97,Y+r*31)-.5)*.35;if(d>1||d>=.75&&bayer(X,Y)>=.6)continue;p.set(X,Y,d<.45?'#1c1820':d<.75?'#332b2e':b<0?mix(gr[0],INK,.3):gr[3])}});
 function scar(x,y,r){if(isSea(x,y))return;y=Math.max(HZ+r+1,y);const i=scarImg(r,rnd(3)|0);gc.drawImage(i,half(x-r*2),half(y-r),wd(i),ht(i))}

 /* 置き物。奥行き(y)の順に部隊と一緒に描く */
 // x・y は足もとの中央
 const props=[],addP=(i,x,y,flip)=>{if(!isSea(x,y))props.push({i,x:half(x),y:Math.round(y),flip})},LY=k=>HZ+17+(SH-HZ-24)*k,ds=-as,mid=SW/2,one=(n,c)=>sprite(n,c&&{cloth:c}),stone=ramp(o.t==='d'?'#b8895a':o.t==='a'?'#93a2b4':'#857c74');
 {const bags=one('bags'),hedge=one('hedge'),wire=one('wire'),rocks=[one('rock',stone),one('stone',stone)],stump=one('stump');
 for(let i=0;i<6;i++)addP(bags,mid+ds*(26+rs()*9),LY(.03+i*.185));for(let i=0;i<5;i++)addP(hedge,mid+ds*(2+rs()*13),LY(.1+i*.2),i%2);if(o.t!=='c')for(let i=0;i<3;i++)addP(wire,mid+ds*(8+rs()*10),LY(.2+i*.3));
 for(let i=0;i<({m:13,d:6,a:7,c:3}[o.t]||4);i++)addP(rocks[i%3?1:0],rs()*SW,LY(rs()),rs()<.5);
 if('fjpm'.includes(o.t))for(let i=0;i<7;i++)addP(stump,20+rs()*(SW-40),LY(rs()*.95),i%2);
 const kind={f:'pine',j:'palm',p:'tree',a:'pine',m:'pine',d:'palm'}[o.t];if(kind){const m=one(kind,leaf);for(let i=0;i<(o.t==='f'||o.t==='j'?9:4);i++)addP(m,i%2?mid+rs()*mid:rs()*mid,LY(i<5?rs()*.06:rs()*.4),rs()<.5)}
 if(o.t==='c'){const m=one('rubble');for(let i=0;i<9;i++)addP(m,rs()*SW,LY(rs()),i%2);const w=one('pole');for(const x of[.22,.8])addP(w,SW*(x+rs()*.08),LY(rs()*.05),x>.5)}}
 // 手前の影絵
 const front0=layer(SW+110,20,p=>{const k=mix(gr[0],INK,.72);for(let x=0;x<p.w;x++){const h=fbm(x*.0225,o.seed+5,3)*30-6;for(let y=Math.round(40-h);y<40;y++)p.set(x,y,k);if(o.t!=='c'&&o.t!=='a'&&hash(x,2)>.6)p.line(x,40-h,x+(hash(x,4)*9-4),40-h-5-hash(x,6)*12,k)}});

 /* 部隊 */
 const lit=h=>mix(tone(h),'#fff0c0',dusk?.2:.12),uni=o.col.map((k,i)=>ramp(lit(mix(i?mix(L.uni,'#5a6488',.5):L.uni,k,.16)))),arm=o.col.map((k,i)=>ramp(lit(mix(i?mix(L.arm,'#66708e',.52):L.arm,k,.12)))),face=s=>s?-1:1;
 const lv=K.map(s=>(o.kit[s].find(k=>k[0]==='inf')||[0,1])[1]),MAN=K.map(s=>{const m=WU.px.soldier(uni[s],o.col[s],lv[s]>=5);m.mz={};for(const k of['stand','kneel','prone'])m.mz[k]=muzzle(m[k][1]);m.gone=[thin(m.dead[0],.35),thin(m.dead[0],.7)];return m});
 const total=Math.max(1,...o.men),onSea=s=>open||coast&&s===(o.atkL?1:0),cnt=o.men.map((m,s)=>m<=0||onSea(s)?0:Math.round(clamp(30*Math.pow(m/total,.6),8,30)));
 let fr=mid,over=false,winL=true,seen=false,clock=0;const MC=CFG.man;
 // 兵士。ox:前線から後ろへ離れる長さ v:いまの速さ run:足の進み pose:いまの姿勢 want:とりたい姿勢 job:倒す役目を受けた相手 doom:ねらわれていて、弾を待っている
 const men=K.map(s=>Array.from({length:cnt[s]},(_,i)=>{const row=i%4,k=(i*.618+rnd(.06))%1,late=o.atkL===!s;return{s,m:1,y:LY(k),ox:row*16+rnd(13),x:0,back:late?44:8,v:0,run:rnd(6),sp:R.of(MC.v),dir:face(s),tx:null,go:rnd(.35),j:0,st:'stand',pose:'stand',want:'stand',pt:0,fr:0,duck:0,stag:0,kv:0,kx:0,kt:0,fire:rnd(.3,1.9),brn:0,aim:0,tg:null,auto:rnd()<(lv[s]>=5?.75:.4),ph:rnd(6),job:null,doom:0,dead:0,h:0,vh:0,vx:0,end:rnd(1),sq:null}}));
 const vehs=K.map(()=>[]),planes=K.map(()=>[]);
 K.forEach(s=>{const q=[];for(const[k,g,n]of o.kit[s])if(!onSea(s)&&CFG.veh[k]){const v=clamp(Math.round(Math.sqrt(n)*.16*(k==='arm'?1.500:1)),1,k==='arm'?3:2);for(let i=0;i<v;i++)q.push([k,g,i])}q.sort((a,b)=>a[2]-b[2]);const lanes=[.52,.2,.86,.36,.7,.04],made={};
  q.slice(0,6).forEach(([k,g],i)=>{const key=k+tier(g),a=made[key]=made[key]||split(WU.px.vehicle(k,g,arm[s],o.col[s]),key),ox=(k==='arm'?4:k==='at'?16:k==='aa'?34:40)+(i%2)*9;
   vehs[s].push({s,v:1,k,a,C:CFG.veh[k],y:LY(lanes[i]),ox,x:mid-face(s)*(56+ox+(o.atkL===!s?44:0)),vx:0,kv:0,cool:rnd(.5,2.4),aim:0,tg:null,job:null,doom:0,j:0,jt:rnd(1,3),pit:{x:0,v:0},el:{x:0,v:0},brl:0,dist:rnd(9),trk:0,puf:rnd(1),ex:rnd(1),hurt:0,dead:0,fl:rnd(4),sm:0,end:rnd(.9)})});
  for(const[k,g]of o.kit[s])if(k==='ftr'||k==='bmb'){const i=WU.px.plane(k,g,ramp(mix(shadeOf('#8390a0'),arm[s][3],.25)),o.col[s]),im=[i,rescale(i,.86),rescale(i,.74)];planes[s].push({s,k,C:CFG.air[k],im,sh:WU.px.flat(i,'#1a1620'),wait:.5+rnd(1.300)+s*.9,t:-1,gone:0})}});
 const boats=[],ships=[];if(o.sea){const flag=o.col[o.atkL?0:1],i=[sprite('land0',{flag}),sprite('land1',{flag})];for(let k=0;k<4;k++){const y=LY(.08+k*.29);boats.push({i,x:shoreX(y)+as*20,y,p:rnd(6),off:rnd(46,80),v:0,open:0})}if(o.navy)ships.push({i:sprite('ship',{flag}),x:o.atkL?54:SW-54,cool:rnd(.8,2),rec:0})}
 // 兵どうしが重ならないように、立つ所を少しずつ押し広げる。車両の前にも立たせない
 for(const s of K){const M=men[s];for(const q of M)if(vehs[s].some(v=>v.C.v>12&&q.y<v.y+7&&q.y>v.y-10))q.ox*=.2;for(let n=0;n<24;n++)for(let i=0;i<M.length;i++)for(let j=i+1;j<M.length;j++){const a=M[i],b=M[j],dx=a.ox-b.ox||.1,dy=(a.y-b.y)*1.7||.1,d=Math.hypot(dx,dy);if(d<MC.near){const p=(MC.near-d)*.25/d;a.ox=clamp(a.ox+dx*p,0,72);b.ox=clamp(b.ox-dx*p,0,72);a.y=clamp(a.y+dy*p/1.7,LY(0),LY(1));b.y=clamp(b.y-dy*p/1.7,LY(0),LY(1))}}
  for(const q of M)for(const v of vehs[s])if(Math.abs(q.y-v.y+1)<4)q.y=v.y+(q.y<v.y?-6:5);for(const q of M)q.x=mid-face(s)*(26+q.ox+q.back)}
 // 班。奥行きの近い数人が、いっしょに前へ走り、いっしょに撃ち合う
 const squads=K.flatMap(s=>{const M=men[s].slice().sort((a,b)=>a.y-b.y),O=[];for(let i=0;i<M.length;i+=MC.squad){const g={s,M:M.slice(i,i+MC.squad),t:rnd(1.2,3),adv:rnd(-5,6)};for(const q of g.M)q.sq=g;O.push(g)}return O});
 // 沿岸戦の陸の部隊の前線。岸のすぐ手前で止まり、海へは入らない。m:岸から離す長さ
 // 海岸では、水ぎわより先へは進めない。行き先もそこで止める(その場で走り続けないように)
 const bank=(s,y,x,m)=>{if(!coast)return x;const e=shoreX(y)-face(s)*m;return s?Math.max(x,e):Math.min(x,e)};
 const lead=(s,y)=>coast?shoreX(y)+face(s)*13:fr,dry=(q,m)=>{if(!coast)return;const x=shoreX(q.y)-face(q.s)*m;q.x=q.s?Math.max(q.x,x):Math.min(q.x,x)};

 /* 効果 */
 // 演出(battlefx.js)からの指図。見た目だけで、部隊の数や勝敗は変えない。sp:動く速さ off:前線より前へ出る長さ flank:両端の兵が前へ回り込む長さ ghost:残像の濃さ glow:足もとの光[色,強さ] under・over:部隊の下と上に描くもの
 const act={sp:[1,1],off:[0,0],flank:[0,0],ghost:[0,0],glow:[null,null],under:null,over:null,hold:false,front:false};
 const parts=pool(QL.p),bits=pool(QL.b),shots=pool(90),arcs=pool(40),later=[],lights=[],shake=mo.shaker();let sail=null,cam=null,camY=0,flagT=-1,shell=.6,wind=rs()<.5?5:-5,stopT=0,stopAt=-9;
 const stat={hit:0,fail:0,quiet:0,lag:0,sum:0};
 /* コマ絵の粒。sp:1秒のコマ数。z:奥行き。drag があれば、風(wk)と浮く力(up)に少しずつ引かれる。low:混み合ったら先にあきらめる煙や土 */
 const anim=(f,x,y,z,sp,e)=>{const p=parts.add(e&&e.low?.72:1);if(!p)return;p.f=f;p.x=x;p.y=y;p.z=z;p.sp=sp;p.t=0;p.vx=p.vy=0;p.drag=0;p.up=0;p.wk=1;p.flip=false;p.ease=0;if(e)Object.assign(p,e)},after=(t,f)=>later.push([t,f]);
 // 飛び散る点。h:高さ s:大きさ n:はねる回数 trail:煙を引く
 const bit=e=>{const b=bits.add(e.must?1:.9);if(!b)return;b.t=0;b.vx=b.vy=b.vh=0;b.g=CFG.grav;b.s=1;b.n=0;b.trail=0;b.life=3;b.hit=null;b.bomb=0;Object.assign(b,e)};
 const pale=(x,y,z,sp,e)=>anim(pick(fx0.pale),x,y,z,sp,{low:1,flip:rnd()<.5,...e}),soil=(x,y,z,sp,e)=>anim(pick(earth),x,y,z,sp,{low:1,flip:rnd()<.5,...e}),wet=(x,y)=>isSea(x,y);
 // 立ちのぼる煙。はじめは爆風で押し上げられ、だんだん風に流される
 const smoke=(x,y,z,k=1,e)=>anim(pick(k>1.2?fx0.dark2:fx0.dark),x,y,z,rnd(2.6,4.4)/(k>1.2?1.25:1),{low:1,flip:rnd()<.5,vx:rnd(-9,9)*k,vy:rnd(-34,-18),drag:rnd(1.3,2.2),up:rnd(9,16),wk:rnd(1.2,2.4),...e});
 // 小さな土や水のはね
 const kickUp=(x,y,n=2)=>{const w=wet(x,y);for(let i=0;i<n;i++)bit({x,y,h:1,vx:rnd(-16,16),vy:rnd(-3,3),vh:rnd(18,52),c:w?pick(SPRAY):pick(CLOD)});if(!w&&rnd()<QL.dust)soil(x,y,y+1,rnd(15,22))};
 const sparks=(x,y,z,n)=>{for(let i=0;i<n;i++)bit({x,y:z,h:Math.max(2,z-y),vx:rnd(-60,60),vy:rnd(-5,5),vh:rnd(5,70),c:pick(FIRE.slice(0,4)),life:rnd(.15,.45)})};
 /* 爆発。閃光→炎の広がり→土くれ→地をはう土煙→黒煙の順に進む。k:大きさ0〜2 grp:この爆発で倒れる兵 */
 function blast(x,y,k=1,grp){y=clamp(y,HZ+4,SH+4);const B=CFG.boom;if(sail&&isSea(x,y)){sail.plume(x,y,k);if(grp)for(const q of grp)kill(q,x,y,k);return}
  const w=isSea(x,y),fl=rnd()<.5;shake.add(B.shake[k]);SND.boom([.35,.6,1][k]);if(k&&flash)lights.push({x,y,r:[0,17,27][k],t:0});
  const S=[fx0.small,fx0.mid,fx0.big],life=B.life[k]*rnd(.85,1.2);
  if(w){anim(fx0.water,x,y,y+1,10,{flip:fl});if(k)after(.06,()=>anim(fx0.water,x+rnd(-7,7),y+1,y+1,11))}
  anim(S[k],x,y+2,y+2,S[k].length/life,{flip:fl,ease:.62});
  // 同じ形に見えないよう、小さな炎を少し遅らせて重ねる
  for(let i=0;i<k;i++)after(rnd(.03,.16),()=>anim(S[k-1],x+rnd(-9,9)*k,y+rnd(-5,2)*k,y+2.5,S[k-1].length/(life*rnd(.7,1)),{flip:rnd()<.5,ease:.62}));
  // 土くれ。真上へ高く上がるものと、低く横へ飛ぶもの
  const n=B.dirt[k]*(QL.smk<.6?.5:1);for(let i=0;i<n;i++){const up=i%3===0,hot=i%5===1;bit({x:x+rnd(-3,3),y,h:2,vx:rnd(-1,1)*(up?16:58)*(.7+k*.3),vy:rnd(-8,8),vh:(up?rnd(70,135):rnd(24,70))*(.62+k*.24),c:w?pick(SPRAY):hot?pick(FIRE.slice(1,4)):pick(CLOD),s:rnd()<.3?1.5:1,n:hot?0:1,trail:QL.trail&&k&&!w&&i%9===0?.02:0})}
  if(!w){for(let i=0;i<B.ring[k]*QL.dust;i++){const d=i%2?1:-1;soil(x+d*rnd(2,7),y+rnd(-2,2),y+rnd(-2,2),rnd(5,8),{vx:d*rnd(35,85)*(.6+k*.25),vy:rnd(-6,2),drag:rnd(3,4.5),up:3,wk:.8})}scar(x,y,B.scar[k])}
  const m=Math.round(B.smoke[k]*QL.smk);for(let i=0;i<m;i++)after(life*.3+i*rnd(.05,.11),()=>w?pale(x+rnd(-6,6),y-4,y+1,6,{vy:-12}):smoke(x+rnd(-6,6)*k,y-3-rnd(8)*k,y+1,k>1&&i%2?1.4:1));
  // まわりの兵は、爆風の届いた順によろめき、伏せる
  const H=B.hit[k];for(const s of K)for(const q of men[s])if(!q.dead){const dx=q.x-x,d=Math.hypot(dx,(q.y-y)*1.8);if(d>H)continue;if(q.doom&&!grp&&d<H*.6){kill(q,x,y,k);continue}if(grp&&grp.includes(q))continue;const z=1-d/H;after(d/260,()=>{if(q.dead)return;q.kv+=(Math.sign(dx)||1)*(30+k*28)*z;q.stag=.1+z*.22;q.duck=Math.max(q.duck,R.of(MC.duck)*(1+z*.5));q.brn=0})}
  for(const s of K)for(const v of vehs[s])if(!v.dead&&Math.abs(v.y-y)<12&&Math.abs(v.x-x)<H*1.3)v.pit.v+=(Math.sign(x-v.x)*face(v.s)||1)*.35*(k+.4)/v.C.m;
  if(grp)for(const q of grp)kill(q,x,y,k)}
 const alive=l=>l.filter(q=>!q.dead);
 /* 兵が倒れる。(x,y)は弾の来た所か爆発の中心、k<0 は銃弾。爆風なら飛ばされ、銃弾ならのけぞって崩れる */
 function kill(q,x,y,k=-1){if(q.dead)return;const d=Math.sign(q.x-x)||-face(q.s);stat.hit++;if(q.doom){const w=clock-q.at;stat.lag=Math.max(stat.lag,w);stat.sum+=w}q.dead=.001;q.low=q.pose==='prone'&&q.st!=='run'&&k<1;q.f1=rnd(.1,.2);q.f2=q.f1+rnd(.12,.26);q.dir=k<0?face(q.s):-d;q.h=.01;
  if(k<0){q.vx=d*rnd(12,30)+q.v*.6;q.vh=q.low?0:rnd(6,16);for(let i=0;i<3;i++)bit({x:q.x,y:q.y,h:q.low?4:12,vx:d*rnd(8,34),vy:rnd(-3,3),vh:rnd(5,26),c:pick(CLOD)})}
  else{q.vx=d*rnd(14,30)*(1+k*.45);q.vh=rnd(28,46)+k*rnd(8,18);q.low=false}}
 // 乗り物がやられる。命中の火花のあと、中の弾が爆ぜて、残骸が燃え続ける
 function wreck(v){if(v.dead)return;stat.hit++;v.dead=.001;v.pit.v+=1.1;v.kv-=face(v.s)*16;blast(v.x+rnd(-5,5),v.y-3,1);sparks(v.x,v.y-v.a.h*.5,v.y+2,10);after(rnd(.18,.3),()=>{v.burnt=1;v.pit.v-=.8;blast(v.x,v.y-3,2);freeze()});after(rnd(.55,1.1),()=>blast(v.x+rnd(-14,14),v.y-7,0));after(rnd(1.3,2.2),()=>{sparks(v.x,v.y-v.a.h*.6,v.y+2,8);SND.boom(.3)})}
 const freeze=()=>{if(o.still||calm||over||clock-stopAt<CFG.stop.gap)return;stopAt=clock;stopT=CFG.stop.len};
 // 命中したが、まだ動ける
 function clang(v,x,y){v.hurt=Math.min(1,v.hurt+.22);v.pit.v+=(rnd()<.5?-1:1)*.5/v.C.m;v.kv-=face(v.s)*5;anim(fx0.small,x,y+4,v.y+2,16,{flip:rnd()<.5,ease:.7});sparks(x,y,v.y+2,7);SND.boom(.4);shake.add(.6);smoke(x,y,v.y+2,1)}

 /* 弾 */
 // まっすぐ飛ぶ弾。q があれば、動く相手の(ox,oy)を追う。着いたら end(x,y)
 function gun(x,y,e){const b=shots.add();if(!b){e.end&&e.end(e.q?e.q.x+e.ox:e.X,e.q?e.q.y+e.oy:e.Y);return}b.x=x;b.y=y;b.s=0;b.q=null;b.ox=b.oy=0;b.X=x;b.Y=y;b.big=0;b.len=3;b.laser=0;b.v=CFG.bullet;b.end=null;b.z=y+12;Object.assign(b,e)}
 const shot=(x,y,X,Y,z,big)=>gun(x,y,{X,Y,z,big,len:big?9:6});
 // 山なりに飛ぶもの。ty:shell 砲弾・mis ミサイル・nade 手投げ弾
 function arc(x,y,e){const b=arcs.add();if(!b){e.end&&e.end(e.q?e.q.x+e.ox:e.X,e.q?e.q.y+e.oy:e.Y);return}b.x=x;b.y=y;b.q=null;b.ox=b.oy=0;b.X=x;b.Y=y;b.t=0;b.T=.8;b.h=40;b.ty='shell';b.end=null;b.sm=0;b.z=y+2;Object.assign(b,e)}
 const arcAt=(b,u,w)=>{const X=b.q?b.q.x+b.ox:b.X,Y=b.q?b.q.y+b.oy:b.Y;w[0]=b.x+(X-b.x)*u*(b.ty==='mis'?.35+.65*u:1);w[1]=b.y+(Y-b.y)*u-b.h*4*u*(1-u);return w},P1=[0,0],P3=[0,0];
 // 後方から飛んでくる迫撃砲弾。撃つ側の画面の外から出る
 function mortar(by,t,k,end){const x=(by?(cam??0)+vw0+18:(cam??0)-18),d=Math.abs(t.x-x),y=clamp(t.y-14,HZ+4,SH);arc(x,y,{...(t.s!==undefined?{q:t}:{X:t.x,Y:t.y}),h:46+d*.2,T:.62+d/420,z:t.y+3,end:end||((X,Y)=>blast(X,Y,k))})}
 function step1(dt){for(let i=shots.n-1;i>=0;i--){const b=shots.L[i],X=b.q?b.q.x+b.ox:b.X,Y=b.q?b.q.y+b.oy:b.Y,n=Math.hypot(X-b.x,Y-b.y)||1;b.s+=b.v*dt;b.dx=(X-b.x)/n;b.dy=(Y-b.y)/n;b.d=n;if(b.s>=n&&b.end){const f=b.end;b.end=null;f(X,Y)}if(b.s>n+b.len)shots.drop(i)}
  for(let i=arcs.n-1;i>=0;i--){const b=arcs.L[i];b.t+=dt/b.T;if(b.t>=1){arcAt(b,1,P1);const f=b.end,x=P1[0],y=P1[1];arcs.drop(i);f&&f(x,y);continue}
   if(b.ty==='mis'){b.sm-=dt;while(b.sm<=0){const u=b.t-.05+b.sm/b.T;b.sm+=QL.smk<.6?.1:rnd(.011,.02);if(u<0)continue;arcAt(b,u,P1);anim(pick(fx0.trail),P1[0]+rnd(-1.5,1.5),P1[1]+rnd(-1.5,1.5),b.z-1,rnd(9,17),{low:1,flip:rnd()<.5,vx:rnd(-4,4),vy:rnd(-6,3),drag:1.5,up:rnd(1,6),wk:rnd(.6,1.6)})}}}}

 /* ---- 損害 ---- 失った割合に合わせて倒す兵を決め、相手の誰かに撃たせる。倒れるのは弾が着いたとき
    決めてから着くまでは1〜2秒。勝負がついたときに残っていた分だけ、その場で静かに合わせる */
 const seen1=q=>cam===null||q.x>cam-4&&q.x<cam+vw+4,free=q=>!q.dead&&!q.doom,ready=(q,s)=>!q.dead&&!q.job&&!q.doom&&!q.duck&&!q.stag&&q.st!=='run';
 const mark=(q,t=1.7)=>{q.doom=t;q.at=clock};
 function rifle(by,t){let best=null,bd=1e9;for(const q of men[by])if(ready(q)&&seen1(q)){const d=Math.abs(q.y-t.y)+rnd(26);if(d<bd){bd=d;best=q}}return best}
 const gunner=by=>vehs[by].filter(v=>!v.dead&&!v.job&&!v.doom&&v.k!=='aa'&&Math.abs(v.vx)<9);
 function assign(s,n){const by=1-s,F=men[s].filter(free),S=F.filter(seen1),L=S.length?S:F;if(!L.length)return 0;const a=pick(L),grp=[a];if(n>1)for(const q of L)if(q!==a&&grp.length<Math.min(n,4)&&Math.hypot(q.x-a.x,(q.y-a.y)*1.6)<27)grp.push(q);
  for(const q of grp)mark(q);const k=grp.length>1?1:rnd()<.4?1:0,V=gunner(by),end=(x,y)=>blast(x,y,k,grp);
  if(sail&&sail.order(by,a,end))return grp.length;
  if((grp.length>1||rnd()<.34)&&V.length){const v=pick(V);v.job={q:a,end};v.cool=Math.min(v.cool,rnd(.12))}
  else{const r=grp.length>1?null:rifle(by,a);if(r){r.job=a;r.fire=0;r.brn=0;a.doom=1.1}else mortar(by,a,k,end)}return grp.length}
 function doomVeh(v,by,end=()=>wreck(v)){v.doom=v.doom||2.6;v.at=clock;const G=gunner(by);if(sail&&sail.order(by,v,end))return;if(G.length){const g=pick(G);g.job={q:v,end};g.cool=Math.min(g.cool,rnd(.12));return}
  const r=rifle(by,v);if(r){const f=face(r.s),x=r.x+f*8,y=r.y-13;r.kx=1;SND.jet();for(let i=0;i<4;i++)pale(x-f*(8+i*4),y,r.y+1,9,{vx:-f*20,drag:3});arc(x,y,{q:v,oy:-v.a.h*.35,ty:'mis',h:7,T:.4+Math.abs(v.x-x)/260,z:v.y+2,end})}else mortar(by,v,1,end)}
 function losses(dt,st){[st.al,st.ar].forEach((pw,s)=>{const M=men[s];if(M.length){let n=0,w=0;for(const q of M)if(!q.dead){n++;if(q.doom)w++}const keep=Math.max(st.mf[s]>0?1:0,Math.ceil(M.length*st.mf[s]));let need=n-w-keep;
    if(over)while(need-->0){const F=M.filter(free);if(!F.length)break;const q=pick(F);kill(q,q.x+face(s)*9,q.y);stat.hit--;stat.quiet++}
    else for(let i=0;need>0&&i<3;i++){const k=assign(s,need);if(!k)break;need-=k}}
   const V=vehs[s];if(V.length){const F=V.filter(free),keep=Math.round(V.length*pw);if(F.length>keep){const v=F.sort((a,b)=>a.ox-b.ox)[0];if(over){wreck(v);stat.hit--;stat.quiet++}else doomVeh(v,1-s)}}
   const A=planes[s];if(A.length&&!over){const k=A.filter(a=>!a.gone&&!a.doom).length;if(k>Math.max(pw>0?1:0,Math.round(A.length*pw))){const a=A.find(a=>!a.gone&&!a.doom&&a.t>=0&&Math.abs(a.x-fr)<90);if(a)shootDown(a,1-s)}}});
  // ねらわれたまま時間がたったら、迫撃砲で片づける。撃つ役が先に倒れたときのため
  for(const s of K)for(const L of[men[s],vehs[s]])for(const q of L)if(q.doom&&!q.dead&&(q.doom=Math.min(q.doom,over&&!q.late?.8:9)-dt)<=0){if(q.late){stat.fail++;q.v===1?wreck(q):kill(q,q.x+face(s)*9,q.y)}else{q.late=1;q.doom=1.6;mortar(1-s,q,0,(x,y)=>q.v===1?wreck(q):blast(x,y,0,[q]))}}
  if(act.hold)return;shell-=dt;if(shell<=0&&!over){if(sail){shell=rnd(.4,.9);return sail.stray(rnd()<.5?0:1)}stray()}}
 // 部隊のそばへの、当たらない砲撃。火砲があれば撃たせ、なければ迫撃砲か手投げ弾
 function stray(){const s=rnd()<.5?0:1,by=1-s,big=o.kit[by].some(k=>k[0]==='art'||k[0]==='nav');shell=rnd(.4,.85)*(big?.9:1.500);let x,y;for(let i=0;i<5;i++){x=fr-face(s)*rnd(8,85);y=LY(rnd(-.02,1));if(!men[s].some(q=>!q.dead&&Math.hypot(q.x-x,(q.y-y)*1.8)<12))break}
  if(big&&rnd()<.55){const G=gunner(by).filter(v=>v.k==='art');if(G.length){const v=pick(G);v.job={x,y,end:(X,Y)=>blast(X,Y,1)};v.cool=Math.min(v.cool,rnd(.2));return}}
  if(!big||rnd()<.35){let r=null;for(const q of men[by])if(ready(q)&&q.pose!=='prone'&&Math.abs(q.y-y)<26&&Math.abs(q.x-x)<105&&(!r||rnd()<.4))r=q;if(r){const f=face(by),d=Math.abs(x-r.x);r.kt=.22;r.kx=-1.4;r.fire=Math.max(r.fire,.5);arc(r.x+f*5,r.y-17,{X:x,Y:y,ty:'nade',h:14+d*.16,T:.42+d/170,z:y+1,end:(X,Y)=>blast(X,Y,0)});return}}
  mortar(by,{x,y},big&&rnd()<.45?1:0)}
 // 兵器がねらう相手。海の戦いでは船も入る
 const foes=s=>sail?[...alive(vehs[s]),...sail.alive(s)]:alive(vehs[s]);

 /* ---- 兵士 ---- */
 const POSE=['prone','kneel','stand'],press=[0,0];
 const home=q=>bank(q.s,q.y,lead(q.s,q.y)-face(q.s)*(23+q.ox-act.off[q.s]-act.flank[q.s]*Math.abs((q.y-HZ)/(SH-HZ)*2-1)**1.5-q.sq.adv-q.j),6);
 function stepSquads(dt){for(const g of squads){g.t-=dt;if(g.t>0||over)continue;g.t=R.of(MC.hold)+rnd(.6);g.adv=clamp(rnd(-10,12)+press[g.s]*9,-15,17);for(const q of g.M)if(!q.dead){q.go=rnd(MC.lag);q.j=rnd(-3,3)}}}
 const standing=q=>{const r=rnd(),p=press[q.s];return r<.2-p*.14?'prone':r<.6-p*.1-(q.ox>34?.18:0)?'kneel':'stand'};
 // 1発撃つ。last:役目の相手に当てる弾
 function fireGun(q,last){const f=face(q.s),m=MAN[q.s].mz[q.pose],x=q.x+f*m[0],y=q.y+1+m[1],e=q.tg;q.kt=.055;q.kx=1;q.n=(q.n||0)+1;anim(fx0.mf[0],x-f*1.5,y,q.y+1,26,{flip:f<0});if(rnd()<(q.auto?.3:.6))SND.gun();if(QL.trail&&rnd()<.4)bit({x:q.x+f*4,y:q.y-1,h:Math.max(3,-m[1]),vx:-f*rnd(8,20),vh:rnd(14,34),c:'#d8b45a',life:.6});
  const len=q.n%3===1?6:3,z=Math.max(q.y,e.y)+1;if(last&&q.job){const t=q.job;q.job=null;return gun(x,y,{q:t,ox:0,oy:t.pose==='prone'?-4:-12,z,len:6,end:()=>kill(t,x,y)})}
  if(e.v===1||e.ship)gun(x,y,{q:e,ox:rnd(-.3,.3)*e.a.w,oy:-rnd(.15,.6)*e.a.h,z,len,end:(X,Y)=>sparks(X,Y,e.y+2,2)});
  else gun(x,y,{X:e.x+f*rnd(3,30),Y:e.y+rnd(-5,3),z,len,end:(X,Y)=>{kickUp(X,Y,1);if(!e.dead&&!e.doom&&!e.job&&rnd()<.1)e.duck=Math.max(e.duck,rnd(.3,.8))}})}
 function aimAt(q,foe,fv){if(q.job)return q.job;if(!foe.length||fv.length&&rnd()<.22)return fv.length?pick(fv):null;let b=pick(foe);for(let i=0;i<2;i++){const e=pick(foe);if(Math.abs(e.y-q.y)<Math.abs(b.y-q.y))b=e}return b}
 function fallen(q,dt){q.dead+=dt;const air=q.h>0||q.vh>0;if(air){q.h+=q.vh*dt;q.vh-=170*dt;if(q.h<=0){q.h=0;if(q.vh<-46){q.vh*=-.22;if(!q.wet)soil(q.x,q.y,q.y+1,13,{vx:q.vx*.4})}else q.vh=0;q.vx*=.45}}else q.vx*=Math.exp(-8*dt);q.x+=q.vx*dt;if(Math.abs(q.vx)<.5)q.vx=0}
 function stepMen(dt){for(const s of K){if(!men[s].length)continue;const f=face(s),foe=alive(men[1-s]),fv=foes(1-s),lose=over&&(winL?s===1:s===0),won=over&&!lose,rush=act.sp[s]!==1;for(const q of men[s]){
  if(q.dead){fallen(q,dt);continue}
  q.duck=Math.max(0,q.duck-dt);q.stag=Math.max(0,q.stag-dt);q.kt=Math.max(0,q.kt-dt);q.kx*=Math.exp(-16*dt);q.wet=isSea(q.x,q.y);if(q.job&&q.job.dead)q.job=null;
  // 行き先。班の合図から少し遅れて走り出す
  if(over){if((q.end-=dt)<=0&&q.end>-9&&(!q.job||lose)){q.end=-10;q.duck=0;q.brn=0;q.job=null;q.tx=lose?q.x-f*400:bank(s,q.y,lead(s,q.y)+f*(38-q.ox*1.1),6+q.ox*.5)}}
  else if(rush){q.duck=0;q.tx=home(q);q.go=-1}
  else{if(q.go>=0&&(q.go-=dt)<0){const h=home(q);if(Math.abs(h-q.x)>5&&!q.job)q.tx=h}if(q.tx===null&&q.go<0&&Math.abs(home(q)-q.x)>24)q.go=rnd(MC.lag)}
  const moves=q.tx!==null&&!q.stag&&(!q.duck||lose)&&!q.doom,max=q.sp*act.sp[s]*(q.wet?.6:lose?1.250:1);q.pt+=dt;
  // 伏せているときは、ひざ立ちになってから走り出す
  if(moves&&q.pose==='prone'){if(q.pt>.1){q.pose='kneel';q.pt=0}}
  else if(moves&&(q.pose!=='kneel'||q.pt>.08||rush)){q.pose='stand';q.v=drive(q.x,q.v,q.tx,max,MC.acc*(rush?3:1),MC.brake,dt);if(Math.abs(q.tx-q.x)<.8&&Math.abs(q.v)<9){q.tx=null;q.v=0;q.want=standing(q);q.pt=0;q.fire=Math.min(q.fire,rnd(.15,.7))}}
  else if(q.v)q.v=Math.abs(q.v)<9?0:q.v-Math.sign(q.v)*Math.min(Math.abs(q.v),MC.brake*1.4*dt);
  if(q.kv){q.x+=q.kv*dt;q.kv*=Math.exp(-7*dt);if(Math.abs(q.kv)<1)q.kv=0}
  if(q.v)q.x+=q.v*dt;if(q.v||q.kv)dry(q,5);
  if(Math.abs(q.v)>2.5){q.st='run';q.dir=Math.sign(q.v);const a=q.run|0;q.run+=Math.min(Math.abs(q.v)/MC.stride,21)*dt;q.fr=(q.run|0)%6;q.brn=0;
   // 足が地面についたコマで、土をける
   if((q.run|0)!==a&&q.fr%3===0){if(q.wet)kickUp(q.x+q.dir*5,q.y,2);else if(rnd()<QL.dust*(rush?1:.42))soil(q.x-q.dir*3,q.y,q.y-1,rnd(11,17),{vx:-q.dir*rnd(4,10),vy:-3,drag:2,up:2});if(QL.mark&&PRINT&&q.y>HZ+3&&!q.wet){gc.fillStyle=PRINT;gc.fillRect(half(q.x+q.dir*4),half(q.y),1.500,.5)}}continue}
  q.dir=f;const want=q.duck?'prone':won?'stand':q.want;if(q.pose!==want&&q.pt>(q.duck?.06:.1)){const i=POSE.indexOf(q.pose);q.pose=POSE[i+Math.sign(POSE.indexOf(want)-i)];q.pt=0}
  q.st=won&&q.tx===null&&q.pose==='stand'&&q.ph>1.6?'cheer':q.pose;q.fr=q.st==='cheer'?(clock*(2.6+q.ph*.25)+q.ph|0):q.kt>0?1:0;
  // 勝負がついたら撃つのをやめる。倒す役目を受けた者だけは撃ち終える
  if(over&&!q.job||q.duck||q.stag||q.doom&&q.job===null&&q.brn===0||q.pose!==want)continue;
  // 構える → ねらう → 撃つ → 反動が戻る
  if(q.brn>0){q.aim-=dt;if(q.aim<=0){if(q.tg.dead){q.brn=0;continue}q.brn--;fireGun(q,q.brn===0);q.aim=q.auto?rnd(.07,.1):rnd(.26,.42);if(!q.brn){q.fire=R.of(MC.rest)*(q.auto?1.2:.85);if(rnd()<.2)q.want=standing(q)}}continue}
  q.fire-=dt;if(q.fire<=0){const e=aimAt(q,foe,fv);if(!e){q.fire=rnd(.4,.9);continue}q.tg=e;q.aim=R.of(MC.aim);q.brn=q.auto?3+rnd(3)|0:1+rnd(2)|0}}}}

 /* ---- 車両 ---- */
 // 砲口の位置。砲身の仰角と車体の傾きも入れる
 const muzz=v=>{const a=v.a,f=face(v.s),m=a.i.mx,r=a.B?a.B[0]/2-a.i.ax:0;return[v.x+f*m,v.y+1+a.i.my-v.pit.x*m-(a.B?v.el.x*(m-r):0)]};
 function rocketSmoke(x,y,f,z){for(let i=0;i<5;i++)pale(x-f*(14+i*6),y+i*1.5,z,rnd(6,9),{vx:-f*rnd(18,40),vy:rnd(-6,2),drag:3,up:4})}
 function fireVeh(v){const f=face(v.s),a=v.a,C=v.C,J=v.job,e=J?J.q||J:v.tg,[mx,my]=muzz(v),Z=v.y+2;v.job=null;v.tg=null;v.cool=R.of(C.cool);if(!e||e.dead&&!J)return;v.brl=1;v.pit.v+=C.rock/C.m;v.kv-=f*C.roll;SND.cannon();shake.add(.55);
  if(!a.rocket&&!a.laser){anim(fx0.mf[1],mx-f,my,Z,18,{flip:f<0});for(let i=0;i<4;i++)pale(mx+f*(2+i*3),my+rnd(-1,1),Z,rnd(6,10),{vx:f*rnd(14,46),vy:rnd(-6,-1),drag:3.4,up:5});
   // 砲口の風で、足もとの土が舞う
   for(let i=0;i<3*QL.dust;i++)soil(v.x+f*rnd(4,26),v.y+rnd(-1,2),v.y+1,rnd(7,11),{vx:f*rnd(-10,34),vy:rnd(-5,0),drag:2.5,up:3})}
  if(a.sky&&e.im)return flak(v,e,mx,my);if(a.rocket)rocketSmoke(mx,my,f,Z);
  if(a.laser)return gun(mx,my,{q:e,oy:-7,z:Math.max(v.y,e.y)+2,laser:1,len:60,v:560,end:(X,Y)=>e.v===1?clang(e,X,Y):e.ship?sail.scratch(e,X,Y):sparks(X,Y,e.y+2,6)});
  if(e.ship)return sail.shell(mx,my,e,v.k==='art'?'shell':a.rocket?'mis':'flat',Z,J&&J.end);
  const lob=v.k==='art'||a.rocket,veh=e.v===1,hit=veh&&rnd()<.55,ox=J?rnd(-3,3):veh?hit?rnd(-.25,.25)*e.a.w:-face(e.s)*rnd(-24,24):rnd(-10,10)+f*8,oy=J?veh?-e.a.h*.35:0:hit?-e.a.h*rnd(.2,.55):rnd(-4,5),end=J&&J.end||(hit?(X,Y)=>clang(e,X,Y):(X,Y)=>blast(X,Y,lob&&!a.rocket||rnd()<.35?1:0)),d=Math.abs(e.x+ox-mx),t={...(J&&!J.q?{X:J.x,Y:J.y}:{q:e,ox,oy}),z:Math.max(v.y,e.y)+3,end};
  if(lob)arc(mx,my,{...t,ty:a.rocket?'mis':'shell',h:a.rocket?12+d*.08:30+d*.26,T:a.rocket?.4+d/290:.6+d/330});else gun(mx,my,{...t,big:1,len:9,v:C.shell})}
 // 対空。飛んでいる機体の先をねらい、そばで炸裂させる
 function flak(v,p,mx,my){const f=face(v.s),burst1=(x,y)=>{anim(fx0.small,x,y+7,SH+9,22,{flip:rnd()<.5,ease:.7});smoke(x,y,SH+9,1,{vy:rnd(-6,4),up:2});SND.boom(.25)};
  if(v.a.laser)return gun(mx,my,{q:p,oy:0,z:SH+8,laser:1,len:60,v:620,end:(x,y)=>sparks(x,y,SH+9,4)});if(v.a.rocket){rocketSmoke(mx,my,f,v.y+2);return arc(mx,my,{q:p,ox:rnd(-26,26),oy:rnd(-10,14),ty:'mis',h:9,T:.7,z:SH+8,end:burst1})}
  for(let i=0;i<5;i++)after(i*.075,()=>{if(v.dead)return;const[a,b]=muzz(v);v.brl=1;if(i)SND.gun();anim(fx0.mf[0],a,b,v.y+2,24,{flip:f<0});gun(a,b,{q:p,ox:rnd(-30,30),oy:rnd(-14,16),z:SH+8,big:1,len:7,v:430,end:(x,y)=>{if(i%2===0)burst1(x,y)}})})}
 function stepVeh(dt){for(const s of K){const f=face(s),lose=over&&(winL?s===1:s===0),won=over&&!lose,rush=act.sp[s]!==1;for(const v of vehs[s]){const C=v.C;
  spring(v.pit,150,8.5,dt);v.brl*=Math.exp(-(v.brl>.93?6:3.6)*dt);if(v.kv){v.x+=v.kv*dt;v.kv*=Math.exp(-5*dt);if(Math.abs(v.kv)<.4)v.kv=0;dry(v,v.a.w*.5)}
  if(v.dead){v.dead+=dt;v.vx*=Math.exp(-2.4*dt);v.x+=v.vx*dt;v.fl+=dt*9;v.sm-=dt;if(v.sm<=0&&v.burnt){v.sm=(v.dead<2?.13:v.dead<6?.24:.5)/QL.smk;smoke(v.x+rnd(-9,9),v.y-v.a.h*.55,v.y+1,v.dead<5&&rnd()<.45?1.4:1)}continue}
  if((v.jt-=dt)<=0){v.jt=rnd(2.2,4.6);v.j=rnd(-7,8)+press[s]*5}if(over&&v.end>0)v.end-=dt;
  const go=!over||v.end<=0,tx=!go?v.x:lose?v.x-f*200:bank(s,v.y,won?lead(s,v.y)+f*(14-v.ox):lead(s,v.y)-f*((v.k==='arm'?54:48)+v.ox-act.off[s]-v.j),v.a.w*.5+1),near=Math.abs(tx-v.x)<(Math.abs(v.vx)>1?.8:5),was=v.vx;
  if(near&&Math.abs(v.vx)<3)v.vx*=Math.exp(-6*dt);else v.vx=drive(v.x,v.vx,tx,C.v*act.sp[s],C.acc*(rush?5:1),C.brake*(rush?3:1),dt);if(Math.abs(v.vx)<.05)v.vx=0;v.x+=v.vx*dt;dry(v,v.a.w*.5);v.dist+=v.vx*f*dt;
  // 加速で前が上がり、止まると前へのめる。走っているあいだは、地面のでこぼこを拾う
  v.pit.v+=(v.vx-was)*f*.034/C.m;const w=Math.abs(v.vx),sea1=isSea(v.x,v.y);if(w>2)v.pit.v+=Math.sin(v.x*.9+v.fl*5)*w*.055*dt/C.m;
  v.trk-=w*dt;if(w>1.5&&v.trk<=0){v.trk=2;if(!sea1&&QL.mark&&v.y>HZ+2){gc.fillStyle=RUT;gc.fillRect(half(v.x-f*v.a.w*.2),half(v.y-1),1.500,.5);if(v.a.tr)gc.fillRect(half(v.x-f*v.a.w*.2),half(v.y+1),1.500,.5)}}
  v.puf-=w*dt*(rush?.55:1);if(v.puf<=0&&w>3){v.puf=rnd(3.5,7)/Math.max(.3,QL.dust);const d=Math.sign(v.vx),x=v.x-d*v.a.w*rnd(.3,.46);sea1?anim(fx0.water,x,v.y-1,v.y,14,{vy:-5}):soil(x,v.y-rnd(2),v.y-.5,rnd(4.5,7.5),{vx:-d*rnd(2,14),vy:rnd(-9,-2),drag:1.4,up:4,wk:1.3})}
  v.ex-=dt*(v.a.tr?1:.6)*(.35+w*.12);if(v.ex<=0&&v.k!=='art'&&v.a.w>55){v.ex=rnd(.45,.9)/QL.smk;pale(v.x-f*v.a.w*.46,v.y-v.a.h*.42,v.y+.5,rnd(9,13),{vx:-f*rnd(5,12),vy:-5,drag:2,up:7})}
  if(v.hurt>.4){v.sm-=dt;if(v.sm<=0){v.sm=rnd(.35,.6)/QL.smk;smoke(v.x-f*4,v.y-v.a.h*.6,v.y+1,1)}}
  if(v.job&&v.job.q&&v.job.q.dead)v.job=null;
  // ねらいを定め、止まるか、ゆっくりになってから撃つ
  if(over&&!v.job||act.hold){v.tg=null;spring(v.el,40,10,dt);continue}v.cool-=dt;if(v.cool>0){spring(v.el,30,10,dt,v.elT||0);continue}
  if(v.job&&v.tg!==(v.job.q||v.job)){v.tg=v.job.q||v.job;v.aim=C.aim*.7}
  if(!v.tg||v.tg.dead){let e=null;const A=v.k==='aa'&&planes[1-s].filter(a=>a.t>=0&&!a.gone&&Math.abs(a.x-v.x)<150);if(A&&A.length)e=pick(A);else if(A&&planes[1-s].some(a=>!a.gone)&&v.a.rocket){v.cool=.3;continue}else{const E=foes(1-s),M=men[1-s].filter(q=>!q.dead&&!q.doom);e=E.length&&(rnd()<.62||!M.length)?pick(E):M.length?pick(M):null}if(!e){v.cool=.5;continue}v.tg=e;v.aim=C.aim*rnd(.8,1.3)}
  {const e=v.tg,[mx,my]=muzz(v),d=Math.max(30,Math.abs(e.x-mx));v.elT=v.k==='art'?clamp((d-90)*.0012,-.06,.1):e.im?.12:clamp((my-(e.y-8))/d*.5,-.09,.09)}spring(v.el,60,13,dt,v.elT);v.aim-=dt;if(v.aim<=0&&w<(v.k==='arm'||v.k==='aa'?14:5))fireVeh(v)}}}

 /* ---- 航空機 ---- 高い所から入り、ねらいへ降りながら攻撃し、機首を上げて抜ける */
 // 対空砲(なければ兵や画面の外)から、機体の先を読んで撃ち上げる。届いたときに火を噴く
 function shootDown(a,by){a.doom=1;const T=.42,f=face(by),v=alive(vehs[by]).find(v=>v.k==='aa'&&seen1(v)),q=v?null:alive(men[by]).find(seen1),[x,y]=v?muzz(v):q?[q.x+f*7,q.y-13]:[(cam??0)+(by?vw0+16:-16),SH*.7];if(v)v.brl=1;SND.jet();pale(x-f*5,y,(v||q||{y:SH}).y+1,9,{vx:-f*16,drag:3});arc(x,y,{X:a.x+face(a.s)*a.v*T,Y:a.h+13,ty:'mis',h:4,T,z:SH+9,end:()=>hitPlane(a)})}
 function hitPlane(a){a.gone=1;stat.hit++;anim(fx0.mid,a.x,a.h+20,SH+9,13,{flip:rnd()<.5,ease:.6});sparks(a.x,a.h+8,SH+9,9);SND.boom(.7);shake.add(1)}
 function bomb(a,x,y,k){const h=Math.max(12,y-a.h-20),vx=(x-a.x)/Math.sqrt(2*h/CFG.grav);bit({x:a.x,y,h,vx,vh:0,c:INK,s:2,bomb:1,must:1,life:9,hit:()=>blast(x,y,k)})}
 function stepAir(dt){for(const s of K)for(const a of planes[s]){const f=face(s),C=a.C;if(a.t<0){if(a.gone)continue;a.wait-=dt;if(a.wait<=0&&!over){const M=[...alive(men[1-s]),...foes(1-s)],e=M.length?pick(M):null;a.t=a.z=0;a.x=s?SW+54:-54;a.v=C.v*rnd(.9,1.12);a.top=rnd(10,HZ*.36);a.low=Math.min(HZ*.8,a.top+C.dive*rnd(.8,1.3));a.ax=e?clamp(e.x,60,SW-60):fr+f*30;a.y=e?e.y:LY(rnd(.2,.8));a.h=a.top;a.sl=0;a.n=0;a.tr=0;a.fall=0;SND.jet()}continue}
   a.t+=dt;const d=(a.x-a.ax)*f,z=a.k==='bmb'?95:70,near=Math.exp(-(((d+18)/z)**2)),out=smooth(30,190,d),b=near;let h=a.top+(a.low-a.top)*near-out*22;if(a.gone){a.fall+=dt*(16+a.fall*.8);h+=a.fall}const oh=a.h;a.h+=(h-a.h)*Math.min(1,dt*7);const vy=(a.h-oh)/dt;a.x+=f*a.v*(1+vy*.0022)*dt;a.sl+=(-vy/a.v*1.15-a.sl)*Math.min(1,dt*6);a.z=b;
   a.tr-=dt;if(a.tr<=0&&QL.smk>.6){a.tr=a.gone?.05:.07;a.gone?smoke(a.x-f*22,a.h+13,SH+8,1,{vx:f*20,vy:rnd(-4,8)}):d>10&&d<170&&anim(fx0.pale[0],a.x-f*28,a.h+14,SH+7,13,{low:1,drag:1,wk:.5})}
   if(!over&&!a.gone){if(a.k==='bmb'){const T=Math.sqrt(2*Math.max(12,a.y-a.h-20)/CFG.grav),lead1=a.v*T*.82;if(a.n<C.n&&d+lead1>(a.n-(C.n-1)/2)*19){const x=a.ax+f*(a.n-(C.n-1)/2)*19+rnd(-4,4),y=clamp(a.y+rnd(-9,9),HZ+6,SH);a.n++;bomb(a,x,y,a.n%2?2:1)}}
    // 戦闘機は、機銃で地面をなめてから、1発落とす
    else{if(a.n<9&&d>-120+a.n*9){const x=a.ax-f*34+f*a.n*8.5,y=a.y+rnd(-3,3);a.n++;const X=a.x+f*30,Y=a.h+17;anim(fx0.mf[0],X,Y,SH+9,26,{flip:f<0});if(a.n%2)SND.gun();gun(X,Y,{X:x,Y:y,z:SH+7,big:a.n%2,len:7,v:470,end:(p,q)=>kickUp(p,q,3)})}if(a.n===9&&d>-62){a.n++;bomb(a,a.ax+rnd(-5,5),a.y+rnd(-4,4),1)}}}
   if(s?a.x<-64:a.x>SW+64){a.t=-1;a.wait=rnd(.9,2.600)}}}
 // 上陸の舟と、沖の艦。舟は減速して乗り上げ、それから扉を開く
 function stepBoats(dt){for(const b of boats){if(b.off>0){b.v=Math.min(42,Math.max(7,b.off*1.6));b.off=Math.max(0,b.off-b.v*dt);if(rnd()<dt*9)kickUp(b.x+as*(b.off-26),b.y+2,3);if(!b.off){for(let i=0;i<8;i++)kickUp(b.x-as*22,b.y+2,2);b.open=clock+.35}}}
  for(const s of ships){s.rec*=Math.exp(-3*dt);s.cool-=dt;if(s.cool<=0&&!over&&!act.hold){s.cool=rnd(1.8,3.4);s.rec=1;const by=o.atkL?0:1,f=face(by),e=pick(alive(men[1-by]))||{x:fr+f*40,y:LY(rnd())},x=s.x+f*34,y=HZ-16;SND.cannon();anim(fx0.mf[1],x,y,HZ+8,18,{flip:f<0});for(let i=0;i<3;i++)pale(x+f*i*4,y,HZ+8,8,{vx:f*20,drag:3,up:4});arc(x,y,{X:e.x+f*rnd(6,24),Y:e.y+rnd(-8,8),h:34,T:1.05,z:e.y+3,end:(X,Y)=>blast(X,Y,1)})}}}
 function stepParts(dt){const gust=wind*(1+.45*Math.sin(clock*.55));for(let i=parts.n-1;i>=0;i--){const p=parts.L[i];p.t+=dt*p.sp;if(p.t>=p.f.length){parts.drop(i);continue}if(p.drag){const k=1-Math.exp(-p.drag*dt);p.vx+=(gust*p.wk-p.vx)*k;p.vy+=(-p.up-p.vy)*k}p.x+=p.vx*dt;p.y+=p.vy*dt}
  for(let i=bits.n-1;i>=0;i--){const b=bits.L[i];b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vh-=b.g*dt;b.h+=b.vh*dt;if(b.trail&&(b.trail-=dt)<=0&&b.t<.7){b.trail=.06;anim(earth[0],b.x,b.y-b.h,b.y,17,{low:1})}if(b.h<=0||b.t>b.life){if(b.h<=0&&b.n>0&&b.vh<-40){b.n--;b.h=.1;b.vh*=-.3;b.vx*=.5;continue}const f=b.hit;bits.drop(i);f&&f()}}
  for(let i=lights.length-1;i>=0;i--)if((lights[i].t+=dt)>.13)lights.splice(i,1)}

 /* 描画 */
 // 絵の基準点を(x,y)に合わせて描く
 const spr=(i,x,y,flip)=>{const w=wd(i),ax=i.ax??w/2,ay=i.ay??ht(i)/2;if(flip){c.save();c.translate(half(x+ax),half(y-ay));c.scale(-1,1);c.drawImage(i,0,0,w,ht(i));c.restore()}else D(c,i,x-ax,y-ay)};
 // 絵の一部を、列ごとに上下へずらして傾ける。点の大きさは変わらない。呼ぶ前に、基準点を原点にし、向きを合わせておく。sl:傾き(前が上がると正) back:後ろへ下げる長さ el:根もと r0 から先だけの傾き
 function lean(i,r,sl,back,dy,el=0){const u=i.u||1,ax=i.ax,ay=i.ay,O=n=>half(dy-sl*(n/u-ax)-el*(n-r[0])/u),h=r[3]-r[1],bx=half(back);for(let a=r[0];a<r[2];){const q=O(a);let b=a+1;while(b<r[2]&&O(b)===q)b++;c.drawImage(i,a,r[1],b-a,h,a/u-half(ax)-bx,r[1]/u-half(ay)+q,(b-a)/u,h/u);a=b}}
 const shadow=(x,y,w)=>{c.fillStyle='rgba(18,14,28,.38)';x=Math.round(x);y=Math.round(y);c.fillRect(x-w,y-1,w*2,2);c.fillRect(x-w+2,y-2,w*2-4,4)};
 function drawMan(q){const A=MAN[q.s];if(q.dead){const t=q.dead,air=q.h>2,i=q.low?t<.09?A.prone[1]:A.dead[0]:air&&t<q.f2+.5?t<q.f1?A.fall[0]:A.fall[1]:t<q.f1?A.fall[0]:t<q.f2?A.fall[1]:!over&&t>8?A.gone[t>8.6?1:0]:A.dead[0];if(over||t<9.1){if(air)shadow(q.x,q.y,5);spr(i,q.x,q.y+1-q.h,q.dir<0)}return}
  const l=A[q.st],i=l[(q.fr||0)%l.length],x=q.x-face(q.s)*q.kx*MC.kick;if(q.wet){const X=half(q.x),y=half(q.y-6);c.save();c.beginPath();c.rect(X-24,y-30,48,30);c.clip();spr(i,X,q.y+3,q.dir<0);c.restore();c.fillStyle='#d6ecf2';c.fillRect(X-7+(clock*5+q.ph&1),y,13,1);return}const gl=act.glow[q.s],gh=act.ghost[q.s];if(gl&&gl[1]>.02){c.globalAlpha=Math.min(1,gl[1]);c.fillStyle=gl[0];const w=q.st==='prone'?13:8,b=clock*9+q.ph;c.fillRect(half(q.x-w),q.y-1,w*2,2);c.fillRect(half(q.x-w+2),q.y-2,w*2-4,4);for(let k=0;k<3;k++){const u=(b*.12+k/3+hash(q.y|0,k))%1;c.fillRect(half(q.x-6+hash(k,q.y|0)*12),half(q.y-u*24),1,2)}c.globalAlpha=1}else shadow(q.x-1,q.y,q.st==='prone'?14:6);
  if(gh>.02&&q.st==='run'){for(let k=o.lite?1:3;k>0;k--){c.globalAlpha=gh*(.5-k*.12);spr(i,q.x-q.dir*k*7,q.y+1,q.dir<0)}c.globalAlpha=1}
  // 立ち止まっている兵は、腰から上だけがゆっくり上下する(息)。よろめいたときは、のけぞった絵にする
  if(q.stag>.05&&q.pose!=='prone')return spr(A.fall[0],q.x,q.y+1,q.dir<0);
  if((q.st==='stand'||q.st==='kneel')&&!q.kt&&Math.sin(clock*2.1+q.ph*3)>.35){const w=wd(i),h=ht(i),cut=q.st==='stand'?12:9;c.save();c.translate(half(x),half(q.y+1-i.ay));if(q.dir<0)c.scale(-1,1);const X=-half(i.ax);c.drawImage(i,0,cut*2,i.width,i.height-cut*2,X,cut,w,h-cut);c.drawImage(i,0,0,i.width,cut*2,X,.5,w,cut);c.restore();return}
  spr(i,x,q.y+1,q.dir<0)}
 function drawVeh(v){const a=v.a,f=face(v.s),fl=f<0,sea=isSea(v.x,v.y);if(!sea)shadow(v.x-f*4,v.y,a.w*.4);
  if(v.dead&&v.burnt){c.save();c.translate(half(v.x),half(v.y+2));if(fl)c.scale(-1,1);const d=a.d;lean(d,[0,0,d.width,d.height],v.pit.x*.6,0,0);c.restore();const F=fx0.fire,y=v.y-a.h*.42,n=v.dead<4?3:v.dead<8?2:1;for(let j=0;j<n;j++){const[k,x,h]=FLAMES[j];spr(F[(v.fl+k*1.3|0)%4],v.x+x,y-h,k===1)}return}
  const w=Math.abs(v.vx),bob=w>3?Math.max(0,Math.sin(v.dist*.75+v.fl))*.5:0,turn=v.brl>.04?v.brl*v.brl:0,H=a.i.height;
  const put1=x=>{c.save();c.translate(half(x),half(v.y+1));if(fl)c.scale(-1,1);const r=turn*1.6,s=v.pit.x;if(a.bar)lean(a.bar,a.B,s,r+turn*v.C.rec,bob?-bob:0,v.el.x);
   // 履帯の帯だけを、走った分だけ後ろへずらして、回っているように見せる
   const tr=a.tr;lean(a.hull,[0,0,a.i.width,H-tr],s,0,-bob);if(tr)lean(a.hull,[0,H-tr,a.i.width,H],0,((v.dist*2%4+4)%4|0)/2-.5,0);if(a.tur)lean(a.tur,[0,0,a.i.width,a.tb],s,r,-bob);c.restore()};
  if(act.ghost[v.s]>.02&&w>20){for(let n=o.lite?1:2;n>0;n--){c.globalAlpha=act.ghost[v.s]*(.45-n*.14);put1(v.x-f*n*12)}c.globalAlpha=1}put1(v.x)}
 const FLAMES=[[0,-13,0],[1,9,2],[2,-2,5]];
 function drawPlane(a){const f=face(a.s),i=a.im[a.z>.62?0:a.z>.25?1:2];c.save();c.translate(half(a.x),half(a.h+13+Math.sin(a.t*3)*.8));if(f<0)c.scale(-1,1);lean(i,[0,0,i.width,i.height],clamp(a.sl,-.3,.3),0,0);c.restore()}
 function drawPart(p){const n=p.f.length,u=p.ease?Math.pow(p.t/n,p.ease)*n:p.t;spr(p.f[Math.min(n-1,u|0)],p.x,p.y,p.flip)}
 function drawShot(b){const n=b.laser?60:b.len;for(let k=0;k<n;k++){const d=b.s-k;if(d<0||d>b.d)continue;c.fillStyle=b.laser?(k%3?'#6fe0f8':'#e6fbff'):k<2?'#fffbe0':b.big?'#ffb13c':'#ffd45e';c.fillRect(half(b.x+b.dx*d),half(b.y+b.dy*d),b.big?2:1,b.big||b.laser?2:1)}}
 function drawArc(b){const[x,y]=arcAt(b,b.t,P1),[u,v]=arcAt(b,Math.max(0,b.t-.03),P3),d=Math.hypot(x-u,y-v)||1,X=(x-u)/d,Y=(y-v)/d;if(b.ty==='nade'){c.fillStyle=INK;c.fillRect(half(x)-1,half(y)-1,2.500,2.500);c.fillStyle='#8f9a6a';c.fillRect(half(x)-.5,half(y)-.5,1,1);return}
  if(b.ty==='mis'){for(let k=0;k<11;k++){c.fillStyle=k<2?'#c8412e':k<7?'#eef1f2':k<9?'#ffd45e':'#ff8a2a';c.fillRect(half(x-X*k),half(y-Y*k),1.500,1.500)}}else for(let k=0;k<8;k++){c.fillStyle=k<3?'#fffbe0':k<5?'#ffc23c':'#e8752a';c.fillRect(half(x-X*k),half(y-Y*k),k<4?2:1,k<4?1.500:1)}}
 function drawBit(b){c.fillStyle=b.c;if(b.bomb){const d=Math.abs(b.vh)>Math.abs(b.vx)*1.3;c.fillRect(half(b.x),half(b.y-b.h),d?2:4,d?4:2)}else c.fillRect(half(b.x),half(b.y-b.h),b.s,b.s)}
 const drawProp=p=>{shadow(p.x,p.y,wd(p.i)*.36|0);spr(p.i,p.x,p.y+1,p.flip)},drawBoat=b=>spr(b.i[b.open&&clock>b.open?1:0],b.x+as*b.off,b.y+4+Math.sin(clock*1.600+b.p)*(b.off?1.6:.7),as>0);
 // 描く順番の一覧。毎コマ同じ入れ物を使い回す
 const list=[],bag=[];let ln=0;const put=(z,f,o,no=0)=>{const e=bag[ln]||(bag[ln]={});e.z=z;e.f=f;e.o=o;e.no=no;list[ln++]=e},flush=()=>{list.length=ln;list.sort((a,b)=>a.z-b.z||a.no-b.no);for(const e of list){e.f(e.o);e.o=null}ln=0};
 function sea(){c.save();c.beginPath();for(let y=HZ;y<SH;y+=1){const w=shoreX(y)+Math.sin(clock*1.400+y*.05)*2.500;as<0?c.rect(0,y,Math.round(w),1):c.rect(Math.round(w),y,SW,1)}c.clip();const d=shadeOf('#2f6478'),m=shadeOf('#3f7d90'),l='#8cc3cf';c.fillStyle=d;c.fillRect(0,HZ,SW,SH);const T=clock*4|0;for(let y=HZ;y<SH;y+=3){const n=1+(y-HZ)/40;for(let x=(y*37%23)-20;x<SW;x+=19){const h=hash(x,y),X=x+Math.round(Math.sin(clock+h*6)*3);c.fillStyle=h>.8&&(T+(h*20|0))%5<3?l:m;c.fillRect(X,y,3+h*7*n|0,1)}}c.restore();
  for(let y=HZ;y<SH;y++){const w=shoreX(y)+Math.sin(clock*1.400+y*.05)*2.500;c.fillStyle='#eef8f8';c.fillRect(Math.round(w)-(as<0?2:0),y,2+(hash(y,T>>1)*2|0),1);if(hash(y>>1,T>>2)>.4){c.fillStyle='#b9dde2';c.fillRect(Math.round(w)+as*(6+hash(y>>2,3)*4|0),y,3,1)}}}
 if(nav){sail=WU.seaScene({o,c,R,QL,SW,SH,HZ,VW,LY,fx0,anim,pale,smoke,after,bit,sparks,SND,spr,shadeOf,shoreX,isSea,rs,sky,dusk,blast,gun,arc,freeze,mortar,doom:doomVeh,held:()=>act.hold,sun:o.t==='f'||o.t==='a'?null:dusk?[VW*.68]:[VW*.76],fr:()=>fr,wind:()=>wind,shake:n=>shake.add(n),targets:s=>[...alive(men[s]),...foes(s)]});const p=new Px(SW*2,SH*2);sail.paint(p);gc.drawImage(p.img(),0,0,SW,SH)}
 const flakes=o.t==='a'?Array.from({length:o.lite?50:90},()=>[rnd(VW),rnd(SH),rnd(.5,1.500)]):null;
 // 漂う塵や砂や葉。地形ごとに、色・流れる速さ・落ちる速さ・横の長さが違う
 const MOTE={d:['#f3d9a0',46,3,3],p:['#d9c78e',9,2,1],m:['#d8d2c8',12,3,1],c:['#b9b2b4',7,-5,1],f:[leaf[4],10,11,1.500],j:[leaf[4],7,8,1.500]}[o.t],motes=MOTE&&!nav?Array.from({length:Math.round(QL.amb*(o.t==='d'?1.6:1))},()=>[rnd(VW),rnd(HZ,SH),rnd(.6,1.4),rnd(6)]):[];
 // 1歩進める。長さは CFG.step まで
 function sim(dt,st){clock+=dt;fr+=(mid+clamp((st.fr-.5)*150,-46,46)-fr)*Math.min(1,dt*1.500);const p=clamp((st.fr-.5)*2.4,-1,1);press[0]=p;press[1]=-p;if(flagT>=0)flagT+=dt;losses(dt,st);
  for(let i=later.length-1;i>=0;i--)if((later[i][0]-=dt)<=0)later.splice(i,1)[0][1]();stepSquads(dt);stepMen(dt);stepVeh(dt);stepAir(dt);stepBoats(dt);step1(dt);if(sail)sail.step(dt,st,over,winL,clock);stepParts(dt)}
 function frame(st){let dt=Math.min(.2,st.dt*(st.over?Math.min(st.sp,1.500):st.sp));if(stopT>0){stopT-=st.dt;dt*=CFG.stop.rate}over=st.over;winL=st.winL;fit();if(over&&!seen){seen=true;if(o.took)flagT=0}
  if(dt>0){const n=Math.ceil(dt/CFG.step-.01);for(let i=0;i<n;i++)sim(dt/n,st)}
  // カメラは自軍の側から始まり、前線へ移って追いかける
  const go=calm||over||act.front?1:smooth(.02,.3,st.p),tx=clamp((coast?mid+as*12+(fr-mid)*.2:fr)-vw/2+(calm?0:Math.sin(clock*.5)*9)-(1-go)*62,0,SW-vw),ty=(SH-vh)*.62;cam=cam===null?tx:cam+(tx-cam)*(act.front?1-Math.exp(-st.dt*st.sp*9):1-Math.exp(-dt*3));camY+=(ty-camY)*Math.min(1,st.dt*6);if(vh>=SH-1)camY=0;
  shake.step(Math.min(.1,st.dt));const q=!calm&&!o.still,cx=half(cam),cy=half(camY),jx=q?half(shake.x):0,jy=q?half(shake.y):0;
  c.setTransform(2,0,0,2,0,0);c.globalAlpha=1;c.fillStyle=gr[0];c.fillRect(0,0,vw,vh);c.translate(0,-cy);c.drawImage(back,0,0,vw,ht(back));D(c,clouds,-cam*.12-(clock*1.500)%30,0);D(c,far,-cam*.25,half(jy*.4));
  // 地平線の煙
  c.save();c.translate(half(-cam*.5),0);for(const[x,s]of open?[]:coast?[[mid*.75+mid*.25-as*SW*.17,1]]:[[SW*.2,1],[SW*.62,0],[SW*.85,2]])for(let i=0;i<9;i++){const t=(clock*.16+i/9)%1,im=fx0.dark[(i+s)%4][Math.min(6,1+t*6|0)];spr(im,x+wind*t*5+Math.sin(i*2.200)*3,HZ-6-t*HZ*.62,i%2)}
  D(c,near,0,0);c.restore();c.translate(-cx+jx,jy);D(c,ground,0,0);if(jy>0)c.drawImage(ground,0,HZ*2,SW*2,6,0,HZ-jy,SW,3);
  if(o.sea){sea();for(const s of ships)spr(s.i,s.x-face(o.atkL?0:1)*s.rec*2,HZ+7+Math.sin(clock)*1.200,as>0)}
  if(sail){sail.water(clock,cam,cx,vw);sail.flat(clock)}
  // 爆発の光。まわりの地面を一瞬だけ照らす
  for(const l of lights){c.globalAlpha=.34*(1-l.t/.13);c.fillStyle='#ffe9a8';for(let j=-3;j<=3;j++){const w=half(l.r*Math.sqrt(1-(j/3.6)**2));c.fillRect(half(l.x-w),half(l.y+j*l.r*.11),w*2,half(l.r*.11)+.5)}c.globalAlpha=1}
  if(act.under)act.under(c);
  const on=(x,m)=>x>cx-m&&x<cx+vw+m;if(sail)sail.put(put,clock,cx,vw);for(const p of props)if(on(p.x,50))put(p.y,drawProp,p);for(const b of boats)put(b.y,drawBoat,b);
  for(const s of K){for(const m of men[s])if(on(m.x,30))put(m.dead&&m.h<=0?m.y-3:m.y,drawMan,m,1);for(const v of vehs[s])if(on(v.x,70))put(v.y,drawVeh,v,2)}
  if(flagT>=0)put(Math.round(LY(.45)),drawFlag,0);
  for(let i=0;i<parts.n;i++){const p=parts.L[i];if(on(p.x,50))put(p.z,drawPart,p,p.no+9)}for(let i=0;i<shots.n;i++)put(shots.L[i].z,drawShot,shots.L[i],3);for(let i=0;i<arcs.n;i++)put(arcs.L[i].z,drawArc,arcs.L[i],4);for(let i=0;i<bits.n;i++){const b=bits.L[i];if(on(b.x,4))put(b.y+1,drawBit,b,5)}
  // 航空機の影は地面に、機体は一番上に描く。高いほど、影は小さく薄い
  for(const s of K)for(const a of planes[s])if(a.t>=0){const w=half(34+a.z*16);c.globalAlpha=.16+a.z*.18;c.drawImage(a.sh,half(a.x-w/2),Math.round(a.y),w,4+a.z*3);c.globalAlpha=1;put(SH+8.5,drawPlane,a,6)}
  flush();if(act.over)act.over(c);
  c.setTransform(2,0,0,2,0,0);if(!nav)D(c,front0,-cam*1.350+jx,vh-16);
  if(motes.length){c.fillStyle=MOTE[0];for(const m of motes){m[0]+=dt*MOTE[1]*m[2]*Math.sign(wind);m[1]+=dt*(MOTE[2]*m[2]+Math.sin(clock*1.7+m[3])*3);if(m[1]>vh)m[1]=HZ-cy+2;else if(m[1]<HZ-cy)m[1]=vh-1;const x=((m[0]-cam*(.8+m[2]*.3))%vw+vw)%vw;if(Math.sin(clock*1.3+m[3]*5)>-.3)c.fillRect(half(x),half(m[1]),MOTE[3],.5)}}
  if(flakes){c.fillStyle='#ffffff';for(const f of flakes){f[1]+=dt*26*f[2];f[0]+=dt*wind*3*f[2];if(f[1]>vh)f[1]=-2;const x=((f[0]-cam*f[2]*.5)%vw+vw)%vw;c.fillRect(x|0,f[1]|0,f[2]>1.200?2:1,f[2]>1.200?2:1)}}}
 function drawFlag(){const s=winL?0:1,x=Math.round(fr-face(s)*16),y=Math.round(LY(.45)),h=Math.min(34,8+flagT*26)|0;shadow(x+1,y,4);c.fillStyle='#3a2f2c';c.fillRect(x,y-38,2,38);c.fillStyle='#d8cbb0';c.fillRect(x,y-39,2,2);for(let i=0;i<22;i++){const w=Math.round(Math.sin(i*.42-clock*7)*1.700*(i/14));c.fillStyle=Math.cos(i*.42-clock*7)>.2?mix(o.col[s],'#ffffff',.18):o.col[s];c.fillRect(x+2+i,y-h-3+w,1,14)}c.fillStyle='#fff6e0';for(let i=6;i<15;i++){const w=Math.round(Math.sin(i*.42-clock*7)*1.700*(i/14)),r=Math.round(Math.sqrt(Math.max(0,20-(i-10)**2)));c.fillRect(x+2+i,y-h+4+w-r,1,r*2)}}
 // 演出から使う道具。at:その側の生きている部隊の真ん中 spots:狙う場所(部隊のいる所)をn個 toS:戦場の座標を、画面の点の座標へ
 const units=s=>[...alive(men[s]),...foes(s)];
 const fx={canvas:cv,act,HZ,SW,SH,o,at(s){const L=units(s),V=L.filter(seen1),M=V.length?V:L,k=M.length||1;return M.length?{x:clamp(M.reduce((a,q)=>a+q.x,0)/k,(cam||0)+16,(cam||0)+vw-16),y:M.reduce((a,q)=>a+q.y,0)/k,n:L.length}:{x:clamp(fr-face(s)*50,(cam||0)+16,(cam||0)+vw-16),y:LY(.5),n:0}},
  spots(s,n,r=rnd){const L=units(s).filter(q=>seen1(q)).sort((a,b)=>a.y-b.y),O=[];for(let i=0;i<n;i++){const q=L.length?L[Math.min(L.length-1,Math.floor((i+r()*.8)/n*L.length))]:{x:fr-face(s)*(30+r()*40),y:LY((i+.5)/n)};O.push({x:clamp(q.x,(cam||0)+10,(cam||0)+vw-10),y:q.y})}return O},
  toS:(x,y)=>[(x-(cam||0))*2,(y-camY)*2],view:()=>({cam:cam||0,camY,vw,vh,w:cv.width,h:cv.height}),fr:()=>fr,face,LY,blast,isSea,shake(n){shake.add(n*.8)},dust(x,y,n=1){for(let i=0;i<n;i++)isSea(x,y)?kickUp(x,y,3):soil(x+rnd(-5,5),y-1,y+1,rnd(4.5,8),{vx:rnd(-16,16),vy:rnd(-12,-3),drag:1.8,up:5,wk:1.2})},smoke(x,y){smoke(x+rnd(-6,6),y-6,y+1,rnd()<.4?1.4:1)},
  // 押し込む。生きている部隊が、向いている方と逆へよろめきながら下がる
  push(s,d){for(const q of units(s)){const n=d*(.6+hash(q.y|0,3)*.6);if(q.ship){q.x-=face(s)*n*.3;q.jolt=1;continue}q.kv-=face(s)*n*(q.v===1?2.2/q.C.m:6.4);if(q.v===1&&q.C)q.pit.v+=.6/q.C.m;else{q.stag=.12+hash(q.x|0,5)*.2;q.go=rnd(.4,.9);q.tx=null}}},duck(s){for(const q of alive(men[s]))q.duck=Math.max(q.duck,rnd(.3,.9))},
  // いっせいの射撃。車両と船が、少しずつずれて撃つ。弾は演出の側が描く
  recoil(s){for(const v of alive(vehs[s]))after(rnd(.16),()=>{if(v.dead)return;const f=face(s),[x,y]=muzz(v);v.brl=1;v.pit.v+=v.C.rock/v.C.m;v.kv-=f*v.C.roll;v.cool=Math.max(v.cool,.8);if(v.a.rocket)rocketSmoke(x,y,f,v.y+2);else if(!v.a.laser){anim(fx0.mf[1],x-f,y,v.y+2,18,{flip:f<0});for(let i=0;i<3;i++)pale(x+f*i*3,y,v.y+2,8,{vx:f*rnd(14,40),drag:3.4,up:5})}});if(sail)sail.salvo(s)},shot,reset(){act.sp=[1,1];act.off=[0,0];act.flank=[0,0];act.ghost=[0,0];act.glow=[null,null];act.under=act.over=null;act.hold=false}};
 return{frame,fx,info:()=>({z:zoom,VW,SH,men:men.map(m=>alive(m).length),veh:vehs.map(v=>alive(v).length),ship:sail?K.map(s=>sail.alive(s).length):[0,0],wet:K.map(s=>[...alive(men[s]),...alive(vehs[s])].filter(q=>isSea(q.x,q.y)).length),dry:sail?K.map(s=>sail.alive(s).filter(q=>!isSea(q.x+q.a.w*.45*-as*(coast?1:0),q.y)).length):[0,0],parts:parts.n,bits:bits.n,shots:shots.n+arcs.n,later:later.length,start:cnt,vstart:vehs.map(v=>v.length),stat:{...stat}}),
  // 試験用。兵の位置・速さ・足の進み
  units:()=>men.flatMap(M=>M.map(q=>[q.s,q.x,q.y,q.v,q.run,q.st,q.dead,q.doom]))}};
})(globalThis);
