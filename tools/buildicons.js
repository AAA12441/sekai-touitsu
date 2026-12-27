// アイコンの原画(icons.txt)から、game/js/icons.js と、一覧の docs/design/icons.svg を作る。node tools/buildicons.js
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');
const I={};let k=null;for(const l of fs.readFileSync(path.join(__dirname,'icons.txt'),'utf8').split('\n')){if(l[0]===';'||!l)continue;if(l[0]==='@'){k=l.slice(1);if(I[k])throw k+' が2つある';I[k]=[]}else I[k].push(l)}
for(const k in I)if(I[k].length!==16||I[k].some(r=>r.length!==16||/[^.#o]/.test(r)))throw new Error(`${k}: 16×16ではない ${I[k].length}行 ${I[k].map(r=>r.length)}`);
// 横に続く点をまとめ、同じ幅で縦に続く帯もまとめる。24×24の座標(1点=1.5)
const path1=(g,on)=>{const B=[],n=v=>String(+(v*1.5).toFixed(1)).replace(/^0\./,'.');g.forEach((r,y)=>{for(let x=0;x<16;x++)if(on.includes(r[x])){let e=x;while(e<16&&on.includes(r[e]))e++;const b=B.find(b=>b.x===x&&b.e===e&&b.y1===y);if(b)b.y1++;else B.push({x,e,y,y1:y+1});x=e}});return B.map(b=>`M${n(b.x)} ${n(b.y)}h${n(b.e-b.x)}v${n(b.y1-b.y)}h-${n(b.e-b.x)}z`).join('')};
const G=Object.fromEntries(Object.entries(I).map(([k,g])=>[k,[path1(g,'#'),path1(g,'o')]]));
fs.writeFileSync(path.join(R,'game/js/icons.js'),`// 画面のアイコン。原画は tools/icons.txt の16×16の点。tools/buildicons.js で作る。手で直さない
// GL:[明るい面,影の面] 色は文字の色に合わせ、影の面は半分の濃さで塗る。GLYPH:2つを合わせた形(地図の印で使う)
(function(G){'use strict';const WU=G.WU=G.WU||{};
const GL={
${Object.entries(G).map(([k,v])=>`${k}:['${v[0]}','${v[1]}']`).join(',\n')}
};
WU.GL=GL;WU.GLYPH=Object.fromEntries(Object.entries(GL).map(([k,v])=>[k,v[0]+v[1]]));
WU.glyph=k=>GL[k]?\`<svg class="gi" viewBox="0 0 24 24" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="\${GL[k][0]}"/>\${GL[k][1]?\`<path opacity=".5" d="\${GL[k][1]}"/>\`:''}</svg>\`:'';
})(globalThis);
`);
const K=Object.keys(G),C=10;fs.mkdirSync(path.join(R,'docs/design'),{recursive:true});
fs.writeFileSync(path.join(R,'docs/design/icons.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${C*64} ${Math.ceil(K.length/C)*64}" shape-rendering="crispEdges"><path fill="#222724" d="M0 0h${C*64}v${Math.ceil(K.length/C)*64}H0z"/>${K.map((k,i)=>`<g id="${k}" fill="#ecebe3" transform="translate(${i%C*64+8} ${Math.floor(i/C)*64+8}) scale(2)"><title>${k}</title><path d="${G[k][0]}"/><path opacity=".5" d="${G[k][1]}"/></g>`).join('')}</svg>\n`);
console.log(K.length+'個');
