// 国旗・将軍の肖像
(function(G){'use strict';const WU=G.WU;
// 国旗。画像は1度だけスタイルに入れ、画面では国の記号で呼び出す
{const st=document.createElement('style');st.textContent=Object.entries(WU.FLAG).map(([c,u])=>`.f-${c}{background-image:url("${u}")}`).join('\n');document.head.append(st)}
WU.mark=(n,s)=>`<span class="em ${s?'s ':''}f-${n}" role="img" aria-label="${WU.NAT[n][0]}の国旗"></span>`;
// 将軍の肖像。国の色を背にした影絵で、帽子・髪・襟を番号で組み合わせる
WU.face=(c,x,s)=>{let h=x*7+3;for(const k of c)h=(h*31+k.charCodeAt(0))>>>0;const p=n=>{const v=h%n;h=Math.floor(h/n)+x*13+n;return v},cap=p(5),hair=p(4),col=p(3),ex=p(4),I='#17190f',S=['#e6d3a8','#d3b88a','#c4a677'][p(3)];
const hat=['M13 17c0-9 22-9 22 0l2 3c-8-3-18-3-26 0z','M11 14c3-8 23-8 26 0l-2 5H13z','M14 18c-2-10 22-12 21-1l-3 1c-6-3-12-3-18 0z','M12 19c0-14 24-14 24 0l1 3H11z',''][cap],hr=['M15 20h2v7h-2zM31 20h2v7h-2z','M14 19h3v13l-4 2zM31 19h3l1 15-4-2z','M14 17c2-5 18-5 20 0v5l-3-3H17l-3 3z','M14 18c0-7 20-7 20 0l1 10-3-1-1-7H17l-1 7-3 1z'][hair];
return`<svg class="face ${s||''}" viewBox="0 0 48 48" aria-hidden="true"><path fill="${WU.NAT[c][2]}" d="M0 0h48v48H0z"/><path fill="#0003" d="M0 0h48L0 48z"/><path fill="${I}" d="M5 48c1-10 9-13 19-13s18 3 19 13z"/><path fill="${S}" d="M20 29h8v8l-4 3-4-3zM16 18c0-7 16-7 16 0v7c0 5-4 9-8 9s-8-4-8-9z"/><path fill="${I}" d="${hr}${cap===4?'M15 18c1-9 17-9 18 0-6-4-12-4-18 0z':hat}"/><path fill="#e8b53c" d="${['M22 13h4v3h-4z','M24 11l1 2h2l-1.500 1.500.5 2-2-1-2 1 .5-2L21 13h2z','M20 14h8v1.500h-8z'][cap===4?2:cap%3]}${['M12 41h6v1.500h-6zM30 41h6v1.500h-6z','M11 40l5-1v2l-5 1zM37 40l-5-1v2l5 1z','M31 42h7v3h-7z'][col]}"/><path fill="${I}" d="M19 22h3v1.300h-3zM26 22h3v1.300h-3z${['','M20 28c2-1.500 6-1.500 8 0l-1 1c-2-1-4-1-6 0z','M18 27c1 9 11 9 12 0-1 3-11 3-12 0z',''][ex]}"/></svg>`};
WU.man=n=>{n=Math.round(n);return n>=1e12?(n/1e12).toFixed(2)+'兆':n>=1e8?(n/1e8).toFixed(2)+'億':n>=1e6?Math.round(n/1e4).toLocaleString()+'万':n>=1e4?(n/1e4).toFixed(1)+'万':n.toLocaleString()};
})(globalThis);
