// 音を計算で作る。楽譜(score.js)を受け取り、波形を返すだけ。音のファイルは使わない
// 中身は別のスレッド(Worker)でも動かすので、この関数の外のものは参照しない
(function(G){'use strict';const WU=G.WU=G.WU||{};
WU.synth=function(){'use strict';
 const SR=32000,TAU=Math.PI*2,hz=n=>440*Math.pow(2,(n-69)/12);let sd=1;const rnd=()=>(sd=Math.imul(sd,1664525)+1013904223|0,(sd>>>0)/4294967296),nz=()=>rnd()*2-1;
 // 折り返し雑音をおさえた鋸歯状波。t:位相 d:1点あたりの進み
 const saw=(t,d)=>{let v=2*t-1;if(t<d){t/=d;v-=t+t-t*t-1}else if(t>1-d){t=(t-1)/d;v-=t*t+t+t+1}return v};
 // 1音ぶんの波形を返す。n:音の高さ d:長さ(秒) v:強さ0〜1
 const adsr=(k,L,a,r)=>k<a?k/a:k>L-r?Math.max(0,(L-k)/r):1;
 // 擦る弦・金管・合唱のもと。鋸歯状波を少しずつずらして重ね、2段の低域フィルターに通す
 function saws(n,d,v,o){const rel=o.r*SR|0,L=(d*SR|0)+rel,a=Math.min(o.a*SR,L*.45)|0,out=new Float32Array(L),f=hz(n),m=o.det.length,ph=o.det.map(()=>rnd()),inc=o.det.map(c=>f*Math.pow(2,c/1200)/SR);let y1=0,y2=0,y3=0,g=0,vb=0,c1=0;
  for(let k=0;k<L;k++){if(!(k&15)){const t=k/SR,e=o.env?Math.min(1,k/(o.env*SR)):1,dc=o.dec?o.dec+(1-o.dec)*Math.exp(-t*o.ds):1,cut=Math.min(SR*.42,(o.c0+(o.c1+f*o.ck)*e*dc)*(.55+.6*v));c1=1-Math.exp(-TAU*cut/SR);vb=1+Math.sin(TAU*o.vr*t+n)*o.vd*Math.min(1,Math.max(0,t-.18)*2.5);g=(o.dec?o.dec+(1-o.dec)*Math.exp(-t*o.ds):1)*v/m}
   let s=0;for(let i=0;i<m;i++){const q=inc[i]*vb;let p=ph[i]+q;if(p>=1)p-=1;ph[i]=p;s+=saw(p,q)}
   y1+=(s-y1)*c1;y2+=(y1-y2)*c1;y3+=(y2-y3)*.012;const e=adsr(k,L,a,rel);out[k]=(y2-(o.hp?y3:0))*g*e*(2-e)}return out}
 // 倍音を1つずつ足す。はじく弦・木琴・鐘・太鼓
 function parts(n,L0,v,P,o={}){const L=L0*SR|0,out=new Float32Array(L),f=hz(n);for(const[r,amp,dec]of P){const w=f*r;if(w>SR*.45)continue;const q=Math.exp(-1/(dec*SR)),M=Math.min(L,dec*SR*9|0);
   if(o.drop){let a=amp*v,p=0;for(let k=0;k<M;k++){p+=TAU*w*(1+o.drop*Math.exp(-k/(o.dt*SR)))/SR;out[k]+=Math.sin(p)*a;a*=q}}
   else{const cr=Math.cos(TAU*w/SR)*q,ci=Math.sin(TAU*w/SR)*q;let x=amp*v,y=0;for(let k=0;k<M;k++){out[k]+=y;const z=x*cr-y*ci;y=x*ci+y*cr;x=z}}}
  const at=(o.a||.002)*SR,rl=Math.min(L*.3,.05*SR);for(let k=0;k<L;k++)out[k]*=Math.min(1,k/at)*Math.min(1,(L-k)/rl);return out}
 // 雑音を帯域フィルターに通す。f0からf1へ動かせる
 function noise(L0,v,f0,f1,q,dec,o={}){const L=L0*SR|0,out=new Float32Array(L);let lo=0,bd=0,w=0;for(let k=0;k<L;k++){if(!(k&31))w=2*Math.sin(Math.PI*Math.min(SR*.16,f0*Math.pow(f1/f0,k/L))/SR);const x=nz(),h=x-lo-q*bd;bd+=w*h;lo+=w*bd;const e=o.a?Math.min(1,k/(o.a*SR)):Math.min(1,k/20);out[k]=(o.hp?h:o.lp?lo:bd)*v*e*Math.exp(-Math.max(0,k/SR-(o.a||0))/dec)*Math.min(1,(L-k)/200)}return out}
 const add=(a,b,at=0)=>{const s=at*SR|0;if(b.length+s>a.length){const c=new Float32Array(b.length+s);c.set(a);a=c}for(let k=0;k<b.length;k++)a[k+s]+=b[k];return a};
 const pluck=(n,k,br)=>Array.from({length:9},(_,i)=>[(i+1)*(1+.0003*i*i),Math.pow(br,i)*(i%3===2?.7:1),k/(1+i*.75)]);
 const I={
  str:(n,d,v)=>saws(n,d,v*1.25,{det:[-9,-3,4,10],a:.16,r:.4,c0:900,c1:2600,ck:2,vr:5.3,vd:.0035,hp:1}),
  low:(n,d,v)=>saws(n,d,v,{det:[-6,5],a:.1,r:.3,c0:420,c1:900,ck:3,vr:4.8,vd:.002}),
  sta:(n,d,v)=>saws(n,Math.min(d,.13),v*2.1,{det:[-7,0,7],a:.008,r:.13,c0:600,c1:3400,ck:2.5,dec:.3,ds:12,vr:5,vd:0,hp:1}),
  hrn:(n,d,v)=>saws(n,d,v*1.2,{det:[-4,3],a:.06,r:.24,c0:300,c1:650,ck:3,env:.11,vr:4.9,vd:.0025}),
  brs:(n,d,v)=>saws(n,d,v*1.8,{det:[-6,0,6],a:.028,r:.16,c0:500,c1:2400,ck:4,env:.06,dec:.72,ds:6,vr:5.2,vd:.003}),
  // 合唱は「ア」の口の形にあたる3つの帯域を強める
  cho:(n,d,v)=>{const s=saws(n,d,v,{det:[-13,-5,6,14],a:.3,r:.6,c0:1200,c1:1800,ck:1,vr:5,vd:.005}),o=new Float32Array(s.length);for(const[f,q,g]of[[720,.16,1],[1150,.13,.55],[2700,.1,.22]]){const w=2*Math.sin(Math.PI*f/SR);let lo=0,b=0;for(let k=0;k<s.length;k++){const h=s[k]-lo-q*b;b+=w*h;lo+=w*b;o[k]+=b*g*.9}}return o},
  flu:(n,d,v)=>{const L=(d+.14)*SR|0,o=new Float32Array(L),f=hz(n),br=noise(L/SR,v*.22,f*1.9,f*1.9,.25,99,{a:.03});let p=0;for(let k=0;k<L;k++){const t=k/SR,vb=Math.sin(TAU*5.1*t)*Math.min(1,Math.max(0,t-.25)*2);p+=TAU*f*(1+vb*.0045)/SR;const e=adsr(k,L,.055*SR,.14*SR);o[k]=((Math.sin(p)+.26*Math.sin(2*p)+.1*Math.sin(3*p)+.03*Math.sin(4*p))*v*(1+vb*.09)*.75+br[k])*e}return o},
  hrp:(n,d,v)=>parts(n,2.2,v*.62,pluck(n,1.5*Math.pow(2,(60-n)/30),.5)),
  piz:(n,d,v)=>parts(n,.6,v*.85,pluck(n,.2*Math.pow(2,(60-n)/30),.56)),
  mar:(n,d,v)=>add(parts(n,.9,v*.9,[[1,1,.3],[3.98,.26,.09],[9.9,.07,.03]]),noise(.02,v*.2,2200,1200,.8,.006)),
  bel:(n,d,v)=>parts(n,2.4,v*.5,[[1,1,.8],[2.76,.42,.45],[5.4,.2,.22],[8.93,.08,.1]]),
  tim:(n,d,v)=>add(parts(n,1.8,v*1.1,[[1,1,.55],[1.504,.5,.4],[1.99,.32,.3],[2.44,.18,.2],[2.98,.1,.12]],{drop:.04,dt:.05}),noise(.12,v*.7,500,180,.7,.03,{lp:1})),
  tai:(n,d,v)=>add(parts(n,1.1,v*.95,[[1,.8,.2],[1.59,.5,.13],[2.3,.34,.08],[3.6,.2,.05]],{drop:.75,dt:.035}),noise(.16,v*1.5,1500,350,.7,.035,{lp:1})),
  sna:(n,d,v)=>add(noise(.2,v*2.2,2600,2000,.9,.05),parts(55,.14,v*.8,[[1,1,.04],[1.7,.5,.03]],{drop:.3,dt:.02})),
  hat:(n,d,v)=>noise(.07,v*.7,5000,5000,.8,.016,{hp:1}),
  cym:(n,d,v)=>noise(2.6,v*.62,3600,3000,.9,.75,{hp:1}),
  swl:(n,d,v)=>noise(d+.5,v*.7,1800,4800,.8,.18,{a:d}),
  // 効果音だけで使うもの
  tic:(n,d,v)=>add(parts(n,.16,v*.7,[[1,1,.03],[2.01,.45,.018],[3.6,.3,.01]]),noise(.02,v*.5,3800,2600,.7,.005)),
  pag:(n,d,v)=>noise(d,v,hz(n),hz(n)*2.2,.55,d*.4,{a:d*.3}),
  pgx:(n,d,v)=>noise(d,v,hz(n)*2,hz(n)*.8,.55,d*.35,{a:d*.2}),
  // 新聞紙。なめらかな擦れの上に、紙のしわが立てる細かい粒を散らす
  pap:(n,d,v)=>{const f=hz(n),a=noise(d,v*.5,f*.55,f*1.5,.8,d*.5,{a:d*.35}),b=noise(d,v*1.5,f*1.3,f*2.4,.7,d*.7,{a:d*.25}),L=a.length;let g=0,q=0;for(let k=0;k<L;k++){const u=k/L;if(rnd()<(40+190*Math.sin(Math.PI*u))/SR){g=.35+.65*rnd();q=Math.exp(-1/((.0015+.006*rnd())*SR))}g*=q;a[k]+=b[k]*(g+.12)}return a},
  bot:(n,d,v)=>add(noise(.12,v,420,170,.6,.03,{lp:1}),noise(.09,v*.35,1900,900,.7,.022),.008),
  met:(n,d,v)=>add(parts(n,.7,v*.55,[[1,1,.12],[1.48,.7,.16],[2.31,.5,.1],[3.87,.35,.06],[5.2,.25,.035]]),noise(.04,v*.6,4200,2600,.6,.01)),
  stm:(n,d,v)=>add(parts(n,.35,v*1.2,[[1,1,.07],[2.1,.3,.03]],{drop:.9,dt:.02}),noise(.08,v*.8,1300,300,.7,.018,{lp:1}))
 };
 const SHORT=new Set(['sta','hrp','piz','mar','tim','tai','sna','hat']);
 // 残響。鳴り終わりが先頭へつながるように、くり返す曲では2周させて2周目を使う
 function reverb(l,r,loop,size){const C=[1116,1188,1277,1356,1422,1491,1557,1617],A=[556,441,341,225],k=SR/44100,N=l.length,o=[new Float32Array(N),new Float32Array(N)];
  [l,r].forEach((x,s)=>{const cb=C.map(c=>new Float32Array((c+s*23)*k|0)),ci=C.map(()=>0),lp=new Float32Array(8),ab=A.map(c=>new Float32Array((c+s*23)*k|0)),ai=A.map(()=>0),pre=.018*SR|0;
   for(let t=loop?-N:0;t<N;t++){const i=t-pre,z=i<0?(loop?x[(i+2*N)%N]:0):x[i];let y=0;for(let c=0;c<8;c++){const b=cb[c],j=ci[c],q=b[j];y+=q;lp[c]=q*.72+lp[c]*.28;b[j]=z+lp[c]*size;ci[c]=j+1===b.length?0:j+1}
    for(let c=0;c<4;c++){const b=ab[c],j=ai[c],q=b[j];b[j]=y+q*.5;y=q-y*.5;ai[c]=j+1===b.length?0:j+1}if(t>=0)o[s][t]=y*.15}});return o}
 // 曲や効果音を1つ作る。q:{len:秒,loop,rms:平均の大きさ,peak,ev:[[楽器,秒,高さ,長さ,強さ,左右,残響]…]}
 function render(q){sd=77;const memo=new Map(),cnt={};// 短い楽器の同じ音は使い回す。機械的に聞こえないよう3通り作る
  const note=(i,n,d,v)=>{if(!SHORT.has(i))return I[i](n,d,v);const a=i+n+'|'+v.toFixed(2)+(i==='sta'?d.toFixed(2):''),c=cnt[a]=(cnt[a]||0)+1,k=a+'|'+c%3;let w=memo.get(k);if(!w)memo.set(k,w=I[i](n,d,v));return w};
  const N=Math.round(q.len*SR),L=new Float32Array(N),R=new Float32Array(N),sl=new Float32Array(N),sr=new Float32Array(N);
  for(const[i,t,n,d,v,p,s]of q.ev){const w=note(i,n,d,v),a=(p+1)*Math.PI/4,gl=Math.cos(a)*1.2,gr=Math.sin(a)*1.2;let k=Math.round(t*SR);for(let j=0;j<w.length;j++,k++){if(k>=N){if(!q.loop)break;k-=N}const x=w[j];L[k]+=x*gl;R[k]+=x*gr;sl[k]+=x*gl*s;sr[k]+=x*gr*s}}
  const[rl,rr]=reverb(sl,sr,q.loop,q.size||.84);let e=0,m=0;
  // スマホの小さなスピーカーに合わせ、ごく低い音を抑えて高い音を足す。大きさは150Hzより上で量る
  const c1=1-Math.exp(-TAU*150/SR),c2=1-Math.exp(-TAU*2200/SR);for(const[x,w]of[[L,rl],[R,rr]]){let a=0,b=0;for(let k=q.loop?-4000:0;k<N;k++){const i=k<0?k+N:k,v=k<0?x[i]+w[i]:(x[i]+=w[i]);a+=(v-a)*c1;b+=(v-b)*c2;if(k>=0){x[i]=v-a*.42+(v-b)*.9;e+=(v-a)*(v-a);m=Math.max(m,Math.abs(x[i]))}}}
  // 大きさをそろえ、飛び出た山だけをなめらかに丸める
  const g=q.rms?q.rms/(Math.sqrt(e/N/2)||1):(q.peak||.5)/(m||1),soft=x=>{const a=Math.abs(x);return a<.6?x:Math.sign(x)*(.6+.35*Math.tanh((a-.6)/.35))},f=q.loop?0:Math.min(N,.08*SR);
  for(let k=0;k<N;k++){const z=f&&k>N-f?(N-k)/f:1;L[k]=soft(L[k]*g)*z;R[k]=soft(R[k]*g)*z}return[L,R]}
 return{SR,render,names:Object.keys(I)}};
})(globalThis);
