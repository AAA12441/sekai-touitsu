// BGMと効果音を鳴らす。波形は synth.js を別スレッドで動かして少しずつ作り、できた所から使う
(function(G){'use strict';const WU=G.WU,{all,sfx,jin}=WU.score,KEY='sekai2027snd',doc=G.document,SR=32000,XF=320;
/* 場面ごとの曲。複数あるときは、1曲終わるごとに次へ移る。lv:場面の重さ(軽い場面へ戻るときは少し待つ) gap:曲の間の静けさ(秒) */
const SCENE={title:{L:['title'],lv:0},peace:{L:['peace1','peace3','peace2'],lv:0,gap:3},tense:{L:['diplo','peace3'],lv:1,gap:2},prep:{L:['storm'],lv:2},war:{L:['war1','war2'],lv:3},ruin:{L:['ruin','war2'],lv:4},eve:{L:['eve','war1'],lv:4},battle:{L:['battle'],lv:8}};
const HOLD=14; // 軽い場面へ戻るまでに、いまの場面を続ける最低の秒数
const INIT={b:10,s:25},vol={...INIT};try{Object.assign(vol,JSON.parse(G.localStorage.getItem(KEY)))}catch{}
for(const k of['b','s'])if(!(vol[k]>=0&&vol[k]<=100))vol[k]=INIT[k];
const gain=v=>Math.pow(v/100,1.5);let ac=null,bus=null,count=0;
// 音を少しずつ変えるくじ。ゲームのくじは使わない
let sd=20270101;const rnd=()=>(sd=Math.imul(sd,1664525)+1013904223|0,(sd>>>0)/4294967296);

/* ---- 音を作る ----
   曲は6秒ずつの整数(元の半分の大きさ)でためておき、鳴らす直前に、その分だけ波形へ戻す。合わせて CAP まで残し、古い曲から捨てる */
// ready:鳴らせるか。長い曲は最初の6秒、合図の曲は全部できてから
const CAP=(G.navigator.deviceMemory||4)<=2?24e6:40e6,song=k=>!!all[k].bar,sign=k=>jin.includes(k),ready=(k,m)=>!!m&&(!song(k)||(sign(k)?m.done:!!m.b[0]));
const made=new Map(),wait=new Map(),asked=new Map();let work=null,mine=null;
const blk=(L,R)=>{const b=new AudioBuffer({length:L.length,numberOfChannels:R?2:1,sampleRate:SR});[L,R].forEach((x,c)=>{if(!x)return;const f=b.getChannelData(c);for(let i=0;i<x.length;i++)f[i]=x[i]/32767});return b};
const bytes=()=>{let n=0;for(const[k,m]of made)if(song(k)&&!sign(k))n+=m.n;return n};
function trim(){for(const k of[...made.keys()]){if(bytes()<=CAP)return;const m=made.get(k);if(song(k)&&!sign(k)&&m.done&&!(cur&&cur.k===k)&&!(next&&next.k===k)&&k!==keep()[0])made.delete(k)}}
function got(k,x){if(!asked.has(k))return;let m=made.get(k);if(song(k)){if(!m)made.set(k,m={b:[],n:0,done:false});(x.tail?m.t=x:m.b[x.i]=x);for(const w of[x.b,x.y])if(w)m.n+=w[0].length*4;if(x.end){m.done=true;asked.delete(k);trim()}}
 // 押す音はすぐ鳴らせる形で、ほかは整数のまま持つ
 else{made.set(k,all[k].u?blk(x.b[0],all[k].mono?null:x.b[1]):all[k].one?[x.b[0].map((v,i)=>(v+x.b[1][i])/2)]:x.b);asked.delete(k)}
 if(!ready(k,made.get(k)))return;const w=wait.get(k);wait.delete(k);if(w)for(const f of w)f(made.get(k));if(cur&&cur.k===k)pump()}
// Worker が使えないときは、画面の合間に少しずつ作る
function local(){if(!mine)mine=WU.synth().runner(got);let on=false;const go=()=>{on=mine.step(6)>0;if(on)setTimeout(go,10)};return{add(k,p){mine.add(k,all[k],p);if(!on){on=true;setTimeout(go,10)}},drop(k){mine.drop(k)}}}
function maker(){if(work)return work;const fall=()=>{work=local();for(const[k,p]of asked){const m=made.get(k);if(m&&!m.done&&song(k))made.delete(k);work.add(k,p)}};
 try{const w=new Worker(URL.createObjectURL(new Blob([`const J=(${WU.synth})().runner((k,x)=>{const t=[];for(const w of[x.b,x.y])if(w)for(const a of w)t.push(a.buffer);postMessage({k,x},t)});let on=false;const go=()=>{on=J.step(24)>0;if(on)setTimeout(go,0)};onmessage=e=>{const d=e.data;if(d.q)J.add(d.k,d.q,d.p);else J.drop(d.k);if(!on){on=true;setTimeout(go,0)}}`],{type:'text/javascript'})));
  w.onmessage=e=>got(e.data.k,e.data.x);w.onerror=e=>{e.preventDefault&&e.preventDefault();w.terminate();fall()};work={add(k,p){w.postMessage({k,q:all[k],p})},drop(k){w.postMessage({k})}}}catch{work=local()}return work}
// f があれば、鳴らせるようになったとき(曲は最初の6秒ができたとき)に渡す。p:急ぐ順
function want(k,f,p=1){const m=made.get(k),ok=ready(k,m);if(ok){made.delete(k);made.set(k,m)}else if(f)wait.set(k,[...(wait.get(k)||[]),f]);
 if(!(m&&(!song(k)||m.done))&&!((asked.get(k)||0)>=p)){asked.set(k,p);maker().add(k,p)}if(ok&&f)f(m)}
// 途中まで作って要らなくなった曲をやめる
function drop(k){if(!asked.has(k)||!song(k))return;asked.delete(k);wait.delete(k);made.delete(k);maker().drop(k)}

/* ---- 出口 ---- 端末の決まりで、最初に画面を押したときに鳴らし始める */
function open(){if(!ac){const C=G.AudioContext||G.webkitAudioContext;if(!C)return;try{if(G.navigator.audioSession)G.navigator.audioSession.type='ambient'}catch{}
  try{ac=new C()}catch{return}
  // 重なって大きくなった分をおさえ、最後に山をなめらかに丸めて音割れを防ぐ
  const out=ac.createDynamicsCompressor(),cap=ac.createWaveShaper(),N=2049;out.threshold.value=-8;out.knee.value=8;out.ratio.value=6;out.attack.value=.004;out.release.value=.2;cap.curve=Float32Array.from({length:N},(_,i)=>{const x=i/(N-1)*2-1,a=Math.abs(x);return a<.75?x:Math.sign(x)*(.75+.2*Math.tanh((a-.75)/.2))});out.connect(cap).connect(ac.destination);
  bus={};for(const k of['b','s','duck'])bus[k]=ac.createGain();bus.b.gain.value=gain(vol.b);bus.s.gain.value=gain(vol.s);bus.duck.connect(bus.b).connect(out);bus.s.connect(out);bus.out=out}
 if(ac.state!=='running'&&!doc.hidden)ac.resume().catch(()=>{});tune()}
for(const e of['touchend','click','keydown'])doc.addEventListener(e,open,{capture:true,passive:true});
const wake=()=>{if(ac)(doc.hidden?ac.suspend():ac.resume()).catch(()=>{});if(!doc.hidden&&cur)pump()};
doc.addEventListener('visibilitychange',wake);G.addEventListener('pageshow',wake);

/* ---- BGM ----
   cur:鳴っている曲 {k,q,m,g:出入りの音量,f:消えるときの音量,y:重ねる層の音量,t0:曲の頭にあたる時刻,i:次に予約する番目,S:予約した音} next:切り替え待ち */
let scene=null,cur=null,next=null,timer=0,later=0,since=-99,heat=0,duck={to:1,end:0},shot=null;const turn={},pos={};
const list=()=>scene?SCENE[scene].L:[],keep=()=>{const L=list();return L.length?[L[(turn[scene]||0)%L.length]]:[]};
const now=()=>ac.currentTime,at0=t=>Math.ceil(t*ac.sampleRate)/ac.sampleRate;
// 6秒分を1つ予約する。from:途中から鳴らすときの、その分の中の秒
function lay(c,x,t,from=0){const S=[[x.b,c.g],[x.y,c.y]].map(([w,g])=>{if(!w)return;const s=ac.createBufferSource();s.buffer=blk(...w);s.connect(g);const n=now(),d=Math.max(0,n-t);if(from+d>=s.buffer.duration)return;s.start(Math.max(n,t),from+d);c.S.add(s);s.onended=()=>{c.S.delete(s);s.disconnect()}});return S}
const N=q=>Math.max(XF*2,Math.round(q.len*SR/XF)*XF)/SR;
// 少し先まで予約する。止まるまで1秒ごとに呼ぶ
function pump(){clearTimeout(timer);const c=cur;if(!c||!ac)return;timer=setTimeout(pump,1000);if(ac.state!=='running')return;const m=c.m,len=N(c.q),last=Math.ceil(len/6-1e-9);
 while(c.end===undefined){const n=now();if(c.i>=last){if(!m.done)return;const L=list();
    if(!m.t){c.end=c.t0+len;later=setTimeout(()=>{if(cur===c)cur=null},(c.end-n)*1000+200);return}
    // 曲の終わり。同じ曲を続けるなら、余韻に頭を重ねる。次の曲があれば、余韻のあとに移る
    c.t0+=len;c.i=0;lay(c,m.t,c.t0-XF/SR);if(!c.solo&&L.length>1&&L.includes(c.k)){c.end=c.t0;turn[scene]=(L.indexOf(c.k)+1)%L.length;pass(c);want(keep()[0]);return}}
  const x=m.b[c.i],t=c.t0+(x&&x.i?x.s/SR:c.i*6);if(t>n+8)return;if(!x){
    // 作るのが追いつかないときは、できた所から弱く始め直す
    c.late=c.late||n+.1<t?c.late:1;return}
  if(c.late&&t<n){c.late=0;c.t0+=n+.05-t;c.g.gain.cancelScheduledValues(n);c.g.gain.setValueAtTime(0,n);c.g.gain.linearRampToValueAtTime(1,n+.6);continue}
  c.late=0;lay(c,x,at0(t));c.i++}}
// 曲が終わったら、少し間をおいて次の曲へ
function pass(c){clearTimeout(later);const s=scene,gap=(SCENE[s].gap||0)+1,f=()=>{later=setTimeout(()=>{if(cur!==c||scene!==s)return;if(now()<c.end+gap)return f();cur=null;delete pos[keep()[0]];tune()},Math.max(300,(c.end+gap-now())*1000))};f()}
// いま、曲の頭から何秒か
const spot=(c,t=now())=>{const L=N(c.q);return((t-c.t0)%L+L)%L};
// 次の小節の頭の時刻。早すぎる所は1つ先にする
const barAt=(c,min=.12)=>{const n=now()+min,b=c.q.bar||1;return c.t0+Math.ceil((n-c.t0)/b-1e-6)*b};
function bye(c,t,sec){const g=c.f.gain;t=Math.max(t,now());if(c.end===undefined||c.end>t)pos[c.k]=Math.floor(spot(c,t)/(c.q.bar||1))*(c.q.bar||1);g.cancelScheduledValues(0);g.setValueAtTime(1,t);g.linearRampToValueAtTime(0,t+sec);for(const s of c.S)try{s.stop(t+sec+.05)}catch{}c.end=0;setTimeout(()=>{c.f.disconnect();c.g.disconnect();c.y.disconnect()},(t-now()+sec+.5)*1000)}
function halt(sec=.8){clearTimeout(later);next=null;if(!cur)return;const c=cur;cur=null;clearTimeout(timer);bye(c,now(),sec)}
function start(k,m,t,at,up,to=bus.duck){const q=all[k],g=ac.createGain(),f=ac.createGain(),y=ac.createGain();t=at0(Math.max(t,now()+.03));g.gain.setValueAtTime(0,now());g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+up);y.gain.value=heat;y.connect(g);g.connect(f).connect(to);
 let i=Math.min(Math.floor(at/6),m.b.length-1);if(!m.b[i])i=at=0;const c=cur={k,q,m,g,f,y,t0:t-at,i:i+1,S:new Set(),up:t+up};lay(c,m.b[i],i?t-(at-m.b[i].s/SR):t-at);since=now();pump();return c}
// 場面に合う曲へ移る。いまの曲は、次の曲が鳴らせるようになるまで続け、小節の頭で受け渡す
function tune(){if(!ac)return;if(!vol.b)return halt(.2);if(!scene)return;const s=scene,L=list(),k=keep()[0];if(cur&&!cur.solo&&L.includes(cur.k)){next=null;cur.end===undefined?pump():pass(cur);return warm()}if(cur&&cur.solo)halt(1);if(next&&next.k===k&&next.s===s)return;
 clearTimeout(later);tidy(k);const nx=next={k,s};want(k,m=>{if(next!==nx||!vol.b||scene!==s)return;const c=cur,fast=s==='battle'||s==='title',was=c&&c.lv||0,lv=SCENE[s].lv,left=c&&!fast&&lv<was?HOLD-(now()-since):0;
  if(left>0){next=null;later=setTimeout(()=>{if(scene===s)tune()},left*1000+50);return}
  next=null;const at=fast?0:pos[k]||0,calm=lv<=1;let t=now()+.03;if(c){const out=fast?.35:calm?3:1.8;t=fast?t:barAt(c);bye(c,t,out);t+=fast?0:out*.45}else if(duck.end>now())t=Math.max(t,duck.end-.6);
  start(k,m,t,at,fast&&!at?.02:at?1.6:.08).lv=lv;warm()},4)}
// 別の場面の曲を作っている途中なら、やめて順番をゆずる
function tidy(...more){const ok=new Set([...list(),'battle',cur&&cur.k,...more]);for(const k of[...asked.keys()])if(song(k)&&!sign(k)&&!ok.has(k))drop(k)}
// 次に要りそうな曲を、手の空いたときに作っておく
function warm(){if(!scene||!vol.b)return;if(['war','ruin','eve','prep'].includes(scene))want('battle');tidy()}
/* s:場面(null で止める) h:重ねる層の強さ0〜1。同じ場面のあいだは、h だけがゆっくり変わる */
function bgm(s,h){if(h!==undefined&&h!==heat){heat=Math.max(0,Math.min(1,h));if(cur&&ac){const g=cur.y.gain,t=now();g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.setTargetAtTime(heat,Math.max(t,cur.solo?t:barAt(cur,0)),1.6)}}
 if(s===scene)return;scene=s;if(!s)halt();else if(ac)tune();else if(vol.b)want(keep()[0])}

/* ---- 効果音 ---- 同じ音が短い間に重ならないようにし、同時に鳴る数もおさえる */
const live=[],MAX=10,SAME=3,GAP=.045,lastAt={};
function dip(to,t,len){if(t+len<duck.end&&to>=duck.to)return;to=duck.end>t?Math.min(to,duck.to):to;duck={to,end:Math.max(duck.end,t+len)};const g=bus.duck.gain;g.cancelScheduledValues(t);g.setTargetAtTime(to,t,.07);g.setTargetAtTime(1,duck.end,.55)}
function quiet(v){const t=now();v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,.015);try{v.s.stop(t+.08)}catch{}v.off=1}
function play(k,delay=0){count++;if(!all[k]||!ac||!vol.s||ac.state==='closed')return;const at=now()+delay;want(k,b=>{if(!b)return;const n=now(),t=Math.max(n,at),q=all[k],pr=q.pr||0;if(n>at+.5||t-(lastAt[k]??-9)<GAP)return;lastAt[k]=t;
  const L=live.filter(v=>!v.off),me=L.filter(v=>v.k===k);if(me.length>=SAME)quiet(me[0]);else if(L.length>=MAX){const v=L.reduce((a,x)=>x.pr<a.pr?x:a);if(v.pr>pr)return;quiet(v)}
  const s=ac.createBufferSource(),g=ac.createGain(),u=q.u?1:.3;s.buffer=song(k)?whole(b):q.u?b:blk(...b);s.playbackRate.value=q.bar?1:Math.pow(2,(rnd()-.5)*.07*u);g.gain.value=1-rnd()*.16*u;s.connect(g).connect(bus.s);s.start(t);const v={k,pr,s,g};live.push(v);s.onended=()=>{live.splice(live.indexOf(v),1);g.disconnect()};
  if(q.dk)dip(q.dk[0],t,q.dk[1])},song(k)?6:9)}
