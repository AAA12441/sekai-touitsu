// 地図の長押し(パソコンでは右クリック)で開く小さなメニュー。よく使う操作への近道で、どれも地域の画面からも行える
// 開くだけでは何も決まらない。押すと、いつもの画面か確かめの画面が開く。できない操作は理由を添えて残す
(function(G){'use strict';const WU=G.WU,M=WU.M,$=s=>document.querySelector(s),GI=WU.glyph,fmt=WU.fmt,nm=WU.nm;let X=null,cb=[];
const S=()=>WU.S,me=()=>S().me,N=()=>S().N[me()],armyNo=()=>WU.army.list().length?'':'軍団がない';
const shut=f=>{const e=$('#quick');if(e.hidden)return false;e.hidden=true;e.innerHTML='';cb=[];if(f)$('#map').focus({preventScroll:true});return true};
// 自国の地域から i へ送れる所。動ける兵の多い順
const senders=i=>WU.regs(me()).filter(j=>j!==i&&WU.movable(j,me()).m>=100).sort((a,b)=>WU.movable(b,me()).m-WU.movable(a,me()).m).slice(0,40).filter(j=>WU.reach(j,me()).has(i));
function send(i){const j=senders(i)[0];if(j===undefined)return X.toast('ここへ送れる兵がいない');X.shut();X.region(j);X.moveTo([i])}
const fav=(k,v)=>{const on=WU.favs.has(k,v);return[on?'お気に入りを外す':'お気に入り','medal','',()=>WU.favs.toggle(k,v)]};
const own=i=>{const r=S().R[i],q=WU.quota(i),k=WU.draftCost(i),open=f=>()=>{X.shut();X.region(i);f()},mv=WU.movable(i,me()).m;return[
 ['徴兵','draft',r.rb?'反乱中':q<10?'集める人がいない':N().mo<k*10?'資金が足りない':'',open(()=>X.A.draft()),`あと${WU.man(q)}人`],
 ['兵士を移動','move',mv?'':r.m?'行動済み':'兵がいない',open(()=>X.A.mv()),`${WU.man(mv)}人が動ける`],
 ['開発','develop','',open(()=>X.A.devo())],['建物','building','',open(()=>X.A.bld())],
 ['軍団へ編入','layers',armyNo()||(r.m<1?'兵がいない':''),open(()=>X.A.amreg(i))],
 ['軍団を集結','reserve',armyNo(),()=>WU.amv.order(i,'mass')],['防衛を指示','def',armyNo(),()=>WU.amv.order(i,'def')],fav('r',i)]};
const foe=i=>{const o=S().R[i].o,src=[...WU.nb(i).filter(j=>X.ours(j)),...WU.landSrc(me(),i)];return[
 ['攻撃','attack',src.length?'':WU.coast(i)?'隣にも沿岸にも兵がいない':'隣に兵がいない',()=>{X.shut();X.region(i);X.A.atk()},src.length?'勝率を見て決める':''],
 ['軍団の目標に','front',armyNo(),()=>WU.amv.order(i,'occ')],['敵の戦力','search','',()=>power(i)],['共同作戦','ally',X.opNo(i),()=>{X.shut();X.region(i);X.A.op()}],
 ['国の情報','nation','',()=>X.A.nat(o)],['戦況','war','',()=>{X.shut();X.nav('wars')}],fav('r',i)]};
const ally=i=>{const o=S().R[i].o;return[['外交','diplomacy','',()=>X.A.nat(o),`友好度 ${WU.rel(me(),o)}`],['援軍を送る','aid',senders(i).length?'':'送れる兵がいない',()=>send(i)],['軍団で支援','layers',armyNo(),()=>WU.amv.order(i,'help')],['共同作戦','ally','敵の地域を長押しして頼む',()=>{}],['戦況','war','',()=>{X.shut();X.nav('wars')}],fav('r',i)]};
const other=i=>{const o=S().R[i].o;return[['外交','diplomacy','',()=>X.A.nat(o),`友好度 ${WU.rel(me(),o)}`],['攻撃','attack',WU.prepOf(me(),o)?`開戦まであと${WU.prepOf(me(),o).left}か月`:'交戦していない',()=>{}],['軍団の目標に','front',armyNo(),()=>WU.amv.order(i,'occ')],fav('r',i)]};
// 海の上の部隊
const sea=f=>{const c=S().mv.indexOf(f);if(f.n===me()){const no=WU.seaNo(f);return[['部隊を移動','move',no,()=>X.A.smv(c)],['その場で待機','reserve',no||(f.q&&f.t<=S().t?'待機している':''),()=>X.A.sstop(c)],['上陸作戦','attack',no||(WU.seaFoes(f).length?'':'届く敵の海岸がない'),()=>X.A.smv(c)],['航路を確認','ship','',()=>X.A.fleet(c)]]}
 return[['迎撃','attack',WU.war(f.n,me())?WU.huntNo(me(),f)||'':'交戦していない',()=>X.A.hopen(c)],['船団を確認','ship','',()=>X.A.fleet(c)],['国の情報','nation','',()=>X.A.nat(f.n)]]};
// 見えている範囲の敵の兵だけを出す
function power(i){const see=j=>WU.seen(me(),j),L=WU.nb(i).filter(j=>WU.war(S().R[j].o,me())),r=S().R[i],kv=(a,b)=>`<div class="kv"><span>${a}</span><b>${b}</b></div>`,sum=L.filter(see).reduce((a,j)=>a+S().R[j].m,0),my=WU.nb(i).filter(j=>S().R[j].o===me()).reduce((a,j)=>a+S().R[j].m,0),hid=L.filter(j=>!see(j)).length;
 X.modal(`<h2>${M[i].n}のまわりの戦力</h2>${kv(`${M[i].n}の守備兵`,see(i)?fmt(r.m)+'人':'不明')}${kv('砦',`${r.f}/3`)}${kv('隣にいる自国の兵',fmt(my)+'人')}<h3>隣の敵の地域</h3>${L.map(j=>kv(M[j].n,see(j)?fmt(S().R[j].m)+'人':'不明')).join('')||'<p>隣に敵の地域はない。</p>'}${L.length?`<div class="kv t"><span>見えている敵の合計</span><b>${fmt(sum)}人</b></div>`:''}${hid?`<p class="lab">${hid}地域は偵察の範囲の外で、兵力が見えない。</p>`:''}`,[['閉じる',null,'sub']])}
function open(i,f,q){if(Array.isArray(f))f=f.find(g=>g.n===me())||f[0];if(i<0&&!f)return false;const o=f?null:S().R[i].o,L=f?sea(f):o===me()?own(i):WU.war(o,me())?foe(i):WU.friend(o,me())||S().N[o].vs===me()?ally(i):other(i),e=$('#quick'),t=f?`${nm(f.n)}の船団`:M[i].n,s=f?`${fmt(f.m)}人`:nm(o);cb=L;
 e.innerHTML=`<div class="qh">${X.mark(f?f.n:o,1)}<strong>${t}</strong><small>${s}</small></div><div class="qg">${L.map(([n,g,no,,y],k)=>`<button data-q="${k}" ${no?'aria-disabled="true"':''}>${GI(g)}<span>${n}${no||y?`<small>${no||y}</small>`:''}</span></button>`).join('')}</div>`;
 e.hidden=false;const h=X.hole(),w=e.offsetWidth,b=e.offsetHeight,cw=$('#map').clientWidth,y0=h.y0+6,y1=Math.max(y0+b,$('#nav').offsetTop>y0+b?$('#nav').offsetTop-6:$('#map').clientHeight-6);
 e.style.left=Math.max(h.x0+6,Math.min(cw-w-6,q[0]-w/2))+'px';e.style.top=Math.max(y0,Math.min(y1-b,q[1]+b+24<y1?q[1]+18:q[1]-b-18))+'px';WU.prefs.buzz('hold');WU.snd.play('open');e.querySelector('button').focus({preventScroll:true});return true}
function init(x){X=x;const e=$('#quick');
 e.onclick=ev=>{const b=ev.target.closest('[data-q]');if(!b)return;const[,,no,f]=cb[+b.dataset.q];if(no)return X.toast(no,1);shut();WU.snd.play('tap');f()};
 e.onkeydown=ev=>{const L=[...e.querySelectorAll('button')],k=L.indexOf(document.activeElement),d={ArrowDown:2,ArrowUp:-2,ArrowRight:1,ArrowLeft:-1}[ev.key];if(ev.key==='Escape'){ev.stopPropagation();shut(1)}else if(d){ev.preventDefault();L[Math.max(0,Math.min(L.length-1,k+d))].focus()}else if(ev.key==='Tab'){ev.preventDefault();L[(k+(ev.shiftKey?-1:1)+L.length)%L.length].focus()}};
 // 外側を押したら閉じるだけ。地図や下のボタンは押さない
 let eat=0;document.addEventListener('pointerdown',ev=>{if(e.hidden||e.contains(ev.target))return;shut();eat=performance.now();ev.stopPropagation();ev.preventDefault()},true);document.addEventListener('click',ev=>{if(eat&&performance.now()-eat<700&&ev.isTrusted){eat=0;ev.stopPropagation();ev.preventDefault()}},true);return{}}
WU.quick={init,open,shut,isOpen:()=>!$('#quick').hidden};
})(globalThis);
