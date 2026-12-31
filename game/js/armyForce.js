// 軍団の所属の台帳。どの軍団の兵が、どこに何人いるかを、部隊そのものに書き込む
// 地域・他国の領土の部隊・移動中の部隊・海の上の部隊は、どれも {m:人数,fm:今月動いた人数} の形をしている。ここに次を足す
//  ar={軍団の番号:人数}  af={軍団の番号:今月動いた人数}  wa={軍団の番号:療養中の負傷兵}(地域だけ)
// 未所属の人数は書かずに m−(ar の合計) で求める。だから「軍団の兵+未所属=その場所の兵」は、いつでも必ず成り立つ
// 軍団がなければどれも付かず、engine.js の計算はこれまでと同じになる
(function(G){'use strict';const WU=G.WU;
const sum=o=>{let t=0;for(const k in o)t+=o[k];return t},none=o=>{for(const k in o)return false;return true};
// 入れ物から空の項目を消す
const tidy=(h,k)=>{const o=h[k];if(!o)return;for(const q in o)if(!(o[q]>0))delete o[q];if(none(o))delete h[k]};
// 重み w(並び)に比べて k 人を分ける。端数は、余りの大きい順に1人ずつ配る。どの組も重みより多くはならない
function share(w,k){const T=w.reduce((a,b)=>a+b,0);if(!(T>0)||!(k>0))return w.map(()=>0);if(k>=T)return w.slice();const o=w.map(x=>Math.floor(x*k/T));let left=Math.round(k-o.reduce((a,b)=>a+b,0));
 const L=w.map((x,i)=>[x*k/T-o[i],i]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]);for(let r=0;left>0&&r<3;r++)for(const[,i]of L){if(left<=0)break;if(o[i]+1<=w[i]){o[i]++;left--}}return o}
const free=h=>h.ar?Math.max(0,h.m-sum(h.ar)):h.m;
// 今月まだ動ける人数。未所属と軍団ごと
const movF=h=>h.ar?Math.max(0,free(h)-Math.max(0,(h.fm||0)-(h.af?sum(h.af):0))):Math.max(0,h.m-(h.fm||0)),movA=(h,id)=>Math.max(0,(h.ar&&h.ar[id]||0)-(h.af&&h.af[id]||0));
// p:選んでいる所属 {n:国,a:[軍団の番号],u:未所属も使うか,fee:移動の費用の倍率}
const has=(p,id)=>p.a.includes(+id);
const mov=(h,p)=>{let t=p.u?movF(h):0;if(h.ar)for(const id of p.a)t+=movA(h,id);return t},men=(h,p)=>{let t=p.u?free(h):0;if(h.ar)for(const id of p.a)t+=h.ar[id]||0;return t};
// h から k 人を出すとき、どの軍団から何人になるか。選んだ所属の、まだ動ける兵から。足りなければほかの兵からも出す
// 選んでいなければ、先に未所属、足りない分は軍団から人数に応じて
function pick(h,k,p){if(!h.ar||!(k>0))return undefined;const out={};let q=k;const from=(cap,ids,u)=>{if(q<=0)return;if(u){const c=Math.min(q,cap(0));q-=c;taken+=c}if(q<=0||!ids.length)return;const s=share(ids.map(cap),q);ids.forEach((id,i)=>{if(s[i]>0){out[id]=(out[id]||0)+s[i];q-=s[i]}})};
 let taken=0;const all=Object.keys(h.ar),ids=p?all.filter(id=>has(p,id)):all,m1=id=>id===0?movF(h)-taken:movA(h,id)-(out[id]||0),m2=id=>id===0?free(h)-taken:(h.ar[id]||0)-(out[id]||0);
 from(m1,ids,!p||p.u);if(p&&q>0)from(m1,all,true);if(q>0)from(m2,all,true);for(const id in out)out[id]=Math.floor(out[id]+1e-6);tidy({o:out},'o');return none(out)?undefined:out}
// h から f を出す。f.ar がまだ決まっていなければ、ここで決める。h.m は呼ぶ側で減らす。fr:今月動いた兵を出す
function out(h,f,p,fr){if(!('ar' in f)){const a=pick(h,f.m,p);if(a)f.ar=a}for(const id in f.ar||{}){const c=Math.min(f.ar[id],h.ar[id]||0);h.ar[id]=(h.ar[id]||0)-c;if(fr&&h.af&&h.af[id])h.af[id]=Math.max(0,h.af[id]-c)}
 const fm=h.fm;h.m-=f.m;if(fr)h.fm=Math.max(0,h.fm-f.m);fix(h);h.m+=f.m;h.fm=fm}
// f の所属を h に加える。h.m と h.fm は呼ぶ側で増やす。fresh:今月はもう動けない割合
function put(h,f,fresh){if(!f.ar)return;h.ar=h.ar||{};for(const id in f.ar){h.ar[id]=(h.ar[id]||0)+f.ar[id];const c=(f.af&&f.af[id]||0)+(fresh?Math.min(f.ar[id],Math.ceil(f.ar[id]*fresh-1e-6)):0);if(c){h.af=h.af||{};h.af[id]=(h.af[id]||0)+c}}}
// f のうち k 人が残ったときの内訳。未所属も軍団も、同じ割合で減る
function scaled(f,k){if(!f.ar)return{m:k};const ids=Object.keys(f.ar),s=share([Math.max(0,f.m-sum(f.ar)),...ids.map(id=>f.ar[id])],Math.max(0,Math.round(k))),ar={};ids.forEach((id,i)=>{if(s[i+1]>0)ar[id]=s[i+1]});return none(ar)?{m:k}:{m:k,ar}}
// f を k 人ずつに分ける。最後まで分けても、軍団ごとの合計は変わらない
function parts(f,L){if(!f.ar)return L.map(m=>({m}));const r={m:f.m,ar:{...f.ar}};return L.map(m=>{const p=scaled(r,m);r.m-=m;for(const id in p.ar||{})r.ar[id]-=p.ar[id];return p})}
const merge=L=>{const o={m:0};for(const f of L){o.m+=f.m;if(f.ar){o.ar=o.ar||{};for(const id in f.ar)o.ar[id]=(o.ar[id]||0)+f.ar[id]}}return o};
// h の兵を k 人失う。みな同じ割合で減り、失った兵の内訳を返す。h.m は呼ぶ側で減らす
function lose(h,k){if(!h.ar)return{m:k};const f=scaled(h,k);for(const id in f.ar||{})h.ar[id]-=f.ar[id];const m=h.m;h.m=Math.max(0,m-k);fix(h);h.m=m;return f}
// つじつまを合わせる。軍団の兵の合計は、その場所の兵を超えない
function fix(h){if(!h.ar)return;for(const id in h.ar)h.ar[id]=Math.max(0,Math.floor(h.ar[id]+1e-6))||0;const m=Math.max(0,Math.floor(h.m+1e-6)),t=sum(h.ar);if(t>m){const ids=Object.keys(h.ar),s=share(ids.map(id=>h.ar[id]),m);ids.forEach((id,i)=>h.ar[id]=s[i])}
 tidy(h,'ar');if(!h.ar){delete h.af;return}const fm=Math.max(0,Math.min(h.fm||0,h.m));if(h.af){for(const id in h.af)h.af[id]=Math.min(h.af[id],h.ar[id]||0);const u=sum(h.af);if(u>fm){const ids=Object.keys(h.af),s=share(ids.map(id=>h.af[id]),Math.floor(fm));ids.forEach((id,i)=>h.af[id]=s[i])}}
 // 未所属の動いた兵が、未所属の兵より多くなったら、あふれた分は軍団の動いた兵に数える
 let ov=Math.floor(fm-(h.af?sum(h.af):0)-free(h));if(ov>0){h.af=h.af||{};for(const id in h.ar){const c=Math.min(ov,h.ar[id]-(h.af[id]||0));if(c>0){h.af[id]=(h.af[id]||0)+c;ov-=c}if(ov<=0)break}}tidy(h,'af')}
const drop=h=>{delete h.ar;delete h.af;delete h.wa};
// 負傷兵。w 人が r で療養に入る。f:その兵のいた部隊
function hurt(r,w,f){if(!f||!f.ar||!(w>0))return;const p=scaled(f,Math.min(f.m,w));if(p.ar){r.wa=r.wa||{};for(const id in p.ar)r.wa[id]=(r.wa[id]||0)+p.ar[id]}}
// back 人が復帰し、out 人が除隊する。w は変える前の人数
function heal(r,back,gone){if(!r.wa)return;const t={m:r.w,ar:r.wa},p=scaled(t,back);for(const id in p.ar||{})r.wa[id]-=p.ar[id];if(p.ar)put(r,p);lose2(r,r.w-back,gone);tidy(r,'wa')}
const lose2=(r,w,k)=>{const p=scaled({m:w,ar:r.wa},k);for(const id in p.ar||{})r.wa[id]-=p.ar[id]};
// 戦いの前後から、軍団ごとの [出した人数,失った人数] を o に足す
const book=(o,a,b)=>{for(const id in a.ar||{}){const x=o[id]=o[id]||[0,0];x[0]+=a.ar[id];x[1]+=a.ar[id]-(b&&b.ar&&b.ar[id]||0)}return o};
// 前の内訳 a0 から増えた分
const diff=(a,b)=>{const o={};for(const id in a||{}){const c=a[id]-(b&&b[id]||0);if(c>0)o[id]=c}return none(o)?undefined:o};
// 軍団 id の兵が h にいる分を、to の軍団へ移す(to がなければ未所属へ)。k:人数
function hand(h,id,to,k=Infinity){if(!h.ar)h.ar={};const src=id?h.ar[id]||0:free(h),c=Math.floor(Math.min(k,src));if(c>0){const f0=id?h.af&&h.af[id]||0:Math.max(0,(h.fm||0)-(h.af?sum(h.af):0)),f=Math.min(c,Math.max(0,c-(src-f0)));
  if(id){h.ar[id]-=c;if(h.af&&h.af[id])h.af[id]-=f}if(to){h.ar[to]=(h.ar[to]||0)+c;if(f){h.af=h.af||{};h.af[to]=(h.af[to]||0)+f}}}fix(h);if(h.ar&&none(h.ar))delete h.ar;return Math.max(0,c)}
WU.AF={sum,none,share,free,movF,movA,mov,men,pick,out,put,scaled,parts,merge,lose,fix,drop,hurt,heal,book,diff,hand,
 boss:null}; // boss(国,[部隊の内訳],率いる将軍,攻めるか) 指揮官の効果 {p,l}。army.js が入れる
})(globalThis);
