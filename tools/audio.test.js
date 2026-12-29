// 音の自動テスト。使い方: node --test tools/audio.test.js
// 前半は波形、後半は再生部(sound.js)。再生部は、時計を手で進められる偽の AudioContext で動かす
const test=require('node:test'),A=require('node:assert'),fs=require('fs'),path=require('path'),vm=require('vm'),JS=path.join(__dirname,'../game/js/');
for(const f of['map','data','generals','passives','demodata','demography','engine','politicsData','partiesData','partyNames','election','politics','politicsAI','synth','score','mood'])require(JS+f+'.js');
const SC=WU.score,SY=WU.synth(),SR=SY.SR,cache={},R=k=>cache[k]=cache[k]||SY.render(SC.all[k]);
const rms=(x,a=0,b=x.length)=>{let e=0;for(let i=a;i<b;i++)e+=x[i]*x[i];return Math.sqrt(e/(b-a))},db=x=>20*Math.log10(x+1e-9),LOOP=SC.bgm.filter(k=>SC.all[k].loop);

test('曲:必要な場面がそろい、通常の曲は80〜130秒、テンポは場面に合う',()=>{
 for(const k of['title','peace1','peace2','peace3','diplo','storm','war1','war2','battle','ruin','eve','unify','fall'])A.ok(SC.bgm.includes(k),k);
 for(const k of LOOP)if(k!=='battle')A.ok(SC.all[k].len>=80&&SC.all[k].len<=130,k+SC.all[k].len);
 for(const[k,a,b]of[['title',72,88],['peace1',60,85],['peace2',60,85],['peace3',60,85],['diplo',65,85],['storm',80,100],['war1',90,115],['war2',90,115],['battle',110,140]])A.ok(SC.all[k].bpm>=a&&SC.all[k].bpm<=b,k)});
test('主題:短調の形と、世界統一の長調の形が、タイトル・平時・戦時・統一に入っている',()=>{
 // 主題の歩き出し(1.5拍・0.5拍・1拍・1拍で上がる)を、調を問わず探す
 const has=(k,iv)=>{const q=SC.all[k],b=60/q.bpm,by={};for(const e of q.ev)(by[e[0]]=by[e[0]]||[]).push(e);return Object.values(by).some(L=>L.some(e=>{let t=e[1],ok=true;for(const[s,d]of iv){t+=d*b;ok=ok&&L.some(f=>Math.abs(f[1]-t)<.02&&f[2]===e[2]+s)}return ok}))},mi=[[2,1.5],[3,.5],[7,1]],ma=[[2,1.5],[4,.5],[7,1]];
 for(const k of['title','war1','war2','storm','battle','ruin','fall','diplo'])A.ok(has(k,mi),k+'に短調の主題がない');for(const k of['peace1','eve','unify','big'])A.ok(has(k,ma),k+'に長調の主題がない')});
test('曲:無音の曲や、長い無音の区間がない。一番静かな所と大きい所の差もつきすぎない',()=>{for(const k of LOOP){const[l]=R(k),w=4*SR,L=[];for(let i=0;i+w<=l.length;i+=w)L.push(db(rms(l,i,i+w)));A.ok(Math.min(...L)>-42,k+Math.min(...L));A.ok(Math.max(...L)-Math.min(...L)<22,k)}});
test('曲の大きさ:平時は静かに、戦闘と統一は大きく。重ねる層を足しても割れない',()=>{const v=k=>db(rms(R(k)[0]));A.ok(v('peace3')<v('war1')&&v('peace1')<v('battle')&&v('diplo')<v('battle')&&v('unify')>v('title'));for(const k of LOOP)A.ok(v(k)>-27&&v(k)<-15,k+v(k));
 for(const k of['storm','war1','war2','ruin']){A.ok(SC.all[k].ev.some(e=>e[7]),k);const[l,r]=SY.render(SC.all[k],1);let m=0;for(const x of[l,r])for(const y of x)m=Math.max(m,Math.abs(y));A.ok(m<1.35,k+m);A.ok(db(rms(l))-v(k)<4,k)}});
