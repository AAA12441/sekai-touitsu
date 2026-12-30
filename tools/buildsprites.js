// 戦闘のドット絵(game/js/sprites.js)の作り直し:node tools/buildsprites.js <元の絵8枚 1.png〜8.png を置いたフォルダ>
// 元の絵は背景がマゼンタの1536×1024。背景を抜き、ドットを決めた大きさにそろえ、色を減らして文字にする。playwright が必要
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),dir=process.argv[2];
/* 切り出す場所。[名前,絵の番号,左,上,幅,高さ,基準点x,基準点y,ドット1つの元の大きさ,砲口x,砲口y]
   基準点は、地上の物なら足もとの中央、爆発なら置く位置 */
const L=[],add=(...a)=>L.push(a);
// 兵士は2種類。1枚目が今の装備、8枚目(名前の頭に x)が近未来の装備で、並びは同じ。1枚目の撃つ絵は、右の銃口の炎を切り落とす
for(const[p,s]of[['',1],['x',8]]){for(let i=0;i<6;i++)add(p+'run'+i,s,i*256,0,256,256,i*256+105,244,4.6);
 [['stand0',0,256],['stand1',256,204],['kneel0',512,256],['kneel1',768,204],['prone0',1000,271,1140],['prone1',1271,238,1401]].forEach(([n,x,w,a])=>add(p+n,s,x,256,w,256,a||x+105,499,4.6));
 [['cheer0',0,256],['cheer1',256,256],['fall0',512,256],['fall1',768,256],['dead0',1024,256,1145]].forEach(([n,x,w,a])=>add(p+n,s,x,512,w,256,a||x+105,756,4.6))}
const V=[['arm',231,3.3,3.3,3.3,[448,95],[995,102],[1498,102]],['art',484,3.9,3.3,3.3,[460,322],[983,308],[1498,318]],['at',735,3.9,3.7,3.5,[453,634],[758,550],[1288,556]],['aa',997,3.3,3.3,3.3,[302,805],[798,788],[1336,826]]];
V.forEach(([n,y,a,b,c,...m],j)=>[a,b,c].forEach((d,i)=>add(n+i,2,i*512,j*256,512,256,[[240,740,1260],[200,740,1255],[200,760,1270],[255,765,1278]][j][i],y,d,...m[i])));
for(let i=0;i<3;i++)add('ftr'+i,3,i*512,0,512,256,i*512+256,130,3.5),add('bmb'+i,3,i*512,256,512,256,i*512+256,385,3.5);
add('ship',3,0,512,1024,512,512,902,4);add('land0',3,1024,512,512,256,1272,716,3.5);
// 海の戦いの軍艦。ship と同じ絵を小さくしたもの。色の組は、ほかの絵の色が変わらないように、いまの色から選ぶ(LATE)
const LATE=new Set(['ship1']);add('ship1',3,0,512,1024,512,512,902,6.6,912,762);add('land1',3,1024,768,512,256,1272,973,3.5);
[['big',5],['mid',7.5],['small',12.5]].forEach(([n,d])=>{for(let i=0;i<6;i++)add(n+i,4,i%3*512,(i/3|0)*512,512,512,i%3*512+256,(i/3|0)*512+370,d)});
[[1185,625,170,105],[1190,640,145,115],[1310,725,155,100],[1095,783,140,85],[1280,845,110,65]].forEach(([x,y,w,h],i)=>i!==0&&add('puff'+(i-1),4,x,y,w,h,x+w/2,y+h/2,4));
for(let i=0;i<4;i++)add('fire'+i,5,i*256,0,256,256,[140,393,634,882][i],238,4.6);
add('mfa0',5,1024,60,256,150,1102,165,9);add('mfa1',5,1280,60,256,170,1307,170,9);add('mfb0',5,1024,60,256,190,1102,165,4.4);add('mfb1',5,1280,60,256,170,1307,170,4.4);
[[135],[382],[618],[882],[1118],[1390]].forEach(([a],i)=>add('smoke'+i,5,[0,256,520,770,1028,1290][i],256,[256,256,240,235,225,246][i],256,a,490,5));
for(let i=0;i<6;i++)add('water'+i,5,i*256,512,256,256,i*256+[136,130,122,120,116,115][i],746,4.2);
[['bags',135,4.6],['hedge',388,4.6],['wire',642,4.2],['rock',890,5],['stump',1143,4.6],['rubble',1401,4.6]].forEach(([n,a,d],i)=>add(n,5,i*256,800,256,224,a,987,d));add('stone',5,768,800,256,224,890,987,8);
[['pine',265],['tree',757],['palm',1232]].forEach(([n,a],i)=>add(n,6,i*512,0,512,512,a,486,4.6));
add('house',6,0,512,512,512,258,987,5);add('ruin',6,512,512,480,512,752,987,4.6);add('wreck',6,1000,512,536,512,1240,987,3.6);
// 7枚目:残骸と街の建物
[['wart0',0,0,250,232,3.9],['wart1',512,0,730,232,3.3],['wat1',1024,0,1265,232,3.7],['waa0',0,250,250,496,3.3],['waa1',512,250,765,496,3.3],['waa2',1024,250,1265,496,3.3]].forEach(([n,x,y,a,b,d])=>add(n,7,x,y,512,246,a,b,d));
add('high',7,0,512,512,512,257,987,4.6);add('shop',7,512,512,512,512,767,987,4.6);add('pole',7,1024,512,512,512,1280,987,4.6);
// 国や地形の色に塗り替える種類。0:そのまま 1:布や鉄板や葉 2:国の色の目印 3:肌
// 色の組。5枚目は、炎・煙・水と障害物で分ける
const grp=(n,s)=>s===5&&OBST.has(n)?9:s;
const OBST=new Set(['bags','hedge','wire','rock','stump','rubble','stone']),LEAF=new Set(['pine','tree','palm']),STONE=new Set(['rock','stone']);
const kind=(n,s,r,g,b)=>{const M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,S=M?d/M:0,l=(r*.3+g*.59+b*.11)/255;let h=d?M===r?((g-b)/d*60+360)%360:M===g?120+(b-r)/d*60:240+(r-g)/d*60:0;
 if(l<.15)return 0;if((s<4||s===8||n==='wreck')&&S>.45&&(h<14||h>345))return 2;if((s===1||s===8)&&h>=14&&h<36&&S>.3&&l>.5)return 3;if((s<3||s===8)&&h>=34&&h<95&&S>.12)return 1;if(s===3&&(S<.12||h>190&&h<270))return 1;if(LEAF.has(n)&&h>=58&&h<170&&S>.2)return 1;if(STONE.has(n))return 1;return 0};
