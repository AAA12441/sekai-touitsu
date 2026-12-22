// 戦闘の画面。結果は計算済みで、ここでは見せるだけ。戦場の絵は battlescene.js(ドット絵の舞台)が描く
(function(G){'use strict';const WU=G.WU,el=document.getElementById('battle');WU.sound=true;
WU.playBattle=(r,done)=>{const S=WU.S,meA=r.a===S.me,L=meA?r.a:r.d,Rn=meA?r.d:r.a,li=meA?0:1,ri=1-li,T=WU.M[r.t].t,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const col=n=>WU.NAT[n][2],sum=(m,e)=>{const by={};for(const k in e){if(k.startsWith('nav')&&!r.sea)continue;const c=k.slice(0,-1),x=by[c]=by[c]||[c,1,0];x[1]=Math.max(x[1],+k.slice(-1));x[2]+=e[k]}return[['inf',S.N[m]?S.N[m].rs.inf:1,1],...Object.values(by)]};// [種類,世代,数]
 const kits=[sum(L,meA?r.ae:r.de),sum(Rn,meA?r.de:r.ae)];
 el.hidden=false;el.innerHTML=`<div class="bt"><h2>${WU.M[r.t].n}の戦い</h2><div class="vs"><div>${WU.mark(L,1)}<span class="lab" style="color:#d6cba6">${WU.nm(L)}${meA&&r.co.length?'と連合軍':''}</span><span class="big" id="bl"></span></div><div>${WU.mark(Rn,1)}<span class="lab" style="color:#d6cba6">${WU.nm(Rn)}${!meA&&r.co.length?'と連合軍':''}</span><span class="big" id="br"></span></div></div><div class="tug" style="--c1:${col(L)};--c2:${col(Rn)}"><i id="tg"></i></div></div><canvas></canvas><div class="bb">${[1,2,4].map(s=>`<button class="btn sub" data-s="${s}">${s}倍速</button>`).join('')}<button class="btn sub" data-s="0">スキップ</button></div>`;
 const cv=el.querySelector('canvas'),c=cv.getContext('2d'),dp=Math.min(2,G.devicePixelRatio||1),q=cv.getBoundingClientRect(),W=q.width,H=q.height;cv.width=W*dp;cv.height=H*dp;c.scale(dp,dp);
 const bl=el.querySelector('#bl'),br=el.querySelector('#br'),tg=el.querySelector('#tg'),bb=el.querySelector('.bb');let sp=WU.speed||1,t=0,last=performance.now(),over=false;
 const mk=()=>bb.querySelectorAll('[data-s]').forEach(b=>b.classList.toggle('on',+b.dataset.s===sp));mk();
 const N=r.rounds.length-1,D=Math.max(6.5,Math.min(11,N*.85));
 const view=WU.battleScene(cv,{t:T,seed:r.t,sea:r.sea,navy:r.sea&&Object.keys(r.ae).some(k=>k.startsWith('nav')),atkL:meA,col:[col(L),col(Rn)],kit:kits,men:[r.rounds[0][li],r.rounds[0][ri]],took:r.took,calm});
 function frame(now){if(el.hidden)return;const dt=Math.max(0,Math.min(.15,(now-last)/1000));last=now;if(!over)t+=dt*sp;const p=N?Math.min(1,t/D):1,f=p*N,i=Math.min(N,Math.floor(f)),k=f-i,A=r.rounds[i],B=r.rounds[Math.min(N,i+1)],v=(j)=>A[j]+(B[j]-A[j])*k;
  const ml=v(li),mr=v(ri),pl=v(2+li),prr=v(2+ri);bl.textContent=WU.fmt(ml);br.textContent=WU.fmt(mr);
  let fr=.5+(pl-prr)*.55;if(!over&&!calm)fr+=Math.sin(t*3.1)*.035+Math.sin(t*7.3)*.018;const winL=(r.win&&meA)||(!r.win&&!meA);if(over)fr=winL?.86:.14;fr=Math.max(.12,Math.min(.88,fr));tg.style.width=fr*100+'%';
  view.frame({dt,sp,p,fr,mf:[ml/(r.rounds[0][li]||1),mr/(r.rounds[0][ri]||1)],al:pl,ar:prr,over,winL});if(p>=1&&!over)finish();requestAnimationFrame(frame)}
 function finish(){if(over)return;over=true;t=D;const won=winMe(),meL=meA?r.lossA:r.lossD,enL=meA?r.lossD:r.lossA,z=r.sur;
  const eqL=(e0,e1)=>{const o=[];for(const k in e0){if(k.startsWith('nav')&&!e1[k]&&!r.took)continue;const d=e0[k]-(e1[k]||0);if(d>0)o.push([d,k])}return o.sort((a,b)=>b[0]-a[0]).slice(0,3)};
  const cas=c=>`<div class="lab">${['戦死','負傷','捕虜'].map((x,j)=>c[j]?`${x}${WU.fmt(c[j])}`:'').filter(Boolean).join('・')}</div>`,list=(n,e0,e1)=>eqL(e0,e1).map(([d,k])=>`${WU.eqOf(n,k).n} −${WU.fmt(d)}`).join('、')||'なし';
  bb.innerHTML=`<div class="res"><h2>${meA?(r.took?'占領に成功':won?'勝利、占領はできず':'攻撃は失敗'):(won?'守り抜いた':r.took?'奪われた':'敗れたが、占領は防いだ')}</h2>${r.win&&!r.took?`<p style="margin:0 0 6px">${meA?'敵を破ったが地域を押さえきれず、部隊は引き揚げた。敵の守りは薄くなっている。':'守備隊は敗れたが、敵も地域を押さえきれずに引き揚げた。'}</p>`:''}<div class="kv"><span>味方の損害</span><b>${WU.fmt(meL)}人</b></div>${cas(meA?r.cas.a:r.cas.d)}<div class="kv"><span>敵の損害</span><b>${WU.fmt(enL)}人</b></div>${cas(meA?r.cas.d:r.cas.a)}${r.co.length?`<div class="lab">連合軍:${r.co.map(z=>`${WU.nm(z.n)} ${WU.fmt(z.m)}人(損害${WU.fmt(z.loss)}人)`).join('、')}${r.took&&r.to!==r.a?`。占領地は${WU.nm(r.to)}の領土になった`:''}</div>`:''}<div class="lab">失った装備:${meA?list(r.a,r.ae,r.ae1):list(r.d,r.de,r.de1)}</div>${z?`<p style="margin:8px 0 0">首都が陥落。降伏率は${z.p}%。<strong>${WU.nm(r.d)}は${z.ok?'降伏した。':'降伏せず、抵抗を続けている。'}</strong></p>`:r.dead?`<p style="margin:8px 0 0"><strong>${WU.nm(r.d)}は滅亡した。</strong></p>`:''}<button class="btn red w" data-s="x">地図へ戻る</button></div>`}
 const winMe=()=>meA?r.win:!r.win;
 bb.onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const s=b.dataset.s;if(s==='x'){el.hidden=true;el.innerHTML='';done&&done()}else if(s==='0'){t=D;}else{sp=WU.speed=+s;mk()}};
 requestAnimationFrame(frame)};
})(globalThis);
