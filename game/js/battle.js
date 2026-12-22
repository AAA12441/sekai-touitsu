// 戦闘の競り合い演出。結果は計算済みで、ここでは見せるだけ
(function(G){'use strict';const WU=G.WU,el=document.getElementById('battle');let ac=null;WU.sound=true;
function boom(v=.12,f=140){if(!WU.sound)return;try{ac=ac||new(G.AudioContext||G.webkitAudioContext)();const n=ac.sampleRate*.35,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3;const s=ac.createBufferSource(),g=ac.createGain(),l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=f*4;g.gain.value=v;s.buffer=b;s.connect(l).connect(g).connect(ac.destination);s.start()}catch{}}
const SKY={p:['#b7a271','#6d6a40'],f:['#8c9a78','#35452c'],m:['#a7a597','#575a50'],d:['#d9b77c','#a97f45'],j:['#92a271','#2f4a2b'],a:['#b9c3c4','#dfe3de'],c:['#a28d76','#4b463e']};
WU.playBattle=(r,done)=>{const S=WU.S,meA=r.a===S.me,L=meA?r.a:r.d,Rn=meA?r.d:r.a,li=meA?0:1,ri=1-li,T=WU.M[r.t].t,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const col=n=>WU.NAT[n][2],sum=(m,e)=>{const o=[['inf',WU.S.N[m]?WU.S.N[m].rs.inf:1]];const by={};for(const k in e)if(!(k.startsWith('nav')&&!r.sea)){const c=k.slice(0,-1);by[c]=(by[c]||0)+e[k]}Object.entries(by).filter(x=>x[0]!=='nav').sort((a,b)=>b[1]-a[1]).slice(0,5).forEach(([c])=>{const g=Math.max(...Object.keys(e).filter(k=>k.startsWith(c)).map(k=>+k.slice(-1)));o.push([c,g])});return o};
 const kits=[sum(L,meA?r.ae:r.de),sum(Rn,meA?r.de:r.ae)];
 el.hidden=false;el.innerHTML=`<div class="bt"><h2>${WU.M[r.t].n}の戦い</h2><div class="vs"><div>${WU.mark(L,1)}<span class="lab" style="color:#d6cba6">${WU.nm(L)}${meA&&r.co.length?'と連合軍':''}</span><span class="big" id="bl"></span></div><div>${WU.mark(Rn,1)}<span class="lab" style="color:#d6cba6">${WU.nm(Rn)}${!meA&&r.co.length?'と連合軍':''}</span><span class="big" id="br"></span></div></div><div class="tug" style="--c1:${col(L)};--c2:${col(Rn)}"><i id="tg"></i></div></div><canvas></canvas><div class="bb">${[1,2,4].map(s=>`<button class="btn sub" data-s="${s}">${s}倍速</button>`).join('')}<button class="btn sub" data-s="0">スキップ</button></div>`;
 const cv=el.querySelector('canvas'),c=cv.getContext('2d'),dp=Math.min(2,G.devicePixelRatio||1),q=cv.getBoundingClientRect(),W=q.width,H=q.height;cv.width=W*dp;cv.height=H*dp;c.scale(dp,dp);
 const bl=el.querySelector('#bl'),br=el.querySelector('#br'),tg=el.querySelector('#tg'),bb=el.querySelector('.bb');let sp=WU.speed||1,t=0,last=performance.now(),over=false,shots=[],puffs=[],shake=0,nb=0;
 const mk=()=>bb.querySelectorAll('[data-s]').forEach(b=>b.classList.toggle('on',+b.dataset.s===sp));mk();
 const N=r.rounds.length-1,D=Math.max(2.6,Math.min(6.5,N*.52));
 const units=[0,1].map(s=>{const a=[];for(let k=0;k<18;k++){const row=k%6,u=kits[s][k%kits[s].length];a.push({c:u[0],g:u[1],row,x:Math.random()*.5+Math.floor(k/6)*.9,o:Math.random(),j:Math.random()*6})}return a});
 const hy=H*.36,g=c.createLinearGradient(0,0,0,hy);g.addColorStop(0,'#3a2f28');g.addColorStop(1,SKY[T][0]);const g2=c.createLinearGradient(0,hy,0,H);g2.addColorStop(0,SKY[T][1]);g2.addColorStop(1,'#1c1a13');
 const hills=Array.from({length:14},(_,i)=>[i*W/12,Math.random()]);
 function frame(now){if(el.hidden)return;const dt=Math.max(0,Math.min(.15,(now-last)/1000));last=now;if(!over)t+=dt*sp;const p=N?Math.min(1,t/D):1,f=p*N,i=Math.min(N,Math.floor(f)),k=f-i,A=r.rounds[i],B=r.rounds[Math.min(N,i+1)],v=(j)=>A[j]+(B[j]-A[j])*k;
  const ml=v(li),mr=v(ri),pl=v(2+li),prr=v(2+ri);bl.textContent=WU.fmt(ml);br.textContent=WU.fmt(mr);
  let fr=.5+(pl-prr)*.55;if(!over&&!calm)fr+=Math.sin(t*3.1)*.035+Math.sin(t*7.3)*.018;const winL=(r.win&&meA)||(!r.win&&!meA);if(over)fr=winL?.86:.14;fr=Math.max(.12,Math.min(.88,fr));tg.style.width=fr*100+'%';
  c.save();if(shake>0&&!calm){c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake*=.85}
  c.fillStyle=g;c.fillRect(-9,-9,W+18,hy+10);c.fillStyle='#0002';c.beginPath();c.moveTo(-9,hy);for(const[x,h]of hills)T==='c'?(c.lineTo(x,hy-20-h*50),c.lineTo(x+W/15,hy-20-h*50),c.lineTo(x+W/15,hy)):T==='m'?(c.lineTo(x,hy-20-h*70),c.lineTo(x+W/24,hy-8)):c.quadraticCurveTo(x,hy-10-h*26,x+W/12,hy-6);c.lineTo(W+9,hy);c.fill();
  c.fillStyle=g2;c.fillRect(-9,hy,W+18,H);
  const lx=W*fr;c.strokeStyle='#e2331d';c.setLineDash([9,7]);c.lineWidth=3;c.beginPath();c.moveTo(lx+14,hy);c.lineTo(lx-14,H);c.stroke();c.setLineDash([]);
  for(let row=0;row<6;row++){for(const s of[0,1]){const al=s?prr:pl;for(const u of units[s]){if(u.row!==row||u.o>al*1.05)continue;const air=u.c==='ftr'||u.c==='bmb',sc=(air?.95:.8)+row*.14,y=air?hy*.2+row*hy*.1+Math.sin(t*2+u.j)*4:hy+14+(row+.4)*(H-hy-40)/6,gap=26+row*3,x=s?lx+gap+u.x*W*.19:lx-gap-u.x*W*.19;
    c.save();c.translate(x+(calm?0:Math.sin(t*5+u.j)*2),y);c.scale(s?-sc:sc,sc);c.translate(-32,-16);if(!air){c.fillStyle='#0004';c.beginPath();c.ellipse(32,31,28,4,0,0,7);c.fill()}c.fillStyle=mixc(col(s?Rn:L),air?.62:.85-row*.03);const P=WU.iconPath(u.c,u.g);c.fill(P);c.strokeStyle='#0d0e0a';c.lineWidth=.9;c.stroke(P);c.restore();
    if(!over&&Math.random()<dt*sp*.9){shots.push({x,y,d:s?-1:1,l:.35,h:air});if(nb++%5===0)boom(.05+Math.random()*.06,90+Math.random()*120)}}}}
  for(const z of shots){z.x+=z.d*dt*sp*520;z.y+=z.h?dt*sp*160:0;z.l-=dt*sp;c.strokeStyle='#ffe9a0';c.lineWidth=2.4;c.beginPath();c.moveTo(z.x,z.y);c.lineTo(z.x-z.d*16,z.y-(z.h?5:0));c.stroke();if(z.l<=0){puffs.push({x:z.x,y:z.y,a:1,r:4+Math.random()*7});shake=Math.max(shake,2)}}shots=shots.filter(z=>z.l>0);
  for(const z of puffs){z.a-=dt*sp*1.6;z.r+=dt*sp*24;c.globalAlpha=Math.max(0,z.a);c.fillStyle=z.a>.75?'#ffd070':z.a>.5?'#d9662a':'#4a443a';c.beginPath();c.arc(z.x,z.y,z.r,0,7);c.fill()}c.globalAlpha=1;puffs=puffs.filter(z=>z.a>0);c.restore();
  if(p>=1&&!over)finish();requestAnimationFrame(frame)}
 function finish(){if(over)return;over=true;t=D;boom(.25,70);const won=winMe(),meL=meA?r.lossA:r.lossD,enL=meA?r.lossD:r.lossA,z=r.sur;
  const eqL=(e0,e1)=>{const o=[];for(const k in e0){if(k.startsWith('nav')&&!e1[k]&&!r.win)continue;const d=e0[k]-(e1[k]||0);if(d>0)o.push([d,k])}return o.sort((a,b)=>b[0]-a[0]).slice(0,3)};
  const list=(n,e0,e1)=>eqL(e0,e1).map(([d,k])=>`${WU.eqOf(n,k).n} −${WU.fmt(d)}`).join('、')||'なし';
  bb.innerHTML=`<div class="res"><h2>${meA?(won?'占領に成功':'攻撃は失敗'):(won?'守り抜いた':'奪われた')}</h2><div class="kv"><span>味方の損害</span><b>${WU.fmt(meL)}人</b></div><div class="kv"><span>敵の損害</span><b>${WU.fmt(enL)}人</b></div>${r.co.length?`<div class="lab">連合軍:${r.co.map(z=>`${WU.nm(z.n)} ${WU.fmt(z.m)}人(損害${WU.fmt(z.loss)}人)`).join('、')}${r.win&&r.to!==r.a?`。占領地は${WU.nm(r.to)}の領土になった`:''}</div>`:''}<div class="lab">失った装備:${meA?list(r.a,r.ae,r.ae1):list(r.d,r.de,r.de1)}</div>${z?`<p style="margin:8px 0 0">首都が陥落。降伏率は${z.p}%。<strong>${WU.nm(r.d)}は${z.ok?'降伏した。':'降伏せず、抵抗を続けている。'}</strong></p>`:r.dead?`<p style="margin:8px 0 0"><strong>${WU.nm(r.d)}は滅亡した。</strong></p>`:''}<button class="btn red w" data-s="x">地図へ戻る</button></div>`}
 const winMe=()=>meA?r.win:!r.win;
 bb.onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const s=b.dataset.s;if(s==='x'){el.hidden=true;el.innerHTML='';done&&done()}else if(s==='0'){t=D;}else{sp=WU.speed=+s;mk()}};
 requestAnimationFrame(frame)};
const mixc=(h,t)=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return`rgb(${v.map(x=>Math.round(x*t+18*(1-t)))})`};
})(globalThis);
