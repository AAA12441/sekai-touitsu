// 装備のシルエット(64×32、右向き)。世代は1-2、3-4、5-6の3段階
(function(G){'use strict';const WU=G.WU;
const wheels=(xs,y,r)=>xs.map(x=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`).join('');
const man=(x,k=0)=>`M${x} 6a3 3 0 1 1 6 0a3 3 0 1 1-6 0zM${x-1} 10h8l${1+k} 9h-3l1 11h-3l-2-8-2 8h-3l1-11zM${x+4} 13l13-3v2l-13 4z`;
const ART={
inf:[man(6)+man(28),man(6)+man(28)+'M45 8h8v2h-8z',man(8,3)+'M4 9h5v9H4zM27 8l22-2v4l-22 4z'+man(38,3)+'M34 9h5v9h-5z'],
at:['M8 26l12-8 3 2-10 9zM18 9h5v13h-5zM23 14h28v2H23z'+wheels([22],23,5),'M4 27l14-9 3 2-12 10zM16 8l8-2v16h-8zM24 12h32v3H24zM54 10h6v7h-6z'+wheels([21],23,6),'M6 28l12-12 10 12h-4l-6-7-7 7zM8 9l44-5 4 3-4 3L9 16zM2 8h7v9H2z'],
art:['M4 27l15-7 3 3-15 7zM18 18l28-13 2 4-26 13z'+wheels([23],22,7),'M2 28l17-9 3 3-16 9zM16 17L52 1l3 5-34 16z'+wheels([22],22,8),'M4 20h42l8 4v3H4zM8 17l40-15 3 7-36 11zM44 14h9l4 6H44z'+wheels([12,24,38,49],27,4)],
arm:['M8 18h40l5 4-5 7H11l-5-6zM17 11h17l3 7H14zM36 13h11v2H36zM22 8h7v3h-7z','M3 17h50l7 5-7 8H9l-7-7zM14 8h22l6 4-2 5H12zM40 10h22v3H40zM19 5h8v3h-8zM60 9h3v5h-3z','M2 19l6-3h44l10 5-7 9H8l-7-6zM12 9l22-2 12 6-4 3H10zM42 9h21v1H42zM42 12h21v1H42zM18 3h3v5h-3zM24 4h8v3h-8z'],
ftr:['M3 17l1-4 3-9h5l4 9h16l4-4h8l5 4 9 2 4 2-5 2-14 2H12zM20 20h20l-14 6h-8zM2 14l7 1-3 3H2z','M2 18l2-6 1-9h6l6 8 16 1 5-4h8l6 5 11 3-10 3-18 2H12zM16 19h24l-16 7h-9zM24 23h14v2H24z','M2 17l5-9h4l5 6 18-1 8-4 6 2 14 7-14 2-14 6H20l5-5z'],
bmb:['M2 13l1-10h7l6 9h30c8 0 14 3 16 6-4 3-11 4-19 4H12zM16 18h28l-14 8H18zM22 22h10v4H22zM44 9h6l4 3H42z','M1 14L4 3h7l6 9 8-1h26c7 1 11 4 12 6-4 3-10 4-18 4H11zM12 17h34L24 27H13zM20 22h9v4h-9zM32 20h8v4h-8zM3 5h9l-2 3H3z','M2 20L34 8l28 12-9 1-8-3-6 4-6-3-7 3-5-4-8 3z'],
aa:['M12 29l10-9 10 9h-4l-6-5-6 5zM18 14h8v7h-8zM24 15L44 1l2 3-20 15z','M6 28h34v3H6zM14 16h16v12H14zM24 17L44 0l3 3-19 18zM18 13L36 0l2 2-17 16z','M6 22h42l6 5H6zM10 9h8v13h-8zM20 18L46 2l6 1-2 5-27 14zM12 3h4v6h-4z'+wheels([14,28,42],28,3)],
nav:['M2 21h58l-7 9H9zM18 14h20v7H18zM24 7h4v7h-4zM32 8h3v6h-3zM42 17h9v4h-9zM50 17h9v1h-9zM8 17h7v4H8zM1 17h8v1H1z','M1 18h62l-6 12H8zM36 8h12v10H36zM40 2h4v6h-4zM8 15h7v2H8zM18 15h7v2h-7z','M1 20h61l-9 10H10zM22 20l5-13h9l7 13zM30 1h2v6h-2zM6 16l9-2v3zM47 16l9-2v3z']};
const pick=(c,g)=>ART[c][Math.min(2,Math.floor((g-1)/2))];
WU.icon=(c,g=1)=>`<svg viewBox="0 0 64 32" aria-hidden="true"><path d="${pick(c,g)}"/></svg>`;
const pc={};WU.iconPath=(c,g=1)=>pc[c+Math.floor((g-1)/2)]||(pc[c+Math.floor((g-1)/2)]=new Path2D(pick(c,g)));
// 国旗。画像は1度だけスタイルに入れ、画面では国の記号で呼び出す
{const st=document.createElement('style');st.textContent=Object.entries(WU.FLAG).map(([c,u])=>`.f-${c}{background-image:url("${u}")}`).join('\n');document.head.append(st)}
WU.mark=(n,s)=>`<span class="em ${s?'s ':''}f-${n}" role="img" aria-label="${WU.NAT[n][0]}の国旗"></span>`;
// 将軍の肖像。国の色を背にした影絵で、帽子・髪・襟を番号で組み合わせる
WU.face=(c,x,s)=>{let h=x*7+3;for(const k of c)h=(h*31+k.charCodeAt(0))>>>0;const p=n=>{const v=h%n;h=Math.floor(h/n)+x*13+n;return v},cap=p(5),hair=p(4),col=p(3),ex=p(4),I='#17190f',S=['#e6d3a8','#d3b88a','#c4a677'][p(3)];
const hat=['M13 17c0-9 22-9 22 0l2 3c-8-3-18-3-26 0z','M11 14c3-8 23-8 26 0l-2 5H13z','M14 18c-2-10 22-12 21-1l-3 1c-6-3-12-3-18 0z','M12 19c0-14 24-14 24 0l1 3H11z',''][cap],hr=['M15 20h2v7h-2zM31 20h2v7h-2z','M14 19h3v13l-4 2zM31 19h3l1 15-4-2z','M14 17c2-5 18-5 20 0v5l-3-3H17l-3 3z','M14 18c0-7 20-7 20 0l1 10-3-1-1-7H17l-1 7-3 1z'][hair];
return`<svg class="face ${s||''}" viewBox="0 0 48 48" aria-hidden="true"><path fill="${WU.NAT[c][2]}" d="M0 0h48v48H0z"/><path fill="#0003" d="M0 0h48L0 48z"/><path fill="${I}" d="M5 48c1-10 9-13 19-13s18 3 19 13z"/><path fill="${S}" d="M20 29h8v8l-4 3-4-3zM16 18c0-7 16-7 16 0v7c0 5-4 9-8 9s-8-4-8-9z"/><path fill="${I}" d="${hr}${cap===4?'M15 18c1-9 17-9 18 0-6-4-12-4-18 0z':hat}"/><path fill="#e8b53c" d="${['M22 13h4v3h-4z','M24 11l1 2h2l-1.500 1.500.5 2-2-1-2 1 .5-2L21 13h2z','M20 14h8v1.500h-8z'][cap===4?2:cap%3]}${['M12 41h6v1.500h-6zM30 41h6v1.500h-6z','M11 40l5-1v2l-5 1zM37 40l-5-1v2l5 1z','M31 42h7v3h-7z'][col]}"/><path fill="${I}" d="M19 22h3v1.300h-3zM26 22h3v1.300h-3z${['','M20 28c2-1.500 6-1.500 8 0l-1 1c-2-1-4-1-6 0z','M18 27c1 9 11 9 12 0-1 3-11 3-12 0z',''][ex]}"/></svg>`};
WU.man=n=>{n=Math.round(n);return n>=1e8?(n/1e8).toFixed(2)+'億':n>=1e6?Math.round(n/1e4).toLocaleString()+'万':n>=1e4?(n/1e4).toFixed(1)+'万':n.toLocaleString()};
// 表紙:作戦地図の卓と、灯りの下の戦車・爆撃機・軍艦
WU.poster=()=>{const f=(c,g,x,y,s,col,fl)=>`<path transform="translate(${x} ${y}) scale(${fl?-s:s} ${s})" fill="${col}" d="${pick(c,g)}"/>`;
return`<svg class="art" viewBox="0 0 390 300" role="img" aria-label="灯りの下に広げた作戦地図と戦車、爆撃機、軍艦"><defs><radialGradient id="lg" cx=".5" cy=".1" r=".95"><stop offset="0" stop-color="#f0d79a"/><stop offset=".45" stop-color="#b98e52"/><stop offset="1" stop-color="#141815"/></radialGradient><linearGradient id="tb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6d8ae"/><stop offset="1" stop-color="#a89463"/></linearGradient><linearGradient id="fd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141815" stop-opacity="0"/><stop offset="1" stop-color="#141815"/></linearGradient></defs>
<path fill="#141815" d="M0 0h390v300H0z"/><path fill="url(#lg)" d="M150 0h90l150 190v110H0V190z"/>
<path fill="#5d4a2b" d="M0 192h390v108H0z"/><path fill="url(#tb)" d="M34 128h322l34 132H0z"/>
<g fill="#6f8578" opacity=".85"><path d="M62 148c30-10 58-2 72 6s4 20-10 26-14 30-32 34-24-22-40-30-8-32 10-36zM112 214c18-4 34 8 30 20s-18 18-26 12-14-28-4-32zM186 146c20-8 56-10 92-6s54 6 60 18-18 18-34 22-18 24-34 18-30-16-46-14-10-14-24-16-28-16-14-22zM200 190c18-4 34 4 36 16s-12 30-24 32-26-44-12-48zM316 214c14-6 32 0 34 10s-20 16-32 10-14-14-2-20z"/></g>
<g fill="none" stroke="#b22d1c" stroke-width="3.5" stroke-linecap="round"><path d="M136 206c22-22 40-28 68-30M196 169l10 7-9 8M298 194c10 6 18 14 22 24M313 212l8 8 5-10"/><ellipse cx="222" cy="172" rx="24" ry="12" transform="rotate(-8 222 172)"/></g>
<path d="M20 250l104-104M370 250l-66-104M195 128v132" stroke="#8a774b" stroke-width="1" opacity=".6"/>
${f('bmb',3,92,36,2.7,'#2a2a20')}${f('ftr',3,40,20,1.05,'#3b3a2b')}${f('ftr',3,268,24,1.05,'#3b3a2b')}
<ellipse cx="116" cy="263" rx="98" ry="8" fill="#0005"/>${f('arm',3,20,176,2.95,'#2b3324')}<path transform="translate(20 176) scale(2.95)" fill="#59683f" d="M14 8h22l6 4-1 1H13zM3 17h50l3 2H2.500z"/>
<ellipse cx="300" cy="258" rx="80" ry="7" fill="#0005"/>${f('nav',1,370,192,2.2,'#2c3536',1)}<path transform="translate(370 192) scale(-2.2 2.200)" fill="#64757a" d="M2 21h58l-1 1.500H3zM18 14h20v1.500H18z"/>
<path fill="url(#fd)" d="M0 238h390v62H0z"/></svg>`};
})(globalThis);
