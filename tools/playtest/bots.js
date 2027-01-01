// 作戦ごとの自動プレイヤー(調査用)。1回分を最後まで遊び、記録を返す
// 使い方:const {play}=require('./bots.js');play({s:'A',me:'JPN',dif:1,seed:1,max:400})
// 他国の強さは、画面で見えるのと同じ W.est と、見込みの W.chance(…,true) だけで判断する
for (const f of ['map', 'data', 'generals', 'passives', 'demodata', 'demography', 'engine', 'politicsData', 'partiesData', 'partyNames', 'election', 'politics', 'politicsAI', 'steward', 'lateData', 'nations', 'invade', 'worldStats']) require(`../../game/js/${f}.js`);
const W = WU, S = () => W.S;
const NAMES = { A: '同盟で進む', B: '陣営で進む', C: '同盟を結ばない', D: '中立で育てる', E: '外交で従わせる', F: '序盤から速攻', G: '同盟を裏切る', H: '初心者', I: '小国をていねいに', J: '小国をていねいに(自動侵攻・降伏勧告・併合も使う)' };

const others = me => W.alive().filter(n => n !== me);
const est = (me, n) => W.est(me, n);
// 宣戦すると敵になりそうな国も足した、相手の強さ
const load = (me, n) => est(me, n) + W.backers(S().N[n].vs || n).filter(z => z !== n && !W.friend(z, me)).reduce((a, z) => a + est(me, z) * .6, 0);
const border = me => new Set(W.regs(me).flatMap(W.nb).map(i => S().R[i].o).filter(o => o !== me));
const foePow = me => W.enemies(me).reduce((a, e) => a + est(me, e), 0);
const act = (st, ty, n, c) => { const r = W.act(ty, st.me, n, c); st.act[ty] = (st.act[ty] || 0) + 1; if (r.ok) st.ok[ty] = (st.ok[ty] || 0) + 1; return r; };

// 宣戦する相手。国境を接する国、なければ海の向こうの国から、いちばん弱い国
function target(st, k, skip = () => false) {
  const me = st.me, pw = S().N[me].pw, L = o => !W.can('war', me, o) && !skip(o);
  let c = [...border(me)].filter(L);
  if (!c.length) c = others(me).filter(o => L(o) && S().N[o].cap >= 0 && W.regs(o).some(W.coast));
  if (!c.length) c = others(me).filter(L);
  const b = c.map(o => [o, load(me, o)]).sort((a, b) => a[1] - b[1])[0];
  return b && b[1] < pw * k ? b[0] : null;
}
function war(st, n) { if (!n) return; if (st.firstWar === null) st.firstWar = S().t; st.wars++; act(st, 'war', n); }

