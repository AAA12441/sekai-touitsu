// タイトルの背景(世界地図と、戦車・軍艦・戦闘機のドット絵)を作る。Playwright と Chromium が要る。node tools/buildtitle.js
// 地図は game/js/map.js、ドット絵は game/js/sprites.js から描く。外の素材は使わない
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),{chromium}=require('playwright'),OUT=path.join(R,'game/assets/title');
(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.goto('about:blank');await p.evaluate(()=>{globalThis.WU={}});
for(const f of['map','sprites','pixelart'])await p.addScriptTag({path:path.join(R,`game/js/${f}.js`)});
const save=async(n,u)=>{const d=Buffer.from(u.split(',')[1],'base64');fs.writeFileSync(path.join(OUT,n),d);console.log(n,d.length)};
await save('world.webp',await p.evaluate(()=>{const D=WU.MAP,W=2160,H=1080,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),z=W/360,X0=-28,Y0=-88;
 const A=D.arcs.map(([,,d])=>{const o=[];let u=0,v=0;for(let i=0;i<d.length;i+=2){u+=d[i];v+=d[i+1];o.push([u/200,v/200])}return o}),wrap=[0,360];
 x.fillStyle='#1a2627';x.fillRect(0,0,W,H);
 const each=f=>{for(const o of wrap){x.save();x.scale(z,z);x.translate(-X0+o-0,-Y0);f();x.restore()}};
 const put=(q,p)=>{q.moveTo(...p[0]);for(let i=1;i<p.length;i++)q.lineTo(...p[i])},coast=new Path2D(),nat=new Path2D(),land=new Path2D(),M=D.reg;
 D.arcs.forEach(([a,b],k)=>{if(b<0)put(coast,A[k]);else if(M[a].o!==M[b].o)put(nat,A[k])});
 for(const m of M)for(const g of m.r){let first=true;for(const k of g){const q=k<0?A[~k].slice().reverse():A[k];for(const t of q){first?land.moveTo(...t):land.lineTo(...t);first=false}}land.closePath()}
 const st=(p,k,l)=>{x.strokeStyle=k;x.lineWidth=l/z;x.lineJoin='round';x.stroke(p)};
 each(()=>{const g=new Path2D();for(let a=-180;a<=180;a+=15){g.moveTo(a,-200);g.lineTo(a,120)}for(let y=-150;y<=90;y+=15){g.moveTo(-180,y);g.lineTo(180,y)}st(g,'#2f4142',1)});
 each(()=>{for(const[k,l]of[['#203032',30],['#263a3b',18],['#2f4746',8]])st(coast,k,l)});
 each(()=>{x.fillStyle='#39413a';x.fill(land);st(land,'#39413a',1)});each(()=>{st(nat,'#1f2621',1.6);st(coast,'#8d8a6d',1.5)});
 return c.toDataURL('image/webp',.72)}));
await save('units.png',await p.evaluate(()=>{const{sprite}=WU.px,L=[['ship',{flag:'#8a5148'}],['arm0',{flag:'#8a5148',cloth:['#1e2118','#30372a','#454f3a','#5d6a4c','#79875f','#9aa77c']}],['ftr0',{flag:'#8a5148'}]].map(([n,o])=>sprite(n,o)).map(s=>s.c||s),w=Math.max(...L.map(s=>s.width)),c=document.createElement('canvas');c.width=w;c.height=L.reduce((a,s)=>a+s.height,0);const x=c.getContext('2d');let y=0;window.info=[];for(const s of L){x.drawImage(s,0,y);info.push([s.width,s.height,y]);y+=s.height}return c.toDataURL('image/png')}));
console.log(JSON.stringify(await p.evaluate(()=>info)));await b.close()})();
