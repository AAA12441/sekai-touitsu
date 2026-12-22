// 戦闘画面のドット絵。兵士・兵器・草木・建物・爆発を、にじみのない点だけで描いて小さな画像にしておく
// 兵器はすべて右向き。足もと(地面)が画像の下端になる
(function(G){'use strict';const WU=G.WU;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const seeded=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j),m=(a,b,t)=>a+(b-a)*t;return m(m(hash(i,j),hash(i+1,j),u),m(hash(i,j+1),hash(i+1,j+1),u),v)};
const fbm=(x,y,o=4)=>{let s=0,a=.5,n=0;for(let k=0;k<o;k++){s+=a*noise(x,y);n+=a;a*=.5;x=x*2+17;y=y*2+31}return s/n};
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16),bayer=(x,y)=>BAYER[(y&3)*4+(x&3)];

/* ---- 色 ---- */
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),hex=v=>'#'+v.map(x=>Math.round(clamp(x,0,255)).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const p=rgb(a),q=rgb(b);return hex(p.map((x,i)=>x+(q[i]-x)*t))};
// 1色から6段の階調を作る。影は青紫へ、光は黄へ寄せる
const ramp=c=>[mix(c,'#120e1c',.8),mix(c,'#1a1428',.58),mix(c,'#241c30',.32),c,mix(c,'#ffe6a4',.26),mix(c,'#fff4cc',.52)];

/* ---- 点を打つ紙 ---- */
class Px{constructor(w,h){this.w=w;this.h=h;this.d=new Array(w*h).fill(null)}
 set(x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<this.w&&y<this.h)this.d[y*this.w+x]=c;return this}
 get(x,y){return x>=0&&y>=0&&x<this.w&&y<this.h?this.d[y*this.w+x]:null}
 rect(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.set(x+i,y+j,c);return this}
 poly(p,c){let a=1e9,b=-1e9;for(const q of p){a=Math.min(a,q[1]);b=Math.max(b,q[1])}for(let y=Math.floor(a);y<=b;y++){const xs=[],Y=y+.01;for(let i=0;i<p.length;i++){const[u,v]=[p[i],p[(i+1)%p.length]];if((u[1]<=Y)!==(v[1]<=Y))xs.push(u[0]+(Y-u[1])/(v[1]-u[1])*(v[0]-u[0]))}xs.sort((m,n)=>m-n);for(let i=0;i+1<xs.length;i+=2)for(let x=Math.round(xs[i]);x<=Math.round(xs[i+1]);x++)this.set(x,y,c)}return this}
 disc(x,y,r,c,k=1){for(let j=-Math.ceil(r*k);j<=r*k;j++)for(let i=-Math.ceil(r);i<=r;i++)if(i*i+(j/k)**2<=r*r+.3)this.set(x+i,y+j,c);return this}
 line(x0,y0,x1,y1,c,w=1){const n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))));for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;for(let a=0;a<w;a++)for(let b=0;b<w;b++)this.set(Math.round(x)+a,Math.round(y)+b,c)}return this}
 // 階調の中で、上の縁を1段明るく、下の縁を1段暗くする
 light(r){const s=this.d.slice(),g=(x,y)=>x>=0&&y>=0&&x<this.w&&y<this.h?s[y*this.w+x]:null;for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){const i=r.indexOf(g(x,y));if(i<0)continue;if(!g(x,y-1))this.set(x,y,r[Math.min(5,i+1)]);else if(!g(x,y+1))this.set(x,y,r[Math.max(0,i-1)])}return this}
 // 迷彩。中間の色だけを雑音のかたまりで置き換える
 camo(r,s,k=.56){for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++)if(this.get(x,y)===r[3]&&fbm(x*.17+s,y*.26+s,2)>k)this.set(x,y,r[2]);return this}
 outline(c){const s=this.d.slice(),g=(x,y)=>x>=0&&y>=0&&x<this.w&&y<this.h&&s[y*this.w+x];for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++)if(!g(x,y)&&(g(x-1,y)||g(x+1,y)||g(x,y-1)||g(x,y+1)))this.set(x,y,c);return this}
 put(o,x,y){for(let j=0;j<o.h;j++)for(let i=0;i<o.w;i++){const c=o.get(i,j);if(c)this.set(x+i,y+j,c)}return this}
 map(f){const o=new Px(this.w,this.h);for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){const c=this.get(x,y);if(c)o.set(x,y,f(c,x,y))}return o}
 img(){const c=document.createElement('canvas');c.width=this.w;c.height=this.h;const x=c.getContext('2d'),m=x.createImageData(this.w,this.h),z={};this.d.forEach((v,i)=>{if(!v)return;const q=z[v]=z[v]||rgb(v);m.data[i*4]=q[0];m.data[i*4+1]=q[1];m.data[i*4+2]=q[2];m.data[i*4+3]=255});x.putImageData(m,0,0);return c}}