// 攻撃。同盟国に頼む作戦では、共同作戦の月の攻撃と、合同出兵を先に行う
function fight(st, help) {
  const me = st.me; if (!W.enemies(me).length) return;
  if (help) {
    for (const e of W.enemies(me)) for (const a of [...W.allies(me), ...W.mates(me)]) if (!W.can('call', me, a) && W.chance('call', me, a, true) >= 30) act(st, 'call', a);
    const T = new Map(); for (const i of W.regs(me)) for (const j of W.nb(i)) if (W.war(me, S().R[j].o) && W.movable(i, me).m > 150) T.set(j, [...(T.get(j) || []), [i, .85, me]]);
    let asked = 0;
    for (const [t, own] of [...T].sort((a, b) => W.value(b[0]) - W.value(a[0])).slice(0, 12)) {
      const src = [...own.filter(x => W.movable(x[0], me).m > 150)]; if (!src.length || !W.war(me, S().R[t].o)) continue;
      const op = W.opNow(t);
      if (!op && !W.opAt(t)) {
        for (const z of W.partners(me, t)) { const c = W.coChance(me, z, t, 'ask'); if (c >= 35 && asked < 6) { asked++; const r = W.coAsk(me, z, t, 'ask'); st.co += r.ok ? 1 : 0; } }
      }
      const all = [...src, ...W.coSrc(me, t)]; if (all.length === src.length && !op) {
        const f = W.forecast(me, src, t); if (f && f.p < .5 && asked < 6) for (const z of W.alive()) if (z !== me && !W.opNo(z, t) && !S().N[me].dn['op' + z] && W.opChance(z, t) >= 35 && asked < 6) { asked++; const r = W.opAsk(z, t, 2); st.op += r.ok ? 1 : 0; }
        continue;
      }
      if (W.strikeCost(me, all, W.take, t) > S().N[me].mo) continue;
      const f = W.forecast(me, all, t, 30, W.genBest(me, src.map(x => x[0]), t));
      if (f && f.p >= .55) { const r = W.attack(me, all, t, undefined, W.genBest(me, src.map(x => x[0]), t)); if (r) { st.atk++; if (r.took) st.took++; if (r.co.length) st.coAtk++; } if (S().end) return; }
    }
  }
  W.aiAttack(me, 30); if (!S().end) W.aiAttack(me, 30);
}
// 作戦Jは、世界の国力の半分を超えたら、条件なしの講和をしない(12か月の条約で、最後の国を攻められなくなるため)
const pressOn = st => st.s === 'J' && W.infl(st.me) > .5;
// 講和。勝っていれば属国化を求め、行き詰まったら条件なしで終える
function talks(st, vs = true) {
  const me = st.me;
  for (const e of W.enemies(me)) {
    if (!W.war(me, e) || W.can('peace', me, e)) continue;
    if (vs && !W.vsNo(me, e, 1)) { const T = { ...W.noTerms(), vs: 1 }; if (W.peaceP(me, e, T, me) >= 45) { const r = W.propose(e, T); if (r.ok) { st.ok.vsWar = (st.ok.vsWar || 0) + 1; continue; } } }
    const x = S().N[me], tired = x.we > 60, lose = foePow(me) > x.pw * 1.6, stall = S().t - st.lastGain > 10; if (pressOn(st)) continue;
    if ((tired || lose || stall) && !W.wwHold(me, e) && W.peaceP(me, e, W.noTerms(), me) >= 25) W.propose(e, W.noTerms());
  }
}
const calm = me => { const x = S().N[me]; return !W.enemies(me).length && !W.preps(me).length && x.we < 35; };
// 同盟を増やす。top:目標の数
function befriend(st, top, pool) {
  const me = st.me, x = S().N[me]; if (W.allies(me).length >= top) return;
  const L = (pool || others(me)).filter(n => !W.war(me, n) && !W.friend(me, n) && !S().N[n].vs).sort((a, b) => W.rel(me, b) - W.rel(me, a) + (est(me, b) - est(me, a)) / 4e5).slice(0, 4);
  for (const n of L) {
    if (!W.can('ally', me, n) && W.chance('ally', me, n, true) >= 35) { act(st, 'ally', n); continue; }
    if (!W.can('good', me, n) && x.mo > W.price('good', me, n) * 2) act(st, 'good', n);
    if (!W.can('aid', me, n) && x.mo > W.aidBase(n) * 4) act(st, 'aid', n, W.aidBase(n));
    if (!W.can('trade', me, n) && W.chance('trade', me, n, true) >= 45) act(st, 'trade', n);
  }
}
// 属国化と併合。min:求める見込みの下限
function vassalize(st, min) {
  const me = st.me, x = S().N[me]; for (const n of others(me)) {
    if (!S().N[n].al) continue;
    if (S().N[n].vs === me) { if (!W.can('annex', me, n) && W.chance('annex', me, n, true) >= 25) act(st, 'annex', n); else if (W.rel(me, n) < 60 && x.mo > 3 * W.price('good', me, n) && !W.can('good', me, n)) act(st, 'good', n); }
    else if (!W.can('vassal', me, n) && W.chance('vassal', me, n) >= min) act(st, 'vassal', n);
  }
}
// 敵が味方だけになったとき、いちばん弱い味方から縁を切る
function turnOn(st) {
  const me = st.me, b = W.member(me); if (st.turned === null) st.turned = S().t;
  if (b) { if (b.h === me && !W.blocNo('end')) { W.blocAct('end'); return; } if (!W.blocNo('leave')) W.blocAct('leave'); return; }
  const a = W.allies(me).filter(n => !W.can('brk', me, n)).sort((p, q) => est(me, p) - est(me, q))[0]; if (a) act(st, 'brk', a);
}

