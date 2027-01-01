// 方面軍のデータと、作る・変える・分ける・まとめる・なくす操作。画面にも自動の判断にも依存しない
// 方面軍は「自国の地域の集まり」。兵は持たず、担当する地域にいる兵が、そのまま方面軍の兵力になる
// 担当は地域の側に r.th=方面軍の番号 と書く。だから1つの地域が2つの方面軍に入ることはなく、持ち主が変わると engine.js の own() が消す
// S.ta={v:1, k:次の番号, L:[方面軍], ps:全軍停止, keep:最低限残す国家資金, bd:[決め方,値] 国全体の月間軍事予算, cm:司令官の自動後任, cpu:コンピューターの国も使う, rp:今月の行動, rq:許可待ち, nt:知らせた月, tk:今月自分で動かした地域}
// 方面軍={id,n:国,no,nm,c:色,ld:司令官の将軍id,…SET0 の設定,ps:停止,fx:{地域:固定する兵の数(−1は動かさない)},fr:[前線],ln:[攻撃線],df:[防衛線・後退線],st:戦績,hi:記録,bk:動かした向き}
(function(G){'use strict';const WU=G.WU,M=WU.MAP.reg,{TH:C,POLICY,SET0}=WU,S=()=>WU.S,T=()=>S().t;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),am=()=>S().ta,list=(n=S().me)=>am()?am().L.filter(a=>a.n===n):[],get=id=>am()&&am().L.find(a=>a.id===+id)||null;
const open=()=>S().ta||(S().ta={v:1,k:1,L:[],ps:0,keep:0,bd:[0,0],cm:1,cpu:0,rp:[],rq:[],nt:{},tk:{}});
// 方面軍がなく、ほかの国も使わないなら、データごとなくす
const shut=()=>{if(am()&&!am().L.length&&!am().cpu)delete S().ta};
/* ---- 担当地域と兵 ---- */
const regsOf=a=>WU.regs(a.n).filter(i=>S().R[i].th===a.id),of=i=>get(S().R[i]?.th);
// 地域を受け持たせる(id が0なら、どこにも属さない)。兵は動かない。変わった数を返す
// 自分の手で方面軍から外した地域や、自分だけで取った地域。その月に、勝手に受け持たない
const stay=i=>{const m=S().ta;if(m)(m.nj=m.nj||{})[i]=S().t};
// 降伏・講和・返還で手に入れた地域は、いちばん多く接している方面軍が受け持つ。守備兵のいない土地を残さないため
function adopt(n){const s=S(),m=s.ta;if(!m||!list(n).length)return;const L=WU.regs(n).filter(i=>{const r=s.R[i];return!r.th&&r.tk>=s.t-1&&!(m.nj&&m.nj[i]>=r.tk)}),got={};for(let go=L.length>0;go;){go=false;for(const i of L){if(s.R[i].th)continue;const c={};for(const j of M[i].a){const t=s.R[j].o===n&&s.R[j].th;if(t)c[t]=(c[t]||0)+1}const b=Object.keys(c).sort((p,q)=>c[q]-c[p]||p-q)[0];if(b){s.R[i].th=+b;(got[b]=got[b]||[]).push(i);go=true}}}
 for(const b in got){const a=get(+b);a.ch=1;note(a,`手に入れた${M[got[b][0]].n}${got[b].length>1?`など${got[b].length}地域`:''}を担当に加えた`,'add',got[b][0])}if(m.nj)for(const i in m.nj)if(m.nj[i]<s.t-1)delete m.nj[i];if(Object.keys(got).length&&WU.army.dirty)WU.army.dirty()}
function assign(L,id,n=S().me){const a=id?get(id):null;if(id&&(!a||a.n!==n))return 0;let k=0;const old=new Set();for(const i of L){const r=S().R[i];if(!r||r.o!==n||(r.th||0)===(id||0))continue;if(r.th)old.add(r.th);if(id)r.th=id;else{delete r.th;stay(i)}k++}
 if(k&&WU.army.refresh)for(const q of[...old,id]){const b=q&&get(q);if(b){for(const i in b.fx)if(S().R[i].th!==b.id)delete b.fx[i];WU.army.refresh(b)}}return k}
// 国 n の部隊のある所すべて。[入れ物,地域(海の上は−1),種類 r:自国 g:他国の領土 mv:移動中 sea:海の上]
function* units(n){const s=S();for(let i=0;i<s.R.length;i++)if(s.R[i].o===n)yield[s.R[i],i,'r'];for(const g of s.gs)if(g.n===n)yield[g,g.i,'g'];for(const f of s.mv)if(f.n===n)yield[f,f.q&&f.t<=s.t?-1:f.j,f.q?'sea':'mv']}
// 兵力のまとめ。m:担当地域にいる兵 front:前線 rear:後方 mv:向かっている兵 use:今月動ける兵 w:負傷 rg:地域の数。予備と充足率は armyAI.js の plan が出す
function force(a){const s=S(),o={m:0,front:0,rear:0,mv:0,use:0,w:0,rg:0};if(!a)return o;const F=new Set(a.fr.flatMap(f=>f.R));for(const i of regsOf(a)){const r=s.R[i];o.rg++;o.m+=r.m;o.w+=r.w;o.use+=Math.max(0,r.m-r.fm);F.has(i)?o.front+=r.m:o.rear+=r.m}for(const f of s.mv)if(f.n===a.n&&f.j>=0&&s.R[f.j].th===a.id)o.mv+=f.m;return o}
// 国全体。all:総兵力 in:方面軍 idle:未所属の地域
function totals(n=S().me){let all=0,t=0;for(const[h,i,k]of units(n)){all+=h.m;if(i>=0&&k!=='g'&&S().R[i].th&&S().R[i].o===n)t+=h.m}return{all,in:t,idle:all-t}}
/* ---- 将軍 ---- */
const gen=(n,id)=>id?WU.gens(n).find(g=>g.id===id)||null:null,fit=g=>!!g&&g.h<=T()&&!g.tn; // 負傷と修行のあいだは指揮をとれない
const leader=a=>gen(a.n,a.ld),duty=(id,n=S().me)=>list(n).find(a=>a.ld===id)||null;
const skill=g=>g.lv*10+Math.min(20,g.w)*.8+(g.k||0)*2+(g.pa||[]).length*4+(g.b?g.w/g.b*6:0),suit=(g,a)=>{const t=g.tr,at=a&&POLICY[a.pol].atk>1;return skill(g)+(at?(t==='assault'?10:t==='city'?4:0):t==='guard'?12:t==='people'?6:0)+(t==='supply'?6:0)+(fit(g)?0:-15)};
// 司令官は、1人が1つの方面軍だけ。ほかの方面軍の司令官なら、そちらを外す
function setLead(id,g){const a=get(id);if(!a||g&&!gen(a.n,g))return false;if(g){const d=duty(g,a.n);if(d&&d!==a)d.ld=0}a.ld=g||0;delete a.lz;return true}
const spareGen=(n,a)=>WU.gens(n).filter(g=>fit(g)&&!duty(g.id,n)).sort((p,q)=>suit(q,a)-suit(p,a)||p.id-q.id)[0]||null;
// 司令官の効果 {p:戦力,l:損害,fee:移動費}。at:攻めるか(省くと特性を数えない)
function leadOf(g,at){const L=C.lead;if(!fit(g))return{p:0,l:0,fee:0};const t=g.tr,on=at===true?t==='assault':at===false?t==='guard':false;return{p:Math.min(L.max,L.p*g.lv+Math.min(L.wmax,g.w*L.win)+(on?L.tr:0)),l:Math.min(L.lmax,L.l*g.lv+(t==='supply'?.005:0)),fee:Math.min(L.fmax,L.fee*g.lv+(t==='supply'?.02:0))}}
// 戦いのとき engine.js から呼ばれる。L:[[地域,人数],…] sel:部隊を率いている将軍(その人の分は、戦闘のほうで数える)
function boss(n,L,sel,at){let t=0,p=0,l=0;for(const[i,m]of L){t+=m;const r=S().R[i],a=r.th&&r.o===n&&get(r.th),g=a&&leader(a);if(!g||g===sel)continue;const e=leadOf(g,at);p+=m*e.p;l+=m*e.l}return t>0&&(p>0||l>0)?{p:p/t,l:l/t}:null}
/* ---- 作る・なくす ---- */
const free0=(L,max=99)=>{for(let k=1;k<=max;k++)if(!L.includes(k))return k;return max},clean1=(s,d)=>{s=String(s??'').replace(/[\u0000-\u001f<>&"'`]/g,'').trim().slice(0,16);return s||d};
// 担当地域が、国の真ん中から見てどちらにあるかで名前を決める。同じ名前があれば番号を付ける
function nameFor(L,n=S().me,skip){const used=list(n).filter(a=>a.id!==skip).map(a=>a.nm),all=WU.regs(n),turn=x=>((x+540)%360+360)%360-180,cap=S().N[n].cap,x0=cap>=0?M[cap].x:M[all[0]].x,mid=Q=>{let x=0,y=0;for(const i of Q){x+=turn(M[i].x-x0);y+=M[i].y}return[x/Q.length,y/Q.length]};if(!L.length)return'方面軍';
 const[a,b]=mid(all),[c,d]=mid(L);let w=0,h=0;for(const i of all){w+=Math.abs(turn(M[i].x-x0)-a);h+=Math.abs(M[i].y-b)}w=w/all.length||1;h=h/all.length||1;const u=(c-a)/w,v=(d-b)/h,z=Math.hypot(u,v)<.45?'中部':Math.abs(u)>Math.abs(v)*2?(u>0?'東部':'西部'):Math.abs(v)>Math.abs(u)*2?(v<0?'北部':'南部'):(v<0?'北':'南')+(u>0?'東':'西')+'部';
 for(let k=1;;k++){const s=(k>1?`第${k}`:'')+z+'方面軍';if(!used.includes(s))return s}}
function create(n=S().me,o={}){open();if(list(n).length>=C.max)return null;const no=o.no||free0(list(n).map(a=>a.no)),L=(o.R||[]).filter(i=>S().R[i]&&S().R[i].o===n),s=am(),a={id:s.k++,n,no,nm:clean1(o.nm,nameFor(L,n)),c:o.c??(no-1)%WU.ACOLOR.length,ld:0,...JSON.parse(JSON.stringify(SET0)),ps:0,fx:{},fr:[],ln:[],df:[],st:{b:0,w:0,l:0,kd:0,ls:0,ek:0,tk:0,lo:0,mo:0},hi:[],bk:{},sy:T()};
 for(const k in SET0)if(o[k]!==undefined)a[k]=o[k];s.L.push(a);if(o.ld)setLead(a.id,o.ld);assign(L,a.id,n);return a}
// 解散。地域は未所属に戻り、兵と将軍はその場に残る
function remove(id){const a=get(id);if(!a)return false;for(const r of S().R)if(r.th===a.id)delete r.th;const s=am();s.L=s.L.filter(x=>x!==a);s.rq=s.rq.filter(q=>q.a!==a.id);shut();return true}
// 地域 L を、同じ設定の新しい方面軍へ分ける
function split(id,L,o={}){const a=get(id);L=a?L.filter(i=>S().R[i].th===a.id):[];if(!L.length||L.length>=regsOf(a).length)return null;const q={};for(const k in SET0)q[k]=JSON.parse(JSON.stringify(a[k]));const b=create(a.n,{...q,...o});if(!b)return null;assign(L,b.id,a.n);if(!o.nm)b.nm=nameFor(L,a.n,b.id);return b}
// from を id にまとめる。前線・攻撃線・防衛線・戦績も引き継ぐ
function merge(id,from){const a=get(id),b=get(from);if(!a||!b||a===b||a.n!==b.n)return false;const mv={};for(const k of['fr','ln','df'])for(const x of b[k]){const o=x.id;x.id=am().k++;mv[k+o]=x.id}for(const l of b.ln)if(l.f)l.f=mv['fr'+l.f]||0;for(const k of['fr','ln','df'])a[k].push(...b[k]);a.ln=a.ln.slice(0,C.lmax);a.df=a.df.slice(0,C.dmax);Object.assign(a.fx,b.fx);for(const k in b.st)a.st[k]=(a.st[k]||0)+b.st[k];if(!a.ld&&b.ld){const g=b.ld;b.ld=0;a.ld=g}
 const L=regsOf(b);b.fr=[];b.ln=[];for(const i of L)S().R[i].th=a.id;note(a,`${b.nm}をまとめた`);remove(b.id);WU.army.refresh?.(a);return true}
// 地域 i に置く兵を決める。−1:いまの兵を動かさない 0:決めない 1以上:この人数より減らさない
const fix=(i,v)=>{const a=of(i);if(!a)return false;if(v)a.fx[i]=v;else delete a.fx[i];return true};
const setPolicy=(x,p)=>{if(!POLICY[p])return false;x.pol=p;return true},paused=a=>!!(am()&&am().ps&&a.n===S().me||a.ps);
/* ---- 予算 ---- */
// base:{mo:月初めの資金,inc:毎月の収入}。上限のないときは Infinity
const bmax=(b,B)=>!b||!b[0]?Infinity:b[0]===1?b[1]:Math.max(0,(b[0]===2?B.inc:B.mo)*b[1]/100);
// 今月の使った額 d:徴兵 a:攻撃 v:移動 s:合計。月が変わると0から
const used=x=>{if(!x.us||x.us.t!==T())x.us={t:T(),d:0,a:0,v:0,s:0};return x.us},spentOf=(x,t=T())=>x.us&&x.us.t===t?x.us:{t,d:0,a:0,v:0,s:0};
const base=n=>{const u=am()&&am().bs;return u&&u.t===T()&&u.n===n?u:{t:T(),n,mo:S().N[n].mo,inc:Math.max(0,WU.income(n).base)}};
// 方面軍 a が、いま使える資金。方面軍の上限・国全体の上限・残す資金のどれも超えない。key:首都を守る行動だけは、残す資金を取りくずしてよい
function room(a,key){const B=base(a.n),mo=S().N[a.n].mo,me=a.n===S().me;if(key)return Math.max(0,mo);let r=Math.min(mo-Math.max(me?am().keep:0,a.ke||0),bmax(a.bd,B)-spentOf(a).s);if(me)r=Math.min(r,bmax(am().bd,B)-spentOf(am()).s);return Math.max(0,r)}
function pay(a,k,c){if(!(c>0))return;for(const x of a.n===S().me?[a,am()]:[a]){const u=used(x);u[k]+=c;u.s+=c}a.st.mo=Math.round((a.st.mo||0)+c)}
/* ---- 記録 ---- */
function note(a,x,kind='',i){if(a.n!==S().me)return;a.hi.push([T(),x]);if(a.hi.length>C.hist)a.hi.splice(0,a.hi.length-C.hist);const L=am().rp;L.push({a:a.id,x,k:kind,...(i>=0?{i}:{})});if(L.length>C.rep*2)L.splice(0,L.length-C.rep*2)}
// 大事な知らせ。同じ件は、しばらく出さない。「月の報告」に載る
function alarm(key,x){const s=am();if(T()-(s.nt[key]??-99)<C.note.again)return false;s.nt[key]=T();(s.al=s.al||[]).push({t:T(),x});if(s.al.length>20)s.al.shift();return true}
// 戦いで方面軍ごとに [出した兵,失った兵] を数える。engine.js から呼ばれる
function book(o,i,n,m,l){const r=S().R[i];if(!r.th||r.o!==n)return;const x=o[r.th]=o[r.th]||[0,0];x[0]+=m;x[1]+=l}
function fought(res,A,D){const me=S().me;
 for(const[o,won,cas,at]of[[A,res.win,res.cas.a,1],[D,!res.win,res.cas.d,0]]){const T0=cas.reduce((a,b)=>a+b,0)||1;for(const id in o){const a=get(id);if(!a)continue;const[m,l]=o[id];if(m<1)continue;a.st.b++;won?a.st.w++:a.st.l++;a.st.ls+=l;a.st.kd+=Math.round(l*cas[0]/T0);const ek=Math.round((at?res.lossD:res.lossA)*Math.min(1,m/Math.max(1,at?res.am:res.dm)));a.st.ek+=ek;if(at&&res.took&&res.to===a.n)a.st.tk++;if(!at&&res.took)a.st.lo=(a.st.lo||0)+1;
   if(a.n===me){if(!at)note(a,`${M[res.t].n}で${WU.nm(res.a)}の攻撃を${won?'退けた':'受けて敗れた'}(損害${WU.fmt(l)}人)`,won?'dw':'dl',res.t);const q=am().rb=am().rb||[];q.push([a.id,res.t,at,won?1:0,res.took?1:0,l,m,ek]);if(q.length>200)q.shift();if(l>=1000&&l>=m*C.note.crush)alarm('big'+a.id,`${a.nm}が${M[res.t].n}の戦いで大きな損害を受けた(${WU.fmt(l)}人)`)}}}
 const top=o=>Object.keys(o).filter(id=>get(id)).sort((p,q)=>o[q][0]-o[p][0]).map(Number);if(res.a===me||res.d===me){const L=top(res.a===me?A:D),E=top(res.a===me?D:A);if(L.length)res.army=L;if(E.length)res.foeArmy=E}
 // 取った地域は、いちばん多く兵を出した方面軍が受け持つ。味方へ返した土地や、方面軍の兵が半分に届かない攻撃では、どこにも入れない
 if(res.took&&res.to===res.a&&S().R[res.t].o===res.a){const L=top(A),all=L.reduce((t,id)=>t+A[id][0],0);if(L.length&&all>=(res.am-res.co.reduce((t,z)=>t+z.m,0))*.5){S().R[res.t].th=L[0];get(L[0]).ch=1}else stay(res.t)}
 if(res.took)for(const id in D){const b=get(id);if(b)b.ch=1}}
// 戦い以外で失った兵(反乱・海の上)。k:そのうちの戦死
function lossOf(i,l,k){const a=of(i);if(a){a.st.ls+=l;a.st.kd+=k}}
/* ---- 保存データ ---- */
// 読みこんだデータのつじつまを合わせる。おかしな項目があっても、兵・資金・領土は変えない
function fill(o){if('am'in o)WU.army.migrate(o);const s=o.ta;if(!s||typeof s!=='object'||!Array.isArray(s.L)){delete o.ta;for(const r of o.R)delete r.th;return}
 const num=(x,d,a,b)=>Number.isFinite(+x)?clamp(+x,a,b):d,int=Number.isInteger,seen=new Set(),arr=x=>Array.isArray(x)?x:[];s.rp=arr(s.rp);s.rq=arr(s.rq);s.nt=s.nt||{};s.tk=s.tk||{};s.keep=num(s.keep,0,0,1e12);s.bd=Array.isArray(s.bd)?s.bd:[0,0];s.cm??=1;
 s.L=s.L.filter(a=>a&&int(a.id)&&a.id>0&&!seen.has(a.id)&&o.N[a.n]&&seen.add(a.id));const led=new Set();
 for(const a of s.L){a.nm=clean1(a.nm,'方面軍');a.c=int(a.c)?Math.abs(a.c)%WU.ACOLOR.length:0;for(const k in SET0)if(a[k]===undefined)a[k]=JSON.parse(JSON.stringify(SET0[k]));if(!POLICY[a.pol])a.pol='bal';a.au=num(a.au,1,0,4);a.rv=num(a.rv,C.rv,0,C.rvmax);a.sup=num(a.sup,1,0,3);a.gar=num(a.gar,300,0,1e7);if(!Array.isArray(a.bd))a.bd=SET0.bd.slice();a.dr=num(a.dr,0,0,2);a.drm=num(a.drm,SET0.drm,0,1e7);
  a.st={b:0,w:0,l:0,kd:0,ls:0,ek:0,tk:0,lo:0,mo:0,...a.st};a.hi=arr(a.hi);a.bk=a.bk||{};const fx=a.fx&&typeof a.fx==='object'?a.fx:{};a.fx={};for(const i in fx)if(M[i]&&Number.isFinite(fx[i]))a.fx[i]=fx[i];const G=(o.G&&o.G[a.n]||[]).map(g=>g.id);if(a.ld&&(!G.includes(a.ld)||led.has(a.ld)))a.ld=0;if(a.ld)led.add(a.ld);
  const own=x=>x&&int(x.id)&&!seen.has(x.id)&&seen.add(x.id),rg=L=>arr(L).filter((i,k,Q)=>M[i]&&Q.indexOf(i)===k);a.fr=arr(a.fr).filter(own);a.ln=arr(a.ln).filter(own);a.df=arr(a.df).filter(own);
  for(const f of a.fr){f.nm=clean1(f.nm,'前線');f.o=arr(f.o).filter(z=>o.N[z]);f.R=rg(f.R);f.no=rg(f.no);if(f.pol&&!POLICY[f.pol])f.pol='';f.pr=num(f.pr,2,1,3)}
  a.ln=a.ln.filter(l=>WU.GOALS[l.g?.k]&&WU.KIND[l.k]);for(const l of a.ln){l.nm=clean1(l.nm,'攻撃線');l.w=rg(l.w);l.g.r=rg(l.g.r);if(l.g.n&&!o.N[l.g.n])l.g.n='';if(!WU.START[l.md])l.md='auto';l.cd=l.cd||{};l.dv=num(l.dv,1,0,4);if(l.f&&!a.fr.some(f=>f.id===l.f))l.f=0;if(!WU.LSTATE[l.s])l.s='plan'}
  a.df=a.df.filter(d=>WU.DLINE[d.k]);for(const d of a.df){d.nm=clean1(d.nm,WU.DLINE[d.k][0]);d.R=rg(d.R);d.min=num(d.min,0,0,1e7)}}
 s.k=Math.max(+s.k||1,...[...seen].map(v=>v+1));const A=new Map(s.L.map(a=>[a.id,a.n]));for(const r of o.R)if(r.th!==undefined&&A.get(r.th)!==r.o)delete r.th;s.rq=s.rq.filter(q=>q&&A.has(q.a));if(!s.L.length&&!s.cpu)delete o.ta}
WU.army=Object.assign(WU.army||{},{am,open,shut,list,get,of,regsOf,assign,adopt,units,force,totals,gen,fit,leader,duty,skill,suit,setLead,spareGen,leadOf,boss,nameFor,create,remove,split,merge,fix,setPolicy,paused,bmax,used,spentOf,base,room,pay,note,alarm,book,fought,lossOf,fill,name:s=>clean1(s,''),clean1,clamp});
})(globalThis);
