// パッシブスキルを習得したときの演出。戦いでも修行でも同じものを使う。終わる・飛ばす、どちらでも next を1度だけ呼び、結果の画面へ進む
(function(G){'use strict';const WU=G.WU,F=WU.fx,{RAR,INK,D,E3,seg,fade,clamp,rnd,TAU}=F,R=Math.round,PS=WU.PS;const GOLD='#ffd257',WHT='#fff6df';
// g:集まる c:伏せた勲章が回る o:表になって光る n:名前 e:終わり
const TM={N:{g:.35,o:.62,n:.7,e:1.500},R:{g:.4,o:.75,n:.85,e:1.700},SR:{g:.45,o:.9,n:1,e:2},SSR:{g:.6,o:1.200,n:1.350,e:2.700},UR:{g:.95,o:1.750,n:1.950,e:3.600}};
const TITLE={N:'新しいスキルを習得',R:'新しいスキルを習得',SR:'SRスキル習得',SSR:'SSRスキル習得',UR:'URスキル習得'};
// 勲章。k:横のつぶれ(裏返り) back:伏せているか
function medal(g,x,y,r,k,C,rar,ic,back,t){const w=Math.max(.06,Math.abs(k)),hi=rar==='SSR'||rar==='UR';g.save();g.translate(R(x),R(y));g.scale(w,1);
 // 綬
 for(const f of[1,-1])D.poly(g,[[f*2,-r*.7],[f*r*.62,-r*1.75],[f*r*1.02,-r*1.62],[f*r*.5,-r*.5]],back?'#3b3e3c':C.d,INK,2);D.poly(g,[[-r*.12,-r*.7],[-r*.72,-r*1.75],[-r*.92,-r*1.68],[-r*.34,-r*.6]],back?'#565a57':C.e);D.poly(g,[[r*.12,-r*.7],[r*.72,-r*1.75],[r*.92,-r*1.68],[r*.34,-r*.6]],back?'#565a57':C.e);
 const n=rar==='UR'?16:rar==='SSR'?12:rar==='SR'?8:rar==='R'?6:10,out=rar==='N'?1:1.16;if(rar==='N'){D.disc(g,0,0,r+3,INK);D.disc(g,0,0,r,back?'#5b605c':C.c)}else{D.star(g,0,0,r*out+4,INK,null,0,n,.8);D.star(g,0,0,r*out,back?'#5b605c':C.c,null,0,n,.8);if(rar==='UR'){D.star(g,0,0,r*1.02,back?'#474b48':C.e,null,TAU/32,n,.8)}}
 D.disc(g,0,0,r*.76,INK);D.disc(g,0,0,r*.7,back?'#2f3331':C.d);D.ring(g,0,0,r*.62,back?'#6d726e':hi?C.e:C.c,2,1);if(back){D.star(g,0,0,r*.34,'#6d726e')}else D.icon(g,ic,0,0,r*.92,rar==='UR'?'#ffe9a0':C.c);
 // 面を走る光
 const u=(t*.9)%1.600;if(!back&&u<1){g.save();g.beginPath();g.arc(0,0,r*1.1,0,TAU);g.clip();g.globalAlpha*=.6;D.poly(g,[[-r*1.6+u*r*3.4,-r*1.3],[-r*1.2+u*r*3.4,-r*1.3],[-r*2+u*r*3.4,r*1.3],[-r*2.4+u*r*3.4,r*1.3]],WHT);g.restore()}g.restore()}
const wrap=(S,s,z,w,n)=>{const L=[];let l='';for(const c of s){if(S.widthOf(l+c,z,F.BODY,700)>w){if('、。)」%'.includes(c)){l+=c;continue}const k=/[0-9.+−]$/.test(l)&&/[0-9.]/.test(c)?l.search(/[0-9.+−]+$/):/[ァ-ヶー]/.test(c)&&/[0-9.+−ァ-ヶー]$/.test(l)?l.search(/[0-9.+−ァ-ヶー]+$/)||l.length:l.length;L.push(l.slice(0,k));l=l.slice(k)+c;if(L.length===n)break}else l+=c}if(l&&L.length<n)L.push(l);return L};
function clip(S,o){const q=PS.BY[o.id],r=q.rarity,C=RAR[r],T=TM[r],hi=r==='SSR'||r==='UR',ur=r==='UR',cal=S.O.calm,ic=F.icons(q.id),P=()=>{const v=S.h<430,m=!v&&S.h<640;return{v,m,fx:v?.2:.5,fy:v?.3:m?.13:.17,mx:v?.2:.5,my:v?.68:m?.36:.41,tx:v?.66:.5,ty:v?.34:m?.58:.645,fs:v?Math.min(S.h*.3,110):Math.min(S.h*.17,S.w*.34,150),mr:v?S.h*.14:Math.min(S.h*(m?.075:.088),S.w*.17,76)}},K=()=>S.K,vis=(t,a,b)=>cal?(t>=a?1:0):E3.out(seg(t,a,b));
 return{d:1e9,name:'learn',rar:r,dim:t=>cal?.9:(ur?.95:.86)*E3.out(seg(t,0,.25)),
  low(g,t){const p=P(),k=K(),x=S.W*p.mx,y=S.H*p.my,rr=p.mr*k,W=S.W,H=S.H,o1=seg(t,T.o,T.o+.5);
   if(ur&&t>T.g*.6&&t<T.o){g.globalAlpha=.9*seg(t,T.g*.6,T.g);D.rays(g,x,y,rr*2.2*(1.3-seg(t,T.g*.6,T.o)*.6),Math.max(W,H),S.O.lite?14:26,'#7e150e',(t*14)|0,.045)}
   if(t>T.o){// 後光。ゆっくり回る
    const n=hi?16:10,a=vis(t,T.o,T.o+.3);g.save();g.globalAlpha=a*(hi?.42:.2);g.fillStyle=ur?'#d8371f':C.e;g.beginPath();for(let i=0;i<n;i++){const u=i/n*TAU+(cal?0:t*.16),l=Math.max(W,H)*(hi?.8:.42)*E3.out(o1);g.moveTo(x,y);g.lineTo(x+Math.cos(u-.075)*l,y+Math.sin(u-.075)*l);g.lineTo(x+Math.cos(u+.075)*l,y+Math.sin(u+.075)*l)}g.fill();if(ur){g.fillStyle='#ffb93c';g.beginPath();for(let i=0;i<n;i++){const u=(i+.5)/n*TAU-(cal?0:t*.1),l=Math.max(W,H)*.6*E3.out(o1);g.moveTo(x,y);g.lineTo(x+Math.cos(u-.03)*l,y+Math.sin(u-.03)*l);g.lineTo(x+Math.cos(u+.03)*l,y+Math.sin(u+.03)*l)}g.fill()}g.restore();
    for(let i=0;i<(ur?4:hi?3:r==='SR'?2:1);i++){const z=E3.out(seg(t,T.o+i*.09,T.o+.6+i*.09));if(z>0&&z<1){g.globalAlpha=1-z;D.ring(g,x,y,rr+z*W*(hi?.8:.42),i%2?C.e:C.c,8*(1-z)+1,1)}}}
   // 集まる力の線
   if(t<T.o&&!cal){g.globalAlpha=.8*fade(t/T.o,.15,.85);const n=ur?5:hi?4:3;for(let i=0;i<n;i++){const z=1-((t*1.500+i/n)%1);D.ring(g,x,y,rr*(.9+z*(ur?3:2)),i%2?C.e:C.c,2,1)}}
   // 勲章:伏せたまま回り、速くなって表へ返る
   const a0=vis(t,T.g*.55,T.g*.55+.2);if(a0>0){const u=clamp((t-T.g*.55)/(T.o-T.g*.55)),tu=ur?4.500:hi?3.500:2.500,ang=cal?0:t<T.o?Math.cos(E3.in(u)*Math.PI*2*tu*.5+Math.PI*tu*0):1,back=t<T.o,pop=back?1:1+.45*(1-E3.out(seg(t,T.o,T.o+.3)));g.globalAlpha=a0;const jit=back&&!cal?u*u*(ur?4:2):0;medal(g,x+(jit?rnd(-jit,jit):0),y+(jit?rnd(-jit,jit):0),rr*pop,ang,C,r,ic,back,t);if(back){g.globalAlpha=a0*u*.75;D.ring(g,x,y,rr*(1.2+u*.2),C.c,2+u*4,1)}
    if(!back&&hi){const l=vis(t,T.o+.1,T.o+.6);g.globalAlpha=1;F.laurel(g,x,y+rr*.1,rr*1.55,l*1.1,ur?'#ffd257':'#e6a92e');if(ur)for(let i=0;i<4;i++){const z=E3.back(seg(t,T.o+.2+i*.06,T.o+.4+i*.06)),v=-Math.PI/2+[-1.050,-.75,.75,1.050][i];if(z>0)F.crest(g,x+Math.cos(v)*rr*2.05,y+Math.sin(v)*rr*2.05,rr*.2*z,'#ffd257','#d8371f')}}}},
  top(h,t){const p=P(),w=S.w,H=S.h,f=vis(t,0,.25);
   // 将軍の顔
   const s=p.fs,x=w*p.fx-s/2,y=H*p.fy-s/2-(1-f)*30;h.save();h.globalAlpha=f;h.fillStyle=C.c;h.fillRect(x-4,y-4,s+8,s+8);h.fillStyle=INK;h.fillRect(x-2,y-2,s+4,s+4);S.face(o.gen,x,y,s,s,{z:1.05});h.strokeStyle=ur?'#d8371f':C.e;h.lineWidth=2;h.strokeRect(x+3,y+3,s-6,s-6);const nz=15,nm=`将軍${o.gen.nm}`;S.say(nm,w*p.fx,y+s+17,nz,'#f4efe0',{ax:.5,max:p.v?w*.36:w*.9,edge:'#0009'});h.restore();
   if(ur&&!cal&&t>T.o&&t<T.n+.3){// 一瞬だけ大きな肖像が横切る
    const q=E3.out5(seg(t,T.o,T.o+.2)),b=1-seg(t,T.n+.1,T.n+.3);h.save();h.globalAlpha=b;const bh=H*.34,by=H*p.my-bh/2;h.beginPath();h.moveTo(0,by+w*.06);h.lineTo(w,by-w*.06);h.lineTo(w,by+bh-w*.06);h.lineTo(0,by+bh+w*.06);h.closePath();h.clip();{const q2=h.createLinearGradient(0,0,w,0);q2.addColorStop(0,'#6e120d');q2.addColorStop(.3,'#262a27');q2.addColorStop(.7,'#262a27');q2.addColorStop(1,'#6e120d');h.fillStyle=q2;h.fillRect(0,by-60,w,bh+120)}const pw=Math.min(w*.62,bh*1.2);S.face(o.gen,w*.5-pw/2-(1-q)*w,by-10,pw,bh+20,{z:1.1});h.restore();h.globalAlpha=b;D.line(h,0,by+w*.06,w,by-w*.06,'#ffd257',4);D.line(h,0,by+bh+w*.06,w,by+bh-w*.06,'#ffd257',4)}
   // 大きな UR の字
   if(hi){const u=seg(t,T.o+.02,T.o+.18);if(u>0){const z=Math.min(w*(ur?.25:.17),H*.14),e=S.text(r,z,C.m,{font:F.NUM,wt:600,ew:.12});h.save();const Y=p.v?H*.13:H*p.ty-10,sc=cal?1:1+2.2*(1-E3.out5(u));S.put(e,w*p.tx,Y,{ax:.5,sc,al:Math.min(1,u*2),sk:-.12,sh:((t-T.o)*.6)%1.400});h.restore()}}
   const a=seg(t,T.n,T.n+.12);if(a<=0&&!cal)return;h.globalAlpha=cal?+(t>=T.n):Math.min(1,a*1.500);const cx=w*p.tx,mw=p.v?w*.6:Math.min(w*.92,560),ny=H*p.ty+(hi?Math.min(w*(ur?.25:.18),H*(ur?.115:.085))*(p.m?ur?1:1.2:1):0)*(p.v?.7:1),nz2=S.fitZ(q.name,{N:28,R:31,SR:36,SSR:44,UR:52}[r],mw),e=S.text(q.name,nz2,C.m);
   S.say(TITLE[r],cx,ny-nz2*.92,hi?17:15,C.c,{ax:.5,edge:'#0009'});if(ur){const lw=Math.min(mw,e.w+60)*E3.out(seg(t,T.n,T.n+.4));h.fillStyle='#ffd257';h.fillRect(cx-lw/2,ny-nz2*.62,lw,2);h.fillRect(cx-lw/2,ny+nz2*.62,lw,2)}
   S.put(e,cx,ny,{ax:.5,sc:cal?1:1+1.1*(1-E3.out5(seg(t,T.n,T.n+.16))),sh:seg(t,T.n+.3,T.n+.75)});
   const b=vis(t,T.n+.22,T.n+.42);h.globalAlpha=b;let fz=p.m||p.v?14:16,Y=ny+nz2*.62+(p.m||p.v?13:20);for(const l of q.lines.slice(0,2).flatMap(l=>wrap(S,l,fz,mw-10,2)).slice(0,3)){S.say(l,cx,Y,fz,'#f7f1e0',{ax:.5,edge:'#0009'});Y+=fz*1.400}
   // 3つの枠。空きへ収まるか、入れ替えになるか
   const c=vis(t,T.n+.45,T.n+.6);h.globalAlpha=c;const sz=p.m||p.v?32:Math.min(46,H*.09),gp=12,sy=Math.min(H-sz-(p.m||p.v?46:54),Math.max(Y-(p.m||p.v?4:-4),p.v||p.m?0:H*.86-sz)),sx=cx-(sz*3+gp*2)/2,n=o.have.length;for(let i=0;i<3;i++){const X=sx+i*(sz+gp),own=o.have[i],me=!o.full&&i===n,put=me?seg(t,T.n+.65,T.n+.85):0;h.fillStyle='#0c0b0acc';h.fillRect(X,sy,sz,sz);h.strokeStyle=own?RAR[PS.BY[own].rarity].c:me?C.c:'#7d786c';h.lineWidth=2;h.strokeRect(X+1,sy+1,sz-2,sz-2);if(own)D.icon(h,F.icons(own),X+sz/2,sy+sz/2,sz*.66,RAR[PS.BY[own].rarity].c);else if(put>0){const k=1+1.500*(1-E3.out5(put));h.fillStyle=C.d;h.fillRect(X+2,sy+2,(sz-4)*put,sz-4);D.icon(h,ic,X+sz/2,sy+sz/2,sz*.66*k,C.c)}}
   if(o.full&&t>T.n+.65)S.say('枠がいっぱい。このあと、残すスキルを選ぶ',cx,sy+sz+(p.m||p.v?11:16),13,'#ffcf8a',{ax:.5,max:mw,edge:'#0009'});h.globalAlpha=.75*c;S.say('画面を押すと進む',w/2,H-(p.m||p.v?12:20),13,'#cfc9b8',{ax:.5})},
  cue:[[0,()=>S.snd('fxgather')],...Array.from({length:ur?16:hi?10:6},(_,i)=>[i*T.g*1.3/(ur?16:hi?10:6),()=>{const p=P(),x=S.W*p.mx,y=S.H*p.my;for(let j=0;j<4;j++){const u=rnd(TAU),l=S.W*rnd(.4,.75);S.burst(x+Math.cos(u)*l,y+Math.sin(u)*l,ur?3:2,[C.c,C.e,WHT],{v:30,g:0,l:.75,to:[x,y]})}}]),
   [T.o,()=>{const p=P(),x=S.W*p.mx,y=S.H*p.my;S.snd(ur?'fxlearnur':hi?'fxlearnssr':'fxlearn');S.flash(ur?'#ff5a2c':C.c,hi?.5:.3,.28);S.shake(ur?9:hi?6:2);S.burst(x,y,{N:14,R:22,SR:36,SSR:70,UR:120}[r],[C.c,C.e,WHT],{v:hi?380:220,l:hi?1.100:.7,g:120,tail:.02})}],...(ur?[[T.o+.25,()=>S.flash('#ffd257',0)]]:[]),[T.n,()=>S.shake(hi?5:1)],[T.n+.68,()=>S.snd(o.full?'tap':'fxslot')],
   // 余韻に漂う光
   ...(hi?Array.from({length:ur?40:22},(_,i)=>[T.o+.3+i*.2,()=>S.burst(rnd(S.W),S.H+4,2,[C.c,C.e],{v:26,a:-Math.PI/2,w:.4,g:-14,drag:.2,l:3.500,r:20})]):[])]}}
/* q:{id:スキル, full:枠がいっぱいか, have:いま持つスキル} gen:{c,x,n,nm} */
let cur=null; // 続けて呼ばれたら、前の演出は結果へ進めずに取り消す
F.learn=(q,gen,next)=>{if(cur)cur.stop();const O=F.opt();if(!O.lrn||!PS.BY[q.id]){next();return null}
 const rr=PS.BY[q.id].rarity,own=['fxgather','fxslot',rr==='UR'?'fxlearnur':rr==='SSR'?'fxlearnssr':'fxlearn'];WU.snd&&WU.snd.prep&&WU.snd.prep(own);
 const el=document.createElement('div');el.id='fxlearn';el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label',`将軍${gen.nm}が「${PS.BY[q.id].name}」を習得した。押すと進む`);(document.getElementById('app')||document.body).append(el);
 const S=F.stage(el,null),c=S.add(clip(S,{id:q.id,full:!!q.full,have:q.have||[],gen})),T=TM[PS.BY[q.id].rarity];let dead=false,last=performance.now(),raf=0;F.face(gen.c,gen.x,gen.n);
 const stop=()=>{if(dead)return false;dead=true;cur=null;cancelAnimationFrame(raf);document.removeEventListener('keydown',key,true);S.destroy();el.remove();WU.snd&&WU.snd.free&&WU.snd.free(own);return true},end=()=>{if(stop())next()},key=e=>{if(e.key==='Escape'||e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();tap()}};
 // 途中で押すと、すぐ結果へ
 const tap=()=>end();el.onclick=tap;document.addEventListener('keydown',key,true);el.focus({preventScroll:true});
 const st=cur={S,clip:c,end,stop,el};const loop=now=>{if(dead)return;S.step(F.tick(Math.min(.1,Math.max(0,(now-last)/1000))));last=now;if(c.t>T.e+(O.calm?1:0)+1.200)return end();raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop);return st};
F.LEARN=TM;
})(globalThis);
