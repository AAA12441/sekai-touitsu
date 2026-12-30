// 戦闘画面のドット絵。sprites.js の点の並びを、国や地形の色に塗り替えて小さな画像にする。土ぼこりはここで描く
// 絵はすべて右向き。画像の u は戦場の長さ1あたりの点の数、ax・ay は置く位置に合わせる基準点(戦場の長さ)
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

const INK='#17131f';
const tier=g=>Math.min(2,Math.floor((g-1)/2));

/* ---- sprites.js の絵を画像にする ----
   o.cloth:布・鉄板・葉を塗る6段の階調 o.flag:国の色 o.haze:[色,割合]で遠くにかすませる */
const ABC='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',lum=q=>(q[0]*.3+q[1]*.59+q[2]*.11)/255;
const PALS={},pal=s=>PALS[s]=PALS[s]||WU.PAL[s].match(/.{7}/g).map(v=>({c:rgb('#'+v),k:+v[6]}));
// 元の明るさを保ったまま、階調の中の色に置き換える
const onRamp=(r,l)=>{const t=clamp(l<.44?l/.44*3:3+(l-.44)/.17,0,5),i=Math.min(4,t|0);return r[i].map((v,k)=>v+(r[i+1][k]-v)*(t-i))};
function sprite(n,o={}){const[s,w,h,ax,ay,z,mx,my]=WU.SPR[n],c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),m=x.createImageData(w,h),r=o.cloth&&o.cloth.map(rgb),f=o.flag&&rgb(o.flag),z0=o.haze&&rgb(o.haze[0]),P=pal(s);
 const C=P.map(({c,k})=>{let q=k===1&&r?onRamp(r,lum(c)):k===2&&f?f.map(v=>v*(.55+lum(c)*1.3)):c;if(z0)q=q.map((v,i)=>v+(z0[i]-v)*o.haze[1]);return q});
 let i=0;for(const t of z.matchAll(/([a-zA-Z.])(\d*)/g)){const e=t[1]==='.'?-1:ABC.indexOf(t[1]);for(let n=+(t[2]||1);n--;i++)if(e>=0){m.data.set(C[e],i*4);m.data[i*4+3]=255}}
 x.putImageData(m,0,0);c.u=2;c.ax=ax/2;c.ay=ay/2;c.mx=(mx||0)/2;c.my=(my||0)/2;return c}
const frames=(n,k,o)=>Array.from({length:k},(_,i)=>sprite(n+i,o));

// late:近未来の装備か
const soldier=(cloth,flag,late)=>{const f=(n,k)=>frames((late?'x':'')+n,k,{cloth,flag});return{run:f('run',6),stand:f('stand',2),kneel:f('kneel',2),prone:f('prone',2),cheer:f('cheer',2),fall:f('fall',2),dead:f('dead',1)}};
// 残骸の絵。無いものは、もとの絵を焼けた色にする
// HOW は兵器ごとの撃ち方。rocket:後ろに煙を吐く sky:空を撃つ laser:光線
const WRECK={art0:'wart0',art1:'wart1',art2:'wart1',at0:'wart0',at1:'wat1',aa0:'waa0',aa1:'waa1',aa2:'waa2'};
const HOW={at1:{rocket:1},at2:{rocket:1},aa0:{sky:1},aa1:{sky:1,rocket:1},aa2:{sky:1,laser:1}};
function vehicle(k,g,cloth,flag){const n=k+tier(g),i=sprite(n,{cloth,flag}),d=k==='arm'?sprite('wreck',{flag}):WRECK[n]?sprite(WRECK[n],{haze:['#1c1620',.42]}):char(i);return{i,d,w:i.width/2,h:i.height/2,...HOW[n]}}
const plane=(k,g,cloth,flag)=>sprite(k+tier(g),{cloth,flag});

