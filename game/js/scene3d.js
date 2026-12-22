// 戦闘の立体表示。battle.js から毎フレーム戦況を受け取って描くだけで、勝敗や損害には関わらない
// 座標はメートル。x=進む向き(自軍は-x側で+xを向く)、y=高さ、z=手前。WebGLが使えない端末では null を返し、battle.js が平面の絵で描く
(function(G){'use strict';const WU=G.WU;
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const seeded=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)};
const fbm=(x,y,o=4)=>{let s=0,a=.5,n=0;for(let k=0;k<o;k++){s+=a*noise(x,y);n+=a;a*=.5;x=x*2+17;y=y*2+31}return s/n};

/* ---- 地形ごとの色と光 ---- */
const LOOK={
 p:{g:['#7d7440','#59602f','#5b4731'],top:'#5d83ad',hor:'#cfc7b2',sun:'#ffe2b0',fog:.0085,amp:1.1,far:9},
 f:{g:['#5b5530','#3d4722','#4a3b28'],top:'#75858f',hor:'#b4bbb4',sun:'#fff0d4',fog:.0125,amp:1.4,far:14},
 m:{g:['#7a7466','#6e6c4a','#565049'],top:'#4a74a8',hor:'#c0cbd2',sun:'#fff0d8',fog:.0065,amp:2.2,far:48},
 d:{g:['#c79f68','#b58a55','#99713f'],top:'#6590bd',hor:'#e0c99f',sun:'#ffe6b8',fog:.0095,amp:1.6,far:12},
 j:{g:['#545a34','#404a28','#5a452a'],top:'#7894a0',hor:'#b9c4ad',sun:'#fff2cf',fog:.0125,amp:1.4,far:16},
 a:{g:['#e4e9ef','#c3ced9','#8d8f90'],top:'#8199b3',hor:'#cdd6de',sun:'#fff1de',fog:.0115,amp:1.2,far:22},
 c:{g:['#625f59','#54514c','#6d6354'],top:'#728292',hor:'#b8ac9a',sun:'#ffe3bb',fog:.0125,amp:.35,far:3}};
const UNIFORM={p:'#5d6040',f:'#4c5537',m:'#69654f',d:'#a08a62',j:'#465332',a:'#b9bdb9',c:'#5f6257'},ARMOR={p:'#5f6540',f:'#4d5836',m:'#6c6a54',d:'#ab9160',j:'#48573a',a:'#a9b0ae',c:'#63675a'};

/* ---- 音 ---- */
let ac=null,nbuf=null;
function audio(){if(!WU.sound)return null;try{ac=ac||new(G.AudioContext||G.webkitAudioContext)();if(ac.state==='suspended')ac.resume();
 if(!nbuf){nbuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}return ac}catch{return null}}
// 雑音を低域で絞って鳴らす。f0→f1へこもらせると爆発、短く高いと銃声になる
function burst(v,f0,f1,len,delay=0,type='lowpass'){const a=audio();if(!a)return;const t=a.currentTime+delay,s=a.createBufferSource(),l=a.createBiquadFilter(),g=a.createGain();s.buffer=nbuf;l.type=type;l.frequency.setValueAtTime(f0,t);l.frequency.exponentialRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+len);s.connect(l).connect(g).connect(a.destination);s.start(t,Math.random()*1.2,len+.05)}
function thump(v,len=.5){const a=audio();if(!a)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(28,t+len);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+len);o.connect(g).connect(a.destination);o.start(t);o.stop(t+len)}
const SND={gun:()=>burst(rnd(.02,.05),rnd(2200,4200),700,.09),boom:k=>{burst(.2*k,rnd(700,1100),60,.7+k*.7);thump(.25*k,.55)},cannon:()=>{burst(.16,2400,120,.5);thump(.2,.35)},jet:()=>burst(.16,500,2600,1.1,0,'bandpass')};

/* ---- 形を組み立てる道具 ---- */
let T,M4,tex,ren=null,mats;
class Build{constructor(){this.p=[];this.n=[];this.c=[];this.u=[]}
 add(g,col,x=0,y=0,z=0,rx=0,ry=0,rz=0){const q=g.index?g.toNonIndexed():g,m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1));q.applyMatrix4(m);const P=q.attributes.position.array,N=q.attributes.normal.array,k=new T.Color(col);
  for(let i=0;i<P.length;i+=3){this.p.push(P[i],P[i+1],P[i+2]);this.n.push(N[i],N[i+1],N[i+2]);this.c.push(k.r,k.g,k.b);this.u.push((P[i]+P[i+2]*.7)*.22,(P[i+1]+P[i+2]*.45)*.22)}return this}
 box(w,h,d,col,...a){return this.add(new T.BoxGeometry(w,h,d),col,...a)}
 // 円柱。ax='x'|'z'で寝かせる
 cyl(r0,r1,l,col,x,y,z,ax='y',s=10,tilt=0){return this.add(new T.CylinderGeometry(r1,r0,l,s),col,x,y,z,ax==='z'?Math.PI/2:0,0,ax==='x'?-Math.PI/2+tilt:0)}
 // 横から見た輪郭を幅wで押し出す
 side(pts,w,col,x=0,y=0,z=0,bev=0){const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));return this.add(new T.ExtrudeGeometry(s,{depth:w-2*bev,bevelEnabled:bev>0,bevelSize:bev,bevelThickness:bev,bevelSegments:1,curveSegments:6}),col,x,y,z-w/2+bev)}
 // 上から見た輪郭を高さhで積み上げ、上面をk倍に絞る
 plan(pts,h,k,col,x=0,y=0,z=0,off=0){const v=[],q=(a,b,c,d)=>v.push(...a,...b,...c,...a,...c,...d),lo=pts.map(p=>[p[0],0,p[1]]),hi=pts.map(p=>[p[0]*k+off,h,p[1]*k]),n=pts.length;for(let i=0;i<n;i++){const j=(i+1)%n;q(lo[i],hi[i],hi[j],lo[j])}for(let i=1;i<n-1;i++){v.push(...hi[0],...hi[i+1],...hi[i]);v.push(...lo[0],...lo[i],...lo[i+1])}
  // 輪郭の回る向きにかかわらず面を外向きにそろえる
  let ar=0;pts.forEach((p,i)=>{const r=pts[(i+1)%n];ar+=p[0]*r[1]-r[0]*p[1]});if(ar<0)for(let i=0;i<v.length;i+=9)for(let j=0;j<3;j++){const t=v[i+3+j];v[i+3+j]=v[i+6+j];v[i+6+j]=t}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(v),3));g.computeVertexNormals();return this.add(g,col,x,y,z)}
 geo(){const g=new T.BufferGeometry(),f=(k,a,s)=>g.setAttribute(k,new T.BufferAttribute(new Float32Array(a),s));f('position',this.p,3);f('normal',this.n,3);f('color',this.c,3);f('uv',this.u,2);return g}}
const shade=(c,k)=>'#'+new T.Color(c).multiplyScalar(k).getHexString();
function canvas(s,draw){const c=document.createElement('canvas');c.width=c.height=s;draw(c.getContext('2d'),s);return c}
function pixels(s,f){return canvas(s,x=>{const im=x.createImageData(s,s);for(let j=0;j<s;j++)for(let i=0;i<s;i++){const v=f(i/s,j/s),k=(j*s+i)*4;im.data[k]=v[0];im.data[k+1]=v[1];im.data[k+2]=v[2];im.data[k+3]=v[3]??255}x.putImageData(im,0,0)})}
// 端がつながる雑音
const tile=(u,v,n,o)=>{const a=fbm(u*n,v*n,o),b=fbm(u*n-n,v*n,o),c=fbm(u*n,v*n-n,o),d=fbm(u*n-n,v*n-n,o),x=smooth(.6,1,u),y=smooth(.6,1,v);return mix(mix(a,b,x),mix(c,d,x),y)};
function textures(){const wrap=(c,r=1,srgb=true)=>{const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(r,r);t.anisotropy=4;if(srgb)t.colorSpace=T.SRGBColorSpace;return t};
 const gd=pixels(256,(u,v)=>{const a=tile(u,v,7,4),b=hash(u*256|0,v*256|0),k=clamp(150+a*130+(b-.5)*44,0,255);return[k,k,k*.98]});
 const camo=pixels(256,(u,v)=>{const a=tile(u,v,5,3),b=tile(v,u,9,4),g=hash(u*256|0,v*256|0),k=(a>.55?165:a<.42?118:222)*(.78+b*.4)+(g-.5)*16;return[k*1.02,k,k*.93]});
 const puff=pixels(128,(u,v)=>{const d=Math.hypot(u-.5,v-.5)*2,n=fbm(u*5+3,v*5+9,5),a=smooth(1,.72,d)*smooth(.0,.42,n*1.55-d*.72-.02),k=70+smooth(.25,.75,fbm(u*9+30,v*9+4,4))*185;return[k,k,k,a*255]});
 const leaf=(needle)=>canvas(128,(x,s)=>{for(let i=0;i<(needle?150:120);i++){const g=90+Math.random()*130;x.fillStyle=`rgb(${g*.92|0},${g|0},${g*.72|0})`;x.save();if(needle){const y=Math.random(),w=(.12+y*.88)*s*.48;x.translate(s/2+(Math.random()*2-1)*w,y*s*.92+4);x.rotate((Math.random()-.5)*.9);x.fillRect(-9,-1.300,18,2.600)}else{const a=Math.random()*7,r=Math.sqrt(Math.random())*s*.42;x.translate(s/2+Math.cos(a)*r,s/2+Math.sin(a)*r);x.rotate(Math.random()*7);x.beginPath();x.ellipse(0,0,7,4.5,0,0,7);x.fill()}x.restore()}});
 const wall=canvas(256,(x,s)=>{x.fillStyle='#b9b0a0';x.fillRect(0,0,s,s);for(let i=0;i<2600;i++){x.fillStyle=`rgba(${Math.random()<.5?'40,34,28':'225,215,198'},${Math.random()*.12})`;x.fillRect(Math.random()*s,Math.random()*s,2+Math.random()*9,1+Math.random()*4)}
  x.fillStyle='#8d8475';x.fillRect(0,0,s,12);x.fillRect(58,196,140,9);x.fillStyle='#4a443c';x.fillRect(62,52,132,146);x.fillStyle='#14171a';x.fillRect(69,59,54,132);x.fillRect(133,59,54,132);x.fillStyle='rgba(150,172,186,.35)';x.beginPath();x.moveTo(69,59);x.lineTo(123,59);x.lineTo(69,140);x.fill();
  for(let i=0;i<9;i++){const a=x.createLinearGradient(0,30,0,150);a.addColorStop(0,'rgba(20,16,12,.4)');a.addColorStop(1,'rgba(20,16,12,0)');x.fillStyle=a;x.fillRect(62+i*15,0,10+Math.random()*8,52)}
  for(let i=0;i<16;i++){x.fillStyle='rgba(50,42,36,.8)';x.beginPath();x.arc(Math.random()*s,Math.random()*s,1.500+Math.random()*4,0,7);x.fill()}});
 const scorch=pixels(128,(u,v)=>{const d=Math.hypot(u-.5,v-.5)*2,n=fbm(u*9,v*9,4),a=clamp(1.15-d-(n-.5)*1.1,0,1);return[24,19,15,smooth(0,.7,a)*225]});
 return{ground:wrap(gd,1),bump:wrap(gd,1,false),camo:wrap(camo),puff:new T.CanvasTexture(puff),leaf:wrap(leaf(false)),needle:wrap(leaf(true)),wall:wrap(wall),scorch:new T.CanvasTexture(scorch)}}
