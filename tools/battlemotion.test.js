// 戦闘の動きの土台(battlemotion.js)のテスト。使い方: node --test tools/battlemotion.test.js
// 戦場に出る兵士や弾の動きは tools/battlemotion.browser.js(ブラウザ)で確かめる
const test=require('node:test'),A=require('node:assert'),fs=require('fs'),path=require('path'),JS=path.join(__dirname,'../game/js/');
require(JS+'battlemotion.js');const{CFG,PART,rng,seedOf,spring,drive,pool,shaker}=globalThis.WU.mo;
test('同じ種の乱数は同じ並びになり、範囲を守る',()=>{const a=rng(5),b=rng(5),c=rng(6),L=Array.from({length:200},()=>a());A.deepEqual(L,Array.from({length:200},()=>b()));A.notDeepEqual(L,Array.from({length:200},()=>c()));for(let i=0;i<500;i++){const v=a(3,7);A.ok(v>=3&&v<7);A.ok([1,2,3].includes(a.pick([1,2,3])))}
 A.equal(seedOf(1,'p',2),seedOf(1,'p',2));A.notEqual(seedOf(1,'p',2),seedOf(1,'p',3));A.notEqual(seedOf(12,3),seedOf(1,23))});
test('ばねは、1歩が長くても暴れずに止まる',()=>{for(const k of[30,170,600])for(const c of[4,13,40])for(const dt of[1/120,1/30,1/5]){const o={x:1,v:0};for(let t=0;t<12;t+=dt){spring(o,k,c,dt,0);A.ok(Math.abs(o.x)<=1.5,`${k} ${c} ${dt} ${o.x}`)}A.ok(Math.abs(o.x)<.05,`${k} ${c} ${dt} 止まらない ${o.x}`)}});
test('加速して走り、行き過ぎずに止まる。コマの細かさが違っても着く時刻はほぼ同じ',()=>{const go=dt=>{let x=0,v=0,t=0,top=0,over=0;while((Math.abs(60-x)>.8||Math.abs(v)>9)&&t<20){const w=v;v=drive(x,v,60,35,105,150,dt);A.ok(Math.abs(v-w)<=150*dt+1e-9,'急に速さが変わる');x+=v*dt;t+=dt;top=Math.max(top,v);over=Math.max(over,x-60)}return{t,top,over}},a=go(1/120),b=go(1/50);A.ok(a.top<=35.001&&a.top>34);A.ok(a.over<1&&b.over<1);A.ok(Math.abs(a.t-b.t)<.08,`${a.t} ${b.t}`)});
test('粒の入れ物は、決めた数を超えず、使い回す',()=>{const p=pool(10),S=new Set();for(let i=0;i<10;i++)S.add(p.add());A.equal(S.size,10);A.equal(p.add(),null);p.drop(0);A.equal(p.n,9);A.ok(S.has(p.add()));p.clear();A.equal(p.n,0);for(let i=0;i<5;i++)p.add(.5);A.equal(p.add(.5),null,'途中までしか使わせない');A.ok(p.add())});
test('画面の揺れは上限があり、0.7秒ほどで必ず止まる',()=>{const s=shaker();s.add(99);A.equal(s.a,CFG.shake.max);let t=0;while(s.a&&t<5){s.step(1/60);t+=1/60;A.ok(Math.hypot(s.x,s.y)<=CFG.shake.max*1.4)}A.ok(t<.7,`${t}`);s.step(.1);A.equal(s.x,0);A.equal(s.y,0);s.add(2);s.add(1);A.equal(s.a,2,'弱い衝撃で上書きしない')});
test('豪華さが下がるほど、粒の上限も減る',()=>{const Q=CFG.Q;for(const k of['p','b','smk','dust','amb'])A.ok(Q.lux[k]>=Q.std[k]&&Q.std[k]>=Q.light[k]&&Q.light[k]>=Q.off[k],k);A.deepEqual(Object.keys(Q),['lux','std','light','off'])});
test('車両の切り分けは、すべての種類と世代にある',()=>{for(const k of['arm','art','at','aa'])for(let g=0;g<3;g++){const p=PART[k+g];A.ok(p,k+g);for(const q of[...p.t,...(p.b?[p.b]:[])])A.ok(q[0]<q[2]&&q[1]<q[3],k+g)}});
test('戦場の動きは、ゲームの乱数にも、決まりのない乱数にも触れない',()=>{for(const f of['battlemotion','battlesea','battlescene']){let s=fs.readFileSync(JS+f+'.js','utf8');if(f==='battlescene')s=s.slice(s.indexOf('WU.battleScene='));// 前半の音の合成だけは、別のくじを使う
  s=s.replace(/^\s*\/\/.*$/gm,'').split('\n');
 A.ok(!s.some(l=>/Math\.random/.test(l)),f+' に Math.random');A.ok(!s.some(l=>/WU\.S\b|WU\.R\b|\.sd\b/.test(l)),f+' がゲームの状態に触れる')}});
