// 音を計算で作る。楽譜(score.js)を受け取り、波形を返すだけ。音のファイルは使わない
// 中身は別のスレッド(Worker)でも動かすので、この関数の外のものは参照しない
(function(G){'use strict';const WU=G.WU=G.WU||{};
WU.synth=function(){'use strict';
 const SR=32000,TAU=Math.PI*2,hz=n=>440*Math.pow(2,(n-69)/12),clamp=(x,a,b)=>x<a?a:x>b?b:x;
 // 音だけに使うくじ。ゲームのくじ(engine.js)とは別で、曲ごとに同じ種から始めるので、いつ作っても同じ音になる
 let sd=1;const rnd=()=>(sd=Math.imul(sd,1664525)+1013904223|0,(sd>>>0)/4294967296),nz=()=>rnd()*2-1;

 /* ---- 持続音 ---- 倍音の表(波形1周期)を、暗い音と明るい音の2枚作り、強さと時間で混ぜる
    表には音域より上の倍音を入れないので、折り返しの雑音が出ない */
 const TN=2048,SIN=new Float32Array(TN);for(let i=0;i<TN;i++)SIN[i]=Math.sin(TAU*i/TN);
 const bump=(f,c,w)=>{const x=Math.log2(f/c)/w;return Math.exp(-x*x/2)},lp=(f,c,k=2)=>1/(1+Math.pow(f/c,k));
 // 楽器ごとの倍音の強さ。f:倍音の高さ(Hz) h:何番目か b:0暗い 1明るい f0:基音。体の響き(フォルマント)は f で決める
 const SPEC={
  str:(f,h,b)=>Math.pow(h,b?-.9:-1.2)*lp(f,b?4600:1700)*(1+.7*bump(f,280,.35)+.5*bump(f,520,.3)+.55*bump(f,1150,.4)-.3*bump(f,1900,.3)+(b?.5*bump(f,3000,.35):0)),
  vlc:(f,h,b)=>Math.pow(h,b?-.85:-1.05)*lp(f,b?2600:1000)*(1+.8*bump(f,200,.4)+.8*bump(f,420,.35)+.5*bump(f,900,.4)),
  hrn:(f,h,b)=>Math.pow(h,b?-.55:-.9)*lp(f,b?1900:760,b?2.6:3.2)*(1+.9*bump(f,420,.5)),
  brs:(f,h,b)=>Math.pow(h,b?-.25:-.7)*lp(f,b?3600:1300,b?2.4:3)*(1+.7*bump(f,650,.5)+(b?.8*bump(f,1500,.5):0)),
  tbn:(f,h,b)=>Math.pow(h,b?-.3:-.7)*lp(f,b?2200:700,b?2.6:3)*(1+.8*bump(f,480,.5)),
  cho:(f,h,b)=>Math.pow(h,-1.1)*(.12+1.6*bump(f,720,.22)+.95*bump(f,1150,.18)+(b?.4:.14)*bump(f,2750,.16)+.8*bump(f,260,.5)),
  oo:(f,h,b)=>Math.pow(h,-1.1)*(.05+1.7*bump(f,360,.3)+.4*bump(f,800,.2)+(b?.12:.03)*bump(f,2500,.2)),
  flu:(f,h,b)=>[0,1,b?.42:.2,b?.2:.07,b?.09:.03,b?.05:.01,.015][h]||0,
  cla:(f,h,b)=>h>15?0:(h%2?Math.pow(h,b?-1:-1.5):(b?.16:.05)/h)*lp(f,b?3800:1800),
  eng:(f,h,b)=>Math.pow(h,-.55)*(.22+1.3*bump(f,950,.35)+(b?.8:.45)*bump(f,2300,.3))*lp(f,b?4200:2600,3),
  drn:(f,h,b)=>Math.pow(h,b?-1.1:-1.9)*lp(f,b?1500:420,3)};
 const tabs=new Map();
 function table(k,n,b){const id=k+n+(b?'b':'a');let T=tabs.get(id);if(T)return T;T=new Float32Array(TN+1);const f0=hz(n),H=Math.min(90,Math.max(1,14500/f0|0)),buzz=k==='hrn'||k==='brs'||k==='tbn';let e=0,ps=7+n*31;
  for(let h=1;h<=H;h++){const a=SPEC[k](h*f0,h,b);if(!(a>1e-4))continue;e+=a*a;ps=Math.imul(ps,1664525)+1013904223|0;const p=buzz?h*h*9&TN-1:(ps>>>8)&TN-1;for(let i=0,j=p;i<TN;i++,j=j+h&TN-1)T[i]+=a*SIN[j]}
  const g=(b?.3:.27)/Math.sqrt(e/2||1);for(let i=0;i<TN;i++)T[i]*=g;T[TN]=T[0];tabs.set(id,T);return T}
 /* o:{k:表,m:奏者の数,det:音程のばらつき(セント),w:左右の広がり,a:立ち上がり,r:余韻,b0・b1:明るさ(下地・強さで増える分),ba:明るさが追いつく秒,
      vr・vd:ビブラートの速さと深さ,vt:かかり始め,sw:長い音のふくらみ,dk:[弱まる速さ,残る大きさ],tr:弓の細かい往復(回/秒),ns:[雑音の強さ,高さの倍率]} */
 function tone(n,d,v,o){const f=hz(n+(rnd()-.5)*.05),rel=o.r*(.92+.16*rnd()),L=(d+rel)*SR|0,l=new Float32Array(L),r=new Float32Array(L),A=table(o.k,Math.round(n),0),B=table(o.k,Math.round(n),1),m=o.m,K=32;
  const at=Math.min(o.a*(.88+.24*rnd()),d*.6),up=(o.dk?1:.86),bs=clamp(o.b0+o.b1*v/.4,0,1),g0=v/Math.sqrt(m),V=[];
  for(let i=0;i<m;i++){const x=m>1?i/(m-1)*2-1:0,q=x*o.w*(i%2?1:-1)*.5+.5;V.push({p:rnd()*TN,i:f*Math.pow(2,(x*o.det+nz()*1.5)/1200)*TN/SR,l:Math.cos(q*Math.PI/2)*1.414,r:Math.sin(q*Math.PI/2)*1.414,vr:o.vr*(.93+.14*rnd()),vp:rnd()*TAU,dr:rnd()*TAU,t:rnd()*.012*(m>1),tp:rnd()*3})}
  const env=t=>{if(t<=0)return 0;let e=t<at?t/at:1;e=e*e*(3-2*e);if(o.dk)e*=o.dk[1]+(1-o.dk[1])*Math.exp(-Math.max(0,t-at)*o.dk[0]);else if(d>.9)e*=up+(1-up)*Math.sin(Math.PI*clamp((t-at*.5)/d,0,1))*(1+(o.sw||0));if(t>d){const x=clamp((t-d)/rel,0,1);e*=(1-x)*(1-x)*(1+x)}return e};
  for(const q of V){let p=q.p;const vt=o.vt||.3;let e0=env(-q.t);for(let s=0;s<L;s+=K){const t=s/SR,E=Math.min(L,s+K),t1=E/SR-q.t;let e1=env(t1);if(o.tr)e1*=.5+.5*Math.abs(Math.sin(Math.PI*(t1*o.tr*(1+.06*Math.sin(q.dr))+q.tp)));
    const vb=Math.sin(TAU*q.vr*t+q.vp)*clamp((t-vt)*2.2,0,1),inc=q.i*(1+vb*o.vd+.0009*Math.sin(TAU*.31*t+q.dr)),am=1+vb*(o.am||.04),b=clamp(bs*(o.ba?clamp(t/o.ba,.25,1):1)*(o.dk?.35+.65*Math.exp(-t*o.dk[0]*.8):1)*(.6+.4*e1)+(o.lf?.35*Math.sin(TAU*o.lf*t+q.dr):0),0,1),gl=g0*q.l,gr=g0*q.r,a=1-b,de=(e1-e0)/(E-s);let e=e0*am;const dd=de*am;
    for(let k=s;k<E;k++){const j=p|0,z=p-j,x=(a*(A[j]+z*(A[j+1]-A[j]))+b*(B[j]+z*(B[j+1]-B[j])))*e;l[k]+=x*gl;r[k]+=x*gr;e+=dd;p+=inc;if(p>=TN)p-=TN}e0=e1}}
  // 弓や息の音。音の頭で強く、あとは薄く残す
  if(o.ns){const[a0,c]=o.ns,w=2*Math.sin(Math.PI*Math.min(SR*.15,clamp(f*c,900,4800))/SR);let lo=0,bd=0;for(let s=0;s<L;s+=K){const t=s/SR,E=Math.min(L,s+K),e=env(t+.02)*a0*v*(.35+.65*Math.exp(-t*9));for(let k=s;k<E;k++){const h=nz()-lo-.9*bd;bd+=w*h;lo+=w*bd;const x=bd*e;l[k]+=x;r[k]+=x*.8}}}
  return[l,r]}

 /* ---- 打つ音・はじく音 ---- 倍音ごとに弱まり方を変えて足す。P:[高さの比,強さ,弱まる秒,左右-1〜1] */
 function parts(n,L0,v,P,o={}){const L=L0*SR|0,l=new Float32Array(L),st=o.st,r=st?new Float32Array(L):l,f=hz(n);
  for(const[rt,amp,dec,sd=0]of P){const w=f*rt;if(w>SR*.44)continue;const q=Math.exp(-1/(dec*SR)),M=Math.min(L,dec*SR*8|0),gl=st?Math.min(1,1-sd):1,gr=Math.min(1,1+sd);
   if(o.drop){let a=amp*v,p=0,dr=o.drop;const k1=Math.exp(-1/(o.dt*SR));for(let k=0;k<M;k++){p+=TAU*w*(1+dr)/SR;dr*=k1;l[k]+=Math.sin(p)*a;a*=q}}
   else{const cr=Math.cos(TAU*w/SR)*q,ci=Math.sin(TAU*w/SR)*q;let x=amp*v,y=0;if(o.ph){const z=rnd()*TAU;y=x*Math.sin(z);x*=Math.cos(z)}for(let k=0;k<M;k++){l[k]+=y*gl;if(st)r[k]+=y*gr;const z=x*cr-y*ci;y=x*ci+y*cr;x=z}}}
  const at=(o.a||.0015)*SR,rl=Math.min(L*.3,.06*SR);for(const x of st?[l,r]:[l]){for(let k=0;k<at&&k<L;k++)x[k]*=k/at;for(let k=Math.max(0,L-rl|0);k<L;k++)x[k]*=(L-k)/rl}return[l,r]}
 // 雑音を帯域フィルターに通す。f0からf1へ動かせる
 function noise(L0,v,f0,f1,q,dec,o={}){const L=L0*SR|0,out=new Float32Array(L);let lo=0,bd=0,w=0;for(let k=0;k<L;k++){if(!(k&31))w=2*Math.sin(Math.PI*Math.min(SR*.16,f0*Math.pow(f1/f0,k/L))/SR);const x=nz(),h=x-lo-q*bd;bd+=w*h;lo+=w*bd;const e=o.a?Math.min(1,k/(o.a*SR)):Math.min(1,k/24);out[k]=(o.hp?h:o.lp?lo:bd)*v*e*e*Math.exp(-Math.max(0,k/SR-(o.a||0))/dec)*Math.min(1,(L-k)/300)}return[out,out]}
 // 重ねる。左右が同じ音は、違う音が来たときに分ける
 const add=(a,b,at=0,g=1)=>{const s=at*SR|0,n=Math.max(a[0].length,b[0].length+s),mono=a[0]===a[1]&&b[0]===b[1],f=(x,y)=>{const c=new Float32Array(n);c.set(x);for(let k=0;k<y.length;k++)c[k+s]+=y[k]*g;return c},l=f(a[0],b[0]);return[l,mono?l:f(a[1],b[1])]};
 const pluck=(n,k,br,N=10)=>Array.from({length:N},(_,i)=>[(i+1)*(1+.0003*i*i),Math.pow(br,i)*(i%3===2?.7:1),k/(1+i*.75)]);
 // ピアノ。1音に2本の弦をわずかにずらして張り、早く弱まる音と長く残る音に分ける。強く弾くほど高い倍音が増える
 function piano(n,v){const f=hz(n),B=.00022*Math.pow(2,(n-48)/14),T=5.2*Math.pow(2,(48-n)/20),br=.5+.24*clamp(v/.45,0,1),P=[],N=Math.min(18,12000/f|0),pan=clamp((n-62)/60,-.35,.35);
  for(let h=1;h<=N;h++){const rt=h*Math.sqrt(1+B*h*h),a=Math.pow(br,h-1)*(.25+Math.abs(Math.sin(Math.PI*h*.127)))*(n<50&&h===1?.7:1),t=T/(1+.42*(h-1));P.push([rt,a*.72,t*.28,pan-.25],[rt*(1+.00035*(h%2?1:-1)),a*.36,t,pan+.3])}
  return add(parts(n,Math.min(5,T*1.25+.4),v*.62,P,{st:1,a:.0025}),noise(.05,v*.3,900,300,.8,.012,{lp:1}))}
 // シンバル。倍音が整数にならない音をたくさん重ね、高い音ほど早く消す
 const CYM=Array.from({length:34},(_,i)=>[330*Math.pow(1.107,i)*(1+.05*Math.sin(i*7.3)),1]);
 const cymbal=(v,L,k)=>{const P=CYM.map(([f],i)=>[f/hz(69),.045*Math.min(1,.35+i*.05),k*(1.25-.028*i),(i%3-1)*.7]);const a=parts(69,L,v,P,{st:1,ph:1,a:.004}),b=noise(L,v*.34,6200,4300,1,k*.45,{hp:1}),c=noise(L,v*.5,2600,1500,.8,k*.16);return add(add(a,b),c)};

 const I={
  // 弦:伴奏(str)、歌う旋律(vln)、低弦(low)、短く刻む(sta)、細かく震わせる(trm)
  str:(n,d,v)=>tone(n,d,v*1.15,{k:'str',m:5,det:9,w:.9,a:.24,r:.6,b0:.12,b1:.28,vr:5.1,vd:.0026,vt:.35,sw:.05}),
  vln:(n,d,v)=>tone(n,d,v*1.1,{k:'str',m:5,det:7,w:.6,a:.1,r:.34,b0:.28,b1:.34,vr:5.6,vd:.0048,vt:.16,am:.06,sw:.12,ns:[.07,3]}),
  low:(n,d,v)=>tone(n,d,v*1.1,{k:'vlc',m:3,det:5,w:.35,a:.09,r:.34,b0:.22,b1:.3,vr:4.7,vd:.0018,vt:.3,ns:[.05,8]}),
  sta:(n,d,v)=>tone(n,Math.min(d,.1),v*1.9,{k:n<52?'vlc':'str',m:3,det:7,w:.6,a:.012,r:.2,b0:.4,b1:.5,vr:5,vd:0,dk:[11,.12],ns:[.3,3]}),
  trm:(n,d,v)=>tone(n,d,v*1.2,{k:'str',m:4,det:11,w:.9,a:.3,r:.5,b0:.1,b1:.4,vr:5,vd:.001,tr:12.5}),
  // 金管:ホルン(hrn)、トランペットとトロンボーン(brs)、低くやわらかいトロンボーンとチューバ(tbn)
  hrn:(n,d,v)=>tone(n,d,v*1.1,{k:'hrn',m:3,det:4,w:.35,a:.075,r:.3,b0:.1,b1:.5,ba:.16,vr:4.8,vd:.0014,vt:.5,sw:.08}),
  brs:(n,d,v)=>tone(n,d,v*1.05,{k:'brs',m:3,det:5,w:.5,a:.034,r:.2,b0:.12,b1:.55,ba:.07,vr:5.2,vd:.0018,vt:.45,sw:.05,ns:[.05,4]}),
  tbn:(n,d,v)=>tone(n,d,v*1.1,{k:'tbn',m:3,det:4,w:.4,a:.07,r:.32,b0:.08,b1:.5,ba:.2,vr:4.6,vd:.001,vt:.6,sw:.12}),
  // 合唱は口の形にあたる帯域を強める。「ア」(cho)と「ウ」(oo)
  cho:(n,d,v)=>tone(n,d,v*.9,{k:'cho',m:6,det:15,w:1,a:.32,r:.7,b0:.3,b1:.4,vr:5.1,vd:.005,vt:.2,am:.05,sw:.08}),
  oo:(n,d,v)=>tone(n,d,v*1.2,{k:'oo',m:5,det:13,w:1,a:.5,r:.9,b0:.2,b1:.2,vr:4.8,vd:.0045,vt:.2,am:.05}),
  // 木管:フルート、クラリネット、イングリッシュホルン
  flu:(n,d,v)=>tone(n,d,v*.95,{k:'flu',m:1,det:0,w:0,a:.07,r:.18,b0:.2,b1:.4,vr:5.2,vd:.0038,vt:.25,am:.1,sw:.1,ns:[.12,2]}),
  cla:(n,d,v)=>tone(n,d,v*.95,{k:'cla',m:1,det:0,w:0,a:.06,r:.16,b0:.1,b1:.5,vr:4.8,vd:.0009,vt:.5,sw:.14,ns:[.03,3]}),
  eng:(n,d,v)=>tone(n,d,v*.85,{k:'eng',m:1,det:0,w:0,a:.06,r:.18,b0:.15,b1:.5,vr:5.3,vd:.003,vt:.28,am:.08,sw:.14,ns:[.04,3]}),
  // 控えめな電子音:ゆっくり揺れる低い持続音(drn)と、やわらかい拍(pls)
  drn:(n,d,v)=>tone(n,d,v*1.2,{k:'drn',m:4,det:8,w:1,a:1.2,r:1.6,b0:.3,b1:.2,vr:.2,vd:.0006,lf:.11}),
  pls:(n,d,v)=>parts(n,.34,v*1.7,[[1,1,.075,-.2],[2,.32,.04,.2],[3.01,.1,.02]],{st:1,a:.006}),
  pno:(n,d,v)=>piano(n,v),
  hrp:(n,d,v)=>parts(n,2.4,v*.6,pluck(n,1.5*Math.pow(2,(60-n)/30),.46),{a:.002}),
  piz:(n,d,v)=>add(parts(n,.75,v*.95,pluck(n,.26*Math.pow(2,(60-n)/28),.5,8),{a:.003}),noise(.03,v*.25,1100,500,.8,.007)),
  mar:(n,d,v)=>add(parts(n,.9,v*.9,[[1,1,.3],[3.98,.2,.08],[9.9,.04,.02]],{a:.002}),noise(.02,v*.14,1700,900,.8,.006)),
  bel:(n,d,v)=>parts(n,3,v*.5,[[1,1,1,-.2],[2.002,.3,.7,.3],[2.76,.26,.4,.4],[5.4,.09,.18,-.4]],{st:1,a:.002}),
  tim:(n,d,v)=>add(parts(n,2.6,v*1.05,[[1,1,.8,-.1],[1.504,.62,.62,.2],[1.99,.4,.45,-.2],[2.44,.24,.3,.2],[2.9,.14,.2]],{st:1,a:.0025}),noise(.14,v*.6,420,150,.7,.035,{lp:1})),
  tai:(n,d,v)=>add(add(parts(n,1.5,v*1,[[1,.85,.3],[1.59,.5,.18],[2.14,.32,.11],[3.1,.16,.06]],{drop:.6,dt:.04}),noise(.2,v*1.1,900,220,.7,.05,{lp:1})),noise(.03,v*.35,1900,900,.8,.008)),
  // 遠くで鳴る大太鼓。頭をこもらせる
  gcs:(n,d,v)=>add(parts(n,2.2,v*1.1,[[1,1,.55],[1.42,.5,.4],[2.1,.3,.24],[2.9,.14,.14]],{drop:.22,dt:.07,a:.008}),noise(.4,v*.5,260,110,.8,.12,{lp:1})),
  // 小太鼓:皮の音、張った針金のざらつき、ばちの当たり
  sna:(n,d,v)=>add(add(noise(.3,v*2.3,3300,2300,1.1,.07),noise(.2,v*.9,5200,4200,1,.045,{hp:1})),parts(57,.22,v*1.3,[[.84,1,.06],[1.5,.55,.04],[2.33,.25,.025]],{drop:.12,dt:.02})),
  hat:(n,d,v)=>noise(.08,v*.45,5200,4600,.9,.02,{hp:1,a:.004}),
  cym:(n,d,v)=>cymbal(v,3.8,1.15),
  swl:(n,d,v)=>{const a=noise(d+.9,v*.5,1500,5200,.9,.3,{a:d}),b=cymbal(v*.8,d+.9,3),e=d*SR;for(const x of b[0]===b[1]?[b[0]]:b)for(let k=0;k<x.length;k++){const z=k<e?k/e:Math.exp(-(k-e)/(.3*SR));x[k]*=z*z}return add(b,a)},
  // 効果音だけで使うもの。tic:戦略端末の鍵 wod:机や木の札 gls:静かな合図の響き imp:深い衝撃 rad:無線・電信のざわめき
  tic:(n,d,v)=>add(parts(n,.12,v*.55,[[1,1,.018],[2.7,.4,.009]],{drop:.12,dt:.006,a:.001}),noise(.018,v*.55,2600,1500,.8,.0035)),
  wod:(n,d,v)=>add(parts(n,.2,v*.9,[[1,1,.035],[2.32,.45,.018],[4.1,.18,.008]],{a:.001}),noise(.025,v*.4,1500,700,.8,.006)),
  gls:(n,d,v)=>parts(n,1.4,v*.55,[[1,1,.32,-.25],[1.003,.5,.4,.3],[2.01,.16,.16],[3.02,.05,.07]],{st:1,a:.006}),
  imp:(n,d,v)=>add(add(parts(n,2.2,v*1.2,[[1,1,.5],[1.5,.6,.32],[2.02,.42,.22],[3.1,.2,.12]],{drop:.5,dt:.05,a:.002}),noise(.7,v*.9,700,110,.8,.16,{lp:1})),noise(.05,v*.3,1800,800,.8,.012)),
  rad:(n,d,v)=>{const w=noise(d,v,hz(n),hz(n)*1.15,.5,d*2),x=w[0],s=.042*SR|0;let g=0,on=1;for(let k=0;k<x.length;k++){if(!(k%s))on=rnd()<.62?1:.12;g+=(on-g)*.02;x[k]*=g}return w},
  pag:(n,d,v)=>noise(d,v,hz(n),hz(n)*2,.7,d*.4,{a:d*.3}),
  pgx:(n,d,v)=>noise(d,v,hz(n)*2,hz(n)*.8,.7,d*.35,{a:d*.2}),
  // 新聞紙。なめらかな擦れの上に、紙のしわが立てる細かい粒を散らす
  pap:(n,d,v)=>{const f=hz(n),a=noise(d,v*.5,f*.55,f*1.5,.8,d*.5,{a:d*.35})[0],b=noise(d,v*1.5,f*1.3,f*2.4,.7,d*.7,{a:d*.25})[0],L=a.length;let g=0,q=0;for(let k=0;k<L;k++){const u=k/L;if(rnd()<(40+190*Math.sin(Math.PI*u))/SR){g=.35+.65*rnd();q=Math.exp(-1/((.0015+.006*rnd())*SR))}g*=q;a[k]+=b[k]*(g+.12)}return[a,a]},
  bot:(n,d,v)=>add(noise(.14,v,420,150,.6,.034,{lp:1}),noise(.09,v*.3,1500,700,.7,.022),.008),
  met:(n,d,v)=>add(parts(n,.7,v*.5,[[1,1,.12],[1.48,.6,.15],[2.31,.38,.09],[3.87,.2,.05]]),noise(.04,v*.4,2800,1700,.6,.01)),
  stm:(n,d,v)=>add(parts(n,.35,v*1.2,[[1,1,.07],[2.1,.3,.03]],{drop:.9,dt:.02}),noise(.08,v*.7,1100,300,.7,.018,{lp:1}))
 };
 // 音の長さが楽譜で決まらない楽器。同じ音は使い回し、機械的に聞こえないよう何通りか作る。pno・hrp は、書かれた長さで止める
 const ONE=new Set(['pls','pno','hrp','piz','mar','bel','tim','tai','gcs','sna','hat','cym']),DAMP={pno:.22,hrp:.5},VAR={pno:2,cym:2,bel:2,hrp:2,tim:2};
 // 人が弾くときのずれ(秒)。打楽器は小さく、息の長い楽器は大きく
 const HUM={str:.022,vln:.014,low:.014,sta:.006,trm:.02,hrn:.014,brs:.009,tbn:.014,cho:.03,oo:.03,flu:.014,cla:.014,eng:.014,pno:.008,hrp:.008,piz:.008,mar:.006,tim:.005,tai:.005,gcs:.008,sna:.004,hat:.004};

 /* ---- 残響 ---- 初めの数回の反射と、8本の遅れを混ぜ合わせる響き。少しずつ作れるように、続きを覚えておく。rt:響きが消えるまでの秒 */
 function hall(rt){const D=[1123,1301,1499,1693,1907,2141,2399,2617],B=D.map(n=>new Float32Array(n+24)),J=new Int32Array(8),Z=new Float32Array(8),G=D.map(n=>Math.pow(10,-3*n/(SR*rt))),E=new Float32Array(4096),F=new Float32Array(4096),TL=[389,701,1049,1483,1999],TR=[461,811,1163,1609,2143],TG=[.42,.34,.27,.2,.15],AN=[347,113,379,131],AB=AN.map(n=>new Float32Array(n)),AJ=new Int32Array(4),PRE=704,c0=1-Math.exp(-TAU*150/SR);let w=0,h1=0,h2=0,ph=0;const y=new Float32Array(8);
  return(l,r,n,ol,or)=>{for(let k=0;k<n;k++){const a=l[k],b=r[k];h1+=(a-h1)*c0;h2+=(b-h2)*c0;E[w]=a-h1*.8;F[w]=b-h2*.8;let el=0,er=0;for(let i=0;i<5;i++){el+=E[w-TL[i]&4095]*TG[i];er+=F[w-TR[i]&4095]*TG[i]}
    let p=E[w-PRE&4095],q=F[w-PRE&4095];for(let i=0;i<4;i++){const b=AB[i],j=AJ[i],z=b[j],x=i<2?p:q,o=z-x*.6;b[j]=x+o*.6;if(i<2)p=o;else q=o;AJ[i]=j+1===AN[i]?0:j+1}
    if(!(k&63))ph+=64*TAU*.7/SR;let s=0;for(let i=0;i<8;i++){const b=B[i],N=b.length,md=i<4?11+10*Math.sin(ph+i*1.6):12,m=md|0,fr=md-m;let j=J[i]+24-m;if(j>=N)j-=N;let j1=j-1;if(j1<0)j1+=N;const x=b[j]*(1-fr)+b[j1]*fr;Z[i]+=(x-Z[i])*.52;y[i]=Z[i]*G[i];s+=y[i]}
    s*=.25;for(let i=0;i<8;i++){const b=B[i];b[J[i]]=(i&1?q:p)+y[i]-s;J[i]=J[i]+1===b.length?0:J[i]+1}
    ol[k]=el*.55+(y[0]-y[2]+y[4]-y[6]+.4*(y[1]-y[5]))*.62;or[k]=er*.55+(y[1]-y[3]+y[5]-y[7]+.4*(y[2]-y[4]))*.62;w=w+1&4095}}}
 // 仕上げ:聞こえない低音を切り、小さなスピーカーでこもる低音と濁りやすい中低音を引き、弓や息の明るさを足す。[b0,b1,b2,a1,a2]
 const biq=(t,f,q,db)=>{const w=TAU*f/SR,c=Math.cos(w),al=Math.sin(w)/2/q,A=Math.pow(10,db/40);let b,a;if(t==='hp'){b=[(1+c)/2,-1-c,(1+c)/2];a=[1+al,-2*c,1-al]}else if(t==='pk'){b=[1+al*A,-2*c,1-al*A];a=[1+al/A,-2*c,1-al/A]}else{const s=2*Math.sqrt(A)*al,m=t==='hs'?1:-1;b=[A*(A+1+m*(A-1)*c+s),-2*m*A*(A-1+m*(A+1)*c),A*(A+1+m*(A-1)*c-s)];a=[A+1-m*(A-1)*c+s,2*m*(A-1-m*(A+1)*c),A+1-m*(A-1)*c-s]}return[b[0]/a[0],b[1]/a[0],b[2]/a[0],a[1]/a[0],a[2]/a[0]]};
 const EQ=[biq('hp',46,.7,0),biq('ls',135,.7,-5),biq('pk',290,.8,-2),biq('hs',1900,.6,5.5)];
 const run=(x,n,q,z)=>{const[a,b,c,d,e]=q;let u=z[0],v=z[1];for(let k=0;k<n;k++){const i=x[k],y=a*i+u;u=b*i-d*y+v;v=c*i-e*y;x[k]=y}z[0]=u;z[1]=v};
 const soft=x=>{const a=x<0?-x:x;return a<.6?x:(x<0?-1:1)*(.6+.33*Math.tanh((a-.6)/.33))};

 /* ---- 曲を頭から少しずつ作る ----
    q:{len:秒,loop,g:仕上げの倍率(なければ peak に合わせる),peak,rt:残響の秒,hum:人らしいずれ,ev:[[楽器,秒,高さ,長さ,強さ,左右,残響,層]…]}
    BL 秒ごとに {i:番目,s:始まり(点),b:[左,右],y:重ねる層[左,右]か null,tail:終わりの余韻か,end:最後か} を渡し、合間に undefined を渡して休む
    隣り合う分は XF だけ重ねて、片方を弱めながらもう片方を強める。余韻は、くり返した頭に重ねて鳴らす */
 const BL=6*SR,XF=320,TAIL=5*SR,size=q=>Math.max(XF*2,Math.round(q.len*SR/XF)*XF);
 function* job(q){sd=77;const N=size(q),end=q.loop?N+TAIL:N,ev=q.ev.map((e,i)=>[e,i]).sort((a,b)=>a[0][1]-b[0][1]||a[1]-b[1]).map(x=>x[0]),memo=new Map(),cnt={};
  const S=[0,1].filter(y=>!y||ev.some(e=>e[7])).map(y=>({y,a:[0,0,0,0].map(()=>new Float32Array(BL*2)),h:hall(q.rt||2.2),z:EQ.map(()=>[[0,0],[0,0]]),last:null}));
  // 1音を作って置く。o:いま作っている分の始まり
  const put=(e,o)=>{const[i,t,n,d,v0,p,s,y=0]=e;let w,v=v0,g=1;if(ONE.has(i)){const u=Math.max(.05,Math.round(v*12)/12),a=i+n+'|'+u,c=cnt[a]=(cnt[a]||0)+1,k=a+'|'+c%(VAR[i]||3);w=memo.get(k);if(!w)memo.set(k,w=I[i](n,d,u));g=v/u}else w=I[i](n,d,v);
   let k=Math.round(t*SR);if(q.hum){k=Math.max(0,k+(rnd()-.4)*(HUM[i]||0)*SR|0);g*=1+(rnd()-.5)*.14}k-=o;const T=S[y].a,L=w[0].length,dm=DAMP[i],M=dm?Math.min(L,(d+dm*3)*SR|0):L;while(k+M>T[0].length)for(let c=0;c<4;c++){const x=new Float32Array(T[c].length+BL);x.set(T[c]);T[c]=x}
   const a=(p+1)*Math.PI/4,gl=Math.cos(a)*1.2*g,gr=Math.sin(a)*1.2*g,[wl,wr]=w,[dl,dr,sl,sr]=T;if(k<0)k=0;let f=1;const D=dm?d*SR:1e12,fq=dm?Math.exp(-1/(dm*.45*SR)):1,F=Math.max(1,M-400);for(let j=0;j<M;j++,k++){let x=wl[j],z=wr[j];if(j>D){f*=fq;const u=j>F?f*(M-j)/400:f;x*=u;z*=u}x*=gl;z*=gr;dl[k]+=x;dr[k]+=z;sl[k]+=x*s;sr[k]+=z*s}};
  let j=0,i=0;for(let o=0;o<end;){const tail=o>=N,n=Math.min(BL,(tail?end:N)-o),e1=o+n;
   while(j<ev.length&&ev[j][1]*SR-.02*SR<e1){put(ev[j++],o);yield}
   const out=[];for(const c of S){const[dl,dr,sl,sr]=c.a,wl=new Float32Array(n),wr=new Float32Array(n);for(let k=0;k<n;k+=16000){const m=Math.min(16000,n-k);c.h(sl.subarray(k,k+m),sr.subarray(k,k+m),m,wl.subarray(k,k+m),wr.subarray(k,k+m));yield}
    for(let k=0;k<n;k++){wl[k]+=dl[k];wr[k]+=dr[k]}EQ.forEach((e,x)=>{run(wl,n,e,c.z[x][0]);run(wr,n,e,c.z[x][1])});yield;
    let g=q.g;if(!g){let m=0;for(let k=0;k<n;k++)m=Math.max(m,Math.abs(wl[k]),Math.abs(wr[k]));g=(q.peak||.5)/(m||1)}
    const pre=c.last?XF:0,cut=!q.loop&&e1===end||tail,fo=cut?Math.min(n,tail?SR*2:.1*SR|0):0,R=[wl,wr].map((x,ch)=>{const r=new Int16Array(n+pre);if(pre)r.set(c.last[ch]);for(let k=0;k<n;k++){const z=soft(x[k]*g)*(fo&&k>n-fo?(n-k)/fo:1);r[k+pre]=Math.round(z*32767)}return r});
    c.last=cut?null:R.map(r=>r.slice(r.length-XF));for(const r of R){if(pre)for(let k=0;k<XF;k++)r[k]=r[k]*k/XF;if(!cut)for(let k=0,b=r.length-XF;k<XF;k++)r[b+k]=r[b+k]*(XF-k)/XF}
    out[c.y]=R;for(const x of c.a){x.copyWithin(0,n);x.fill(0,x.length-n)}}
   yield{i:i++,s:o?o-XF:0,b:out[0],y:out[1]||null,tail,end:e1===end};o=e1}}
 // 1曲をまとめて作る(試験と書き出し用)。lay:重ねる層の強さ。くり返す曲は、余韻を頭に重ねて返す
 function render(q,lay=0){const N=size(q),L=new Float32Array(N),R=new Float32Array(N);for(const x of job(q))if(x)for(const[w,g]of[[x.b,1],[x.y,lay]])if(w&&g)for(let k=0,a=x.s;k<w[0].length;k++,a++){const p=a>=N?a-N:a;if(p<N){L[p]+=w[0][k]/32767*g;R[p]+=w[1][k]/32767*g}}return[L,R]}
 /* 仕事の順番。急ぐもの(p が大きい)から少しずつ進めるので、長い曲の途中でも効果音がすぐできる。post:できた分の渡し先 */
 function runner(post){let J=[],no=0;return{add(k,q,p){const j=J.find(j=>j.k===k);if(j)j.p=Math.max(j.p,p);else J.push({k,p,no:no++,g:job(q)})},drop(k){J=J.filter(j=>j.k!==k)},
  step(ms){const t=Date.now();while(J.length){const j=J.reduce((a,b)=>b.p>a.p||b.p===a.p&&b.no<a.no?b:a);
    // くじの続きを仕事ごとに持つので、割り込んでも音は変わらない
    if(j.sd!==undefined)sd=j.sd;const r=j.g.next();j.sd=sd;if(r.done)J=J.filter(x=>x!==j);else if(r.value)post(j.k,r.value);if(Date.now()-t>=ms)break}return J.length}}}
 return{SR,XF,render,job,size,runner,names:Object.keys(I)}};
})(globalThis);