test('効果音:無音がなく、押す音は短く小さい。大事な音ほど大きい',()=>{const pk=k=>{let m=0;for(const y of R(k)[0])m=Math.max(m,Math.abs(y));return m};for(const k of SC.sfx){A.ok(pk(k)>.12&&pk(k)<=.63,k+pk(k));const q=SC.all[k];if(q.u&&q.mono)A.ok(q.len<=.5&&q.peak<=.36,k)}A.ok(pk('declare')>pk('tap')&&pk('epoch')>pk('news')&&pk('alert')>pk('coin'))});
test('モノラルで聞いても、音がやせない',()=>{for(const k of[...LOOP,'unify','fall']){const[l,r]=R(k);let a=0,b=0;for(let i=0;i<l.length;i++){a+=l[i]*l[i]+r[i]*r[i];b+=(l[i]+r[i])**2/2}A.ok(10*Math.log10(b/a)>-3,k)}});
test('分けて作った波形は、つなぎ目で途切れない。何度作っても、順番を変えても同じ',()=>{const q=SC.all.battle,run=()=>{const o={},J=SY.runner((k,x)=>(o[k]=o[k]||[]).push(x));J.add('battle',q,1);J.step(5);J.add('tap',SC.all.tap,9);while(J.step(50));return o},a=run(),b=run();A.ok(a.tap&&a.battle.length>=8);a.battle.forEach((x,i)=>A.deepEqual(x.b[0],b.battle[i].b[0]));
 // つなぎ目(XF 点の重なり)の前後で、隣り合う点の差が、曲全体の差の範囲に収まる
 const[l]=R('battle');let st=0;for(let i=1;i<l.length;i++)st=Math.max(st,Math.abs(l[i]-l[i-1]));for(let s=6*SR;s<l.length-400;s+=6*SR)for(let i=s-330;i<s+10;i++)A.ok(Math.abs(l[i]-l[i-1])<=st)});
test('急ぐ仕事は、長い曲の途中でも先にできる',()=>{const o=[],J=SY.runner((k,x)=>o.push(k));J.add('title',SC.all.title,1);J.step(1);J.add('tap',SC.all.tap,9);J.step(300);A.ok(o.indexOf('tap')===0,o.join())});

/* ---- 場面の判定 ---- */
test('場面:平時・緊張・準備・戦時・危機・大戦・統一目前を見分け、ゲームの状態を変えない',()=>{const W=WU,at=(f,was)=>{W.newGame('JPN',1,5);f&&f(W.S);const b=JSON.stringify(W.S),m=W.mood(was);A.equal(JSON.stringify(W.S),b,'状態が変わった');return m},war=(S,a,b)=>{S.war[W.K?W.K(a,b):[a,b].sort().join('|')]=S.t;W.refresh&&W.refresh()};
 A.equal(at().s,'peace');A.equal(at(S=>{S.ten=70}).s,'tense');A.equal(at(S=>{S.ten=50},'peace').s,'peace');A.equal(at(S=>{S.ten=50},'tense').s,'tense');
 A.equal(at(S=>war(S,'BRA','ARG')).s,'peace','他国どうしの戦争では変えない');const h=[3,2,1,0].map(k=>at(S=>{S.wp['JPN>KOR']=S.t+k}));A.ok(h.every(m=>m.s==='prep'));for(let i=1;i<4;i++)A.ok(h[i].h>h[i-1].h);
 const w=at(S=>war(S,'JPN','KOR'));A.equal(w.s,'war');const s=at(S=>{war(S,'JPN','USA');war(S,'JPN','CHN')});A.ok(s.h>=w.h);
 A.equal(at(S=>{war(S,'JPN','KOR');W.M.forEach((m,i)=>{if(m.g==='JPN'&&i%2)S.R[i].o='KOR'})}).s,'ruin');A.equal(at(S=>{war(S,'JPN','KOR');S.ww={k:'x',t:0,a:{L:['JPN']},b:{L:['KOR']}}}).s,'ruin');
 A.equal(at(S=>{S.ww={k:'x',t:0,a:{L:['BRA']},b:{L:['ARG']}}}).s,'tense');A.equal(at(S=>{war(S,'JPN','KOR');S.R.forEach((r,i)=>{if(i%10)r.o='JPN'})}).s,'eve')});

