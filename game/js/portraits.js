// 将軍のポートレート。どの国の将軍に、どの地域の顔を使えるかと、だれにどの顔を割り当てたかを、ここだけで決める
// 使えるのは、その国がいま持っている領土(S.R[i].o)のある地域の画像だけ。同盟・属国・通行協定・駐留の土地は数えない
(function(G){'use strict';const WU=G.WU,{M,CODES}=WU;
// 地域:シートの枚数。1枚は4列×4行。セル番号は左上が0で、右へ進み、次の行へ移る
const SHEETS={EastAsia:3,SoutheastAsia:2,SouthAsia:2,CentralAsia:2,MiddleEast:2,WesternEurope:3,EasternEurope:3,NorthernEurope:1,SouthernEurope:2,NorthAfrica:2,Africa:3,NorthAmerica:2,LatinAmerica:2,Oceania:1};
const two=n=>String(n).padStart(2,'0'),P={},BY={};
for(const area in SHEETS){BY[area]=[];for(let s=1;s<=SHEETS[area];s++)for(let cell=0;cell<16;cell++){const sheet=`${area}_${two(s)}`,id=`${sheet}_${two(cell)}`;P[id]={id,area,sheet,cell};BY[area].push(id)}}

// 領土の地域。もとの国(M[i].g)で決め、本国から離れた土地は AWAY で1つずつ決める。持ち主が変わっても変わらない
const HOME={
EastAsia:'JPN CHN KOR PRK TWN MON',
SoutheastAsia:'THA VIE IDN PHL MAS SGP MMR CAM LAO BRN TLS',
SouthAsia:'IND PAK BGD NEP LKA BHU MDV AFG',
CentralAsia:'KAZ UZB TKM KGZ TJK',
MiddleEast:'IRN IRQ SAU TUR ISR SYR JOR LBN PSE KWT BHR QAT UAE OMA YEM GEO ARM AZE',
WesternEurope:'UK FRA GER NED BEL AUT SUI LUX LIE MCO IRE',
EasternEurope:'RUS UKR BLR POL ROM EST LAT LIT CZE SLO HUN BUL MDA ALB SRB HRV SVN BIH MNE KOS MKD',
NorthernEurope:'SWE NOR FIN DEN ICE',
SouthernEurope:'ITA ESP POR GRE CYP MLT AND SMR VAT',
NorthAfrica:'EGY LBY TUN ALG MAR SDN',
Africa:'MRT MLI NIG TCD SSD ERI ETH DJI SOM SEN GMB GNB GIN SLE LBR CIV BFA GHA TOG BEN NGA CMR CAF GNQ GAB COG STP CPV COD UGA RWA BDI KEN TZA ANG ZAM MWI MOZ ZIM BWA NAM RSA LSO SWZ MAD COM MUS SYC',
NorthAmerica:'USA CAN',
LatinAmerica:'MEX GUA BLZ HON ELS NIC COS PAN CUB HAI DOM JAM BAH TTO BRB GRD VCT LCA DMA ATG KNA COL VEN GUY SUR ECU PER BOL PAR CHL ARG URU BRA',
Oceania:'AUS NZL PNG FJI SLB VUT WSM TON KIR TUV NRU MHL FSM PLW'};
const AWAY={
'FRA 仏領ギアナ':'LatinAmerica','FRA ニューカレドニア':'Oceania','FRA レユニオン':'Africa','UK フォークランド':'LatinAmerica',
'USA プエルトリコ':'LatinAmerica','USA ハワイ州':'Oceania','USA グアム':'Oceania',
'DEN セルメルソーク':'NorthAmerica','DEN 北東グリーンランド国立公園':'NorthAmerica','DEN カースートスップ':'NorthAmerica','DEN ケカッタ':'NorthAmerica','DEN クヤレック':'NorthAmerica'};
const HB={};for(const a in HOME)for(const c of HOME[a].split(' '))HB[c]=a;
const AREA=M.map(r=>AWAY[`${r.g} ${r.n}`]||HB[r.g]||null);
// 地域の決まっていない領土。どの画像も使えないものとして扱う
const gaps=()=>M.filter((r,i)=>!P[`${AREA[i]}_01_00`]).map(r=>`${r.g} ${r.n}`);
if(gaps().length)console.warn('画像の地域が決まっていない領土',gaps());

// 国 n がいま使える地域と、その重み(領土の人口)
const allAreas=only=>{const z={},R=WU.S.R;for(let i=0;i<R.length;i++){const n=R[i].o,a=AREA[i];if(only&&n!==only||!BY[a])continue;const o=z[n]=z[n]||{};o[a]=(o[a]||0)+(R[i].pop>0?R[i].pop:0)+1e-3}return z},areas=n=>allAreas(n)[n]||{};
const key=(c,x)=>c+':'+x,hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);h^=h>>>15;h=Math.imul(h,2246822519);return(h^h>>>13)>>>0};
// 国 n に属する将軍。捕虜はもとの国の将軍。自国は、戦没した将軍と、登用を待つ候補も入れる
const members=n=>{const S=WU.S,L=(S.G[n]||[]).map(g=>[g.c,g.x]);for(const p of S.jl||[])if(p.o===n)L.push([p.g.c,p.g.x]);
 if(n===S.me){for(const e of S.ev||[])if(e.c)for(const c of e.c)L.push([n,c.x]);for(const g of S.gd||[])L.push([g.c,g.x])}return L.map(q=>key(...q))};