const INK='#17131f',TIRE='#26232b',STEEL=ramp('#6e6f78');
const tier=g=>Math.min(2,Math.floor((g-1)/2));

/* ---- 兵士:24×24、足もとは(11,23) ----
   関節の位置を姿勢ごとに計算し、点の線で結ぶ */
const SKIN=['#8a5a40','#c98d63','#e6b184'];
function soldier(u,gear,flag,elite){const A=11,B=23,out={};
 // hip:腰の高さ lean:前傾 legs:[[もも,すね]×2] 角度は下向きが0、前が正。gun:銃の傾き
 const draw=(hip,lean,legs,o={})=>{const p=new Px(26,26),hx=A+(o.dx||0),hy=B-hip,s=Math.sin(lean),c=Math.cos(lean),nx=hx+s*6,ny=hy-c*6;
  const leg=([a,b],r0,r1)=>{const kx=hx+Math.sin(a)*4.4,ky=hy+Math.cos(a)*4.4,fx=kx+Math.sin(b)*4.4,fy=Math.min(B-1,ky+Math.cos(b)*4.4);p.line(hx,hy,kx,ky,r0,2);p.line(kx,ky,fx,fy,r1,2);p.rect(Math.round(fx),Math.round(fy)+(o.flat?0:0),3,2,'#2b2228')};
  const gx=nx-s*1.500+c*2,gy=ny+c*2+s*2,ga=o.gun??0,gc=Math.cos(ga),gs=Math.sin(ga);
  leg(legs[1],u[1],u[1]);
  p.line(nx,ny+1,gx+gc*5,gy-gs*5,u[1],2);
  // 背のう、胴、弾帯
  p.line(hx-c*2.500-s,hy-c*2-s*2+0,nx-c*2.500-s*.5,ny+1-s*2,gear[2],3);p.line(hx-1,hy-1,nx-1,ny,u[3],4);p.line(hx,hy-2*c,nx+s,ny+2*c,gear[3],2);p.line(hx-1,hy,hx+2,hy,gear[1],1);
  leg(legs[0],u[3],u[2]);
  // 頭とヘルメット
  const q=Math.round(nx+s*2.200-1),v=Math.round(ny-c*3.500-1);p.rect(q-1,v,5,4,SKIN[1]);p.rect(q-1,v,2,4,SKIN[0]);p.set(q+2,v+1,INK);p.set(q+3,v+2,SKIN[2]);p.rect(q-2,v-2,6,3,gear[3]);p.rect(q-1,v-3,4,1,gear[4]);p.rect(q-2,v,1,1,gear[2]);p.set(q+4,v,gear[3]);p.rect(q-1,v-1,2,1,flag);if(elite)p.rect(q+1,v+1,3,1,'#6fd0e8');
  if(!o.nogun){p.line(gx-gc*3,gy+gs*3,gx+gc*2,gy-gs*2,'#4b3527',2);p.line(gx,gy,gx+gc*9,gy-gs*9,'#1d1b22',1);p.line(gx+gc,gy-gs-1,gx+gc*5,gy-gs*5-1,'#4c4a55',1);p.line(gx+gc*3+gs,gy-gs*3+1,gx+gc*3+gs*2,gy-gs*3+3,'#1d1b22',1);p.set(gx+gc*5,gy-gs*5+1,SKIN[1])}
  p.line(nx-1,ny+1,gx,gy+1,u[4],2);p.set(gx+gc,gy-gs+1,SKIN[2]);
  return p.outline(INK).img()};
 out.run=Array.from({length:6},(_,i)=>{const t=i/6*Math.PI*2,f=k=>{const a=Math.sin(t+k)*.95+.15;return[a,a-.25-Math.max(0,Math.cos(t+k))*1.25]};return draw(8.6+Math.abs(Math.cos(t))*.9,.42,[f(0),f(Math.PI)],{gun:-.35})});
 const st=[[.18,-.05],[-.3,-.35]],kn=[[1.45,-.05],[-.15,-1.5]];
 out.stand=[draw(9,.06,st),draw(9,-.02,st,{dx:-1,gun:.08})];
 out.kneel=[draw(5,.12,kn),draw(5,.04,kn,{dx:-1,gun:.08})];
 out.cheer=[draw(9,-.05,[[.2,0],[-.25,-.2]],{gun:1.25}),draw(10,-.08,[[.3,0],[-.35,-.25]],{gun:1.45})];
 {const flat=k=>{const p=new Px(30,26);p.line(3,22,10,22,u[2],2).line(3,20,10,21,u[3],2).rect(1,21,3,2,'#2b2228');p.rect(9,20,8,4,u[3]).rect(9,18,5,2,gear[2]).rect(16,18,4,5,SKIN[1]).rect(15,16,6,3,gear[3]).rect(16,15,4,1,gear[4]).rect(16,17,2,1,flag);p.set(19,20,INK);p.line(15,23,21,22,u[4],2);const x=20-k;p.rect(x,20,9,1,'#1d1b22').rect(x,21,4,1,'#4b3527').rect(x+2,19,4,1,'#4c4a55');return p.outline(INK).img()};out.prone=[flat(0),flat(1)]}
 out.fall=[draw(8,-.5,[[.5,.2],[-.2,-.6]],{gun:.7}),draw(5,-1,[[1,.6],[.4,-.5]],{gun:1.2,nogun:1})];
 {const p=new Px(30,26);p.line(17,22,24,21,u[2],2).line(17,21,25,23,u[3],2).rect(24,21,3,2,'#2b2228').rect(9,20,9,4,u[3]).rect(11,20,5,1,gear[3]).line(12,22,14,24,u[4],2).rect(5,20,4,4,SKIN[1]).rect(3,19,4,5,gear[3]).rect(3,19,1,4,gear[4]).rect(5,21,1,1,flag);p.line(14,24,22,24,'#1d1b22',1);out.dead=[p.outline(INK).img()]}
 return out}

