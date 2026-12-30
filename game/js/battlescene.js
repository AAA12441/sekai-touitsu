// 戦闘のドット絵の舞台。battle.js から毎フレーム戦況を受け取って描くだけで、勝敗や損害には関わらない
// 座標は戦場の長さ(1が2点分)。x=舞台の左端から、y=上から。左が自軍で右を向く
(function(G){'use strict';const WU=G.WU,{Px,sprite,frames,thin,ramp,mix,rgb,hex,fbm,hash,seeded,bayer,clamp,smooth,tier,INK,FIRE,SMK}=WU.px;
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=l=>l[Math.random()*l.length|0],K=[0,1];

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
const SND={gun:()=>burst(rnd(.02,.04),rnd(1500,2600),420,.09),boom:k=>{burst(.13*k,rnd(700,1100),60,.45+k*.4);thump(.2*k)},cannon:()=>{burst(.12,2400,120,.4);thump(.16,.3)},jet:()=>burst(.12,500,2400,1,'bandpass'),splash:k=>burst(.05+k*.03,1500,260,.4+k*.15,'bandpass')};

/* ---- 地形ごとの色 ---- g:地面(暗→明) sky:空(上→地平線) mt:遠くの山 lf:草木 */
const LOOK={
 p:{g:['#4e4a2c','#6a6636','#878044','#a39a55'],sky:['#4a78a8','#7ea6c0','#c3d2c4','#ecdfb4'],mt:['#7f9590','#5f7a6c'],lf:'#66783a',uni:'#6b7340',arm:'#76804a'},
 f:{g:['#36402a','#4b5a30','#61713a','#7b8a48'],sky:['#5c7488','#869ba4','#b3c1bb','#d6dac6'],mt:['#728a88','#4c6a5e'],lf:'#3f6a40',uni:'#5d6a3c',arm:'#66733f'},
 m:{g:['#4d4746','#6a625c','#877d72','#a3988a'],sky:['#3c69a4','#6f9ac4','#aec9da','#e2e7dc'],mt:['#8496ac','#5b6a84'],lf:'#4c6c48',uni:'#726f52',arm:'#7a775a'},
 d:{g:['#94683c','#b98850','#d4a566','#e8c386'],sky:['#4f8cc0','#8ab6cc','#d6d8ba','#f6e2ac'],mt:['#d3aa78','#b5855a'],lf:'#7c8a48',uni:'#a48a56',arm:'#b0935a'},
 j:{g:['#2f4028','#43582c','#587236','#739044'],sky:['#4f8494','#86b0aa','#bcd2b4','#e6e6c0'],mt:['#6f988a','#3f6e58'],lf:'#3f7d3c',uni:'#55693a',arm:'#5e713c'},
 a:{g:['#8fa2ba','#b3c4d6','#d3dfea','#eef4f8'],sky:['#6785a8','#93aec6','#c3d3de','#e8ecec'],mt:['#a9bccf','#7f95b0'],lf:'#4c6e66',uni:'#c3c8c6',arm:'#b0b8ba'},
 c:{g:['#45414a','#5e5860','#776f70','#928884'],sky:['#4e5a74','#7d8090','#b39c94','#e2bd98'],mt:['#847f8e','#5e5a6c'],lf:'#66743c',uni:'#686c58',arm:'#747862'}};
let FX=null;const effects=()=>FX=FX||(()=>{const{dust,wisp}=WU.px,boom=n=>{const f=frames(n,6);return[...f,thin(f[5],.5)]},smk=frames('smoke',6);return{big:boom('big'),mid:boom('mid'),small:boom('small'),smoke:[...smk,thin(smk[5],.5)],dark:[0,1,2,3].map(i=>wisp('puff'+i)),pale:[6,7].map(s=>dust(6,s,['#8a7e7a','#b3a79d','#d8cebf'])),fire:frames('fire',4),mf:[frames('mfa',2),frames('mfb',2)],water:frames('water',6)}})();
// 画像の大きさ(戦場の長さ)
const wd=i=>i.width/(i.u||1),ht=i=>i.height/(i.u||1);

/* o:{t:地形,seed,sea:海からの攻撃か,navy:艦艇がいるか,atkL:左が攻め手か,col:[左,右]の国の色,kit:[左,右]の[[種類,世代,数],…],men:[左,右]の兵数,took:占領したか,nav:海の戦い(coast 沿岸戦・open 海上戦。攻め手が迎え撃つ側、守り手が船団。battlesea.js が海と船を描く),calm:動きを減らす設定か,still:画面を揺らさないか,lite:煙や破片を減らすか} */
WU.battleScene=(cv,o)=>{const nav=o.nav,open=nav==='open',coast=nav==='coast',fx0=effects(),L=LOOK[o.t],rs=seeded(o.seed*7919+13),dusk=o.seed%3===0&&o.t!=='a',dpr=G.devicePixelRatio||1,c=cv.getContext('2d');
 // 1点を端末の画素の整数倍にして、点の大きさをそろえる。長さ1を2点で描く
 const box=cv.getBoundingClientRect(),dot=Math.max(1,Math.round(box.width*dpr/368)),zoom=dot*2,VW=Math.ceil(box.width*dpr/zoom),SH=Math.ceil(box.height*dpr/zoom),SW=VW+150,HZ=Math.round(SH*.36);
 cv.style.imageRendering='pixelated';let vw=0,vh=0;const fit=()=>{const w=Math.ceil(cv.clientWidth*dpr/zoom),h=Math.ceil(cv.clientHeight*dpr/zoom);if(w&&h&&(w!==vw||h!==vh)){vw=w;vh=h;cv.width=w*2;cv.height=h*2;c.imageSmoothingEnabled=false}};
 const tone=h=>dusk?mix(h,'#d9683c',.2):h,shadeOf=h=>dusk?mix(tone(h),'#38204a',.16):h,gr=L.g.map(h=>shadeOf(o.t==='a'?h:mix(h,'#2a2230',.1))),leaf=ramp(shadeOf(L.lf)),sky=dusk?['#3b3a6a','#7c4f7c','#d47a5c','#f8c070']:L.sky,as=(o.atkL?-1:1)*(nav?-1:1);
 // 点の細かさで塗る層。f(p,w,h) の w・h は点の数
 const layer=(w,h,f)=>{const p=new Px(Math.round(w*2),Math.round(h*2));f(p,p.w,p.h);const i=p.img();i.u=2;return i},half=x=>Math.round(x*2)/2,D=(g,i,x,y)=>g.drawImage(i,half(x),half(y),wd(i),ht(i));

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
 // 弾の跡や焦げを地面に描き込む
 function scar(x,y,r){if(isSea(x,y))return;x|=0;y|=0;for(let j=-r;j<=r;j+=.5)for(let i=-r*2;i<=r*2;i+=.5){const d=Math.hypot(i/2,j)/r+(hash((x+i)*2,(y+j)*2)-.5)*.35;if(d>1||y+j<=HZ)continue;gc.fillStyle=d<.45?'#1c1820':d<.75?'#332b2e':j<0?mix(gr[0],INK,.3):gr[3];if(d<.75||bayer(i*2+80,j*2+80)<.6)gc.fillRect(x+i,y+j,.5,.5)}}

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
 const lv=K.map(s=>(o.kit[s].find(k=>k[0]==='inf')||[0,1])[1]),MAN=K.map(s=>WU.px.soldier(uni[s],o.col[s],lv[s]>=5));
 const total=Math.max(1,...o.men),onSea=s=>open||coast&&s===(o.atkL?1:0),cnt=o.men.map((m,s)=>m<=0||onSea(s)?0:Math.round(clamp(30*Math.pow(m/total,.6),8,30)));
 let fr=mid,over=false,winL=true,seen=false;const men=K.map(s=>Array.from({length:cnt[s]},(_,i)=>{const row=i%4,k=(i*.618+rs()*.06)%1,late=o.atkL===!s;return{s,m:1,y:LY(k),ox:row*17+rs()*13,x:mid-face(s)*(26+row*17+rs()*13+(late?26:4)),next:rs()*.7,tx:null,ph:rs()*6,sp:21+rs()*9,st:'stand',duck:0,fire:rs()*1.700,dead:0,h:0,style:rs()}}));
 const vehs=K.map(()=>[]),planes=K.map(()=>[]);
 K.forEach(s=>{const q=[];for(const[k,g,n]of o.kit[s])if(!onSea(s)&&['arm','art','at','aa'].includes(k)){const v=clamp(Math.round(Math.sqrt(n)*.16*(k==='arm'?1.500:1)),1,k==='arm'?3:2);for(let i=0;i<v;i++)q.push([k,g,i])}q.sort((a,b)=>a[2]-b[2]);const lanes=[.52,.2,.86,.36,.7,.04],made={};
  q.slice(0,6).forEach(([k,g],i)=>{const key=k+tier(g),a=made[key]=made[key]||WU.px.vehicle(k,g,arm[s],o.col[s]),ox=(k==='arm'?4:k==='at'?16:k==='aa'?34:40)+(i%2)*9;vehs[s].push({s,v:1,k,a,y:LY(lanes[i]),ox,x:mid-face(s)*(52+ox+(o.atkL===!s?30:0)),vx:0,cool:.4+rs()*2,rec:0,dead:0,fl:rs()*4})});
  for(const[k,g]of o.kit[s])if(k==='ftr'||k==='bmb'){const i=WU.px.plane(k,g,ramp(mix(shadeOf('#8390a0'),arm[s][3],.25)),o.col[s]);planes[s].push({s,k,i,sh:WU.px.flat(i,'#1a1620'),wait:.5+rs()*1.300+s*.9,t:-1})}});
 const boats=[],ships=[];if(o.sea){const flag=o.col[o.atkL?0:1],i=[sprite('land0',{flag}),sprite('land1',{flag})];for(let k=0;k<4;k++){const y=LY(.08+k*.29);boats.push({i,x:shoreX(y)+as*20,y,p:rs()*6,open:.6+rs()*1.2})}if(o.navy)ships.push({i:sprite('ship',{flag}),x:o.atkL?54:SW-54})}
 // 沿岸戦の陸の部隊の前線。岸のすぐ手前で止まり、海へは入らない。m:岸から離す長さ
 const lead=(s,y)=>coast?shoreX(y)+face(s)*13:fr,dry=(q,m)=>{if(!coast)return;const x=shoreX(q.y)-face(q.s)*m;q.x=q.s?Math.max(q.x,x):Math.min(q.x,x)};
 // 部隊が車両と重ならないように、兵の立つ奥行きをずらす
 for(const s of K)for(const q of men[s])for(const v of vehs[s])if(Math.abs(q.y-v.y+1)<4)q.y=v.y+(q.y<v.y?-6:5);

 /* 効果 */
 // 演出(battlefx.js)からの指図。見た目だけで、部隊の数や勝敗は変えない。sp:動く速さ off:前線より前へ出る長さ ghost:残像の濃さ glow:足もとの光[色,強さ] under・over:部隊の下と上に描くもの
 const act={sp:[1,1],off:[0,0],ghost:[0,0],glow:[null,null],under:null,over:null,hold:false,front:false},PMAX=o.lite?90:240;
 const parts=[],bits=[],shots=[],later=[];let sail=null,shake=0,clock=0,cam=null,camY=0,flagT=-1,shell=.5,wind=rs()<.5?5:-5;
 const anim=(f,x,y,z,sp,e={})=>{if(parts.length<PMAX)parts.push({f,x,y,z,sp,t:0,vx:0,vy:0,...e})},after=(t,f)=>later.push([t,f]);
 // k:大きさ0〜2
 function blast(x,y,k=1){y=clamp(y,HZ+4,SH+4);if(sail&&isSea(x,y))return sail.plume(x,y,k);shake=Math.max(shake,[1,2,4][k]);SND.boom([.35,.6,1][k]);const w=isSea(x,y);if(w)anim(fx0.water,x,y,y+1,11);anim([fx0.small,fx0.mid,fx0.big][k],x,y+2,y+2,10,{flip:Math.random()<.5});if(k&&!w)after(.45,()=>anim(fx0.smoke,x+rnd(-5,5),y+1,y+1,5,{flip:Math.random()<.5}));
  for(let i=0;i<[1,3,5][k];i++)after(.15+i*.06,()=>anim(pick(k?fx0.dark:fx0.pale),x+rnd(-7,7)*k,y-4-rnd(6)*k,y+1,rnd(4,6.500),{vy:rnd(-20,-9),vx:wind+rnd(-3,3)}));
  for(let i=0;i<[7,15,24][k]*(o.lite?.4:1);i++)bits.push({x,y,h:2,vx:rnd(-46,46)*(.6+k*.4),vy:rnd(-9,9),vh:rnd(30,85)*(.7+k*.3),c:w?pick(['#f3fbff','#bcdbe6']):i%4===0?pick(FIRE.slice(1,4)):pick([gr[0],gr[1],mix(gr[0],INK,.4)]),s:Math.random()<.3?2:1,t:0});scar(x,y,[3,5,8][k]);
  for(const s of K)for(const q of men[s])if(!q.dead&&Math.hypot(q.x-x,(q.y-y)*2)<14+k*8)q.duck=rnd(.4,1)}
 const alive=l=>l.filter(q=>!q.dead);
 function kill(q,quiet){q.dead=.001;q.dir=face(q.s);if(!quiet&&Math.random()<.4){blast(q.x+rnd(-6,6),q.y+rnd(-2,2),Math.random()<.5?0:1);q.vh=rnd(45,75);q.vx=-face(q.s)*rnd(8,34)}else{q.vh=0;q.vx=0;for(let i=0;i<3;i++)bits.push({x:q.x,y:q.y,h:12,vx:-face(q.s)*rnd(8,26),vy:0,vh:rnd(5,24),c:gr[3],s:1,t:0})}}
 function wreck(v){v.dead=.001;blast(v.x,v.y-3,2);after(.16,()=>blast(v.x+rnd(-12,12),v.y-8,1))}
 // 失った割合に合わせて倒す。早送りとスキップでは静かにまとめて減らす
 function losses(dt,st){[st.al,st.ar].forEach((pw,s)=>{const M=alive(men[s]),need=M.length-Math.max(st.mf[s]>0?1:0,Math.ceil(men[s].length*st.mf[s]));let n=over?need:need>0?Math.max(1,Math.ceil(need*dt*5)):0;while(n-->0&&M.length)kill(M.splice(Math.random()*M.length|0,1)[0],n>1);const V=alive(vehs[s]);if(V.length>Math.round(vehs[s].length*pw))wreck(V.sort((a,b)=>a.ox-b.ox)[0])});
  if(act.hold)return;shell-=dt;if(shell<=0&&!over){if(sail){shell=rnd(.35,.8);return sail.stray(Math.random()<.5?0:1)}const s=Math.random()<.5?0:1,big=o.kit[1-s].some(k=>k[0]==='art'||k[0]==='nav');shell=rnd(.3,.75)*(big?.8:1.700);blast(fr-face(s)*rnd(10,85),LY(rnd(-.02,1)),big&&Math.random()<.5?1:0)}}
 // 兵器がねらう相手。海の戦いでは船も入る
 const foes=s=>sail?[...alive(vehs[s]),...sail.alive(s)]:alive(vehs[s]);
 function stepMen(dt){for(const s of K){const f=face(s),foe=alive(men[1-s]),fv=foes(1-s),lose=over&&(winL?s===1:s===0),won=over&&!lose;for(const q of men[s]){
  if(q.dead){q.dead+=dt;if(q.vh||q.h>0){q.h+=q.vh*dt;q.vh-=170*dt;q.x+=q.vx*dt;if(q.h<=0){q.h=0;q.vh=0}}continue}
  q.next-=dt;q.duck=Math.max(0,q.duck-dt);if(act.sp[s]!==1){q.duck=0;q.next=0}if(q.next<=0||q.tx===null){q.next=rnd(.8,2.200);q.tx=lose?q.x-f*rnd(60,110):won?lead(s,q.y)+f*(34-q.ox*.8):lead(s,q.y)-f*(23+q.ox-act.off[s])+rnd(-4,4);q.style=Math.random()}
  const dx=q.tx-q.x;q.wet=isSea(q.x,q.y);
  if(Math.abs(dx)>3&&(!q.duck||lose)){const d=Math.sign(dx);q.x+=d*Math.min(Math.abs(dx),q.sp*act.sp[s]*(q.wet?.6:lose?1.300:1)*dt);q.ph+=dt*13;q.st='run';q.dir=d;q.fr=q.ph|0;if(!q.wet&&Math.random()<dt*.9)anim(pick(fx0.pale),q.x-d*3,q.y-1,q.y-1,13);dry(q,5)}
  else{q.dir=f;q.st=won?'cheer':q.duck||q.style<.25?'prone':q.style<.66?'kneel':'stand';q.fr=won?(clock*4+q.ph|0):0;q.fire-=dt;q.kick=Math.max(0,(q.kick||0)-dt);if(q.kick)q.fr=1;
   if(!over&&!q.duck&&q.fire<=0&&(foe.length||fv.length)){q.n=(q.n||0)+1;q.fire=q.n%3?.11:rnd(.6,2);q.kick=.06;const h={prone:4,kneel:12.5,stand:17.5}[q.st],e=foe.length?pick(foe):pick(fv),x=q.x+f*((q.st==='prone'?14:11.5)-(lv[s]>=5?2.5:0));anim(fx0.mf[0],x,q.y-h,q.y+1,26,{flip:f<0});if(q.n%2)shot(x,q.y-h,e.x,e.y-rnd(2,13),q.y);if(Math.random()<.35)SND.gun()}}}}}
 function shot(x,y,X,Y,z,big){const d=Math.hypot(X-x,Y-y)||1;if(shots.length<70)shots.push({x,y,dx:(X-x)/d,dy:(Y-y)/d,n:d,s:0,z,big,v:big?330:270})}
 function stepVeh(dt){for(const s of K){const f=face(s),lose=over&&(winL?s===1:s===0),won=over&&!lose;for(const v of vehs[s]){
  if(v.dead){v.dead+=dt;v.fl+=dt*9;v.sm=(v.sm||0)-dt;if(v.sm<=0){v.sm=.2;anim(pick(fx0.dark),v.x+rnd(-9,9),v.y-17,v.y+1,4.200,{vy:rnd(-26,-15),vx:wind+rnd(-2,2)})}continue}
  const tx=lose?v.x-f*90:won?lead(s,v.y)+f*(14-v.ox):lead(s,v.y)-f*(46+v.ox-act.off[s]),d=clamp((tx-v.x)/10,-1,1);v.vx+=((d*(v.k==='arm'?17:12)*act.sp[s])-v.vx)*Math.min(1,dt*(act.sp[s]>1?9:3));v.x+=v.vx*dt;dry(v,v.a.w*.5);if(Math.abs(v.vx)>4&&Math.random()<dt*7)anim(isSea(v.x,v.y)?fx0.water:pick(fx0.pale),v.x-Math.sign(v.vx)*24,v.y-1,v.y,isSea(v.x,v.y)?14:8,{vy:-5});
  v.rec=Math.max(0,v.rec-dt*3);v.cool-=dt;if(v.cool>0||over)continue;const E=foes(1-s),M=alive(men[1-s]),e=E.length&&Math.random()<.6?pick(E):M.length?pick(M):pick(E);if(!e)continue;v.cool=v.k==='aa'?rnd(.8,1.500):rnd(1.700,3);v.rec=1;const a=v.a,mx=v.x+f*a.i.mx,my=v.y+a.i.my;SND.cannon();shake=Math.max(shake,1);
  if(a.laser)shots.push({x:mx,y:my,dx:f*.7,dy:-.7,n:160,s:0,z:v.y+1,laser:1,v:520});else{if(!a.rocket)anim(fx0.mf[1],mx-f,my,v.y+2,18,{flip:f<0});for(let i=0;i<4;i++)anim(pick(fx0.pale),mx-(a.rocket?f*(20+i*5):-f*i*3),my+(a.rocket?i:0),v.y+2,9,{vy:-6,vx:(a.rocket?-f:f)*10});anim(pick(fx0.pale),v.x-f*8,v.y,v.y,8)}
  if(a.sky&&!a.laser)for(let i=0;i<(a.rocket?1:4);i++)after(i*.08,()=>shot(mx,my,mx+f*130,my-130,v.y+1,1));else if(e.ship&&(v.k==='art'||a.rocket))sail.lob(mx,my,e,v.k==='art'?'shell':'mis');else if(v.k==='art')after(.8,()=>blast(e.x+rnd(-9,9),e.y+rnd(-4,4),1));else if(!a.sky){const X=e.x+rnd(-8,8),Y=e.y-rnd(0,8);shot(mx,my,X,Y,v.y+1,1);after(Math.abs(X-mx)/330,()=>e.ship?sail.land(e,Math.random()<.4?1:0):blast(X,e.y+rnd(-2,3),Math.random()<.4?1:0))}}}}
 function stepAir(dt){for(const s of K)for(const a of planes[s]){const f=face(s);if(a.t<0){a.wait-=dt;if(a.wait<=0&&!over){a.t=0;a.x=s?SW+50:-50;a.h=rnd(8,HZ*.5);a.y=LY(rnd(.15,.8));a.n=0;SND.jet()}continue}a.t+=dt;a.x+=f*(a.k==='bmb'?120:185)*dt;const max=a.k==='bmb'?5:2;if(a.n<max&&(a.x-(fr+f*(a.n*17-4)))*f>0){const x=a.x+f*22,y=a.y+rnd(-7,7),h=y-a.h-24;a.n++;bits.push({x:a.x,y,h,vx:f*50,vy:0,vh:-10,c:INK,s:2,t:0,bomb:1,g:h/.22,hit:()=>blast(x+rnd(-4,4),y,a.k==='bmb'?2:1)})}if(a.x*f>(s?60:SW+60)*1&&(s?a.x<-60:a.x>SW+60)){a.t=-1;a.wait=rnd(.9,2.400)}}}

 /* 描画 */
 // 絵の基準点を(x,y)に合わせて描く
 const spr=(i,x,y,flip)=>{const w=wd(i),ax=i.ax??w/2,ay=i.ay??ht(i)/2;if(flip){c.save();c.translate(half(x+ax),half(y-ay));c.scale(-1,1);c.drawImage(i,0,0,w,ht(i));c.restore()}else D(c,i,x-ax,y-ay)};
 const shadow=(x,y,w)=>{c.fillStyle='rgba(18,14,28,.38)';x=Math.round(x);y=Math.round(y);c.fillRect(x-w,y-1,w*2,2);c.fillRect(x-w+2,y-2,w*2-4,4)};
 function drawMan(q){if(q.dead){const st=q.h>0||q.dead<.28?(q.dead<.14||q.h>9?MAN[q.s].fall[0]:MAN[q.s].fall[1]):MAN[q.s].dead[0];if(over||q.dead<9)spr(st,q.x,q.y+1-q.h,q.dir<0);return}const l=MAN[q.s][q.st],i=l[(q.fr||0)%l.length];if(q.wet){const x=half(q.x),y=half(q.y-6);c.save();c.beginPath();c.rect(x-24,y-30,48,30);c.clip();spr(i,x,q.y+3,q.dir<0);c.restore();c.fillStyle='#d6ecf2';c.fillRect(x-7+(clock*5+q.ph&1),y,13,1);return}const gl=act.glow[q.s],gh=act.ghost[q.s];if(gl&&gl[1]>.02){c.globalAlpha=Math.min(1,gl[1]);c.fillStyle=gl[0];const w=q.st==='prone'?13:8,b=clock*9+q.ph;c.fillRect(half(q.x-w),q.y-1,w*2,2);c.fillRect(half(q.x-w+2),q.y-2,w*2-4,4);for(let k=0;k<3;k++){const u=(b*.12+k/3+hash(q.y|0,k))%1;c.fillRect(half(q.x-6+hash(k,q.y|0)*12),half(q.y-u*24),1,2)}c.globalAlpha=1}else shadow(q.x-1,q.y,q.st==='prone'?14:6);
  if(gh>.02&&q.st==='run'){for(let k=o.lite?1:3;k>0;k--){c.globalAlpha=gh*(.5-k*.12);spr(i,q.x-q.dir*k*7,q.y+1,q.dir<0)}c.globalAlpha=1}spr(i,q.x,q.y+1,q.dir<0)}
 function drawVeh(v){const a=v.a,f=face(v.s),fl=f<0,sea=isSea(v.x,v.y);if(!sea)shadow(v.x-f*4,v.y,a.w*.4);
  if(v.dead){spr(a.d,v.x,v.y+2,fl);const F=fx0.fire,y=v.y-a.h*.42;for(const[k,x,h]of[[0,-13,0],[1,9,2],[2,-2,5]])spr(F[(v.fl+k*1.3|0)%4],v.x+x,y-h,k===1);return}
  // 走ると細かく揺れ、撃つと後ろへ下がる
  const j=Math.abs(v.vx)>4&&(clock*9|0)%3===0?.5:0,k=v.rec*v.rec*3;if(act.ghost[v.s]>.02&&Math.abs(v.vx)>20){for(let n=o.lite?1:2;n>0;n--){c.globalAlpha=act.ghost[v.s]*(.45-n*.14);spr(a.i,v.x-f*n*12,v.y+1+j,fl)}c.globalAlpha=1}spr(a.i,v.x-f*k,v.y+1+j,fl)}
 function sea(){c.save();c.beginPath();for(let y=HZ;y<SH;y+=1){const w=shoreX(y)+Math.sin(clock*1.400+y*.05)*2.500;as<0?c.rect(0,y,Math.round(w),1):c.rect(Math.round(w),y,SW,1)}c.clip();const d=shadeOf('#2f6478'),m=shadeOf('#3f7d90'),l='#8cc3cf';c.fillStyle=d;c.fillRect(0,HZ,SW,SH);const T=clock*4|0;for(let y=HZ;y<SH;y+=3){const n=1+(y-HZ)/40;for(let x=(y*37%23)-20;x<SW;x+=19){const h=hash(x,y),X=x+Math.round(Math.sin(clock+h*6)*3);c.fillStyle=h>.8&&(T+(h*20|0))%5<3?l:m;c.fillRect(X,y,3+h*7*n|0,1)}}c.restore();
  for(let y=HZ;y<SH;y++){const w=shoreX(y)+Math.sin(clock*1.400+y*.05)*2.500;c.fillStyle='#eef8f8';c.fillRect(Math.round(w)-(as<0?2:0),y,2+(hash(y,T>>1)*2|0),1);if(hash(y>>1,T>>2)>.4){c.fillStyle='#b9dde2';c.fillRect(Math.round(w)+as*(6+hash(y>>2,3)*4|0),y,3,1)}}}
 if(nav){sail=WU.seaScene({o,c,SW,SH,HZ,VW,LY,fx0,anim,after,bits,SND,spr,shadeOf,shoreX,isSea,rs,sky,dusk,blast,shot,sun:o.t==='f'||o.t==='a'?null:dusk?[VW*.68]:[VW*.76],fr:()=>fr,wind:()=>wind,shake:n=>{shake=Math.max(shake,n)},targets:s=>[...alive(men[s]),...foes(s)]});const p=new Px(SW*2,SH*2);sail.paint(p);gc.drawImage(p.img(),0,0,SW,SH)}
 const flakes=o.t==='a'?Array.from({length:90},()=>[rnd(VW),rnd(SH),rnd(.5,1.500)]):null;
 function frame(st){const dt=Math.min(.1,st.dt*(st.over?Math.min(st.sp,1.500):st.sp));over=st.over;winL=st.winL;fit();clock+=dt;fr+=(mid+clamp((st.fr-.5)*150,-46,46)-fr)*Math.min(1,dt*1.500);
  if(over&&!seen){seen=true;if(o.took)flagT=0}if(flagT>=0)flagT+=dt;
  losses(dt,st);for(let i=later.length-1;i>=0;i--)if((later[i][0]-=dt)<=0)later.splice(i,1)[0][1]();stepMen(dt);stepVeh(dt);stepAir(dt);if(sail)sail.step(dt,st,over,winL,clock);
  // カメラは自軍の側から始まり、前線へ移って追いかける
  const go=o.calm||over||act.front?1:smooth(.02,.3,st.p),tx=clamp((coast?mid+as*12+(fr-mid)*.2:fr)-vw/2+(o.calm?0:Math.sin(clock*.5)*9)-(1-go)*62,0,SW-vw),ty=(SH-vh)*.62;cam=cam===null?tx:cam+(tx-cam)*(act.front?1-Math.exp(-st.dt*st.sp*9):Math.min(1,dt*3));camY+=(ty-camY)*Math.min(1,st.dt*6);if(vh>=SH-1)camY=0;
  const q=o.calm||o.still?0:Math.round(shake),cx=half(cam),cy=half(camY),jx=q?Math.round(rnd(-q,q)):0,jy=q?Math.round(rnd(-q,q)*.7):0;shake=Math.max(0,shake-st.dt*14);
  c.setTransform(2,0,0,2,0,0);c.globalAlpha=1;c.fillStyle=gr[0];c.fillRect(0,0,vw,vh);c.translate(0,-cy);c.drawImage(back,0,0,vw,ht(back));D(c,clouds,-cam*.12-(clock*1.500)%30,0);D(c,far,-cam*.25,jy>>1);
  // 地平線の煙
  c.save();c.translate(half(-cam*.5),0);for(const[x,s]of open?[]:coast?[[mid*.75+mid*.25-as*SW*.17,1]]:[[SW*.2,1],[SW*.62,0],[SW*.85,2]])for(let i=0;i<9;i++){const t=(clock*.16+i/9)%1,im=fx0.dark[(i+s)%4][Math.min(6,1+t*6|0)];spr(im,x+wind*t*5+Math.sin(i*2.200)*3,HZ-6-t*HZ*.62,i%2)}
  D(c,near,0,0);c.restore();c.translate(-cx+jx,jy);D(c,ground,0,0);if(jy>0)c.drawImage(ground,0,HZ*2,SW*2,6,0,HZ-jy,SW,3);
  if(o.sea){sea();for(const s of ships)spr(s.i,s.x,HZ+7+Math.sin(clock)*1.200,as>0)}
  if(sail){sail.water(clock,cam,cx,vw);sail.flat()}
  if(act.under)act.under(c);
  const all=[];if(sail)sail.put(all,clock,cx,vw);for(const p of props)all.push([p.y,()=>{shadow(p.x,p.y,wd(p.i)*.36|0);spr(p.i,p.x,p.y+1,p.flip)}]);for(const b of boats)all.push([b.y,()=>spr(b.i[clock>b.open?1:0],b.x,b.y+4+Math.sin(clock*1.600+b.p)*1.200,as>0)]);
  for(const s of K){for(const m of men[s])if(m.x>cx-30&&m.x<cx+vw+30)all.push([m.dead&&!m.h?m.y-3:m.y,()=>drawMan(m)]);for(const v of vehs[s])all.push([v.y,()=>drawVeh(v)])}
  if(flagT>=0){const s=winL?0:1,x=Math.round(fr-face(s)*16),y=Math.round(LY(.45)),h=Math.min(34,8+flagT*26)|0;all.push([y,()=>{shadow(x+1,y,4);c.fillStyle='#3a2f2c';c.fillRect(x,y-38,2,38);c.fillStyle='#d8cbb0';c.fillRect(x,y-39,2,2);for(let i=0;i<22;i++){const w=Math.round(Math.sin(i*.42-clock*7)*1.700*(i/14));c.fillStyle=Math.cos(i*.42-clock*7)>.2?mix(o.col[s],'#ffffff',.18):o.col[s];c.fillRect(x+2+i,y-h-3+w,1,14)}c.fillStyle='#fff6e0';for(let i=6;i<15;i++){const w=Math.round(Math.sin(i*.42-clock*7)*1.700*(i/14)),r=Math.round(Math.sqrt(Math.max(0,20-(i-10)**2)));c.fillRect(x+2+i,y-h+4+w-r,1,r*2)}}])}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.t+=dt*p.sp;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.t>=p.f.length){parts.splice(i,1);continue}const im=p.f[p.t|0];all.push([p.z,()=>spr(im,p.x,p.y,p.flip)])}
  for(let i=shots.length-1;i>=0;i--){const b=shots[i];b.s+=b.v*dt;if(b.s>b.n+8){shots.splice(i,1);continue}all.push([b.z,()=>{const n=b.laser?60:b.big?9:6;for(let k=0;k<n;k++){const d=b.s-k;if(d<0||d>b.n)continue;c.fillStyle=b.laser?(k%3?'#6fe0f8':'#e6fbff'):k<2?'#fffbe0':b.big?'#ffb13c':'#ffd45e';c.fillRect(half(b.x+b.dx*d),half(b.y+b.dy*d),b.big?2:1,b.big||b.laser?2:1)}}])}
  for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vh-=(b.g||190)*dt;b.h+=b.vh*dt;if(b.h<=0||b.t>3){bits.splice(i,1);b.hit&&b.hit();continue}all.push([b.y+1,()=>{c.fillStyle=b.c;c.fillRect(half(b.x),half(b.y-b.h),b.s,b.bomb?4:b.s)}])}
  // 航空機の影は地面に、機体は一番上に描く
  for(const s of K)for(const a of planes[s])if(a.t>=0){c.globalAlpha=.3;c.drawImage(a.sh,Math.round(a.x-24),Math.round(a.y),48,7);c.globalAlpha=1}
  all.sort((a,b)=>a[0]-b[0]);for(const a of all)a[1]();for(const s of K)for(const a of planes[s])if(a.t>=0)spr(a.i,a.x,a.h+13+Math.sin(a.t*4)*1.500,s===1);
  if(act.over)act.over(c);
  c.setTransform(2,0,0,2,0,0);if(!nav)D(c,front0,-cam*1.350+jx,vh-16);
  if(flakes){c.fillStyle='#ffffff';for(const f of flakes){f[1]+=dt*26*f[2];f[0]+=dt*wind*3*f[2];if(f[1]>vh)f[1]=-2;const x=((f[0]-cam*f[2]*.5)%vw+vw)%vw;c.fillRect(x|0,f[1]|0,f[2]>1.200?2:1,f[2]>1.200?2:1)}}}
 // 演出から使う道具。at:その側の生きている部隊の真ん中 spots:狙う場所(部隊のいる所)をn個 toS:戦場の座標を、画面の点の座標へ
 const units=s=>[...alive(men[s]),...foes(s)],seen1=q=>cam===null||q.x>cam-4&&q.x<cam+vw+4;
 const fx={canvas:cv,act,HZ,SW,SH,o,at(s){const L=units(s),V=L.filter(seen1),M=V.length?V:L,k=M.length||1;return M.length?{x:clamp(M.reduce((a,q)=>a+q.x,0)/k,(cam||0)+16,(cam||0)+vw-16),y:M.reduce((a,q)=>a+q.y,0)/k,n:L.length}:{x:clamp(fr-face(s)*50,(cam||0)+16,(cam||0)+vw-16),y:LY(.5),n:0}},
  spots(s,n,r=Math.random){const L=units(s).filter(q=>seen1(q)).sort((a,b)=>a.y-b.y),O=[];for(let i=0;i<n;i++){const q=L.length?L[Math.min(L.length-1,Math.floor((i+r()*.8)/n*L.length))]:{x:fr-face(s)*(30+r()*40),y:LY((i+.5)/n)};O.push({x:clamp(q.x,(cam||0)+10,(cam||0)+vw-10),y:q.y})}return O},
  toS:(x,y)=>[(x-(cam||0))*2,(y-camY)*2],view:()=>({cam:cam||0,camY,vw,vh,w:cv.width,h:cv.height}),fr:()=>fr,face,LY,blast,isSea,shake(n){shake=Math.max(shake,n)},dust(x,y,n=1){for(let i=0;i<n;i++)anim(pick(fx0.pale),x+rnd(-5,5),y-1,y+1,rnd(7,12),{vx:rnd(-14,14),vy:rnd(-9,-2)})},smoke(x,y){anim(pick(fx0.dark),x+rnd(-6,6),y-6,y+1,rnd(3.2,4.6),{vy:rnd(-20,-10),vx:wind})},
  // 押し込む。生きている部隊を、向いている方と逆へずらす
  push(s,d){for(const q of units(s)){q.x-=face(s)*d*(.6+hash(q.y|0,3)*.6);q.next=rnd(.3,.8);if(!q.v)q.tx=q.x}},duck(s){for(const q of alive(men[s]))q.duck=rnd(.3,.8)},
  recoil(s){for(const v of alive(vehs[s]))v.rec=1},shot,reset(){act.sp=[1,1];act.off=[0,0];act.ghost=[0,0];act.glow=[null,null];act.under=act.over=null;act.hold=false}};
 return{frame,fx,info:()=>({z:zoom,VW,SH,men:men.map(m=>alive(m).length),veh:vehs.map(v=>alive(v).length),ship:sail?K.map(s=>sail.alive(s).length):[0,0],wet:K.map(s=>[...alive(men[s]),...alive(vehs[s])].filter(q=>isSea(q.x,q.y)).length),dry:sail?K.map(s=>sail.alive(s).filter(q=>!isSea(q.x+q.a.w*.45*-as*(coast?1:0),q.y)).length):[0,0],parts:parts.length})}};
})(globalThis);
