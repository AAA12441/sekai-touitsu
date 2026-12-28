// いまの自国の状況から、流す曲の場面と、重ねる太鼓や金管の強さを決める。読むだけで、ゲームの状態もくじも変えない
// s:場面(peace 平時 / tense 緊張 / prep 開戦準備 / war 戦時 / ruin 世界大戦・存亡の危機 / eve 統一目前) h:強さ0〜1
(function(G){'use strict';const WU=G.WU;
WU.mood=was=>{const S=WU.S,me=S.me,x=S.N[me],foes=WU.enemies(me),own=n=>n===me||S.N[n].vs===me;
 if(foes.length){let home=0,lost=0,mine=0,held=0;S.R.forEach((r,i)=>{if(own(r.o))held++;if(r.o===me)mine++;if(WU.M[i].g===me){home++;if(WU.war(r.o,me))lost++}});
  // 味方の分も数えた、こちら側の強さの割合。敵の強さは、画面に出るのと同じ推定を使う
  const us=[me,...WU.alive().filter(n=>n!==me&&WU.friend(n,me)&&foes.some(e=>WU.war(n,e)))].reduce((a,n)=>a+WU.est(me,n),0),them=foes.reduce((a,n)=>a+WU.est(me,n),0),p=us/(us+them||1),cap=x.cap<0||S.R[x.cap].o!==me;
  const dire=lost>=home/3&&lost>0||cap&&lost>0||mine<=2&&home>=6||p<.22&&lost>0,ww=!!S.ww&&[S.ww.a,S.ww.b].some(q=>q.L.includes(me));
  if(ww||dire)return{s:'ruin',h:ww?dire?1:.7:.3};
  if(held>=S.R.length*(was==='eve'?.72:.78))return{s:'eve',h:0};
  // 押されているほど、重ねる層を強くする。はるかに弱い相手との戦いでは、ほとんど重ねない
  return{s:'war',h:p>.92?.1:p>.75?.35:p>.5?.6:p>.3?.8:1}}
 // 開戦まで近いほど強くする
 const left=[...WU.preps(me).map(n=>WU.prepOf(me,n).left),...(S.co&&!S.co.w&&S.co.d&&(S.co.h===me||S.co.m.includes(me))?[S.co.d-S.t]:[])];
 if(left.length)return{s:'prep',h:[1,.85,.55,.25][Math.max(0,Math.min(3,Math.min(...left)))]};
 // 国境に軍を集められた、包囲網を結ばれた、世界大戦が起きている、世界緊張度が高い。行き来しないよう、戻る境目は低くする
 if(WU.alarms().some(w=>w.at.length)||S.co&&S.co.st&&S.co.h===me||S.ww||S.ten>=(was==='tense'?45:60))return{s:'tense',h:0};
 return{s:'peace',h:0}};
})(globalThis);
