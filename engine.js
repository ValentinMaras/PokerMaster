// Poker-Logik: Karten, Handbewertung, Ranges, Gewinnchancen, Spielablauf, Bots, Trainer. Läuft im Browser und in Node.
// Karte = Rang * 4 + Farbe; Rang 0 = Zwei ... 12 = Ass; Farbe 0 Pik, 1 Herz, 2 Karo, 3 Kreuz.
(root => {
const R = '23456789TJQKA', SU = 'shdc';
const card = s => R.indexOf(s[0]) * 4 + SU.indexOf(s[1]), cards = s => s.trim().split(/\s+/).filter(Boolean).map(card), str = c => R[c >> 2] + SU[c & 3];
const shuffle = (a, rnd = Math.random) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const deck = (out = []) => { const s = new Set(out), d = []; for (let c = 0; c < 52; c++) if (!s.has(c)) d.push(c); return d; };

// ---------- Handbewertung für 5 bis 7 Karten: höhere Zahl gewinnt ----------
const top = m => 31 - Math.clz32(m);
const strTab = new Int8Array(8192).fill(-1);
for (let m = 0; m < 8192; m++) { for (let h = 12; h >= 4; h--) if ((m >> (h - 4) & 31) === 31) { strTab[m] = h; break; } if (strTab[m] < 0 && (m & 4111) === 4111) strTab[m] = 3; }
const cnt = new Int8Array(13), sm = new Int32Array(4);
const pack = (cat, a = 0, b = 0, c = 0, d = 0, e = 0) => cat * 1048576 + a * 65536 + b * 4096 + c * 256 + d * 16 + e;
const five = (cat, m) => { let v = 0; for (let i = 0; i < 5; i++) { const t = m ? top(m) : 0; v = v * 16 + t; m &= ~(1 << t); } return cat * 1048576 + v; };
function evalN(cs, n = cs.length) {
  cnt.fill(0); sm.fill(0); let all = 0;
  for (let i = 0; i < n; i++) { const c = cs[i], r = c >> 2; cnt[r]++; sm[c & 3] |= 1 << r; all |= 1 << r; }
  let fl = 0; for (let s = 0; s < 4; s++) { let m = sm[s], k = 0; while (m) { m &= m - 1; k++; } if (k >= 5) fl = sm[s]; }
  if (fl && strTab[fl] >= 0) return pack(8, strTab[fl]);
  let q = -1, t = -1, p1 = -1, p2 = -1;
  for (let r = 12; r >= 0; r--) { const k = cnt[r]; if (k === 4) { if (q < 0) q = r; } else if (k === 3 && t < 0) t = r; else if (k >= 2) { if (p1 < 0) p1 = r; else if (p2 < 0) p2 = r; } }
  if (q >= 0) return pack(7, q, top(all & ~(1 << q)));
  if (t >= 0 && p1 >= 0) return pack(6, t, p1);
  if (fl) return five(5, fl);
  if (strTab[all] >= 0) return pack(4, strTab[all]);
  if (t >= 0) { let m = all & ~(1 << t); const a = top(m); m &= ~(1 << a); return pack(3, t, a, m ? top(m) : 0); }
  if (p2 >= 0) return pack(2, p1, p2, top(all & ~(1 << p1) & ~(1 << p2)));
  if (p1 >= 0) { let m = all & ~(1 << p1), a = []; for (let i = 0; i < 3; i++) { const x = m ? top(m) : 0; a.push(x); m &= ~(1 << x); } return pack(1, p1, ...a); }
  return five(0, all);
}
const catOf = v => Math.floor(v / 1048576), part = (v, i) => (v >> (16 - 4 * i)) & 15;
const SG = ['Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn', 'Bube', 'Dame', 'König', 'Ass'];
const PL = ['Zweien', 'Dreien', 'Vieren', 'Fünfen', 'Sechsen', 'Siebenen', 'Achten', 'Neunen', 'Zehnen', 'Buben', 'Damen', 'Könige', 'Asse'];
const CAT = ['Höchste Karte', 'Ein Paar', 'Zwei Paare', 'Drilling', 'Straße', 'Flush', 'Full House', 'Vierling', 'Straight Flush'];
const handName = v => { const c = catOf(v), a = part(v, 0), b = part(v, 1); return [`Höchste Karte ${SG[a]}`, `Paar ${PL[a]}`, `Zwei Paare, ${PL[a]} und ${PL[b]}`, `Drilling ${PL[a]}`, `Straße bis ${SG[a]}`, `Flush mit ${SG[a]} hoch`, `Full House, ${PL[a]} und ${PL[b]}`, `Vierling ${PL[a]}`, a === 12 ? 'Royal Flush' : `Straight Flush bis ${SG[a]}`][c]; };
// die fünf Karten, die zählen
const best5 = cs => { const v = evalN(cs), n = cs.length; if (n <= 5) return cs.slice(); for (let i = 0; i < n; i++) { const r = cs.filter((_, k) => k !== i); if (evalN(r) === v) return best5(r); } return cs.slice(0, 5); };

// ---------- 169 Starthände und Ranges ----------
const key = (a, b) => { let x = a >> 2, y = b >> 2; if (x < y) [x, y] = [y, x]; return x === y ? R[x] + R[y] : R[x] + R[y] + ((a & 3) === (b & 3) ? 's' : 'o'); };
const COMBO = [], CKEY = [], cid = new Int16Array(2704);
for (let a = 1; a < 52; a++) for (let b = 0; b < a; b++) { cid[a * 52 + b] = cid[b * 52 + a] = COMBO.length; COMBO.push([a, b]); CKEY.push(key(a, b)); }
const nCombo = k => k.length === 2 ? 6 : k[2] === 's' ? 4 : 12;
function parse(s) {
  const out = new Set();
  for (const t of s.split(',').map(x => x.trim()).filter(Boolean)) {
    const m = t.match(/^(..)([so]?)(\+|-(..)[so]?)?$/); if (!m) throw Error('Range: ' + t);
    const a = R.indexOf(m[1][0]), b = R.indexOf(m[1][1]), pair = a === b;
    if (!pair && !m[2]) throw Error('Range: ' + t);
    let lo = b, hi = b; if (m[3] === '+') hi = pair ? 12 : a - 1; else if (m[4]) lo = R.indexOf(m[4][1]);
    if (lo > hi) [lo, hi] = [hi, lo];
    for (let r = lo; r <= hi; r++) out.add(pair ? R[r] + R[r] : R[a] + R[r] + m[2]);
  }
  return out;
}
const pctSet = s => { let n = 0; for (const k of s) n += nCombo(k); return n / 13.26; };
// Reihenfolge der Starthände von stark nach schwach (erzeugt mit test/order.js)
const ORDER = 'AA KK QQ JJ TT 99 AKs AQs 88 AKo AJs KQs ATs AQo 77 KJs AJo KTs KQo A9s QJs ATo A8s QTs 66 KJo K9s A7s KTo JTs A5s QJo A9o A6s Q9s K8s A4s A8o 55 QTo J9s A7o A3s K9o K7s A2s JTo K6s T9s Q8s A5o A6o Q9o J8s K5s A4o K8o T8s K4s Q7s 44 J9o A3o K3s 98s K7o Q6s T9o A2o K2s J7s K6o Q8o Q5s T7s 33 J8o Q4s K5o J6s 97s 87s T8o Q3s K4o Q7o J5s Q2s T6s Q6o 98o J4s K3o J7o 96s 86s 76s K2o 22 Q5o J3s T7o T5s T4s J2s Q4o 95s 97o J6o 87o Q3o 65s 85s T3s 75s T2s Q2o J5o T6o 96o 94s J4o 54s 86o 93s 64s 84s 76o 74s J3o T5o 92s T4o 53s J2o 85o 95o 83s 82s 63s 75o 65o 73s T3o 43s 52s T2o 94o 72s 54o 84o 62s 74o 64o 93o 42s 92o 32s 53o 63o 83o 73o 43o 82o 52o 72o 62o 42o 32o'.split(' ');
const PCT = {}; { let n = 0; for (const k of ORDER) if (k.length < 4) { n += nCombo(k); PCT[k] = n / 13.26; } }

const POS = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
const POSN = { UTG: 'UTG (zuerst dran)', HJ: 'Hijack', CO: 'Cutoff', BTN: 'Button', SB: 'Small Blind', BB: 'Big Blind' };
// Richtwerte für 6 Spieler und rund 100 Big Blinds. r = erhöhen, c = mitgehen, Rest = passen
const CH = {
  UTG: { r: '66+,A9s+,A5s-A4s,KTs+,QTs+,JTs,T9s,AJo+,KQo', c: '' },
  HJ: { r: '55+,A7s+,A5s-A3s,K9s+,Q9s+,J9s+,T9s,98s,ATo+,KJo+', c: '' },
  CO: { r: '22+,A2s+,K7s+,Q8s+,J8s+,T8s+,97s+,87s,76s,65s,A9o+,KTo+,QTo+,JTo', c: '' },
  BTN: { r: '22+,A2s+,K2s+,Q4s+,J6s+,T6s+,96s+,85s+,75s+,64s+,54s,A2o+,K8o+,Q9o+,J9o+,T9o', c: '' },
  SB: { r: '22+,A2s+,K4s+,Q6s+,J7s+,T7s+,96s+,86s+,75s+,65s,54s,A5o+,K9o+,Q9o+,J9o+,T9o', c: '' },
  vsE: { r: 'QQ+,AKs,AKo,A5s', c: 'JJ-66,AQs-ATs,KJs+,QJs,JTs,AQo' },
  vsL: { r: 'JJ+,AQs+,AKo,A5s-A4s', c: 'TT-44,AJs-A8s,KTs+,QTs+,JTs,T9s,98s,AQo-AJo,KQo' },
  bbE: { r: 'QQ+,AKs,AKo,A5s', c: 'JJ-22,AQs-A6s,A4s-A2s,K9s+,Q9s+,J9s+,T8s+,98s,87s,76s,65s,AQo-AJo,KQo' },
  bbL: { r: 'TT+,AJs+,KQs,AQo+,A5s-A3s', c: '99-22,ATs-A6s,A2s,KJs-K4s,Q6s+,J7s+,T7s+,96s+,86s+,75s+,65s,54s,AJo-A4o,K9o+,QTo+,JTo,T9o' }
};
for (const k in CH) { const c = CH[k]; c.R = parse(c.r); c.C = parse(c.c); c.pct = pctSet(c.R) + pctSet(c.C); }
const chartAct = (ch, k) => CH[ch].R.has(k) ? 'r' : CH[ch].C.has(k) ? 'c' : 'f';
const gridKey = (i, j) => i === j ? R[12 - i] + R[12 - i] : i < j ? R[12 - i] + R[12 - j] + 's' : R[12 - j] + R[12 - i] + 'o';
const near = {}; for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) near[gridKey(i, j)] = [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < 13 && b < 13 && ((a < b) === (i < j) || i === j) && (a === b) === (i === j) || false).map(([a, b]) => gridKey(a, b));
for (let i = 0; i < 13; i++) near[gridKey(i, i)] = [i - 1, i + 1].filter(x => x >= 0 && x < 13).map(x => gridKey(x, x));
// Grenzfall: eine direkt benachbarte Hand wird anders gespielt
const border = (ch, k, a) => near[k].some(n => chartAct(ch, n) === a);

// ---------- Gewinnchance durch Zufallsläufe. w = Liste gewichteter Ranges (Float64Array 1326) oder null für beliebige Karten ----------
function equity(hero, board, opp, n = 1500, rnd = Math.random) {
  const dead = new Uint8Array(52); for (const c of hero) dead[c] = 1; for (const c of board) dead[c] = 1;
  const cum = opp.map(w => { const a = new Float64Array(1326); let s = 0; for (let i = 0; i < 1326; i++) { const [x, y] = COMBO[i]; if (!dead[x] && !dead[y]) s += w ? w[i] : 1; a[i] = s; } if (s <= 0) { for (let i = 0; i < 1326; i++) { const [x, y] = COMBO[i]; if (!dead[x] && !dead[y]) s++; a[i] = s; } } return a; });
  const h = [...board, 0, 0, 0, 0, 0, 0, 0].slice(0, 7), b0 = board.length; let win = 0, done = 0; const used = new Uint8Array(52);
  const os = new Int16Array(opp.length);
  for (let it = 0; it < n; it++) {
    used.set(dead); let ok = true;
    for (let o = 0; o < opp.length && ok; o++) {
      const a = cum[o], tot = a[1325]; let t = 0;
      for (; t < 30; t++) { const x = rnd() * tot; let l = 0, r = 1325; while (l < r) { const m = l + r >> 1; if (a[m] > x) r = m; else l = m + 1; } const [p, q] = COMBO[l]; if (!used[p] && !used[q]) { used[p] = used[q] = 1; os[o] = l; break; } }
      if (t === 30) ok = false;
    }
    if (!ok) continue;
    for (let i = b0; i < 5; i++) { let c; do c = rnd() * 52 | 0; while (used[c]); used[c] = 1; h[i] = c; }
    h[5] = hero[0]; h[6] = hero[1]; const me = evalN(h, 7); let tie = 1, lost = false;
    for (let o = 0; o < opp.length; o++) { const c = COMBO[os[o]]; h[5] = c[0]; h[6] = c[1]; const v = evalN(h, 7); if (v > me) { lost = true; break; } if (v === me) tie++; }
    done++; if (!lost) win += 1 / tie;
  }
  return done ? win / done : .5;
}

// ---------- Range eines Spielers aus seinen sichtbaren Aktionen schätzen ----------
const wPct = (hi, soft = .15) => { const w = new Float64Array(1326); for (let i = 0; i < 1326; i++) { const p = PCT[CKEY[i]]; w[i] = p <= hi ? 1 : p <= hi * 1.35 ? soft : .01; } return w; };
const wBand = (lo, hi) => { const w = new Float64Array(1326); for (let i = 0; i < 1326; i++) { const p = PCT[CKEY[i]]; w[i] = p <= lo ? .3 : p <= hi ? 1 : p <= hi * 1.3 ? .2 : .02; } return w; };
const drawOuts = (hole, board) => { if (board.length >= 5 || board.length < 3) return 0; const cs = [...board, ...hole], v = catOf(evalN(cs)); if (v >= 4) return 0; let n = 0; const s = new Set(cs); for (let c = 0; c < 52; c++) if (!s.has(c)) { const k = catOf(evalN([...cs, c])); if ((k === 4 || k === 5 || k === 8) && catOf5(board, c) < 4) n++; } return n; };
const catOf5 = (board, c) => board.length + 1 < 5 ? 0 : catOf(evalN([...board, c]));
function narrow(w, board, act, size) {
  const s = new Set(board), L = []; for (let i = 0; i < 1326; i++) if (w[i] > 0 && !s.has(COMBO[i][0]) && !s.has(COMBO[i][1])) L.push([evalN([...board, ...COMBO[i]]), i]);
  L.sort((a, b) => b[0] - a[0]); let tot = 0; for (const [, i] of L) tot += w[i];
  const o = new Float64Array(1326), big = Math.min(1.2, size || .5); let c = 0;
  for (const [, i] of L) { const q = (c + w[i] / 2) / tot; c += w[i]; const d = drawOutsFast(COMBO[i], board) >= 8;
    const f = act === 'bet' ? (q < .42 - big * .12 ? 1 : d ? .6 : .32 - big * .1) : act === 'raise' ? (q < .16 ? 1 : d ? .4 : .1) : act === 'call' ? (q < .5 - big * .12 ? 1 : d ? 1 : .15) : (q < .18 ? .5 : 1);
    o[i] = w[i] * f; }
  return o;
}
// schnelle Näherung: Flush-Draw oder offene Straße
const drawOutsFast = (h, b) => { if (b.length >= 5) return 0; const s = [0, 0, 0, 0]; let m = 0; for (const c of [...b, ...h]) { s[c & 3]++; m |= 1 << (c >> 2); } if (Math.max(...s) === 4 && ((h[0] & 3) === s.indexOf(4) || (h[1] & 3) === s.indexOf(4))) return 9; for (let i = 0; i < 9; i++) if ((m >> i & 15) === 15 && i > 0) return 8; return 0; };

// ---------- Eine Hand No-Limit Hold'em ----------
class Hand {
  constructor(stacks, btn, sb = 10, bb = 20, d = shuffle(deck())) {
    const n = stacks.length; Object.assign(this, { n, btn, sb, bb, d: d.slice(), stack: stacks.slice(), start: stacks.slice(), bet: Array(n).fill(0), total: Array(n).fill(0), fold: Array(n).fill(false), acted: Array(n).fill(false), board: [], street: 0, max: 0, minR: bb, raises: 0, log: [], over: false, res: null, last: Array(n).fill('') });
    this.hole = Array.from({ length: n }, () => [this.d.pop(), this.d.pop()]);
    this.pos = Array(n); const names = n === 6 ? ['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO'] : n === 2 ? ['SB', 'BB'] : ['BTN', 'SB', 'BB', ...['UTG', 'HJ', 'CO'].slice(-(n - 3) || 9)]; for (let i = 0; i < n; i++) this.pos[(btn + i) % n] = names[i];
    this.w = Array.from({ length: n }, () => new Float64Array(1326).fill(1)); // geschätzte Ranges, nur aus sichtbaren Aktionen
    const s = this.pos.indexOf('SB'), b = this.pos.indexOf('BB'); this.put(s, sb); this.put(b, bb); this.max = bb; this.last[s] = 'SB'; this.last[b] = 'BB'; this.turn = b; this.next();
  }
  put(i, x) { x = Math.min(x, this.stack[i]); this.stack[i] -= x; this.bet[i] += x; this.total[i] += x; return x; }
  get pot() { return this.total.reduce((a, b) => a + b, 0); }
  alive() { const a = []; for (let i = 0; i < this.n; i++) if (!this.fold[i]) a.push(i); return a; }
  need(i) { return !this.fold[i] && this.stack[i] > 0 && (!this.acted[i] || this.bet[i] < this.max); }
  toCall(i = this.turn) { return Math.min(this.max - this.bet[i], this.stack[i]); }
  // Wer nach einem zu kleinen All-in schon dran war, darf nur mitgehen oder passen
  canRaise(i = this.turn) { return this.stack[i] > this.max - this.bet[i] && !this.acted[i] && this.alive().some(j => j !== i && this.stack[j] > 0); }
  minTo(i = this.turn) { return Math.min(this.max + this.minR, this.bet[i] + this.stack[i]); }
  maxTo(i = this.turn) { return this.bet[i] + this.stack[i]; }
  next() {
    const al = this.alive(); if (al.length === 1) return this.finish();
    for (let k = 1; k <= this.n; k++) { const i = (this.turn + k) % this.n; if (this.need(i)) { const others = al.some(j => j !== i && this.stack[j] > 0); if (!others && this.bet[i] >= this.max) continue; this.turn = i; return; } }
    this.deal();
  }
  deal() {
    if (this.street === 3) return this.finish();
    this.bet.fill(0); this.acted.fill(false); this.max = 0; this.minR = this.bb; this.raises = 0; this.street++;
    for (let i = 0; i < this.n; i++) if (!this.fold[i] && this.stack[i] > 0) this.last[i] = '';
    for (let k = this.street === 1 ? 3 : 1; k--;) this.board.push(this.d.pop());
    this.log.push({ s: this.street, deal: this.board.slice() }); this.turn = this.btn;
    if (this.alive().filter(i => this.stack[i] > 0).length < 2) return this.deal(); this.next();
  }
  act(a, to = 0) {
    const i = this.turn, pre = this.pot, tc = this.toCall(i), lim = this.max; if (this.over) throw Error('Hand ist vorbei');
    if (a === 'r') {
      if (!this.canRaise(i)) a = 'c'; else {
        to = Math.max(this.minTo(i), Math.min(Math.round(to), this.maxTo(i))); this.put(i, to - this.bet[i]); const inc = to - this.max;
        if (inc >= this.minR) { this.minR = inc; this.acted.fill(false); } this.max = to; this.raises++; this.acted[i] = true;
      }
    }
    if (a === 'f') this.fold[i] = true; if (a === 'c') { this.put(i, tc); this.acted[i] = true; }
    const kind = a === 'f' ? 'fold' : a === 'c' ? (tc ? 'call' : 'check') : lim ? 'raise' : 'bet', all = this.stack[i] === 0 && a !== 'f';
    this.last[i] = { fold: 'Passt', check: 'Check', call: 'Call', bet: 'Bet', raise: 'Raise' }[kind] + (all ? ' All-in' : '');
    const e = { s: this.street, i, k: kind, tc, to, pot: pre, all, r: this.raises }; this.log.push(e); this.track(e); this.next(); return e;
  }
  track(e) {
    const { i, k } = e, big = e.pot ? ((k === 'call' ? e.tc : e.to) / e.pot) : .5; if (k === 'fold') return;
    if (e.s === 0) {
      const p = this.pos[i], nr = e.r;
      if (k === 'raise') this.w[i] = nr === 1 ? wPct(CH[p] ? CH[p].pct * 1.05 : 14) : wPct(nr === 2 ? 6 : 3);
      else if (k === 'call') this.w[i] = nr === 0 ? wBand(8, 55) : nr === 1 ? wBand(4, p === 'BB' ? 42 : 22) : wBand(2, 9);
      else this.w[i] = wBand(12, 100);
    } else this.w[i] = narrow(this.w[i], this.board, k, big);
  }
  finish() {
    this.over = true; const al = this.alive(), pay = Array(this.n).fill(0), pots = [];
    const sc = al.length > 1 ? this.hole.map((h, i) => this.fold[i] ? -1 : evalN([...h, ...this.board])) : null;
    const lv = [...new Set(this.total.filter(x => x > 0))].sort((a, b) => a - b); let prev = 0;
    for (const l of lv) {
      let p = 0; const inn = []; for (let i = 0; i < this.n; i++) { p += Math.max(0, Math.min(this.total[i], l) - prev); if (this.total[i] >= l) inn.push(i); }
      let el = inn.filter(i => !this.fold[i]); if (!el.length) el = al; prev = l;
      const mx = sc ? Math.max(...el.map(i => sc[i])) : 0, win = sc ? el.filter(i => sc[i] === mx) : el;
      win.sort((a, b) => ((a - this.btn + this.n - 1) % this.n) - ((b - this.btn + this.n - 1) % this.n));
      const sh = Math.floor(p / win.length); let rest = p - sh * win.length; for (const i of win) { pay[i] += sh + (rest-- > 0 ? 1 : 0); }
      pots.push({ p, win, back: inn.length === 1 });
    }
    for (let i = 0; i < this.n; i++) this.stack[i] += pay[i];
    this.res = { pay, pots, show: al.length > 1, sc, net: this.stack.map((s, i) => s - this.start[i]) }; this.turn = -1;
  }
}

// ---------- Trainer: bewertet eine Entscheidung nur mit dem, was man in diesem Moment wissen kann ----------
const PC = x => Math.round(x * 100) + ' %';
function advise(h, i = h.turn, n = 2500) {
  const tc = h.toCall(i), pot = h.pot, req = tc / (pot + tc) || 0, k = key(...h.hole[i]), p = h.pos[i], bb = h.bb;
  if (h.street === 0) {
    const ra = h.log.filter(e => e.k === 'raise'), limp = h.log.some(e => e.k === 'call' && e.r === 0); let a, why, ch = null;
    if (!ra.length) {
      if (p === 'BB') { a = PCT[k] <= 13 ? 'r' : 'c'; why = a === 'r' ? 'Deine Hand ist stark genug, um gegen die Mitgeher zu erhöhen.' : 'Du darfst umsonst den Flop ansehen.'; return { a, ok: ['c', 'r'].filter(x => x === a || PCT[k] <= 25), why, pre: 1, k }; }
      ch = p; a = chartAct(p, k); if (limp && a === 'r' && PCT[k] > 22) { return { a: 'c', ok: ['c', 'r'], why: 'Vor dir ist schon jemand mitgegangen. Spielbar, aber keine Hand für einen großen Pot.', pre: 1, k, ch }; }
      why = a === 'r' ? `${k} gehört auf der Position ${POSN[p]} zu den Händen, mit denen du erhöhst.` : `${k} ist auf der Position ${POSN[p]} zu schwach.` + (p === 'UTG' || p === 'HJ' ? ' Nach dir kommen noch viele Spieler.' : '');
    } else if (ra.length === 1 && tc <= 4.5 * bb) {
      const late = !['UTG', 'HJ'].includes(h.pos[ra[0].i]); ch = (p === 'BB' ? 'bb' : 'vs') + (late ? 'L' : 'E'); a = chartAct(ch, k);
      why = a === 'r' ? `${k} ist stark genug, um noch einmal zu erhöhen.` : a === 'c' ? `${k} ist gut genug zum Mitgehen, aber nicht zum Erhöhen.` : `${k} ist gegen eine Erhöhung ${late ? 'aus später' : 'aus früher'} Position zu schwach.`;
    } else {
      const deep = tc > 25 * bb, top = parse('QQ+,AKs,AKo'), mid = parse('JJ-TT,AQs,AJs,KQs,AQo'); a = top.has(k) ? 'r' : mid.has(k) && !deep && tc <= 14 * bb ? 'c' : 'f';
      why = a === 'r' ? `${k} gehört zu den besten Starthänden, damit gehst du auch bei viel Druck weiter.` : a === 'c' ? `${k} kannst du hier noch mitgehen.` : `Bei so hohen Einsätzen vor dem Flop brauchst du eine Spitzenhand. ${k} reicht nicht.`;
      if (a === 'f' && req < .2 || a !== 'f' && !h.canRaise(i)) { a = 'c'; why = 'Der Preis ist so gut, dass du mitgehen kannst.'; }
      return { a, ok: a === 'r' ? ['r', 'c'] : mid.has(k) && a === 'f' ? ['f', 'c'] : [a], why, pre: 1, k, req };
    }
    const ok = [a]; for (const x of ['r', 'c', 'f']) if (x !== a && border(ch, k, x) && !(x === 'f' && !tc)) ok.push(x); return { a, ok, why, pre: 1, k, ch, req };
  }
  const op = h.alive().filter(j => j !== i), eq = equity(h.hole[i], h.board, op.map(j => h.w[j]), n), v = Math.min(.8, .56 + .06 * (op.length - 1) * (op.length > 1 ? .5 : 1)), can = h.canRaise(i), cat = handName(evalN([...h.hole[i], ...h.board])), dr = drawOutsFast(h.hole[i], h.board);
  let a, ok, why, cost = 0; const hand = `Du hast ${cat}${dr ? ' und einen starken Draw' : ''}, geschätzt gewinnst du in ${PC(eq)} der Fälle.`;
  if (tc) {
    const ev = eq * (pot + tc) - tc;
    if (eq > .74 && can) { a = 'r'; ok = ['r', 'c']; why = hand + ' Damit willst du mehr Chips in den Pot bringen.'; cost = ev; }
    else if (ev > 0) { a = 'c'; ok = ['c']; if (eq > .6 || dr) ok.push('r'); if (eq < req + .05) ok.push('f'); why = hand + ` Für den Call brauchst du nur ${PC(req)}.`; cost = ev; }
    else { a = 'f'; ok = ['f']; if (eq > req - .04) ok.push('c'); if (dr && can) ok.push('r'); why = hand + ` Für den Call bräuchtest du ${PC(req)}.`; cost = -ev; }
  } else if (eq > v && can) { a = 'r'; ok = ['r']; if (eq < v + .12) ok.push('c'); why = hand + ' Setz, damit schwächere Hände bezahlen.'; cost = 0; }
  else { a = 'c'; ok = ['c']; if (can && (eq > v - .12 || dr || (op.length === 1 && h.street < 3))) ok.push('r'); why = hand + (h.street === 3 && eq < .4 ? ' Schwächere Hände würden eine Bet kaum bezahlen.' : ' Ein Check hält den Pot klein.'); }
  return { a, ok, why, eq, req, cost: Math.max(0, Math.round(cost)) };
}
// Urteil: 2 gut, 1 vertretbar, 0 Fehler
function judge(ad, a, tc) {
  if (a === 'f' && !tc) return { g: 0, t: 'Du hättest umsonst checken können. Passe nie, wenn dich das Weiterspielen nichts kostet.' };
  if (a === ad.a) return { g: 2, t: ad.why };
  const N = { f: 'Passen', c: tc ? 'Mitgehen' : 'Checken', r: tc ? 'Erhöhen' : ad.pre ? 'Erhöhen' : 'Setzen' };
  if (ad.ok.includes(a)) return { g: 1, t: `Geht auch. Etwas besser wäre ${N[ad.a]}. ${ad.why}` };
  const c = !ad.pre && ad.cost && ((a === 'c' && ad.a === 'f') || (a === 'f' && ad.a !== 'f')) ? ` Das kostet im Schnitt etwa ${ad.cost} Chips.` : '';
  return { g: 0, t: `Besser wäre ${N[ad.a]}. ${ad.why}${c}` };
}

// ---------- Bots ----------
const STY = {
  eng: { n: 'Vorsichtig', d: 'Spielt wenige Hände. Hinter großen Einsätzen steckt meist etwas.', loose: .65, agg: .5, bluff: .04, stick: -.04, limp: .1 },
  solide: { n: 'Solide', d: 'Spielt ausgewogen und achtet auf den Preis.', loose: 1, agg: .72, bluff: .16, stick: 0, limp: 0 },
  wild: { n: 'Aggressiv', d: 'Setzt und erhöht oft, auch ohne gute Hand.', loose: 1.5, agg: .9, bluff: .36, stick: .02, limp: .05 },
  klebt: { n: 'Callt fast alles', d: 'Geht viel zu oft mit. Bluffen lohnt sich nicht, setz mit guten Händen.', loose: 1.9, agg: .22, bluff: .02, stick: .13, limp: .75 }
};
function bot(h, style, rnd = Math.random) {
  const i = h.turn, s = STY[style], tc = h.toCall(i), pot = h.pot, bb = h.bb, k = key(...h.hole[i]), x = PCT[k], p = h.pos[i], can = h.canRaise(i), r5 = v => Math.round(v / 5) * 5, u = rnd();
  if (h.street === 0) {
    const limps = h.log.filter(e => e.k === 'call' && e.r === 0).length;
    if (!h.raises) {
      if (p === 'BB') return x < 9 * s.loose && u < s.agg + .2 ? ['r', bb * (4 + limps)] : ['c'];
      const w = CH[p].pct * s.loose * (limps ? .75 : 1); if (x > Math.min(w, 88)) return p === 'SB' && limps && x < 60 ? ['c'] : ['f'];
      return u < s.limp ? ['c'] : ['r', r5(bb * (2.5 + limps + (p === 'SB' ? .5 : 0)))];
    }
    const bbs = tc / bb, req = tc / (pot + tc), v3 = (h.raises === 1 ? 4.5 : h.raises === 2 ? 2.4 : 1.2) * (.6 + s.agg * .8);
    if (x <= v3 && can && u < .35 + s.agg * .6) { const to = r5(h.max * 3); return ['r', to > .45 * h.maxTo(i) ? h.maxTo(i) : to]; }
    if (h.raises === 1 && can && x < 45 && x > 12 && u < s.bluff * .15) return ['r', r5(h.max * 3)];
    const cw = (h.raises === 1 ? (p === 'BB' ? 38 : p === 'SB' ? 13 : 16) : 7) * s.loose * (bbs > 25 ? .28 : bbs > 10 ? .5 : bbs > 4 ? .75 : 1) + (req < .18 ? 25 : 0); return x <= cw ? ['c'] : ['f'];
  }
  const op = h.alive().filter(j => j !== i), eq = equity(h.hole[i], h.board, op.map(j => h.w[j]), 350, rnd) + (rnd() - .5) * .05, dr = drawOutsFast(h.hole[i], h.board), val = .58 + .035 * (op.length - 1), size = f => Math.max(h.minTo(i), r5((tc ? h.max : 0) + (pot + tc) * f));
  if (!tc) { if (!can) return ['c']; if (eq > val && u < s.agg + .1) return ['r', size(eq > .8 ? .7 : .5)]; if (dr && u < s.agg * .55) return ['r', size(.55)]; if (op.length < 3 && u < s.bluff) return ['r', size(.5)]; return ['c']; }
  const req = tc / (pot + tc);
  if (can && h.raises < 4 && eq > .78 && u < s.agg) return ['r', size(.8)];
  if (can && h.raises < 2 && dr && u < s.bluff * .5) return ['r', size(.7)];
  return eq > req - s.stick + (h.street < 3 && dr ? -.04 : 0) ? ['c'] : ['f'];
}

// ---------- Aufgaben ----------
const pick = (a, rnd = Math.random) => a[rnd() * a.length | 0];
// Outs: Karten, die auf der nächsten Karte eine Straße oder einen Flush bringen. Vorher hat man nichts, das Board hat kein Paar.
function outsTask(street = 3, rnd = Math.random) {
  const want = pick([4, 4, 8, 8, 9, 9, 12, 15], rnd);
  for (;;) {
    const d = shuffle(deck(), rnd), hole = d.slice(0, 2), board = d.slice(2, 2 + street), cs = [...hole, ...board]; if (new Set(cs.map(c => c >> 2)).size < cs.length || evalN(cs) >= pack(1)) continue;
    const sc = [0, 0, 0, 0]; for (const c of cs) sc[c & 3]++; const f = sc.indexOf(4); if (f >= 0 && ((hole[0] & 3) !== f || (hole[1] & 3) !== f)) continue; if (Math.max(...board.map(c => board.filter(x => (x & 3) === (c & 3)).length)) > 2) continue;
    const outs = deck(cs).filter(c => evalN([...cs, c]) >= pack(4)); if (outs.length !== want) continue;
    const only = outs.every(c => street < 4 || evalN([...board, c]) < pack(4)); if (!only) continue;
    const fl = f >= 0 ? 9 : 0, st = outs.filter(c => f < 0 || (c & 3) !== f).length, sr = new Set(outs.filter(c => catOf(evalN([...cs, c])) === 4).map(c => c >> 2)).size;
    return { hole, board, outs, fl, st, sr };
  }
}
const hit = (o, street) => street === 3 ? o / 47 : o / 46, hit2 = o => 1 - (47 - o) * (46 - o) / (47 * 46);
function priceTask(rnd = Math.random) { const pot = pick([60, 80, 100, 120, 150, 200, 240, 300, 400], rnd), f = pick([1 / 3, 1 / 2, 2 / 3, 1, 1.5], rnd), bet = Math.max(10, Math.round(pot * f / 10) * 10); return { pot, bet, req: bet / (pot + 2 * bet) }; }
function callTask(rnd = Math.random) { for (;;) { const two = rnd() < .35, t = outsTask(two ? 3 : 4, rnd), p = priceTask(rnd), eq = two ? hit2(t.outs.length) : hit(t.outs.length, 4); if (Math.abs(eq - p.req) > .035) return { ...t, ...p, two, eq, call: eq > p.req }; } }
function duel(rnd = Math.random) {
  const want = rnd(); for (;;) { const d = shuffle(deck(), rnd), a = d.slice(0, 2), b = d.slice(2, 4), board = d.slice(4, 9), va = evalN([...a, ...board]), vb = evalN([...b, ...board]), ca = catOf(va), cb = catOf(vb);
    if (want < .12 ? va !== vb : va === vb) continue; if (want >= .12 && want < .5 && ca !== cb) continue; if (want > .72 && Math.max(ca, cb) < 4) continue; if (ca + cb < 1) continue; return { a, b, board, va, vb, w: va === vb ? 2 : va > vb ? 0 : 1 }; }
}
function startTask(chs, rnd = Math.random) { const ch = pick(chs, rnd); for (let t = 0; ; t++) { const [a, b] = shuffle(deck(), rnd), k = key(a, b), act = chartAct(ch, k), e = near[k].some(n => chartAct(ch, n) !== act); if (e || (PCT[k] < 60 && rnd() < .5) || rnd() < .15 || t > 50) return { ch, hole: a >> 2 >= b >> 2 ? [a, b] : [b, a], k, act }; } }

const API = { R, SU, card, cards, str, deck, shuffle, evalN, catOf, part, handName, best5, SG, PL, CAT, key, COMBO, CKEY, cid, parse, pctSet, PCT, POS, POSN, CH, chartAct, gridKey, near, border, equity, narrow, drawOutsFast, Hand, advise, judge, STY, bot, pick, outsTask, hit, hit2, priceTask, callTask, duel, startTask, nCombo };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Poker = API;
})(typeof self !== 'undefined' ? self : this);