const A='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
(async()=>{const B=await chromium.launch(),P=await B.newPage(),img={},out={},pals={};
 for(let i=1;i<=8;i++)img[i]=Buffer.from(await P.evaluate(async u=>{const i=new Image();i.src=u;await i.decode();const v=document.createElement('canvas');v.width=1536;v.height=1024;const g=v.getContext('2d');g.drawImage(i,0,0,1536,1024);const d=g.getImageData(0,0,1536,1024).data;let s='';for(let k=0;k<d.length;k+=32768)s+=String.fromCharCode(...d.subarray(k,k+32768));return btoa(s)},'data:image/png;base64,'+fs.readFileSync(path.join(dir,i+'.png')).toString('base64')),'base64');
 await B.close();
 // マゼンタの混ざり具合から透明度を出し、混ざった分を取り除く
 const px=(s,x,y)=>{const o=(y*1536+x)*4,d=img[s],r=d[o],g=d[o+1],b=d[o+2],m=Math.max(0,Math.min(r,b)-g-14)/236;if(m>.5||s===4&&r>180&&b>g+8)return null;const u=c=>Math.max(0,Math.min(255,c/(1-m)));return[u(r-m*251),u(g-m*3),u(b-m*251)]};
 // 種類ごとに、絵1枚につき色を決める(k平均法)
 for(let s=1;s<=9;s++){const c=[[],[],[],[]];for(const e of L)if(grp(e[0],e[1])===s&&!LATE.has(e[0]))for(let y=e[3];y<e[3]+e[5]&&y<1024;y+=2)for(let x=e[2];x<e[2]+e[4];x+=2){const q=px(e[1],x,y);if(q)c[kind(e[0],e[1],...q)].push(q)}
  const pal=[];c.forEach((l,k)=>{if(l.length<20)return;const n=k===2?3:k===3?4:k===1?14:s>4?30:24;l.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);// 半分は明るさの順に等間隔、残りはまだ無い色から選び、少ししか使われない色も残す
   const C0=Array.from({length:n+1>>1},(_,i)=>l[(i+.5)/(n+1>>1)*l.length|0].slice()),far=l.filter((_,i)=>i%Math.ceil(l.length/6000)===0);while(C0.length<n){let b=0,bd=-1;for(const q of far){const d=Math.min(...C0.map(p=>(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2));if(d>bd)bd=d,b=q}C0.push(b.slice())}let C=C0;
   for(let t=0;t<14;t++){const z=C.map(()=>[0,0,0,0]);for(let i=0;i<l.length;i+=1+(l.length/30000|0)){const q=l[i];let b=0,bd=1e9;C.forEach((p,j)=>{const d=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;if(d<bd)bd=d,b=j});z[b][0]+=q[0];z[b][1]+=q[1];z[b][2]+=q[2];z[b][3]++}C=C.map((p,j)=>z[j][3]?z[j].slice(0,3).map(v=>v/z[j][3]):p)}
   for(const p of C)pal.push([p,k])});if(pal.length>A.length)throw Error('色が多すぎる');pals[s]=pal}
 const near=(s,q,k)=>{let b=-1,bd=1e9;pals[s].forEach(([p,t],j)=>{if(t!==k)return;const d=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;if(d<bd)bd=d,b=j});return b};
 for(const[n,s,X,Y,W,H,ax,ay,d,mx,my]of L){const u=grp(n,s),x0=Math.floor((X-ax)/d),x1=Math.ceil((X+W-ax)/d),y0=Math.floor((Y-ay)/d),y1=Math.ceil((Y+H-ay)/d),w=x1-x0,h=y1-y0,g=new Int8Array(w*h).fill(-1);
  // ドット1つ分の範囲で、いちばん多い色を選ぶ。目印の赤は細いので重くみる
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const v={};let on=0,all=0;for(let y=Math.round(ay+(y0+j)*d);y<Math.round(ay+(y0+j+1)*d);y++)for(let x=Math.round(ax+(x0+i)*d);x<Math.round(ax+(x0+i+1)*d);x++){all++;if(x<X||y<Y||x>=X+W||y>=Y+H||y>=1024||x>=1536)continue;const q=px(s,x,y);if(!q)continue;on++;const k=kind(n,s,...q),c=near(u,q,k);if(c>=0)v[c]=(v[c]||0)+(k===2?2:1)}
   if(on>=all*.45){let b=-1,m=0;for(const c in v)if(v[c]>m)m=v[c],b=+c;g[j*w+i]=b}}
  // 余白を落とす
  let l=w,r=-1,t=h,b=-1;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(g[j*w+i]>=0){l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,j);b=Math.max(b,j)}
  let z='',p=null,c=0;const put=()=>{if(p!==null)z+=p+(c>1?c:'')};for(let j=t;j<=b;j++)for(let i=l;i<=r;i++){const q=g[j*w+i]<0?'.':A[g[j*w+i]];if(q===p)c++;else{put();p=q;c=1}}put();
  out[n]=[u,r-l+1,b-t+1,-x0-l,-y0-t,z];if(mx)out[n].push(Math.round((mx-ax)/d),Math.round((my-ay)/d))}
 const hx=p=>p.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
 fs.writeFileSync(path.join(__dirname,'../game/js/sprites.js'),`// 戦闘のドット絵。tools/buildsprites.js で作る。手で直さない\n// PAL:絵ごとの色と塗り替えの種類(1:布や葉 2:国の色 3:肌) SPR:[色の組,幅,高さ,基準点x,基準点y,点の並び(色の文字と続く数、「.」は透明),砲口x,砲口y]\n(function(G){'use strict';const WU=G.WU=G.WU||{};\nWU.PAL={${Object.entries(pals).map(([s,p])=>s+":'"+p.map(([c,k])=>hx(c)+k).join('')+"'").join(',\n')}};\nWU.SPR={\n${Object.entries(out).map(([n,v])=>n+':'+JSON.stringify(v)).join(',\n')}};\n})(globalThis);\n`);
 console.log(Object.keys(out).length+'個',fs.statSync(path.join(__dirname,'../game/js/sprites.js')).size)})();
