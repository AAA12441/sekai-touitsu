// BGMと効果音を鳴らす。波形は synth.js を別スレッドで動かして作り、できたものから使う
(function(G){'use strict';const WU=G.WU,{all,sfx,jin}=WU.score,KEY='sekai2027snd',doc=G.document;
// 場面ごとの曲。複数あるときは、2回くり返すごとに次の曲へ移る
const SCENE={title:['title'],peace:['peace1','peace2'],war:['war1','war2'],battle:['battle']},KEEP=3;
const INIT={b:10,s:25},vol={...INIT};try{Object.assign(vol,JSON.parse(G.localStorage.getItem(KEY)))}catch{}
for(const k of['b','s'])if(!(vol[k]>=0&&vol[k]<=100))vol[k]=INIT[k];
const gain=v=>Math.pow(v/100,1.5);let ac=null,bus=null,count=0;

/* ---- 音を作る ---- 作った順にためておき、長い曲は最近使った3つだけ残す */
const made=new Map(),wait=new Map(),queue=[];let work=null,busy=null;
const SR=32000,store=(k,l,r)=>{const b=new AudioBuffer({length:l.length,numberOfChannels:2,sampleRate:SR});b.copyToChannel(l,0);b.copyToChannel(r,1);made.set(k,b);const loops=[...made.keys()].filter(x=>all[x].loop&&!(cur&&cur.k===x));while(loops.length>KEEP-1)made.delete(loops.shift())};
function finish(k,l,r){busy=null;try{store(k,l,r)}catch{}const w=wait.get(k)||[];wait.delete(k);const b=made.get(k);for(const f of w)f(b);step()}
function local(k){setTimeout(()=>{const y=local.y=local.y||WU.synth();finish(k,...y.render(all[k]))},30)}
function step(){if(busy||!queue.length)return;const k=busy=queue.shift();if(made.has(k))return finish2(k);if(work===null)try{work=new Worker(URL.createObjectURL(new Blob([`const y=(${WU.synth})();onmessage=e=>{const[l,r]=y.render(e.data.q);postMessage({k:e.data.k,l,r},[l.buffer,r.buffer])}`],{type:'text/javascript'})));work.onmessage=e=>finish(e.data.k,e.data.l,e.data.r);work.onerror=e=>{e.preventDefault&&e.preventDefault();work=false;if(busy)local(busy)}}catch{work=false}
 work?work.postMessage({k,q:all[k]}):local(k)}
const finish2=k=>{busy=null;const w=wait.get(k)||[];wait.delete(k);for(const f of w)f(made.get(k));step()};
// f があれば、できたときに渡す。first なら列の先頭に入れる
function want(k,f,first){const b=made.get(k);if(b){if(all[k].loop){made.delete(k);made.set(k,b)}return f&&f(b)}if(f)wait.set(k,[...(wait.get(k)||[]),f]);if(busy!==k){const i=queue.indexOf(k);if(i<0)first?queue.unshift(k):queue.push(k);else if(first){queue.splice(i,1);queue.unshift(k)}}step()}

/* ---- 出口 ---- 端末の決まりで、最初に画面を押したときに鳴らし始める */
function open(){if(!ac){const C=G.AudioContext||G.webkitAudioContext;if(!C)return;try{if(G.navigator.audioSession)G.navigator.audioSession.type='ambient'}catch{}
  try{ac=new C()}catch{return}const out=ac.createDynamicsCompressor();out.threshold.value=-8;out.knee.value=8;out.ratio.value=6;out.attack.value=.004;out.release.value=.2;out.connect(ac.destination);
  bus={};for(const k of['b','s','duck'])bus[k]=ac.createGain();bus.b.gain.value=gain(vol.b);bus.s.gain.value=gain(vol.s);bus.duck.connect(bus.b).connect(out);bus.s.connect(out)}
 if(ac.state!=='running'&&!doc.hidden)ac.resume().catch(()=>{});tune()}
for(const e of['touchend','click','keydown'])doc.addEventListener(e,open,{capture:true,passive:true});
doc.addEventListener('visibilitychange',()=>{if(ac)(doc.hidden?ac.suspend():ac.resume()).catch(()=>{})});

/* ---- BGM ---- */
let scene=null,cur=null,timer=0;const turn={},pos={};
function fade(c,sec){const t=ac.currentTime,g=c.g.gain;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+sec);c.s.stop(t+sec+.05)}
function halt(sec=.8){clearTimeout(timer);if(!cur)return;pos[cur.k]=(cur.at+ac.currentTime-cur.t0)%all[cur.k].len;fade(cur,sec);cur=null}
function tune(){if(!ac)return;if(!vol.b)return halt(.2);if(!scene)return;const L=SCENE[scene],k=L[(turn[scene]||0)%L.length];if(cur&&cur.k===k)return;halt(scene==='battle'?.25:1.2);
 want(k,b=>{if(!b||cur||!vol.b||!scene||SCENE[scene]!==L||L[(turn[scene]||0)%L.length]!==k)return;const s=ac.createBufferSource(),g=ac.createGain(),t=ac.currentTime,at=scene==='battle'||scene==='title'?0:pos[k]||0,up=at?1.2:.05;
  s.buffer=b;s.loop=true;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+up);s.connect(g).connect(bus.duck);s.start(t,at);cur={k,s,g,t0:t,at};
  if(L.length>1)timer=setTimeout(function f(){if(doc.hidden)return timer=setTimeout(f,9000);turn[scene]=(turn[scene]||0)+1;tune()},(all[k].len*2-at)*1000);
  if(scene==='war')want('battle')},true)}
