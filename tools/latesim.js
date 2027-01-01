// 終盤の釣り合いの測定。本物のエンジンで月を進め、統合・降伏勧告・自主併合・自動侵攻・月の処理時間を数える
// 使い方: node tools/latesim.js 国=USA 種=1 月=120 [シェア=0.5] [大国=CHN] [残り=10] [手=攻|待] [勧告=0] [併合=0] [大戦=1]
//  シェア:始めに、自国(大国を書けばその国)が近い国を統合して、世界国力シェアをここまで上げる(人工の条件)。書かなければ、ふつうの始まり
//  残り:始めに、存在する国の数をここまで減らす(人工の条件)  手:攻=弱い国へ宣戦して自動侵攻する簡単な遊び方 待=何もしない
//  大戦:始めに、2つの陣営(ロシア側と、フランス・ドイツ側)を作り、全員を交戦させる(人工の条件)
const J=require('path').join(__dirname,'../game/js/');for(const f of'map data generals passives demodata demography engine politicsData partiesData partyNames election politics politicsAI steward lateData nations invade worldStats'.split(' '))require(J+f+'.js');
const W=globalThis.WU,I=W.invade,X=W.nations,Q=W.steward,S=()=>W.S,o=Object.fromEntries(process.argv.slice(2).map(x=>x.split('='))),me=o.国||'USA',big=o.大国||me,T=+(o.月||120),sh=+(o.シェア||0),act=(o.手||'攻')==='攻';
W.newGame(me,1,+(o.種||1));const D=c=>W.dist(S().N[c].cap,S().N[big].cap),near=()=>W.alive().filter(n=>n!==big&&n!==me).sort((a,b)=>D(a)-D(b));
for(const n of near()){if(!sh||X.share(big)>=sh)break;W.unite(big,[n],{join:1})}
if(o.残り){const k=+o.残り,P=W.alive().sort((a,b)=>W.pwr(b)-W.pwr(a)),keep=new Set([me,big,...P.slice(0,k-1)]);for(const n of W.alive().filter(n=>!keep.has(n)))W.unite(big===me?P.find(x=>x!==me):big,[n],{join:1})}delete S().uh;
if(o.大戦){const ok=L=>L.split(' ').filter(n=>S().N[n].al&&n!==me),F=ok('FRA GER UK ITA ESP POL NED BEL CAN JPN KOR AUS SWE NOR ROM CZE'),R=ok('RUS CHN BLR KAZ ARM IRN PRK UZB KGZ TJK MON SRB SYR');S().bl=[{id:1,n:'西側陣営',h:F[0],m:F,t:0},{id:2,n:'東側陣営',h:R[0],m:R,t:0}];for(const a of R)for(const b of F)W.declare(a,b);S().bw['1|2']=0;W.recall()}
if(act){Q.policy('exp');Q.put({atk:0,keep:0})}
const z={勧告:[0,0],申出:0,併合:0,国月:0,攻撃:0,勝:0,負:0,占領:0,停滞:0,状態:{},時:[],誤り:0,統合:[],流れ:[]},err=console.error;console.error=(...a)=>{z.誤り++;err(...a)};
const clear=()=>{const s=S();for(const q of s.dq.slice()){W.draftRun(q);W.draftEnd(q)}for(const q of['ev','nw','wd','dv','dq','of'])s[q].length=0};let t;
for(t=0;t<T&&!S().end;t++){const s=S();clear();if(act){for(const e of W.enemies(me)){if(I.start(e));if(o.勧告!=='0'&&W.war(e,me)&&!X.callNo(e)&&X.callP(e).p>=25&&(g=>g[0]*2>=g[1])(W.draftGuess(e,me))){z.勧告[X.call(e).ok?0:1]++;clear()}}
  const n=W.enemies(me).length+W.preps(me).length,v=X.share(me),lim=v>=.5?3:v>=.3?2:1;if(n<lim&&t>2&&s.N[me].we<45){const c=L=>L.filter(c=>c!==me&&s.N[c].al&&!s.N[c].vs&&!W.friend(c,me)&&!W.can('war',me,c)).sort((a,b)=>W.est(me,a)-W.est(me,b)),q=c([...W.borders(me).keys()])[0]||c(W.alive())[0];if(q&&W.est(me,q)*1.6<W.est(me,me))W.act('war',me,q)}}
 const A=X.offers().map(x=>x.f);if(A.length){z.申出+=A.length;if(o.併合==='0')X.refuse(A);else z.併合+=X.accept(A).ok.length}if(s.end)break;clear();
 const a=process.hrtime.bigint(),u=(s.uh||[]).filter(h=>h.k==='union').length;W.endTurn();z.時.push(Number(process.hrtime.bigint()-a)/1e6);const U=(s.uh||[]).filter(h=>h.k==='union');if(U.length>u){const h=U.at(-1),f=X.facts(h.a);z.統合.push(`${h.t}月目 ${h.n}(${h.was.join('+')}) 国力${f.sh}%・${f.rk}位`)}
 for(const n of I.list()){const x=I.of(n);z.国月++;z.状態[I.ST[x.st][0]]=(z.状態[I.ST[x.st][0]]||0)+1;if(!x.m.a)z.停滞++;z.攻撃+=x.m.a;z.勝+=x.m.w;z.負+=x.m.l;z.占領+=x.m.c}
 if(s.t%24===0){const L=X.leader();z.流れ.push(`${s.t}月目 自国${(X.share(me)*100).toFixed(0)}%・首位${W.nm(L.n)}${(L.s*100).toFixed(0)}%・${W.alive().length}か国・交戦${W.enemies(me).length}・疲労${Math.round(s.N[me].we)}${s.ww?'・大戦中':''}`)}}
const m=z.時.sort((a,b)=>a-b),L=X.leader();console.log(`■ ${process.argv.slice(2).join(' ')} ${sh||o.残り||o.大戦?'(人工の条件)':'(自然)'}\n ${t}か月・結果 ${S().end||'続く'}・自国${(X.share(me)*100).toFixed(0)}%・首位 ${W.nm(L.n)} ${(L.s*100).toFixed(0)}%・${W.alive().length}か国\n 統合 ${z.統合.length}回 ${z.統合.join(' / ')}\n 降伏勧告 受諾${z.勧告[0]} 拒否${z.勧告[1]}・併合の申し出${z.申出} 受諾${z.併合}\n 自動侵攻 攻撃${z.攻撃}(${z.勝}勝${z.負}敗) 占領${z.占領}・攻撃のない国×月 ${z.停滞}/${z.国月} ${JSON.stringify(z.状態)}\n 月の処理 中央${m[m.length>>1]|0} 平均${m.reduce((a,b)=>a+b,0)/m.length|0} 最大${m.at(-1)|0}ミリ秒・保存${JSON.stringify(S()).length>>10}KB・誤り${z.誤り}\n ${z.流れ.join('\n ')}`);
