// 軍団の月ごとのまとめと、コンピューターの国の軍団。月の終わりに engine.js から呼ばれる
(function(G){'use strict';const WU=G.WU,AF=WU.AF,U=WU.army,M=WU.MAP.reg,C=WU.ARMY,S=()=>WU.S,T=()=>S().t;
// 今月の行動を軍団ごとの1行にまとめ、m.mr に残す
function close(){const s=S(),m=U.am(),n=s.me;if(!m)return;const L=U.list(n);if(L.length||U.groups(n).length){const cs=U.census(n),rb=m.rb||[],rows=[],sum={b:0,w:0,l:0,take:0,lose:0,ls:0,c:Math.round((m.us&&m.us.t===T()-1?m.us.s:0))};
  const seen=new Set();for(const q of rb){sum.ls+=q[5];const k=q[1]+'|'+q[2]+'|'+q[3]+'|'+q[4];if(seen.has(k))continue;seen.add(k);sum.b++;q[3]?sum.w++:sum.l++;if(q[4])q[2]?sum.take++:sum.lose++}
  for(const a of L){const c=cs[a.id],B=rb.filter(q=>q[0]===a.id),x=[];const tk=[...new Set(B.filter(q=>q[2]&&q[4]).map(q=>q[1]))];if(tk.length)x.push(`${tk.slice(0,3).map(i=>M[i].n).join('・')}${tk.length>3?`など${tk.length}地域`:''}を占領した`);const lt=[...new Set(B.filter(q=>!q[2]&&q[4]).map(q=>q[1]))];if(lt.length)x.push(`${lt.slice(0,2).map(i=>M[i].n).join('・')}を失った`);const dw=B.filter(q=>!q[2]&&q[3]).length,at=B.filter(q=>q[2]&&!q[4]).length;if(dw)x.push(`敵の攻撃を${dw}回退けた`);if(at)x.push(`${at}回攻めたが、占領できなかった`);if(!x.length){const r=m.rp.filter(q=>q.a===a.id&&['move','def','ret','reb','fill','dr','done'].includes(q.k));if(r.length)x.push(r[0].x)}const ls=B.reduce((t,q)=>t+q[5],0);
   if(x.length||a.s==='poor')rows.push({a:a.id,nm:a.nm,x:x.join('。')||a.why,ls,m:c.m});
   // 兵がいなくなりそうな軍団と、予算の不足
   if(a.tg&&c.m<a.tg*C.note.crush*.5&&B.length&&c.m>0)U.alarm('cr'+a.id,`${a.nm}は兵が${WU.fmt(c.m)}人まで減り、壊滅の恐れがある`);if(!c.m&&B.length)U.alarm('no'+a.id,`${a.nm}の兵がいなくなった`)}
  const cap=s.N[n].cap;if(cap>=0&&s.R[cap].o===n){const th=WU.threat(n,cap);if(th>WU.strength(n,s.R[cap].m)*1.3)U.alarm('cap',`首都${M[cap].n}が危ない。隣の敵の兵力が、守りを上回っている`)}
  m.mr={t:T(),L:rows.slice(0,40),sum,rb:rb.slice(-60),al:(m.al||[]).filter(q=>q.t>=T()-1&&!q.sn).map(q=>(q.sn=1,q.x))}}
 m.rb=[];m.rp=[];for(const k in m.tk)if(m.tk[k]<T())delete m.tk[k];for(const k in m.nt)if(m.nt[k]<T()-C.note.again*2)delete m.nt[k];
 // 目標の相手がいなくなった許可待ちは消す
 m.rq=m.rq.filter(q=>U.get(q.a)&&WU.war(n,s.R[q.t].o)&&T()-q.at<4);if(m.cpu)cpu();else if(m.L.some(a=>a.n!==n))for(const a of m.L.filter(a=>a.n!==n)){for(const[h]of U.units(a.n))AF.drop(h);m.L=m.L.filter(x=>x!==a)}}
/* ---- コンピューターの国の軍団(設定で使うときだけ) ---- */
// 動かし方は、これまでの判断のまま。戦争中の大きな国の兵を軍団に分け、軍団長の統率と、戦いの記録・新聞の名前だけが加わる
function cpu(){const s=S(),m=U.am(),K=C.cpu;for(const a of m.L.filter(a=>a.n!==s.me)){if(!s.N[a.n].al){m.L=m.L.filter(x=>x!==a);continue}if(!WU.enemies(a.n).length&&!(T()-(a.pt??=T())<6)){for(const[h]of U.units(a.n))if(h.ar||h.wa)AF.drop(h);m.L=m.L.filter(x=>x.n!==a.n);continue}if(WU.enemies(a.n).length)delete a.pt;if(a.ld&&!U.gen(a.n,a.ld)){a.ld=0;const g=U.spareGen(a.n,a);if(g)U.setLead(a.id,g.id)}}
 if(T()%K.every)return;for(const n of WU.alive()){if(n===s.me||s.N[n].v<K.v||!WU.enemies(n).length)continue;const L=U.list(n);if(L.length)continue;if(WU.men(n)<K.men)continue;const P=U.form(n);if(!P.A)continue;P.A=P.A.slice(0,K.max);P.G=[];const pre=U.apply(P,n,'hand');pre.forEach((a,i)=>{a.nm=`第${i+1}軍団`;a.pol='auto'})}}
// 記事や報告に使う、軍団の名前。res:戦いの結果 side:'a'なら自国側
const who=res=>{const L=(res.army||[]).map(U.get).filter(Boolean);return L.length?L.slice(0,2).map(a=>a.nm).join('と'):''};
// 戦争の記録に残す [自国の軍団の名前,軍団長の名前,敵の軍団の名前]。軍団が戦いに出ていなければ null。あとで軍団が解散しても、記事の名前は変わらない
const press=res=>{const n=S().me,x=who(res),f=(res.foeArmy||[]).map(U.get).find(Boolean),a=(res.army||[]).map(U.get).find(Boolean),g=a&&a.n===n&&U.gen(n,a.ld);return x||f?[x,g?WU.gname(g):'',f?f.nm:'']:null};
Object.assign(U,{close,cpu,who,press});
})(globalThis);