/* ---- 車両 ---- */
// 履帯:外周、転輪、節。動かすと節の位置が1つずれる
function track(p,x0,x1,y,n,r,f,k){const m=y+r+1;p.poly([[x0+3,y-1],[x1-2,y-1],[x1+1,y+2],[x1-3,y+r*2+1],[x0+4,y+r*2+1],[x0,y+2]],TIRE);
 for(let i=0;i<n;i++){const x=Math.round(x0+r+3+(x1-x0-2*r-6)*i/(n-1));p.disc(x,m-1,r-.4,k[1]).disc(x,m-1,r-1.500,k[2]).set(x,m-1,k[4]).set(x-1,m-Math.round(r)+.0,k[3])}
 for(let x=x0+2+f*2;x<x1-1;x+=4){p.set(x,y-1,'#4d4a54');p.set(x+1,y+r*2+1,'#4d4a54')}}
const wheel=(p,x,y,r,k)=>p.disc(x,y,r,TIRE).disc(x,y,r-1.600,k[2]).set(x,y,k[5]).set(x-1,y-r,'#45424c').set(x,y-r,'#45424c');
const mast=(p,x,y,h,flag)=>p.line(x,y-h,x,y,'#3a3742').rect(x-6,y-h,6,4,flag).rect(x-6,y-h+3,6,1,mix(flag,INK,.35));
const VEH={
 arm(r,g,flag){const k=tier(g),B=f=>{const p=new Px(56,22);track(p,3,50,10,k?7:5,k?4:4.4,f,r);if(k===0)p.poly([[2,6],[8,4],[40,4],[51,9],[50,11],[2,11]],r[3]).rect(4,11,44,1,r[1]).rect(1,6,4,4,r[2]).rect(9,5,8,1,r[1]).set(48,8,'#ffe9a8').line(14,8,26,8,r[2]);
   else{p.poly([[2,5],[6,3],[38,3],[53,8],[51,12],[2,12]],r[3]);p.rect(3,10,46,k===1?4:6,r[3]);for(let i=0;i<6;i++)p.rect(9+i*7,10,1,k===1?4:6,r[1]);p.rect(3,9,47,1,r[1]);for(let i=0;i<4;i++)p.rect(4+i*3,4,2,1,r[1]);if(k===2)p.rect(44,9,5,1,'#6fd0e8');p.set(51,9,'#ffe9a8')}
   return p.camo(r,k*7+3).light(r).outline(INK).img()};
  const t=new Px(38,20);if(k===0)t.poly([[6,17],[7,12],[12,8],[21,8],[28,12],[29,17]],r[3]).rect(12,6,6,3,r[2]).rect(20,10,4,2,r[1]);else if(k===1)t.poly([[1,17],[2,10],[8,8],[25,8],[34,13],[31,17]],r[3]).rect(1,11,6,5,r[2]).line(24,9,24,16,r[1]).rect(12,5,7,3,r[2]).rect(20,6,4,3,r[2]).rect(23,6,1,2,'#6fd0e8');else t.poly([[3,17],[6,11],[24,10],[36,15],[33,17]],r[3]).rect(11,7,5,4,r[2]).rect(15,8,1,2,'#6fd0e8').line(8,14,30,14,r[1]);
  if(k<2){t.line(12,5,21,3,'#2a2830').rect(11,4,3,3,'#3a3742')}mast(t,k?4:8,9,8,flag);t.camo(r,k*5+1).light(r).outline(INK);
  const b=new Px(34,7);b.rect(1,2,k===2?31:28,2,r[2]).rect(1,2,k===2?31:28,1,r[4]).rect(13,1,6,4,r[3]).rect(k===2?29:26,1,4,4,r[1]);if(k===2)for(let i=0;i<4;i++)b.rect(5+i*6,1,2,4,'#6fd0e8');b.light(r).outline(INK);
  return{body:[B(0),B(1)],tur:t.img(),bar:b.img(),w:56,h:22,tx:9,ty:-14,bx:k?39:35,by:-2,muz:[k===2?33:30,1],burn:1}},
 art(r,g,flag){const k=tier(g);if(k===0){const p=new Px(46,24);p.line(2,21,22,14,r[2],2).line(4,22,24,16,r[1],2);wheel(p,24,17,5.500,r);p.poly([[26,5],[30,5],[31,17],[27,17]],r[3]).rect(20,11,8,4,r[2]);p.light(r).outline(INK);const b=new Px(30,18);b.line(2,14,25,3,r[2],3).line(2,13,25,2,r[4],1).line(23,3,27,1,r[1],3);b.outline(INK);const i=p.img();return{body:[i,i],bar:b.img(),w:46,h:24,bx:20,by:-3,muz:[28,1],over:1}}
  const B=f=>{const p=new Px(54,30);track(p,3,48,18,7,3.700,f,r);p.poly([[2,13],[40,13],[50,17],[49,19],[2,19]],r[3]).rect(3,18,46,1,r[1]);p.poly([[2,13],[3,2],[8,1],[26,1],[31,5],[32,13]],r[3]).line(17,2,17,12,r[1]).rect(6,5,7,5,r[2]).rect(20,-0,5,2,r[2]).set(48,17,'#ffe9a8');return p.camo(r,k*9+2).light(r).outline(INK).img()};
  const b=new Px(38,22);b.line(2,17,34,3,r[2],3).line(2,16,34,2,r[4],1).line(9,13,16,10,r[3],4).line(32,2,35,1,r[1],4);b.light(r).outline(INK);return{body:[B(0),B(1)],bar:b.img(),w:54,h:30,bx:27,by:-9,muz:[36,2],burn:1}},
 at(r,g,flag){const k=tier(g);if(k===0){const p=new Px(38,16);p.line(1,14,16,9,r[2],2);wheel(p,18,11,4.500,r);p.poly([[20,1],[23,1],[25,12],[22,12]],r[3]);p.light(r).outline(INK);const b=new Px(26,6);b.rect(1,2,20,2,r[2]).rect(1,2,20,1,r[4]).rect(20,1,4,4,r[1]).outline(INK);const i=p.img();return{body:[i,i],bar:b.img(),w:38,h:16,bx:18,by:2,muz:[24,1],over:1}}
  const B=()=>{const p=new Px(42,24);p.poly([[2,17],[2,10],[6,6],[22,6],[27,11],[37,12],[39,17]],r[3]).poly([[20,7],[22,7],[26,11],[20,11]],'#2c4452').rect(12,7,6,4,'#2c4452').rect(12,7,2,1,'#8fb6c4').rect(3,14,35,1,r[2]).rect(18,8,1,9,r[1]).set(38,14,'#ffe9a8').rect(1,16,39,2,r[1]);wheel(p,10,19,4,r);wheel(p,31,19,4,r);return p.camo(r,k*3+6).light(r).outline(INK).img()};
  const b=new Px(24,14);b.rect(9,8,4,6,r[1]).rect(2,1,17,4,r[3]).rect(4,5,17,4,r[2]).rect(18,2,2,2,INK).rect(20,6,2,2,INK).light(r).outline(INK);const i=B();return{body:[i,i],bar:b.img(),w:42,h:24,bx:4,by:-7,muz:[20,3],rocket:1,burn:1}},
 aa(r,g,flag){const k=tier(g),B=f=>{const p=new Px(56,24);if(k===2){track(p,3,48,13,6,3.700,f,r);p.poly([[2,9],[40,9],[50,12],[49,14],[2,14]],r[3])}else{p.rect(2,14,50,3,'#2e2b34');p.poly([[36,14],[36,3],[45,3],[49,9],[53,10],[53,16],[36,16]],r[3]).poly([[44,5],[46,5],[49,9],[44,9]],'#2c4452').rect(38,5,4,4,'#2c4452').rect(1,11,34,4,r[3]).rect(1,14,34,1,r[1]);for(let i=0;i<4;i++)p.rect(8+i*8,11,1,3,r[1]);for(const x of[8,18,44])wheel(p,x,19,4,r)}return p.camo(r,k*3+8).light(r).outline(INK).img()};
  const b=new Px(34,26);if(k===0){b.rect(6,17,12,7,r[3]).rect(8,14,5,4,r[2]);for(const d of[0,3])b.line(12,18+d,29,3+d,'#2c2a33',2).line(12,17+d,29,2+d,STEEL[3],1)}else if(k===1){b.rect(6,19,10,5,r[2]);for(const d of[0,5])b.line(6+d,18+d*.3,24+d,3+d*.3,STEEL[2],4).line(6+d,17+d*.3,24+d,2+d*.3,STEEL[5],1).line(24+d,3+d*.3,26+d,1+d*.3,'#c8452e',3)}else{b.rect(3,15,18,9,r[3]).poly([[12,15],[24,4],[29,9],[19,18]],r[2]).disc(26,7,2.600,'#6fd0e8').disc(26,7,1,'#e6fbff')}
  b.light(r).outline(INK);const i0=B(0);return{body:[i0,k===2?B(1):i0],bar:b.img(),w:56,h:24,bx:k===2?12:6,by:k===2?-15:-12,muz:[28,3],sky:1,rocket:k===1,laser:k===2,burn:1}}};
