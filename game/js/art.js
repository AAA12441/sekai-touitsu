// 国旗・将軍の肖像
(function(G){'use strict';const WU=G.WU;
// 国旗。画像は1度だけスタイルに入れ、画面では国の記号で呼び出す
{const st=document.createElement('style');st.textContent=Object.entries(WU.FLAG).map(([c,u])=>`.f-${c}{background-image:url("${u}")}`).join('\n');document.head.append(st)}
WU.mark=(n,s)=>`<span class="em ${s?'s ':''}f-${n}" role="img" aria-label="${WU.NAT[n][0]}の国旗"></span>`;
WU.man=n=>{n=Math.round(n);return n>=1e12?(n/1e12).toFixed(2)+'兆':n>=1e8?(n/1e8).toFixed(2)+'億':n>=1e6?Math.round(n/1e4).toLocaleString()+'万':n>=1e4?(n/1e4).toFixed(1)+'万':n.toLocaleString()};
})(globalThis);
