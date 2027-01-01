// お気に入りと、最近見たものの履歴。地域・国・軍団・方面軍・将軍を、セーブごとに覚える(uiPrefs.js の覚え書き)
// 相手がなくなっても困らないよう、名前も一緒に覚えておき、押せない行として残す
(function(G){'use strict';const WU=G.WU,M=WU.M,$=s=>document.querySelector(s),GI=WU.glyph;let X=null;
const S=()=>WU.S,me=()=>S().me,MAXF=40,MAXH=20,esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),KN={r:'地域',n:'国',a:'軍団',g:'方面軍',p:'将軍'};
const gen=id=>WU.gens(me()).find(g=>String(g.id)===String(id));
// k:種類 v:番号か国の記号。いまの名前と補足。なくなっていれば null
const look=({k,v})=>{if(k==='r')return M[v]&&{n:M[v].n,s:S().R[v].o===me()?'自国':WU.nm(S().R[v].o),m:S().R[v].o};if(k==='n')return S().N[v]&&S().N[v].al?{n:WU.nm(v),s:v===me()?'自国':X.stateOf(v),m:v}:null;
 if(k==='a'){const a=S().am&&WU.army.get(v);return a?{n:a.nm,am:a,s:`兵 ${WU.man(WU.army.force(a.id).m)}人`}:null}if(k==='g'){const g=S().am&&WU.army.group(v);return g?{n:g.nm,s:`${WU.army.armiesOf(g).length}軍団`}:null}const g=gen(v);return g?{n:WU.gname(g),s:`Lv${g.lv}`,f:g}:null};
const favs=()=>WU.prefs.mem('fv',[]),hist=()=>WU.prefs.mem('hs',[]),same=(q,k,v)=>q.k===k&&String(q.v)===String(v),has=(k,v)=>favs().some(q=>same(q,k,v));
function push(k,v){if(!X)return;const h=hist();if(h[0]&&same(h[0],k,v))return;const o=look({k,v});if(o)WU.prefs.put('hs',[{k,v,n:o.n},...h.filter(q=>!same(q,k,v))].slice(0,MAXH))}
// 見出しに置く星のボタン
const PATH='M12 2l3 6.6 7 .8-5.2 4.8 1.4 7L12 17.7 5.8 21.2l1.4-7L2 9.4l7-.8z',pic=on=>`<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATH}" fill="${on?'currentColor':'none'}" stroke="currentColor" stroke-width="2"/></svg>`,star=(k,v)=>{const on=has(k,v);return`<button class="x fav ${on?'on':''}" data-a="fav" data-v="${k}|${v}" aria-pressed="${on}" aria-label="お気に入り">${pic(on)}</button>`};
function toggle(k,v){const on=has(k,v),o=look({k,v});if(!on&&favs().length>=MAXF)return X.toast(`お気に入りは${MAXF}件まで`),on;WU.prefs.put('fv',on?favs().filter(q=>!same(q,k,v)):[{k,v,n:o?o.n:''},...favs()]);WU.prefs.buzz('sel');X.toast(on?'お気に入りから外した':'お気に入りに加えた。「探す」で開ける',1);return!on}
const go=({k,v})=>k==='r'?X.A.jump(+v):k==='n'?X.A.nat(v):k==='a'?X.A.ammap(+v):k==='g'?X.A.ago(+v):X.A.gone(v);
// 「探す」のタブの中身。t:fav か hist
function draw(box,t){const L=t==='fav'?favs():hist();box.innerHTML=(L.length?L.map((q,i)=>{const o=look(q),ic=o&&o.m?X.mark(o.m,1):o&&o.f?WU.face(o.f.c,o.f.x,'s'):o&&o.am?WU.amv.badge(o.am):GI({a:'layers',g:'army',p:'general',r:'search',n:'nation'}[q.k]);return`<div class="brow"><button class="row" data-j="${i}" ${o?'':'disabled'}>${ic}<span>${esc(o?o.n:q.n)}<small>${KN[q.k]}・${o?o.s:q.k==='n'?'滅亡した':q.k==='p'?'もういない':'解散した'}</small></span><span class="r">${o?'開く':''}</span></button>${t==='fav'?`<button class="stp" data-up="${i}" aria-label="${esc(q.n)}を上へ" ${i?'':'disabled'}>↑</button><button class="stp" data-rm="${i}" aria-label="${esc(q.n)}を外す">×</button>`:''}</div>`}).join(''):`<p class="empty">${t==='fav'?'お気に入りはまだない。地域・国・軍団・将軍の画面の星を押すと、ここに並ぶ。':'まだ履歴はない。見た地域や国が、新しい順に並ぶ。'}</p>`)+(t==='hist'&&L.length?'<button class="btn sub w" data-clr="1">履歴を消す</button>':'');
 box.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,P=k=>{const a=favs().slice();k(a);WU.prefs.put('fv',a);draw(box,t)};if(d.j){$('#modal').hidden=true;go(L[+d.j])}else if(d.up)P(a=>a.splice(+d.up-1,0,a.splice(+d.up,1)[0]));else if(d.rm)P(a=>a.splice(+d.rm,1));else if(d.clr){WU.prefs.put('hs',[]);draw(box,t)}}}
function init(x){X=x;return{fav:(v,b)=>{const[k,id]=v.split('|'),on=toggle(k,id);for(const e of document.querySelectorAll(`[data-a=fav][data-v="${v}"]`)){e.innerHTML=pic(on);e.classList.toggle('on',on);e.setAttribute('aria-pressed',on)}}}}
WU.favs={init,push,star,draw,has,toggle,favs,hist,look,recent:k=>hist().filter(q=>q.k===k)};
})(globalThis);
