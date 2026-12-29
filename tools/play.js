// 長いターンの自動進行:node tools/play.js 国 ターン数 種 [auto]
require('../game/js/map.js');require('../game/js/data.js');require('../game/js/generals.js');require('../game/js/passives.js');require('../game/js/demodata.js');require('../game/js/demography.js');require('../game/js/engine.js');require('../game/js/politicsData.js');require('../game/js/partiesData.js');require('../game/js/partyNames.js');require('../game/js/election.js');require('../game/js/politics.js');require('../game/js/politicsAI.js');
const W=WU,[,,me='JPN',T='60',seed='1',auto]=process.argv;W.newGame(me,1,+seed);let mx=0;
for(let t=0;t<+T&&!W.S.end;t++){if(auto&&W.S.N[me].al){W.S.auto={econ:true,move:true,res:true};W.S.of.length=0;W.aiAttack(me,20);
 if(t%5===0&&W.enemies(me).length+W.preps(me).length<2){const c=[...new Set(W.regs(me).flatMap(W.nb).map(i=>W.S.R[i].o))].filter(o=>!W.can('war',me,o)).sort((a,b)=>W.S.N[a].pw-W.S.N[b].pw)[0];if(c)W.act('war',me,c)}}
 const a=performance.now();W.endTurn();mx=Math.max(mx,performance.now()-a)}
const S=W.S;console.log(S.log.filter(l=>/ドイツ|イギリス|ソビエト|日本|アメリカ/.test(l.x)&&/降伏|滅亡|宣戦|講和|復活|独立/.test(l.x)).map(l=>l.t+l.x).slice(0,30).join(' / '));console.log(`== ${me} 種${seed} ${W.year()}年${W.month()}月 緊張${S.ten|0} 結果${S.end} 最長${mx|0}ms 残り${W.alive().length}`);
console.log(W.alive().sort((a,b)=>S.N[b].v-S.N[a].v).slice(0,9).map(n=>`${W.nm(n)}:経済${S.N[n].v} 兵${(W.regs(n).reduce((a,i)=>a+S.R[i].m,0)/1000)|0}千 金${S.N[n].mo|0} 技${Object.values(S.N[n].rs).join('')} 疲${S.N[n].we|0}`).join('\n'));
if(process.argv[6]||!auto)console.log(S.log.filter(l=>/降伏|滅亡|宣戦|講和|復活/.test(l.x)).map(l=>l.t+l.x).slice(-25).join(' / '));
