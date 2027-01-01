// 作戦 × 国 × 難易度 × 種 をまとめて回し、1行1回の JSON で書き出す
// node tools/playtest/run.js <出力ファイル> <作戦 ABCDEFGHIJ> <国 USA,JPN,LKA> <難易度 1> <種 1,2,3> [月の上限]
const { fork } = require('child_process'), fs = require('fs'), os = require('os');
if (process.argv[2] === '--one') { const { play } = require('./bots.js'); process.on('message', j => { let r; try { r = play(j); } catch (e) { r = { ...j, end: 'error', err: String(e.stack).slice(0, 600) }; } process.send(r); }); }
else {
  const [, , out, st, na, di, se, max = 400] = process.argv, Q = [];
  for (const seed of se.split(',')) for (const dif of di.split(',')) for (const s of st) for (const me of na.split(',')) Q.push({ s, me, dif: +dif, seed: +seed, max: +max });
  const n = Q.length; let k = 0; for (let i = 0; i < Math.min(os.cpus().length, n); i++) { const p = fork(__filename, ['--one']), go = () => { const j = Q.shift(); j ? p.send(j) : p.kill(); }; p.on('message', r => { fs.appendFileSync(out, JSON.stringify(r) + '\n'); console.log(`${++k}/${n} ${r.s} ${r.me} 難${r.dif} 種${r.seed} ${r.end} ${r.t}か月 最大${r.pk} 残り${r.nleft} ${r.sec}秒 ${r.err || ''}`); go(); }); go(); }
}
