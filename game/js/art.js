// 国旗・将軍の肖像・表紙
(function(G){'use strict';const WU=G.WU;
// 国旗。画像は1度だけスタイルに入れ、画面では国の記号で呼び出す
{const st=document.createElement('style');st.textContent=Object.entries(WU.FLAG).map(([c,u])=>`.f-${c}{background-image:url("${u}")}`).join('\n');document.head.append(st)}
WU.mark=(n,s)=>`<span class="em ${s?'s ':''}f-${n}" role="img" aria-label="${WU.NAT[n][0]}の国旗"></span>`;
// 将軍の肖像。国の色を背にした影絵で、帽子・髪・襟を番号で組み合わせる
WU.face=(c,x,s)=>{let h=x*7+3;for(const k of c)h=(h*31+k.charCodeAt(0))>>>0;const p=n=>{const v=h%n;h=Math.floor(h/n)+x*13+n;return v},cap=p(5),hair=p(4),col=p(3),ex=p(4),I='#17190f',S=['#e6d3a8','#d3b88a','#c4a677'][p(3)];
const hat=['M13 17c0-9 22-9 22 0l2 3c-8-3-18-3-26 0z','M11 14c3-8 23-8 26 0l-2 5H13z','M14 18c-2-10 22-12 21-1l-3 1c-6-3-12-3-18 0z','M12 19c0-14 24-14 24 0l1 3H11z',''][cap],hr=['M15 20h2v7h-2zM31 20h2v7h-2z','M14 19h3v13l-4 2zM31 19h3l1 15-4-2z','M14 17c2-5 18-5 20 0v5l-3-3H17l-3 3z','M14 18c0-7 20-7 20 0l1 10-3-1-1-7H17l-1 7-3 1z'][hair];
return`<svg class="face ${s||''}" viewBox="0 0 48 48" aria-hidden="true"><path fill="${WU.NAT[c][2]}" d="M0 0h48v48H0z"/><path fill="#0003" d="M0 0h48L0 48z"/><path fill="${I}" d="M5 48c1-10 9-13 19-13s18 3 19 13z"/><path fill="${S}" d="M20 29h8v8l-4 3-4-3zM16 18c0-7 16-7 16 0v7c0 5-4 9-8 9s-8-4-8-9z"/><path fill="${I}" d="${hr}${cap===4?'M15 18c1-9 17-9 18 0-6-4-12-4-18 0z':hat}"/><path fill="#e8b53c" d="${['M22 13h4v3h-4z','M24 11l1 2h2l-1.500 1.500.5 2-2-1-2 1 .5-2L21 13h2z','M20 14h8v1.500h-8z'][cap===4?2:cap%3]}${['M12 41h6v1.500h-6zM30 41h6v1.500h-6z','M11 40l5-1v2l-5 1zM37 40l-5-1v2l5 1z','M31 42h7v3h-7z'][col]}"/><path fill="${I}" d="M19 22h3v1.300h-3zM26 22h3v1.300h-3z${['','M20 28c2-1.500 6-1.500 8 0l-1 1c-2-1-4-1-6 0z','M18 27c1 9 11 9 12 0-1 3-11 3-12 0z',''][ex]}"/></svg>`};
WU.man=n=>{n=Math.round(n);return n>=1e12?(n/1e12).toFixed(2)+'兆':n>=1e8?(n/1e8).toFixed(2)+'億':n>=1e6?Math.round(n/1e4).toLocaleString()+'万':n>=1e4?(n/1e4).toFixed(1)+'万':n.toLocaleString()};
// 表紙:作戦地図の卓と、灯りの下の戦車・爆撃機・軍艦
WU.poster=()=>{const f=(k,x,y,s,col,fl)=>`<path transform="translate(${x} ${y}) scale(${fl?-s:s} ${s})" fill="${col}" d="${WU.WEAPON[k]}"/>`;
return`<svg class="art" viewBox="0 0 390 300" role="img" aria-label="灯りの下に広げた作戦地図と戦車、爆撃機、軍艦"><defs><radialGradient id="lg" cx=".5" cy=".1" r=".95"><stop offset="0" stop-color="#f0d79a"/><stop offset=".45" stop-color="#b98e52"/><stop offset="1" stop-color="#141815"/></radialGradient><linearGradient id="tb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6d8ae"/><stop offset="1" stop-color="#a89463"/></linearGradient><linearGradient id="fd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141815" stop-opacity="0"/><stop offset="1" stop-color="#141815"/></linearGradient></defs>
<path fill="#141815" d="M0 0h390v300H0z"/><path fill="url(#lg)" d="M150 0h90l150 190v110H0V190z"/>
<path fill="#5d4a2b" d="M0 192h390v108H0z"/><path fill="url(#tb)" d="M34 128h322l34 132H0z"/>
<g fill="#6f8578" opacity=".85"><path d="M62 148c30-10 58-2 72 6s4 20-10 26-14 30-32 34-24-22-40-30-8-32 10-36zM112 214c18-4 34 8 30 20s-18 18-26 12-14-28-4-32zM186 146c20-8 56-10 92-6s54 6 60 18-18 18-34 22-18 24-34 18-30-16-46-14-10-14-24-16-28-16-14-22zM200 190c18-4 34 4 36 16s-12 30-24 32-26-44-12-48zM316 214c14-6 32 0 34 10s-20 16-32 10-14-14-2-20z"/></g>
<g fill="none" stroke="#b22d1c" stroke-width="3.5" stroke-linecap="round"><path d="M136 206c22-22 40-28 68-30M196 169l10 7-9 8M298 194c10 6 18 14 22 24M313 212l8 8 5-10"/><ellipse cx="222" cy="172" rx="24" ry="12" transform="rotate(-8 222 172)"/></g>
<path d="M20 250l104-104M370 250l-66-104M195 128v132" stroke="#8a774b" stroke-width="1" opacity=".6"/>
${f('b2',109,22,2.7,'#2a2a20')}<g transform="rotate(-90 62 66)">${f('f22',30,50,1,'#6b684d')}</g><g transform="rotate(-90 328 66)">${f('f22',296,50,1,'#6b684d')}</g>
<ellipse cx="116" cy="263" rx="98" ry="8" fill="#0005"/>${f('tank2',20,172,2.95,'#2b3324')}
<ellipse cx="300" cy="258" rx="80" ry="7" fill="#0005"/>${f('dd2',228,192,2.2,'#2c3536')}
<path fill="url(#fd)" d="M0 238h390v62H0z"/></svg>`};
})(globalThis);
