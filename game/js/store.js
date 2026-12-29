// セーブの置き場所。端末の IndexedDB に書く。localStorage は iPhone だと全部で約5MB(約250万文字)までで、育ったセーブ3つが入らない
// IndexedDB に書けない端末だけ、localStorage に書く。IndexedDB に書けたら localStorage の分は消すので、両方にあれば localStorage のほうが新しい
(function(G){'use strict';const WU=G.WU=G.WU||{},DB='sekai2027',TB='save',WAIT=3000;
let K=[],db=null;const C=[],bad=[],dirty=[],run=[],lost=[];// C:いまの中身 bad:読み出しに失敗した lost:どこにも書けず、手元にしかない dirty:まだ書いていない run:書いている途中
const lsGet=k=>{try{return G.localStorage.getItem(k)}catch{return null}},lsDel=k=>{try{G.localStorage.removeItem(k)}catch{}},lsSet=(k,s)=>{try{G.localStorage.setItem(k,s);return true}catch{return false}};
// 返事が来ないまま止まる端末があるので、待つ時間を区切る
const limit=p=>new Promise((y,n)=>{const t=setTimeout(()=>n(Error('timeout')),WAIT);p.then(v=>{clearTimeout(t);y(v)},e=>{clearTimeout(t);n(e)})});
const open=()=>db||(db=limit(new Promise((y,n)=>{const q=G.indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore(TB);q.onerror=()=>n(q.error);q.onsuccess=()=>{const d=q.result;d.onclose=()=>db=null;d.onversionchange=()=>{d.close();db=null};y(d)}})));
// 裏に回したあとなどに接続が切れることがあるので、だめなら開き直してもう1度だけ試す
const tx=async(mode,f)=>{for(let k=0;;k++)try{const d=await open();return await limit(new Promise((y,n)=>{const t=d.transaction(TB,mode),q=f(t.objectStore(TB));t.oncomplete=()=>y(q.result);t.onerror=t.onabort=()=>n(t.error||q.error||Error('abort'))}))}catch(e){db=null;if(k)throw e}};
const read=k=>tx('readonly',o=>o.get(k));
async function write(k,s){try{await tx('readwrite',o=>o.put(s,k));if(lsGet(k)!==null&&await read(k)===s)lsDel(k);return true}catch{return lsSet(k,s)}}
// 書いているあいだに次の分が来たら、最後の分だけを続けて書く
const pump=i=>run[i]||(run[i]=(async()=>{let ok=false;while(dirty[i]){dirty[i]=false;ok=await write(K[i],C[i]);lost[i]=!ok}run[i]=null;return ok})());
// 端末から読み直す。書いている途中か、書けなかったなら、手元の分のほうが新しい
async function pull(i){if(dirty[i]||run[i]||lost[i])return C[i];const l=lsGet(K[i]);let v=l,b=false;if(!l)try{v=await read(K[i])||null}catch{b=!!G.indexedDB}
 if(dirty[i]||run[i])return C[i];if(b){if(!C[i])bad[i]=true;return C[i]}bad[i]=false;C[i]=v;if(l){dirty[i]=true;pump(i)}return v}
WU.store={
 // 始めに1度だけ呼ぶ。前の版が localStorage に置いたセーブは、ここで移す
 load:k=>{K=k;return Promise.all(K.map((_,i)=>pull(i)))},pull,get:i=>C[i]||null,bad:i=>!!bad[i],
 // 書けたら true。書けなくても、画面を閉じるまでは get で読める
 put:(i,s)=>{C[i]=s;bad[i]=false;dirty[i]=true;return pump(i)}};
})(globalThis);
