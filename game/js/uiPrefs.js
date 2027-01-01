// 画面の設定と、セーブごとの画面の覚え書き。文字の大きさ、情報量、地図に出すもの、指の操作、知らせ方を受け持つ
// ゲームの計算と保存データには触れない。置き場所は、これまでの画面の設定と同じ localStorage の中(ui.pf と ui.sv)
(function(G){'use strict';const WU=G.WU;let X=null;
// 既定値。1=出す・使う 0=出さない・使わない
const DEF={fz:1,den:1,mn:1,mr:1,mt:1,ma:1,mv:1,calm:0,hc:0,lp:1,lpt:450,dt:1,inr:1,ac:1,cf:1,vb:1,ntop:0,ncorps:1,neco:1,ndip:1,nwar:1,ub:50,qv:0};
const own=()=>X&&X.ui.pf||{},get=k=>{const v=own()[k];return v===undefined?DEF[k]:v},on=k=>!!get(k);
const rm=()=>on('calm')||G.matchMedia('(prefers-reduced-motion:reduce)').matches;
// 画面全体に効くものは、body の印にして CSS に任せる
const apply=()=>{const b=document.body.dataset;b.fz=get('fz');b.den=get('den');b.calm=on('calm')?1:0;b.hc=on('hc')?1:0;if(WU.map)WU.map.refresh()};
const set=(k,v)=>{X.uiSet({pf:{...own(),[k]:v}});apply()};
/* セーブごとの覚え書き。お気に入り・履歴・知らせの既読・先月の数字を置く */
const mem=(k,d)=>{const o=X&&X.ui.sv&&X.ui.sv[X.slot()];return o&&o[k]!==undefined?o[k]:d},put=(k,v)=>{const s=X.slot(),a=X.ui.sv||{};X.uiSet({sv:{...a,[s]:{...a[s],[k]:v}}})},forget=()=>{const a={...X.ui.sv};delete a[X.slot()];X.uiSet({sv:a})};
/* 振動。使えない端末では何もしない */
const BUZ={sel:8,hold:14,go:18,warn:[20,60,20]},buzz=k=>{if(!on('vb')||rm()||!G.navigator.vibrate)return;try{G.navigator.vibrate(BUZ[k]||8)}catch{}};
/* 設定画面 */
const SIZE=[['小',0],['標準',1],['大',2]],DEN=[['コンパクト',0],['標準',1],['詳細',2]],HOLD=[['短い',350],['標準',450],['長い',600]];
const pick=(k,t,L)=>`<div class="pfr"><span>${t}</span><div class="seg" role="group" aria-label="${t}">${L.map(([n,v])=>`<button data-a="pf" data-v="${k}" data-x="${v}" class="${get(k)===v?'on':''}" aria-pressed="${get(k)===v}">${n}</button>`).join('')}</div></div>`;
// 入り切りの1行。入っているかは、つまみの位置と言葉の両方で示す
const sw=(q,a,v,t,d,no)=>`<button class="row swr" data-a="${a}" data-v="${v}" aria-pressed="${!!q}" ${no?'disabled':''}><span></span><span>${t}${d?`<small>${d}</small>`:''}</span><span class="r"><i class="sw ${q?'on':''}"></i><small>${q?'オン':'オフ'}</small></span></button>`;
const tog=(k,t,d)=>sw(on(k),'pft',k,t,d);
function setX(){return`<h3>表示</h3>${pick('fz','文字の大きさ',SIZE)}${pick('den','情報量',DEN)}<p class="lab">情報量が「コンパクト」だと行間と補足を詰め、「詳細」だとたたんだ情報を始めから開く。</p>
 ${X.fold('pfm','<span>地図に出すもの<small>国名・地域名・兵力・方面軍・矢印</small></span>',tog('mn','国の名前')+tog('mr','地域の名前')+tog('mt','地域の兵力')+tog('ma','方面軍の名札')+tog('mv','部隊の移動の矢印'))}
 ${X.fold('pfv','<span>見やすさ<small>動きを減らす・はっきり表示</small></span>',tog('calm','動きを減らす','画面と地図の動きを止める')+tog('hc','視認性を高める','文字と枠の線を濃くする'))}
 <h3>操作</h3>${X.fold('pfo','<span>地図の指の操作<small>長押し・ダブルタップ・慣性</small></span>',tog('lp','長押しメニュー','地図を押しつづけると、よく使う操作が出る')+pick('lpt','長押しの時間',HOLD)+tog('dt','ダブルタップで拡大')+tog('inr','地図の慣性','指を離したあと、少しだけ動きつづける')+tog('ac','地図の自動位置調整','選んだ地域が隠れたら、見える所へ動かす'))}
 ${tog('cf','ターン終了の前の確認','今月が約束の共同作戦を、まだ攻めていないとき')}${tog('qv','「かんたん」でも戦いの場面を見る','切ると、攻撃の結果だけを短く知らせる')}${tog('vb','振動','対応した端末だけ')}
 <h3>お知らせ</h3>${tog('ntop','重要なお知らせだけ出す','地図の下の帯を、緊急だけにする')}${X.fold('pfn','<span>お知らせの種類<small>戦争・方面軍・経済・外交</small></span>',tog('nwar','戦争の警告')+tog('ncorps','方面軍の報告')+tog('neco','経済の警告')+tog('ndip','外交の警告'))}`}
function init(x){X=x;apply();return{pf:(k,b)=>{set(k,+b.dataset.x);X.show('set',1)},pft:k=>{set(k,on(k)?0:1);if(k==='vb')buzz('go');X.show('set',1)}}}
WU.prefs={init,get,on,set,rm,mem,put,forget,buzz,setX,sw,DEF};
})(globalThis);
