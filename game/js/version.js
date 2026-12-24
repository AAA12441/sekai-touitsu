// ゲームのバージョンと更新日。公開する変更のたびに、ここだけを書き換える
(function(G){'use strict';const WU=G.WU=G.WU||{};
WU.VERSION={n:'1.46.0',date:'2026-12-24'};
WU.verText=()=>`バージョン ${WU.VERSION.n}(${WU.VERSION.date.split('-').map(Number).join('/')} 更新)`;
})(globalThis);