function init(){T=G.THREE;M4=T.Matrix4;tex=textures();
 mats={veh:new T.MeshStandardMaterial({vertexColors:true,map:tex.camo,roughness:.78,metalness:.18,side:T.DoubleSide}),burnt:new T.MeshStandardMaterial({color:'#2a2522',map:tex.camo,roughness:1,side:T.DoubleSide}),man:new T.MeshLambertMaterial({vertexColors:true}),prop:new T.MeshLambertMaterial({vertexColors:true,map:tex.ground}),wall:new T.MeshLambertMaterial({vertexColors:true,map:tex.wall}),
  leaf:new T.MeshLambertMaterial({vertexColors:true,map:tex.leaf,alphaTest:.45,side:T.DoubleSide}),needle:new T.MeshLambertMaterial({vertexColors:true,map:tex.needle,alphaTest:.45,side:T.DoubleSide}),grass:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})};
 for(const k of['grass','leaf','needle'])mats[k].onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);')};// 葉の裏面も表と同じ明るさにする
 for(const k in mats){mats[k].userData.keep=true;if(k!=='burnt')mats[k].color.setScalar(k==='man'||k==='grass'?1.25:1.45)}}

/* ---- 兵器。どれも+xを向く。{body,turret,barrel} に分け、砲塔と砲身を動かす ---- */
const tierOf=g=>Math.min(2,Math.floor((g-1)/2));
function running(b,len,w,n,r,dark='#23221f'){for(const z of[-w,w]){const L=len/2,h=r*2+.28,p=[];for(let k=0;k<=8;k++){const a=-Math.PI/2+Math.PI*k/8;p.push([L-h/2+Math.cos(a)*h/2,h/2+Math.sin(a)*h/2])}for(let k=0;k<=8;k++){const a=Math.PI/2+Math.PI*k/8;p.push([-L+h/2+Math.cos(a)*h/2,h/2+Math.sin(a)*h/2])}b.side(p,.56,dark,0,.02,z);
  for(let k=0;k<n;k++)b.cyl(r,r,.62,'#4a4a42',-L+h/2+(len-h)*k/(n-1),h/2,z,'z',12).cyl(r*.35,r*.35,.68,'#2c2c28',-L+h/2+(len-h)*k/(n-1),h/2,z,'z',8);
  // 履帯の節
  for(let k=0;k<len/.3;k++)b.box(.1,.05,.58,'#34332e',-L+.3+k*.3>L-.3?0:-L+.3+k*.3,h+.03,z)}}
function road(b,xs,w,r){for(const z of[-w,w])for(const x of xs)b.cyl(r,r,.42,'#1d1d1b',x,r,z,'z',16).cyl(r*.5,r*.5,.46,'#5a5a50',x,r,z,'z',10)}
function pennant(b,x,y,z,flag){b.cyl(.015,.01,1.7,'#1b1b1b',x,y+.85,z,'y',5);b.box(.62,.34,.02,flag,x-.32,y+1.5,z)}
const MODEL={
 arm(c,g,flag){const k=tierOf(g),d=shade(c,.72),b=new Build(),t=new Build(),n=new Build();running(b,6.7,1.42,k?7:5,k?.33:.4);
  b.side([[-3.4,.5],[-3.55,1.15],[-3.3,1.42],[1.55,1.42],[3.5,1],[3.05,.45]],2.25,c,0,.05,0,.04);
  for(const z of[-1.42,1.42]){b.box(6.7,.07,.72,c,-.1,1.18,z);if(k)for(let q=0;q<6;q++)b.box(1.02,.52,.06,q%2?d:c,-2.75+q*1.08,.9,z*1.27);b.box(1.1,.3,.5,d,-2.3,1.38,z);b.box(.16,.14,.2,'#d9d2b0',3.12,1.22,z*.72)}
  b.box(1.5,.12,1.5,d,-2.5,1.5,0);for(let q=0;q<6;q++)b.box(.1,.06,1.3,'#2b2b27',-3+q*.2,1.58,0);b.cyl(.09,.09,.6,'#2a2724',-3.6,1.15,.7,'x');b.cyl(.03,.03,2.6,'#3b372e',.1,1.24,1.7,'x',5);
  if(k===0){t.add(new T.SphereGeometry(1.22,18,8,0,7,0,Math.PI/2).scale(1.08,.72,1),c,0,0,0);t.box(.5,.42,.7,d,1.12,.34,0);t.cyl(.34,.34,.16,d,-.25,.86,.4);t.cyl(.3,.3,.12,d,-.2,.84,-.45)}
  else if(k===1){t.plan([[1.75,.55],[1.35,1.2],[-1.2,1.42],[-2.2,1.2],[-2.2,-1.2],[-1.2,-1.42],[1.35,-1.2],[1.75,-.55]],.72,.86,c,0,0,0,-.1);t.box(.7,.4,2.1,d,-2.3,.35,0);t.cyl(.36,.36,.18,d,-.35,.8,.55);t.box(.42,.34,.42,d,.5,.86,-.55);t.box(.05,.2,.28,'#1a2730',.72,.88,-.55)}
  else{t.plan([[1.9,.3],[1,1.05],[-1.7,1.1],[-2,.7],[-2,-.7],[-1.7,-1.1],[1,-1.05],[1.9,-.3]],.55,.72,c,0,0,0,-.15);t.box(.55,.42,.5,d,-.5,.72,.45);t.cyl(.12,.12,.42,'#22282b',-.5,1.05,.45);t.box(.05,.16,.3,'#29414b',-.2,.76,.45)}
  if(k<2){t.cyl(.035,.035,1.1,'#1d1d1b',.35,1.12,.5,'x',6);t.box(.42,.18,.14,'#26261f',-.15,1.1,.5)}for(const z of[-1,1])for(let q=0;q<3;q++)t.cyl(.05,.05,.26,'#2c2c26',.7-q*.16,.62,z*(k===1?1.22:.98),'x',6,.4);
  pennant(t,-1.5,.6,-.8,flag);const L=k===2?4.7:4.2;n.cyl(.1,.085,L,shade(c,.86),L/2,0,0,'x',12).cyl(.15,.15,.75,d,L*.55,0,0,'x',12).cyl(.12,.12,.3,'#2b2b27',L-.1,0,0,'x',12);if(k===2)for(let q=0;q<4;q++)n.box(.12,.34,.3,'#3b4348',1.3+q*.8,0,0);
  return{body:b.geo(),turret:t.geo(),barrel:n.geo(),ty:1.46,tx:k?-.1:.1,by:.36,bx:1.25,muz:L+1.3,h:2.4,el:.02}},
 art(c,g,flag){const k=tierOf(g),d=shade(c,.72),b=new Build(),t=new Build(),n=new Build();
  if(k===0){road(b,[0],.95,.62);b.box(.5,.3,1.7,d,0,.62,0);for(const z of[-1,1])b.box(3.2,.2,.18,c,-1.6,.34,z*.55,0,z*.22,.08);t.box(.07,1.05,1.9,c,.45,.25,0,0,0,.12);t.box(.9,.36,.4,d,-.1,.1,0);n.cyl(.12,.09,3.4,shade(c,.86),1.6,0,0,'x',12).cyl(.17,.17,.32,d,3.25,0,0,'x');b.box(.9,.4,.5,'#5d4d31',-2.3,.2,1.7).box(.9,.4,.5,'#54462d',-2.1,.6,1.7);return{body:b.geo(),turret:t.geo(),barrel:n.geo(),ty:.95,tx:0,by:.2,bx:.2,muz:3.6,h:1.8,el:.42}}
  running(b,6.4,1.4,7,.32);b.side([[-3.2,.5],[-3.3,1.55],[1,1.55],[3.3,.95],[3,.45]],2.25,c,0,.05,0,.04);for(const z of[-1.4,1.4])b.box(6.3,.07,.7,c,0,1.16,z);
  t.plan([[1.5,.95],[1.1,1.4],[-2,1.45],[-2,-1.45],[1.1,-1.4],[1.5,-.95]],1.25,.86,c,0,0,0,-.08);t.cyl(.34,.34,.15,d,-.5,1.3,.5);t.box(.7,.5,1.9,d,-2.15,.55,0);pennant(t,-1.6,1.1,-.9,flag);n.cyl(.13,.1,5.2,shade(c,.86),2.6,0,0,'x',12).cyl(.18,.18,.55,d,5.1,0,0,'x').cyl(.19,.19,.8,d,1.2,0,0,'x');
  return{body:b.geo(),turret:t.geo(),barrel:n.geo(),ty:1.6,tx:-.9,by:.62,bx:1.1,muz:6.4,h:3,el:.4}},
 at(c,g,flag){const k=tierOf(g),d=shade(c,.72),b=new Build(),t=new Build(),n=new Build();
  if(k===0){road(b,[0],.8,.45);for(const z of[-1,1])b.box(2.6,.14,.14,c,-1.3,.26,z*.4,0,z*.2,.06);t.box(.06,.72,1.5,c,.4,.16,0,0,0,.25);t.box(.7,.26,.3,d,-.1,.06,0);n.cyl(.08,.055,3,shade(c,.86),1.5,0,0,'x').cyl(.12,.12,.28,d,2.95,0,0,'x');return{body:b.geo(),turret:t.geo(),barrel:n.geo(),ty:.7,tx:0,by:.14,bx:.2,muz:3.2,h:1.3,el:.01}}
  jeep(b,c,d);t.cyl(.45,.45,.16,d,0,.08,0);t.box(.3,.5,.3,d,0,.35,0);n.box(1.5,.34,.3,c,.2,.08,-.32).box(1.5,.34,.3,c,.2,.08,.32);for(const z of[-.32,.32])n.cyl(.13,.13,.06,'#161616',.97,.08,z,'x');pennant(b,-1.9,1.9,-.7,flag);return{body:b.geo(),turret:t.geo(),barrel:n.geo(),ty:1.95,tx:-.6,by:.62,bx:0,muz:1.2,h:2.6,el:.05,rocket:1}},
 aa(c,g,flag){const k=tierOf(g),d=shade(c,.72),b=new Build(),t=new Build(),n=new Build();
  if(k===2){running(b,5.8,1.35,6,.34);b.side([[-2.9,.5],[-3,1.4],[2,1.4],[2.9,.95],[2.6,.45]],2.1,c,0,.05,0,.04);t.box(2.2,.8,2,c,0,.4,0);n.box(1.3,.6,.7,d,.3,0,0).cyl(.24,.24,.14,'#8fd2e4',1,0,0,'x',16)}
  else{b.box(6.4,.24,1.1,'#2b2b26',0,.85,0);road(b,[-2.4,-1.3,2.1],1.02,.52);b.side([[1.3,1],[1.3,2.6],[2.4,2.6],[2.95,1.75],[3.3,1.65],[3.3,1]],2.2,c,0,0,0,.04);b.box(.04,.62,1.8,'#1c2b33',2.72,2.2,0,0,0,.56);b.box(.8,.5,.05,'#1c2b33',1.85,2.2,1.12);b.box(4.2,.22,2.2,d,-1,1.1,0);t.cyl(.6,.6,.3,d,0,.15,0);t.box(.8,.6,.9,c,-.1,.5,0);
   if(k===1)for(const z of[-.55,.55])for(const y of[-.2,.2])n.cyl(.17,.17,2.5,'#83856f',.5,y,z,'x',10).cyl(.02,.17,.35,'#d8d3c0',1.9,y,z,'x',10);else for(const z of[-.3,.3])n.cyl(.06,.045,2.6,'#33332e',1.2,0,z,'x',8)}
  pennant(b,-2.6,1.2,-.8,flag);return{body:b.geo(),turret:t.geo(),barrel:n.geo(),ty:k===2?1.45:1.25,tx:-1.1,by:.7,bx:.1,muz:2.6,h:2.8,el:.62,rocket:k===1,sky:1}}};
