// 戦闘の舞台の「動き」の土台。重さ・速さ・粒の数などの調整値(CFG)と、ばね・乱数・粒の入れ物・揺れの計算をまとめる
// 絵は持たない。battlescene.js(陸)と battlesea.js(海)が使う。長さの単位は戦場の長さ(1が2点)、時間は秒
(function(G){'use strict';const WU=G.WU=G.WU||{};
const CFG={
 step:1/50, // 1回に進める時間の上限。コマが粗い端末や早送りでは、この長さに分けて進める
 grav:190,
 /* 兵士 v:走る速さ acc・brake:加速と減速 stride:足の絵1枚で進む長さ(大きいほど足の回転が遅い。絵の歩幅から測った) near:立つ間隔
    squad:1つの班の人数 hold:その場で撃ち合う長さ lag:班の中の動き出しのずれ aim:構えてから撃つまで duck:伏せる長さ kick:撃ったときに下がる長さ */
 man:{v:[29,41],acc:105,brake:150,stride:3.7,near:15,squad:5,hold:[1.3,3.4],lag:.55,aim:[.16,.4],duck:[.45,1.1],kick:1.1,rest:[.55,2.1]},
 /* 車両 v:速さ acc・brake m:重いほど、傾きも揺れも小さい roll:撃ったときに車体ごと下がる速さ rock:撃ったときにのけぞる強さ rec:砲身が下がる長さ cool:撃つ間合い aim:ねらいを定める長さ trk:わだちの種類 */
 veh:{
  arm:{v:21,acc:12,brake:19,m:1,roll:5,rock:.62,rec:4.5,cool:[1.9,3.3],aim:.4,shell:430},
  art:{v:11,acc:7,brake:12,m:1.15,roll:9,rock:.8,rec:5.5,cool:[2,3.4],aim:.5,shell:0},
  at:{v:14,acc:10,brake:18,m:.75,roll:9,rock:.7,rec:4,cool:[1.8,3.1],aim:.35,shell:470},
  aa:{v:13,acc:9,brake:15,m:.9,roll:1.5,rock:.16,rec:2,cool:[.9,1.6],aim:.2,shell:470}},
 /* 航空機 v:速さ dive:攻撃のときに下げる高さ */
 air:{ftr:{v:175,dive:26,n:1},bmb:{v:112,dive:12,n:5}},
 /* 船 v:巡航と大きく動くときの速さ acc:効き方(小さいほど重い) roll:波で傾く量 kick:撃ったときの傾き */
 sea:{dd:{v:27,acc:.95,roll:.013,kick:.05},ff:{v:30,acc:1.2,roll:.018,kick:.065},tr:{v:22,acc:.85,roll:.02,kick:.02},cg:{v:19,acc:.6,roll:.011,kick:.015}},
 bullet:300,
 // 爆発の大きさごとの値(0小 1中 2大) life:炎の長さ dirt:土くれ ring:地をはう土煙 smoke:立ちのぼる煙 hit:よろめく範囲
 boom:{life:[.5,.78,1.02],dirt:[9,18,28],ring:[2,6,10],smoke:[1,4,7],hit:[15,24,34],shake:[.5,1.6,3.2],scar:[3,5,8]},
 shake:{decay:6.5,max:7},
 // 大きな撃破のとき、一瞬だけ時間を遅くする。len:長さ rate:速さ gap:次までの間
 stop:{len:.07,rate:.12,gap:1.3},
 /* 豪華さごとの量。p:煙と炎の上限 b:破片の上限 smk・dust:煙と土煙の多さ amb:漂う塵 trail:破片が煙を引くか mark:わだちを残すか */
 Q:{lux:{p:320,b:300,smk:1.3,dust:1,amb:30,trail:1,mark:1},std:{p:230,b:210,smk:1,dust:.75,amb:18,trail:1,mark:1},light:{p:90,b:70,smk:.42,dust:.25,amb:0,trail:0,mark:1},off:{p:70,b:50,smk:.35,dust:.15,amb:0,trail:0,mark:0}}};
/* 車両の絵を、車体・砲塔・砲身に切り分ける範囲(点。[左,上,右,下])。砲身は砲塔の後ろへ、砲塔は車体の上へ重ねる
   t:砲塔(いくつかの四角) b:砲身 tr:履帯の帯の高さ(点)。車輪の車両は0 */
const PART={
 arm0:{t:[[33,0,119,26]],b:[86,12,119,20],tr:4},arm1:{t:[[0,0,136,30]],b:[88,19,136,29],tr:4},arm2:{t:[[0,0,131,31]],b:[86,17,131,27],tr:4},
 art0:{t:[],b:[58,0,104,18],tr:0},art1:{t:[[0,0,129,33],[0,33,71,37]],b:[74,3,129,26],tr:4},art2:{t:[[0,0,128,33]],b:[74,5,128,26],tr:4},
 at0:{t:[],b:[67,6,102,14],tr:0},at1:{t:[[8,0,50,20]],tr:0},at2:{t:[[11,0,60,24]],tr:4},
 aa0:{t:[],b:[52,0,77,16],tr:0},aa1:{t:[[13,0,78,31]],tr:0},aa2:{t:[[38,3,78,23]],tr:4}};

// 演出だけの乱数。同じ種なら同じ動きになる。ゲームの乱数には触れない
const rng=s=>{s|=0;const r=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},f=(a=1,b)=>b===undefined?r()*a:a+r()*(b-a);f.pick=l=>l[r()*l.length|0];f.of=p=>f(p[0],p[1]);return f};
// 文字や数の並びから、乱数の種を作る
const seedOf=(...a)=>{let h=2166136261;for(const c of a.join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);return h|0};
// ばね。k:硬さ c:止まりやすさ。1歩が長くても暴れない解き方をする
const spring=(o,k,c,dt,to=0)=>{o.v=(o.v-k*(o.x-to)*dt)/(1+c*dt+k*dt*dt);o.x+=o.v*dt};
// 目標 tx で止まるように、加速と減速を決めた次の速さを返す
const drive=(x,v,tx,max,acc,brake,dt)=>{const d=tx-x,w=Math.sign(d)*Math.min(max,Math.sqrt(2*brake*Math.abs(d))),a=(Math.abs(w)<Math.abs(v)||w*v<0?brake:acc)*dt;return v+Math.max(-a,Math.min(a,w-v))};
// 粒の入れ物。はじめに決めた数だけ作り、使い回す。いっぱいなら null
const pool=n=>{const L=Array.from({length:n},()=>({})),P={n:0,max:n,seq:0,L,add(part=1){if(P.n>=n*part)return null;const o=L[P.n++];o.no=++P.seq;return o},drop(i){const o=L[i];L[i]=L[--P.n];L[P.n]=o},clear(){P.n=0}};return P};
// 画面の揺れ。衝撃の強さから始まり、すぐに弱まる。向きは2つの波で決め、コマごとの乱数は使わない
const shaker=()=>{const S={a:0,t:0,x:0,y:0,add(n){if(n>S.a){S.a=Math.min(CFG.shake.max,n);S.t=0}},step(dt){S.t+=dt;S.a*=Math.exp(-CFG.shake.decay*dt);if(S.a<.25)S.a=0;S.x=S.a*(Math.sin(S.t*58+1.2)*.62+Math.sin(S.t*97)*.38);S.y=S.a*(Math.cos(S.t*67)*.6+Math.sin(S.t*113+2)*.25)}};return S};
WU.mo={CFG,PART,rng,seedOf,spring,drive,pool,shaker};
})(globalThis);