const like=(c,i)=>{for(const k of['u','ax','ay','mx','my'])if(i[k]!==undefined)c[k]=i[k];return c};
// 焼けた残骸の色に置き換える
const char=i=>recolor(i,(r,g,b)=>{const l=(r*.4+g*.45+b*.15)/255;return l<.13?[19,15,23]:l<.3?[34,28,33]:l<.5?[52,43,45]:l<.7?[74,60,56]:[98,78,66]});
const flat=(i,c)=>{const q=rgb(c);return recolor(i,()=>q)};
// 網目状に抜いて薄くする。k:抜く割合
const thin=(i,k)=>recolor(i,(r,g,b,x,y)=>bayer(x,y)<k?null:[r,g,b]);
function recolor(i,f){const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const m=x.getImageData(0,0,c.width,c.height),w=c.width;for(let k=0;k<m.data.length;k+=4)if(m.data[k+3]){const v=f(m.data[k],m.data[k+1],m.data[k+2],k/4%w,k/4/w|0);if(v){m.data[k]=v[0];m.data[k+1]=v[1];m.data[k+2]=v[2]}else m.data[k+3]=0}x.putImageData(m,0,0);return like(c,i)}

// 左右を入れ替えた絵。基準点も合わせる
const flip=i=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.translate(i.width,0);x.scale(-1,1);x.drawImage(i,0,0);like(c,i);c.ax=i.width/i.u-i.ax;return c};
// 列の範囲 L=[[始め,終わり],…] を順につないだ絵。船体を短くしたり長くしたりする
const cut=(i,L)=>{const c=document.createElement('canvas');c.width=L.reduce((a,[p,q])=>a+q-p,0);c.height=i.height;const x=c.getContext('2d');let X=0;for(const[p,q]of L){x.drawImage(i,p,0,q-p,i.height,X,0,q-p,i.height);X+=q-p}like(c,i);c.ax=c.width/2/i.u;return c};
// 行 a〜b にある点を、k の色の帯に塗る。いちばん暗い点は、輪郭として残す
const band=(i,a,b,k)=>{const q=rgb(k);return recolor(i,(r,g,l,x,y)=>y<a||y>=b||lum([r,g,l])<.09?[r,g,l]:q.map(v=>v*(y===a?1.12:.9)))};

/* ---- 煙 ---- */
const FIRE=['#fffbe0','#ffe37a','#ffb13c','#f0701f','#b8371d','#6a2322'],SMK=['#2a262d','#433c42','#645a5c','#8a7e7a','#b3a79d'];
function puff(R,s,k,n=7){const q=seeded(s*17+3),S=Math.ceil(R*2.6),b=Array.from({length:9},(_,i)=>{const a=i*2.4+q(),d=Math.sqrt((i+.3)/9)*R*.62;return[Math.cos(a)*d,Math.sin(a)*d*.85,R*(.36+q()*.24)]});return Array.from({length:n},(_,f)=>{const t=f/(n-1),z=.45+.55*Math.sqrt(t),p=new Px(S,S);for(const[l,o,m]of[[1,0,0],[.74,-.2,1],[.42,-.36,2]])for(const[x,y,r]of b)p.disc(S/2+x*z+o*r,S/2+y*z+o*r,r*z*l,k[m]);if(t>.3)for(let y=0;y<S;y++)for(let x=0;x<S;x++)if(bayer(x,y)<(t-.3)*1.350)p.d[y*S+x]=null;return p.img()})}
// 点の細かさをそろえた土ぼこり
const dust=(R,s,k)=>puff(R*2,s,k).map(i=>(i.u=2,i));
// ちぎれた黒煙が広がって消えるまで
const wisp=n=>{const i=sprite(n),z=k=>{const c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(i,0,0,c.width,c.height);c.u=2;return c};return[z(.45),z(.7),i,i,thin(i,.3),thin(i,.55),thin(i,.8)].map(c=>{c.ax=c.width/4;c.ay=c.height/4;return c})};

WU.px={char,flip,cut,band,Px,sprite,frames,soldier,vehicle,plane,dust,wisp,thin,flat,ramp,mix,rgb,hex,fbm,noise,hash,seeded,bayer,clamp,smooth,tier,INK,FIRE,SMK};
})(globalThis);
