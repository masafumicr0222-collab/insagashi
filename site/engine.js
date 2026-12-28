// 韻エンジン: 読み仮名 → 母音の並び → 点数
// 数えない拍: ん・っ・ー と、同じ母音の伸ばし（ああ・いい・うう・ええ・おお・おう）。えい は「えー」と「え・い」の両方で試す
// 「思う」の う（動詞の終わり）と「子牛・足の裏」の う（次の言葉の頭）は、お の後でも、伸ばしと う の両方で試す。「言う」は「ゆう」と読み、この う も両方で試す
// 飛ばせる音は次の6種類（DROPS）。どれを飛ばすかは、ページの「飛ばす音を選ぶ」で「きっちり」と「ゆるめ」のそれぞれに決められる。先頭と最後の拍は飛ばさない
//   iki: 息だけになる音（無声化）。か・さ・た・は・ぱ行の「い段・う段」と しゅ・ちゅ・きゅ で、すぐ後ろが か・さ・た・ぱ行（っ をはさんでもよい）。は行の前では、ほとんど起きない
//   ai:  二重母音（あい・おい・うい）の い。ん・っ・ー と同じ特殊拍なので、飛ばした読みも試す
//   u:   カタカナのウ段（ク・ス・ル・プ など）で、iki でないもの。英語には無い母音のことが多い。英字で書く部分もカタカナとみなす
//   ji:  カタカナの チ・ジ と、ッ の後の シュ。同じく、英語には無い母音
//   to:  カタカナの ト・ド。同じく、英語には無い母音
//   e:   英語では弱い母音。「メント」のメ、〜リー・〜ラル などの前の母音
// はじめの設定は、「きっちり」がカタカナ発音（iki と ai だけ飛ばす）、「ゆるめ」が英語っぽい発音（全部飛ばす）
// 途中のずれの重さ: 余った い・う は 0.5、あ・え・お は 1、ん・っ・伸ばし付きの音は 1.3。別の母音に替わると 1.4（お↔う と え↔い は 0.7）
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

  // カタカナ → ひらがな。ヴ は ば行 にする
  const KATA = Array.from({ length: 96 }, (_, i) => String.fromCharCode(0x30a0 + i - (i >= 1 && i <= 0x56 ? 0x60 : 0)));
  function hira(s) {
    let o = '', vu = false;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i), k = c - 0x30a0; if (c === 0x30f4 || c === 0x3094) vu = true; o += k >= 0 && k < 96 ? KATA[k] : s[i]; }
    return vu ? o.replace(/ゔ([ぁぃぇぉ])/g, (_, c) => ({ ぁ: 'ば', ぃ: 'び', ぇ: 'べ', ぉ: 'ぼ' })[c]).replace(/ゔ/g, 'ぶ') : o;
  }

  // 前の母音 p の後に来た c が、伸ばしの音か（せんせい の い、おかあさん の あ）
  const drawl = (p, c) => c === 'い' ? p === 'i' || p === 'e' : c === 'う' ? p === 'u' || p === 'o' : c === 'お' ? p === 'o' : c === 'あ' ? p === 'a' : c === 'え' && p === 'e';
  // ウェ・ウィ・ウォ は わ行の1拍（ソフトウェア の「とう」を伸ばしと読まないため）
  const WA = 'ぁぃぇぉ', wa = (y, i) => y[i] === 'う' && i + 1 < y.length && WA.includes(y[i + 1]);

  // 「えい」の2通りの読みがある言葉か
  const EI = new RegExp(`[${ROW.e}]い`), OU = new RegExp(`[${ROW.o}]う`);

  // ---- 書き方を見て、う の読み方を決める ----
  // う で始まる読みを持つ漢字と、その読みの頭
  const HEAD = {};
  for (const x of 'うえ上植飢 うわ上噂 うし牛丑 うしろ後 うしな失 うま馬午旨 うまれ生産 うみ海 うた歌唄詩疑 うち内打討撃 うり売瓜 うる売漆潤麗 うれ売嬉憂熟 うろ鱗洞 うけ受請 うけた承 うで腕 うら裏浦恨占羨 うす薄臼 うき浮 うか浮伺 うめ梅埋 うん運雲温 うさ兎兔 うず渦 うそ嘘 うつ鬱欝写映移器打撃討 うつく美 うった訴 うごか動 うごき動 うごく動 うごめ蠢 うぐ鶯 うなぎ鰻 うなじ項 うなが促 うじ氏 うやま敬 うお魚 うば奪姥 うと疎 うね畝 うちゅ宇'.split(' ')) {
    const h = x.match(/^[ぁ-ん]+/)[0];
    for (const c of x.slice(h.length)) (HEAD[c] = HEAD[c] || []).push(h);
  }
  const KANJI = '[一-龠々]', HEADS = Object.keys(HEAD).join('');
  // う が次の言葉の頭ではない名前（そうま・とうま・こうち・おうみまち・とうじ）
  const NOT = /相馬|冬馬|当馬|河内|青海町|杜氏/;
  // 漢字 ＋ う。「有難う・早う・向う・候う」などと「追うて・負うた」は本当に伸ばす
  const VERB = new RegExp(`(?![難度早高遅良向候給宣然全辛斯漸無])${KANJI}う(?![てた])`);
  // かなで書いた動詞と、かなで書いた「〜の歌・〜の内・ノウサギ・〜ウイルス」など。数字は う の場所
  const KANA = [[/(?:おも|(?:^|さ)まよ|ただよ|よそお|ととの|うるお|まと|まど|(?:^|に)つど|あらそ|そろ|^さそ|おお)う(?!だい)/g, -1], [/(?:のう[たちえみまそわど]|おうち)(?![ゃゅょん])/g, 1], [/[おこそとのほもよろごぞどぼぽょ]う(?:さぎ|いるす|いすき|いんぐ|えあ|っど)/g, 1], [/[とど]うるふ/g, 1], [/(う[ろとよそご])\1/g, 2]];
  // かなで書いた「言う」（という・そういう・いうこと）
  const IU = /(?:(?:と|て|そう|こう|どう|ああ)いう(?!た|ち|さ|え|み|い|ぉ)|^いう(?=$|こと|な|まで|と|か))/g;
  const LOOK = new RegExp(`[うウを${HEADS}]`);
  const NONE = [];
  // 表記と読みを並べて、[「言う」の い の場所, 伸ばさずに読める う の場所] を探す
  function spots(y, s) {
    const t = hira(s).match(/[ぁ-ゖー]+|[一-龠々]|[^ぁ-ゖー一-龠々\s・、。，．！？!?「」『』（）()〜~…☆★♪]+/g) || [], re = [], tag = [], iu = [], cut = [];
    const put = (x, k) => { re.push('(' + x + ')'); tag.push(k); };
    for (let i = 0; i < t.length; i++) {
      const x = t[i], next = t[i + 1] || '';
      if (/^[ぁ-ゖー]/.test(x)) {
        const at = {};
        if (i && VERB.test(t[i - 1] + x)) at[0] = 'c';
        for (const [r, n] of KANA) for (const m of x.matchAll(r)) at[m.index + (n < 0 ? m[0].length - 1 : n)] = 'c';
        for (const m of x.matchAll(IU)) at[m.index + m[0].length - 2] = 'i';
        let p = 0;
        for (const j of Object.keys(at).map(Number).sort((a, b) => a - b)) { if (j > p) put(x.slice(p, j), ''); put(x[j], at[j]); p = j + 1; }
        if (p < x.length) put(x.slice(p).replace(/[ゕゖ]/g, '.'), '');
      } else if ('言云謂'.includes(x) && next[0] === 'う') put('い', 'i');
      else if (HEAD[x]) put('.+?', NOT.test(s) ? '' : `(?=(?:${HEAD[x].join('|')})(?![ゃゅょぁぃぇぉん]))う.{0,4}?`);
      else if (/[一-龠々]/.test(x)) { let n = 1; while (t[i + 1] && /[一-龠々]/.test(t[i + 1]) && !HEAD[t[i + 1]] && !('言云謂'.includes(t[i + 1]) && (t[i + 2] || '')[0] === 'う')) { n++; i++; } put(`.{${n},}?`, ''); }
      else put('.+?', '');
    }
    // 印の付いた所ごとに、読みの中の場所を決める。漢字は、う で始まる読みにぴったり合うときだけ
    tag.forEach((k, j) => {
      if (!k) return;
      const hit = new RegExp('^' + re.map((x, n) => n === j && k.length > 1 ? `(${k})` : x).join('') + '$').exec(y);
      if (!hit) return;
      let p = 0;
      for (let n = 1; n <= j; n++) p += hit[n].length;
      if (k === 'i') iu.push(p); else if (p && V[y[p - 1]] === 'o' && !cut.includes(p) && (y[p - 1] !== 'ょ' || y[p + 1] === 'ん')) cut.push(p);   // 情報・地上駅 の ょう は伸ばし（選挙運動 は別）
    });
    if (s.includes('を')) for (let p = y.indexOf('をう'); p >= 0; p = y.indexOf('をう', p + 1)) if (!cut.includes(p + 1)) cut.push(p + 1);
    return [iu, cut];
  }
  // 発音に近い読み（言う → ゆう。長さは変わらない）と、伸ばさずに読める う の場所
  function sound(y, s) {
    if (!s || !(y.includes('いう') || OU.test(y)) || !LOOK.test(s)) return { y, cut: NONE };
    const [iu, cut] = spots(y, s);
    if (iu.length) { y = [...y].map((c, i) => iu.includes(i) ? 'ゆ' : c).join(''); for (const i of iu) cut.push(i + 1); }
    return { y, cut: cut.length ? cut.sort((a, b) => a - b) : NONE };
  }
  const say = (y, s) => sound(y, s).y;
  // えい の い の場所
  const eis = y => { const o = []; for (let i = 1; i < y.length; i++) if (y[i] === 'い' && V[y[i - 1]] === 'e') o.push(i); return o; };

  // 1拍ずつに分ける。v が空なら母音として数えない拍。split は、伸ばしと読まない字の場所
  function morae(y, split) {
    const out = [];
    for (let i = 0; i < y.length; i++) {
      const c = y[i], last = out[out.length - 1];
      if (wa(y, i)) { out.push({ k: c + y[i + 1], v: V[y[++i]], c: 'w' }); continue; }
      if (SMALL.includes(c) && last && last.v) { last.k += c; last.v = V[c]; continue; }
      if (SKIP.includes(c)) { out.push({ k: c, v: '', c: '' }); continue; }
      const v = V[c];
      if (!v) continue;
      if (last && last.v && drawl(last.v, c) && !(split && split.includes(i))) { out.push({ k: c, v: '', c: '' }); continue; }
      out.push({ k: c, v, c: C[c] || '' });
    }
    return out;
  }
  // 拍の並び → 母音の文字列。ん・っ・伸ばしが付く音は大文字にする
  const line = (m, drop) => { let o = ''; for (let i = 0; i < m.length; i++) if (m[i].v && !drop.includes(i)) o += i + 1 < m.length && !m[i + 1].v ? m[i].v.toUpperCase() : m[i].v; return o; };
  // 速い版: 弱い音の無い言葉の、母音の文字列だけ。長さ（beats）も一緒に数えて size に残す
  let size = 0;
  // かなの文字番号 → 1〜5 = あ〜お段、+8 = 小さい字、+16 = う、+32 = い・あ・え・お（伸ばしになりうる字）、64 = ん・っ・ー
  const KIND = new Uint8Array(192), LOW = ['', 'a', 'i', 'u', 'e', 'o'], BIG = ['', 'A', 'I', 'U', 'E', 'O'], at = c => c.charCodeAt(0) - 0x3040;
  LOW.forEach((v, n) => { if (v) for (const c of ROW[v]) KIND[at(c)] = n + (SMALL.includes(c) ? 8 : c === 'う' ? 16 : 'あいえお'.includes(c) ? 32 : 0); });
  for (const c of SKIP) KIND[at(c)] = 64;
  function vowels(y, split) {
    let o = '', p = 0;                        // p: いまの拍の母音（まだ o に足していない）
    size = 0;
    for (let i = 0; i < y.length; i++) {
      const k = KIND[y.charCodeAt(i) - 0x3040], v = k & 7;
      if (k === 64) { if (p) o += BIG[p]; p = 0; size += .5; continue; }
      if (!v) continue;
      if (k & 16 && i + 1 < y.length) { const z = KIND[y.charCodeAt(i + 1) - 0x3040], q = z & 7; if (z & 8 && q !== 3 && WA.includes(y[i + 1])) { o += LOW[p]; p = q; size++; i++; continue; } }
      if (p) {
        if (k & 8) { p = v; continue; }
        // 伸ばし: ああ・いい・うう・ええ・おお・おう、分けないときの えい
        if ((k & 48) && (v === p || (v === 3 && p === 5) || (v === 2 && p === 4 && !split))) { o += BIG[p]; p = 0; size += .5; continue; }
      }
      o += LOW[p]; p = v; size++;
    }
    return o + LOW[p];
  }

  // ---- 飛ばせる音 ----
  const DROPS = { iki: 1, ai: 2, u: 4, ji: 8, to: 16, e: 32 };           // 足し合わせて、飛ばす種類の組にする
  const drops = strict => strict ? DROPS.iki | DROPS.ai : 63;             // はじめの設定
  const VOICELESS = new Set('かきくけこさしすせそたちつてとぱぴぷぺぽ'), DEV = new Set(['き', 'く', 'し', 'す', 'ち', 'つ', 'ひ', 'ふ', 'ぴ', 'ぷ', 'しゅ', 'ちゅ', 'きゅ']), INS = new Set('くすつぬふむるぐずぶぷ');
  // カタカナで書く日本語（ミドリ、ニワトリ…）。同じ読みのひらがなの語が JMdict にあり、外来語の見出しが無いもの。ト・ド などの決まりを使わない
  const NATIVE = new Set('あおいとり あおみどろ あきんど あとり あなどり あなどる あほうどり あまどり あまやどり あんじ いいとも いそひよどり いたどり いとざくら いとしゃじん いとすぎ いととんぼ いとひきいわし いとひきふえだい いとまきひとで いとまきふぐ いとみみず いとめ いとらん いどばた いぶきとらのお いろとりどり いんちき うんちく えいとく えっちらおっちら えぼしどり えんとつ おおくろむくどりもどき おおみずなぎどり おかとらのお おしどり おっと おっとせい おっとっと おどりこ おどりこそう おどろおどろしい おどろき おながどり おにいとまきえい おんち かすとり かつおどり かとり かまとろ からふとししゃも からふとます からふとらいちょう かりとり かわみどり かんじき かんじる かんちく かんとく かんどく がっちり きじとら きどり きみどり きんとき くまどり くろうたどり けいどろ けんち けんとく げんじぼたる げんちじん こあにちどり こうのとり こちどり こっち ことどり ことら ことり このはどり こばしちどり こまどり こむくどり こんちくしょう さきどり さとる さるとりいばら さんじげん さんとく ざっと しみとり しゃくとりむし しろうと しろちどり しんじ しんとく しんど じょうと すいぜんじのり すなどりねこ ずあおあとり せいようとねりこ せんちこがね だいとく だいもんじそう だんじり だんちく だんどり ちちゅうかいみどりがに ちどり ちどりそう ちどりのき ちょっと ちんちろりん つつどり つのめどり つばめちどり てんじくだい てんじくねずみ とくとく とどろき とばっちり とりとり とんちき とんと とんとろ どくとかげ どしんどしん どすんどすん どろどろ なんと なんとか にしおおちどり にほんじか にわとり ねぎとろ ねっちり のどあかはちどり はえとりぐさ はえとりぐも はえとりそう はちどり はなうど はなとらのお はまちどり はれんち はんどく ばっちぐー ばっちこい ばっちし ばっちり ひくいどり ひとりが ひとりごと ひとりしずか ひとりまけ ひどりがも ひのとり ひめはちどり ひやりはっと ひゅーどろどろ ひよどり ひよどりばな ひんじも ぴーちくぱーちく ふともも ふんどし ぶっちぎり へどろ ほうとく ほくと ほくとのけん ほしむくどり ほんと ぼとり ぽとり まどり まんじる みずなぎどり みとりず みどり みどりいがい みどりつばめ みどりふぐ みどりむし みやこどり むくどり むくどりもどき むしとりすみれ めだいちどり めんどり もうどくふきやがえる もっと やきとり やしどり やっとこ やどりぎ やどりぎつぐみ やどりばえ やどりばち やまどり ゆきどり よいとまけ よつばひよどり わたりどり'.split(' '));
  // 英語で ch・j で終わる語の終わり（ランチ、チャレンジ、ステージ…）。CMU 発音辞書と突き合わせて、本物の母音に当たらない形だけを残した
  const CH = new Set('れんじ ちぇんじ りべんじ あべんじ ぽんじ うんじ りんじ ひんじ ぐらんじ ふらんじ じょーじ めーじ ぺーじ てーじ せーじ れーじ げーじ さーじ けーじ ねーじ ちゃーじ らーじ えーじ べーじ でーじ ぱーじ ふぉーじ ふぁーじ なーじ ごーじ れんち らんち ぱんち べんち ぴんち いんち りんち ばんち ぽんち ふぃんち うぃんち ろーんち ろんち びーち さーち ぴーち りーち こーち まーち とーち ろーち ちゃーち ぱーち たーち ぽーち'.split(' '));
  // 英語で t・d の後に本物の母音がある形（-toria、-topia、-tology、storage、tolerance と、domain・document・tomato などの語の頭）
  const REAL = /^(?:とぴあ|とろじ|とれらん|とれーじ|とまと|とぴっく|とぽろじ|とかげ|どめいん|どきゅめん|どく[たと]|どぐま|どこも|どみ[のにな])/;
  const LETTER = { a: 'えー|えい', b: 'びー', c: 'しー', d: 'でぃー|でー', e: 'いー', f: 'えふ', g: 'じー|げー', h: 'えいち|えっち', i: 'あい', j: 'じぇい|じぇー', k: 'けー|けい', l: 'える', m: 'えむ', n: 'えぬ', o: 'おー|おう', p: 'ぴー', q: 'きゅー', r: 'あーる', s: 'えす', t: 'てぃー|てー', u: 'ゆー', v: 'ぶい', w: 'だぶりゅー?|だぶる', x: 'えっくす', y: 'わい', z: 'ぜっと|ずぃー' };
  const LOAN = /[ァ-ヶA-Za-zＡ-Ｚａ-ｚ]/, LATIN = /[A-Za-zＡ-Ｚａ-ｚ]/, ENDCH = /(?:ch|ge|j)s?(?![a-z])/i; // 英字の綴りが ch・ge で終わるか（Mr.Children の チ を飛ばさないため）

  // 表記のカタカナ・英字の部分が、読みのどこにあたるか。かたまりごとに番号を振る。英字は 50、カタカナで書いた日本語は 100 を足す
  function loan(y, s) {
    const mask = new Uint8Array(y.length); let at = 0, no = 0;
    for (const run of s.match(/[ァ-ヶー]+/g) || []) {
      const h = hira(run), i = y.indexOf(h, at);
      if (i < 0) continue;
      mask.fill(NATIVE.has(h) ? 100 + ++no : ++no, i, i + h.length); at = i + h.length;
    }
    if (LATIN.test(s)) {
      // かなの部分は読みにそのまま出る。漢字や数字のとなりの英字は、アルファベットの読みのときだけ場所が決まる
      const t = s.normalize('NFKC').match(/[A-Za-z]+(?:[^A-Za-zぁ-ゖァ-ヶー一-龠々〇\d]+[A-Za-z]+)*|[ァ-ヶー]+|[ぁ-ゖ]+|[一-龠々〇\d]+/g) || [], kana = x => x === undefined || /^[ぁ-ゖァ-ヶー]/.test(x), latin = [];
      const re = t.map((x, i) => {
        if (kana(x)) return hira(x);
        if (!LATIN.test(x)) return '.+?';
        latin.push(i); return kana(t[i - 1]) && kana(t[i + 1]) ? '(.+?)' : '(' + [...x.toLowerCase()].filter(c => LETTER[c]).map(c => `(?:${LETTER[c]})`).join('') + ')';
      }).join('');
      const hit = new RegExp('^' + re.replace(/(^|\))([^()]*)(?=\(|$)/g, '$1($2)') + '$').exec(y);
      if (hit) { let p = 0, k = 0; for (const g of hit.slice(1)) { if (k++ % 2) mask.fill(50 + ++no, p, p + g.length); p += g.length; } }
    }
    return mask;
  }

  // t・d の後に足された「お」か。ts も ds も無い日本語の ト・ド と、英語で本物の母音がある所は除く
  function added(m, i, pos, y, same) {
    const x = m[i].k, p = m[i - 1].k, nx = m[i + 1], n = nx.k[0], n2 = m[i + 2] ? m[i + 2].k : '';
    if ('あいえお'.includes(n) || (n === 'う' && nx.k.length < 2) || 'とど'.includes(p)) return 0;                       // 後ろが母音、ト・ド の続き
    const ra = 'らりるれろ'.includes(n) && same(i + 1);
    if (!(x === 'と' ? 'っんーいうすくぷふ' : 'っんーいうる').includes(p) && !ra) return 0;                                 // 前後の音の条件
    if ('なにぬねの'.includes(n) && same(i + 1) && 'んすくる'.includes(p)) return 0;                                      // アントニオ、エストニア
    if (p === 'ー' && i > 1 && m[i - 2].k === 'お' || p === 'ふぉ') return 0;                                            // auto、photo
    if (p === 'ん' && i > 1 && m[i - 2].k === 'い' && (i === 2 || !same(i - 3))) return 0;                                // India
    if (x === 'と' && p !== 'す' && nx.k === 'り' && (n2 === 'あ' || n2 === 'お')) return 0;                              // -toria、-torial
    if (x === 'と' && nx.k === 'す' && same(i + 1) && !same(i + 2)) return 0;                                           // toss、サントス
    if (REAL.test(y.slice(pos[i], pos[i] + 6)) && same(i + 1) && !(p === 'す' && nx.k === 'ろ')) return 0;
    return 1;
  }

  // 飛ばせる音の一覧。cost は飛ばしたときの減点、kind は種類
  function marks(m, y, s, mask) {
    const out = [], pos = []; let p = 0, prev = -9;
    for (const x of m) { pos.push(p); p += x.k.length; }
    const firstV = m.findIndex(x => x.v); let lastV = m.length - 1; while (lastV > 0 && !m[lastV].v) lastV--;
    for (let i = firstV + 1; i < lastV; i++) {
      const x = m[i], nx = m[i + 1];
      if (!x.v || (!nx.v && nx.k !== 'ん' && nx.k !== 'っ')) continue;                       // 伸ばす音は飛ばさない
      const id = mask ? mask[pos[i]] : 0, same = j => j >= 0 && j < m.length && mask[pos[j]] === id, after = nx.k === 'っ' ? m[i + 2] : nx;
      // 無声化は、続けては起きないものとする
      if (DEV.has(x.k) && after && VOICELESS.has(after.k[0]) && prev !== i - 1) { out.push({ i, cost: 4, kind: DROPS.iki }); prev = i; continue; }
      if (x.k === 'い' && nx.v && m[i - 1].v && 'aou'.includes(m[i - 1].v)) { out.push({ i, cost: 4, kind: DROPS.ai }); continue; }
      if (!id) continue;
      if (INS.has(x.k) && !(nx.k === 'っ' && same(i + 1))) { out.push({ i, cost: 4, kind: DROPS.u }); continue; }
      if (x.k === 'め' && nx.k === 'ん' && m[i + 2] && m[i + 2].k === 'と') { out.push({ i, cost: 4, kind: DROPS.e }); continue; }
      if (id > 100 || !same(i - 1) || !nx.v) continue;
      const pv = m[i - 1].k, n2 = i + 2 < m.length ? m[i + 2].k : '';
      if (x.k === 'しゅ' && pv === 'っ') { out.push({ i, cost: 6, kind: DROPS.ji }); continue; }
      if (x.k === 'と' || x.k === 'ど') { if (added(m, i, pos, y, same)) { out.push({ i, cost: 6, kind: DROPS.to }); continue; } }
      if ((x.k === 'ち' || x.k === 'じ') && !'あいうえおやゆよ'.includes(nx.k[0]) && (id < 50 || ENDCH.test(s.normalize('NFKC')))) {
        const e = pos[i] + 1;
        if (pv === 'っ' || ((pv === 'ん' || pv === 'ー') && [3, 4, 5].some(l => l <= e && CH.has(y.slice(e - l, e))))) { out.push({ i, cost: 6, kind: DROPS.ji }); continue; }
      }
      // r・l・n の前で消える弱い母音（バッテリー、ミネラル、ディファレント、カメラ、チョコレート）
      if (!same(i + 1)) continue;
      if ((nx.k === 'り' && n2 === 'ー' && 'てともみばさぼた'.includes(x.k)) || (nx.k === 'ら' && n2 === 'る' && x.k !== 'い')
        || ((nx.k === 'れ' || nx.k === 'ら') && n2 === 'ん' && m[i + 3] && 'とす'.includes(m[i + 3].k) && !'ばいかあ'.includes(x.k))
        || (x.k === 'め' && nx.k === 'ら' && pv === 'か') || (x.k === 'こ' && nx.k === 'れ' && n2 === 'ー' && pv === 'ちょ')) out.push({ i, cost: 8, kind: DROPS.e });
    }
    return out;
  }
  // 飛ばす種類の組 use で、飛ばせる音の場所
  const weak = (m, y, s, use) => marks(m, y, s, s && LOAN.test(s) ? loan(y, s) : null).filter(x => x.kind & use).map(x => x.i);

  // その言葉の読み方の候補。y は発音に近い読み、cut は伸ばさずに読める う の場所。0番はそのまま、あとは えい・おう を割ったもの・飛ばせる音を飛ばしたもの（3つまで）。need は、その読み方で飛ばしている音の種類
  function forms(y, s, cut) {
    const ei = eis(y), ways = [NONE];
    if (ei.length) ways.push(ei);
    if (cut.length) for (const w of ways.slice()) ways.push(w.concat(cut));
    const mask = s && LOAN.test(s) ? loan(y, s) : null, out = [], seen = new Map(), all = ways.map(split => { const m = morae(y, split); return { split, m, w: marks(m, y, s, mask) }; });
    // 同じ母音の並びは、要る種類がより少ないものがまだ無いときだけ足す
    const put = (a, d) => {
      const drop = d.map(x => x.i), v = line(a.m, drop), need = d.reduce((q, x) => q | x.kind, 0), had = seen.get(v);
      if (v.length < 2 || (had && had.some(n => !(n & ~need)))) return;
      if (had) had.push(need); else seen.set(v, [need]);
      out.push({ v, drop, split: a.split, cost: d.reduce((q, x) => q + x.cost, 0), need });
    };
    for (const a of all) go(a, a.w);
    function go(a, w) {
      put(a, []);
      for (let i = 0; i < w.length; i++) put(a, [w[i]]);
      for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) { put(a, [w[i], w[j]]); if (w.length < 6) for (let k = j + 1; k < w.length; k++) put(a, [w[i], w[j], w[k]]); }
    }
    return out;
  }
  const GLIDE = new RegExp(`[${ROW.a}${ROW.o}${ROW.u}]い.`);
  const maybe = r => LOAN.test(r.s) || /(?:[きくしすちつひふぴぷ]|[しちき]ゅ)っ?[かきくけこさしすせそたちつてとぱぴぷぺぽ]/.test(r.y) || GLIDE.test(r.y);

  // ---- 比べ方 ----
  const N = new Uint8Array(128), W = new Float32Array(128);   // 母音の番号と、余ったときの重さ
  [...'aiueo'].forEach((c, i) => { const a = c.charCodeAt(0), b = a - 32; N[a] = N[b] = i; W[a] = c === 'i' || c === 'u' ? .5 : 1; W[b] = 1.3; });
  const SUB = new Float32Array(25).fill(1.4);
  for (let i = 0; i < 5; i++) SUB[i * 6] = 0;
  SUB[2 * 5 + 4] = SUB[4 * 5 + 2] = SUB[1 * 5 + 3] = SUB[3 * 5 + 1] = .7;
  const G = Array.from({ length: 65 }, () => new Float32Array(65));
  function fill(a, b) {
    const n = a.length, m = b.length;
    for (let j = 1; j <= m; j++) G[0][j] = G[0][j - 1] + W[b.charCodeAt(j - 1)];
    for (let i = 1; i <= n; i++) {
      const x = a.charCodeAt(i - 1), wx = W[x], nx = N[x] * 5, up = G[i - 1], row = G[i];
      row[0] = up[0] + wx;
      for (let j = 1; j <= m; j++) { const z = b.charCodeAt(j - 1); row[j] = Math.min(up[j - 1] + SUB[nx + N[z]], up[j] + wx, row[j - 1] + W[z]); }
    }
    return G[n][m];
  }
  const eq = (a, i, b, j) => N[a.charCodeAt(i)] === N[b.charCodeAt(j)];
  // b のどの母音が a と合っているか（色を塗る所）。後ろから続けて同じ所、先頭から続けて同じ所の順に取り、残りは同じ母音がいちばん多く合う組み方にする
  function paired(a, b) {
    const on = Array(b.length).fill(false); let s = 0, n = a.length, m = b.length;
    while (n && m && eq(a, n - 1, b, m - 1)) { on[--m] = true; n--; }
    while (s < n && s < m && eq(a, s, b, s)) on[s++] = true;
    const L = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));   // L[i][j]: a の i 番、b の j 番から後ろで合う数
    for (let i = n - 1; i >= s; i--) for (let j = m - 1; j >= s; j--) L[i][j] = eq(a, i, b, j) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    for (let i = s, j = s; i < n && j < m;) if (eq(a, i, b, j)) { on[j++] = true; i++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
    return on;
  }

  function consBonus(qm, ey) {
    const e = morae(ey).filter(x => x.v), q = qm.filter(x => x.v);
    let s = 0;
    const cmp = (x, y) => !x || !y || x.v !== y.v ? 0 : x.c === y.c ? 1 : (NEAR[x.c + y.c] || NEAR[y.c + x.c]) ? .5 : 0;
    for (let i = 1; i <= 3; i++) s += cmp(q[q.length - i], e[e.length - i]);
    for (let i = 0; i < 2; i++) s += cmp(q[i], e[i]);
    return s / 5;
  }
  // 言葉の長さ。ふつうの音は1、「ん・っ・ー」と伸ばしは半分で数える
  const beats = y => morae(y).reduce((a, m) => a + (m.v ? 1 : .5), 0);
  // 「きっちり」で許す、途中のずれの合計。母音が6つまでの言葉は1音分、それより長い言葉は母音が1つ増えるごとに半音分ずつ足す
  const allow = y => Math.max(1, (morae(y).filter(x => x.v).length - 4) / 2);

  // リストを少しずつ足せるように、空の db に add していく。idx は最後の2母音（25通り）ごとの語の番号
  const tail = v => N[v.charCodeAt(v.length - 2)] * 5 + N[v.charCodeAt(v.length - 1)];
  const create = () => ({ rows: [], idx: Array.from({ length: 25 }, () => []), map: new Map(), L: 1 });
  const PLAIN = [0];
  function add(db, rows) {
    const { idx, map: M } = db, one = new Map(), many = new Map(), needs = new Map();
    for (const r of rows) {
      const i = db.rows.push(r) - 1, old = M.get(r.s);
      if (old === undefined || r.f > db.rows[old].f) M.set(r.s, i);
      if (r.s.length > db.L) db.L = Math.min(24, r.s.length);
      // vs.v: 読み方の候補の母音列。0番がそのまま。vs.need: その読み方で飛ばしている音の種類。vs.b: 長さ。同じものは1つを使い回してメモリを減らす
      const { y, cut } = sound(r.y, r.s), v0 = vowels(y, false), b = size, v = [v0], need = [0]; let vs;
      if (cut.length || maybe(r)) { for (const x of forms(y, r.s, cut)) if (x.v !== v0) { v.push(x.v); need.push(x.need); } }
      else if (EI.test(y)) { const u = vowels(y, true); if (u !== v0) { v.push(u); need.push(0); } }
      if (v.length > 1) {
        const n = need.join(), k = v.join() + n + '/' + b; vs = many.get(k);
        if (!vs) { if (!needs.has(n)) needs.set(n, need); many.set(k, vs = { v, need: needs.get(n), b }); }
      }
      else { let k = one.get(v0); if (!k) one.set(v0, k = []); vs = k[b * 2]; if (!vs) k[b * 2] = vs = { v, need: PLAIN, b }; }
      r.vs = vs;
      let seen = 0;
      for (const x of v) if (x.length > 1) { const e = tail(x); if (!(seen >> e & 1)) { seen |= 1 << e; idx[e].push(i); } }
    }
    return db;
  }

  const heard = r => { const { y, cut } = sound(r.y, r.s); return forms(y, r.s, cut); };

  // 先頭が1音しか合わない組か（並び順だけに使う）。同じ母音の繰り返しが減るのは軽く、違う母音が消えるのは重いので、次の2つは合っているとみなして先を見る
  //   ・同じ母音の繰り返しが片方だけにある（ビビデバビデブー と 記念アイテム）
  //   ・伸ばしや ん・っ の向かいに、すぐ前と同じ母音がある（聞いて と ビビデ、インテル と ビビデ）
  const sounds = (y, split, drop) => { const o = []; let p = ''; morae(y, split).forEach((x, i) => { if (drop.includes(i)) return; if (x.v) p = x.v; o.push({ v: x.v, p }); }); return o; };
  function onlyFirst(a, b) {
    const go = (i, j, n) => {
      if (n > 1) return true;
      const x = a[i], y = b[j];
      if (!x || !y) return false;
      if (x.v && y.v) return (x.v === y.v && go(i + 1, j + 1, n + 1)) || (n > 0 && ((x.v === a[i - 1].p && go(i + 1, j, n)) || (y.v === b[j - 1].p && go(i, j + 1, n))));
      if (n && x.p === y.p && (x.v || y.v) && go(i + 1, j + 1, n + 1)) return true;
      return (!x.v && go(i + 1, j, n)) || (!y.v && go(i, j + 1, n));
    };
    return !go(0, 0, 0);
  }

  function search(db, word, yomi, opt) {
    const o = Object.assign({ strict: true, names: true, places: true, minKnown: 0, limit: 60, min: 0, max: 99, sort: 'mix' }, opt), off = ~(o.drops ?? drops(o.strict));   // off: 飛ばさない音の種類
    const y = hira(yomi).replace(/[^ぁ-ゖー]/g, ''), { y: qy, cut } = sound(y, word), qm = morae(qy);
    const qs = forms(qy, word, cut).filter(q => !(q.need & off));
    if (!qs.length) return [];
    const seen = new Map(), endK = y.slice(-2), endC = word.slice(-1), end3 = y.slice(-3), endKanji = /[一-龠々]/.test(endC);
    const len = beats(qy), minR = o.strict ? .75 : .7, limit = (o.gap || (o.strict ? allow(qy) : 99)) + 1e-4; // 長さの比の下限と、ずれの上限
    for (const q of qs) {
      const qv = q.v, n = qv.length, T = Math.min(5, n), H = Math.min(3, n), lo = Math.max(2, n * .55, o.min), hi = Math.min(n * 1.7 + 1, o.max);
      for (const i of o.rows || db.idx[tail(qv)]) {
        const r = db.rows[i], ratio = Math.min(len, r.vs.b) / Math.max(len, r.vs.b);
        if (ratio < minR || r.f < o.minKnown || (!o.names && r.k === 'P') || (!o.places && r.k === 'L')) continue;
        const vs = r.vs.v, need = r.vs.need; let fs = null, ok = false;
        for (let j = 0; j < vs.length; j++) {
          if (need[j] & off) continue;
          const ev = vs[j], m = ev.length;
          if (!eq(ev, 0, qv, 0) || m < lo || m > hi || Math.abs(m - n) > 2 * limit) continue;
          if (!eq(ev, m - 1, qv, n - 1) || !eq(ev, m - 2, qv, n - 2)) continue;
          const gap = fill(qv, ev);
          if (gap > limit) continue;
          if (!ok) {
            if (r.y === y || r.y.includes(y) || (r.y.length > 3 && y.includes(r.y))) break;
            // 「〜駅」「〜ギター」のように同じ言葉で終わるだけのものは外す
            if (r.s.endsWith(endC) && (endKanji ? r.y.endsWith(endK) : r.y.endsWith(end3))) break;
            ok = true;
          }
          let h = 1, t = 2; const top = Math.min(n, m);
          while (h < top && eq(qv, h, ev, h)) h++;
          while (t < top && eq(qv, n - 1 - t, ev, m - 1 - t)) t++;
          const ef = j ? (fs = fs || heard(r)).find(f => f.v === ev && !(f.need & off)) : null;
          // 100点満点。h=先頭から続けて合った数, t=後ろから続けて合った数。長さが近いほど上に、飛ばした分だけ少し下に
          const base = 40 * (1 - gap / Math.max(n, m)) + 35 * Math.min(t, T) / T + 20 * Math.min(h, H) / H - 30 * (1 - ratio) - (ef ? ef.cost : 0) - q.cost;
          const old = seen.get(r);
          if (!old || base > old.base) seen.set(r, { r, i, split: ef ? ef.split : NONE, drop: ef ? ef.drop : [], qdrop: q.drop, qsplit: q.split, h, t, gap, base, qv, ev });
        }
      }
    }
    let out = [...seen.values()]; const total = out.length;
    // 先頭が1音しか合わない言葉には、先頭の点を付けない（母音2つの言葉は、2つとも合っているので除く）
    for (const x of out) { const H = Math.min(3, x.qv.length); if (x.h < 2 && H > 2 && x.ev.length > 2 && onlyFirst(sounds(qy, x.qsplit, x.qdrop), sounds(say(x.r.y, x.r.s), x.split, x.drop))) x.base -= 20 / H; }
    // 知られている言葉を上に。ただし「経営状況」のような普通すぎる語ばかりにならないよう頭打ちにする
    for (const x of out) x.rough = x.base + (o.sort === 'hard' ? 0 : Math.min(4.5, x.r.f) * 2.6 - (x.r.f < 5 ? (x.r.k === 'P' ? 7 : x.r.k === 'L' ? 5 : 0) : 0));
    out.sort((a, b) => b.rough - a.rough);
    out = out.slice(0, Math.max(1200, o.limit));
    for (const x of out) { x.score = x.base + 5 * consBonus(qm, say(x.r.y, x.r.s)); x.rank = x.score + x.rough - x.base; }
    if (o.sort === 'known') out.sort((a, b) => b.r.f - a.r.f || b.score - a.score); else out.sort((a, b) => b.rank - a.rank);
    // 同じ読み・同じ表記は1つだけ出す
    const readN = {}, first = [];
    for (const x of out) { if (readN[x.r.y] || readN['=' + x.r.s]) continue; readN[x.r.y] = readN['=' + x.r.s] = 1; first.push(x); }
    const list = first.slice(0, o.limit); list.total = total;
    return list;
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
  root.Rhyme = { hira, say, sound, morae, vowels, DROPS, drops, weak, forms, beats, allow, create, add, search, read, parseCsv, paired };
})(globalThis);
