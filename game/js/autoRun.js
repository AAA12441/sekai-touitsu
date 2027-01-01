// 連続進行。「月を進める」と同じ処理を1か月ずつ順に呼び、判断の要る出来事があれば止める
// 月の処理・乱数・保存・知らせは、どれも省かない。省くのは、戦いの再生と、判断の要らない月の報告を開くことだけ
(function(G){'use strict';const WU=G.WU,M=WU.M,$=s=>document.querySelector(s),nm=WU.nm,fmt=WU.fmt;let X=null,st=null,b4=null;
const S=()=>WU.S,me=()=>S().me;
// 止める条件。[名前,言葉,補足]。外したものは止めずに進み、知らせは残しておいて、止まったときに出す。領土の選択とゲームの終わりは、外せない
const WHY=[['war','自国への宣戦・開戦','宣戦された月と、戦争が始まった月'],['def','敵の攻撃を受けた','切ると、守りは現地の部隊に任せる'],['lost','地域を失った・反乱が起きた','「部隊の配置」を任せていれば、反乱では止まらない'],['join','同盟国からの参戦の要請','大戦・共同作戦も含む'],['dip','重大な外交','同盟・陣営・包囲網・講和の申し込み'],['deal','そのほかの外交','貿易・不可侵条約・通行・基地・捕虜'],['near','敵の接近','国境に軍が集まった、船団が向かっている'],['money','財政の危機','3か月以内に資金が尽きる見込み'],['end','戦争が終わった',''],['ev','将軍の登用・捕虜の扱い','「将軍の配置」を任せていれば、止まらない']],DEF={war:1,def:1,lost:1,join:1,dip:1,deal:0,near:1,money:1,end:1,ev:1};
const want=k=>{const v=(X&&X.ui.rs||{})[k];return!!(v===undefined?DEF[k]:v)},on=()=>!!st,halt=()=>!!st&&!!st.why;
const stop=(t,u)=>{if(st&&!st.why){st.why=t;st.u=u?1:0}draw()};
const crisis=()=>{const i=WU.income(me()).net;return i<0&&S().N[me()].mo<-i*3},DIPK={join:'join',ww:'join',op:'join',ally:'dip',bloc:'dip',coal:'dip',peace:'dip',bpeace:'dip',vote:'dip'};
const threat=()=>[.../* もう戦っている国と、開戦を待つ国が国境に集まるのは、分かっているので数えない */WU.alarms().filter(w=>w.at.length&&!WU.war(w.n,me())&&!WU.prepOf(w.n,me())).map(w=>'a'+w.n),...WU.fleets(me()).map(x=>x.f).filter(f=>f.a&&WU.war(f.n,me())&&S().R[f.j].o===me()).map(f=>'f'+f.n+f.j)];
// 月を進める前に控える
const before=()=>{const n=me();b4={en:new Set(WU.enemies(n)),pr:new Set(WU.preps(n)),own:WU.regs(n).slice(),rb:new Set(WU.rebels(n)),cr:crisis(),th:new Set(threat()),of:new Set(S().of),ax:new Set(WU.nations.offers().map(o=>o.f))}};
// 進んだ月に、止める理由があるか
function why(){const n=me(),b=b4;if(!b)return'';
 const W=WU.enemies(n).filter(z=>!b.en.has(z)),P=WU.preps(n).filter(z=>!b.pr.has(z)&&(WU.prepOf(n,z)||{}).by!==n),names=L=>nm(L[0])+(L.length>1?`など${L.length}か国`:'');
 if(want('war')&&P.length)return`${names(P)}に宣戦された`;if(want('war')&&W.length)return`${names(W)}との戦争が始まった`;
 const L=b.own.filter(i=>S().R[i].o!==n),R=WU.rebels(n).filter(i=>!b.rb.has(i));if(want('lost')&&L.length)return`${M[L[0]].n}${L.length>1?`など${L.length}地域`:''}を失った`;/* 鎮圧を任せているときは、反乱では止めない */if(want('lost')&&R.length&&!S().auto.move)return`${M[R[0]].n}で反乱が起きた`;
 const J=WU.nations.offers().filter(o=>!b.ax.has(o.f));if(J.length&&want('dip'))return`${names(J.map(o=>o.f))}が併合を申し出た`;const o=S().of.find(o=>!b.of.has(o)&&want(DIPK[o.ty]||'deal'));if(o)return`${nm(o.f)}から使者が来た`;
 if(want('end')&&(S().wd.length||S().dv.length))return'戦争が終わった';if(want('near')&&threat().some(k=>!b.th.has(k)))return'敵の軍が近づいている';if(want('money')&&crisis()&&!b.cr)return'資金が尽きそう';if(want('ev')&&S().ev.length)return'将軍のことで、決めることがある';return''}
// 新聞のうち、年始の号と大戦の速報は、開かずに「記録」へ入れる。戦争の号は残す
const file=()=>{const keep=[];for(const q of S().nw){if(q.y||q.bf||q.mg===1){WU.news.open(q);st.np++}else keep.push(q)}S().nw=keep};
// 月の処理が終わったときに ui.js が呼ぶ。1=報告を開かずに続ける 文字列=止まったので、先頭に理由を付けて報告する 空=ふだんの月
function after(){if(!st)return'';file();const y=st.why||why();st.k++;if(st.n)st.n--;if(!y&&(st.n||st.inf)&&!S().end&&!st.req)return 1;
 const k=st.k,np=st.np,t=y?`${y}ので止めた`:st.req?'自動進行を止めた':`${k}か月進めた`;end();return[t,...(y&&k>1?[`${k}か月進んだ`]:[]),...(np?['新聞は「記録」に入れた']:[])].join('・')}
const end=()=>{st=null;b4=null;$('#app').classList.remove('run');const e=$('#notes');e.innerHTML='';WU.notices.update()};
// 進み具合。描き直しで止めるボタンが消えると押しそこなうので、言葉だけを書きかえる
function draw(x){const e=$('#notes');if(!st||!e)return;if(x!==undefined)st.x=x;if(!e.querySelector('.runb'))e.innerHTML='<div class="runb" role="status"><strong></strong><small></small></div><button class="btn red runx" data-a="runstop">止める</button>';e.hidden=false;
 const a=st.inf?`自動進行中・${st.k}か月`:`${st.all}か月進行中・${Math.min(st.all,st.k+1)}か月目`,c=st.req?'今月が終わったら止まる':st.why||st.x||'月を進めています',A=e.querySelector('strong'),B=e.querySelector('small');if(A.textContent!==a)A.textContent=a;if(B.textContent!==c)B.textContent=c;X.dock()}
async function go(n){if(st||X.busy()||S().end)return;const J=WU.prefs.on('cf')&&S().jo.some(o=>WU.opNow(o.i));if(J)return X.A.end();X.shut();X.unsel();st={n,all:n,inf:!n,k:0,np:0,why:'',req:0};$('#app').classList.add('run');draw();
 try{while(st){const t=S().t;if(st.k&&WU.prefs.on('cf')&&S().jo.some(o=>WU.opNow(o.i))){const k=st.k;end();X.toast(`共同作戦の月なので止めた・${k}か月進んだ`,1,4000);break}
  await X.step();if(!S()||S().t===t)break;/* 止めるボタンを押せるように、月と月のあいだに必ず画面へ返す */await new Promise(r=>setTimeout(r,120))}}finally{if(st)end();$('#end').disabled=X.busy()}}
/* 選ぶ画面 */
const LEN=[[3,'3か月進行'],[12,'12か月進行'],[0,'自動進行']];
function menu(){const sw=([k,t,d])=>WU.prefs.sw(want(k),'runw',k,t,d),c=WU.steward.get(),P=WU.steward.POL[c.p];
 X.modal(`<h2>続けて進める</h2><div class="rung">${LEN.map(([n,t],i)=>`<button class="btn ${i?'sub':''}" data-a="rungo" data-v="${n}">${t}<small>${n?'判断時に停止':'止めるまで'}</small></button>`).join('')}</div><div class="kv"><span>おまかせの方針</span><b>${P?P.n:'個別に設定'}</b></div><button class="row go1" data-a="runau">${WU.glyph('develop')}<span>国の運営を任せる<small>方針・予算・任せることを選ぶ</small></span><span class="r">開く</span></button>${X.fold('rst',`<span>止める条件<small>${WHY.filter(q=>want(q[0])).length}/${WHY.length}がオン</small></span>`,WHY.map(sw).join('')+'<p class="lab">領土を選ぶ場面と、ゲームの終わりでは、必ず止まる。</p>')}`,[['閉じる',null,'sub stick']])}
const init=x=>{X=x;const shut=()=>{$('#modal').hidden=true};return{run:menu,rungo:v=>{shut();go(Math.max(0,+v||0))},runstop:()=>{if(st){st.req=1;draw()}},runw:(v)=>{X.uiSet({rs:{...X.ui.rs,[v]:want(v)?0:1}});const f=$('#modal details'),o=f&&f.open;menu();if(o)$('#modal details').open=true},runau:()=>{shut();X.A.sec('auto')}}};
WU.run={init,on,halt,stop,want,before,after,say:draw,draw,why,WHY};
})(globalThis);