function jeep(b,c,d){road(b,[-1.45,1.5],1,.48);b.side([[-2.35,.55],[-2.4,1.3],[-1.9,1.9],[.55,1.9],[1.05,1.35],[2.35,1.2],[2.45,.6]],2,c,0,0,0,.05);b.box(.05,.5,1.65,'#1a262c',.88,1.62,0,0,0,.72);for(const z of[-1.02,1.02])for(const x of[-.95,.05])b.box(.72,.36,.03,'#1a262c',x,1.6,z);b.box(.1,.3,1.5,d,2.48,.9,0);for(const z of[-.7,.7])b.box(.06,.16,.2,'#e2dcc0',2.48,1.05,z)}
function plane(c,bomber,g){const k=tierOf(g),b=new Build(),d=shade(c,.75),L=bomber?16:15;
 if(k===2){b.plan(bomber?[[4,0],[-3,9.5],[-5,8.6],[-3,4],[-4.6,2],[-3,0],[-4.6,-2],[-3,-4],[-5,-8.6],[-3,-9.5]]:[[7,0],[2,1.3],[-2,5],[-5,5.2],[-4.4,1.6],[-6,1.4],[-6,-1.4],[-4.4,-1.6],[-5,-5.2],[-2,-5],[2,-1.3]],.5,.93,c);b.add(new T.SphereGeometry(1.1,12,8).scale(2.1,.62,.8),bomber?d:'#20282c',2,.5,0);if(!bomber)for(const z of[-1.5,1.5])b.box(2.4,1.5,.1,d,-4.6,.9,z,z>0?.5:-.5);return b.geo()}
 const prof=(bomber?[[0,8],[.45,7.6],[.85,6],[1,3],[1,-4],[.6,-7],[.3,-8]]:[[0,8],[.18,7],[.55,4.6],[.8,2],[.85,-2],[.75,-6],[.55,-7]]).map(p=>new T.Vector2(p[0],p[1]));b.add(new T.LatheGeometry(prof,14),c,0,0,0,0,0,-Math.PI/2);b.add(new T.SphereGeometry(1,12,8).scale(1.7,.62,.5),'#18242b',bomber?5:3.8,.72,0);
 for(const s of[-1,1]){b.plan((bomber?[[2.2,.6],[.9,8.6],[-.9,8.6],[-1.4,.6]]:[[2.6,.6],[-2.6,5],[-4.4,5],[-4.2,.6]]).map(p=>[p[0],p[1]*s]),.16,.97,c,0,bomber?-.2:0,0);b.plan([[-4.9,.5],[-6.7,2.9],[-7.7,2.9],[-7.3,.5]].map(p=>[p[0],p[1]*s]),.12,.97,d,0,.1,0);b.side([[-4.6,.4],[-6.4,2.8],[-7.5,2.8],[-7.2,.4]],.12,d,0,0,s*(bomber?.1:.95));if(bomber){b.cyl(.62,.55,3.6,d,-3,1.05,s*1.5,'x',12);b.cyl(.5,.5,.2,'#151515',-1.150,1.05,s*1.5,'x',12)}else{b.box(4,.9,.7,c,0,-.15,s*.95);b.box(.1,.7,.55,'#101214',2.02,-.12,s*.95);b.cyl(.42,.42,.4,'#1b1a19',-7,0,s*.42,'x',12)}for(const q of bomber?[2.6,4,5.4]:[2.4,3.7])b.cyl(.12,.12,2.6,'#8e8f84',-1,-.45,s*q,'x',8)}
 return b.geo()}
function ship(c){const b=new Build(),d=shade(c,.8);b.plan([[62,0],[40,6.2],[-50,7],[-58,5.6],[-58,-5.6],[-50,-7],[40,-6.2]],8,1.06,c);b.box(30,7,9,d,2,11.5,0).box(13,6,8,c,8,18,0).box(11,1.300,8.3,'#1c2529',8.5,19.3,0).cyl(1,.4,17,d,1,29,0).box(1,.4,9,d,1,33,0).box(1,4,6,d,2.5,26,0).box(9,6,6,d,-13,17,0).cyl(1.6,1.3,5,'#2a2a2a',-13,22,0).box(16,6,10,c,-34,11,0);for(const x of[32,-48]){b.box(6,3.4,4.6,d,x,9.6,0);b.cyl(.3,.22,8,'#3a3f40',x+6,10.6,0,'x',8,.12)}return b.geo()}
function lander(c){const b=new Build(),d=shade(c,.75);b.side([[-6,-.5],[-6,1.7],[5,1.7],[5.6,.3],[4.6,-.5]],.3,c,0,0,-2).side([[-6,-.5],[-6,1.7],[5,1.7],[5.6,.3],[4.6,-.5]],.3,c,0,0,2);b.box(10.4,.2,4,d,-.6,-.2,0).box(.25,2.2,4,d,-6,.6,0).box(2,1.600,1.700,d,-4.9,1.9,.9);b.box(2.8,.16,3.6,c,6.4,-.25,0,0,0,-.24);return b.geo()}

/* ---- 兵士。関節ごとに部品を分ける ---- */
function soldierParts(u,arm,flag){const gear=shade(u,.62),skin='#a57c5c',boot='#231e19',up=new Build(),ar=new Build(),th=new Build(),sh=new Build();
 up.add(new T.CylinderGeometry(.205,.16,.5,10).scale(.78,1,1.06),u,0,.23,0);up.add(new T.SphereGeometry(.2,10,6).scale(.76,.5,1.12),u,0,.46,0);up.add(new T.CylinderGeometry(.215,.2,.32,10).scale(.86,1,1),gear,.01,.27,0).box(.1,.15,.12,shade(gear,.8),.17,.17,.12).box(.1,.15,.12,shade(gear,.8),.19,.17,-.05).side([[-.09,-.18],[-.11,.12],[-.04,.19],[.07,.19],[.07,-.18]],.3,shade(gear,.85),-.24,.3,0,.03).cyl(.06,.06,.32,shade(u,.8),-.24,.52,0,'z',7);
 up.cyl(.055,.055,.1,skin,.01,.53,0,'y',6);up.add(new T.SphereGeometry(.105,8,6).scale(1,1.18,.9),skin,.03,.65,0);up.add(new T.SphereGeometry(.15,10,6,0,7,0,1.75).scale(1.1,.95,1),gear,.01,.68,0);up.box(.09,.05,.17,'#15181a',.12,.67,0);up.box(.1,.09,.02,flag,0,.43,.24);
 // 銃を構えた両腕。原点は肩
 const limb=(b,x0,y0,z0,x1,y1,z1,r,c)=>{const v=new T.Vector3(x1-x0,y1-y0,z1-z0),l=v.length(),g=new T.CylinderGeometry(r*.85,r,l,6);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));b.add(g,c,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2)};
 limb(ar,0,0,.23,.1,-.2,.25,.06,u);limb(ar,.1,-.2,.25,.27,-.08,.1,.05,u);limb(ar,0,0,-.23,.24,-.16,-.17,.06,u);limb(ar,.24,-.16,-.17,.5,-.05,.03,.05,u);ar.box(.08,.07,.07,skin,.29,-.07,.09).box(.08,.07,.07,skin,.52,-.04,.03);
 ar.box(.42,.09,.05,'#1b1b1a',.36,0,.06).box(.26,.1,.045,'#23221f',.05,-.03,.06).cyl(.014,.014,.4,'#141414',.74,.015,.06,'x',5).box(.05,.17,.035,'#1b1b1a',.4,-.11,.06,0,0,.2).box(.13,.05,.04,'#111',.33,.075,.06);if(arm)ar.box(.36,.12,.12,'#2f3533',.38,.0,.06);
 th.cyl(.085,.075,.46,u,0,-.22,0,'y',7).box(.1,.13,.05,gear,.0,-.18,.09);sh.cyl(.07,.055,.36,shade(u,.92),0,-.17,0,'y',7).box(.1,.1,.11,gear,.045,.0,0).box(.27,.11,.11,boot,.05,-.39,0).cyl(.06,.06,.12,boot,0,-.32,0,'y',7);return[up,ar,th,sh].map(b=>b.geo())}

