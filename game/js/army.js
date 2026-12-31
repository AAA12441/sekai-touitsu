// 軍団のデータと、作る・分ける・まとめる・なくす操作。画面にも自動の判断にも依存しない
// S.am={k:次の番号, L:[軍団], G:[方面軍], ps:全軍停止, keep:最低限残す国家資金, bd:[決め方,値] 国全体の月間軍事予算, en:新兵を加える軍団, cm:指揮官の自動後任, cpu:コンピューターの国も使う, rp:今月の行動, rq:許可待ち, nt:知らせた月, tk:今月自分で動かした地域}
// 軍団={id,n:国,no,nm,c:色,mk:印,ld:軍団長の将軍id,gs:[所属将軍],g:方面軍,bf:方面軍の命令を継承,pol:作戦方針,hm:[担当地域],obj:[{k,r|n}],ox:いまの目標の番号,au:自動化,bd:予算,ov:超過時,ke:残す資金,re:自動再開,sf:安全設定,fp:補充,tg:目標兵力,pr:優先度,ps:停止,st:戦績,hi:記録,…}
// 兵がどこに何人いるかは持たず、部隊に書いてある所属(armyForce.js)から数える
(function(G){'use strict';const WU=G.WU,AF=WU.AF,M=WU.MAP.reg,{ARMY:C,POLICY,GOALS,AUTO,PRESET,SAFE}=WU,S=()=>WU.S,T=()=>S().t;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),am=()=>S().am,list=(n=S().me)=>am()?am().L.filter(a=>a.n===n):[],groups=(n=S().me)=>am()?am().G.filter(g=>g.n===n):[];
const get=id=>am()&&am().L.find(a=>a.id===+id)||null,group=id=>am()&&am().G.find(g=>g.id===+id)||null;
const open=()=>S().am||(S().am={k:1,L:[],G:[],ps:0,keep:0,bd:[0,0],en:0,cm:1,cpu:0,rp:[],rq:[],nt:{},tk:{}});
/* ---- 兵 ---- */
// 国 n の部隊のある所すべて。[入れ物,地域(海の上は−1),種類 r:自国 g:他国の領土 mv:移動中 sea:海の上]
function* units(n){const s=S();for(let i=0;i<s.R.length;i++)if(s.R[i].o===n)yield[s.R[i],i,'r'];for(const g of s.gs)if(g.n===n)yield[g,g.i,'g'];for(const f of s.mv)if(f.n===n)yield[f,f.q&&f.t<=s.t?-1:f.j,f.q?'sea':'mv']}
// 軍団ごとの、いる所と人数。{番号:{m:合計,mv:移動中,w:負傷,f:動ける兵,at:[[地域,人数,動ける人数,種類,入れ物]]}}
function census(n=S().me){const o={};for(const a of list(n))o[a.id]={m:0,mv:0,w:0,f:0,at:[]};
 for(const[h,i,k]of units(n)){if(h.ar)for(const id in h.ar){const x=o[id];if(!x)continue;const m=h.ar[id],f=k==='mv'||k==='sea'&&h.t>S().t?0:AF.movA(h,id);x.m+=m;x.f+=f;if(k==='mv'||k==='sea')x.mv+=m;x.at.push([i,m,f,k,h])}if(h.wa)for(const id in h.wa)if(o[id])o[id].w+=h.wa[id]}
 for(const id in o)o[id].at.sort((a,b)=>b[1]-a[1]);return o}
const force=id=>census(get(id)?.n)[id]||{m:0,mv:0,w:0,f:0,at:[]};
// 国全体の合計。all:総兵力 in:軍団 idle:未所属
function totals(n=S().me){let all=0,idle=0;for(const[h]of units(n)){all+=h.m;idle+=AF.free(h)}return{all,idle,in:all-idle}}
// 主力のいる地域。陸の上にいる兵がいちばん多い所
const main=c=>{const x=c.at.find(a=>a[3]==='r'||a[3]==='g')||c.at[0];return x?x[0]:-1};
// 地域 i で、軍団 id(0なら未所属)の兵を to(0なら未所属)へ移す。兵はその場から動かない
function assign(i,k,to,id=0,n=S().me){if(to&&(!get(to)||get(to).n!==n)||id===to)return 0;const h=WU.troop(i,n);if(!h||!h.m||h.m<1)return 0;return AF.hand(h,id,to,Math.floor(k))}
// 移動中・海の上の部隊 f の所属を変える
const assignF=(f,k,to,id=0)=>f.n===S().me&&(!to||get(to))&&id!==to?AF.hand(f,id,to,Math.floor(k)):0;
// いくつかの地域の未所属を、割合 p だけまとめて加える
const enlistAll=(L,to,p=1,n=S().me)=>L.reduce((t,i)=>t+assign(i,Math.floor(AF.free(WU.troop(i,n))*p),to,0,n),0);
// 所属をすべて to へ移す。負傷兵も
function moveAll(id,to,n){for(const[h]of units(n)){if(h.ar&&h.ar[id])AF.hand(h,id,to);if(h.wa&&h.wa[id]){if(to)h.wa[to]=(h.wa[to]||0)+h.wa[id];delete h.wa[id];if(AF.none(h.wa))delete h.wa}}}
// 徴兵した兵。新兵を加える軍団を決めてあれば、そこへ入れる
function enrol(n,i,c){const a=am()&&get(am().en);if(a&&a.n===n)assign(i,c,a.id,0,n)}
/* ---- 将軍 ---- */
const gen=(n,id)=>id?WU.gens(n).find(g=>g.id===id)||null:null;
// 指揮をとれるか。負傷・修行・捕虜のあいだは、いても効果がない
const fit=g=>!!g&&g.h<=T()&&!g.tn;
const leader=a=>gen(a.n,a.ld),chief=g=>gen(g.n,g.ld);
// 将軍 id の役目。{a:軍団長をしている軍団,g:司令官をしている方面軍,m:所属している軍団}
const duty=(id,n=S().me)=>({a:list(n).find(a=>a.ld===id)||null,g:groups(n).find(g=>g.ld===id)||null,m:list(n).find(a=>a.gs.includes(id))||null});
// 将軍の向き。軍団を任せるときの点数
const skill=g=>g.lv*10+Math.min(20,g.w)*.8+(g.k||0)*2+(g.pa||[]).length*4+(g.b?g.w/g.b*6:0),suit=(g,a)=>{const p=a&&a.pol,t=g.tr;return skill(g)+(p==='def'||p==='order'||p==='res'?(t==='guard'?12:t==='people'?8:0):t==='assault'?10:t==='city'&&p==='cap'?12:t==='supply'?6:0)+(fit(g)?0:-15)};
// 軍団長や司令官を決める。将軍は、同時に1つの役目だけ
function setLead(a,id,isG){const x=isG?group(a):get(a);if(!x)return false;if(id&&!gen(x.n,id))return false;if(id){const d=duty(id,x.n);if(d.a&&d.a!==x)d.a.ld=0;if(d.g&&d.g!==x)d.g.ld=0;for(const y of list(x.n))if(y!==x)y.gs=y.gs.filter(q=>q!==id);if(!isG&&!x.gs.includes(id))x.gs.push(id)}x.ld=id||0;delete x.lz;return true}
function join(a,id,on=true){const x=get(a);if(!x||!gen(x.n,id))return false;const d=duty(id,x.n);if(!on){x.gs=x.gs.filter(q=>q!==id);if(x.ld===id)x.ld=0;return true}if(d.g)d.g.ld=0;if(d.a&&d.a!==x)d.a.ld=0;for(const y of list(x.n))y.gs=y.gs.filter(q=>q!==id);x.gs.push(id);return true}
// 役目のない将軍のうち、いちばん向いた1人
const spareGen=(n,a,L=WU.gens(n))=>L.filter(g=>fit(g)&&!duty(g.id,n).a&&!duty(g.id,n).g&&(!duty(g.id,n).m||duty(g.id,n).m===a)).sort((p,q)=>(a&&a.gs.includes(q.id)?30:0)+suit(q,a)-(a&&a.gs.includes(p.id)?30:0)-suit(p,a))[0]||null;
// 軍団長の統率の効果 {p:戦力,l:損害,fee:移動費}。at:攻めるか(省くと特性を数えない)
function leadOf(g,at){const L=C.lead;if(!fit(g))return{p:0,l:0,fee:0};const t=g.tr,on=at===true?t==='assault':at===false?t==='guard':false;
 return{p:Math.min(L.max,L.p*g.lv+Math.min(L.wmax,g.w*L.win)+(on?L.tr:0)),l:Math.min(L.lmax,L.l*g.lv+(t==='supply'?.005:0)),fee:Math.min(L.fmax,L.fee*g.lv+(t==='supply'?.02:0))}}
// 軍団 a が受ける効果。軍団長の分と、弱い方面軍司令官の分。sel:いま自分で部隊を率いている将軍(その人の分は、戦闘のほうで数えるので付けない)
function effect(a,at,sel){const g=leader(a),h=a.g&&group(a.g),c=h&&chief(h),x=g&&g!==sel?leadOf(g,at):{p:0,l:0,fee:0},y=c&&c!==sel&&c!==g?leadOf(c,at):{p:0,l:0,fee:0},k=C.lead.group;return{p:x.p+y.p*k,l:x.l+y.l*k,fee:x.fee+y.fee*k}}
// 戦いのとき engine.js から呼ばれる。L:その国の部隊の内訳
AF.boss=(n,L,sel,at)=>{if(!am())return null;let t=0,p=0,l=0;for(const f of L){t+=f.m;for(const id in f.ar||{}){const a=get(id);if(!a)continue;const e=effect(a,at,sel);p+=f.ar[id]*e.p;l+=f.ar[id]*e.l}}return t>0&&(p>0||l>0)?{p:p/t,l:l/t}:null};
/* ---- 作る・なくす ---- */
const newBud=()=>({t:[0,0],d:[0,0],a:[0,0],v:[0,0]}),free0=(L,max=99)=>{for(let k=1;k<=max;k++)if(!L.includes(k))return k;return max};
const clean1=(s,d)=>{s=String(s??'').replace(/[\u0000-\u001f<>&"'`]/g,'').trim().slice(0,16);return s||d};
function create(n=S().me,o={}){const s=open();if(list(n).length>=C.max)return null;const no=o.no||free0(list(n).map(a=>a.no)),a={id:s.k++,n,no,nm:clean1(o.nm,`第${no}軍団`),c:o.c??(no-1)%WU.ACOLOR.length,mk:o.mk??(no-1)%WU.AMARK.length,ld:0,gs:[],g:0,bf:1,pol:POLICY[o.pol]?o.pol:'def',hm:o.hm||[],obj:o.obj||[],ox:0,au:{...PRESET[o.pre||'semi'][2]},bd:newBud(),ov:'def',ke:0,re:1,sf:{...SAFE},fp:'idle',tg:0,pr:2,ps:0,st:{b:0,w:0,l:0,kd:0,ls:0,ek:0,tk:0},hi:[],cd:{},us:{t:-1},sy:S().t};
 s.L.push(a);if(o.ld)setLead(a.id,o.ld);if(o.g)setGroup(a.id,o.g);if(!am().en&&o.en)am().en=a.id;return a}
// 解散。兵と将軍はその場に残り、未所属に戻る。1つの目標や命令も残さない
function remove(id){const a=get(id);if(!a)return false;moveAll(a.id,0,a.n);const s=am();s.L=s.L.filter(x=>x!==a);if(s.en===a.id)s.en=0;s.rq=s.rq.filter(q=>q.a!==a.id);for(const g of s.G)if(g.cl)for(const t in g.cl)if(g.cl[t]===a.id)delete g.cl[t];if(!s.L.length&&!s.G.length&&!s.cpu)delete S().am;return true}
// id の兵を k 人(地域ごとに同じ割合で)、新しい軍団へ分ける
function split(id,p=.5,o={}){const a=get(id);if(!a)return null;const b=create(a.n,{pol:a.pol,...o});if(!b)return null;for(const k of['au','bd','sf'])b[k]=JSON.parse(JSON.stringify(a[k]));Object.assign(b,{hm:a.hm.slice(),obj:JSON.parse(JSON.stringify(a.obj)),fp:a.fp,ov:a.ov,ke:a.ke,g:a.g,bf:a.bf,tg:Math.round(a.tg*p)});a.tg=Math.round(a.tg*(1-p));for(const[h]of units(a.n))if(h.ar&&h.ar[id])AF.hand(h,a.id,b.id,Math.floor(h.ar[id]*p));return b}
// b を a にまとめる。戦績も足す
function unite(id,from){const a=get(id),b=get(from);if(!a||!b||a===b||a.n!==b.n)return false;moveAll(b.id,a.id,a.n);for(const q of b.gs)if(!a.gs.includes(q))a.gs.push(q);if(!a.ld)a.ld=b.ld;b.gs=[];b.ld=0;for(const k in b.st)a.st[k]=(a.st[k]||0)+b.st[k];a.tg+=b.tg;a.hm=[...new Set([...a.hm,...b.hm])];note(a,`${b.nm}を統合した`);return remove(b.id)}
const setGroup=(id,g)=>{const a=get(id),h=g?group(g):null;if(!a||g&&(!h||h.n!==a.n))return false;a.g=h?h.id:0;return true};
function createGroup(n=S().me,o={}){const s=open();if(groups(n).length>=C.gmax)return null;const no=free0(groups(n).map(g=>g.no)),g={id:s.k++,n,no,nm:clean1(o.nm,`第${no}方面軍`),c:o.c??(no*3)%WU.ACOLOR.length,ld:0,pol:POLICY[o.pol]?o.pol:'auto',obj:o.obj||[],ox:0,bd:[0,0],pr:2,at0:-1,sf:{ret:.35},ps:0,cl:{},us:{t:-1,v:0},hi:[]};s.G.push(g);if(o.ld)setLead(g.id,o.ld,true);return g}
function removeGroup(id){const g=group(id);if(!g)return false;for(const a of am().L)if(a.g===g.id)a.g=0;am().G=am().G.filter(x=>x!==g);if(!am().L.length&&!am().G.length&&!am().cpu)delete S().am;return true}
const inCorps=(n,id)=>list(n).some(a=>a.gs.includes(id));
const armiesOf=g=>list(g.n).filter(a=>a.g===g.id);
/* ---- 命令と設定 ---- */
// いま従う方針と目標。方面軍に入り、命令を継承していれば、方面軍のもの。手動指揮の軍団は、いつも自分のもの
const under=a=>a.g&&a.bf&&a.pol!=='hand'?group(a.g):null,plan=a=>{const g=under(a),x=g||a;return{pol:x.pol,obj:x.obj,ox:x.ox||0,by:g}};
const goalX=o=>o.r!==undefined?`${M[o.r].n}${o.k==='occ'?'を占領':o.k==='def'?'を守る':o.k==='move'?'へ移動':'へ集結'}`:o.n?`${WU.nm(o.n)}${o.k==='nat'?'の全土を攻略':o.k==='cap'?'の首都を攻略':o.k==='line'?'との国境を守る':'を支援'}`:GOALS[o.k].n;
const goodGoal=o=>{const g=o&&GOALS[o.k];return!!g&&(g.on==='r'?!!M[o.r]:g.on==='n'?!!S().N[o.n]:true)};
// 目標を決める。宣戦はしない。交戦していない相手なら、開戦するまで近くで待つ
function setGoals(x,L){x.obj=L.filter(goodGoal).slice(0,8).map(o=>({k:o.k,...(o.r!==undefined?{r:o.r}:{}),...(o.n?{n:o.n}:{})}));x.ox=0;x.cd={};delete x.dn;x.b0=undefined;x.cl&&(x.cl={});if(am())am().rq=am().rq.filter(q=>q.a!==x.id)}
const setPolicy=(x,p)=>{if(!POLICY[p])return false;x.pol=p;delete x.dn;return true},setPreset=(a,k)=>{a.au={...PRESET[k][2]}},presetOf=a=>Object.keys(PRESET).find(k=>Object.keys(AUTO).every(q=>!!a.au[q]===!!PRESET[k][2][q]))||'';
const paused=a=>!!(am()&&am().ps&&a.n===S().me||a.ps||a.g&&group(a.g)?.ps);
/* ---- 予算 ---- */
// base:{mo:手持ちの資金,inc:毎月の収入}。上限のないときは Infinity
const bmax=(b,base)=>!b||!b[0]?Infinity:b[0]===1?b[1]:Math.max(0,(b[0]===2?base.inc:base.mo)*b[1]/100);
// 今月の使った額の入れ物。月が変わると0から
const used=x=>{if(!x.us||x.us.t!==T())x.us={t:T(),d:0,a:0,v:0,s:0};return x.us};
const base=n=>{const x=S().N[n],u=am()&&am().bs;return u&&u.t===T()&&u.n===n?u:{t:T(),n,mo:x.mo,inc:Math.max(0,WU.income(n).base)}};
// 軍団 a が、種類 k(d徴兵 a攻撃 v移動)に、いま使える資金。方面軍と国の上限も同時に見るが、使った額はそれぞれ1回だけ足す
// key:首都や領土を守る行動。軍団と国の残す資金を取りくずしてよい
function room(a,k,key){const B=base(a.n),u=used(a),h=a.g&&group(a.g),mo=S().N[a.n].mo,kp=a.n===S().me?am().keep:0,free=key===2?mo:key&&a.ov==='def'?mo-kp*.5:mo-Math.max(kp,a.ke||0);let r=free;if(!(key&&a.ov==='def'||key===2&&a.cpu))r=Math.min(r,bmax(a.bd.t,B)-u.s,bmax(a.bd[k],B)-u[k]);if(h&&key!==2)r=Math.min(r,bmax(h.bd,B)-used(h).s);if(a.n===S().me&&key!==2)r=Math.min(r,bmax(am().bd,B)-used(am()).s);return Math.max(0,r)}
function pay(a,k,c){if(!(c>0))return;const h=a.g&&group(a.g);for(const x of[a,...(h?[h]:[]),...(a.n===S().me?[am()]:[])]){const u=used(x);u[k]+=c;u.s+=c}a.st.mo=Math.round((a.st.mo||0)+c)}
/* ---- 記録 ---- */
function note(a,x,kind='',i){if(a.n!==S().me)return;a.hi.push([T(),x]);if(a.hi.length>C.hist)a.hi.splice(0,a.hi.length-C.hist);const L=am().rp;L.push({a:a.id,x,k:kind,...(i>=0?{i}:{})});if(L.length>C.rep*2)L.splice(0,L.length-C.rep*2)}
// 戦いのあと engine.js から呼ばれる。攻めた側と守った側の、軍団ごとの [出した兵,失った兵]
function fought(res,A,D){for(const[o,won,cas,at]of[[A,res.win,res.cas.a,1],[D,!res.win,res.cas.d,0]]){const T0=cas.reduce((a,b)=>a+b,0)||1;for(const id in o){const a=get(id);if(!a)continue;const[m,l]=o[id];if(m<1)continue;a.st.b++;won?a.st.w++:a.st.l++;a.st.ls+=l;a.st.kd+=Math.round(l*cas[0]/T0);a.lb=[T(),l,m,won?1:0];const sh=m/Math.max(1,at?res.am:res.dm);a.st.ek+=Math.round((at?res.lossD:res.lossA)*Math.min(1,sh));if(at&&res.took&&res.to===a.n)a.st.tk++;if(a.n===S().me){if(!at)note(a,`${M[res.t].n}で${WU.nm(res.a)}の攻撃を${won?'退けた':'受けて敗れた'}(損害${WU.fmt(l)}人)`,won?'dw':'dl',res.t);am().rb=am().rb||[];am().rb.push([a.id,res.t,at,won?1:0,res.took?1:0,l,m]);if(am().rb.length>200)am().rb.shift();if(l>=1000&&l>=m*.45)alarm('big'+a.id,`${a.nm}が${M[res.t].n}の戦いで大きな損害を受けた(${WU.fmt(l)}人)`)}}}
 if(res.a===S().me||res.d===S().me){const n=res.a,L=Object.keys(res.a===S().me?A:D).map(get).filter(Boolean).sort((p,q)=>(res.a===S().me?A:D)[q.id][0]-(res.a===S().me?A:D)[p.id][0]);if(L.length)res.army=L.map(a=>a.id);const E=Object.keys(res.a===S().me?D:A).map(get).filter(Boolean);if(E.length)res.foeArmy=E.map(a=>a.id)}}
// 戦い以外で失った兵(反乱・海の上)。k:そのうちの戦死
function lossOf(f,k){for(const id in f.ar||{}){const a=get(id);if(a){a.st.ls+=f.ar[id];a.st.kd+=Math.round(k*f.ar[id]/Math.max(1,f.m))}}}
// 大事な知らせ。同じ件は、しばらく出さない。「月の報告」に載る
function alarm(key,x,w=[]){const s=am();if(T()-(s.nt[key]??-99)<C.note.again)return false;s.nt[key]=T();(s.al=s.al||[]).push({t:T(),x});if(s.al.length>20)s.al.shift();return true}
/* ---- 保存データ ---- */
// 読みこんだデータのつじつまを合わせる。おかしな項目があっても、兵の数は変えない
function fill(o){const s=o.am;if(!s||typeof s!=='object'||!Array.isArray(s.L)){delete o.am;for(const h of[...o.R,...(o.gs||[]),...(o.mv||[])])AF.drop(h);return}
 s.G=Array.isArray(s.G)?s.G:[];s.rp=s.rp||[];s.rq=s.rq||[];s.nt=s.nt||{};s.tk=s.tk||{};s.keep=+s.keep||0;s.bd=s.bd||[0,0];s.cm??=1;const seen=new Set(),ok=x=>x&&Number.isInteger(x.id)&&!seen.has(x.id)&&o.N[x.n]&&seen.add(x.id);s.L=s.L.filter(ok);s.G=s.G.filter(ok);s.k=Math.max(+s.k||1,...[...seen].map(v=>v+1));
 for(const g of s.G){g.obj=(g.obj||[]).filter(q=>q&&GOALS[q.k]);g.pol=POLICY[g.pol]?g.pol:'auto';g.bd=g.bd||[0,0];g.cl=g.cl||{};g.sf=g.sf||{ret:.35};g.hi=g.hi||[];g.nm=clean1(g.nm,'方面軍')}
 const used=new Set();for(const x of[...s.L,...s.G]){const G=(o.G&&o.G[x.n]||[]).map(g=>g.id);if(x.ld&&(!G.includes(x.ld)||used.has(x.ld)))x.ld=0;if(x.ld)used.add(x.ld)}
 for(const a of s.L){a.nm=clean1(a.nm,'軍団');a.pol=POLICY[a.pol]?a.pol:'def';a.obj=(a.obj||[]).filter(q=>q&&GOALS[q.k]);a.au={...PRESET.semi[2],...a.au};a.sf={...SAFE,...a.sf};a.bd={...newBud(),...a.bd};a.st={b:0,w:0,l:0,kd:0,ls:0,ek:0,tk:0,...a.st};a.hi=a.hi||[];a.cd=a.cd||{};a.hm=(a.hm||[]).filter(i=>M[i]);a.fp=WU.FILL[a.fp]?a.fp:'idle';a.gs=(a.gs||[]).filter((q,i,L)=>L.indexOf(q)===i);if(a.g&&!s.G.some(g=>g.id===a.g&&g.n===a.n))a.g=0}
 const A=new Map(s.L.map(a=>[String(a.id),a.n])),fix=(h,n)=>{for(const k of['ar','af','wa'])if(h[k])for(const id in h[k])if(A.get(id)!==n||!(h[k][id]>0))delete h[k][id];AF.fix(h);if(h.ar&&AF.none(h.ar))delete h.ar;if(h.wa&&AF.none(h.wa))delete h.wa};o.R.forEach(r=>fix(r,r.o));for(const h of[...(o.gs||[]),...(o.mv||[])])fix(h,h.n);
 if(s.en&&!A.has(String(s.en)))s.en=0;s.rq=s.rq.filter(q=>A.has(String(q.a)))}
WU.army=Object.assign(WU.army||{},{am,open,list,groups,get,group,units,census,force,totals,main,assign,assignF,enlistAll,enrol,gen,fit,leader,chief,duty,skill,suit,setLead,join,spareGen,leadOf,effect,create,remove,split,unite,setGroup,createGroup,removeGroup,armiesOf,inCorps,under,plan,goalX,goodGoal,setGoals,setPolicy,setPreset,presetOf,paused,bmax,used,base,room,pay,note,fought,lossOf,alarm,fill,name:s=>clean1(s,''),clamp});
})(globalThis);
