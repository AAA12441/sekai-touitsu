// 方面軍の月ごとのまとめ。月の終わりに engine.js から呼ばれる
(function(G){'use strict';const WU=G.WU,U=WU.army,M=WU.MAP.reg,C=WU.TH,S=()=>WU.S,T=()=>S().t;
// 今月の行動を方面軍ごとにまとめ、m.mr に残す。{t,L:[{a,nm,x:[[文,地域]],w:[[警告,地域]],ls,c}],sum,al}
function close(){const s=S(),m=U.am(),n=s.me;if(!m)return;const L=U.list(n);U.adopt(n);U.dirty();const cut=L.length?U.cutoff(n):null;if(L.length){const rb=m.rb||[],rows=[],sum={b:0,w:0,l:0,take:0,lose:0,ls:0,c:Math.round(U.spentOf(m,T()-1).s)},seen=new Set(),nm=(Q,k=3)=>Q.slice(0,k).map(i=>M[i].n).join('・')+(Q.length>k?`など${Q.length}地域`:'');
  for(const q of rb){sum.ls+=q[5];const k=q.slice(1,5).join('|');if(seen.has(k))continue;seen.add(k);sum.b++;q[3]?sum.w++:sum.l++;if(q[4])q[2]?sum.take++:sum.lose++}
  for(const a of L){if(!U.regsOf(a).length){if(!a.gone){a.gone=1;U.alarm('no'+a.id,`${a.nm}の担当地域がなくなった`)}}else delete a.gone;const B=rb.filter(q=>q[0]===a.id),x=[],w=[],tk=[...new Set(B.filter(q=>q[2]&&q[4]).map(q=>q[1]))],lt=[...new Set(B.filter(q=>!q[2]&&q[4]).map(q=>q[1]))],dw=B.filter(q=>!q[2]&&q[3]),at=B.filter(q=>q[2]&&!q[4]);
   if(tk.length)x.push([`${nm(tk)}を占領した`,tk[0]]);if(dw.length)x.push([`${nm([...new Set(dw.map(q=>q[1]))])}で、敵の攻撃を${dw.length}回退けた`,dw[0][1]]);if(at.length)x.push([`${nm([...new Set(at.map(q=>q[1]))])}を攻めたが、占領できなかった`,at[0][1]]);
   for(const r of m.rp.filter(q=>q.a===a.id&&['add','done','void','start','dr','ask','mass','def','ret','reb','help','move'].includes(q.k)).sort((p,q)=>(p.k==='move')-(q.k==='move')).slice(0,Math.max(1,5-x.length)))x.push([r.x,r.i]);
   if(lt.length)w.push([`${nm(lt)}を失った`,lt[0]]);const P=U.look(a);for(const z of P.short.filter(z=>z.hard||z.i===s.N[n].cap).slice(0,2))w.push([`${M[z.i].n}:${z.x}`,z.i]);for(const[i,t]of a.wn||[])if(!w.some(q=>q[1]===i))w.push([t,i]);{const z=U.regsOf(a).filter(i=>cut.has(i));if(z.length)w.push([`${nm(z)}が本土から切り離されている`,z[0]])}
   if(!x.length&&a.why)x.push([a.why]);const ls=B.reduce((t,q)=>t+q[5],0),c=Math.round(U.spentOf(a,T()-1).s);a.lm={t:T(),ls,c,tk:tk.length};const e=B.reduce((t,q)=>t+(q[7]||0),0),g=a.ln.filter(l=>l.go&&!l.ps).slice(0,2).map(l=>U.left(a,l).length?`${U.goalX(l)} ${P.ln.get(l.id).pg}%`:`${U.goalX(l)} 到達`);rows.push({a:a.id,nm:a.nm,x,w:w.slice(0,4),ls,c,...(e?{e}:{}),...(g.length?{g}:{}),q:!B.length&&!w.length&&a.why?1:0})}
  const cap=s.N[n].cap;if(cap>=0&&s.R[cap].o===n&&s.R[cap].th){const a=U.of(cap),z=U.look(a).short.find(z=>z.i===cap);if(z&&z.hard)U.alarm('cap',`首都${M[cap].n}が危ない。守りの兵が${WU.fmt(z.miss)}人足りない`)}
  m.mr={t:T(),L:rows.sort((p,q)=>q.w.length-p.w.length||p.q-q.q),sum,al:(m.al||[]).filter(q=>!q.sn).map(q=>(q.sn=1,q.x))}}else delete m.mr;
 m.rb=[];m.rp=[];for(const k in m.tk)if(m.tk[k]<T())delete m.tk[k];for(const k in m.nt)if(m.nt[k]<T()-C.note.again*2)delete m.nt[k];
 // 相手がいなくなった許可待ちと、古い許可待ちを消す
 m.rq=m.rq.filter(q=>{const a=U.get(q.a),l=a&&U.line(a,q.l);return l&&(q.k!=='hit'||WU.war(n,s.R[q.t].o)&&T()-q.at<3)&&(q.k!=='go'||l.go)&&(q.k!=='line'||l.pp)});if(m.cpu)U.cpu();else if(m.L.some(a=>a.n!==n)||m.cp){for(const z of new Set(m.L.map(a=>a.n)))if(z!==n)U.disband(z);if(U.am())delete U.am().cp}}
// 記事や報告に使う、方面軍の名前。res:戦いの結果
const who=res=>(res.army||[]).map(U.get).filter(Boolean).slice(0,2).map(a=>a.nm).join('と');
// 戦争の記録に残す [自国の方面軍の名前,司令官の名前,敵の方面軍の名前]。加わっていなければ null。あとで解散しても、記事の名前は変わらない
const press=res=>{const n=S().me,x=who(res),f=(res.foeArmy||[]).map(U.get).find(Boolean),a=(res.army||[]).map(U.get).find(Boolean),g=a&&a.n===n&&U.leader(a);return x||f?[x,g?WU.gname(g):'',f?f.nm:'']:null};
Object.assign(U,{close,who,press});
})(globalThis);