const BOT = {
  A(st) { const me = st.me; befriend(st, 6); fight(st, true); talks(st); if (calm(me) && S().t >= 6) { const n = target(st, 1.1 + .1 * W.allies(me).length); if (n) war(st, n); else if (!others(me).some(o => !W.can('war', me, o))) turnOn(st); } if (S().t > 60) vassalize(st, 50); },
  B(st) {
    const me = st.me, b = W.member(me), x = S().N[me];
    if (!b) { befriend(st, 4); if (S().t > 8) { if (!W.blocNo('found')) { if (W.blocAct('found').ok) st.bloc++; } else { const q = S().bl.filter(q => !W.blocNo('join', q)).sort((p, q) => W.joinP(q) - W.joinP(p))[0]; if (q && W.joinP(q) >= 40 && W.blocAct('join', q).ok) st.bloc++; } } }
    else {
      if (b.s > 35 && !W.blocNo('mend') && x.mo > 3 * W.blocCost.mend(b)) W.blocAct('mend');
      const z = others(me).filter(n => !W.blocNo('invite', n) && W.inviteP(n) >= 40).sort((p, q) => est(me, q) - est(me, p))[0]; if (z && x.mo > 2 * W.blocCost.invite(z)) W.blocAct('invite', z);
      if (b.h === me && calm(me)) for (const q of S().bl) if (q !== b && !W.blocNo('war', q) && b.m.reduce((a, m) => a + est(me, m), 0) > 1.3 * q.m.reduce((a, m) => a + est(me, m), 0)) { st.bigWar++; if (st.firstWar === null) st.firstWar = S().t; st.wars++; W.blocAct('war', q); break; }
      if (W.inBigWar(b)) for (const n of others(me)) if (!W.blocNo('urge', n) && W.urgeP(n) >= 50 && x.mo > 3 * W.blocCost.invite(n)) W.blocAct('urge', n);
    }
    fight(st, true); talks(st); if (calm(me) && S().t >= 12) { const n = target(st, 1.1, o => W.blocOf(o)); if (n) war(st, n); else if (!others(me).some(o => !W.can('war', me, o))) turnOn(st); } if (S().t > 60) vassalize(st, 50);
  },
  C(st) { const me = st.me; fight(st); talks(st, false); if (calm(me) && S().t >= 4) war(st, target(st, .75)); },
  D(st) {
    const me = st.me, x = S().N[me];
    if (S().t < 120) { for (const n of [...border(me), ...others(me).filter(n => W.rel(me, n) > 20)]) { if (!W.can('nap', me, n) && W.chance('nap', me, n, true) >= 35) act(st, 'nap', n); if (!W.can('trade', me, n) && W.chance('trade', me, n, true) >= 40) act(st, 'trade', n); if (W.rel(me, n) < 30 && !W.can('good', me, n) && x.mo > 4 * W.price('good', me, n)) act(st, 'good', n); }
      const L = W.regs(me); for (const i of L) { if (x.mo > 2500 && !W.canRaise(me, i, 'fac')) { W.raise(me, i, 'fac'); } else if (x.mo > 2500 && !W.canRaise(me, i, 'lab')) W.raise(me, i, 'lab'); if (x.mo > 4000 && (S().R[i].dv || 0) < 3) W.develop(me, i); } fight(st); talks(st); return; }
    fight(st); talks(st); vassalize(st, 50); if (calm(me)) war(st, target(st, .85));
  },
  E(st) { const me = st.me; vassalize(st, 25); fight(st); talks(st); if (calm(me)) { const c = [...border(me)].filter(n => !W.can('vassal', me, n)).sort((a, b) => est(me, a) - est(me, b))[0]; if (c && W.rel(me, c) < 50 && !W.can('good', me, c)) act(st, 'good', c); if (S().t - st.lastGain > 8 && S().t >= 12) war(st, target(st, .7)); } },
  F(st) { const me = st.me; for (let k = 0; k < 3 && W.enemies(me).length < 4; k++) { const n = target(st, 1.0 - foePow(me) / S().N[me].pw); if (!n) break; war(st, n); } fight(st); talks(st); vassalize(st, 60); },
  G(st) { const me = st.me; if (S().t < 60) befriend(st, 5, S().t < 24 ? [...border(me)] : null); fight(st, S().t < 60); talks(st); if (calm(me) && S().t >= 12) { const n = target(st, .85); if (n) war(st, n); if (S().t >= 60) { const a = W.allies(me).filter(o => !W.can('brk', me, o) && est(me, o) < S().N[me].pw * .7).sort((a, b) => (border(me).has(b) - border(me).has(a)) || est(me, a) - est(me, b))[0]; if (a && (!n || W.allies(me).length > 1)) { act(st, 'brk', a); if (st.turned === null) st.turned = S().t; } } } if (S().t > 60) vassalize(st, 50); },
  // 案内にあることだけ:徴兵、スキル、月を進める。4か月目からは委任。1年に1回、隣のいちばん弱い国へ宣戦し、「攻撃」の画面の見込みがよい所を月に2か所だけ攻める
  H(st) {
    const me = st.me, x = S().N[me]; if (S().t < 3) { W.draftAll(me, x.mo * .5); const c = W.SKS.filter(c => !W.learnNo(me, c))[0]; if (c) W.learn(me, c); }
    if (W.enemies(me).length) W.aiAttack(me, 2); if (S().t >= 12 && S().t % 12 === 0 && !W.enemies(me).length) { const c = [...border(me)].filter(o => !W.can('war', me, o)).sort((a, b) => est(me, a) - est(me, b))[0]; if (c && est(me, c) < S().N[me].pw) war(st, c); }
  },
  // 赤字の小国向け:最初に兵を収入に見合う数まで減らし、強い隣国と同盟、資金は開発へ。勝てる相手だけを同盟国と攻める(徴兵は任せない)
  I(st) {
    const me = st.me, x = S().N[me], inc = W.income(me), wr = W.enemies(me).length;
    if (!wr && inc.net < inc.base * .25) { const c = Math.min(.9, (inc.base * .25 - inc.net) / Math.max(1, inc.up)); W.disbandAll(me, c, false); st.cut++; }
    if (S().t === 0 && !wr) war(st, target(st, .5));
    befriend(st, 4); fight(st, true); talks(st); vassalize(st, 35);
    { const Q = W.steward, p = Q.devPlan(x.mo * .5, 'rec'); if (p) Q.runDev(p); }
    if (calm(me)) { const n = target(st, .9 + .1 * W.allies(me).length); if (n) { if (x.mo > 200) W.draftAll(me, x.mo * .5); war(st, n); } else if (!others(me).some(o => !W.can('war', me, o))) turnOn(st); }
  },
  // I に、3.5.0 の仕組みを足したもの。攻めるのは自動侵攻に任せ、領土の半分以上を取れる見込みになったら降伏を勧告し、併合の申し出は受ける
  J(st) {
    const me = st.me, X = W.nations; for (const e of W.enemies(me)) W.invade.start(e);
    for (const e of W.enemies(me)) if (W.war(me, e) && !X.callNo(e) && X.callP(e).p >= 30) { const g = W.draftGuess(e, me); if (g[0] * 2 >= g[1]) { const ok = X.call(e).ok; st.call[ok ? 0 : 1]++; } }
    const L = X.offers().map(o => o.f); if (L.length) st.join += X.accept(L).ok.length; if (S().end) return; BOT.I(st);
  }
};
// 届いた申し出への返事
function reply(st, o) {
  const me = st.me, s = st.s === 'J' ? 'I' : st.s, t = o.ty;
  if (t === 'peace') { const T = o.T || W.noTerms(), v = W.standing(o.f); if (pressOn(st) && !W.isYield(T)) return false; return s === 'H' ? true : W.isYield(T) && (s !== 'F') || v < -10 || S().N[me].we > 60 || foePow(me) > S().N[me].pw * 1.5; }
  if (t === 'bpeace') return S().N[me].we > 40; if (t === 'vote') return S().N[me].we > 40 || foePow(me) > S().N[me].pw;
  if (s === 'C') return false; if (s === 'H') return t !== 'deal' || true;
  if (t === 'deal') return true; if (t === 'trade') return true; if (t === 'nap') return 'DABGI'.includes(s);
  if (t === 'ally') return 'ABGI'.includes(s) && (s !== 'G' || S().t < 60); if (t === 'join') return 'ABGI'.includes(s) && est(me, o.e) < S().N[me].pw * 2.5;
  if (t === 'op' || t === 'pass' || t === 'base') return 'ABI'.includes(s); if (t === 'coal') return 'AB'.includes(s); if (t === 'bloc' || t === 'ww') return s === 'B';
  return false;
}
function month(st) {
  const s = S(), me = st.me, x = s.N[me], small = st.s === 'I' || st.s === 'J';
  for (const q of s.dq.slice()) { W.draftRun(q); W.draftEnd(q); } s.dq.length = 0;
  // 向こうから何も求められず、戦争もなく、始められるスキルも警告もない月
  const canSk = W.SKS.some(c => !W.learnNo(me, c)) || W.CIVS.some(c => !W.learnNo(me, c));
  if (!s.of.length && !s.ev.length && !W.enemies(me).length && !W.alarms().length) { st.idle++; if (!canSk) st.idle2++; }
  st.papers += s.nw.length + s.wd.length + s.dv.length; s.nw.length = 0; s.wd.length = 0; s.dv.length = 0; delete s.hb0;
  st.lines += Math.min(14, s.rep.filter(l => l.w.includes(me)).length) + Math.min(10, s.rep.filter(l => !l.w.includes(me)).length); if (s.rep.length) st.reps++;
  while (s.ev.length) { st.evs++; const e = s.ev[0], full = W.used(me) >= W.slots(me); if (full) { W.hire(-1); continue; } if (!W.hire(0)) { if (s.ev[0] === e) s.ev.shift(); } }
  let g = 0; while (s.of.length && g++ < 50) { const o = s.of[0]; st.of[o.ty] = (st.of[o.ty] || 0) + 1; const y = reply(st, o); W.answer(0, y); if (s.of[0] === o) s.of.shift(); if (y) st.yes++; if (S().end) return; }
  s.auto = small ? { econ: false, move: true, res: true, def: true } : st.s === 'H' && s.t < 3 ? { econ: false, move: false, res: false, def: true } : { econ: true, move: true, res: true, def: true };
  if (st.s !== 'H' && !small) { const w = W.enemies(me).length; for (let l = w ? 3 : 2; l >= 0; l--) if (s.ten >= W.lawReq(me, l)) { W.setLaw(me, l); break; } }
  // 資金が尽きかけたら、画面の案内どおり後方の兵を減らす
  if (!small && x.mo < 50 && W.income(me).net < 0) { W.disbandAll(me, .15, true); st.cut++; }
  BOT[st.s](st);
}
function bad(st) { const s = S(), B = []; for (const n in s.N) { const x = s.N[n]; for (const k of ['mo', 'we', 'v', 'pw', 'pk']) if (x[k] !== undefined && !Number.isFinite(x[k])) B.push(n + '.' + k); if (x.mo < -1e-6) B.push(n + '.mo<0'); if (!x.al && s.R.some(r => r.o === n)) B.push(n + ' 滅亡したのに領土'); if (x.al && !s.R.some(r => r.o === n)) B.push(n + ' 領土なしで存続'); }
  s.R.forEach((r, i) => { for (const k of ['m', 'fm', 'w', 'pop', 'dr', 'od']) if (!Number.isFinite(r[k]) || r[k] < -1e-6) B.push(`R${i}.${k}=${r[k]}`); }); for (const b of B) if (st.bad.length < 20 && !st.bad.some(x => x[1] === b)) st.bad.push([s.t, b]); }