// 焼けた残骸の色に置き換える
const char=i=>recolor(i,(r,g,b)=>{const l=(r*.4+g*.45+b*.15)/255;return l<.13?[19,15,23]:l<.3?[34,28,33]:l<.5?[52,43,45]:l<.7?[74,60,56]:[98,78,66]});
const flat=(i,c)=>{const q=rgb(c);return recolor(i,()=>q)};
function recolor(i,f){const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const m=x.getImageData(0,0,c.width,c.height);for(let k=0;k<m.data.length;k+=4)if(m.data[k+3]){const v=f(m.data[k],m.data[k+1],m.data[k+2]);m.data[k]=v[0];m.data[k+1]=v[1];m.data[k+2]=v[2]}x.putImageData(m,0,0);return c}

/* ---- 航空機・艦艇・上陸艇 ---- */
function plane(r,bomb,g,flag){const k=tier(g),p=new Px(62,26);
 if(k===2)p.poly([[2,14],[10,9],[34,7],[58,13],[40,17],[12,17]],r[3]).poly([[8,14],[26,13],[14,22],[4,20]],r[2]).poly([[4,12],[2,4],[7,4],[14,11]],r[3]).poly([[36,8],[46,9],[50,12],[36,12]],'#2c4452');
 else if(bomb)p.poly([[3,12],[8,9],[44,8],[56,11],[59,13],[54,16],[10,16]],r[3]).poly([[2,11],[1,2],[7,2],[13,10]],r[3]).poly([[42,9],[45,6],[51,7],[54,11],[43,11]],'#2c4452').poly([[18,13],[34,13],[30,18],[14,18]],r[2]).rect(12,5,14,5,r[2]).rect(25,5,2,5,INK).rect(18,19,8,2,STEEL[4]).rect(28,18,7,2,STEEL[4]);
 else p.poly([[3,13],[9,10],[38,9],[52,11],[60,14],[50,15],[34,17],[6,17]],r[3]).poly([[4,12],[2,2],[8,2],[17,10]],r[3]).poly([[35,10],[39,6],[46,7],[51,11],[36,11]],'#2c4452').poly([[14,14],[33,14],[20,21],[10,21]],r[2]).poly([[3,14],[12,14],[6,18],[1,18]],r[2]).rect(30,14,5,3,INK).rect(18,22,9,1,STEEL[5]);
 p.rect(k===2?18:20,11,4,3,flag);p.camo(r,g+3,.58).light(r).outline(INK);return p.img()}
