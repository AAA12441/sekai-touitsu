// 変更前と変更後を、同じ種どうしで比べて表(Markdown)にする
// node tools/landsim/report.js <変更前の出力のフォルダ> <変更後の出力のフォルダ>…
const fs=require('fs'),path=require('path'),[,,...D]=process.argv;
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:NaN,med=a=>{const s=a.slice().sort((x,y)=>x-y),k=s.length>>1;return s.length%2?s[k]:(s[k-1]+s[k])/2},sd=a=>{const m=mean(a);return Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/(a.length-1||1))};
// 1回分の記録から、すべての数字を出す。戦争は宣戦の数で数え、同盟国の参戦は数えない
// spells:国ごとの、戦争に入ってから、すべての戦争が終わるまで。領土の動きは、その始まりと終わりの差で数える(戦争中に取り返した分は動きに入らない)
function stats(r){const o={},W=r.wars,end=W.filter(w=>w[3]!==null),yr=r.T/12,s=(k,v)=>{o[k]=v};
 s('① 新しい戦争(年あたり)',W.length/yr);for(const[a,b]of[[0,10],[10,20],[20,30],[30,50]])s(`　うち${a}〜${b}年目(年あたり)`,W.filter(w=>w[2]>=a*12&&w[2]<b*12).length/(b-a));
 s('② 戦争の合計',W.length);s('③ 同時に起きている戦争',mean(r.conc));s('④ 戦争の長さ(か月)',mean(end.map(w=>w[3]-w[2])));
 const S=r.spells,L=S.filter(x=>x[4]>0),lost=L.reduce((a,x)=>a+x[4],0);s('⑤ 1つの戦争で動く領土(地域)',lost/end.length);
 for(const[a,b]of[[0,10],[10,20],[20,30],[30,50]]){const e=end.filter(w=>w[3]>=a*12&&w[3]<b*12).length;o[`　うち${a}〜${b}年目`]=e?L.filter(x=>x[2]>=a*12&&x[2]<b*12).reduce((p,x)=>p+x[4],0)/e:NaN}
 s('⑥ 敗戦国が1回に失う領土(%)',mean(L.map(x=>x[4]/x[3]*100)));s('⑦ 領土の50%以上を失った敗戦(回)',L.filter(x=>x[4]/x[3]>=.5).length);s('　敗戦のうちの割合(%)',L.filter(x=>x[4]/x[3]>=.5).length/L.length*100);
 const H=S.filter(x=>x[7]&&x[8]>0),Hh=H.filter(x=>x[8]/x[7]>=.5).length;s('⑦の2 初期領土の50%以上を失った敗戦(回)',Hh);for(const[a,b]of[[0,10],[10,20],[20,30],[30,50]])s(`　初期領土の50%以上、${a}〜${b}年目(回)`,H.filter(x=>x[8]/x[7]>=.5&&x[2]>=a*12&&(x[2]<b*12||b===50)).length);s('　初期領土を失った敗戦のうちの割合(%)',Hh/H.length*100);s('　1つの戦争あたり(回)',Hh/end.length);
 s('⑧ 滅亡・降伏で消えた国(のべ)',r.deaths.length);s('　うち最初の10年',r.deaths.filter(x=>x[1]<=120).length);
 for(const p of r.snaps){const y=p.t/12+'年後',g=(k,v)=>s(`${k} ${y}`,v);g('⑨ 残っている国',p.alive);g('⑩ 最大の国の地域',p.max);g('　世界の領土に占める割合(%)',p.share*100);g('⑪ 飛び地の地域',p.ex);g('　もと他国の領土のうちの割合(%)',p.lk?p.ex/p.lk*100:0);g('⑫ 赤字の国(%)',p.def*100);g('⑬ 1国あたりの兵(万人)',p.men/1e4);g('　兵の中央値(万人)',p.menM/1e4);g('　世界の兵の合計(万人)',p.menT/1e4);g('　人口に対する兵(%)',p.menR);g('　世界の毎月の収入',p.inc);g('　1国あたりの毎月の領土維持費',p.terr)}
 s('⑭ 大国(経済力20位まで)の宣戦',W.filter(w=>r.cls[w[0]]==='big').length);s('　中位(80位まで)の宣戦',W.filter(w=>r.cls[w[0]]==='mid').length);s('　小国の宣戦',W.filter(w=>r.cls[w[0]]==='small').length);s('　島国の宣戦',W.filter(w=>r.isl[w[0]]).length);
 return o}
const read=d=>{const o={};for(const f of fs.readdirSync(d))if(f.endsWith('.json'))o[+f.slice(0,-5)]=stats(JSON.parse(fs.readFileSync(path.join(d,f))));return o};
const A=read(D[0]),f=x=>Number.isNaN(x)?'—':Math.abs(x)>=100?x.toFixed(0):Math.abs(x)>=10?x.toFixed(1):x.toFixed(2);
for(const d of D.slice(1)){const B=read(d),I=Object.keys(A).filter(i=>B[i]);console.log(`\n### ${path.basename(D[0])} と ${path.basename(d)}(同じ種で${I.length}回ずつ)\n\n| 項目 | 前:平均(中央値、標準偏差) | 後:平均(中央値、標準偏差) | 変化 | 変化の95%の幅 |\n|---|---|---|---|---|`);
 for(const k in A[I[0]]){const P=I.map(i=>[A[i][k],B[i][k]]).filter(x=>!x.some(Number.isNaN)),a=P.map(x=>x[0]),b=P.map(x=>x[1]),m=mean(a),n=mean(b),e=1.96*sd(P.map(x=>x[1]-x[0]))/Math.sqrt(P.length),q=x=>`${x>=0?'+':'−'}${Math.abs(x).toFixed(0)}%`;
  console.log(`| ${k} | ${f(m)}(${f(med(a))}、${f(sd(a))}) | ${f(n)}(${f(med(b))}、${f(sd(b))}) | ${m?q((n/m-1)*100):'—'} | ${m?q((n-e-m)/m*100)+'〜'+q((n+e-m)/m*100):'—'} |`)}}
