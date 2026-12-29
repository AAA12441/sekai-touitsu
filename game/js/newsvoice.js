// 新聞の「街の声」を選ぶ。声の一覧は newslines.js。立場が片寄らないように選び、名前は載せず、地域と仕事だけを添える
(function(G){'use strict';const WU=G.WU,{M,nm}=WU,N=WU.news,T=N.lines,S=()=>WU.S,me=()=>WU.S.me,P=i=>M[i].n;
const LAST=['hawk','dove','tired','life'],KIND=['kid','wry','troop','trade'],mod=(a,n)=>((a%n)+n)%n,code=x=>[...x].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)>>>1,big=(L,n=8)=>L.slice().sort((a,b)=>M[b].v-M[a].v).slice(0,n),own=f=>M.map((_,i)=>i).filter(f),was=c=>{const L=own(i=>S().own0[i]===c);return L.length?L:own(i=>M[i].o===c)}; // was:c のもとの領土。滅んで名義がすべて移った国は、はじめの地図で決める
/* 一覧 L から、k 回目の声を選ぶ。一回りするまで同じ声は出ない。off:国ごとのずれ used:もう出た人。決まった話し手が重なるときは、次の声にする mem:最近の号に載せた声の記録(newschorus.js)。あれば、載せたばかりの声を飛ばす */
function line(L,k,off,used,mem){const at=j=>L[mod(k-1+off+j,L.length)].split('|'),ok=x=>!x[1]||x[1]==='親'||x[1]==='子'||!used||!used.has(x[1]),out=x=>{if(mem)mem.put(x[0]);return x};for(let j=0;mem&&j<L.length;j++){const x=at(j);if(ok(x)&&!mem.has(x[0]))return out(x)}for(let j=0;used&&j<L.length;j++){const x=at(j);if(ok(x))return out(x)}return out(at(0))}
// 選んだ声に、話す人を添える。v:文の中の {F} などに入れる名前
function say([x,y],k,v,at,used){const A=y==='親'?T.PARENT:y==='子'?T.KID:y?[y]:T.WHO;let i=mod(k*7+code(x),A.length);for(let j=0;j<A.length&&used.has(A[i]);j++)i=(i+1)%A.length;used.add(A[i]);return[x.replace(/\{(\w)\}/g,(_,c)=>v[c]),at+(at.endsWith('の')?'':'・')+A[i]]}
const WAR=/^(attack|defend|joined|warry)$/,END=/^(won|calm|wwend)$/,DEAD=5e4,LONG=18; // 戦死者と月数が、この数以上なら専用の声を出す
// 海の無い国では、船や港の声を外す
const dry=(L,A)=>A.some(i=>WU.coast(i))?L:L.filter(x=>!/[船港]|水兵/.test(x));
/* いまの戦況に当てはまる声の一覧。[[SIT の鍵,文に入れる名前]] o:voice と同じ */
function sit(kind,k,o){const n=me(),s=S(),en=WU.enemies(n),L=[],add=(c,q,v={})=>{if(c)L.push([q,v])},war=WAR.test(kind)||kind==='ww'&&en.length>0,A=WU.alive(),mine=was(n),gone=big(mine.filter(i=>s.R[i].o!==n)),got=big(WU.regs(n).filter(i=>s.own0[i]!==n)),b=WU.blocOf(n),pal=b&&b.m.find(c=>c!==n),v=c=>s.N[c].v,nth=l=>P(l[mod(k,l.length)]);
 if(kind==='lost'||!s.N[n].al)return L;
 if(s.ww){const x=[s.ww.a,s.ww.b].find(x=>x.L.includes(n));add(x,'wwin',{B:x&&(x.b||x.n)});add(!x,'wwout')}
 if(pal)add(1,'bloc',{B:b.n,A:nm(pal)});add(war&&en.length&&!A.some(c=>c!==n&&WU.friend(c,n)),'alone');add(war&&en.length>2,'many');
 add(war&&s.wr.some(r=>s.t-r.t>=LONG),'long');add((o.dead??(war?s.wr.reduce((a,r)=>a+(r.k?r.k.me[0]:0),0):0))>=DEAD,'cost');
 if(gone.length)add(1,'lost',{L:nth(gone)});if(got.length)add(1,'gain',{G:nth(got)});
 add(s.N[n].vs,'vassal');add(!s.N[n].vs&&A.filter(c=>v(c)>v(n)).length<3,'top');add(mine.length<3&&WU.regs(n).length<3,'small');add(s.ten>=50&&!END.test(kind),'tense');add(s.co&&s.co.st&&s.co.h===n,'coal');
 {const we=s.N[n].we,def=WU.invaded(n),fin=END.test(kind);add(war&&we>=40&&!def,'wearA');add(war&&we>=40&&def,'wearD');add(war&&we>=80,'wearX');add((fin&&we>=20||kind==='calmy'&&we>=10)&&!en.length,'wearE')} // 戦争疲労度。攻めた側か、攻めこまれた側かで分ける
 const h=s.hist[s.hist.length-13];if(/^(calmy|warry)$/.test(kind)&&h&&h[0]>0){add(v(n)<h[0]*.85,'fall');add(v(n)>h[0]*1.2,'rise')}
 return L}
/* kind:場面 k:何回目の記事か o:{E:相手の国の一覧, at:戦いのあった地域, dead:自国の戦死者, base:[国,国] 自国が加わっていない戦争の当事国} 。[自国の街の声, 戦地の外国人の声] を返す。外国人の声が無いときは1つだけ */
function voice(kind,k,o={}){const mem=o.mem;const n=me(),s=S(),W=nm(n),E=o.E||[],F=E.length>1?'敵の国々':E[0]?nm(E[0]):'相手の国',now=WU.regs(n),old=now.filter(i=>s.own0[i]===n),R=big(old.length?old:now.length?now:was(n)),off=code(n),used=new Set(),V=T.VOX[kind],at=j=>P(R[mod(k*3+j,R.length)]);
 if(mem)mem.who=used;
 // 四つの立場から1人ずつ。並びは号ごとに変える
 const L=[0,1,2,3].map(j=>LAST[(j+mod(k,4))%4]).map(q=>line(dry(V[q],R),k,off,null,mem));for(const x of L)if(x[1]&&x[1]!=='親')used.add(x[1]);
 const home=L.map((x,j)=>say(x,k,{F,W},at(j),used));
 // もう1人、子ども、皮肉屋、兵士、商売人が順番に出る。よその世界大戦の号外では休む
 const ph=kind==='calmy'?'peace':kind==='lost'?'lost':END.test(kind)?'end':'war',turn=Math.floor((k-1)/4)+1;if(!o.base)home.splice(2,0,say(line(dry(T.EXTRA[o.grave&&mod(k-1,4)===1?'troop':KIND[mod(k-1,4)]][ph],R),turn,off+code(kind),used,mem),k,{F,W},at(4),used));
 // 戦況に合わせた声
 const C=sit(kind,k,o),z=C.length;if(z){const[q,v]=C[mod(k-1+code(kind),z)];home.push(say(line(dry(T.SIT[q],R),Math.floor((k-1)/z)+1,off+code(kind),used,mem),k,{F,W,...v},q==='lost'?`${v.L}から${at(5)}へ`:at(5),used))}
 const out=[{k:'vox',h:'街の声',L:home}],ab=abroad(kind,k,off+code(kind),n,W,E,o,mem?used:new Set());if(ab.length)out.push({k:'vox',h:'戦地の外国人の声',L:ab});return out}
function abroad(kind,k,off,n,W,E,o,used){const s=S(),L=[],Q=['tired','hawk','dove'],hit=o.at||[],at=(B,j=0)=>B[mod(k+j,B.length)],put=(X,v,p)=>L.push(say(line(X,k,off,used,o.mem),k,v,p,used)),of=(i,c)=>`${P(i).replace(`(${nm(c)})`,'')}(${nm(c)})`,
  home=c=>{const A=was(c).filter(i=>s.R[i].o===c);return A.length?A:was(c)}, // もとの領土のうち、いまも治めている地域。無ければ失った地域
  // c の国の、前線に近い地域。戦いのあった地域を先に選ぶ
  near=c=>{const a=home(c),h=a.filter(i=>hit.includes(i)),bd=a.filter(i=>WU.nb(i).some(b=>s.R[b].o===n));return big(h.length?h:bd.length?bd:a)},
  man=(c,set,q,x,j)=>put(T.FOR[set][q],{W:x},of(at(near(c),j),c));
 const set={attack:'inv',joined:'mid',defend:'agg',warry:'mid',calmy:'mid',ww:'mid',won:'beat',calm:'calm',wwend:'calm',lost:'vic'}[kind],ph=/^(attack|defend|joined)$/.test(kind)?'open':/^(won|calm|lost|wwend)$/.test(kind)?'end':'mid';let base=E,far=o.base;
 if(kind==='calmy'){const w=WU.wars();if(!w.length)return L;const v=w[mod(k,w.length)];far=[v.A[0],v.B[0]]}
 if(far){base=far;man(far[0],set,Q[mod(k,3)],nm(far[1]),0);man(far[1],set,Q[mod(k+1,3)],nm(far[0]),1)}
 else{if(!E.length)return L;man(at(E),set,Q[mod(k,3)],W,0);man(at(E,1),set,Q[mod(k+1,3)],W,1);
  // 占領した町があれば、そこに暮らす人の声も載せる
  const oc=WU.regs(n).filter(i=>E.includes(s.own0[i]));if(oc.length&&kind!=='lost'){const i=at(big(oc));put(T.OCC[Q[mod(k+2,3)]],{F:nm(s.own0[i]),W},`${W}が占領した${P(i)}`)}}
 // ほかの外国人を2人。居合わせた第三国の人、同盟国の人、逃れてきた人、となりの中立国の人、戦場の土地の人から、順番に選ぶ
 const c=at(base),free=WU.alive().filter(z=>z!==n&&!base.includes(z)&&!WU.enemies(z).length),X=[];
 if(free.length)X.push(()=>{const B=big(home(c));put(dry(T.STAY[ph==='open'?'start':ph],B),{},`${P(at(B))}にいる${nm(free[mod(k*13+off,free.length)])}出身の`)});
 const pal=far?[]:WU.alive().filter(z=>z!==n&&!base.includes(z)&&WU.friend(z,n));if(pal.length)X.push(()=>{const z=at(pal),B=big(home(z));put(dry(T.ALLY[ph],B),{W},of(at(B),z))});
 const own=WU.regs(n);if(own.length)X.push(()=>{const bd=own.filter(i=>WU.nb(i).some(b=>s.R[b].o===c));put(T.REF[ph].filter(x=>!far||!x.includes('敵')),{W,E:nm(c)},`${P(at(big(bd.length?bd:own)))}に逃れてきた${nm(c)}の`)});
 const nx=[...new Set(home(c).flatMap(i=>WU.nb(i)))].filter(i=>free.includes(s.R[i].o)&&s.own0[i]===s.R[i].o);if(nx.length)X.push(()=>{const i=at(big(nx));put(T.NEAR[ph],{},of(i,s.R[i].o))});
 if(ph!=='end')X.push(()=>{const i=at(near(c),2);put(T.LAND[M[i].t],{},of(i,c))});
 for(let j=0;j<Math.min(2,X.length);j++)X[mod((k-1)*2+j,X.length)]();
 return L}
N.voice=voice;N.sit=sit;
})(globalThis);
