// おまかせ編成と、コンピューターの国の方面軍
// コンピューターの国は、司令部の「ほかの国も方面軍を使う」をオンにしたときだけ、自国と同じ armyAI.js で動く。攻撃・移動・費用の決まりも同じ
// 方面軍のある国では、これまでの国全体の判断(aiAttackG・aiMoves)は、どこにも属さない地域の兵だけを動かす。同じ兵が2回動くことはない。宣戦・講和・同盟は、これまでどおり国の判断(aiDip)だけが決める
(function(G){'use strict';const WU=G.WU,U=WU.army,M=WU.MAP.reg,C=WU.TH,K=C.cpu,S=()=>WU.S,T=()=>S().t;
/* ---- おまかせ編成 ---- */
// どこにも属さない地域から、方面軍の案を作る。いまある方面軍には触らず、兵も動かさない
// 返り値 {A:[{nm,R,pol,ld,foe:[国]}]}。なければ {no:理由}
function form(n=S().me,most=C.form.max){const s=S(),R=WU.regs(n).filter(i=>!s.R[i].th),cap=s.N[n].cap,have=U.list(n).length;if(!R.length)return{no:'どこにも属さない地域がない'};if(have>=C.max)return{no:`方面軍は${C.max}個まで`};
 const foes=i=>[...new Set(WU.nb(i).map(j=>s.R[j].o).filter(o=>o!==n&&!WU.friend(n,o)))],w=new Map(R.map(i=>{const L=foes(i),war=L.some(o=>WU.war(n,o)||WU.prepOf(n,o));return[i,(war?6:L.length?2:0)+(i===cap?2:0)+Math.min(1.5,WU.value(i)/6)]})),far=(i,j)=>WU.dist(i,j)+(WU.overseas(i,j)?1500:0);
 const k=Math.max(1,Math.min(most,C.max-have,Math.round(R.length/C.form.regs)||1)),seed=[R.slice().sort((a,b)=>w.get(b)-w.get(a)||a-b)[0]];while(seed.length<k){let b=-1,v=0;for(const i of R){if(seed.includes(i))continue;const q=Math.min(...seed.map(j=>far(i,j)))*(1+w.get(i));if(q>v){v=q;b=i}}if(b<0)break;seed.push(b)}
 const B=seed.map(c=>({c,R:[]}));for(const i of R)B.reduce((p,q)=>far(i,q.c)<far(i,p.c)?q:p).R.push(i);
 // 3地域に満たない方面軍は、近い方面軍にまとめる
 for(let q=B.length;q--&&B.length>1;){const x=B[q];if(x.R.length>=3)continue;B.splice(q,1);B.reduce((p,z)=>far(x.c,z.c)<far(x.c,p.c)?z:p).R.push(...x.R)}
 const taken=new Set(),used=[];return{A:B.map(x=>{const cnt={};for(const i of x.R)for(const o of foes(i))cnt[o]=(cnt[o]||0)+(WU.war(n,o)?5:WU.prepOf(n,o)?3:1);const foe=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]||(a<b?-1:1)),pol=foe.length?'bal':'save',g=WU.gens(n).filter(g=>U.fit(g)&&!taken.has(g.id)&&!U.duty(g.id,n)).sort((p,q)=>U.suit(q,{pol})-U.suit(p,{pol})||p.id-q.id)[0];if(g)taken.add(g.id);let nm=U.nameFor(x.R,n);for(let z=2;used.includes(nm);z++)nm=`第${z}${U.nameFor(x.R,n)}`;used.push(nm);return{nm,R:x.R,pol,ld:g?g.id:0,foe,m:x.R.reduce((t,i)=>t+s.R[i].m,0)}})}}
// 案のとおりに作る。交戦中と開戦準備中の国、なければいちばん接する国に、前線も引く
function apply(P,n=S().me,o={}){const made=[];for(const x of P.A){const a=U.create(n,{nm:x.nm,R:x.R,pol:x.pol,ld:x.ld,...o});if(!a)break;fronts(a);made.push(a)}return made}
function fronts(a,most=3){let k=0;for(const x of U.suggest(a)){if(k>=most)break;if(x.x==='接している国'&&k)break;if(U.makeFront(a,{o:[x.o]}))k++}return k}
/* ---- コンピューターの国 ---- */
function disband(n){const m=U.am();if(!m)return;for(const a of m.L.filter(a=>a.n===n))U.remove(a.id);if(U.am()?.cp)delete U.am().cp[n]}
const leads=n=>{const m=U.am();return!!m&&!!m.cpu&&n!==S().me&&m.L.some(a=>a.n===n)};
// 戦争中の大きな国が、自国と戦う国、次に国力の順で K.nations か国まで方面軍を持つ。平和が K.calm か月続くか、国がなくなると解く
function cpu(){const s=S(),m=U.am();m.cp=m.cp||{};const on=()=>new Set(m.L.map(a=>a.n).filter(n=>n!==s.me));
 for(const n of new Set([...on(),...Object.keys(m.cp)])){const x=s.N[n],c=m.cp[n]||(m.cp[n]={});if(!x||!x.al){disband(n);continue}if(WU.enemies(n).length)delete c.pt;else{c.pt??=T();if(T()-c.pt>=K.calm){disband(n);continue}}for(const a of U.list(n))if(!U.regsOf(a).length)U.remove(a.id);if(!U.list(n).length)disband(n)}
 const room=K.nations-on().size;if(room<1)return;
 for(const n of WU.alive().filter(n=>n!==s.me&&s.N[n].v>=K.v&&WU.enemies(n).length&&!leads(n)&&WU.men(n)>=K.men).sort((a,b)=>!!WU.war(b,s.me)-!!WU.war(a,s.me)||s.N[b].v-s.N[a].v||(a<b?-1:1)).slice(0,Math.min(room,K.every))){const P=form(n,K.max);if(!P.A)continue;apply(P,n,{au:4,bd:[3,K.move*3],gar:200,sea:1,sup:2,dr:0}).forEach(a=>a.cpu=1);m.cp[n]={}}}
// 国の戦況から、方針を決める。同じ方針を K.hold か月は続ける
function mind(n){const s=S(),m=U.am(),c=(m.cp=m.cp||{})[n]||(m.cp[n]={}),x=s.N[n],E=WU.enemies(n),r=WU.pwr(n)/Math.max(1,E.reduce((t,z)=>t+WU.est(n,z),0)),mode=!E.length?'flex':x.we>=K.tired?'flex':r<K.weak?'ctr':r>K.strong?'push':'bal';if(c.m===mode||T()-(c.t??-99)<K.hold)return;c.m=mode;c.t=T();for(const a of U.list(n))U.setPolicy(a,mode)}
// 設定を切り替える。オフにすると、ほかの国の方面軍はすぐに解ける
function setCpu(on){if(!on&&!U.am())return;const m=U.open();m.cpu=on?1:0;if(on)return;for(const n of new Set(m.L.map(a=>a.n)))if(n!==S().me)disband(n);if(U.am())delete U.am().cp;U.shut()}
Object.assign(U,{form,apply,autoFronts:fronts,cpu,setCpu,leads,mind,disband});
})(globalThis);