// S.gp={'名前の国:名前の番号':[ポートレートの識別子(使える画像がなければ null),所属国]} 将軍そのもののデータには触れない
const table=()=>WU.S.gp&&typeof WU.S.gp==='object'?WU.S.gp:WU.S.gp={};
// 使える地域から1枚選ぶ。乱数は使わず、将軍ごとに決まる。同じ国でまだ使っていない画像を先に選ぶ
function choose(k,A,use){const L=Object.keys(A);if(!L.length)return null;const least=a=>Math.min(...BY[a].map(id=>use[id]||0)),lo=Math.min(...L.map(least)),C=L.filter(a=>least(a)===lo).sort(),sum=C.reduce((t,a)=>t+A[a],0);
 let z=hash(k+'/a')/2**32*sum,a=C[C.length-1];for(const c of C){if((z-=A[c])<0){a=c;break}}const Q=BY[a].filter(id=>(use[id]||0)===lo);return Q[hash(k)%Q.length]}
// 国 n の割り当てを、いまの領土に合わせて直す。まだ使える割り当ては変えない
function fix(n,more,A=areas(n)){const T=table(),K=[...new Set([...members(n),...(more||[])])],use={},bad=[];
 for(const k of K){const id=T[k]&&T[k][0];if(P[id]&&A[P[id].area]){use[id]=(use[id]||0)+1;if(T[k][1]!==n)T[k]=[id,n]}else bad.push(k)}
 for(const k of bad){const id=choose(k,A,use);if(id)use[id]=(use[id]||0)+1;if(!T[k]||T[k][0]!==id||T[k][1]!==n)T[k]=[id,n]}}
// すべての国を直す。clean:もういない将軍の記録を消す(読み込みのとき)
function fixAll(clean){if(!WU.S)return;const S=WU.S,N=CODES.filter(n=>(S.G[n]||[]).length||n===S.me||(S.jl||[]).some(p=>p.o===n));if(clean){const T=table(),live=new Set(N.flatMap(members));for(const k in T)if(!live.has(k)||!Array.isArray(T[k]))delete T[k]}const Z=allAreas();for(const n of N)fix(n,null,Z[n]||{})}
for(const f of['load','newGame']){const g=WU[f];WU[f]=(...a)=>{const z=g(...a);fixAll(true);return z}}
// 将軍がいま属する国。軍を去った将軍は、最後に属した国
function nation(c,x,n){const S=WU.S,has=q=>(S.G[q]||[]).some(g=>g.c===c&&g.x===x),e=table()[key(c,x)];for(const q of[e&&e[1],c])if(q&&has(q))return q;const o=CODES.find(has);if(o)return o;const p=(S.jl||[]).find(p=>p.g.c===c&&p.g.x===x);return p?p.o:n||e&&e[1]||c}
// 画面に出すポートレートの識別子。使える画像がなければ null
function portrait(c,x,n){const k=key(c,+x);n=nation(c,+x,n);fix(n,[k]);return table()[k][0]}
Object.assign(WU,{PORTRAITS:P,AREA,areaGaps:gaps,areasOf:n=>Object.keys(areas(n)),fixFaces:fixAll,portrait});

/* ---- 表示 ---- */
if(typeof document==='undefined'||!G.customElements)return;
const BASE=new URL('../assets/generals/',document.currentScript.src).href,IMG={};
// シートは、要るものだけを1回だけ読む。失敗したら、次に出すときに読み直す
const load=s=>IMG[s]||(IMG[s]=new Promise((ok,no)=>{const m=new Image();m.onload=()=>ok(m);m.onerror=()=>{delete IMG[s];no()};m.src=BASE+s+'.webp'}));
// セルの範囲。辺の25%で区切り、境目にかかる点と、その内側1点を除く。隣の人物が混ざらない
const cut=(m,cell)=>{const w=m.naturalWidth/4,h=m.naturalHeight/4,x=Math.ceil(cell%4*w)+1,y=Math.ceil((cell>>2)*h)+1;return[x,y,Math.floor(w)-2,Math.floor(h)-2]};
WU.portraitCut=cut;
G.customElements.define('gen-face',class extends HTMLElement{
 connectedCallback(){this.show()}
 show(){const d=this.dataset,id=d.p||(WU.S?portrait(d.c,d.x,d.n):null);if(this.now===id&&this.firstChild&&(this.ok||this.wait))return;
  this.now=id;this.ok=false;this.wait=false;this.innerHTML=WU.glyph('general');const q=P[id];if(!q)return;this.wait=true;
  load(q.sheet).then(m=>{if(this.now!==id)return;const z=Math.min(311,Math.ceil((this.clientWidth||104)*(G.devicePixelRatio||1))),c=document.createElement('canvas');c.className='fc';c.width=c.height=z;const t=c.getContext('2d');t.imageSmoothingQuality='high';t.drawImage(m,...cut(m,q.cell),0,0,z,z);this.replaceChildren(c);this.ok=true;this.wait=false}).catch(()=>{if(this.now===id)this.wait=false})}
});
// 将軍 c:x の顔。n:軍を去った将軍の所属国 使える画像がないときと、読めないときは、軍帽の印だけを出す
WU.face=(c,x,s,n)=>`<gen-face class="face ${s||''}" data-c="${c}" data-x="${x}"${n?` data-n="${n}"`:''} aria-hidden="true"></gen-face>`;
// 演出用の顔の画像(正方形の canvas)を渡す。画像がない将軍なら失敗する
WU.facePic=(c,x,n)=>{const q=P[portrait(c,x,n)];return q?load(q.sheet).then(m=>{const e=document.createElement('canvas');e.width=e.height=311;const t=e.getContext('2d');t.imageSmoothingQuality='high';t.drawImage(m,...cut(m,q.cell),0,0,311,311);return e}):Promise.reject()};
// 出ている顔を、いまの領土に合わせて描き直す
WU.reface=()=>{for(const e of document.querySelectorAll('gen-face'))e.show()};
})(globalThis);
