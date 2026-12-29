// 簡単な自動プレイヤーで統一まで到達できるか:node tools/win.js 国 種 難易度
require('../game/js/map.js');require('../game/js/data.js');require('../game/js/generals.js');require('../game/js/passives.js');require('../game/js/demodata.js');require('../game/js/demography.js');require('../game/js/engine.js');require('../game/js/politicsData.js');require('../game/js/partiesData.js');require('../game/js/partyNames.js');require('../game/js/election.js');require('../game/js/politics.js');require('../game/js/politicsAI.js');const W=WU,[,,me,seed,dif]=process.argv;W.newGame(me,+dif,+seed);const t0=Date.now();let pk=0;
while(!W.S.end&&W.S.t<400&&Date.now()-t0<50000){const S=W.S,x=S.N[me];S.auto={econ:true,move:true,res:true};while(S.of.length)W.answer(0,S.of[0].ty!=='join');
 for(let l=4;l>=0;l--)if(S.ten>=W.lawReq(me,l)&&l<=(W.enemies(me).length?3:2)){W.setLaw(me,l);break}
 for(let k=0;k<4;k++)W.aiAttack(me,30);
 for(const n of W.alive()){if(n===me)continue;if(!W.can('annex',me,n)&&W.chance('annex',me,n)>20)W.act('annex',me,n);else if(!W.can('vassal',me,n)&&W.chance('vassal',me,n)>=30)W.act('vassal',me,n);else if(S.N[n].vs===me&&W.rel(me,n)<20)W.act('good',me,n)}
 for(const e of W.enemies(me))if(W.enemies(me).length>2&&W.chance('peace',me,e)>30)W.act('peace',me,e);
 if(!W.enemies(me).length&&!W.preps(me).length&&x.we<30){const c=[...new Set(W.regs(me).flatMap(W.nb).map(i=>S.R[i].o))].filter(o=>!W.can('war',me,o)).map(o=>[o,S.N[o].pw+W.allies(o).reduce((a,b)=>a+S.N[b].pw*.5,0)]).sort((a,b)=>a[1]-b[1])[0];if(c&&c[1]<x.pw*.75)W.act('war',me,c[0]);else if(!c){const al=W.allies(me)[0];if(al)W.act('brk',me,al)}}
 W.endTurn();pk=Math.max(pk,W.regs(me).length)}
console.log(me,'種',seed,'難',dif,'結果',W.S.end,'月数',W.S.t,'最大領土',pk,'残り',W.alive().length,(Date.now()-t0)+'ms',W.alive().filter(n=>n!==me).slice(0,8).map(n=>W.nm(n)+W.S.N[n].v).join(' '));
