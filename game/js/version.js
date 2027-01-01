// ゲームのバージョンと更新日。公開する変更のたびに、ここだけを書き換える
(function(G){'use strict';const WU=G.WU=G.WU||{};
WU.VERSION={n:'2.38.0',date:'2027-01-01'};
WU.verText=()=>`バージョン ${WU.VERSION.n}(${WU.VERSION.date.split('-').map(Number).join('/')} 更新)`;
})(globalThis);
