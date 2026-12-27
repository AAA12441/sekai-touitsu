// 題字「世界統一」を作る。node tools/buildlogo.js
// 1文字 100×100 の枠に、角ばった太い線で字を組む。書体は使わない。切れ目(cut)は、鉄板を切り抜いた型紙のつなぎ
const fs=require('fs'),path=require('path');
const R=(x,y,w,h)=>`M${x} ${y}h${w}v${h}h${-w}z`,P=(...p)=>'M'+p.map(a=>a.join(' ')).join('L')+'z';
const CH=[
 // 世
 {d:[R(2,30,96,13),R(18,8,14,82),R(18,79,78,13),R(45,8,14,54),R(45,53,41,11),R(72,8,14,56)],cut:[R(16,50,18,3.4),R(56,29,3,15)]},
 // 界
 {d:[R(14,5,72,11),R(14,5,13,45),R(73,5,13,45),R(14,39,72,11),R(43.500,5,13,45),R(14,22.500,72,10),P([42,50],[58,50],[42,64],[10,78],[2,68],[30,58]),P([42,50],[58,50],[70,58],[98,68],[90,78],[58,64]),P([32,66],[45,66],[45,78],[34,95],[20,95],[32,79]),R(57,66,13,29)],cut:[R(12,33.500,16,3),R(72,16.500,16,3)]},
 // 統
 {d:[P([20,4],[33,4],[20,22],[30,22],[37,13],[48,13],[24,43],[44,43],[44,53],[5,53],[5,43],[10,43],[18,32],[3,32],[3,22]),R(19,53,12,42),P([5,60],[15,60],[13,82],[2,82]),P([35,60],[44,60],[48,80],[38,80]),
  R(66,3,13,14),R(50,14,47,11),P([62,25],[76,25],[66,41],[80,41],[76,33],[88,33],[97,52],[52,52],[52,42]),P([59,57],[72,57],[72,72],[62,95],[47,95],[59,72]),P([79,57],[92,57],[92,83],[99,83],[99,95],[79,95])],cut:[R(17,66,16,3),R(77,70,17,3)]},
 // 一
 {d:[P([4,41],[88,41],[96,34],[96,57],[88,57],[4,57])],cut:[R(26,33,3.400,26),R(70,33,3.400,26)]}];
const G=8,W=CH.length*100+(CH.length-1)*G,body=(f,x)=>CH.map((c,i)=>`<g transform="translate(${i*(100+G)})">${f(c)}</g>`).join('');
const mask=body(c=>`<path fill="#fff" d="${c.d.join('')}"/><path fill="#000" d="${c.cut.join('')}"/>`);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -4 ${W+12} 110" role="img" aria-label="世界統一"><title>世界統一</title><defs><mask id="m" maskUnits="userSpaceOnUse" x="-6" y="-6" width="${W+12}" height="120">${mask}</mask><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4eedd"/><stop offset=".55" stop-color="#e2d8bd"/><stop offset="1" stop-color="#b9ab84"/></linearGradient></defs>
<g transform="translate(3 4)" fill="#0b0d0c" stroke="#0b0d0c" stroke-width="5" stroke-linejoin="miter">${body(c=>`<path d="${c.d.join('')}"/>`)}</g>
<g fill="#0b0d0c" stroke="#0b0d0c" stroke-width="5">${body(c=>`<path d="${c.d.join('')}"/>`)}</g>
<g mask="url(#m)"><path fill="url(#g)" d="M-6-6h${W+12}v120H-6z"/></g></svg>`;
fs.writeFileSync(path.join(__dirname,'../game/assets/title/logo.svg'),svg.replace(/\.(\d)00/g,'.$1')+'\n');console.log(svg.length);