/* ---- 粒子(煙・炎・土ぼこり) ---- */
const PV=`attribute vec3 o;attribute vec4 q;attribute vec4 k;varying vec2 vU;varying vec4 vK;varying vec2 vA;varying float vD;void main(){vec4 m=viewMatrix*vec4(o,1.);float s=sin(q.y),c=cos(q.y);vec2 p=position.xy;vU=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+.5;m.xy+=p*q.x;vK=k;vA=vec2(q.z*smoothstep(1.,9.,-m.z),q.w);vD=p.y+.5;vD=vD*.6+.55;gl_Position=projectionMatrix*m;}`;
const PF=`uniform sampler2D map;uniform vec3 lit;varying vec2 vU;varying vec4 vK;varying vec2 vA;varying float vD;void main(){if(vU.x<0.||vU.y<0.||vU.x>1.||vU.y>1.)discard;vec4 t=texture2D(map,vU);float a=t.a*vA.x;if(a<.004)discard;vec3 smoke=vK.rgb*lit*t.r*vD;float h=clamp(vA.y,0.,2.);vec3 fire=mix(vec3(.75,.11,.01),vec3(2.6,1.15,.3),smoothstep(.3,1.2,t.r*t.a*(.35+h*.6)))*(.6+h*.55);float f=smoothstep(.0,.55,h*(.35+t.a));gl_FragColor=vec4(mix(smoke,fire,f),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-vK.a));}`;
class Puffs{constructor(max,lit){this.max=max;this.l=[];const g=this.g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);this.at={};for(const[k,n]of[['o',3],['q',4],['k',4]]){const a=this.at[k]=new T.InstancedBufferAttribute(new Float32Array(max*n),n);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a)}
  this.m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:PV,fragmentShader:PF,uniforms:{map:{value:tex.puff},lit:{value:lit}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));this.m.frustumCulled=false;this.m.renderOrder=5}
 // s0→s1:大きさ l:寿命 a:濃さ h:熱(0で煙、1以上で炎) add:光る度合い g:重力 dr:空気抵抗
 add(x,y,z,o){if(this.l.length>=this.max)this.l.shift();const c=o.c||SMOKE;this.l.push({x,y,z,vx:o.vx||0,vy:o.vy||0,vz:o.vz||0,s0:o.s0,s1:o.s1,l:o.l,t:0,a:o.a??.7,h:o.h||0,hd:o.hd??2.2,add:o.add||0,g:o.g||0,dr:o.dr??1.2,r:Math.random()*7,vr:rnd(-.5,.5),c})}
 step(dt,cam,wind){const f=cam.matrixWorldInverse.elements;for(const p of this.l){p.t+=dt;const k=Math.exp(-p.dr*dt);p.vx=p.vx*k+wind*dt*.5;p.vy=p.vy*k-p.g*dt;p.vz*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.r+=p.vr*dt;p.d=f[2]*p.x+f[6]*p.y+f[10]*p.z}
  this.l=this.l.filter(p=>p.t<p.l).sort((a,b)=>a.d-b.d);const{o,q,k}=this.at;this.l.forEach((p,i)=>{const u=p.t/p.l,h=p.h*Math.max(0,1-u*p.hd);o.setXYZ(i,p.x,p.y,p.z);q.setXYZW(i,p.s0+(p.s1-p.s0)*(1-(1-u)**2),p.r,p.a*Math.min(1,p.t*24+.3)*(1-u)**1.3,h);k.setXYZW(i,p.c.r,p.c.g,p.c.b,p.add)});o.needsUpdate=q.needsUpdate=k.needsUpdate=true;this.g.instanceCount=this.l.length}}
let SMOKE,DARK,WHITE;