/* ---- 再生部 ---- */
// 同じ曲を試験ごとに作り直さないよう、できた分を取っておいて渡す。順番の決め方は本物と同じ
const parts={},made=k=>parts[k]=parts[k]||[...SY.job(SC.all[k])].filter(Boolean),quick=()=>({runner(post){let J=[];return{add(k,q,p){const j=J.find(j=>j.k===k);j?j.p=Math.max(j.p,p):J.push({k,p,i:0})},drop(k){J=J.filter(j=>j.k!==k)},step(){if(J.length){const j=J.reduce((a,b)=>b.p>a.p?b:a),L=made(j.k);const x=L[j.i++];if(j.i===L.length)J=J.filter(x=>x!==j);post(j.k,x)}return J.length}}}});
function rig({store={},worker=false,ac=true,synth=quick}={}){let T=0,id=0,timers=[],nodes=[];const P=(v=1)=>({value:v,cancelScheduledValues(){},setValueAtTime(x,t){A.ok(Number.isFinite(x)&&Number.isFinite(t));this.value=x},linearRampToValueAtTime(x){this.value=x},exponentialRampToValueAtTime(x){this.value=x},setTargetAtTime(x,t){A.ok(Number.isFinite(x)&&Number.isFinite(t));this.value=x}}),
  nd=x=>({connect(n){(this.to=this.to||[]).push(n);return n},disconnect(){this.off=true},...x});
 class AC{constructor(){this.state='suspended';this.sampleRate=48000;this.destination=nd()}get currentTime(){return T}resume(){this.state='running';return Promise.resolve()}suspend(){this.state='suspended';return Promise.resolve()}
  createGain(){return nd({gain:P()})}createDynamicsCompressor(){return nd({threshold:P(),knee:P(),ratio:P(),attack:P(),release:P()})}createWaveShaper(){return nd({})}
  createBufferSource(){const s=nd({playbackRate:P(),start(t,o=0){this.t=t;this.end=t+this.buffer.duration-o;A.ok(t>=T-1e-6);nodes.push(this)},stop(t){this.end=Math.min(this.end,Math.max(t,T))}});return s}}
 class AB{constructor(o){this.length=o.length;this.numberOfChannels=o.numberOfChannels;this.sampleRate=o.sampleRate;this.duration=o.length/o.sampleRate;this.c=Array.from({length:o.numberOfChannels},()=>new Float32Array(o.length))}getChannelData(i){return this.c[i]}}
 const L={},on=(e,f)=>(L[e]=L[e]||[]).push(f),doc={hidden:false,addEventListener:on},G={WU:{score:SC,synth},document:doc,navigator:{},localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v},addEventListener:on,AudioBuffer:AB};if(ac)G.AudioContext=AC;
 const c=vm.createContext({...G,Float32Array,Int16Array,Math,JSON,Promise,Map,Set,Blob,URL:{createObjectURL:()=>'x'},setTimeout:(f,ms=0)=>{timers.push({id:++id,at:T+ms/1000,f});return id},clearTimeout:i=>{timers=timers.filter(t=>t.id!==i)},Date,console,...(worker?{Worker:worker}:{})});c.globalThis=c;Object.assign(c,G);
 vm.runInContext(fs.readFileSync(JS+'sound.js','utf8').replace('(globalThis)','(this)'),c);
 // 時計を進める。作る仕事の細切れの予約も、ここで順に動く
 const go=async sec=>{const e=T+sec;for(;;){timers.sort((a,b)=>a.at-b.at||a.id-b.id);const t=timers[0];if(!t||t.at>e)break;timers.shift();T=Math.max(T,t.at);for(const n of nodes.filter(n=>n.end<=T&&!n.done)){n.done=true;n.onended&&n.onended()}t.f()}T=e;for(const n of nodes.filter(n=>n.end<=T&&!n.done)){n.done=true;n.onended&&n.onended()}await null};
 return{snd:G.WU.snd,go,fire:e=>(L[e]||[]).forEach(f=>f()),doc,store,nodes,get T(){return T},live:()=>nodes.filter(n=>!n.done&&n.t<=T&&n.end>T)}}
