// 簡単操作。遊び方(かんたん・標準・詳細)、内政・軍事・その他の入口、ワンタップの操作、おすすめの行動、自動運営の設定画面
// 何をするかは steward.js が決め、計算は engine.js が行う。ここは見せることと、押されたときに行うことだけを受け持つ
(function(G){'use strict';const WU=G.WU,M=WU.M,Q=WU.steward,$=s=>document.querySelector(s),GI=WU.glyph,nm=WU.nm,man=WU.man,fmt=x=>WU.fmt(Math.round(x));let X=null;
const S=()=>WU.S,me=()=>S().me,N=()=>S().N[me()],kv=(a,b,c='')=>`<div class="kv"><span>${a}</span><b${c?` class="${c}"`:''}>${b}</b></div>`,sgn=x=>WU.sgn?WU.sgn(x):(x>0?'+':x<0?'−':'±')+fmt(Math.abs(x));
/* 遊び方。セーブごとに持つ。決めていないセーブ(前の版からのもの)は、これまでと同じ「詳細」 */
const STY={easy:['かんたん','日ごろの管理は自動。攻める相手と外交を決める'],std:['標準','おすすめとまとめての操作で、自分で進める'],full:['詳細','部隊や費用まで、すべて自分で決める']};
const style=()=>S()&&X?WU.prefs.mem('ps','full'):'full',simple=()=>style()!=='full';
const skin=()=>{const a=$('#app'),s=simple();a.classList.toggle('qs',s);X.endL();badge()};
// 印。入口をまとめたので、中にある画面の印も入口に出す
const badge=()=>{const b=(v,on,n,t)=>{const e=$(`#nav [data-v=${v}]`);if(!e)return;e.classList.toggle(n?'cnt':'new',!!on);if(n)e.dataset.n=n;else e.classList.remove('cnt');e.querySelector('.sr').textContent=on?t:''};const k=WU.notices.all().filter(q=>q.l>1).length;b('heco',$('#nav [data-v=skill]').classList.contains('new'),0,'新しいスキルを取れる');b('hmore',k,k,`注意${k}件`)};
function setStyle(v,first){if(!STY[v])return;const was=style();WU.prefs.put('ps',v);X.uiSet({ps:v});
 // 「かんたん」は、選んだときだけ自動運営を始める。やめたら、「かんたん」で始めた分は止める。自分で決めた設定には触れない
 if(v==='easy'&&!Q.on()){Q.policy('bal');WU.prefs.put('ea',1)}else if(was==='easy'&&v!=='easy'&&WU.prefs.mem('ea',0)){if(Q.get().p==='bal')Q.policy('hand');WU.prefs.put('ea',0)}
 skin();if(!first){X.done();X.toast(v==='easy'?'「かんたん」にした。日ごろの管理を自動で行う':v==='std'?'「標準」にした。おすすめの行動が地図の下に出る':'「詳細」にした。すべての操作が自分でできる',1,3500)}WU.assist.guide()}
const styleX=()=>`<div class="stys" role="group" aria-label="遊び方">${Object.keys(STY).map(k=>`<button class="row ${style()===k?'on':''}" data-a="pst" data-v="${k}" aria-pressed="${style()===k}"><span></span><span>${STY[k][0]}<small>${STY[k][1]}</small></span><span class="r">${style()===k?'いまの遊び方':'選ぶ'}</span></button>`).join('')}</div>`;
/* 使ってよい資金 */
const BUD=[[25,'25%'],[50,'50%'],[90,'90%']],share=()=>WU.prefs.get('ub')/100,free=()=>{const c=Q.get();return Math.max(0,N().mo-(c.fin?Q.floorOf(c):0))},bud=()=>free()*share();
const budX=()=>`<div class="pfr"><span>1回に使う資金</span><div class="seg" role="group" aria-label="1回に使う資金">${BUD.map(([v,t])=>`<button data-a="qb" data-v="${v}" class="${WU.prefs.get('ub')===v?'on':''}" aria-pressed="${WU.prefs.get('ub')===v}">${t}</button>`).join('')}</div></div>`;
/* ワンタップの操作。1回の操作ごとに done() を1回だけ呼ぶので、「元に戻す」で丸ごと戻る */
const redo=()=>{const p=X.panel();if(p)X.show(p,1);else{const q=X.sheet();if(q&&q.t==='region')X.region(q.i)}},fin=(x,s)=>{if(s)WU.snd.play(s);X.toast(x,1,3200);X.done();redo()},none=x=>X.toast(x);
function goDev(p){const r=Q.runDev(p);if(!r.k)return none('いまの予算で開発できる地域がない');fin(`${r.at.length}地域の開発が完了した・資金${fmt(r.c)}`,'done')}
function goMen(p,no){const r=Q.runMen(p);if(!(r.m+r.d>0))return none(no);const a=r.at.length,w=a>1?`${M[r.at[0]].n}など${a}地域`:a?M[r.at[0]].n:'';fin([r.m?`${w}へ${fmt(r.m)}人を送った`:'',r.d?`${r.m?'':w+'で'}${fmt(r.d)}人を徴兵した`:''].filter(Boolean).join('・')+`・資金${fmt(r.c)}`,r.d?'draft':'march')}
/* 攻撃 */
const pctX=f=>`約${Math.round(f.p*100)}%`,menOf=p=>p.src.reduce((a,x)=>a+WU.movable(x[0],me()).m*x[1],0);
function attack(t){const p=Q.atkPlan(t);if(!p)return none('出せる兵がいない');if(p.lack)return none('出兵の資金が足りない');
 const go=()=>{const a0={t,on:new Set(p.src.map(x=>x[0])),p:80,q:Object.fromEntries(p.src.map(x=>[x[0],Math.max(1,Math.round(x[1]*100))])),tac:p.tac,sea:null},r=Q.runAtk(p);if(!r)return none('いまは攻められない');WU.bprev.note(r,a0,p.c);WU.prefs.buzz('go');X.save();
  const end=()=>{X.done();if(!S().end){X.region(t);X.evUI()}};if(!WU.prefs.on('qv')&&style()==='easy'){WU.snd.play('aim');X.toast(`${r.took?`${M[t].n}を占領した`:`${M[t].n}を占領できなかった`}・損害${fmt(r.lossA||0)}人`,1,3600);return end()}WU.playBattle(r,end)};
 // 負けやすいときと、守備兵が減りすぎるときだけ、確かめる
 if(p.f.p>=.5&&!p.thin)return go();
 X.modal(`<h2>${M[t].n}を攻撃する</h2>${kv('予想戦況',`${p.f.label}・勝率 ${pctX(p.f)}`,p.f.p<.5?'warn':'')}${kv('出撃兵力',fmt(menOf(p))+'人')}${kv('必要資金',fmt(Math.ceil(p.c)))}<p class="warn">${p.f.p<.5?'負ける見込みのほうが高い。兵を集めてから攻めるとよい。':''}${p.thin?'出兵元の守備兵が少なくなり、攻め返されやすくなる。':''}</p>`,[['それでも攻撃する',go,'red'],['詳細設定',()=>X.A.atk()],['やめる',null,'sub']])}
/* 地域の画面の操作台 */
const bt=(a,g,t,y,no,c='sub',v='')=>`<button class="btn ${c}" data-a="${a}"${v!==''?` data-v="${v}"`:''} ${no?'disabled':''}>${g?GI(g):''}${t}<small>${no||y}</small></button>`;
// 自国の地域。簡単操作のときだけ、おすすめの3つを先に出す
function ownBar(i,rest){if(!simple())return rest;const r=S().R[i],rb=r.rb?'反乱中':'',d=rb?null:Q.devPlan(bud(),'rec',[i]),f=rb?null:oneFill(i),g=rb?null:Q.gatherPlan(i,bud()),o=!!X.ui.qm;
 return`<div class="btns acts">${bt('devr','','おすすめ開発',d&&`資金${fmt(d.c)}`,rb||(d.L.length?'':'予算が足りない'))}${bt('fillr','','兵を補充',f&&`${man(f.m)}人`,rb||(f.m>=10?'':'集められない'))}${bt('gath','','ここへ集める',g&&`${man(g.m)}人`,rb||(g.m>=100?'':'余る兵がない'))}</div>${o?rest:''}<button class="qmx" data-a="qmore" aria-expanded="${o}">${o?'細かい操作をしまう':'細かい操作<small>徴兵・移動・開発・建物・解散</small>'}</button>`}
const oneFill=i=>{const u=WU.draftCost(i),m=Math.floor(Math.min(WU.quota(i)*.6,bud()/u)/10)*10;return m>=10?{at:[i],mv:[],dr:[{i,m,c:m*u}],c:m*u,m}:{at:[],mv:[],dr:[],c:0,m:0}};
// 他国の地域。交戦中なら予想と「おすすめで攻撃」、まだなら宣戦布告
function foeBar(i,w,src){if(w&&src){const p=Q.atkPlan(i);return p?`<div class="qf"><span>予想戦況<b class="${p.f.p<.5?'dn':p.f.p>=.75?'up':''}">${p.f.label}</b></span><span>出撃兵力<b>${man(menOf(p))}人</b></span><span>必要資金<b>${fmt(Math.ceil(p.c))}</b></span></div><button class="btn red w" data-a="qatk" data-v="${i}" ${p.lack?'disabled':''}>${GI('attack')}おすすめで攻撃<small>${p.lack?'資金が足りない':`勝率 ${pctX(p.f)}・${p.src.length}地域から${p.thin?'・守りが薄くなる':''}`}</small></button>`:''}return''}
const canWar=o=>simple()&&!WU.war(o,me())&&!WU.prepOf(me(),o)&&!WU.can('war',me(),o);
/* おすすめの行動 */
// 見送ったものは、次の月まで出さない
let skip=new Set,skT=-1,now=null,tm=0,lock=0;
const sk=()=>{if(skT!==S().t){skT=S().t;skip=new Set}return skip};
// 弱い隣国があれば、攻める相手としてすすめる。見えない兵は推定で比べ、仲のよい国は出さない
function prey(){const n=me();if(S().t<2||WU.enemies(n).length||WU.preps(n).length||WU.income(n).net<0)return null;const L=new Map;for(const i of WU.regs(n))for(const j of WU.nb(i)){const o=S().R[j].o;if(o!==n&&!L.has(o))L.set(o,j)}const my=WU.est(n,n);let z=null;for(const[o,j]of L)if(!WU.friend(o,n)&&!S().N[o].vs&&!WU.can('war',n,o)&&!WU.blocOf(o)&&WU.rel(n,o)<50){const k=WU.est(n,o);if(k*2.5<my&&(!z||k<z.k))z={o,j,k}}return z}
function list(){const L=Q.advise(sk());const e=L.pop();if(!skip.has('prey')){const z=prey();if(z)L.push({k:'prey',g:'declare',t:`${nm(z.o)}が手薄になっている`,y:`国力は自国の約${Math.max(1,Math.round(z.k/WU.est(me(),me())*100))}%。攻めるかは自分で決める`,b:'見る',i:z.j})}L.push({...e,b:'3か月進める',n:1});return L}
function bar(){const el=$('#guide');if(!S()||S().end||!$('#title').hidden||WU.run.on()){el.hidden=true;return}clearTimeout(tm);tm=setTimeout(draw,0)}
function draw(){const el=$('#guide');if(!S()||S().end||!$('#title').hidden||WU.run.on()||!simple()){if(simple())el.hidden=true;return}now=list()[0];el.innerHTML=`${GI(now.g)}<span><strong>${now.t}</strong><small>${now.y}</small></span><button class="go1" data-a="advgo">${now.b}</button>${now.n?'':`<button class="x" data-a="advskip" aria-label="このおすすめを見送る">${GI('close')}</button>`}`;el.classList.toggle('end1',!!now.n);el.hidden=false;$('#end').classList.toggle('next',!!now.n);WU.notices.draw()}
// 押したその場で終わらせる。描き直しのあとの2度押しで、次のおすすめまで行わないようにする
function advgo(){if(!now||performance.now()-lock<600)return;lock=performance.now();const q=now;if(q.n)return X.A.rungo(3);if(q.k==='atk')return attack(q.p.t);if(q.k==='prey'){return X.A.jump(q.i)}WU.assist.withUndo(()=>{if(q.k==='dev')goDev(Q.devPlan(q.p.c+1));else if(q.k==='learn'){if(WU.learn(me(),q.s))fin(`「${WU.SK[q.s].n}」の訓練を始めた`,'study')}else if(q.k==='quell'){const m=WU.quell(me(),q.i);m?fin(`${fmt(m)}人が鎮圧に向かった`,'march'):none('送れる兵がいない')}else goMen(q.p,'送れる兵がいない')})}
/* 内政・軍事・その他 */
const head=(h,p)=>`<div class="head"><div><h2>${h}</h2>${p?`<p>${p}</p>`:''}</div>${X.close('shut')}</div>`,tile=(a,v,g,t,y)=>`<button data-a="${a}" data-v="${v}">${GI(g)}<span>${t}<small>${y}</small></span></button>`,
 big=(a,v,g,t,y,no,c='')=>`<button class="btn w qbig ${c}" data-a="${a}" data-v="${v}" ${no?'disabled':''}>${GI(g)}<span>${t}<small>${no||y}</small></span></button>`,
 auto=(k,t)=>{const c=Q.get();return WU.prefs.sw(c[k],'stt',k,t||Q.KEYT[k][0]+'を毎月自動で行う',Q.KEYT[k][1])};
const PX={heco(){const i=WU.income(me()),b=bud(),P={rec:Q.devPlan(b,'rec'),roi:Q.devPlan(b,'roi'),low:Q.devPlan(b,'low')},y=p=>`${p.at.length}地域・資金${fmt(p.c)}`,no=p=>p.L.length?'':'いまの予算では開発できない',on=WU.nowOn(me());
  return`${head('内政',`資金 ${fmt(N().mo)}・毎月 ${sgn(i.net)}`)}${big('devall','rec','develop','おすすめ開発',y(P.rec),no(P.rec))}<div class="btns">${big('devall','roi','economy','収益を優先',y(P.roi),no(P.roi),'sub')}${big('devall','low','population','遅れた地域を優先',y(P.low),no(P.low),'sub')}</div>${budX()}${auto('dev')}${auto('res')}
  <div class="tiles" role="group" aria-label="内政の画面">${tile('hgo','skill','research','スキル',on?'訓練中':'選べる')}${tile('sec','econ','money','経済・収支',`毎月 ${sgn(i.net)}`)}${tile('sec','pol','peace','政策',`費用 ${fmt(i.pol)}`)}${tile('demo','','population','人口統計','年齢と推移')}${tile('man','','soldier','人的資源',`残り ${Math.round(WU.manRate(me())*100)}%`)}${tile('mspick','dev','front','地域を選ぶ','まとめて開発')}</div>`},
 hwar(){const b=bud(),F=Q.fillPlan(b),H=Q.shiftPlan(b),D=Q.draftPlan(b),E=WU.enemies(me()),T=E.length?Q.targets(4).map(t=>Q.atkPlan(t,{safe:1,N:24})).filter(Boolean):[],nf=F.front?'前線の兵は足りている':'敵と接する地域がない';
  return`${head('軍事',`兵士 ${man(WU.men(me()))}人・${E.length?`${E.length}か国と交戦中`:'交戦していない'}`)}${big('fillf','','soldier','前線に兵を補充',`${F.at.length}地域・${man(F.m)}人・資金${fmt(F.c)}`,F.m>=10?'':nf)}<div class="btns">${big('draftbest','','draft','おすすめ徴兵',`${man(D.m)}人・資金${fmt(D.c)}`,D.m>=10?'':WU.income(me()).net<=0?'収支が赤字':'集められない','sub')}${big('shiftf','','move','余った兵を国境へ',`${H.mv.length}部隊・${man(H.m)}人`,H.m>=300?'':H.front?'余った兵がいない':nf,'sub')}</div>${budX()}
  ${E.length?`<h3>攻めやすい所</h3>${T.map(p=>`<button class="row" data-a="jump" data-v="${p.t}">${X.mark(p.o,1)}<span>${M[p.t].n}<small>${nm(p.o)}・出撃${man(menOf(p))}人</small></span><span class="r">${p.f.label}<small>${pctX(p.f)}</small></span></button>`).join('')||'<p class="lab">守備兵を残したまま攻められる所はない。</p>'}`:''}
  ${auto('men')}${auto('move')}${auto('def')}<div class="tiles" role="group" aria-label="軍事の画面">${tile('hgo','gen','general','将軍',`${WU.gens(me()).length}人`)}${tile('hgo','wars','war','戦況',E.length?`${E.length}か国`:'平時')}${tile('sec','army','draft','徴兵の政策',WU.LAW[N().law].n)}${tile('amls','','army','方面軍',S().ta&&WU.army.list().length?`${WU.army.list().length}個`:'なし')}${tile('disall','','dismiss','軍を解散','維持費を減らす')}${tile('mspick','draft','front','地域を選ぶ','まとめて徴兵')}</div>`},
 hmore(){const c=Q.get();return`${head('その他')}<div class="tiles" role="group" aria-label="そのほかの画面">${tile('hgo','nation','nation','国勢',`注意 ${WU.notices.all().filter(q=>q.l>1).length}件`)}${tile('sec','auto','develop','自動運営',Q.on()?c.p==='own'?'個別に設定':Q.POL[c.p].n:'手動')}${tile('hgo','log','log','記録','出来事と新聞')}${tile('weco','','economy','世界経済','国ごとの比較')}${tile('sec','coal','coalition','世界の警戒','包囲網')}${tile('sec','set','settings','設定・遊び方','表示と音')}</div><h3>遊び方</h3>${styleX()}<p class="lab">いつでも変えられる。「標準」と「詳細」では、自動運営は自分で入れるまで始まらない。</p>`}};
/* 自動運営 */
const KEEPS=[[0,'なし'],[1,'1か月分'],[3,'3か月分'],[6,'6か月分']],BDS=[[25,'25%'],[50,'50%'],[100,'100%'],[0,'制限なし']],CAPS=[[0,'なし'],[1,'いまの兵力'],[1.5,'1.5倍'],[2,'2倍']];
const seg=(k,t,L,v)=>`<div class="pfr"><span>${t}</span><div class="seg" role="group" aria-label="${t}">${L.map(([x,n])=>`<button data-a="stn" data-v="${k}" data-x="${x}" class="${v===x?'on':''}" aria-pressed="${v===x}">${n}</button>`).join('')}</div></div>`;
function autoX(sec){const c=Q.get(),P=Q.POL,g=Q.gross(),l=(S().auto.st||{}).L||[],cap=c.cap?-1:0,row=k=>WU.prefs.sw(c[k],['move','def','res'].includes(k)?'auto':'stt',k,Q.KEYT[k][0],Q.KEYT[k][1]+(k==='def'?'。同盟国に援軍は頼まない':k==='res'?'。毎月、黒字の半分までを積み立てる':''));
 return`${sec('自動運営','任せたことは、月を進めるたびに行われる')}<h3>方針</h3><div class="chips stp1" role="group" aria-label="方針">${Object.keys(P).map(k=>`<button data-a="stp" data-v="${k}" class="${c.p===k?'on':''}" aria-pressed="${c.p===k}">${P[k].n}</button>`).join('')}</div><p class="lab">${c.p==='own'?'任せることを個別に選んでいる。':P[c.p].d+'。'}宣戦・同盟の破棄・領土の放棄は、どの方針でも自動では行わない。</p>
 ${l.length?`<h3>自動で行ったこと</h3>${l.slice(-3).reverse().map((m,k)=>X.fold('stl'+k,`<span>${2027+Math.floor(m.t/12)}年${m.t%12+1}月<small>${m.L.length?m.L.map(x=>x.x).slice(0,2).join('・'):'何もしなかった'}</small></span>`,m.L.map(x=>`<div class="stw"><b>${x.x}</b><small>${x.y}</small></div>`).join('')+(m.c>=1?kv('使った資金',fmt(m.c)):'')||'<p class="lab">行うことがなかった。</p>',!k)).join('')}`:''}
 <h3>任せること</h3>${Q.KEYS.map(row).join('')}${WU.prefs.sw(S().auto.fill,'auto','fill','退役した兵の補充',`高齢で退役した分だけ徴兵する。資金は手持ちの半分まで${S().auto.fill&&S().fq?`<br><b class="warn">足りない ${fmt(S().fq)}人は、翌月から補う</b>`:''}`)}
 <h3>財政の決まり</h3>${c.fin?'':'<p class="lab">「財政の管理」を入れると使える。切っているあいだは、資金のほとんどを使うことがある。</p>'}${c.fin?seg('keep','残しておく資金',KEEPS,c.keep)+`<p class="lab">いまは ${fmt(Q.floorOf(c))} を下回らないようにする。1か月分は、支出を引く前の収入。</p>`+seg('bd','毎月の予算',BDS,c.bd)+`<p class="lab">${c.bd?`開発・徴兵・移動・攻撃に、毎月 ${fmt(g*c.bd/100)} まで使う。`:'残しておく資金を除いて、すべて使う。'}</p>`:''}${seg('cap','兵力の上限',CAPS,cap)}<p class="lab">${c.cap?`${man(c.cap)}人を超えて徴兵しない。`:'上限を決めていない。維持費が収入に見合う範囲で集める。'}</p>`}
function init(x){X=x;Object.assign(X.P,PX);return{
 pst:v=>{setStyle(v);redo()},qb:v=>{WU.prefs.set('ub',+v);redo()},hgo:v=>X.nav(v),mspick:k=>{X.shut();X.unsel();WU.multi.start();X.A.mscond()},
 devall:v=>goDev(Q.devPlan(bud(),v||'rec')),devr:()=>goDev(Q.devPlan(bud(),'rec',[X.sheet().i])),fillr:()=>goMen(oneFill(X.sheet().i),'集められる人がいない'),fillf:()=>goMen(Q.fillPlan(bud()),'前線の兵は足りている'),shiftf:()=>goMen(Q.shiftPlan(bud()),'送れる余りの兵がいない'),draftbest:()=>goMen(Q.draftPlan(bud()),'集められる人がいない'),gath:()=>goMen(Q.gatherPlan(X.sheet().i,bud()),'周りに余っている兵がいない'),
 qatk:v=>attack(+v),qwar:v=>{X.P.n=S().R[+v].o;X.A.act('war',{dataset:{back:v}})},qmore:()=>{X.uiSet({qm:X.ui.qm?0:1});redo()},advgo,advskip:()=>{if(now){sk().add(now.k);draw()}},
 stp:v=>{Q.policy(v);WU.prefs.put('ea',0);X.done();redo();X.toast(v==='hand'?'すべて自分で行うようにした':`「${Q.POL[v].n}」に任せるようにした`,1)},stt:k=>{Q.toggle(k);WU.prefs.put('ea',0);X.done();redo();const on=Q.get()[k];X.toast(`${Q.KEYT[k][0]}を${on?'任せるようにした':'自分で行うようにした'}`,1)},stn:(k,b)=>{const v=+b.dataset.x;Q.put({[k]:k==='cap'?Math.round(WU.men(me())*v):v});X.done();redo()}}}
// 始めたとき・読みこんだとき。前に選んだ遊び方を、新しいゲームにも使う
const begin=first=>{if(first&&X.ui.ps)setStyle(X.ui.ps,1);skin()};
// 月の結果に足す1行。自動で行ったことを短く
const monthLine=()=>{const l=Q.last();return l&&l.t===S().t-1&&l.L.length?`自動:${l.L.slice(0,2).map(x=>x.x).join('、')}${l.L.length>2?`ほか${l.L.length-2}件`:''}`:''};
WU.qp={init,simple,style,setStyle,styleX,skin,badge,bar,ownBar,foeBar,canWar,autoX,begin,monthLine,STY,now:()=>now};
})(globalThis);
