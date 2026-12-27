// 韻エンジン: 読み仮名 → 母音の並び → 点数
// 決まり: 「ん・っ・ー」は数えない / おう・うう は伸ばし扱い / えい は「え」と「え・い」の両方で試す
// 弱い音（飛ばしても踏める音）は次の3つだけ。先頭と最後の拍は飛ばさない
//   1. 無声化: か・さ・た・は・ぱ行の「い段・う段」で、すぐ後ろも か・さ・た・は・ぱ行（っ をはさんでもよい）
//   2. 外来語でカタカナに直すとき足された「う」: ク・ス・ル・ブ など（伸ばすものは除く）
//   3. 英語で弱く読む「メント」のメ
(function (root) {
  const ROW = {
    a: 'あかさたなはまやらわがざだばぱゃぁゎ', i: 'いきしちにひみりぎじぢびぴぃゐ', u: 'うくすつぬふむゆるぐずづぶぷゅぅ',
    e: 'えけせてねへめれげぜでべぺぇゑ', o: 'おこそとのほもよろをごぞどぼぽょぉ'
  };
  const V = {};
  for (const v in ROW) for (const c of ROW[v]) V[c] = v;
  const CONS = { k: 'かきくけこ', g: 'がぎぐげご', s: 'さしすせそ', z: 'ざじずぜぞぢづ', t: 'たちつてと', d: 'だでど', n: 'なにぬねの', h: 'はひふへほ', b: 'ばびぶべぼ', p: 'ぱぴぷぺぽ', m: 'まみむめも', y: 'やゆよ', r: 'らりるれろ', w: 'わを' };
  const C = {};
  for (const c in CONS) for (const k of CONS[c]) C[k] = c;
  const NEAR = { kg: 1, sz: 1, td: 1, hb: 1, bp: 1, hp: 1, mn: 1, kt: 1, tp: 1, kp: 1, gd: 1, bd: 1, bm: 1 };
  const SMALL = 'ゃゅょぁぃぅぇぉゎ', SKIP = 'んっー';

  const hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/ゔ([ぁぃぇぉ])/g, (_, c) => ({ ぁ: 'ば', ぃ: 'び', ぇ: 'べ', ぉ: 'ぼ' })[c]).replace(/ゔ/g, 'ぶ');

  // 1拍ずつに分ける。v が空なら母音として数えない拍
  function morae(y, split) {
    const out = [];
    for (const c of y) {
      const last = out[out.length - 1];
      if (SMALL.includes(c) && last && last.v) { last.k += c; last.v = V[c]; continue; }
      if (SKIP.includes(c)) { out.push({ k: c, v: '', c: '' }); continue; }
      const v = V[c];
      if (!v) continue;
      if (last && last.v && ((c === 'い' && (last.v === 'i' || (last.v === 'e' && !split))) || (c === 'う' && (last.v === 'u' || last.v === 'o')) || (c === 'お' && last.v === 'o'))) {
        out.push({ k: c, v: '', c: '' }); continue;
      }
      out.push({ k: c, v, c: C[c] || '' });
    }
    return out;
  }
  // 速い版: 母音の文字列だけ
  function vowels(y, split) {
    let o = '', p = '';
    for (let i = 0; i < y.length; i++) {
      const c = y[i];
      if (c === 'ん' || c === 'っ' || c === 'ー') { p = ''; continue; }
      const v = V[c];
      if (!v) continue;
      if (o && SMALL.includes(c)) { o = o.slice(0, -1) + v; p = v; continue; }
      if (p && ((c === 'い' && (p === 'i' || (p === 'e' && !split))) || (c === 'う' && (p === 'u' || p === 'o')) || (c === 'お' && p === 'o'))) { p = ''; continue; }
      o += v; p = v;
    }
    return o;
  }
  const VOICELESS = new Set('かきくけこさしすせそたちつてとはひふへほぱぴぷぺぽ'), DEV = new Set('きくしすちつひふぴぷ'), INS = new Set('くすつぬふむるぐずぶぷ');
  // 表記のカタカナ部分が、読みのどこにあたるか
  function kataMask(y, s) {
    const mask = new Uint8Array(y.length); let at = 0;
    for (const run of (s || '').match(/[ァ-ヶー]+/g) || []) { const h = hira(run), i = y.indexOf(h, at); if (i < 0) continue; mask.fill(1, i, i + h.length); at = i + h.length; }
    return mask;
  }
  function weak(m, y, s) {
    const out = [], mask = kataMask(y, s); let p = 0, prev = -9;
    const lastV = m.reduce((a, x, i) => x.v ? i : a, -1), firstV = m.findIndex(x => x.v);
    m.forEach((x, i) => {
      const kata = mask[p]; p += x.k.length;
      if (!x.v || i === firstV || i === lastV || x.k.length > 1) return;
      const nx = m[i + 1], long = nx && !nx.v && nx.k !== 'ん' && nx.k !== 'っ';
      if (long || !nx) return;
      const after = nx.k === 'っ' ? m[i + 2] : nx;
      const dev = DEV.has(x.k) && after && VOICELESS.has(after.k[0]) && prev !== i - 1; // 無声化は2つ続けては起きにくい
      if (dev || (kata && INS.has(x.k)) || (kata && x.k === 'め' && nx.k === 'ん' && m[i + 2] && m[i + 2].k === 'と')) { out.push(i); if (dev) prev = i; }
    });
    return out;
  }
  // その言葉の読み方の候補。0番はそのまま、あとは えい を割ったもの・弱い音を飛ばしたもの（3つまで）
  function forms(y, s) {
    const out = [], seen = new Set();
    for (const split of y.includes('い') ? [false, true] : [false]) {
      const m = morae(y, split), w = weak(m, y, s);
      const put = drop => { let v = ''; m.forEach((x, i) => { if (x.v && !drop.includes(i)) v += x.v; }); if (v.length > 1 && !seen.has(v)) { seen.add(v); out.push({ v, drop, split }); } };
      put([]);
      for (let i = 0; i < w.length; i++) { put([w[i]]); }
      for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) { put([w[i], w[j]]); if (w.length < 5) for (let k = j + 1; k < w.length; k++) put([w[i], w[j], w[k]]); }
    }
    return out;
  }
  const maybe = r => /[きくしすちつひふぴぷ][っ]?[かきくけこさしすせそたちつてとはひふへほぱぴぷぺぽ]/.test(r.y) || /[クスツヌフムルグズブプ]|メント/.test(r.s);
  const SOFT = { uo: .5, ou: .5, ie: .6, ei: .6 };
  const row = new Float32Array(64), prev = new Float32Array(64);
  function dist(a, b) {
    const n = a.length, m = b.length;
    for (let j = 0; j <= m; j++) prev[j] = j;
    for (let i = 1; i <= n; i++) {
      row[0] = i;
      for (let j = 1; j <= m; j++) {
        const s = a[i - 1] === b[j - 1] ? 0 : (SOFT[a[i - 1] + b[j - 1]] || 1);
        row[j] = Math.min(prev[j - 1] + s, prev[j] + 1, row[j - 1] + 1);
      }
      prev.set(row);
    }
    return prev[m];
  }
  const head = (a, b) => { let i = 0; const n = Math.min(a.length, b.length); while (i < n && a[i] === b[i]) i++; return i; };
  const tail = (a, b) => { let i = 0; const n = Math.min(a.length, b.length); while (i < n && a[a.length - 1 - i] === b[b.length - 1 - i]) i++; return i; };

  function consBonus(qm, ey) {
    const e = morae(ey, false).filter(x => x.v), q = qm.filter(x => x.v);
    let s = 0;
    const cmp = (x, y) => !x || !y || x.v !== y.v ? 0 : x.c === y.c ? 1 : (NEAR[x.c + y.c] || NEAR[y.c + x.c]) ? .5 : 0;
    for (let i = 1; i <= 3; i++) s += cmp(q[q.length - i], e[e.length - i]);
    for (let i = 0; i < 2; i++) s += cmp(q[i], e[i]);
    return s / 5;
  }
  // 言葉の長さ。ふつうの音は1、「ん・っ・ー」と伸ばしは半分で数える
  const beats = y => morae(y, false).reduce((a, m) => a + (m.v ? 1 : .5), 0);
  // 100点満点。h=先頭から続けて合った数, t=後ろから続けて合った数
  function match(qv, ev) {
    const n = qv.length, m = ev.length, h = head(qv, ev), t = tail(qv, ev);
    const S = 1 - dist(qv, ev) / Math.max(n, m);
    const T = Math.min(5, n), H = Math.min(3, n);
    return { h, t, base: 40 * S + 35 * Math.min(t, T) / T + 20 * Math.min(h, H) / H };
  }

  // リストを少しずつ足せるように、空の db に add していく
  const create = () => ({ rows: [], idx: {}, map: new Map(), L: 1 });
  function add(db, rows) {
    const idx = db.idx, M = db.map, share = new Map();
    for (const r of rows) {
      const i = db.rows.push(r) - 1, old = M.get(r.s);
      if (old === undefined || r.f > db.rows[old].f) M.set(r.s, i);
      if (r.s.length > db.L) db.L = Math.min(24, r.s.length);
      // vs: 読み方の候補の母音列。0番がそのまま
      r.vs = maybe(r) ? forms(r.y, r.s).map(x => x.v) : r.y.includes('い') ? [...new Set([vowels(r.y, false), vowels(r.y, true)])] : [vowels(r.y, false)];
      const key = r.vs.join(), same = share.get(key); // 同じ母音列は1つを使い回してメモリを減らす
      if (same) r.vs = same; else share.set(key, r.vs);
      const keys = new Set(r.vs.filter(v => v.length > 1).map(v => v.slice(-2)));
      for (const k of keys) (idx[k] = idx[k] || []).push(i);
    }
    return db;
  }

  function search(db, word, yomi, opt) {
    const o = Object.assign({ strict: true, names: true, places: true, minKnown: 0, limit: 60, min: 0, max: 99, sort: 'mix', weak: true }, opt);
    const y = hira(yomi).replace(/[^ぁ-ゖー]/g, ''), qm = morae(y, false);
    const qs = forms(y, word).filter(q => o.weak || !q.drop.length);
    if (!qs.length) return [];
    const seen = new Map(), endK = y.slice(-2), endC = word.slice(-1), end3 = y.slice(-3), endKanji = /[一-龠々]/.test(endC);
    const len = beats(y), minR = o.strict ? .75 : .7; // 長さの比の下限。これより短い・長い言葉は出さない
    for (const q of qs) {
      const qv = q.v, n = qv.length, needH = o.strict ? Math.min(2, n - 1) : 1, needT = o.strict ? Math.min(3, Math.max(2, n - 1)) : 2;
      for (const i of db.idx[qv.slice(-2)] || []) {
        const r = db.rows[i];
        if (r.f < o.minKnown || (!o.names && r.k === 'P') || (!o.places && r.k === 'L')) continue;
        if (r.y === y || r.y.includes(y) || (r.y.length > 3 && y.includes(r.y))) continue;
        // 「〜駅」「〜ギター」のように同じ言葉で終わるだけのものは外す
        if (r.s.endsWith(endC) && (endKanji ? r.y.endsWith(endK) : r.y.endsWith(end3))) continue;
        for (let j = 0; j < r.vs.length; j++) {
          const ev = r.vs[j];
          if (ev[0] !== qv[0] || ev.length < Math.max(2, n * .55, o.min) || ev.length > Math.min(n * 1.7 + 1, o.max)) continue;
          if (ev[ev.length - 1] !== qv[n - 1] || ev[ev.length - 2] !== qv[n - 2]) continue;
          const m = match(qv, ev);
          if (m.h < needH || m.t < needT) continue;
          const el = beats(r.y), ratio = Math.min(len, el) / Math.max(len, el);
          if (ratio < minR) continue;
          m.base -= 30 * (1 - ratio); // 長さが近いほど上に
          const ef = j ? forms(r.y, r.s).find(f => f.v === ev) : null, ed = ef ? ef.drop.length : 0;
          if (ed && !o.weak) continue;
          m.base -= 4 * (ed + q.drop.length); // 飛ばした分だけ少し下げる
          const old = seen.get(r);
          if (!old || m.base > old.base) seen.set(r, { r, split: ef ? ef.split : false, drop: ef ? ef.drop : [], qdrop: q.drop, ...m });
        }
      }
    }
    let out = [...seen.values()];
    // 知られている言葉を上に。ただし「経営状況」のような普通すぎる語ばかりにならないよう頭打ちにする
    for (const x of out) x.rough = x.base + (o.sort === 'hard' ? 0 : Math.min(4.5, x.r.f) * 2.6 - (x.r.f < 5 ? (x.r.k === 'P' ? 7 : x.r.k === 'L' ? 5 : 0) : 0));
    out.sort((a, b) => b.rough - a.rough);
    out = out.slice(0, 1200);
    for (const x of out) { x.score = x.base + 5 * consBonus(qm, x.r.y); x.rank = x.score + x.rough - x.base; }
    if (o.sort === 'known') out.sort((a, b) => b.r.f - a.r.f || b.score - a.score); else out.sort((a, b) => b.rank - a.rank);
    // 似た終わり方ばかり並ばないように、同じ語尾は2つまで先に出す
    const endN = {}, readN = {}, first = [], rest = [];
    for (const x of out) {
      if (readN[x.r.y] || readN['=' + x.r.s]) continue; readN[x.r.y] = readN['=' + x.r.s] = 1;
      const a = x.r.s.slice(-2), b = 'y' + x.r.y.slice(-3);
      if ((endN[a] || 0) >= 2 || (endN[b] || 0) >= 2) { rest.push(x); continue; }
      endN[a] = (endN[a] || 0) + 1; endN[b] = (endN[b] || 0) + 1; first.push(x);
    }
    return first.concat(rest).slice(0, o.limit);
  }

  // 漢字まじりの言葉の読みを、リストの語をつないで推定する
  function read(db, text) {
    const L = db.L, find = w => { const i = db.map.get(w); return i === undefined ? null : db.rows[i]; };
    const t = text.replace(/[\s・、。,.!！?？「」『』]/g, '');
    if (/^[ぁ-ゖァ-ヶー]+$/.test(t)) return { y: hira(t), sure: true };
    const whole = find(text.trim()) || find(t);
    if (whole) return { y: whole.y, sure: true };
    const n = t.length, best = Array(n + 1).fill(null);
    best[0] = { c: 0, y: '', ok: true };
    for (let i = 0; i < n; i++) {
      if (!best[i]) continue;
      const go = (j, c, y, ok) => { const q = best[i].c + c; if (!best[j] || q < best[j].c) best[j] = { c: q, y: best[i].y + y, ok: best[i].ok && ok }; };
      for (let j = i + 1; j <= Math.min(n, i + L); j++) { const m = find(t.slice(i, j)); if (m) go(j, 15 - Math.min(9, m.f), m.y, true); }
      if (/[ぁ-ゖァ-ヶー]/.test(t[i])) go(i + 1, 9, hira(t[i]), true); else go(i + 1, 40, '', false);
    }
    return { y: best[n].y, sure: false, ok: best[n].ok };
  }

  function parseCsv(text) {
    const rows = [], L = text.split('\n');
    for (let i = 1; i < L.length; i++) {
      if (!L[i]) continue;
      const p = L[i].split(',');
      rows.push({ s: p[0], y: p[1] || hira(p[0]), f: +p[2] / 10, k: p[3] || '', vs: null });
    }
    return rows;
  }
  root.Rhyme = { hira, morae, vowels, weak, forms, beats, create, add, search, read, parseCsv };
})(globalThis);
