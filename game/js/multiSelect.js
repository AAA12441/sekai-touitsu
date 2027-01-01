// 自国の地域をまとめて選び、徴兵・解散・開発・建設・移動を一度に行う
// 条件と費用は engine.js の関数から1地域ずつ取り、実行もその関数を1地域ずつ呼ぶ。この部品だけの計算式は持たない
// 資金が足りないときは、どう減らすかを自分で選ぶまで実行できない。黙って一部だけ行うことはしない
(function(G){'use strict';const WU=G.WU,M=WU.M,V=WU.map.V,$=s=>document.querySelector(s),GI=WU.glyph,fmt=WU.fmt,man=WU.man,nm=WU.nm;let X=null,on=null,rng=false,dest=null,op=null,Q=null,busy=false;
const S=()=>WU.S,me=()=>S().me,N=()=>S().N[me()],regs=()=>WU.regs(me()),sgn=x=>(Math.round(x)?x>0?'+':'−':'')+fmt(Math.abs(x)),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const keep=()=>{for(const i of on)if(S().R[i].o!==me())on.delete(i)},sel=()=>{keep();return[...on]};
/* 選ぶ */
function start(L=[]){X.shut();X.unsel();on=new Set(L);rng=false;dest=null;V.ms=on;V.ranging=false;hint();WU.map.refresh()}
function off(){if(!on)return;on=null;dest=null;V.ms=null;V.ranging=rng=false;const h=$('#hint');h.hidden=true;h.classList.remove('ms');WU.map.refresh()}
const OPS=[['draft','draft','徴兵'],['cut','dismiss','解散'],['dev','develop','開発'],['bld','building','建物'],['mv','move','移動']];
function hint(){const h=$('#hint'),n=sel().length;h.classList.add('ms');
 if(dest)h.innerHTML=`<span><b>集める先を選ぶ</b>自国の地域を押す。選んだ${n}地域の兵が向かう</span><button data-a="msback">地域の選択に戻る</button>`;
 else h.innerHTML=`<div class="msh"><b role="status">${n}地域を選択中</b><small>${rng?'地図をなぞって囲む':'地図の自国の地域を押す'}</small><button class="x" data-a="msend" aria-label="まとめて操作を終える">${GI('close')}</button></div>${X.tip('multi')}<div class="chips"><button data-a="msrng" class="${rng?'on':''}" aria-pressed="${rng}">範囲で囲む</button><button data-a="mscond">条件で選ぶ</button><button data-a="msinv">反転</button><button data-a="msclr" ${n?'':'disabled'}>すべて外す</button></div><div class="msg">${OPS.map(([k,g,t])=>`<button data-a="msop" data-v="${k}" ${n?'':'disabled'}>${GI(g)}${t}</button>`).join('')}</div>`;h.hidden=false;X.dock()}
const redraw=()=>{hint();WU.map.refresh()};
// 地図を押したとき。受け持ったら true
function tap(i){if(!on)return false;if(i<0)return true;if(S().R[i].o!==me()){X.toast('自国の地域を選ぶ');return true}if(dest){dest=null;open('mv',{to:i});return true}on.delete(i)||on.add(i);WU.prefs.buzz('sel');redraw();return true}
const rect=L=>{if(!on)return;const Q=L.filter(i=>S().R[i].o===me());if(!Q.length)return X.toast('囲んだ中に自国の地域がない');for(const i of Q)on.add(i);X.toast(`${Q.length}地域を選んだ`,1);redraw()};
// 条件。[名前,地域が合うか]
const COND=()=>{const n=me(),L=[['すべての地域',()=>true],['画面に見えている地域',i=>{const p=WU.map.toScreen(i),h=X.hole();return p[0]>h.x0&&p[0]<h.x1&&p[1]>h.y0&&p[1]<h.y1}],['国境(ほかの国と接する)',i=>WU.nb(i).some(j=>S().R[j].o!==n)],['交戦国に接する',i=>WU.nb(i).some(j=>WU.war(n,S().R[j].o))],['兵士が1,000人より少ない',i=>S().R[i].m<1000],['産業を開発していない',i=>!(WU.devLv(i,'ind')>0)],['建物を建てる場所がある',i=>Object.keys(S().R[i].b).length<WU.bslots(i)],['占領地',i=>WU.occupied(i)],['反乱が起きている',i=>!!S().R[i].rb]];
 const org=[...new Set(regs().map(i=>WU.hm(i)))];if(org.length>1)for(const g of org)L.push([`もとの${nm(g)}の地域`,i=>WU.hm(i)===g]);L.push(['隣の地域へ1つ広げる',i=>!on.has(i)&&WU.nb(i).some(j=>on.has(j))]);return L};
function cond(){const C=COND(),R=regs(),L=C.map(([t,f])=>[t,R.filter(f)]);X.modal(`<h2>条件で選ぶ</h2><p class="lab">合う地域を、いまの選択に加える。「だけ」は、合わない地域を外す。</p>${L.map(([t,A],k)=>`<div class="brow"><button class="row" data-c="${k}" ${A.length?'':'disabled'}><span></span><span>${t}</span><span class="r">${A.length}地域</span></button><button class="stp wd" data-o="${k}" aria-label="${t}だけにする" ${A.length?'':'disabled'}>だけ</button></div>`).join('')}`,[['閉じる',null,'sub']]);
 $('#modal>div').onclick=e=>{const b=e.target.closest('[data-c],[data-o]');if(!b)return;const k=b.dataset.c??b.dataset.o;if(b.dataset.o)on.clear();for(const i of L[k][1])on.add(i);$('#modal').hidden=true;redraw()}}
/* 見積もり */
// 1地域ずつの行。i:地域 n:人数や回数 c:費用 no:できない理由
const row=(i,n,c,no='')=>({i,n,c,no}),f10=x=>Math.floor(x/10)*10;
const PL={
 draft:{t:'まとめて徴兵',u:'人',even:1,plan:(L,p,k=1)=>L.map(i=>{const q=WU.quota(i),c=WU.draftCost(i),w=f10((p.md==='n'?Math.min(q,p.num):q*p.p/100)*k);return S().R[i].rb?row(i,0,0,'反乱が起きている'):q<10?row(i,0,0,'集められる人がいない'):w<10?row(i,0,0,'人数が10人に満たない'):row(i,w,w*c)}),up:R=>-WU.upkeepAdd(me(),sum(R,'n')),run:r=>WU.draft(me(),r.i,r.n),say:(k,n)=>`${k}地域で${fmt(n)}人を徴兵した`,s:'draft'},
 cut:{t:'まとめて解散',u:'人',plan:(L,p)=>L.map(i=>{const no=WU.disbandNo(me(),i),w=Math.floor(S().R[i].m*p.p/100);return no||!w?row(i,0,0,no||'兵がいない'):row(i,w,0)}),up:R=>-WU.upkeepAdd(me(),-sum(R,'n')),run:r=>WU.disband(me(),r.i,r.n),say:(k,n)=>`${k}地域で${fmt(n)}人を解散した`,s:'away',red:1},
 dev:{t:'まとめて開発',u:'回',plan:(L,p,k,mo)=>{if(p.k==='f')return L.map(i=>S().R[i].f>=3?row(i,0,0,'砦は最大'):row(i,1,WU.fortCost(i)));const C=WU.devBatch(me(),L,p.k,p.x,mo);return L.map((i,j)=>C[j]===null?row(i,0,0,'資金が足りない'):row(i,p.x,C[j]))},up:(R,p)=>p.k==='ind'?gain(R,r=>['dv',(S().R[r.i].dv||0)+r.n]):0,run:(r,p)=>(p.k==='f'?WU.fort(me(),r.i):WU.develop(me(),r.i,p.k,r.n))?r.n:0,say:(k,n,p)=>p.k==='f'?`${k}地域の砦を強化した`:`${k}地域の${p.k==='ind'?'産業':'住宅'}を${p.x}回ずつ開発した`,s:'grow'},
 bld:{t:'まとめて建設',u:'段階',plan:(L,p)=>L.map(i=>{const no=WU.canRaise(me(),i,p.k);return no&&no!=='資金が足りない'?row(i,0,0,no==='最大'?'最大まで建てた':no):row(i,1,WU.bcost(i,p.k))}),up:(R,p)=>gain(R,r=>['b',{...S().R[r.i].b,[p.k]:WU.lvl(r.i,p.k)+1}]),run:(r,p)=>WU.raise(me(),r.i,p.k)?1:0,say:(k,n,p)=>`${k}地域に${WU.BLD[p.k].n}を建てた`,s:'done'},
 mv:{t:'まとめて移動',u:'人',even:1,plan:(L,p,k=1)=>L.map(i=>{if(i===p.to)return row(i,0,0,'集める先の地域');const mv=WU.movable(i,me()).m,all=S().R[i].m,w=Math.floor((p.md==='n'?Math.min(mv,all-p.num):mv*p.p/100)*k);if(mv<1)return row(i,0,0,all?'今月は行動済み':'兵がいない');if(w<1)return row(i,0,0,'残す人数より少ない');if(!WU.reach(i,me()).has(p.to))return row(i,0,0,'道がない');return{...row(i,w,w*WU.moveUnit(i,p.to,me())),k:WU.turns(i,p.to,me())}}),run:(r,p)=>{WU.invade.touch([r.i,p.to]);const mv=WU.movable(r.i,me()).m;return WU.moveSplit(r.i,[[p.to,r.n/mv*100+1e-7]],me()).m},say:(k,n,p)=>`${k}地域から${M[p.to].n}へ${fmt(n)}人を送った`,s:'march'}};
const sum=(R,k)=>R.reduce((a,r)=>a+(r.no?0:r[k]),0);
// 値を仮に変えて毎月の差し引きを読み、すぐに元へ戻す(ui.js の devInc と同じやり方)
const gain=(R,f)=>{const a=WU.income(me()).net,back=[];for(const r of R){if(r.no)continue;const[k,v]=f(r),o=S().R[r.i];back.push([o,k,k in o,o[k]]);o[k]=v}const b=WU.income(me()).net;for(const[o,k,h,v]of back)if(h)o[k]=v;else delete o[k];return b-a};
/* 実行の前の確認 */
const seg=(id,L,v)=>`<div class="seg" data-s="${id}" role="group">${L.map(([k,t])=>`<button data-k="${k}" class="${String(k)===String(v)?'on':''}" aria-pressed="${String(k)===String(v)}">${t}</button>`).join('')}</div>`,line=(t,x)=>`<div class="pfr"><span>${t}</span>${x}</div>`,pcts=(L=[10,25,50,75,100])=>seg('p',L.map(p=>[p,p===100?'全員':p+'%']),op.md==='n'?'':op.p),num=(t,v)=>`<div class="pfr"><span>${t}</span><label class="nin"><input type="number" inputmode="numeric" id="msn" min="0" step="100" value="${v}" aria-label="${t}"> 人</label></div>`;
const CTL={draft:()=>line('集められる人のうち',pcts())+num('または1地域あたり',op.md==='n'?op.num:''),cut:()=>line('いる兵のうち',pcts()),
 dev:()=>line('種類',seg('kk',[['ind','産業'],['home','住宅'],['f','砦']],op.kk))+(op.kk==='f'?'':line('1地域あたり',seg('x',[[1,'1回'],[3,'3回'],[5,'5回'],[10,'10回']],op.x))),bld:()=>line('種類',seg('kk',Object.keys(WU.BLD).map(k=>[k,WU.BLD[k].n]),op.kk))+`<p class="lab">${WU.BLD[op.kk].d}(1段階ごと)</p>`,
 mv:()=>line('集める先',`<b>${M[op.to].n}</b>`)+line('動ける兵のうち',pcts())+num('または残す人数',op.md==='n'?op.num:'')};
// 資金が足りないときの減らし方(op.fix)を反映した計画。''=まだ選んでいない even=均等に減らす part=費用の安い地域から足りるだけ。種類(kk)は k として渡す
const view=()=>planFor(PL[op.k],op);
function planFor(P,q){const arg={...q,k:q.kk||q.k},L=sel(),mo=N().mo;let R=P.plan(L,arg);const need=sum(R,'c'),lack=need>mo+1e-9;if(lack&&op.fix==='even'&&P.even)R=P.plan(L,arg,mo/need*.9999);else if(lack&&op.fix==='part'){if(q.kk==='ind'||q.kk==='home')R=P.plan(R.slice().sort((a,b)=>a.c-b.c).map(r=>r.i),arg,1,mo);else{let left=mo;R=R.map(r=>({...r}));for(const r of R.slice().sort((a,b)=>a.c-b.c)){if(r.no)continue;if(r.c<=left)left-=r.c;else{r.no='資金が足りない';r.n=r.c=0}}}}
 return{R,arg,need,lack,c:sum(R,'c'),n:sum(R,'n'),ok:R.filter(r=>!r.no),ng:R.filter(r=>r.no),stop:lack&&!(op.fix==='part'||op.fix==='even'&&P.even)}}
const DEFS={draft:{p:50,md:'p',num:1000},cut:{p:25,md:'p'},dev:{kk:'ind',x:1},bld:{kk:'fac'},mv:{p:75,md:'p',num:1000}},last={};
function open(k,o={}){if(!sel().length)return X.toast('先に地域を選ぶ');op={...DEFS[k],...last[k],k,fix:'',...o};dialog()}
const why=R=>{const by={};for(const r of R)(by[r.no]=by[r.no]||[]).push(M[r.i].n);return Object.entries(by).map(([w,L])=>`<div class="kv"><span>${w}</span><b>${L.length}地域</b></div><p class="lab">${L.slice(0,12).join('・')}${L.length>12?`ほか${L.length-12}地域`:''}</p>`).join('')};
function dialog(){const P=PL[op.k];X.modal(`<h2>${P.t}</h2><div id="msc">${CTL[op.k]()}</div><div id="mss"></div>`,[['実行する',()=>X.A.msdo(),P.red?'red':''],['やめる',()=>on&&hint(),'sub']]);bind();calc();
 $('#modal>div').onclick=e=>{const b=e.target.closest('[data-s] [data-k]');if(!b)return;const s=b.parentNode.dataset.s,v=b.dataset.k;WU.snd.play('pick');if(s==='fix')op.fix=v;else{op[s]=isNaN(+v)?v:+v;if(s==='p')op.md='p';op.fix=op.fix&&s!=='kk'?op.fix:'';$('#msc').innerHTML=CTL[op.k]();bind()}calc()}}
const bind=()=>{const n=$('#msn');if(n)n.oninput=()=>{op.md='n';op.num=Math.max(0,Math.floor(+n.value||0));for(const b of document.querySelectorAll('#msc [data-s=p] button')){b.classList.remove('on');b.setAttribute('aria-pressed',false)}calc()};};
function calc(){const P=PL[op.k],q=Q=view(),mo=Math.floor(N().mo),kv=(a,b,c='')=>`<div class="kv"><span>${a}</span><b${c?` class="${c}"`:''}>${b}</b></div>`,net=WU.income(me()).net,d=P.up&&!q.stop?P.up(q.ok,q.arg):0,kx=op.k==='mv'&&q.ok.length?Math.max(...q.ok.map(r=>r.k)):0;
 $('#mss').innerHTML=`<div class="facts k3"><div>選んだ地域<b>${q.R.length}</b></div><div>実行できる<b>${q.ok.length}</b></div><div>できない<b class="${q.ng.length?'warn':''}">${q.ng.length}</b></div></div>
 ${P.u==='人'?kv('合計の人数',fmt(q.n)+'人'):''}${kv('必要な資金',fmt(Math.ceil(q.stop?q.need:q.c)),q.stop?'warn':'')}${kv('実行後の資金',q.stop?'不足':`${fmt(mo)} → ${fmt(Math.floor(N().mo-q.c))}`)}${d&&Math.abs(d)>=.5?kv('毎月の差し引き',`${sgn(net)} → ${sgn(net+d)}`,net+d<0?'dn':''):''}${kx?kv('着くまで',`最長${kx}ターン`):''}
 ${q.lack?`<div class="alarm"><div><strong>${q.stop?`資金があと${fmt(Math.ceil(q.need-N().mo))}足りない`:'資金に合わせて減らした'}</strong><span>どう減らすかを選ぶと実行できる</span></div></div>${seg('fix',[...(P.even?[['even','全体を均等に減らす']]:[]),['part','安い地域から足りるだけ']],op.fix)}<p class="lab">対象を減らすときは「やめる」で地図に戻り、地域を外す。</p>`:''}
 ${X.fold('msd','<span>地域ごとの内訳</span>',q.ok.slice(0,80).map(r=>kv(M[r.i].n,`${r.n>=1?`${fmt(r.n)}${P.u}`:'設定'}${r.c?`<small>資金${fmt(Math.ceil(r.c))}</small>`:''}`)).join('')+(q.ok.length>80?`<p class="lab">ほか${q.ok.length-80}地域</p>`:'')||'<p>実行できる地域がない。</p>')}${q.ng.length?X.fold('msx',`<span>できない地域と理由<small>${q.ng.length}地域</small></span>`,why(q.ng)):''}`;
 const b=$('#modal [data-m="0"]');b.disabled=!q.ok.length||q.stop;b.textContent=q.stop?'減らし方を選ぶ':!q.ok.length?'実行できる地域がない':`${q.ok.length}地域で実行する${q.c?`(資金${fmt(Math.ceil(q.c))})`:''}`}
/* 実行 */
function run(){if(!op||!Q||busy||!on)return;busy=true;try{const P=PL[op.k],q=view();if(q.stop||!q.ok.length)return;let k=0,n=0;const bad=[];for(const r of q.ok){const c=P.run(r,q.arg);if(c){k++;n+=c}else bad.push(r.i)}last[op.k]={...op,fix:'',to:undefined};if(!k)return X.toast('実行できなかった');WU.snd.play(P.s);WU.prefs.buzz('go');const ng=q.ng.length+bad.length;X.toast(P.say(k,Math.round(n),q.arg)+(ng?`。${ng}地域は対象外`:''));op=Q=null;X.done();if(on)hint()}finally{busy=false}}
function init(x){X=x;WU.onRect=rect;return{msel:()=>on?off():start(),msend:off,msrng:()=>{rng=!rng;V.ranging=rng;hint()},mscond:cond,msinv:()=>{const a=new Set(on);on.clear();for(const i of regs())if(!a.has(i))on.add(i);redraw()},msclr:()=>{on.clear();redraw()},msop:k=>{if(k==='mv'){if(!sel().length)return;V.ranging=rng=false;dest=1;return hint()}open(k)},msback:()=>{dest=null;hint()},msdo:run}}
WU.multi={init,start,off,tap,active:()=>!!on,sel:()=>on?sel():[]};
})(globalThis);
