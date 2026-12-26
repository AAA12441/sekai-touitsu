// 自動プレイを途中で止め、その局面を JSON で書き出す(画面の localStorage の sekai2027 に入れて「セーブ1」で開く)
// node tools/playtest/snap.js <作戦> <国> <難易度> <種> <月数 か 地域の数(200r のように書く) か end> <出力> [war:その条件に加えて、交戦中になるまで待つ]
const { play } = require('./bots.js'), fs = require('fs'), [, , s, me, dif, seed, at, out, w] = process.argv;
if (at === '0') WU.newGame(me, +dif, +seed);
else { const n = parseInt(at), r = at.endsWith('r'); play({ s, me, dif: +dif, seed: +seed, max: 400, stop: S => at !== 'end' && (r ? WU.regs(me).length >= n : S.t >= n) && (!w || WU.enemies(me).length > 0) }); }
fs.writeFileSync(out, JSON.stringify(WU.S)); console.log(me, WU.S.t, '月', WU.regs(me).length, '地域', '敵', WU.enemies(me).map(WU.nm).join(), '味方', WU.allies(me).map(WU.nm).join(), 'KB', fs.statSync(out).size >> 10, WU.S.end);
