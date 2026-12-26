// 最初の月に、見込み25%以上の国すべてへ属国化を求めたら、何か国が応じるか
// node tools/playtest/vassal.js <国,国> <種,種>
require('./bots.js');const W = WU;
for (const me of process.argv[2].split(',')) for (const seed of process.argv[3].split(',')) {
  W.newGame(me, 1, +seed); let n = 0, ok = 0, sh = 0, re = 0; const m0 = W.S.N[me].mo, i0 = W.infl(me);
  for (const e of W.alive()) { if (e === me || W.can('vassal', me, e)) continue; const p = W.chance('vassal', me, e, true); if (p < 25) continue; sh += p; re += W.chance('vassal', me, e); n++; if (W.act('vassal', me, e).ok) ok++; }
  W.refresh(); console.log(W.nm(me), '種', seed, '求めた国', n, '応じた国', ok, '画面の見込みの平均', Math.round(sh / n), '本当の見込みの平均', Math.round(re / n), '使った資金', Math.round(m0 - W.S.N[me].mo), '影響力%', (i0 * 100).toFixed(2), 'から', (W.infl(me) * 100).toFixed(2));
}
