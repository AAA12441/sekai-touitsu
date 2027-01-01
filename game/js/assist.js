// 遊ぶ人を助ける部品:次の一手の案内、国と地域の検索、直前の操作の取り消し、端末の「戻る」
// 表示と操作だけを受け持ち、ゲームの計算と乱数には関わらない。画面の状態は ui.js から init で受け取る
(function(G){'use strict';const WU=G.WU,$=s=>document.querySelector(s),M=WU.M,GI=WU.glyph,nm=WU.nm,fmt=WU.fmt;let X=null;
const S=()=>WU.S,me=()=>WU.S.me,N=()=>WU.S.N[me()],esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* 次の一手 */
// 新しく始めたゲームで、最初の攻撃までを1つずつ案内する。進みぐあいは端末の設定(ui.gp)に、セーブごとに置く。d:済んだ操作
// k:名前 g:絵 t:すること y:なぜするか ok:済んだか no:いまはできないか go:押したときの行き先 b:ボタンの名前
const own=()=>WU.regs(me()),top1=(L,f)=>L.reduce((a,i)=>a===undefined||f(i)>f(a)?i:a,undefined),mine=j=>S().R[j].o===me()||WU.troop(j,me()).m>0;
const foesOf=()=>[...new Set([...WU.enemies(me()),...WU.alive().filter(n=>n!==me()&&WU.prepOf(me(),n))])];
// 敵の国と隣り合う自国の地域
const border=()=>{const E=new Set(foesOf());return own().find(i=>WU.nb(i).some(j=>E.has(S().R[j].o)))};
// いま攻められる敵の地域のうち、いちばん手薄な所
const target=()=>{const E=new Set(WU.enemies(me()));return top1(own().flatMap(i=>WU.nb(i)).filter(j=>E.has(S().R[j].o)&&WU.nb(j).some(k=>mine(k)&&WU.movable(k,me()).m>0)),j=>WU.seen(me(),j)?-S().R[j].m:-1e9)};
const devAt=()=>top1(own().filter(i=>!S().R[i].rb&&WU.devCost(me(),i,'ind')<=N().mo),i=>WU.value(i)),red=()=>WU.income(me()).net<0;
const STEP=[
 {k:'sk',g:'research',t:'スキルを1つ取る',y:'毎月訓練が進み、軍が強くなる',b:'スキルへ',ok:()=>WU.nowOn(me())||WU.rvOf(me()).length||S().auto.res||WU.SKS.some(k=>WU.has(me(),k)),no:()=>!WU.SKS.some(k=>!WU.learnNo(me(),k)),go:()=>X.A.open('skill')},
 {k:'dev',g:'economy',t:'産業を開発する',y:'毎月の収入が増える',b:'開発へ',ok:d=>d.dev||own().some(i=>WU.devLv(i,'ind')>0),no:()=>devAt()===undefined,go:()=>{X.A.jump(devAt());X.A.devo()}},
 {k:'men',g:'draft',t:'兵を集める',y:'兵が多いほど、攻めにも守りにも強い',b:'徴兵へ',ok:d=>d.men||red(),no:()=>N().mo<50,go:()=>{X.A.jump(top1(own(),i=>WU.quota(i)));X.A.draft()}},
 {k:'cut',g:'dismiss',t:'兵を減らして赤字を止める',y:'軍の維持費が収入を上回っている',b:'解散へ',ok:d=>d.men||!red(),go:()=>X.A.disall()},
 {k:'end',g:'endturn',t:'ターンを終える',y:'1か月進んで収入が入り、ほかの国も動く',b:'月を進める',ok:()=>S().t>0,go:()=>X.A.end()},
 {k:'good',g:'good',t:'隣の国に親善使節を送る',y:'無料。仲がよい国は攻めてきにくい',b:'外交へ',ok:d=>d.good,go:()=>X.A.open('dip')},
 {k:'mv',g:'move',t:'兵を別の地域へ動かす',y:'攻めたい国や、守りたい国境に集める',b:'移動へ',ok:d=>d.mv||own().length<2,no:()=>!own().some(i=>WU.movable(i,me()).m>0),go:()=>{X.A.jump(top1(own(),i=>WU.movable(i,me()).m));X.A.mv()}},
 {k:'war',g:'declare',t:'攻める国を決めて宣戦布告する',y:'自国より国力の低い隣国がねらい目。開戦は3か月後',b:'国を選ぶ',ok:()=>foesOf().length>0,go:()=>X.A.open('dip')},
 {k:'wait',g:'front',t:'開戦までに国境へ兵を集める',y:'開戦するまでは攻められない',b:'国境を見る',ok:()=>WU.enemies(me()).length>0||!foesOf().length,no:()=>border()===undefined,go:()=>X.A.jump(border())},
 {k:'atk',g:'attack',t:'敵の地域を攻撃する',y:'敵の地域を押して「攻撃」。勝率を見て決められる',b:'敵を見る',ok:d=>d.atk,no:()=>target()===undefined,go:()=>X.A.jump(target())}];
const prog=()=>X.ui.on&&X.ui.gp&&X.ui.gp[X.slot()]||null,put=o=>X.uiSet({gp:{...X.ui.gp,[X.slot()]:o}});
let now=null;
// 次の一手を出し入れしたら、同じ内容のお知らせが重ならないように描き直す
function guide(){const h=$('#guide')&&$('#guide').hidden;guide0();if(WU.notices&&$('#guide')&&h!==$('#guide').hidden)WU.notices.draw()}
function guide0(){const el=$('#guide');if(!el)return;/* 「かんたん」「標準」では、状況に合わせたおすすめ(quickPlay.js)を、ずっと出す */if(WU.qp&&WU.qp.simple()){now=null;return WU.qp.bar()}el.classList.remove('end1');const d=S()&&!S().end&&$('#title').hidden?prog():null,L=d?STEP.filter(s=>!s.ok(d)):[];now=null;
 if(d&&!L.length){put(null);X.uiSet({gd:1});el.hidden=true;$('#end').classList.remove('next');return X.toast('案内はここまで。困ったら「国勢」の注意か、「設定・遊び方」の「遊び方」を見る',1,6000)}
 if(!d){el.hidden=true;$('#end').classList.remove('next');return}
 // 資金や兵が足りなくて進めないときは、月を進めることをすすめる
 const s=L[0],no=s.no&&s.no(),v=no?{...STEP.find(q=>q.k==='end'),y:s.k==="wait"||s.k==="atk"?"いまは攻められる敵の地域がない":"資金や兵がそろうのを待つ"}:s;now=v;
 el.innerHTML=`${GI(v.g)}<span><strong>${v.t}</strong><small>${v.y}</small></span><button class="go1" data-a="gnext">${v.b}</button><button class="x" data-a="gstop" aria-label="案内をやめる">${GI('close')}</button>`;el.hidden=false;$('#end').classList.toggle('next',v.k==='end')}
// 操作 k が済んだことを覚える
const did=k=>{const d=prog();if(d&&!d[k])put({...d,[k]:1});guide()};
// 新しいゲームで案内を始める。一度終えたか、やめた人には出さない
const start=()=>{if(!X.ui.gd)put({});guide()};
/* 国と地域の検索 */
// ひらがなでも、カタカナの名前を探せるようにする
const kana=s=>s.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/[\s・]/g,'').toLowerCase(),MAX=40;
const hit=(q,L,name)=>{const A=[],B=[];for(const x of L){const n=kana(name(x));n.startsWith(q)?A.push(x):n.includes(q)&&B.push(x)}return[...A,...B]};
function find(){const mv=X.moving(),can=mv?i=>!!(WU.map.V.tg&&WU.map.V.tg.has(i)):()=>true,L0=M.map((_,i)=>i).filter(can);
 const row=i=>{const r=S().R[i],o=r.o;return`<button class="row" data-i="${i}">${X.mark(o,1)}<span>${M[i].n}<small>${o===me()?'自国':nm(o)}${S().N[o].cap===i?'の首都':''}${WU.seen(me(),i)?`・兵 ${fmt(r.m)}`:''}</small></span><span class="r">${mv?'選ぶ':'見る'}</span></button>`},nat=n=>{const i=S().N[n].cap;return i<0?'':`<button class="row" data-i="${i}">${X.mark(n,1)}<span>${nm(n)}<small>${n===me()?'自国':X.stateOf(n)}・${WU.regs(n).length}地域</small></span><span class="r">首都へ</span></button>`};
 X.modal(`<h2>${mv?'行き先を名前で探す':'国・地域を探す'}</h2>${mv?'':`<div class="chips" id="ft" role="group" aria-label="探し方">${[['q','検索'],['fav','お気に入り'],['hist','履歴']].map(([k,t])=>`<button data-t="${k}" class="${k==='q'?'on':''}" aria-pressed="${k==='q'}">${t}</button>`).join('')}</div>`}<input type="search" id="fq" placeholder="${mv?'地域名':'国名か地域名'}" aria-label="${mv?'地域名':'国名か地域名'}で探す" autocomplete="off" enterkeyhint="search"><div id="fl"></div>`,[['閉じる',null,'sub stick']]);
 const ft=$('#ft'),pickI=e=>{const b=e.target.closest('[data-i]');if(!b)return;const i=+b.dataset.i;$('#modal').hidden=true;if(X.moving()){X.focus(i);WU.onTap(i)}else X.A.jump(i)};if(ft)ft.onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;WU.snd.play('pick');for(const q of ft.children){q.classList.toggle('on',q===b);q.setAttribute('aria-pressed',q===b)}const t=b.dataset.t;$('#fq').hidden=t!=='q';if(t==='q'){$('#fl').onclick=pickI;draw()}else WU.favs.draw($('#fl'),t)};
 const inp=$('#fq'),box=$('#fl'),draw=()=>{const q=kana(inp.value.trim());let h='';
  if(!q){const by=f=>L0.filter(i=>S().R[i].o===me()).sort((a,b)=>f(b)-f(a)).slice(0,5),E=mv?[]:WU.enemies(me()).slice(0,6);
   h=`${E.length?`<h3>交戦中の国</h3>${E.map(nat).join('')}`:''}<h3>自国の兵の多い地域</h3>${by(i=>S().R[i].m).map(row).join('')||'<p class="empty">選べる地域がない</p>'}`}
  else{const A=mv?[]:hit(q,WU.alive(),nm),R=hit(q,L0,i=>M[i].n);h=`${A.length?`<h3>国</h3>${A.slice(0,12).map(nat).join('')}`:''}${R.length?`<h3>地域</h3>${R.slice(0,MAX).map(row).join('')}${R.length>MAX?`<p class="lab">ほか${R.length-MAX}件。名前を続けて入れると絞れる。</p>`:''}`:''}`||`<p class="empty">「${esc(inp.value.trim())}」を含む${mv?'行き先':'国や地域'}はない</p>`}box.innerHTML=h};
 inp.oninput=draw;inp.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){const b=box.querySelector('[data-i]');if(b&&inp.value.trim())b.click()}};
 box.onclick=pickI;draw();inp.focus({preventScroll:true})}