const ready=async(r,sec=60)=>{for(let i=0;i<sec*4&&r.snd.info().asked.length;i++)await r.go(1)};

test('再生部:Worker がなくても全部作れて、タイトル曲が切れ目なくくり返す',async()=>{const r=rig({synth:WU.synth});r.snd.bgm('title');r.fire('click');await r.go(8);A.equal(r.snd.now,'title');A.equal(r.snd.info().worker,false);await ready(r);A.ok(SC.sfx.every(k=>SC.all[k].lazy||r.snd.ready(k))&&SC.jin.every(k=>r.snd.ready(k)));
 // 習得の音は、使う前に作り、終わったら手放す
 const Z=SC.sfx.filter(k=>SC.all[k].lazy);A.ok(Z.length===5&&Z.every(k=>!r.snd.ready(k)));r.snd.prep(Z);await ready(r);A.ok(Z.every(k=>r.snd.ready(k)));r.snd.free(Z);A.ok(Z.every(k=>!r.snd.ready(k)));
 await r.go(260);A.equal(r.snd.now,'title');const L=r.nodes.filter(n=>n.buffer.duration>2.5).sort((a,b)=>a.t-b.t);let e=0;for(const n of L){if(e)A.ok(n.t<=e+1e-3,'すき間'+(n.t-e));e=Math.max(e,n.t+n.buffer.duration)}A.ok(r.snd.info().nodes<=4)});
test('再生部:場面を短い間に何度変えても、鳴る曲は1つ。古い予約は残らない',async()=>{const r=rig();r.snd.bgm('peace',0);r.fire('click');await r.go(20);for(let i=0;i<12;i++){r.snd.bgm(i%2?'peace':'war',.5);await r.go(.3)}r.snd.bgm('war',.6);await r.go(30);A.equal(r.snd.now,'war1');const x=r.live();A.ok(x.length<=4,'鳴りすぎ'+x.length);A.ok(!r.snd.info().asked.some(k=>k.startsWith('peace')));A.equal(r.snd.heat,.6);
 // 軽い場面へは、すぐには戻らない。重い場面へはすぐ移る
 const s=rig();s.snd.bgm('war',.5);s.fire('click');await s.go(4);A.equal(s.snd.now,'war1');s.snd.bgm('peace',0);await s.go(5);A.equal(s.snd.now,'war1');await s.go(20);A.equal(s.snd.now,'peace1');s.snd.bgm('battle');await s.go(4);A.equal(s.snd.now,'battle');
 // タイトルから始めたら、待たずにゲームの曲へ移る。作りかけのタイトル曲は後回しにしない
 const q=rig();q.snd.bgm('title');q.fire('click');await q.go(1);q.snd.bgm('peace',0);await q.go(5);A.equal(q.snd.now,'peace1');A.ok(!q.snd.info().asked.includes('title'))});
test('再生部:曲が終わると次の曲へ移り、同じ曲が続かない。戦闘のあとは続きから始まる',async()=>{const r=rig();r.snd.bgm('peace',0);r.fire('click');const seen=[];for(let i=0;i<420;i++){await r.go(1);const k=r.snd.now;if(k&&k!==seen.at(-1))seen.push(k)}A.deepEqual(seen.slice(0,4),['peace1','peace3','peace2','peace1']);
 const s=rig();s.snd.bgm('war',.5);s.fire('click');await s.go(30);const a=s.snd.info().at;s.snd.bgm('battle');await s.go(10);s.snd.bgm(null);s.snd.play('took');s.snd.bgm('war',.5);await s.go(6);A.equal(s.snd.now,'war1');A.ok(s.snd.info().at>=a-3,'頭に戻った')});