const SKYF=`uniform vec3 top,hor,sun,sd;uniform float t;varying vec3 v;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.65));float s=max(dot(d,sd),0.);c+=sun*(pow(s,6.)*.22+pow(s,420.)*3.);vec2 p=d.xz/(y+.12)*1.15+t*.01;float k=smoothstep(.46,.8,fb(p));vec3 cl=mix(hor*.72,vec3(1.)*sun,.35+.5*fb(p*1.8+3.)+.25*s);c=mix(c,cl,k*.8*smoothstep(.02,.22,y));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

/* ---- 戦場 ----
   o:{t:地形,seed,sea:攻め手が海から来るか,atkL:左が攻め手か,col:[左,右]の国の色,kit:[左,右]の[[種類,世代,数],…],men:[左,右]の兵数,took,mark:[左,右]の印,calm} */
WU.scene3d=(host,o)=>{
 if(!G.THREE)return null;try{if(!T)init();if(!ren){ren=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});ren.outputColorSpace=T.SRGBColorSpace;ren.toneMapping=T.ACESFilmicToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.domElement.addEventListener('webglcontextlost',()=>{ren=null})}}catch{ren=null;return null}
 const R=ren,cv=R.domElement,rs=seeded(o.seed*7919+13),L=LOOK[o.t],dusk=o.seed%3===0&&o.t!=='a',scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.15,900),C=x=>new T.Color(x),K=[0,1];
 host.hidden=true;host.after(cv);SMOKE=C('#8d857b');DARK=C('#3a3531');WHITE=C('#d9d6cf');
 const top=C(dusk?'#4d5f86':L.top),hor=C(dusk?'#dda377':L.hor),sunC=C(dusk?'#ffb673':L.sun),sd=new T.Vector3(...(dusk?[.42,.36,.62]:[.3,.62,.55])).normalize();
 scene.fog=new T.FogExp2(hor,L.fog);R.toneMappingExposure=dusk?1.05:1;
 const sky=new T.Mesh(new T.SphereGeometry(700,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:top},hor:{value:hor},sun:{value:sunC},sd:{value:sd},t:{value:rs()*400}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:SKYF}));sky.renderOrder=-1;scene.add(sky);
 const sun=new T.DirectionalLight(sunC,dusk?4.2:3.8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-42,right:42,top:34,bottom:-34,near:10,far:190});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;scene.add(sun,sun.target);scene.add(new T.HemisphereLight(top.clone().lerp(hor,.55),C(L.g[2]),dusk?2.3:2.6));
 const flash=K.map(()=>{const l=new T.PointLight('#ffa850',0,46,1.6);scene.add(l);return l});

 /* 地面 */
 const as=o.atkL?-1:1,sx=o.seed%97*3.1,H=(x,z)=>{const r=Math.hypot(x*.8,z+6),a=fbm(x*.055+sx,z*.055+9,4)-.5,far=smooth(34,150,r);let h=a*L.amp*2+(fbm(x*.5+3,z*.5,2)-.5)*.22;h+=far*L.far*(.25+1.5*Math.pow(fbm(x*.014+sx,z*.014+3,5),1.6));if(o.t==='m')h+=far*Math.abs(fbm(x*.03,z*.03+sx,4)-.5)*46;if(o.t==='d')h+=smooth(16,50,r)*Math.abs(Math.sin(x*.05+z*.09+fbm(x*.02,z*.02)*6))*3.200;if(o.sea){const u=x*as;h=mix(h,-7,smooth(9,38,u))}return h};
 const stand=(x,z)=>Math.max(H(x,z),o.sea?-1.35:-99);
 {const n=150,S=380,g=new T.PlaneGeometry(S,S,n,n);g.rotateX(-Math.PI/2);const p=g.attributes.position,cs=new Float32Array(p.count*3),uv=g.attributes.uv,q=L.g.map(C),w=C('#b39b6e'),k=C('#fff');for(let i=0;i<p.count;i++){
   // 中央ほど細かく刻む
   const f=v=>{const u=v/(S/2);return Math.sign(u)*Math.pow(Math.abs(u),1.9)*S/2},x=f(p.getX(i)),z=f(p.getZ(i))-4,y=H(x,z);p.setXYZ(i,x,y,z);uv.setXY(i,x*.16,z*.16);
   const a=fbm(x*.09+40,z*.09,4),b=fbm(x*.3,z*.3+70,3);k.copy(q[0]).lerp(q[1],smooth(.38,.62,a)).lerp(q[2],smooth(.5,.68,b)*(o.t==='a'?.5:.85));if(o.t==='m'||o.t==='a'){const s=Math.abs(H(x+1,z)-y)+Math.abs(H(x,z+1)-y);k.lerp(C('#5d5a55'),smooth(.7,1.5,s)*.85);if(o.t==='m')k.lerp(C('#e6ebf0'),smooth(20,32,y+a*8))}if(o.sea)k.lerp(w,smooth(-4,9,x*as));k.multiplyScalar(.85+b*.3);k.toArray(cs,i*3)}
  g.setAttribute('color',new T.BufferAttribute(cs,3));g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,color:C('#fff').multiplyScalar(1.4),map:tex.ground,bumpMap:tex.bump,bumpScale:o.t==='a'?1.5:4,roughness:1}));m.receiveShadow=true;scene.add(m)}
 let water=null;if(o.sea){const g=new T.PlaneGeometry(500,500,90,90);g.rotateX(-Math.PI/2);water=new T.Mesh(g,new T.MeshStandardMaterial({color:C('#3f6470').lerp(hor,.25),emissive:hor,emissiveIntensity:.1,roughness:.3,metalness:.1,bumpMap:tex.bump,bumpScale:1.2,transparent:true,opacity:.9}));water.position.set(as*255,-.75,0);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*45,uv.getY(i)*24);scene.add(water)}

 /* 草木・岩・建物 */
 const mm=new M4(),qq=new T.Quaternion(),ee=new T.Euler(),pv=new T.Vector3(),sv=new T.Vector3(),cc=C('#fff');
 const wet=(x,z)=>o.sea&&H(x,z)<-.2;
 function scatter(geo,mat,n,place,shadow=true){const m=new T.InstancedMesh(geo,mat,n);let k=0;for(let i=0;i<n*6&&k<n;i++){const p=place();if(!p||wet(p[0],p[1]))continue;ee.set(p[5]||0,rs()*6.3,p[6]||0);m.setMatrixAt(k,mm.compose(pv.set(p[0],H(p[0],p[1])+(p[3]||0),p[1]),qq.setFromEuler(ee),sv.set(p[2],p[2]*(p[4]||1),p[2])));m.setColorAt(k,cc.setScalar(.72+rs()*.5));k++}m.count=k;m.castShadow=shadow;m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m}
 // 遠景に多く、カメラの通り道(手前)と戦いの中心は空ける
 const woods=(near)=>()=>{const x=mix(-60,110,rs()),z=mix(-95,34,rs());if(z>-15&&x<34)return rs()<near&&z<-7&&x>-4?[x,z,.8+rs()*.5]:null;if(z>9&&x<44)return null;return[x,z,.75+rs()*.75]};
 const card=(b,x,y,z,s,nx,ny,nz,col,rx,ry)=>{const g=new T.PlaneGeometry(s,s),n=g.attributes.normal,u=g.attributes.uv.array.slice();const v=new T.Vector3(nx,ny,nz).normalize(),q=b.u.length;g.rotateX(rx);g.rotateY(ry);const N=g.toNonIndexed();for(let i=0;i<6;i++)N.attributes.normal.setXYZ(i,v.x,v.y,v.z);b.add(N,col,x,y,z);const U=N.attributes.uv.array;b.u.length=q;for(let i=0;i<12;i++)b.u.push(U[i])};
 const forestTree=()=>{const t=new Build(),l=new Build(),h=10;t.cyl(.24,.05,h,'#4b3a2a',0,h/2,0,'y',7);for(let k=0;k<44;k++){const u=k/44,y=1.8+u*8.6,r=(1-u)*2.3+.25,a=k*2.4;card(l,Math.cos(a)*r*.55,y,Math.sin(a)*r*.55,r*1.5+.5,Math.cos(a),.7,Math.sin(a),shade('#4b6138',.75+u*.5),-.95,-a+Math.PI/2)}return[t.geo(),l.geo(),mats.needle]};
 const broadTree=(col,h)=>{const t=new Build(),l=new Build();t.cyl(.26,.12,h*.6,'#4d3f30',0,h*.3,0,'y',7);for(let k=0;k<4;k++)t.cyl(.1,.05,h*.35,'#4d3f30',Math.cos(k*1.6)*.7,h*.62,Math.sin(k*1.6)*.7,'y',5);for(let k=0;k<130;k++){const a=rs()*6.3,e=Math.acos(1-1.5*rs()),r=(1.6+rs()*.9)*h*.13,x=Math.cos(a)*Math.sin(e)*r*1.35,y=Math.cos(e)*r,z=Math.sin(a)*Math.sin(e)*r*1.35;card(l,x,h*.72+y,z,h*.17,x,y+.5,z,shade(col,.72+.35*(y/r+.5)),rs()*3,rs()*6)}return[t.geo(),l.geo(),mats.leaf]};
 const palm=()=>{const t=new Build(),l=new Build(),h=8;for(let k=0;k<8;k++)t.cyl(.2-k*.01,.18-k*.01,1.05,'#6a5941',Math.sin(k*.16)*k*.12,k+.5,0,'y',7);const x0=Math.sin(1.28)*.95;for(let k=0;k<11;k++){const a=k*.571,c=Math.cos(a),s=Math.sin(a);for(let q=0;q<4;q++)card(l,x0+c*(q*.8+.4),h+.35-q*q*.17,s*(q*.8+.4),1.25,c*.3,1,s*.3,shade('#59723a',.8+q*.08),-1.350+q*.12,-a+Math.PI/2)}return[t.geo(),l.geo(),mats.needle]};
 const addTree=(tr,n,near)=>{const st=[];const pl=woods(near),m=scatter(tr[0],mats.prop,n,()=>{const p=pl();return p}),f=new T.InstancedMesh(tr[1],tr[2],n);for(let i=0;i<m.count;i++){m.getMatrixAt(i,mm);f.setMatrixAt(i,mm);f.setColorAt(i,cc.setScalar(.75+rs()*.5))}f.count=m.count;f.castShadow=true;f.frustumCulled=false;scene.add(f)};
 if(o.t==='f')addTree(forestTree(),130,.3);if(o.t==='p')addTree(broadTree('#66743a',7),34,0);if(o.t==='j'){addTree(palm(),50,.2);addTree(broadTree('#4c6a2f',10),75,.12)}if(o.t==='a')addTree(forestTree(),26,0);if(o.t==='m')addTree(forestTree(),34,0);if(o.t==='c')addTree(broadTree('#5c6238',6),8,0);
 {const b=new Build();b.cyl(.2,.13,3,'#2e261f',0,1.5,0,'y',6).cyl(.02,.12,.8,'#2e261f',.1,3.200,0,'y',5).cyl(.07,.03,1.4,'#2e261f',.45,2.4,.1,'x',5,.7);if('fjpm'.includes(o.t))scatter(b.geo(),mats.prop,o.t==='p'?7:16,()=>{const x=mix(-14,34,rs()),z=[-4.2,-10.5,-17.5][rs()*3|0]+(rs()-.5)*1.6;return[x,z,.7+rs()*.6,0,1,(rs()-.5)*.3]})}
 {const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.7+.6*fbm(x*1.6+5,y*1.6+z*1.6+5,3);p.setXYZ(i,x*k,y*k*.72,z*k)}g.computeVertexNormals();const c=C({d:'#a98658',a:'#9aa3ab',m:'#78736a'}[o.t]||'#6f695c');const cs=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)c.toArray(cs,i*3);g.setAttribute('color',new T.BufferAttribute(cs,3));
  scatter(g,mats.prop,{m:170,d:46,a:46,c:20}[o.t]||34,()=>{const x=mix(-45,90,rs()),z=mix(-70,24,rs()),c=z>-16&&z<10&&x<30;return z>6&&x<20?null:[x,z,c?.18+rs()*.4:.4+rs()*rs()*(o.t==='m'?5:2),-.1]})}
 if('pfjmc'.includes(o.t)){const b=new Build(),c1={p:'#8b8347',f:'#59612e',j:'#566132',m:'#77744a',c:'#6a6a3c'}[o.t],v=[],cl=[],nn=[];for(let k=0;k<9;k++){const a=k*.7,r=.03+rs()*.14,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.22+rs()*.34,bx=Math.cos(a)*h*.45,bz=Math.sin(a)*h*.45,w=.022;v.push(x-w,0,z,x+w,0,z,x+bx,h,z+bz);const p=C(shade(c1,.8)),q=C(c1);cl.push(p.r,p.g,p.b,p.r,p.g,p.b,q.r,q.g,q.b);for(let i=0;i<3;i++)nn.push(0,1,0)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(v),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(nn),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(cl),3));
  scatter(g,mats.grass,{c:500,m:2400}[o.t]||7500,()=>{const x=mix(-42,34,rs()),z=mix(-30,17,rs());return fbm(x*.3,z*.3+70,3)>.57?null:[x,z,.45+rs()*rs()*1.1]},false)}
 if(o.t==='c'){// 壊れた街。1階分・1部屋分の箱を積み、上の角ほど欠けさせる
  const b=new Build(),lots=[];for(let x=-26;x<100;x+=15)lots.push([x+rs()*3,-25-rs()*3],[x+rs()*4,-46-rs()*5]);for(let z=-14;z<34;z+=15)lots.push([50+rs()*4,z],[70+rs()*6,z+5]);lots.push([36,20],[-46,-12]);
  for(const[x,z]of lots){const nx=2+(rs()*3|0),nz=2+(rs()*2|0),ny=2+(rs()*(x>40||z<-40?8:5)|0),tone=shade(['#b5a78f','#9f9a90','#a98b72','#8f8d86','#b8ae9c'][rs()*5|0],.8+rs()*.3),cx=rs()<.5?0:nx,cz=rs()<.5?0:nz,dm=rs()*1.1;for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){const cut=ny-Math.max(0,(dm-Math.hypot((i-cx)/nx,(k-cz)/nz)*.8)*ny*1.3)-rs()*.8;for(let j=0;j<ny;j++){if(j>cut)continue;if(i>0&&i<nx-1&&k>0&&k<nz-1&&j<cut-2)continue;const q=b.u.length;b.box(3.5,3.2,3.5,shade(tone,(j>cut-1?.62:.95)+rs()*.12),x+(i-nx/2)*3.5,j*3.2+1.4,z+(k-nz/2)*3.5);const f=new T.BoxGeometry(1,1,1).toNonIndexed().attributes.uv.array;b.u.length=q;for(let e=0;e<f.length;e+=2){const roof=e>=24&&e<48;b.u.push(roof?.02+f[e]*.1:f[e],roof?.3+f[e+1]*.1:f[e+1])}}}}
  const m=new T.Mesh(b.geo(),mats.wall);m.castShadow=m.receiveShadow=true;scene.add(m);const r=new Build();r.box(1,.5,.7,'#867d70').box(.5,.4,1,'#73695d',.5,.1,.3,.4,.3,.2).box(.06,.06,1.6,'#4b3a30',.1,.4,0,.3,.6,0);scatter(r.geo(),mats.prop,150,()=>{const x=mix(-30,60,rs()),z=mix(-30,10,rs());if(z>-13&&rs()<.75)return null;return[x,z,.3+rs()*1.1,-.05,1,rs()*.6,rs()*.6]})}
 // 守る側の土のうと、対戦車障害物
 const ds=-as;{const b=new Build();for(let j=0;j<4;j++)for(let i=0;i<7-(j%2);i++)b.add(new T.SphereGeometry(.3,7,5).scale(.62,.42,1),shade('#8f7f5c',.8+rs()*.3),0,.1+j*.2,(i-3+(j%2)*.5)*.52);const g=b.geo();for(let i=0;i<7;i++){const z=-14+i*3.4+rs(),x=ds*(6+rs()*2.5),m=new T.Mesh(g,mats.prop);if(wet(x,z))continue;m.position.set(x,H(x,z)-.05,z);m.rotation.y=(rs()-.5)*.5;m.castShadow=m.receiveShadow=true;scene.add(m)}
  const h=new Build(),q=Math.PI/4;h.box(1.9,.13,.13,'#4a3c31',0,.55,0,0,0,q).box(1.9,.13,.13,'#41352b',0,.55,0,0,0,-q).box(1.9,.13,.13,'#4a3c31',0,.55,0,0,q*2,q);const hg=h.geo();for(let i=0;i<6;i++){const z=-15+i*4+rs()*2,x=ds*(1+rs()*3)-(o.sea?-as*2:0),m=new T.Mesh(hg,mats.prop);m.position.set(x,H(x,z),z);m.rotation.y=rs()*3;m.castShadow=true;scene.add(m)}}

 /* 煙・破片・焦げ跡・曳光弾 */
 const lit=C('#fff').lerp(sunC,.5).multiplyScalar(dusk?.8:1),fx=new Puffs(560,lit);scene.add(fx.m);const later=[],wind=rs()<.5?1.2:-1.2,after=(t,f)=>later.push([t,f]);
 const mkI=(g,m,n)=>{const x=new T.InstancedMesh(g,m,n);x.count=0;x.frustumCulled=false;x.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(x);return x};
 const chunks=[],chunkI=mkI(new Build().add(new T.IcosahedronGeometry(.13,0).scale(1.2,.7,.9),L.g[2]).geo(),mats.prop,150);chunkI.castShadow=true;
 const tracers=[],tracerI=mkI(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:C('#ff9a3c').multiplyScalar(1.7),transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false}),90);tracerI.renderOrder=6;
 const scorchG=new T.PlaneGeometry(1,1,5,5);scorchG.rotateX(-Math.PI/2);const scorchM=new T.MeshBasicMaterial({map:tex.scorch,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),scorches=[];
 function scorch(x,z,s){if(wet(x,z))return;const g=scorchG.clone(),p=g.attributes.position,a=rnd(6.3),c=Math.cos(a)*s,d=Math.sin(a)*s;for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getZ(i),X=x+u*c-v*d,Z=z+u*d+v*c;p.setXYZ(i,X,H(X,Z)+.05,Z)}const m=new T.Mesh(g,scorchM);m.renderOrder=1;scene.add(m);scorches.push(m);if(scorches.length>34){const q=scorches.shift();scene.remove(q);q.geometry.dispose()}}
 let shake=0,li=0;const dust=C(L.g[2]).lerp(C(L.g[0]),.5).multiplyScalar(1.25);
 function light(x,y,z,p){const l=flash[li++%2];l.position.set(x,y,z);l.intensity=p}
 // 爆発。k=大きさ、fire=炎の量
 function blast(x,z,k=1,fire=1,y){const w=wet(x,z),g=y??stand(x,z),d=cam.position.distanceTo(pv.set(x,g,z));shake=Math.max(shake,k*clamp(10/d,.08,.8));light(x,g+1.5*k,z,(420*k*fire+80)*smooth(1,14,d));SND.boom(clamp(k*.5*clamp(26/d,.35,1.3),.15,1));
  for(let i=0;i<7*fire;i++)fx.add(x+rnd(-.6,.6)*k,g+rnd(.3,1.3)*k,z+rnd(-.6,.6)*k,{vx:rnd(-4,4)*k,vy:rnd(1,6)*k,vz:rnd(-4,4)*k,s0:1.1*k,s1:rnd(3,5)*k,l:rnd(.5,1),h:1.5,hd:1.25,a:.95,add:.15,dr:3,c:DARK});
  fx.add(x,g+.8*k,z,{s0:3*k,s1:6*k,l:.13,h:2,hd:.4,a:.85,add:.45});
  for(let i=0;i<12;i++){const a=rnd(6.3),v=rnd(1,5)*k;fx.add(x,g+.2,z,{vx:Math.cos(a)*v,vy:rnd(5,14)*Math.sqrt(k),vz:Math.sin(a)*v,s0:.5*k,s1:rnd(1.8,3.6)*k,l:rnd(.9,1.8),a:.85,h:1.1,hd:7,g:10,dr:.9,c:w?WHITE:dust})}
  for(let i=0;i<6;i++)fx.add(x+rnd(-1,1)*k,g+rnd(.6,2)*k,z+rnd(-1,1)*k,{vx:rnd(-1,1),vy:rnd(1.5,3.6),vz:rnd(-1,1),s0:1.6*k,s1:rnd(4.5,7.5)*k,l:rnd(2,3.8),a:.5,h:.9,hd:9,c:w?WHITE:i%2?DARK:SMOKE});
  if(!w){for(let i=0;i<10*k;i++)chunks.push({x,y:g+.2,z,vx:rnd(-7,7)*k,vy:rnd(5,14),vz:rnd(-7,7)*k,r:rnd(6),w:rnd(4,16),s:rnd(.35,1.5),t:0});scorch(x,z,rnd(3.6,5)*k)}
  for(const q of men[0].concat(men[1]))if(!q.dead&&!q.fly&&Math.hypot(q.x-x,q.z-z)<4*k)q.duck=rnd(.5,1.1)}
 function shot(a,b,w=.032,v=190){if(tracers.length<90){const d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1;tracers.push({a,d:[(b[0]-a[0])/d,(b[1]-a[1])/d,(b[2]-a[2])/d],s:0,n:d,w,v,l:w>.06?5:2.6})}}

 /* 部隊 */
 const uni=o.col.map((c,i)=>'#'+C(UNIFORM[o.t]).lerp(C(c),i?.2:.07).getHexString()),hull=o.col.map((c,i)=>'#'+C(ARMOR[o.t]).lerp(C(c),i?.2:.05).getHexString());
 const total=Math.max(1,...o.men),cnt=o.men.map(m=>m<=0?0:Math.round(clamp(46*Math.pow(m/total,.6),10,46))),geos=[];
 let front=0,over=false,winL=true;
 const face=s=>s?-1:1;// 進む向き
 const LANES=[-1,4.9,-7.5,-13.5],REAR=[-10.5,-4.2,-16,-7.5],lane=z=>{for(const q of LANES)if(Math.abs(z-q)<2)return q+(z<q?-2:2);return z};
 const men=K.map(s=>Array.from({length:cnt[s]},(_,i)=>{const row=i%4,oz=lane(mix(-15,7.5,(i*.618+rs()*.12)%1)),ox=row*2.7+rs()*2.2,x=-face(s)*(11+ox+(o.atkL===!s?4+rs()*4:0));return{s,ox,oz,x,z:oz+rs()*.8-.4,y:0,yaw:s?Math.PI:0,tx:x,next:rs()*.8,ph:rs()*7,sp:4+rs()*1.6,duck:0,dead:0,fire:rs()*2,pose:[.92,.1,0,0,0,0],style:rs(),fly:null}}));
 const parts=K.map(s=>{const lv=(o.kit[s].find(k=>k[0]==='inf')||[0,1])[1],g=soldierParts(uni[s],lv>=5,o.col[s]);geos.push(...g);return g.map((x,i)=>{const m=mkI(x,mats.man,Math.max(1,cnt[s]*(i<2?1:2)));m.castShadow=true;return m})});
 const vehs=K.map(()=>[]),air=K.map(()=>[]);
 const drawn=K.map(s=>o.kit[s].filter(k=>MODEL[k[0]]));
 K.forEach(s=>{const ks=drawn[s],q=[];for(const[c,g,n]of ks){const v=clamp(Math.round(Math.sqrt(n)*.16*(c==='arm'?1.5:1)),1,c==='arm'?4:2);for(let i=0;i<v;i++)q.push([c,g,i])}q.sort((a,b)=>a[2]-b[2]);const made={},used=[0,0];
  q.slice(0,7).forEach(([c,g],i)=>{const key=c+tierOf(g),m=made[key]=made[key]||MODEL[c](hull[s],g,o.col[s]),v={s,c,m,g:new T.Group(),dead:0,cool:rs()*2.2+.5,rec:0,aim:0,smoke:0};v.body=new T.Mesh(m.body,mats.veh);v.tur=new T.Group();v.tur.position.set(m.tx,m.ty,0);const tm=new T.Mesh(m.turret,mats.veh);v.bar=new T.Mesh(m.barrel,mats.veh);v.bar.position.set(m.bx,m.by,0);v.bar.rotation.z=m.el;v.tur.add(tm,v.bar);v.g.add(v.body,v.tur);v.g.traverse(x=>{x.castShadow=x.receiveShadow=true});
   const back=c==='art'?13:c==='aa'?10:c==='at'?6:1,far=back>8?1:0;v.oz=(far?REAR:LANES)[used[far]++%4];v.ox=back+(i%3)*1.6;v.x=-face(s)*(12+v.ox+(o.atkL===!s?4:0));v.z=v.oz;v.yaw=s?Math.PI:0;scene.add(v.g);vehs[s].push(v)});
  for(const k in made)geos.push(made[k].body,made[k].turret,made[k].barrel);
  for(const[c,g]of o.kit[s])if(c==='ftr'||c==='bmb'){const m=new T.Mesh(plane(C(hull[s]).lerp(C('#8d979e'),.6).getStyle(),c==='bmb',g),mats.veh);m.visible=false;m.castShadow=true;scene.add(m);geos.push(m.geometry);air[s].push({c,m,s,wait:rs()*1.6+(c==='bmb'?.6:0)+s*1.1,t:-1})}});
 const seaCraft=[];if(o.sea){const sc=shade('#7d888c',.9),lg=lander(sc);geos.push(lg);for(let i=0;i<4;i++){const m=new T.Mesh(lg,mats.veh);m.position.set(as*(25+rs()*7),-.65,-17+i*7.3);m.rotation.y=(o.atkL?0:Math.PI)+(rs()-.5)*.16;m.castShadow=m.receiveShadow=true;m.userData.p=rs()*6;scene.add(m);seaCraft.push(m)}if(o.navy){const g=ship(sc);geos.push(g);for(const[u,z,a]of[[120,-95,.9],[150,-20,1.7],[170,70,1.4]]){const m=new T.Mesh(g,mats.veh);m.position.set(as*u,-2.5,z);m.rotation.y=a;scene.add(m);seaCraft.push(m);m.userData.p=0}}}
 // 遠くの火災の煙
 const plumes=[[38,-34,1.7],[62,2,2.2],[22,-52,1.8]].map(([x,z,k])=>({x,z,k,t:0}));for(const p of plumes)for(let i=0;i<9;i++)fx.add(p.x+wind*i*.7+rnd(-1,1),H(p.x,p.z)+i*2.3,p.z,{vy:2,s0:3+i*.8,s1:9+i,l:rnd(3,7),a:.42,c:DARK,dr:.05});
 let flagM=null,flagT=0;
 const snow=o.t==='a'?(()=>{const n=700,m=mkI(new T.IcosahedronGeometry(.035,0),new T.MeshBasicMaterial({color:'#fff'}),n),p=Array.from({length:n},()=>[rnd(-22,22),rnd(14),rnd(-22,22)]);m.count=n;return dt=>{p.forEach((q,i)=>{q[1]-=dt*1.8;q[0]+=dt*wind*2;if(q[1]<0)q[1]+=14;if(Math.abs(q[0])>22)q[0]*=-.98;m.setMatrixAt(i,mm.makeTranslation(cam.position.x+q[0],cam.position.y-6+q[1],cam.position.z+q[2]))});m.instanceMatrix.needsUpdate=true}})():null;

 const alive=l=>l.filter(x=>!x.dead),pick=l=>l[Math.random()*l.length|0];
 function wreck(v){v.dead=1;const y=stand(v.x,v.z);blast(v.x,v.z,1.5,1.5,y+.8);after(.18,()=>blast(v.x+rnd(-1,1),v.z+rnd(-1,1),.8,1.2,y+1.4));v.g.traverse(m=>{if(m.isMesh)m.material=mats.burnt});v.pop={vy:rnd(6,10),vx:rnd(-2,2),vz:rnd(-2,2),w:rnd(-3,3),y:v.m.ty,x:v.m.tx,z:0,on:v.c==='arm'||v.c==='art'};v.body.rotation.z=rnd(-.06,.06)}
 function kill(q,quiet){q.dead=.001;q.back=Math.random()<.5?1:-1;if(!quiet&&Math.random()<.42){const x=q.x+rnd(-1.4,1.4),z=q.z+rnd(-1.4,1.4);blast(x,z,rnd(.6,.95),.7);const d=Math.hypot(q.x-x,q.z-z)||1;q.fly={vx:(q.x-x)/d*rnd(2,4.5),vy:rnd(3,6),vz:(q.z-z)/d*rnd(2,4.5)}}else if(!wet(q.x,q.z))fx.add(q.x,stand(q.x,q.z)+1,q.z,{vx:-face(q.s)*1.5,vy:.6,s0:.2,s1:.9,l:.4,a:.4,c:dust})}
 const want=[0,0],muzzle=(x,y,z,dx,dy,dz,k)=>{fx.add(x,y,z,{s0:.5*k,s1:1.2*k,l:.07,h:2,hd:.3,a:.9,add:.55});if(k>1){for(let i=0;i<4;i++)fx.add(x+dx*i*.5,y+dy*i*.5,z+dz*i*.5,{vx:dx*7,vy:dy*7+.5,vz:dz*7,s0:.8,s1:2.4*k*.6,l:.16,h:1.8,hd:.9,a:.85,add:.4});for(let i=0;i<6;i++)fx.add(x+dx*i*.4,y+dy*i*.4,z+dz*i*.4,{vx:dx*rnd(2,9),vy:rnd(.4,1.4),vz:dz*rnd(2,9)+rnd(-1,1),s0:.8,s1:rnd(2.5,4),l:rnd(1,2),a:.5,h:1.2,hd:9,dr:2.4,c:SMOKE});light(x,y,z,210)}};

 function stepMen(dt,now){for(const s of K){const f=face(s),foe=alive(men[1-s]),ft=alive(vehs[1-s]),lose=over&&(winL?s===1:s===0),won=over&&!lose,P=parts[s];men[s].forEach((q,i)=>{const p=q.pose;let g=[.92,.08,.05,-.1,-.05,-.1];
   if(q.dead){q.dead+=dt;if(q.fly){q.x+=q.fly.vx*dt;q.z+=q.fly.vz*dt;q.y+=q.fly.vy*dt;q.fly.vy-=14*dt;if(q.y<=0){q.y=0;q.fly=null}}g=[.13,q.back*1.5,-q.back*1.4+.1,-.25,-q.back*1.5-.12,-.5]}
   else{q.next-=dt;q.duck=Math.max(0,q.duck-dt);
    if(q.next<=0){q.next=rnd(.9,2.4);q.tx=lose?q.x-f*rnd(14,22):won?front+f*(9-q.ox)*1.1:front-f*(9.5+q.ox)+rnd(-.8,.8);q.style=Math.random()}
    const dx=q.tx-q.x,run=Math.abs(dx)>.7&&(!q.duck||lose),wade=wet(q.x,q.z);
    if(run){const v=q.sp*(wade?.5:lose?1.15:1),d=Math.sign(dx);q.x+=d*Math.min(Math.abs(dx),v*dt);q.ph+=dt*v*2;const tg=d>0?0:Math.PI;q.yaw+=(tg-q.yaw)*Math.min(1,dt*7);const a=Math.sin(q.ph),b=Math.cos(q.ph);g=[.88+Math.abs(b)*.05,.42,a*.95+.25,-.35-Math.max(0,b)*1.25,-a*.95+.25,-.35-Math.max(0,-b)*1.25];if(!wade&&Math.random()<dt*1.2)fx.add(q.x,stand(q.x,q.z)+.1,q.z,{s0:.2,s1:.9,l:.6,a:.25,c:dust})}
    else{q.yaw+=((s?Math.PI:0)-q.yaw)*Math.min(1,dt*7);if(won){g=[.92,-.04,.12,-.05,-.12,-.05]}else if(q.duck||q.style<.28)g=[.17,1.42,-1.42,-.1,-1.55,-.35];else if(q.style<.78)g=[.5,.16,1.45,-1.5,-.12,-1.45];else g=[.8,.2,.55,-.6,-.4,-.35];
     q.fire-=dt;if(!won&&!lose&&!q.duck&&q.fire<=0&&(foe.length||ft.length)){q.burst=(q.burst||0)+1;q.fire=q.burst%4?.1:rnd(.5,1.9);const e=foe.length?pick(foe):pick(ft),y=stand(q.x,q.z)+p[0]+.45*Math.cos(p[1]),mx=q.x+f*(.95+.45*Math.sin(p[1])),b=[e.x+rnd(-1.5,1.5),stand(e.x,e.z)+rnd(.1,1.3),e.z+rnd(-1.5,1.5)];muzzle(mx,y,q.z-.06*f,f,0,0,.62);if(q.burst%2)shot([mx,y,q.z],b);if(Math.random()<.3)after(.12,()=>fx.add(b[0],stand(b[0],b[2])+.1,b[2],{vy:2.4,s0:.15,s1:.8,l:.45,g:5,a:.6,c:wet(b[0],b[2])?WHITE:dust}));if(Math.random()<.35)SND.gun()}}}
   const r=q.dead?9:11;for(let j=0;j<6;j++)p[j]+=(g[j]-p[j])*Math.min(1,dt*(Math.abs(g[j]-p[j])>1.2?14:r));
   const y=stand(q.x,q.z)+q.y,root=RM.makeRotationY(-q.yaw+(q.dead?q.ph*.1:0)).setPosition(q.x,y,q.z);
   HM.multiplyMatrices(root,mm.makeRotationZ(-p[1]).setPosition(0,p[0],0));P[0].setMatrixAt(i,HM);P[1].setMatrixAt(i,AM.multiplyMatrices(HM,mm.makeRotationZ(q.dead?-.9:p[1]*.86+(p[1]>1?.06:0)).setPosition(.02,.46,0)));
   for(const k of K){HM.multiplyMatrices(root,mm.makeRotationZ(p[2+k*2]).setPosition(0,p[0],k?-.1:.1));P[2].setMatrixAt(i*2+k,HM);P[3].setMatrixAt(i*2+k,AM.multiplyMatrices(HM,mm.makeRotationZ(p[3+k*2]).setPosition(0,-.44,0)))}});
  P.forEach((m,j)=>{m.count=men[s].length*(j<2?1:2);m.instanceMatrix.needsUpdate=true})}}
 const RM=new M4(),HM=new M4(),AM=new M4(),up=new T.Vector3(0,1,0),nv=new T.Vector3();
 function stepVeh(dt,t){for(const s of K){const f=face(s),lose=over&&(winL?s===1:s===0),won=over&&!lose,foe=alive(vehs[1-s]),fm=alive(men[1-s]);for(const v of vehs[s]){
   if(v.dead){v.smoke-=dt;const y=stand(v.x,v.z);if(v.smoke<=0){v.smoke=.13;fx.add(v.x+rnd(-.8,.8),y+1.6,v.z+rnd(-.6,.6),{vy:rnd(2,3.4),vx:rnd(-.3,.3),s0:1,s1:rnd(4,6.5),l:rnd(2.4,3.8),a:.55,c:DARK,dr:.3});fx.add(v.x+rnd(-1,1),y+rnd(1.1,1.7),v.z+rnd(-.6,.6),{vy:rnd(1.5,3),s0:.9,s1:1.6,l:rnd(.35,.6),h:1.3,hd:.9,a:.9,add:.6})}
    if(v.pop&&v.pop.on){const p=v.pop;p.vy-=13*dt;p.y+=p.vy*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;const fl=Math.abs(p.z)>1.7?.35:v.m.ty+.05;if(p.y<fl){p.y=fl;p.on=false;v.tur.rotation.x=rnd(-.35,.35)}else{v.tur.rotation.y+=p.w*dt;v.tur.rotation.z+=p.w*.35*dt}v.tur.position.set(p.x,p.y,p.z)}continue}
   const tx=lose?v.x-f*20:won?front+f*(6-v.ox*.6):front-f*(11.5+v.ox),d=clamp(tx-v.x,-1,1),mv=(v.c==='arm'?4:2.7)*d;v.v=mix(v.v||0,mv,Math.min(1,dt*2));v.x+=v.v*dt;
   if(Math.abs(v.v)>.7&&Math.random()<dt*14)fx.add(v.x-Math.sign(v.v)*3,stand(v.x,v.z)+.3,v.z+(Math.random()<.5?-1.3:1.3),{vx:-v.v*.3,vy:rnd(.4,1.2),s0:.7,s1:rnd(2,3.4),l:rnd(.9,1.7),a:.32,c:wet(v.x,v.z)?WHITE:dust});
   v.cool-=dt;const e=v.tg&&!v.tg.dead?v.tg:(v.tg=foe.length&&Math.random()<.75?pick(foe):fm.length?pick(fm):foe.length?pick(foe):null);if(e&&!over){const a=Math.atan2(-(e.z-v.z),(e.x-v.x)*f)*(s?-1:1);v.aim=mix(v.aim,clamp(a,-1,1),Math.min(1,dt*2.2))}
   if(!over&&v.cool<=0&&e&&t>.3){v.cool=v.c==='aa'?rnd(.9,1.6):rnd(1.8,3.2);v.rec=1;v.g.updateMatrixWorld(true);const a=pv.set(v.m.muz-v.m.bx,0,0).applyMatrix4(v.bar.matrixWorld).toArray(),b=nv.set(1,0,0).transformDirection(v.bar.matrixWorld).toArray();muzzle(...a,...b,v.c==='at'?1.300:2);SND.cannon();shake=Math.max(shake,.16*clamp(16/cam.position.distanceTo(pv),.2,1));if(v.c!=='aa')fx.add(a[0],stand(a[0],a[2])+.3,a[2],{s0:1,s1:4,l:1.2,a:.35,c:dust});
    const hit=[e.x+rnd(-2.5,2.5),0,e.z+rnd(-2.5,2.5)];hit[1]=stand(hit[0],hit[2])+.8;if(v.m.sky)shot(a,[a[0]+b[0]*90,a[1]+b[1]*90,a[2]+b[2]*90],.07,140);else if(v.c==='art')after(.8,()=>blast(hit[0],hit[2],rnd(1,1.4),1));else{shot(a,hit,.08,v.m.rocket?75:170);after(.16,()=>blast(hit[0],hit[2],rnd(.7,1),1));v.tg=null}
    if(v.m.rocket)for(let i=0;i<8;i++)fx.add(a[0]-b[0]*i*.6,a[1]-b[1]*i*.6,a[2],{vx:-b[0]*4,vy:rnd(1),s0:.6,s1:2.5,l:1.3,a:.5,c:WHITE})}
   v.rec=Math.max(0,v.rec-dt*2.4);const y=stand(v.x,v.z),n=nv.set(stand(v.x-2.4,v.z)-stand(v.x+2.4,v.z),4.8,stand(v.x,v.z-1.4)*1.7-stand(v.x,v.z+1.4)*1.7).normalize();qq.setFromUnitVectors(up,n);v.g.quaternion.setFromAxisAngle(up,s?Math.PI:0).premultiply(qq);v.g.position.set(v.x-f*v.rec**3*.18,y+Math.abs(Math.sin(t*17+v.oz))*.02*Math.abs(v.v),v.z);v.tur.rotation.y=v.aim;v.bar.position.x=v.m.bx-v.rec**2*.55}}}
 function stepAir(dt){for(const s of K)for(const a of air[s]){if(a.t<0){a.m.visible=false;a.wait-=dt;if(a.wait<=0&&!over){a.t=0;a.z=rnd(-16,-2);a.h=a.c==='bmb'?rnd(15,19):rnd(17,25);a.b=0;SND.jet()}continue}
   a.t+=dt;const f=face(s),v=a.c==='bmb'?58:88,x=-f*95+f*v*a.t;a.m.visible=true;a.m.position.set(x,a.h+Math.max(0,(x*f-8)*.16),a.z);a.m.rotation.set(Math.sin(a.t*2)*.25,s?Math.PI:0,x*f>8?.15:0,'YXZ');if(Math.random()<dt*40)fx.add(x-f*7.500,a.m.position.y,a.z,{s0:.5,s1:1.8,l:.7,a:.18,c:SMOKE});
   if(x*f>-24&&a.b<(a.c==='bmb'?6:2)&&x*f>-24+a.b*4){const bx=front+f*(11+a.b*3.200),z=a.z+rnd(-3,3);after(.5,()=>blast(bx,z,a.c==='bmb'?rnd(1.5,2):1.1,1.5));a.b++}
   if(x*f>230){a.t=-1;a.wait=rnd(.8,2.4)}}}
 // 失った割合に合わせて倒す。早送りでは静かにまとめて減らす
 let shell=.4;function losses(dt,st){[st.al,st.ar].forEach((pw,s)=>{const M=alive(men[s]),m0=men[s].length,need=M.length-Math.max(st.mf[s]>0?1:0,Math.ceil(m0*st.mf[s]));let n=need>0?Math.max(1,Math.ceil(need*dt*5)):0;if(over)n=Math.max(0,need);while(n-->0&&M.length)kill(M.splice(Math.random()*M.length|0,1)[0],n>1);const V=alive(vehs[s]),k=V.length-Math.round(vehs[s].length*pw);if(k>0)wreck(V.sort((a,b)=>(b.c==='arm')-(a.c==='arm')||a.ox-b.ox)[0])});
  shell-=dt;if(shell<=0&&!over){const s=Math.random()<.5?0:1,by=o.kit[1-s].some(k=>k[0]==='art'||k[0]==='nav');shell=rnd(.25,.7)*(by?.8:1.7);const x=front-face(s)*rnd(3,24),z=rnd(-20,5);if(Math.hypot(x-cam.position.x,z-cam.position.z)>8)blast(x,z,rnd(.7,by?1.5:1),.8)}}
 /* カメラ。自軍の後ろから敵を望む位置を基本に、低い位置と敵寄りの横を挟む */
 const cp=new T.Vector3(),ct=new T.Vector3(),SH=[u=>[[front-34+u*6,5.6-u*1.2,7-u],[front+8,.6,-3]],u=>{if(!hero||shotT<.1)hero=(l=>l.find(q=>q.c==='arm')||l[0])(alive(vehs[0]));const v=hero,x=v?v.x:front-13;return[[x-10+u*2,2.3,(v?v.z:-3)+3.1-u*.4],[x+22,1.5,(v?v.z:-3)-2]]},u=>[[front+3-u*3,2.8+u,14.5],[front-13,1.4,-5]],u=>[[front-27+u*3,5+u*3,11],[front+8,1.4,-4]]];let hero=null,shotT=0,lastI=-1,ft=0,clock=0,slow=0,dpr=Math.min(2,G.devicePixelRatio||1),W=0,Hh=0,fps=0;
 function camera(dt,st,real){const i=over?3:o.calm||st.sp>=4?0:st.p<.36?0:st.p<.6?1:st.p<.8?2:3;if(i!==lastI){lastI=i;shotT=0;ft=1}shotT+=dt;const[a,b]=SH[i](1-Math.exp(-shotT*.33));cp.set(...a);for(const l of vehs)for(const v of l)if(Math.abs(v.x-cp.x)<5.5&&Math.abs(v.z-cp.z)<2.6)cp.y=Math.max(cp.y,v.m.h+2.3);// 車両の中に入らない
  cp.y=Math.max(cp.y+Math.max(0,H(cp.x,cp.z)),H(cp.x,cp.z)+1.2,o.sea?.8:-99);ct.set(...b);ct.y+=H(ct.x,ct.z)*.5;
  const k=ft?1:Math.min(1,real*3);ft=0;cam.position.lerp(cp,k);look.lerp(ct,k);const sh=o.calm?0:shake,c=clock;if(!o.calm){cam.position.x+=(Math.sin(c*1.7)+Math.sin(c*2.9))*.012;cam.position.y+=Math.sin(c*2.3)*.012}cam.up.set(rnd(-1,1)*sh*.03,1,0);pv.copy(look);pv.x+=rnd(-1,1)*sh*1.1;pv.y+=rnd(-1,1)*sh*1.1;cam.lookAt(pv);shake*=Math.exp(-real*6)}
 const look=new T.Vector3();
 const lens=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{t:{value:0},fade:{value:1}},vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform float t,fade;varying vec2 v;float h(vec2 p){return fract(dot(fract(p*vec2(.1031,.1131)+t*.37),fract(p.yx*vec2(.0973,.1217)+t*.53)+31.32)*571.3);}void main(){float g=h(gl_FragCoord.xy)*.04;gl_FragColor=vec4(.02,.018,.015,max(clamp(dot(v,v)*.17-.06,0.,.4)+g,fade));}'}));lens.frustumCulled=false;lens.renderOrder=10;scene.add(lens);
 function fit(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h||w===W&&h===Hh)return;W=w;Hh=h;R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<.8?50:w/h<1.3?44:36;cam.updateProjectionMatrix()}
 function plant(){const s=winL?0:1,b=new Build();b.cyl(.05,.04,5.4,'#6b5a40',0,2.7,0,'y',7);const g=new T.Group(),p=new T.Mesh(b.geo(),mats.prop),c=canvas(128,(x,z)=>{x.fillStyle=o.col[s];x.fillRect(0,0,z,z);x.fillStyle='#fff';x.font='700 74px "Zen Antique",serif';x.textAlign='center';x.textBaseline='middle';x.fillText(o.mark[s],z/2,z/2+4)}),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const f=new T.Mesh(new T.PlaneGeometry(2.7,1.7,14,6),new T.MeshLambertMaterial({map:t,side:T.DoubleSide}));f.position.set(1.4,4.45,0);g.add(p,f);p.castShadow=f.castShadow=true;const x=front-face(s)*5,z=.5;g.position.set(x,H(x,z),z);scene.add(g);flagM=f}
 let prev=false;
 // st:{dt,sp,p:進み具合0-1,fr:前線0-1,mf:[左,右]の兵の残り,al,ar:戦力の残り,over,winL}
 function frame(st){if(!ren)return false;const real=st.dt,dt=Math.min(.12,real*(st.over?Math.min(st.sp,1.5):st.sp));over=st.over;winL=st.winL;fit();clock+=dt;front+=(clamp((st.fr-.5)*34,-11,11)-front)*Math.min(1,dt*1.4);
  if(over&&!prev){prev=true;if(o.took)plant()}
  losses(dt,st);for(let i=later.length-1;i>=0;i--)if((later[i][0]-=dt)<=0)later.splice(i,1)[0][1]();
  stepMen(dt,clock);stepVeh(dt,clock);stepAir(dt);for(const p of plumes){p.t-=dt;if(p.t<=0){p.t=.45;fx.add(p.x+rnd(-1,1),H(p.x,p.z)+1,p.z,{vy:3.2,vx:wind*.4,s0:2.5*p.k,s1:7*p.k,l:rnd(6,8),a:.5,c:DARK,dr:.03,h:.7,hd:9})}}
  let k=0;for(const c of chunks){c.t+=dt;c.vy-=15*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;c.r+=c.w*dt;if(c.t>2||c.y<H(c.x,c.z)){c.gone=true;continue}if(k<150&&Math.hypot(c.x-cam.position.x,c.z-cam.position.z)>4)chunkI.setMatrixAt(k++,mm.compose(pv.set(c.x,c.y,c.z),qq.setFromEuler(ee.set(c.r,c.r*.7,0)),sv.setScalar(c.s)))}for(let i=chunks.length-1;i>=0;i--)if(chunks[i].gone)chunks.splice(i,1);chunkI.count=k;chunkI.instanceMatrix.needsUpdate=true;
  k=0;for(let i=tracers.length-1;i>=0;i--){const q=tracers[i];q.s+=q.v*dt;if(q.s>q.n){tracers.splice(i,1);continue}const m=q.s-q.l/2;qq.setFromUnitVectors(nv.set(1,0,0),pv.set(...q.d));tracerI.setMatrixAt(k++,mm.compose(pv.set(q.a[0]+q.d[0]*m,q.a[1]+q.d[1]*m,q.a[2]+q.d[2]*m),qq,sv.set(q.l,q.w,q.w)))}tracerI.count=k;tracerI.instanceMatrix.needsUpdate=true;
  for(const l of flash)l.intensity*=Math.exp(-dt*11);if(water){water.position.y=-.75+Math.sin(clock*.9)*.06}for(const m of seaCraft)if(m.userData.p){m.rotation.x=Math.sin(clock*1.1+m.userData.p)*.03;m.position.y=-.65+Math.sin(clock*.9+m.userData.p)*.08}
  if(flagM){flagT+=dt;flagM.position.y=Math.min(4.45,1.2+flagT*2.6);const p=flagM.geometry.attributes.position;for(let i=0;i<p.count;i++){const u=(p.getX(i)+1.35)/2.7;p.setZ(i,Math.sin(u*7-clock*7)*.22*u)}p.needsUpdate=true;flagM.geometry.computeVertexNormals()}
  camera(dt,st,real);sky.position.copy(cam.position);sun.target.position.set(front-2,0,-5);sun.position.copy(sun.target.position).addScaledVector(sd,95);cam.updateMatrixWorld();fx.step(dt,cam,wind);snow&&snow(dt);
  lens.material.uniforms.t.value=clock%10;lens.material.uniforms.fade.value=Math.max(0,1-(fps+=real)/.45);R.render(scene,cam);
  // 重い端末では解像度を下げる
  slow=real>.036?slow+1:Math.max(0,slow-1);if(slow>18&&dpr>1){dpr=Math.max(1,dpr-.4);W=0;slow=0}return true}
 function dispose(){cv.remove();for(const g of geos)g.dispose();scene.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.geometry)m.geometry.dispose();if(m.material&&!m.material.userData.keep){const p=m.material.map;if(p&&!Object.values(tex).includes(p))p.dispose();m.material.dispose()}});sun.shadow.map&&sun.shadow.map.dispose();if(ren)ren.renderLists.dispose()}
 return{frame,dispose,canvas:cv,info:()=>({cam:cam.position.toArray(),front,men:men.map(m=>alive(m).length),veh:vehs.map(v=>alive(v).length),calls:R.info.render.calls,tri:R.info.render.triangles,puffs:fx.l.length})}};
})(globalThis);
