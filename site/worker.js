// 単語リストの読み込みと検索は、画面が固まらないようにここで行う
importScripts(...['moto.js', 'engine.js', 'yomi.js'].map(f => f + location.search));   // ?v=… は、更新のあとに古い engine.js が残って混ざるのを防ぐ
const db = Rhyme.create();
const dec = new TextDecoder();

// 打った言葉の読みを当てる小さい辞書。読み込めなかった時は、一覧の言葉だけで読む（Rhyme.read）
const get = async (file, use) => { try { const res = await fetch(file + location.search); if (res.ok) use(await res.text()); } catch (e) {} };
const book = get('yomi.txt', Yomi.open);

async function load(file, about, part, wait) {
  const res = await fetch(file);
  if (!res.ok) throw new Error(file + ' ' + res.status);
  const rd = res.body.getReader(), chunks = [];
  let got = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    chunks.push(value); got += value.length;
    postMessage({ type: 'progress', part, got, about });
  }
  const buf = new Uint8Array(got);
  let at = 0;
  for (const c of chunks) { buf.set(c, at); at += c.length; }
  Rhyme.add(db, Rhyme.parseCsv(dec.decode(buf)));
  if (wait) await Promise.race([wait, new Promise(ok => setTimeout(ok, 5000))]);   // 読みの辞書が遅い時は、待ちすぎない
  postMessage({ type: 'ready', part, count: db.rows.length });
}

// 1: よく知られた語 → 2: ふつうの語 の順に読む。3: めずらしい語 は「すべての語」のときだけ読む
let wide = false, two = false, busy = false;
async function more() {
  if (!wide || !two || busy) return;
  busy = true;
  try { await load('words-3.csv', 10.5e6, 3); } catch (e) { busy = false; postMessage({ type: 'error', part: 3 }); }
}
// 4: 言い回し と 5: きつい言葉 は、それぞれにチェックを入れたときだけ、1 のあとに読む
const EXTRA = { talk: ['phrases.csv', 1.7e6, 4], rough: ['rough.csv', 0.1e6, 5] }, want = new Set();
let one = false;
function extras() {
  if (!one) return;
  for (const k of [...want]) {
    want.delete(k);
    load(...EXTRA[k]).catch(() => postMessage({ type: 'error', part: EXTRA[k][2] }));
  }
}
(async () => {
  try {
    await load('words-1.csv', 9.0e6, 1, book);
    one = true; extras();
    await load('words-2.csv', 11.5e6, 2, get('yomi-2.txt', Yomi.more));   // yomi-2.txt: めずらしい言葉の読み
    two = true; more();
  } catch (e) { postMessage({ type: 'error', part: db.rows.length ? 2 : 1 }); }
})();

onmessage = ({ data: q }) => {
  if (q.type === 'wide') { wide = true; more(); return; }
  if (q.type === 'extra') { want.add(q.name); extras(); return; }
  if (q.type === 'read') { postMessage({ type: 'read', id: q.id, word: q.word, ...(Yomi.data ? Yomi : Rhyme).read(db, q.word) }); return; }
  if (q.type === 'search') {
    const got = Rhyme.search(db, q.word, q.yomi, q.opt), list = got.map(x => ({ s: x.r.s, y: Rhyme.say(x.r.y, x.r.s), r: x.r.y, f: x.r.f, k: x.r.k, h: x.h, t: x.t, gap: x.gap, on: Rhyme.paired(x.q.v, x.ev, q.opt.beat ?? q.opt.strict), split: x.split, drop: x.drop, ord: x.ord }));   // r: もとの読み（その言葉で探し直す時に使う）、gap: 途中のずれ、on: 合っている拍、ord: 合う順番
    postMessage({ type: 'found', id: q.id, list, total: got.total || 0 });
  }
};