function ship(){const r=ramp('#7d8a93'),p=new Px(120,46);p.poly([[2,32],[106,32],[118,30],[108,43],[8,43]],r[3]).rect(8,40,101,3,r[1]).poly([[34,32],[36,21],[70,21],[76,32]],r[3]).rect(44,12,20,9,r[3]).rect(46,14,17,2,'#2c4452').rect(22,25,12,7,r[2]).rect(24,17,8,8,r[3]).rect(26,14,4,3,INK).line(54,1,54,12,r[1]).line(49,4,59,4,r[1]).line(51,7,57,7,r[1]).rect(84,27,10,5,r[3]).line(93,28,106,24,r[1],2).rect(10,27,9,5,r[3]);p.light(r).outline(INK);return p.img()}
function lander(){const r=ramp('#74807f'),p=new Px(58,24);p.poly([[2,8],[44,8],[48,12],[46,21],[6,21]],r[3]).rect(3,14,43,1,r[1]).rect(4,2,10,7,r[3]).rect(8,4,5,2,'#2c4452').poly([[44,9],[46,9],[56,20],[53,21]],r[2]);for(let i=0;i<4;i++)p.rect(17+i*7,9,1,5,r[1]);p.light(r).outline(INK);return p.img()}

/* ---- 草木・建物・障害物 ---- */
const lump=(p,x,y,r,k,s)=>{p.disc(x,y,r,k[1],.86);p.disc(x-r*.12,y-r*.14,r*.86,k[2],.86);for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(i*i+j*j<r*r&&(-i-j*1.300)/r+(hash(x+i+s,y+j)-.5)*.9>.35)p.set(x+i,y+j,(-i-j*1.300)/r+(hash(x+i,y+j+s)-.5)*.8>.95?k[4]:k[3])};
const PROP={
 pine(k,s){const h=34+(s%4)*7,p=new Px(26,h+2),q=seeded(s+5);p.rect(12,h-6,3,7,'#3d2a26');for(let y=1;y<h-4;y++){const t=y/(h-4),seg=(y%7)/7,w=1+t*9*(.55+seg*.55);for(let x=-w;x<=w;x++){const v=-x/w*.8+(1-seg)*.5+(q()-.5)*.5;p.set(13+x,y,v>.75?k[4]:v>.2?k[3]:v>-.3?k[2]:k[1])}}return p.outline(k[0]).img()},
 tree(k,s){const q=seeded(s+11),p=new Px(42,44);p.line(20,24,20,43,'#4a332b',3).line(20,27,13,20,'#4a332b',2).line(22,26,29,19,'#3a2824',2);for(let i=0;i<8;i++)lump(p,Math.round(21+(q()-.5)*24),Math.round(14+(q()-.5)*14),6+q()*4|0,k,s+i);return p.outline(k[0]).img()},
 palm(k,s){const p=new Px(46,52);let x=20;for(let y=51;y>14;y--){x+=((s%2)?.1:-.05)+(y<30?.12:0);p.rect(Math.round(x),y,3,1,y%4?'#7a5c3e':'#523b2c')}for(const[a,l]of[[-.3,19],[.15,20],[-1,14],[-2.1,14],[-2.85,19],[3,20],[.6,14],[2.5,15]])for(let i=0;i<l;i++){const t=i/l,X=x+1+Math.cos(a)*i,Y=14+Math.sin(a)*i*.7+t*t*11;p.set(X,Y,k[4]);p.rect(Math.round(X),Math.round(Y)+1,1,1+Math.round(Math.sin(t*3)*3),i%2?k[3]:k[2])}return p.outline(k[0]).img()},
 stump(k,s){const h=14+s%13,p=new Px(16,h+2),w='#4c3a34';p.rect(6,3,4,h-2,w).rect(6,3,1,h-2,'#6d5245').rect(9,4,1,h-3,'#2e2226').line(7,0,7,3,w).line(9,1,9,4,w);if(s%2)p.line(9,7,13,3,w).line(10,8,14,4,'#2e2226');return p.outline(INK).img()},
 rock(k,s){const q=seeded(s+3),w=10+(q()*14|0),h=6+(q()*7|0),p=new Px(w+4,h+3);p.poly([[1,h+1],[2+q()*3,h*.5],[w*.35,2],[w*.7,1+q()*3],[w+1,h*.6],[w+2,h+1]],k[2]);for(let y=0;y<h+2;y++)for(let x=0;x<w+3;x++)if(p.get(x,y)&&x/w+y/h*.9<.75+(hash(x,y+s)-.5)*.25)p.set(x,y,x/w+y/h<.45?k[5]:k[3]);return p.outline(INK).img()},
 bags(){const k=ramp('#a08a5e'),p=new Px(20,17);for(let j=0;j<4;j++)for(let i=0;i<3-(j===3);i++){const x=1+i*6+(j%2)*2,y=13-j*4;p.rect(x,y,6,3,k[3]).rect(x+1,y-1,4,1,k[4]).rect(x,y+2,6,1,k[1]).set(x+5,y,k[2]).set(x+5,y+1,k[1])}return p.outline(INK).img()},
 hedgehog(){const k=ramp('#7a5a4c'),p=new Px(20,17);p.line(2,1,16,15,k[2],2).line(16,1,2,15,k[3],2).line(9,0,9,15,k[4],2);return p.outline(INK).img()},
 wire(){const p=new Px(34,12);for(const x of[2,16,30])p.rect(x,1,2,11,'#4a3a34');for(let i=0;i<34;i++){p.set(i,4+Math.round(Math.sin(i*.9)*2),'#8c8a94');p.set(i,8+Math.round(Math.cos(i*.9)*2),'#6a6874')}return p.img()},
 house(k,s){const p=new Px(44,34),r=ramp('#a87058'),w=ramp('#b9a88a');p.rect(4,15,36,19,w[3]).rect(28,15,12,19,w[2]).poly([[1,16],[9,4],[35,4],[43,16]],r[3]);for(let y=6;y<16;y+=3)p.line(3,y,41,y,r[2]);p.rect(9,21,6,7,INK).rect(20,21,6,7,INK).rect(31,22,6,12,'#3a2824').poly([[24,3],[38,3],[34,13],[28,16]],INK).line(27,4,30,14,'#5a3c30').rect(5,17,4,5,w[2]);return p.light(w).outline(INK).img()},
 // 壊れたビル。上の角を欠けさせ、鉄筋と暗い内側を見せる
 tower(k,s,far){const q=seeded(s*13+1),nx=4+(q()*4|0),ny=5+(q()*8|0),W=nx*8+4,H=ny*10+4,p=new Px(W+2,H+8),c=ramp(['#a89a88','#948f8c','#9c8272','#87898f'][s%4]),L=q()<.5,cut=x=>{const t=L?x/W:1-x/W;return 6+Math.max(0,(.6-t)*H*.75*q0)+(hash(x>>1,s)*5|0)},q0=q();
  for(let x=0;x<W;x++){const top=cut(x);for(let y=Math.round(top);y<H+8;y++){const u=x%8,v=(y-4)%10,win=u>2&&u<7&&v>2&&v<8&&x<W-3;let z=win?(hash(x>>3,(y>>3)+s)>.86?'#d9822f':y%10===7?c[1]:'#231f2b'):x>W*.72?c[2]:c[3];if(!win&&v===0)z=c[1];if(!win&&fbm(x*.2+s,y*.16,3)>.6)z=c[2];if(y-top<2&&!win)z=c[4];p.set(x+1,y,z)}if(hash(x,s+9)>.8)p.line(x+1,top-3,x+1,top,'#4a3a34')}
  return p.outline(INK).img()},
 rubble(k,s){const c=ramp('#8b8078'),p=new Px(30,12),q=seeded(s+77);for(let i=0;i<16;i++){const x=2+q()*23,y=11-q()*q()*9*(1-Math.abs(x-14)/16),w=2+q()*5|0;p.rect(Math.round(x),Math.round(y)-2,w,3,c[2+(q()*3|0)])}return p.light(c).outline(INK).img()},
 tuft(k,s){const p=new Px(9,7),q=seeded(s+31);for(let i=0;i<5;i++)p.line(4,6,1+q()*7,1+q()*3,k[2+(q()*3|0)]);return p.img()}};

