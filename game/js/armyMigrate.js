// 軍団があったころ(v2.38.0まで)の保存データを、方面軍に直す。読みこむときに1回だけ、army.js の fill から呼ばれる
// 兵の数・資金・領土・将軍・移動中の部隊・戦争は、何も変えない。兵に付いていた所属の書きこみ(ar・af・wa)だけを消す
// 地域は、そこにいちばん多くいた軍団のもの。その軍団が方面軍に入っていれば、その方面軍の担当にする。攻撃の目標は、止まった攻撃線として残す
(function(G){'use strict';const WU=G.WU,U=WU.army,M=WU.MAP.reg,POL={hand:'bal',def:'flex',push:'push',care:'care',cap:'push',ring:'ring',back:'ctr',order:'flex',res:'save',auto:'bal'};
function migrate(o){const old=o.am;delete o.am;const at={}; // at:{地域:{軍団:人数}}
 o.R.forEach((r,i)=>{if(r.ar)at[i]=r.ar});for(const h of[...o.R,...(o.gs||[]),...(o.mv||[])]){delete h.ar;delete h.af;delete h.wa;delete h.ak}for(const y of o.sy||[])delete y.a;
 if(!old||!Array.isArray(old.L)||o.ta)return;const me=o.me,Gs=Array.isArray(old.G)?old.G.filter(g=>g&&g.n===me):[],L=old.L.filter(a=>a&&a.n===me&&Number.isInteger(a.id));
 const s={v:1,k:1,L:[],ps:old.ps?1:0,keep:+old.keep||0,bd:Array.isArray(old.bd)?old.bd:[0,0],cm:old.cm??1,cpu:old.cpu?1:0,rp:[],rq:[],nt:{},tk:{}},men={};for(const i in at)for(const id in at[i])men[id]=(men[id]||0)+at[i][id];
 // 方面軍ごとに1つ。方面軍に入っていない軍団は、兵の多い順に1つずつ。上限を超えた分は、どこにも属さない
 const sets=[...Gs.map(g=>({x:g,A:L.filter(a=>a.g===g.id)})),...L.filter(a=>!Gs.some(g=>g.id===a.g)).sort((p,q)=>(men[q.id]||0)-(men[p.id]||0)).map(a=>({x:a,A:[a],one:1}))].filter(q=>q.A.length).slice(0,WU.TH.max),by={};
 for(const{x,A,one}of sets){const auto=A.reduce((t,a)=>Math.max(t,a.au?.atk?3:a.au?.def||a.au?.mv?1:0),0),h=one?x:{...x,ke:0},a={id:s.k++,n:me,no:s.L.length+1,nm:one?String(x.nm||'').replace(/軍団/g,'方面軍'):x.nm,c:x.c||0,ld:x.ld||A.find(q=>q.ld)?.ld||0,pol:POL[x.pol]||'bal',au:auto,ke:+h.ke||0,pr:x.pr||2,dr:0,ps:x.ps?1:0,fx:{},fr:[],ln:[],df:[],st:{},hi:(x.hi||[]).slice(-8),sy:o.t};
  const bd=one?x.bd?.t:x.bd;if(Array.isArray(bd)&&bd[0])a.bd=bd.slice();for(const q of A){by[q.id]=a.id;for(const k in q.st||{})a.st[k]=(a.st[k]||0)+(+q.st[k]||0)}
  const ob=(x.obj||[]).slice(x.ox||0).concat(one?[]:A.flatMap(q=>q.bf?[]:(q.obj||[]).slice(q.ox||0))),keys=new Set();
  for(const g of ob){const k=g.k==='occ'&&M[g.r]?{k:'reg',r:[g.r]}:g.k==='cap'&&o.N[g.n]?{k:'cap',r:[],n:g.n}:g.k==='nat'&&o.N[g.n]?{k:'all',r:[],n:g.n}:g.k==='back'?{k:'home',r:[]}:null;if(!k||keys.has(JSON.stringify(k))||a.ln.length>=WU.TH.lmax)continue;keys.add(JSON.stringify(k));a.ln.push({id:s.k++,f:0,nm:`攻撃線${a.ln.length+1}`,k:g.k==='back'?'back':'main',g:k,w:[],dv:1,md:'ok',pr:3,go:0,ps:0,s:'plan',cd:{}})}
  a.hi.push([o.t,'軍団から方面軍に切り替わった。攻撃は止めてある']);s.L.push(a)}
 for(const i in at){const q=at[i],id=Object.keys(q).filter(k=>by[k]&&q[k]>0).sort((a,b)=>q[b]-q[a]||a-b)[0];if(id&&o.R[i].o===me)o.R[i].th=by[id]}
 for(const a of L)if(by[a.id])for(const i of a.hm||[])if(o.R[i]&&o.R[i].o===me&&o.R[i].th===undefined)o.R[i].th=by[a.id];
 // 担当する地域のない方面軍は作らない
 s.L=s.L.filter(a=>o.R.some(r=>r.th===a.id));if(!s.L.length&&!s.cpu)return;s.al=[{t:o.t,x:'軍団は、地域を受け持つ「方面軍」に変わった。兵はその場に残り、進めていた攻撃は止めてある。地図の「方面軍」で確かめられる'}];s.mg=1;o.ta=s}
Object.assign(U,{migrate});
})(globalThis);
