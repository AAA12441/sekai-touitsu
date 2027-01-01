// ゲームのバージョンと更新日。公開する変更のたびに、ここだけを書き換える
(function(G){'use strict';const WU=G.WU=G.WU||{};
WU.VERSION={n:'3.0.1',date:'2027-01-01'};
WU.verText=()=>`バージョン ${WU.VERSION.n}(${WU.VERSION.date.split('-').map(Number).join('/')} 更新)`;
})(globalThis);