function bgm(s){if(s===scene)return;scene=s;if(!s)halt();else if(ac)tune();else if(vol.b)want(SCENE[s][0])}

/* ---- 効果音 ---- */
function play(k,delay=0){count++;if(!ac||!vol.s)return;const at=ac.currentTime+delay;want(k,b=>{if(!b)return;const n=ac.currentTime;if(n>at+.5)return;const s=ac.createBufferSource();s.buffer=b;s.connect(bus.s);s.start(Math.max(n,at));
  if(all[k].bpm){const g=bus.duck.gain,t=Math.max(n,at);g.cancelScheduledValues(t);g.setTargetAtTime(.2,t,.08);g.setTargetAtTime(1,t+all[k].len*.7,.6)}},true)}
// 終わりの曲。効果音ではなくBGMの音量で鳴らす
function ending(k){count++;bgm(null);if(!ac||!vol.b)return;want(k,b=>{if(!b||scene)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.connect(g).connect(bus.b);s.start();cur={k,s,g,t0:ac.currentTime,at:0};s.onended=()=>{if(cur&&cur.s===s)cur=null}},true)}
// 何も鳴らなかった操作にだけ、押した音をつける
const press=(k,f)=>{const n=count;f();if(count===n)play(k)};
function set(k,v){vol[k]=Math.max(0,Math.min(100,Math.round(+v)||0));try{G.localStorage.setItem(KEY,JSON.stringify(vol))}catch{}if(ac)bus[k].gain.setTargetAtTime(gain(vol[k]),ac.currentTime,.03);if(k==='b')tune()}
WU.snd={play,bgm,ending,press,set,vol,ready:k=>made.has(k),get now(){return cur&&cur.k},get scene(){return scene},
 // 戦闘中の銃声や爆発(battlescene.js)に、つなぎ先を渡す
 out:()=>ac&&vol.s&&ac.state==='running'?{ac,to:bus.s}:null};
// 短い効果音から先に作っておく
if(vol.s)for(const k of sfx)want(k);if(vol.b)want('title');if(vol.s)for(const k of jin)if(all[k].len<9)want(k);
})(globalThis);