function play({ s, me, dif = 1, seed = 1, max = 400, stop, snap }) {
  W.newGame(me, dif, seed);
  const st = { s, me, dif, seed, act: {}, ok: {}, of: {}, yes: 0, evs: 0, papers: 0, lines: 0, reps: 0, idle: 0, idle2: 0, wars: 0, atk: 0, took: 0, coAtk: 0, co: 0, op: 0, bloc: 0, bigWar: 0, call: [0, 0], join: 0, cut: 0, firstWar: null, firstLand: null, lastGain: 0, turned: null, coal: [], ww: [], broke: 0, rebel: 0, rebLost: 0, maxAl: 0, warMon: 0, drop: [0, 0, 0], tl: [], ms: [], bad: [], blocMon: 0, left: [] };
  const r0 = W.regs(me).length; let pk = r0, prev = r0, mark = 0, hist = [r0]; const t0 = Date.now();
  while (!S().end && S().t < max) {
    month(st); if (S().end) break; const a = performance.now(); W.endTurn(); st.ms.push(Math.round(performance.now() - a)); if (S().end) break;
    const s1 = S(), n = W.regs(me).length; if (n > prev) { st.lastGain = s1.t; if (st.firstLand === null && n > r0) st.firstLand = s1.t; } prev = n; pk = Math.max(pk, n); hist.push(n);
    const d = Math.max(...hist.slice(-13)) - n; if (d > st.drop[1]) st.drop = [s1.t, d, n];
    const al = [...new Set([...W.allies(me), ...W.mates(me)])].length; st.maxAl = Math.max(st.maxAl, al); if (W.enemies(me).length) st.warMon++; if (W.member(me)) st.blocMon++;
    for (const l of s1.log) if (l.k > mark) { if (/資金が尽き/.test(l.x)) st.broke++; if (/反乱/.test(l.x) && l.w.includes(me)) { st.rebel++; if (/戻/.test(l.x)) st.rebLost++; } if (/世界大戦が(始|終)/.test(l.x)) st.ww.push([l.t, /始/.test(l.x) ? 1 : 0]); if (/対抗する包囲網を結んだ/.test(l.x) && l.w[0] === me) st.coal.push([l.t, 'st']); if (/包囲網が.*に宣戦布告/.test(l.x) && l.w[0] === me) st.coal.push([l.t, 'war']); } mark = s1.lc;
    if (s1.t % 12 === 0) { st.tl.push([s1.t, n, +(100 * W.infl(me)).toFixed(1), W.enemies(me).length, al, Math.round(s1.N[me].mo), Math.round(W.men(me) / 1000), W.vassals(me).length, W.alive().length]); bad(st); }
    if (snap) snap(s1, st); if (stop && stop(s1, st)) break;
  }
  const s1 = S(); st.end = s1.end || 'time'; st.t = s1.t; st.pk = pk; st.r0 = r0; st.r = W.regs(me).length; st.infl = +(100 * W.infl(me)).toFixed(1);
  st.left = W.alive().filter(n => n !== me && s1.N[n].vs !== me).map(n => [n, W.regs(n).length, W.friend(n, me) ? '味方' : W.war(n, me) ? '敵' : W.nap(n, me) ? '条約' : '中立']).sort((a, b) => b[1] - a[1]); st.nleft = st.left.length; st.left = st.left.slice(0, 8);
  const seg = (a, b) => { const L = st.ms.slice(a, b); return L.length ? [Math.round(L.reduce((x, y) => x + y, 0) / L.length), Math.max(...L)] : null; }; st.ms = [seg(0, 60), seg(60, 200), seg(200, 400)]; st.sec = Math.round((Date.now() - t0) / 1000); return st;
}
module.exports = { play, NAMES };
