// 政権の方針を、コンピューターの国の判断につなぐ。engine.js は WU.pol の関数を呼ぶだけで、数はここと politicsData.js の POLI.ai にある
// 方針は判断の見込みと予算の配分だけを変える。資金・人口・兵を直接には足さない。元の攻撃性 S.ag は書き換えず、いまの方針 d からそのつど倍率を求めるので、政権が何度代わっても効き目は積み重ならない
// 自国(S.me)と、政治の記録がない国は、どの倍率も1になる(自国に内政を任せたときも同じ)
(function(G){'use strict';const WU=G.WU=G.WU||{},{POLI,PK,EL}=WU,Q=POLI.ai,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),IX=Object.fromEntries(PK.map((k,i)=>[k,i]));
// 方針の項目 k の強さ(-100〜100)。戦争中に生まれた政権が講和を探っているあいだは、講和に足す
const val=(n,k)=>{const s=WU.S;if(n===s.me||!s.po)return 0;const c=s.po.c[n];if(!c)return 0;return k==='pea'&&c.wp?Math.min(100,c.d[IX.pea]+POLI.seek[0]):c.d[IX[k]]};
const lerp=(v,[lo,hi])=>v<0?1+(lo-1)*-v/100:1+(hi-1)*v/100,mul=(n,k,r)=>lerp(val(n,k),r);
const home=n=>WU.surrenderParts(n).lost>.05||WU.invaded(n); // 国土を攻められている国は、平和主義でも全力で守る
const F={
 // 戦争を始める見込み。赤字のときは、財政と経済を重んじる政権ほど控える
 war:n=>{let k=mul(n,'exp',Q.war);const f=Math.max(val(n,'fis'),val(n,'eco'));if(f>20&&WU.income(n).net<0)k*=1+(POLI.deficit-1)*f/100;return k},
 // 攻める相手を選ぶときの、国力の比の下限。対外拡張の政権は、弱い国ならもう少し際どくても攻める
 odds:n=>mul(n,'exp',Q.odds),
 // 陸でつながらない相手への宣戦
 far:n=>mul(n,'sea',Q.sea),
 // 講和を持ちかける見込み。勝っている拡張派は粘る。国土を攻められていて負けていない国は、無理に急がない
 peace:(n,e)=>{const x=val(n,'exp');let k=mul(n,'pea',Q.peace);if(e&&x>0&&WU.warEdge(n,e,n)>WU.warEdge(e,n,n))k*=1+(Q.hold-1)*x/100;return k},
 yes:(n)=>val(n,'pea')*.1, // 講和の申し出への応じやすさ(%)
 dip:n=>mul(n,'dip',Q.dip),
 allyAt:n=>50-val(n,'ali')*.08, // 同盟を申し込む友好度
 // 協定と同盟の申し出を受ける見込みに足す点。相手が政治の動く国なら、考えの近さも少し効く。考えの違いは宣戦の理由にはしない
 pact:(a,b,ty)=>{const s=WU.S;if(!s.po||!s.po.c[b]||b===s.me)return 0;let v=val(b,ty==='ally'?'ali':'dip')*.06;const A=s.po.c[a],B=s.po.c[b];if(A&&a!==s.me)v+=(EL.near(A.d,B.d)-.5)*2*POLI.kin;return v},
 greed:n=>mul(n,'exp',Q.greed), // 講和で求める条件の大きさ
 save:n=>Math.min(1.1,mul(n,'fis',Q.save)),
 dev:(n,k)=>k==='home'?mul(n,'pop',Q.home):mul(n,'eco',Q.dev),
 draft:n=>{const v=(val(n,'con')+val(n,'mil'))/2,k=lerp(v,Q.draft);return k<1&&home(n)?1:k},
 // 徴兵制度の上限。w:0 平時 1 戦時。null は今までどおり
 law:(n,w)=>{const v=val(n,'con');return w?v<=-35&&!home(n)?2:null:v<=-30?1:v>=40?2:null},
 natal:n=>Math.max(0,val(n,'pop'))/100,
 forts:n=>val(n,'def')>=35?.22*val(n,'def')/100:0,
 labs:n=>val(n,'tec')>=35?.2*val(n,'tec')/100:0,
 guard:n=>mul(n,'def',Q.guard),
 study:n=>mul(n,'tec',Q.study),
 sea:n=>mul(n,'sea',Q.sea),
 atk:n=>{const v=val(n,'exp');return v>=0?Q.atk[1]*v/100:-Q.atk[0]*v/100},
 // 平和なときに建てるもの。もとの5つに、方針で強く望むものを足した中から選ぶ
 build:n=>{const L=['fac','fac','lab','brk','hosp'],p=(k,...a)=>{if(val(n,k)>=35)L.push(...a)};p('eco','fac','fac');p('tec','lab','lab','lab');p('mil','brk','brk');p('pop','hosp','hosp');p('def','def','def','def');return L},
 // 平和で赤字のとき、財政を重んじる政権が減らす兵の割合
 trim:n=>{const v=val(n,'fis');return v>=40?.05*v/100:0},
 // 資金援助。友好的で、自国より経済力の小さい、戦っていない国へ
 aid:(n)=>{const s=WU.S,v=val(n,'aid'),x=s.N[n];if(v<POLI.aid[0]||WU.enemies(n).length||WU.pol.rnd()>POLI.aid[1]*v/100||WU.income(n).net<=0)return null;const L=WU.pol.near0(n).concat(WU.allies(n)).filter(o=>o!==n&&s.N[o].al&&!WU.war(n,o)&&WU.rel(n,o)>=0&&s.N[o].v<x.v*.7);if(!L.length)return null;const b=L.sort((p,q)=>s.N[p].mo/(s.N[p].v+.1)-s.N[q].mo/(s.N[q].v+.1)||(p<q?-1:1))[0],c=Math.floor(Math.min(x.mo*POLI.aid[2],WU.aidBase(b)));return c>=200?[b,c]:null}};
/* ---- 画面に出す言葉 ---- */
// いまの方針を短い文に。強い項目を2つまで
const SAY={eco:'経済成長',mil:'軍備の拡張',exp:'対外拡張',def:'国防の強化',dip:'外交協調',ali:'同盟づくり',pea:'講和と平和',pop:'人口の増加',tec:'技術開発',fis:'財政の立て直し',sea:'海外進出',aid:'他国の援助'};
const slogan=(n,v=WU.S.po.c[n].e)=>{const L=Object.keys(SAY).map(k=>[k,v[IX[k]]]).sort((a,b)=>b[1]-a[1]).filter(x=>x[1]>=25).slice(0,2);return L.length?L.map(x=>SAY[x[0]]).join('と')+'を重視':v[IX.exp]<=-30?'対外拡張を控える路線':'現状を保つ中道路線'};
// 画面の6本の棒。0〜100で、50がこれまでどおり
const BARS=[['経済開発',['eco']],['軍事拡張',['mil','exp']],['国防強化',['def']],['外交協調',['dip','ali']],['人口増加',['pop']],['技術開発',['tec']]];
const bars=v=>BARS.map(([n,L])=>[n,Math.round(50+L.reduce((a,k)=>a+v[IX[k]],0)/L.length/2)]);
// 前の政権と比べて大きく変わった項目。[名前, 差]
const shifts=(a,b)=>PK.map((k,i)=>[WU.PN[i],b[i]-a[i]]).filter(x=>Math.abs(x[1])>=25).sort((p,q)=>Math.abs(q[1])-Math.abs(p[1])).slice(0,4);
Object.assign(WU.pol,{val,ai:F,slogan,bars,shifts,IX});
})(globalThis);