test('再生部:曲のメモリは上限を超えない',async()=>{const r=rig();r.fire('click');let m=0;for(const k of['title','peace','tense','prep','war','ruin','eve','battle','war','peace']){r.snd.bgm(k,.5);await r.go(140);m=Math.max(m,r.snd.info().bytes)}A.ok(m<=40e6,m);A.ok(r.snd.info().fx<14e6,r.snd.info().fx)});
test('再生部:効果音を連打しても、重なりは限られる',async()=>{const r=rig();r.fire('click');await ready(r);for(let i=0;i<40;i++){r.snd.play('tap');await r.go(.01)}A.ok(r.snd.info().live<=5);for(const k of SC.sfx)r.snd.play(k);A.ok(r.snd.info().live<=12,r.snd.info().live);await r.go(8);A.equal(r.snd.info().live,0)});
test('再生部:重要な音のあいだBGMが下がり、あとで戻る',async()=>{const r=rig();r.snd.bgm('peace',0);r.fire('click');await ready(r);const g=r.snd.info().bus.duck.gain,L=[],o=g.setTargetAtTime;g.setTargetAtTime=function(v,t){L.push([v,t]);o.call(this,v,t)};r.snd.play('declare');A.ok(L[0][0]<.5&&L[1][0]===1&&L[1][1]>L[0][1]+1);const n=L.length;r.snd.play('tap');A.equal(L.length,n)});
test('再生部:音量とミュートを覚える。0なら作りも鳴らしもしない',async()=>{const store={sekai2027snd:'{"b":0,"s":0}'},r=rig({store});r.snd.bgm('title');r.fire('click');r.snd.play('tap');await r.go(5);A.equal(r.nodes.length,0);A.equal(r.snd.info().asked.length,0);r.snd.set('b',40);r.snd.set('s',300);A.deepEqual(JSON.parse(store.sekai2027snd),{b:40,s:100});await r.go(6);A.equal(r.snd.now,'title');r.snd.set('b',0);await r.go(1);A.equal(r.snd.now,null);const q=rig({store:{sekai2027snd:'{"b":0,"s":100}'}});A.deepEqual({...q.snd.vol},{b:0,s:100});const z=rig({store:{sekai2027snd:'こわれた'}});A.deepEqual({...z.snd.vol},{b:10,s:25})});
test('再生部:裏に回ると止まり、戻ると続きが鳴る',async()=>{const r=rig();r.snd.bgm('title');r.fire('click');await r.go(8);r.doc.hidden=true;r.fire('visibilitychange');A.equal(r.snd.info().ac.state,'suspended');const n=r.nodes.length;await r.go(3);A.equal(r.nodes.length,n);r.doc.hidden=false;r.fire('visibilitychange');A.equal(r.snd.info().ac.state,'running');await r.go(20);A.equal(r.snd.now,'title');A.ok(r.nodes.length>n)});
test('再生部:Worker が途中で壊れても、自分で作り直す',async()=>{class W{postMessage(){setTimeout(()=>{if(this.x)return;this.x=1;this.onerror({preventDefault(){}})},5)}terminate(){}}const r=rig({worker:W});r.snd.bgm('title');r.fire('click');await new Promise(f=>setTimeout(f,40));await ready(r);A.ok(r.snd.ready('tap'));await r.go(3);A.equal(r.snd.now,'title')});
test('再生部:終わりの曲は1度だけ鳴り、音の出ない端末でも止まらない',async()=>{for(const k of['unify','fall']){const r=rig();r.fire('click');r.snd.bgm('war',.5);await r.go(5);r.snd.ending(k);await r.go(20);A.equal(r.snd.now,k);await r.go(130);A.equal(r.snd.now,null);A.equal(r.live().length,0)}const n=rig({ac:false});n.fire('click');n.snd.bgm('war');n.snd.play('tap');n.snd.ending('fall');n.snd.set('b',50);await n.go(5)});