/* 直前の操作の取り消し */
// 徴兵や開発のように、くじを引かず、その場で終わる操作だけを戻せる。月を進めるか、別の操作をすると戻せなくなる
let un=null;
function undoable(k,ok){const f=X.A[k];X.A[k]=(...a)=>withUndo(()=>f(...a),!ok||ok(...a))}
// f を行い、保存の中身が変わっていて、知らせが出ていれば、そこに「元に戻す」を付ける。can:戻せる操作か
function withUndo(f,can=true){const u=X.last(),t=S().t;f();const v=X.last();if(!can||!u||v===u||S().t!==t||S().end)return;un={u,v,p:X.panel()};
 const el=$('#toast');if(!el.classList.contains('on')||el.querySelector('button'))return;const b=document.createElement('button');b.dataset.a='undo';b.textContent='元に戻す';el.append(b);el.classList.add('act');X.hold(6000)}
// 部品が後から足した操作も、同じしくみで戻せるようにする
function undo(){const q=un;un=null;$('#toast').classList.remove('on');if(!q||X.last()!==q.v)return X.toast('もう元に戻せない');WU.load(JSON.parse(q.u));X.done(true);if(q.p&&X.panel()===q.p)X.show(q.p,1);else if(X.sheet()){const q=X.sheet();q.t==='amy'&&S().ta&&WU.army.get(WU.map.V.am)?WU.amv.sheet(WU.map.V.am):q.i>=0?X.region(q.i):X.A.amun0()}guide();X.toast('元に戻した',1)}
/* 端末の「戻る」 */
// ゲームの中では、いちばん上の画面を1つ閉じる。閉じるものがなければ、中断するかを確かめる。履歴に1つ印を置き、使うたびに置き直す
const mark1=()=>{try{if(!(history.state&&history.state.wu))history.pushState({wu:1},'')}catch{}};
const tap=b=>{if(!b||b.disabled)return false;b.click();return true};
function closeTop(){const m=$('#modal');if(!m.hidden){tap([...m.querySelectorAll('[data-m]')].find(b=>/^(閉じる|やめる|戻る|キャンセル|続ける$)/.test(b.textContent.trim())));return true}
 if(!$('#battle').hidden)return true;if(!$('#modes').hidden)return X.modes(false),true;if(WU.quick.shut())return true;
 const h=$('#hint');if(!h.hidden&&tap(h.querySelector('[data-a=cancel],[data-a=scancel],[data-a=lookx],[data-a=ampx],[data-a=msback],[data-a=msend]')))return true;
 for(const s of['#panel','#sheet']){const e=$(s);if(!e.hidden)return tap(e.querySelector('.head .bk')||[...e.querySelectorAll('.head .x')].at(-1))}return false}
