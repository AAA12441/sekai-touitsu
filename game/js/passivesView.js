// 将軍のパッシブスキルの画面:将軍の画面に出す一覧と修行、習得の知らせ、入れ替え、図鑑。計算は passives.js が受け持つ
// ui.js が WU.psv.init(ctx) で部品(ダイアログ・画面の切り替えなど)を渡す。画面 P.pdex・P.fgen と、押したときの動きはここで足す
(function(G){'use strict';const WU=G.WU,PS=WU.PS,{CFG,RAR,RNAME,CAT,LIST,BY}=PS,S=()=>WU.S,me=()=>WU.S.me,fmt=v=>WU.fmt(v),ym=t=>`${2027+Math.floor(t/12)}年${t%12+1}月`,pc=v=>+(v*100).toFixed(1)+'%';
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),high=id=>BY[id].rarity==='SSR'||BY[id].rarity==='UR';
/* ---- 部品 ---- */
// レア度の札。色だけでなく、必ず文字でも示す
const badge=r=>`<i class="pr ${r}">${r}</i>`,bn=id=>`${badge(BY[id].rarity)}<strong>${BY[id].name}</strong>`,name=id=>`「${BY[id].name}」(${BY[id].rarity})`;
const count=g=>`${PS.own(g).length}/${CFG.max}`;
// 一覧用の小さな表示。[R][空][空] 1/3
const mini=g=>`<span class="pmi" role="img" aria-label="パッシブスキル ${PS.own(g).length}個${PS.own(g).length?'。'+PS.own(g).map(id=>BY[id].name+' '+BY[id].rarity).join('、'):''}">${Array.from({length:CFG.max},(_,i)=>g.pa&&g.pa[i]?badge(BY[g.pa[i]].rarity):'<i class="pr nil">空</i>').join('')} ${count(g)}</span>`;
// 持っているスキルを、レア度の高い順に名前で並べる
const names=g=>PS.own(g).filter(id=>BY[id]).sort((a,b)=>PS.rank(b)-PS.rank(a)).map(id=>`<small>${badge(BY[id].rarity)} ${BY[id].name}</small>`).join('');
const tnX=g=>g.tn?`修行中 残り${PS.left(g)}か月`:'';
// 1つのスキルのくわしい表示。b:右上のボタン
const card=(id,b='',foot='')=>{const p=BY[id];return`<div class="psk ${p.rarity}"><div class="pskh"><span>${bn(id)}<small>${RNAME[p.rarity]}・${CAT[p.category]}</small></span>${b}</div><ul>${p.lines.map(x=>`<li>${x}</li>`).join('')}</ul><div class="lab">発動条件:${p.condition}</div>${foot}</div>`};
const oddsX=()=>`<div class="podd" role="img" aria-label="レア度の確率 ${RAR.map(r=>`${r} ${pc(CFG.rate[r])}`).join('、')}">${RAR.map(r=>`<span>${badge(r)}<b>${pc(CFG.rate[r])}</b></span>`).join('')}</div>`;
/* ---- 将軍の画面 ---- */
// 自国の将軍の画面に入れる区画
const section=g=>{const L=PS.own(g),Q=g.pq||[],c=PS.cost(me()),no=PS.trainNo(me(),g,c),lack=no==='資金が足りない';
 const tr=g.tn?(()=>{const all=g.tn.e-g.tn.t,k=PS.left(g);return`<div class="kv"><span>修行中</span><b>残り${k}か月</b></div>${WU.psv.bar((all-k)/all*100)}<div class="kv"><span>完了</span><b>${ym(g.tn.e)}</b></div><p class="lab">修行のあいだは、出撃・守りの指揮・移動・必殺技ができず、特性とパッシブスキルも効かない。</p><button class="btn sub w" data-a="tnx" data-v="${g.id}">修行を中断する</button>`})()
  :`<p class="lab">${CFG.months}か月の修行を終えると、パッシブスキルを必ず1つ習得する。どのスキルになるかは選べない。</p><button class="btn sub w" data-a="tn" data-v="${g.id}" ${no?'disabled':''}>修行する<small>${no?(lack?`資金が足りない(資金${fmt(c)}・${CFG.months}か月)`:`${no}なので始められない`):`資金${fmt(c)}・${CFG.months}か月`}</small></button>`;
 return`<h3>パッシブスキル <small>${count(g)}</small></h3><p class="lab">条件がそろうと自動で効く。</p>${Q.map(q=>`<button class="row go1 pq" data-a="ppk" data-v="${g.id}|${q.k}"><span></span><span>${bn(q.p)}<small>習得するかを、まだ決めていない</small></span><span class="r">選ぶ</span></button>`).join('')}
 ${L.map(id=>card(id,`<button class="btn sub" data-a="pdel" data-v="${g.id}|${id}" aria-label="${BY[id].name}を忘れる">忘れる</button>`)).join('')}${Array.from({length:CFG.max-L.length},()=>'<div class="psk none"><i class="pr nil">空</i>+未習得</div>').join('')}
 <h3>修行</h3>${tr}`};
// 他国や捕虜の将軍。見るだけ
const readOnly=g=>`<h3>パッシブスキル <small>${count(g)}</small></h3>${g.tn?`<p class="lab">${tnX(g)}</p>`:''}${PS.own(g).map(id=>card(id)).join('')}${Array.from({length:CFG.max-PS.own(g).length},()=>'<div class="psk none"><i class="pr nil">空</i>未習得</div>').join('')}`;
/* ---- 戦果報告書 ---- v:{id,k,full} attack の結果の gen.a.pv */
const won=(v,nm)=>{const p=BY[v.id];return`<div class="pnew ${p.rarity}"><div class="lab">${v.full?'新たなパッシブスキルをつかんだ':'新たなパッシブスキルを習得!'}</div><div class="pskh"><span>${bn(v.id)}<small>将軍${nm}・${RNAME[p.rarity]}</small></span></div><ul>${p.lines.map(x=>`<li>${x}</li>`).join('')}</ul>${v.full?'<div class="lab">枠がいっぱい。地図へ戻ると、どれかを忘れて覚えるか、あきらめるかを選べる。</div>':''}</div>`};
/* ---- 動き ---- */
let C=null;const later=new Set(),px={r:'',c:'',g:'',q:''};
const pg=v=>{const[a,b]=String(v).split('|');return[WU.gens(me()).find(g=>g.id===+a),b]};
const again=()=>{C.done();if(C.panel()==='gone'||C.panel()==='gen')C.show(C.panel(),1)};
// 修行を始める前の確認
function trainUI(id){const[g]=pg(id);if(!g)return;const c=PS.cost(me()),mo=WU.S.N[me()].mo,no=PS.trainNo(me(),g,c);if(no)return C.toast(`${no}なので、修行を始められない`);const kv=(a,b)=>`<div class="kv"><span>${a}</span><b>${b}</b></div>`;
 C.modal(`<h2>将軍${WU.gname(g)}を修行に出す</h2>${kv('費用',`資金${fmt(c)}`)}${kv('手持ちの資金',`${fmt(Math.floor(mo))} → ${fmt(Math.floor(mo-c))}`)}${kv('期間',`${CFG.months}か月`)}${kv('完了',ym(S().t+CFG.months))}
 <p>終わると、まだ持っていないパッシブスキルを必ず1つ習得する。${PS.full(g)?'枠が3つとも埋まっているので、終わったときに、どれかを忘れて覚えるか、あきらめるかを選ぶ。':'どのスキルになるかは選べない。'}</p>${oddsX()}
 <ul class="terms"><li>修行のあいだは、出撃・守りの指揮・移動・必殺技ができない</li><li>特性とパッシブスキルも、修行のあいだは効かない</li><li>途中でやめても、費用は戻らない</li></ul><p class="lab">費用は国力で決まり、国が強くなるほど高くなる。</p>`,
 [['修行を始める',()=>{if(!PS.train(me(),g.id,c))return C.toast('いまは始められない');C.snd('done');again();C.toast(`${WU.gname(g)}が修行を始めた。${ym(g.tn.e)}に終わる`)}],['キャンセル',null,'sub']])}
function abortUI(id){const[g]=pg(id);if(!g||!g.tn)return;C.modal(`<h2>修行を中断する</h2><p>将軍${WU.gname(g)}の修行は、あと${PS.left(g)}か月で終わる。</p><p class="warn">中断すると、払った資金${fmt(g.tn.c)}は戻らず、スキルも習得できない。ここまでの進み具合も消える。</p>`,[['中断する',()=>{PS.abort(me(),g.id);C.snd('refuse');again();C.toast('修行を中断した')},'red'],['修行を続ける',null,'sub']])}
function delUI(v){const[g,id]=pg(v);if(!g||!PS.own(g).includes(id))return;C.modal(`<h2>「${BY[id].name}(${BY[id].rarity})」を忘れますか?</h2><p>忘れると、このスキルの効果は失われます。<br>再び習得できる保証はありません。</p>`,[['キャンセル',null,'sub'],['忘れる',()=>{PS.forget(me(),g.id,id);C.snd('refuse');again();C.toast(`「${BY[id].name}」を忘れた`)},'red']])}
// 習得するかを選ぶ。枠がいっぱいなら、どれと入れ替えるか。next:決めたあとに進む先
function pickUI(gid,k,next){const[g]=pg(gid),q=g&&(g.pq||[]).find(q=>q.k===+k);if(!q)return next&&next();const full=PS.full(g),n=WU.gname(g),back=()=>pickUI(gid,k,next),fin=(x,s)=>{later.delete(q.k);C.snd(s);again();C.toast(x);next&&next()};
 const take=d=>{if(PS.accept(g.id,q.k,d))fin(`${n}が「${BY[q.p].name}」を習得した`,'general')};
 C.modal(`<h2>${full?'どのスキルを忘れますか?':'スキルを習得する'}</h2><p>将軍${n}が、${q.by==='t'?'修行を終えて':'戦いの中で'}新しいパッシブスキルをつかんだ。${full?'選ぶまで、新しいスキルは効かない。':''}</p><div class="lab">新しいスキル</div>${card(q.p)}${full?'<h3>忘れるスキル</h3>':''}`,
 [...(full?PS.own(g).map(id=>[`<span class="pskh"><span>${bn(id)}<small>${BY[id].lines.join('<br>')}</small><small>発動条件:${BY[id].condition}</small></span><i class="fgt">忘れて覚える</i></span>`,()=>C.modal(`<h2>入れ替えを確かめる</h2><p>${name(id)}を忘れて、${name(q.p)}を習得する。忘れたスキルを、再び習得できる保証はない。</p>`,[['忘れて覚える',()=>take(id)],['戻る',back,'sub']]),'pickg psw']):[['習得する',()=>take()]]),
 ['新しいスキルをあきらめる',()=>C.modal(`<h2>新しいスキルをあきらめる</h2><p>${name(q.p)}は失われる。いま持っているスキルは変わらない。</p>`,[['あきらめる',()=>{PS.decline(g.id,q.k);fin(`「${BY[q.p].name}」をあきらめた`,'refuse')},'red'],['戻る',back,'sub']]),'sub'],
 ['あとで決める',()=>{later.add(q.k);next&&next()},'sub']])}
// 高いレア度を習得したときの演出。いつでも閉じられる
function showUI(q,next){const g=WU.gens(me()).find(g=>g.id===q.g),p=BY[q.p];C.snd('general');C.modal(`<div class="pshow ${p.rarity}"><div class="pray" aria-hidden="true"></div><div class="lab">${p.rarity==='UR'?'伝説に残る力が目覚めた':'並ぶ者のない力をつかんだ'}</div>${badge(p.rarity)}<h2>${p.name}</h2><p>${RNAME[p.rarity]}</p></div>${g?`<div class="gres">${WU.face(g.c,g.x,'s')}<span>将軍${WU.gname(g)}が、${q.by==='t'?'修行を終えて':'戦いの中で'}習得した(${count(g)})</span></div>`:''}<ul>${p.lines.map(x=>`<li>${x}</li>`).join('')}</ul><div class="lab">発動条件:${p.condition}</div>`,[['続ける',next]])}
// まだ知らせていない習得と、選ぶのを待っている習得を、順に出す。出すものがなければ false
// 演出は、閉じるか終わると必ず次の画面へ進む。played:もう演出を見せた習得(「あとで決める」で戻っても、くり返さない)
const played=new Set(),fxOf=(q,then)=>{const g=WU.gens(me()).find(g=>g.id===q.g);if(!g||played.has(q.k)||!WU.fx)return then();played.add(q.k);WU.fx.learn({id:q.p,full:!PS.own(g).includes(q.p),have:PS.own(g).filter(x=>x!==q.p)},{c:g.c,x:g.x,nm:WU.gname(g)},then)};
// 将軍のことを自動運営に任せているときは、習得の画面を開かず、短い言葉だけを返す。選ぶことがあるもの(pending)は、これまでどおり聞く
const brief=()=>{const v=S().pv,L=v.nw;if(!L.length||!S().auto.st||!S().auto.st.gen)return[];for(const q of L)if(high(q.p))PS.seenIt(q.k);v.nw=[];const g=q=>WU.gens(me()).find(g=>g.id===q.g),Q=L.filter(g);return Q.length?[`${WU.gname(g(Q[0]))}が「${BY[Q[0].p].name}」を習得${Q.length>1?`・ほか${Q.length-1}件`:''}`]:[]};
function passUI(next){const v=S().pv,L=v.nw,hi=L.find(q=>high(q.p));if(hi){PS.seenIt(hi.k);C.save();fxOf(hi,()=>showUI(hi,next));return true}
 // 何人も同時に覚えた月は、レア度の高い2人だけ演出を見せ、残りは一覧で知らせる
 if(L.length){const Q=L.slice();v.nw=[];C.save();const top=Q.slice().sort((a,b)=>PS.RAR.indexOf(BY[b.p].rarity)-PS.RAR.indexOf(BY[a.p].rarity)).slice(0,2),show=()=>{const q=top.shift();q?fxOf(q,show):listUI()},listUI=()=>{C.snd('general');C.modal(`<h2>パッシブスキルを習得した</h2>${Q.map(q=>{const g=WU.gens(me()).find(g=>g.id===q.g);return`${g?`<div class="gres">${WU.face(g.c,g.x,'s')}<span>将軍${WU.gname(g)}${q.by==='t'?'が修行を終えた':''}<small class="lab"> いまの数 ${count(g)}</small></span></div>`:''}${card(q.p)}`}).join('')}`,[['続ける',next]])};show();return true}
 const q=PS.pending().find(q=>!later.has(q.k));if(!q)return false;fxOf({...q,g:q.g.id},()=>pickUI(q.g.id,q.k,next));return true}
/* ---- 図鑑 ---- */
const got=()=>Object.keys(S().pv.got).length;
function dexL(){const v=S().pv.got,H={};for(const g of WU.gens(me()))for(const id of PS.own(g))(H[id]=H[id]||[]).push(WU.gname(g));const L=LIST.filter(p=>(!px.r||p.rarity===px.r)&&(!px.c||p.category===px.c)&&(!px.g||(p.id in v)===(px.g==='y'))&&(!px.q||(p.name+p.description+p.condition+CAT[p.category]).includes(px.q))).sort((a,b)=>RAR.indexOf(b.rarity)-RAR.indexOf(a.rarity));
 return`<p class="lab">${L.length}種類を表示</p>${L.map(p=>card(p.id,`<i class="tag ${p.id in v?'g':'n'}">${p.id in v?'習得済み':'未習得'}</i>`,p.id in v?`<div class="lab">はじめて習得:${ym(v[p.id])}${H[p.id]?`<br>いま持つ将軍:${H[p.id].join('、')}`:'<br>いま持つ将軍はいない'}</div>`:'')).join('')||'<p class="empty">あてはまるスキルはない</p>'}`}
function dex(){const n=got(),ch=(k,L)=>L.map(([v,t])=>`<button data-a="pdf" data-v="${k}|${v}" class="${px[k]===v?'on':''}" aria-pressed="${px[k]===v}">${t}</button>`).join('');
 return`<div class="head">${C.bk('pback')}<div><h2>パッシブ図鑑</h2><p>習得済み ${n} / ${LIST.length}</p></div>${C.close('shut')}</div>${WU.psv.bar(n/LIST.length*100)}
 <div class="find"><input type="search" id="pdq" value="${esc(px.q)}" placeholder="名前や効果で探す" aria-label="名前や効果で探す"><select id="pdc" aria-label="分類"><option value="">すべての分類</option>${Object.entries(CAT).map(([k,t])=>`<option value="${k}" ${px.c===k?'selected':''}>${t}</option>`).join('')}</select></div>
 <div class="chips wrap" role="group" aria-label="レア度">${ch('r',[['','すべて'],...RAR.map(r=>[r,r])])}</div><div class="chips" role="group" aria-label="習得の状況">${ch('g',[['','すべて'],['y','習得済み'],['n','未習得']])}</div>
 ${C.fold('podd','<span>習得のしかたと確率</span>',`<p class="lab">戦いを率いた将軍は、勝っても負けても${pc(CFG.learn)}の確率で習得する。修行を${CFG.months}か月すると、必ず1つ習得する。</p>${oddsX()}<p class="lab">1人が持てるのは${CFG.max}つまで。同じ種類の効果は足し合わせる。戦力は+${pc(CFG.cap.power)}、損害の軽減は${pc(CFG.cap.loss)}、獲得経験値は+${pc(CFG.cap.exp)}、海を渡る不利の軽減は${pc(CFG.cap.sea)}が上限。</p>`)}<div id="pdl">${dexL()}</div>`}
const list=()=>{const e=document.querySelector('#pdl');if(e)e.innerHTML=dexL()};
/* ---- 他国の将軍 ---- */
function foreign(id){for(const n in S().G){const g=S().G[n].find(g=>g.id===+id);if(g)return[n,g]}return null}
function fgen(){const x=foreign(C.P.fg);if(!x)return`<div class="head">${C.bk('pback')}<div><h2>将軍</h2><p>この将軍は、もういない</p></div>${C.close('shut')}</div>`;const[n,g]=x,T=WU.TRAIT[g.tr];
 return`<div class="head">${C.bk('pback')}<div><h2>${WU.gname(g)}</h2><p>${WU.nm(n)}の将軍・${T.e}</p></div>${C.close('shut')}</div><div class="idc">${WU.face(g.c,g.x)}<div><div class="kv"><span>階級</span><span>第${g.lv}段階 ${C.lv(g)}</span></div><div class="kv"><span>戦歴</span><b>${g.w}勝${g.b-g.w}敗</b></div><div class="kv"><span>特性</span><span>${C.trt(g)}</span></div></div></div><p class="lab">${T.d}。必殺技は${WU.TAC[WU.spOf(g)].sp}。</p>${readOnly(g)}`}
function init(ctx){C=ctx;C.P.pdex=dex;C.P.fgen=fgen;const el=document.querySelector('#panel');el.addEventListener('input',e=>{if(e.target.id==='pdq'){px.q=e.target.value.trim();list()}});el.addEventListener('change',e=>{if(e.target.id==='pdc'){px.c=e.target.value;list()}});
 return{tn:trainUI,tnx:abortUI,pdel:delUI,ppk:v=>{const[a,k]=String(v).split('|');pickUI(a,k)},pdex:()=>C.nav('pdex'),pdf:(v,b)=>{const[k,x]=v.split('|');px[k]=x;b.parentNode.querySelectorAll('button').forEach(q=>{const on=q===b;q.classList.toggle('on',on);q.setAttribute('aria-pressed',on)});list()},fgen:v=>C.navTo('fg',v,'fgen')}}
WU.psv={init,badge,mini,names,tnX,card,section,readOnly,won,passUI,brief,got,high,foreign,count,bar:p=>`<div class="bar"><i style="width:${Math.max(0,Math.min(100,p))}%"></i></div>`,reset:()=>{later.clear();played.clear();Object.assign(px,{r:'',c:'',g:'',q:''})}};
})(globalThis);
