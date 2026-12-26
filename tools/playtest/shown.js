// 画面に出る見込み(自国から見た推定)と、実際に使われる確率の差を調べる
// node tools/playtest/shown.js <国> <難易度> <種,種,…> <月の上限>
const { play } = require('./bots.js'), [, , me, dif, se, max] = process.argv, D = { peace: [], ally: [], vassal: [], nap: [] };
for (const seed of se.split(',')) play({ s: 'C', me, dif: +dif, seed: +seed, max: +max, snap: S => {
  for (const e of WU.enemies(me)) if (!WU.wwHold(me, e)) D.peace.push([WU.peaceP(me, e, WU.noTerms(), me), WU.peaceP(me, e, WU.noTerms()), WU.nm(e), seed, S.t]);
  if (S.t % 6 === 0) for (const n of WU.alive()) for (const k of ['vassal', 'nap', 'ally']) if (n !== me && !WU.can(k, me, n)) D[k].push([WU.chance(k, me, n, true), WU.chance(k, me, n), WU.nm(n), seed, S.t]);
} });
for (const k in D) { const L = D[k], z = L.filter(x => x[0] === 0), far = L.filter(x => Math.abs(x[0] - x[1]) >= 20); console.log(k, '件数', L.length, '| 画面で0%:', z.length, 'うち実際は20%以上:', z.filter(x => x[1] >= 20).length, '50%以上:', z.filter(x => x[1] >= 50).length, '| 20点以上のずれ:', far.length, '| 平均のずれ', (L.reduce((a, x) => a + x[1] - x[0], 0) / (L.length || 1)).toFixed(1)); console.log('  例', JSON.stringify(far.sort((a, b) => Math.abs(b[0] - b[1]) - Math.abs(a[0] - a[1])).slice(0, 5))); }