// 短い合図の曲は6秒を超えることがあるので、つなげて1つにする
function whole(m){const n=m.b.reduce((a,x)=>Math.max(a,x.s+x.b[0].length),0),b=new AudioBuffer({length:n,numberOfChannels:2,sampleRate:SR});for(const x of m.b)for(const c of[0,1]){const f=b.getChannelData(c);for(let i=0;i<x.b[c].length;i++)f[x.s+i]+=x.b[c][i]/32767}return b}
// 終わりの曲。効果音ではなくBGMの音量で鳴らす
function ending(k){count++;bgm(null);if(!ac||!vol.b)return;const me=shot={};want(k,m=>{if(!m||scene||shot!==me||!vol.b)return;const c=start(k,m,now()+.5,0,.02,bus.b);c.solo=true;c.lv=9},4)}
// 何も鳴らなかった操作にだけ、押した音をつける
const press=(k,f)=>{const n=count;f();if(count===n)play(k)};
function set(k,v){vol[k]=Math.max(0,Math.min(100,Math.round(+v)||0));try{G.localStorage.setItem(KEY,JSON.stringify(vol))}catch{}if(ac)bus[k].gain.setTargetAtTime(gain(vol[k]),ac.currentTime,.03);if(k==='b'){if(!vol.b)for(const x of[...asked.keys()])if(all[x].loop)drop(x);tune()}else if(vol.s&&!made.has('tap'))stock()}
// 使う場面が限られる音(習得)。始まる前に作り、終わったら手放す
const prep=L=>{if(vol.s)for(const k of L)want(k,null,8)},free=L=>{for(const k of L){asked.delete(k);wait.delete(k);made.delete(k)}};
WU.snd={prep,free,play,bgm,ending,press,set,vol,ready:k=>ready(k,made.get(k)),get now(){return cur&&cur.k},get scene(){return scene},get heat(){return heat},
 // 試験用。ためている量、鳴らしている数、作っている途中の曲
 info:()=>({ac,bus,bytes:bytes(),fx:[...made].reduce((a,[k,b])=>a+(song(k)?sign(k)?b.n/2:0:all[k].u?b.length*b.numberOfChannels*4:b[0].length*2*b.length),0),songs:[...made.keys()].filter(song),live:live.filter(v=>!v.off).length,nodes:cur?cur.S.size:0,asked:[...asked.keys()],at:cur&&ac?spot(cur):0,worker:!mine}),
 // 戦闘中の銃声や爆発(battlescene.js)に、つなぎ先を渡す
 out:()=>ac&&vol.s&&ac.state==='running'?{ac,to:bus.s}:null};
// 押す音、タイトル曲の頭、ほかの効果音、短い合図の曲の順に作っておく
const FIRST=['tap','pick','open','close','back','ok','area','land','step','tab','no','begin'];
function stock(){for(const k of FIRST)want(k,null,5);for(const k of sfx)if(!FIRST.includes(k)&&!all[k].lazy)want(k,null,2);for(const k of jin)want(k,null,2)}
if(vol.s)stock();if(vol.b)want('title',null,3);
})(globalThis);