/* ---- 炎・爆発・煙。段ごとに塗り分けた円のかたまり ---- */
const FIRE=['#fffbe0','#ffe37a','#ffb13c','#f0701f','#b8371d','#6a2322'],SMK=['#2a262d','#433c42','#645a5c','#8a7e7a','#b3a79d'];
function boom(R,s,n=11){const q=seeded(s*31+7),S=Math.ceil(R*2.7),b=Array.from({length:17},(_,i)=>{const a=i*2.4+q()*.8,d=Math.sqrt((i+.2)/17)*R*.76;return[Math.cos(a)*d,Math.sin(a)*d*.85-R*.1,R*(.26+q()*.32),q()*.25]}),out=[];
 for(let f=0;f<n;f++){const t=f/(n-1),p=new Px(S,S),c=S/2,cy=S*.6;if(f===0){p.disc(c,cy,R*.62,FIRE[0]);for(let i=0;i<8;i++){const a=i*.785+.2;p.line(c,cy,c+Math.cos(a)*R*1.100,cy+Math.sin(a)*R*1.100,FIRE[1],2)}out.push(p.img());continue}
  const lay=(k,dx,dy,g)=>{for(const[x,y,r,d]of b){const z=clamp((t+.25-d)*2.200,0,1),fd=clamp((t-.45-d*.5)*2,0,1),rr=r*z*k*(1-fd*.75);if(rr>.7){const X=c+x*(.55+t*.75)+dx*rr,Y=cy+y*(.55+t*.6)-t*t*R*.75+dy*rr;p.disc(X,Y,rr,g)}}},h=t<.22?0:t<.36?1:t<.5?2:t<.64?3:4;
  const L=[[FIRE[3],FIRE[2],FIRE[1],FIRE[0]],[FIRE[4],FIRE[3],FIRE[2],FIRE[1]],[SMK[0],FIRE[4],FIRE[3],FIRE[2]],[SMK[0],SMK[1],FIRE[4],FIRE[3]],[SMK[0],SMK[1],SMK[2],SMK[2]]][h];lay(1,0,0,L[0]);lay(.8,-.12,-.16,L[1]);lay(.55,-.2,-.24,L[2]);lay(.3,-.3,-.3,L[3]);
  // 消えぎわは網目状に抜く
  if(t>.6)for(let y=0;y<S;y++)for(let x=0;x<S;x++)if(bayer(x,y)<(t-.6)*2.100)p.d[y*S+x]=null;out.push(p.img())}return out}
