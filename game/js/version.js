// ゲームのバージョンと更新日。公開する変更のたびに、ここだけを書き換える
(function(G){'use strict';const WU=G.WU=G.WU||{};
WU.VERSION={n:'1.20.0',date:'2026-12-23'};
WU.verText=()=>`バージョン ${WU.VERSION.n}(${WU.VERSION.date.split('-').map(Number).join('/')} 更新)`;
})(globalThis);