addEventListener('popstate',()=>{if(!X||!S()||!$('#title').hidden&&$('#modal').hidden)return;if($('#title').hidden&&X.busy()){mark1();return}
 if(!closeTop())X.modal('<h2>ゲームを中断する</h2><p>いまの状態は保存されている。タイトルの「続きから」で再開できる。</p>',[['続ける',null],['タイトルへ戻る',()=>X.A.quit(),'sub']]);mark1()});
/* つなぎ */
function init(x){X=x;const A=X.A,after=(k,f)=>{const o=A[k];A[k]=(...a)=>{const r=o(...a);f(...a);return r}};
 for(const k of['dodraft','dodis','draftall','fort','raise','dev','dev10','learn','rsv'])undoable(k);
 undoable('domove',()=>{const q=X.sheet();return q&&q.at&&!(q.tgt>=0)&&q.at.every(j=>S().R[j].o===me())});
 for(const[k,d]of[['dodraft','men'],['draftall','men'],['dodis','men'],['dev','dev'],['dev10','dev'],['domove','mv'],['doatk','atk']])after(k,()=>did(d));after('act',v=>{if(v==='good')did('good')});
 X.undoable=undoable;return{find,undo,gnext:()=>now&&now.go(),gstop:()=>{put(null);X.uiSet({gd:1});guide();X.toast('案内をやめた。「国勢」の「設定・遊び方」で、また出せる',1,4000)}}}
WU.assist={undoable,withUndo,init,kana,guide,start,arm:mark1,reset:()=>{un=null}};
})(globalThis);