function puff(R,s,k,n=7){const q=seeded(s*17+3),S=Math.ceil(R*2.6),b=Array.from({length:9},(_,i)=>{const a=i*2.4+q(),d=Math.sqrt((i+.3)/9)*R*.62;return[Math.cos(a)*d,Math.sin(a)*d*.85,R*(.36+q()*.24)]});return Array.from({length:n},(_,f)=>{const t=f/(n-1),z=.45+.55*Math.sqrt(t),p=new Px(S,S);for(const[l,o,m]of[[1,0,0],[.74,-.2,1],[.42,-.36,2]])for(const[x,y,r]of b)p.disc(S/2+x*z+o*r,S/2+y*z+o*r,r*z*l,k[m]);if(t>.3)for(let y=0;y<S;y++)for(let x=0;x<S;x++)if(bayer(x,y)<(t-.3)*1.350)p.d[y*S+x]=null;return p.img()})}
function flame(s){return Array.from({length:4},(_,f)=>{const p=new Px(14,20);for(let y=0;y<19;y++){const t=y/19,w=(Math.sin(t*2.700)*5.500)*(.75+hash(y>>1,f+s)*.5),o=Math.sin(y*.7+f*1.600+s)*1.600*(1-t);for(let x=-w;x<=w;x++){const d=Math.abs(x)/w+(1-t)*.55;p.set(7+x+o,y,d<.35?FIRE[0]:d<.62?FIRE[1]:d<.88?FIRE[2]:d<1.150?FIRE[3]:FIRE[4])}}return p.img()})}
function flash(R){return[0,1].map(f=>{const p=new Px(R*2+2,R+3|1),y=(p.h-1)/2;p.poly([[0,y],[R*.5,0],[R*.9,y-1],[R*2,y],[R*.9,y+1],[R*.5,p.h-1]],f?FIRE[2]:FIRE[1]);p.poly([[0,y],[R*.4,y-R*.25],[R*(f?1:1.500),y],[R*.4,y+R*.25]],FIRE[0]);return p.img()})}
function splash(){return Array.from({length:6},(_,f)=>{const p=new Px(20,24),h=[8,17,21,17,10,4][f];for(let x=-7;x<=7;x++){const u=h*(1-Math.abs(x)/8)*(.6+hash(x+9,f)*.5);for(let y=0;y<u;y++)if(hash(x+9,y+f*7)>.18+f*.09)p.set(10+x,23-y,y>u-3?'#f3fbff':hash(x,y)>.5?'#bcdbe6':'#86b3c6')}return p.img()})}

WU.px={Px,PROP,VEH,soldier,plane,ship,lander,boom,puff,flame,flash,splash,char,flat,ramp,mix,rgb,hex,fbm,noise,hash,seeded,bayer,clamp,smooth,tier,INK,FIRE,SMK};
})(globalThis);
