// 韻エンジン: 読み仮名 → 母音の並び → 点数
// 数えない拍: ん・っ・ー と、同じ母音の伸ばし（ああ・いい・うう・ええ・おお・おう）。えい は「えー」と「え・い」の両方で試す
// 「思う」の う（動詞の終わり）と「子牛・足の裏」の う（次の言葉の頭）は、お の後でも、伸ばしと う の両方で試す。「言う」は「ゆう」と読み、この う も両方で試す
// 飛ばせる音は、消えるわけの違いで分ける（KINDS）。どれを飛ばすかは、ページの「飛ばす音を選ぶ」で「きっちり」と「ゆるめ」のそれぞれに決められる。先頭の拍は飛ばさない
//   iki・half: 息だけになる「い段・う段」（無声化）。前後の子音の組み合わせごとの、実際に声が消える割合（RATE）で分ける。iki は7割より多い所、half は4〜7割の所で、half は少しずれる（0.25）と数える
//   ai・oku: あい・おい・うい の い のうち、前の音にくっつくもの。アクセントの一覧で、その い に山が来る割合を数えて、3つに分けた
//     ai（いつもくっつく。山が来るのは約1%）: 会（かい）・水（すい）のような漢字の読みの い と、若い者・青い鳥 のような形容詞の い
//     oku（ときどき離れる。約3割）: 祝い酒・迷い子 のような動詞の送りがな、恋人・鎧戸 のような おい、趣意書・特異点 のように1字で い と読む漢字。half と同じく、少しずれる（0.25）と数える
//     残す（約6割）: 桃色・遺産 のように、そこから次の言葉が始まる い
//   す〜ど: カタカナで足した音。英語には無い母音で、英語っぽく言えば消える。消えても1拍ぶんの長さは残るので、相手の同じ場所に ん・っ・ー などの拍がある時に釣り合う（フィ[ル]タ と い[ん]マン）
//   moto: カタカナの う段 で、もとの言葉にもある音（アンダルシア の ル、ヒグマ の グ）。moto.js の一覧で見分ける。相手の同じ場所に拍がある時だけ飛ばす
//   me・er: 英語では弱い母音。ン の前（メント の メ、シーズン の ズ）と、〜リー・〜ラル などの前の母音
//   end・endo: 言葉の最後にある、足した音。end は う・い（メンソール の ル）、endo は ト・ド（カースト の ト）。ラップの行の終わりで余る音は い・う がほとんどで、あ・え・お は見つからないという調べ（Kawahara 2007）から、endo は、はじめは飛ばさない
// はじめの設定は、「きっちり」が iki・half・ai・oku と、足した音（相手の同じ場所に拍がある時だけ）。「ゆるめ」は endo のほか全部。英字で書く部分もカタカナとみなす
// 途中のずれの重さ: 弱くない音が相手に無い時は、すぐ隣と同じ母音のくり返しなら 0.5、違う母音なら 1（い・う も同じ）、ん・っ・伸ばし付きの音は 1.3。向かいに拍（ん・っ・伸ばし）があれば、くり返しは 0.25、違う母音は 0.5。別の母音に替わると 1.4（お↔う と え↔い は 0.7）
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
  // う・い で始まる読みを持つ漢字と、その読みの頭
  const heads = list => { const H = {}; for (const x of list.split(' ')) { const h = x.match(/^[ぁ-ん]+/)[0]; for (const c of x.slice(h.length)) (H[c] = H[c] || []).push(h); } return H; };
  const HEAD = heads('うえ上植飢 うわ上噂 うし牛丑 うしろ後 うしな失 うま馬午旨 うまれ生産 うみ海 うた歌唄詩疑 うち内打討撃 うり売瓜 うる売漆潤麗 うれ売嬉憂熟 うろ鱗洞 うけ受請 うけた承 うで腕 うら裏浦恨占羨 うす薄臼 うき浮 うか浮伺 うめ梅埋 うん運雲温 うさ兎兔 うず渦 うそ嘘 うつ鬱欝写映移器打撃討 うつく美 うった訴 うごか動 うごき動 うごく動 うごめ蠢 うぐ鶯 うなぎ鰻 うなじ項 うなが促 うじ氏 うやま敬 うお魚 うば奪姥 うと疎 うね畝 うちゅ宇');
  const HEADI = heads('いるか海 いびき鼾 いとこ従 いおう硫 いわ岩祝鰯磐巌曰言 いえ家癒言 いお言 いき域息粋行生活憤勢 いく育郁幾行戦軍 いち一壱市苺逸 いっ一逸 いつ一五溢慈偽 いし石礎 いけ池生 いぬ犬戌狗乾 いろ色彩 いと糸愛厭営絃 いも芋妹 いなか田 いたち鼬 いじ弄 いた板痛至傷炒頂悼悪戴 いだ抱懐 いそ急磯忙 いの命祈猪 いか怒錨筏如凧雷 いさ勇潔勲諍諫 いず泉出何 いど挑 いな稲否 いね稲 いば茨薔 いぶ燻息 いま今戒 いや嫌卑癒 いら苛入甍要 いり入 いれ入淹 いる入居要射');
  // 1音で い と読む漢字は、すぐ後の字と言葉を作る時だけ、言葉の頭とみなす（医療・遺産・移植）。得意・行為・福井 のように言葉の終わりに来る い は、アクセントの山が来ることもなく、前の音にくっつく
  const LEAD = {}; for (const x of '意味識見思外図志義向欲地匠気訳固趣想 医療師者学薬科歯局務大院 遺産伝体族物憾品骨構棄書影志言留贈失跡作恨児 異常性動様変議例質端国論色世物形種名文音彩臭教 移動行住転民植籍設送譲 依頼存然拠託 以外前下降来後内上 位置相牌階 委託任嘱 威力嚇圧厳張勢信光風 偉大人業 胃腸か袋癌潰酸壁液薬炎の 衣装服類食料裳 為政 緯度線 維持新管 囲碁炉 違反法和約憲 慰安謝霊労問 井戸上筒 居場酒間心留座残候宿直眠続るたてな 伊勢藤予豆東賀丹吹達那奈万 亥年 椅子 畏怖敬 萎縮'.split(' ')) LEAD[x[0]] = x.slice(1);
  const lead = (x, next, prev) => next && LEAD[x] && LEAD[x].includes(next) && !/得意|特異|芝居/.test(prev + x);
  // 送りがな の い。「祝い酒・迷い子」のような動詞の い は、後ろに言葉が続くと、そこだけ高く言うことがある（いわい＼ざけ）。「若い者・白い花」のような形容詞の い は、いつも前の音にくっつく（わか＼いもの）
  const VERBI = '思言笑買使食追払願合会洗想違逢扱問舞飼酔縫吸嫌戦拾歌這負呪祝占匂遣喰誓狂添迷通狙結救誘雇生向報囲疑習貰奪担恋構争伝沿賄覆伺拭行養商襲奮揃請祓惑慕競弔紛掬贖倣庇償補闘整交失憩患謳掃窺繕唄抗傭老悔酬', VERBNAI = /^(?:向か|計ら|住ま|味わ|賑わ|食ら|喰ら|[行損伴]な)い./, OKU = /[一-龠々][かなはまらわ]?い./;
  const KANJI = '[一-龠々]', HEADS = Object.keys(HEAD).join('');
  // う が次の言葉の頭ではない名前（そうま・とうま・こうち・おうみまち・とうじ）
  const NOT = /相馬|冬馬|当馬|河内|青海町|杜氏/;
  // 漢字 ＋ う。「有難う・早う・向う・候う」などと「追うて・負うた」は本当に伸ばす
  const VERB = new RegExp(`(?![難度早高遅良向候給宣然全辛斯漸無])${KANJI}う(?![てた])`);
  // かなで書いた動詞と、かなで書いた「〜の歌・〜の内・ノウサギ・〜ウイルス」など。数字は う の場所
  const KANA = [[/(?:おも|(?:^|さ)まよ|ただよ|よそお|ととの|うるお|まと|まど|(?:^|に)つど|あらそ|そろ|^さそ|おお)う(?!だい)/g, -1], [/(?:のう[たちえみまそわど]|おうち)(?![ゃゅょん])/g, 1], [/[おこそとのほもよろごぞどぼぽょ]う(?:さぎ|いるす|いすき|いんぐ|えあ|っど)/g, 1], [/[とど]うるふ/g, 1], [/(う[ろとよそご])\1/g, 2]];
  // かなで書いた言葉の頭の い（といえば・といわれる・ただいま・蛇いちご・水いらず・誰もいない・君がいた）
  const IRU = /^[がのはも]い(?:る|て|た(?![いくむ]))/, KANAI = [[/(?:[のも]|(?:^|[^ち])が)いな[いかくけ]/g, 'い'], [/とい[えわ]/g, 1], [/ただいま/g, 2], [/い(?:ちご|らず|じり|じめ|じわる|びき|きれ|わし|のち|とこ|たち|るか|かだ|おう)/g, 0]], KANAII = new RegExp(KANAI.map(x => x[0].source).join('|') + '|[^ぁ-ゖ][がのはも]い[るてた]');
  const top = (y, p, s) => KANAII.test(s) || OKU.test(s) || [...hira(s)].some((c, i) => i && (LEAD[c] || (HEADI[c] && HEADI[c].some(h => y.startsWith(h, p)))));   // 表記 s を読みと並べて、p 番目の い を調べる必要があるか
  // かなで書いた「言う」（という・そういう・いうこと）
  const IU = /(?:(?:と|て|そう|こう|どう|ああ)いう(?!た|ち|さ|え|み|い|ぉ)|^いう(?=$|こと|な|まで|と|か))/g;
  const LOOK = new RegExp(`[うウを${HEADS}]`);
  const NONE = [];
  // 表記と読みを並べて、[「言う」の い の場所, 伸ばさずに読める う の場所] を探す
  // ini なら、代わりに い の場所を [動詞の送りがなか、1字で い と読む漢字, 次の言葉の頭, 形容詞などの送りがな] に分けて返す
  function spots(y, s, ini) {
    const t = hira(s).match(/[ぁ-ゖー]+|[一-龠々]|[^ぁ-ゖー一-龠々\s・、。，．！？!?「」『』（）()〜~…☆★♪]+/g) || [], re = [], tag = [], out = [[], [], []];
    const put = (x, to, only) => { re.push('(' + x + ')'); tag.push({ to, only }); };   // to: 見つけた場所を out のどれに入れるか、only: そう読む時だけの形
    const kan = x => x && /[一-龠々]/.test(x), H = ini ? HEADI : HEAD, one = i => ini && lead(t[i], (t[i + 1] || '')[0], t[i - 1]), iu = i => !ini && kan(t[i]) && '言云謂'.includes(t[i]) && (t[i + 1] || '')[0] === 'う';
    const own = i => one(i) || H[t[i]] || (ini && LEAD[t[i]]), NO = '(?![ゃゅょぁぃぇぉん])';
    for (let i = 0; i < t.length; i++) {
      const x = t[i];
      if (/^[ぁ-ゖー]/.test(x)) {
        const at = {}, k = i && kan(t[i - 1]) ? t[i - 1] : '';
        if (!ini && k && VERB.test(k + x)) at[0] = 1;
        if (ini && k && x[0] === 'い') at[0] = VERBI.includes(k) ? 0 : 2;
        if (ini && k && VERBNAI.test(k + x + (t[i + 1] || ''))) at[1] = 0;
        if (ini && i && IRU.test(x)) at[1] = 1;
        for (const [r, n] of ini ? KANAI : KANA) for (const m of x.matchAll(r)) at[m.index + (n === 'い' ? m[0].indexOf(n) : n < 0 ? m[0].length - 1 : n)] = 1;
        if (!ini) for (const m of x.matchAll(IU)) at[m.index + m[0].length - 2] = 0;
        let p = 0;
        for (const j of Object.keys(at).map(Number).sort((a, b) => a - b)) { if (j > p) put(x.slice(p, j)); put(x[j], at[j]); p = j + 1; }
        if (p < x.length) put(x.slice(p).replace(/[ゕゖ]/g, '.'));
      } else if (iu(i)) put('い', 0);
      else if (one(i) || H[x]) { if (!ini && NOT.test(s)) put('.+?'); else put('.+?', 1, `(?=(?:${(one(i) ? ['い'] : []).concat(H[x] || []).join('|')})${NO})${ini ? 'い' : 'う'}.{0,4}?`); }
      else if (own(i)) put('.+?', 0, 'い' + NO);
      else if (kan(x)) { let n = 1; while (kan(t[i + 1]) && !own(i + 1) && !iu(i + 1)) { n++; i++; } put(`.{${n},}?`); }
      else put('.+?');
    }
    // 印の付いた所ごとに、読みの中の場所を決める。漢字は、そう読む時にぴったり合うときだけ
    tag.forEach(({ to, only }, j) => {
      if (to === undefined) return;
      const hit = new RegExp('^' + re.map((x, n) => n === j && only ? `(${only})` : x).join('') + '$').exec(y);
      if (!hit) return;
      let p = 0;
      for (let n = 1; n <= j; n++) p += hit[n].length;
      if (ini || !to || (p && V[y[p - 1]] === 'o' && !out[1].includes(p) && (y[p - 1] !== 'ょ' || y[p + 1] === 'ん'))) out[to].push(p);   // 情報・地上駅 の ょう は伸ばし（選挙運動 は別）
    });
    if (!ini && s.includes('を')) for (let p = y.indexOf('をう'); p >= 0; p = y.indexOf('をう', p + 1)) if (!out[1].includes(p + 1)) out[1].push(p + 1);
    return out;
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
  // 拍の並び → 母音の文字列。あ〜お を1字ずつ、後ろに付く拍で6通りの字に分ける（SETS）
  //   aiueo: 何も付かない　AIUEO: ん・っ・伸ばし　fghjk: 息だけの音か、くっつく い　67890: 英語で弱い音か、最後の音　12345: 足した音　vwxyz: もとの言葉にもある音（どれも、飛ばした所）
  const SETS = ['aiueo', 'AIUEO', 'fghjk', '67890', '12345', 'vwxyz'];
  const skip = new Uint8Array(256), VOWEL = { a: 0, i: 1, u: 2, e: 3, o: 4 };
  function line(m, d) {
    for (const x of d) skip[x.i] = x.kind & AIRY ? 2 : x.kind & WEAK ? 3 : x.kind & DROPS.moto ? 5 : 4;
    let o = '';
    for (let i = 0, j; i < m.length; i = j) {
      let b = 0;
      for (j = i + 1; j < m.length && (!m[j].v || skip[j]); j++) { const k = m[j].v ? skip[j] : 1; if (k > b) b = k; }
      if (m[i].v && !skip[i]) o += SETS[b][VOWEL[m[i].v]];
    }
    for (const x of d) skip[x.i] = 0;
    return o;
  }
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
  // 種類の番号が、そのまま need のビット（下から25個）になる。その上の2ビットに half・oku の数、さらに上の5ビットに減点の合計（24まで）を入れる
  const KINDS = 'iki half ai oku moto me er end endo す ず つ く ぐ ふ ぷ ぶ む ぬ る ち じ しゅ と ど'.split(' '), DROPS = {}, ALL = (1 << 25) - 1, HALF = 1 << 25, LESS = 2 ** 27;
  KINDS.forEach((k, n) => { DROPS[k] = 1 << n; });
  const AIRY = DROPS.iki | DROPS.half | DROPS.ai | DROPS.oku, WEAK = DROPS.me | DROPS.er | DROPS.end | DROPS.endo, SOME = DROPS.half | DROPS.oku;   // SOME: 「ときどき」消える音
  const drops = strict => strict ? ALL & ~(WEAK | DROPS.moto) : ALL & ~DROPS.endo;   // はじめの設定。「きっちり」の足した音は、向かいに拍がある時だけ（search の beat）
  // 並び順での減点。消えやすい音ほど軽い
  const COST = { iki: 1, half: 2, ai: 3, oku: 4, moto: 6, me: 6, er: 8, end: 6, endo: 6, ち: 6, じ: 6, しゅ: 6, と: 6, ど: 6 }, cost = k => COST[k] || 4;
  // 息だけになる割合（%）。行は 摩擦音・破擦音・閉鎖音、列は 後ろの音が か・た・て・と・ぱ行／ち・つ／さ・す・せ・そ／し／っ の時
  // 『日本語話し言葉コーパス』の数え上げ（前川・菊池 2005）と、国語研の単語ごとの調べ（2026年の報告）から。は行の前と、し・ち の後の し（獅子舞・致死量）では、ほとんど起きない
  const AIR = { し: 0, す: 0, ひ: 0, ふ: 0, しゅ: 0, ち: 1, つ: 1, ちゅ: 1, き: 2, く: 2, ぴ: 2, ぷ: 2, きゅ: 2 };
  const RATE = [[98, 96, 49, 49, 62], [93, 79, 75, 68, 62], [84, 81, 80, 69, 0]], NEXT = {};
  ['かきくけこたてとぱぴぷぺぽ', 'ちつ', 'さすせそ', 'し'].forEach((s, n) => { for (const c of s) NEXT[c] = n; });
  function rate(x, nx, n2) {
    const a = x.v && nx ? AIR[x.k] : undefined;
    if (a === undefined) return 0;
    const q = nx.k === 'っ', c = (q ? n2 : nx) ? NEXT[(q ? n2 : nx).k[0]] : undefined;
    return c === undefined || (c === 3 && 'しち'.includes(x.k[0])) ? 0 : RATE[a][q ? 4 : c];
  }
  // 息だけになる音の場所 → 割合。となりどうしは続けて消えないので、消えやすさの合計がいちばん大きい組を選ぶ（靴下は つ でなく し、歴史的は き でなく し）
  function breath(m) {
    const at = [], r = [], on = {};
    for (let i = 0; i < m.length - 1; i++) { const n = rate(m[i], m[i + 1], m[i + 2]); if (n) { at.push(i); r.push(n); } }
    const step = k => k + 1 < at.length && (at[k + 1] === at[k] + 1 || (at[k + 1] === at[k] + 2 && m[at[k] + 1].k === 'っ')) ? 2 : 1, best = Array(at.length + 2).fill(0);
    for (let k = at.length - 1; k >= 0; k--) best[k] = Math.max(best[k + 1], r[k] + best[k + step(k)]);
    for (let k = 0; k < at.length;) if (r[k] + best[k + step(k)] >= best[k + 1]) { on[at[k]] = r[k]; k += step(k); } else k++;
    return on;
  }
  const INS = new Set('すずつくぐふぷぶむぬる');
  // moto.js の一覧。語の頭の2音を見出しにする
  const MOTO = new Map();
  for (const w of (root.MOTO || '').split(/\s+/).filter(Boolean)) {
    const at = [], a = '^$='.includes(w[0]) ? w[0] : '', y = hira(w.slice(a.length)).replace(/\*/g, (_, i, z) => { at.push(i - at.length); return ''; }), k = y.slice(0, 2);
    if (!MOTO.has(k)) MOTO.set(k, []);
    MOTO.get(k).push({ y, a, at });
  }
  // カタカナの並び（y の st から en まで）で、もとの言葉にもある音の場所
  function origin(y, st, en) {
    const out = [], len = {};
    for (let p = st; p < en - 1; p++) for (const w of MOTO.get(y.slice(p, p + 2)) || []) {
      const n = w.y.length;
      if (p + n > en || (w.a && w.a !== '$' && p > st) || (w.a && w.a !== '^' && p + n < en) || !y.startsWith(w.y, p)) continue;
      for (let i = p; i < p + n; i++) if (!(len[i] >= n)) { len[i] = n; const hit = w.at.includes(i - p), k = out.indexOf(i); if (hit && k < 0) out.push(i); else if (!hit && k >= 0) out.splice(k, 1); }
    }
    return out;
  }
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

  // カタカナの う段 で、足した音か。g は moto.js で見つけた、もとの言葉にもある音の場所
  const FRENCH = /^[んー]$/;
  const plus = (m, i, pos, g) => INS.has(m[i].k) && !g.includes(pos[i]) && (m[i].k !== 'ぬ' || FRENCH.test(m[i - 1].k));   // ヌ は アイヌ・カヌー など、もとからある音がほとんど。カンヌ・セーヌ は足した音
  // チ・ジ が足した音か。e は、その字の次の場所
  const soft = (y, e, pv, id, s) => (id < 50 || ENDCH.test(s.normalize('NFKC'))) && (pv === 'っ' || ((pv === 'ん' || pv === 'ー') && [3, 4, 5].some(l => l <= e && CH.has(y.slice(e - l, e)))));
  // カタカナのウイ（ウイルス、ツイスト、クイズ）は い のほうが強い。スイカ・スイセン は「水」の すい
  const WI = /^すい(?:か|せん|れん|ぎゅう|すい|とう|ちゅう)/;

  // 飛ばせる音の一覧。cost は飛ばしたときの減点、kind は種類
  function marks(m, y, s, mask) {
    const out = [], pos = [], air = breath(m); let p = 0, own = null, ini = null;
    for (const x of m) { pos.push(p); p += x.k.length; }
    const push = (i, ...k) => out.push({ i, cost: k.reduce((a, x) => Math.max(a, cost(x)), 0), kind: k.reduce((a, x) => a | DROPS[x], 0) });
    // カタカナの並びごとに、もとの言葉にもある音を1回だけ調べる
    const orig = id => { own = own || {}; if (!own[id]) { const a = mask.indexOf(id); own[id] = origin(y, a, mask.lastIndexOf(id) + 1); } return own[id]; };
    const firstV = m.findIndex(x => x.v); let lastV = m.length - 1; while (lastV > 0 && !m[lastV].v) lastV--;
    for (let i = firstV + 1; i < lastV; i++) {
      const x = m[i], nx = m[i + 1];
      if (!x.v || (!nx.v && nx.k !== 'ん' && nx.k !== 'っ')) continue;                       // 伸ばす音は飛ばさない
      if (air[i]) { push(i, air[i] > 66 ? 'iki' : 'half'); continue; }
      const id = mask ? mask[pos[i]] : 0, same = j => j >= 0 && j < m.length && mask[pos[j]] === id, pv = m[i - 1].k;
      if (x.k === 'い' && nx.v && 'aou'.includes(m[i - 1].v || '-')) {
        const u = m[i - 1].v, at = pos[i];
        if (id) { if (same(i - 1) && !orig(id).includes(at) && (u !== 'u' || WI.test(y.slice(at - 1)))) push(i, 'ai'); continue; }
        // おい と、すい・つい・るい・ゆい のほかの うい（悔い・趣意）は、漢字1字の読み（会・水・類）ではないので、つながりがゆるい
        const [verb, head, adj] = s && top(y, at, s) ? ini = ini || spots(y, s, true) : [NONE, NONE, NONE];
        if (!head.includes(at)) push(i, verb.includes(at) || (!adj.includes(at) && (u === 'o' || (u === 'u' && !/^[すずつづるゆ]$/.test(pv)))) ? 'oku' : 'ai');
        continue;
      }
      if (!id) continue;
      if (nx.k === 'ん' && (x.k === 'め' ? m[i + 2] && m[i + 2].k === 'と' : id < 100 && INS.has(x.k) && !orig(id).includes(pos[i]))) { push(i, 'me'); continue; }
      if (!nx.v) continue;
      if (id > 100) { if (INS.has(x.k)) push(i, 'moto'); continue; }
      if (INS.has(x.k)) { push(i, plus(m, i, pos, orig(id)) ? x.k : 'moto'); continue; }
      if (!same(i - 1)) continue;
      const n2 = i + 2 < m.length ? m[i + 2].k : '';
      if (x.k === 'しゅ' && pv === 'っ') { push(i, x.k); continue; }
      if ((x.k === 'と' || x.k === 'ど') && added(m, i, pos, y, same)) { push(i, x.k); continue; }
      if ((x.k === 'ち' || x.k === 'じ') && !'あいうえおやゆよ'.includes(nx.k[0]) && soft(y, pos[i] + 1, pv, id, s)) { push(i, x.k); continue; }
      // r・l・n の前で消える弱い母音（バッテリー、ミネラル、ディファレント、カメラ、チョコレート）
      if (!same(i + 1)) continue;
      if ((nx.k === 'り' && n2 === 'ー' && 'てともみばさぼた'.includes(x.k)) || (nx.k === 'ら' && n2 === 'る' && x.k !== 'い' && !(m[i + 3] && m[i + 3].k === 'ん'))
        || ((nx.k === 'れ' || nx.k === 'ら') && n2 === 'ん' && m[i + 3] && 'とす'.includes(m[i + 3].k) && !'ばいかあ'.includes(x.k))
        || (x.k === 'め' && nx.k === 'ら' && pv === 'か') || (x.k === 'こ' && nx.k === 'れ' && n2 === 'ー' && pv === 'ちょ')) push(i, 'er');
    }
    // 言葉の最後にある、足した音（メンソール の ル、カースト の ト）。後ろに何も無い時だけ
    const e = lastV, x = m[e], id = mask ? mask[pos[e]] : 0;
    if (id && id < 100 && e === m.length - 1 && e > firstV + 2 && mask[pos[e - 1]] === id) {
      if (INS.has(x.k) ? plus(m, e, pos, orig(id)) : x.k === 'と' || x.k === 'ど' ? /^[んっーすくぷふる]$/.test(m[e - 1].k) : (x.k === 'ち' || x.k === 'じ') ? soft(y, pos[e] + 1, m[e - 1].k, id, s) : x.k === 'しゅ' && m[e - 1].k === 'っ') push(e, 'とど'.includes(x.k) ? 'endo' : 'end', x.k);
    }
    return out;
  }
  // 飛ばす種類の組 use で、飛ばせる音の場所
  const weak = (m, y, s, use) => marks(m, y, s, s && LOAN.test(s) ? loan(y, s) : null).filter(x => !(x.kind & ~use)).map(x => x.i);

  // その言葉の読み方の候補。y は発音に近い読み、cut は伸ばさずに読める う の場所。0番はそのまま、あとは えい・おう を割ったもの・飛ばせる音を飛ばしたもの（3つまで）。need は、その読み方で飛ばしている音の種類
  function forms(y, s, cut) {
    const ei = eis(y), ways = [NONE];
    if (ei.length) ways.push(ei);
    if (cut.length) for (const w of ways.slice()) ways.push(w.concat(cut));
    const mask = s && LOAN.test(s) ? loan(y, s) : null, out = [], all = ways.map(split => { const m = morae(y, split); return { split, m, w: marks(m, y, s, mask) }; });
    // 同じ母音の並びは、要る種類がより少ないものがまだ無いときだけ足す。need には、half・oku の数も入れる
    const put = (a, d) => {
      const v = line(a.m, d); let need = 0, more = 0;
      for (const x of d) { need |= x.kind; more += x.cost * LESS + (x.kind & SOME ? HALF : 0); }
      if (v.length > 1 && !out.some(x => x.v === v && !(x.need & ALL & ~need))) out.push({ v, d, split: a.split, need: need + more });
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
  const maybe = r => LOAN.test(r.s) || /(?:[しすひふちつきくぴぷ]|[しちき]ゅ)っ?[かきくけこさしすせそたちつてとぱぴぷぺぽ]/.test(r.y) || GLIDE.test(r.y);

  // ---- 比べ方 ----
  const N = new Uint8Array(128), Z = new Uint8Array(128);   // 母音の番号、字の番号（SETS の順に 0〜29）
  SETS.forEach((s, n) => { for (let i = 0; i < 5; i++) { const c = s.charCodeAt(i); N[c] = i; Z[c] = n * 5 + i; } });
  // 相手に無い母音の重さ。すぐ隣と同じ母音のくり返しが減るのは軽く（.5）、違う母音が消えるのは重い（1）。い・う でも、飛ばしてよい弱い音でなければ同じ重さ。ん・っ・伸ばし の付いた音は 1.3
  const lone = (s, i) => { const c = s.charCodeAt(i), v = N[c]; return Z[c] > 4 && Z[c] < 10 ? 1.3 : (i && N[s.charCodeAt(i - 1)] === v) || (i + 1 < s.length && N[s.charCodeAt(i + 1)] === v) ? .5 : 1; };
  // 母音どうしのずれ。カタカナの足した音は、飛ばしても1拍ぶんの長さが残る。向かいに拍（ん・っ・ー など）があれば釣り合い（フィ|ル|タ と い|ん|マン）、何も無ければ .5 ずれる
  // PAIR は「向かいに拍がある時だけ飛ばす」設定の表。もとの言葉にもある音は、どちらの設定でも、向かいに拍がある時しか飛ばさない
  const near = (a, b) => a === b ? 0 : 'uou iei'.includes('aiueo'[a] + 'aiueo'[b]) ? .7 : 1.4;
  const table = only => Float32Array.from({ length: 900 }, (_, n) => { const a = n / 30 | 0, b = n % 30, s = Math.max(a, b) / 5 | 0; return near(a % 5, b % 5) + (Math.min(a, b) > 4 || s < 3 ? 0 : s === 5 || (s === 4 && only) ? 99 : .5); });
  const FREE = table(false), PAIR = table(true);
  const G = Array.from({ length: 65 }, () => new Float32Array(65)), LB = new Float32Array(65), ZB = new Uint8Array(65), beat = z => z > 4 && z < 10;
  function fill(a, b, S) {
    const n = a.length, m = b.length;
    for (let j = 1; j <= m; j++) { ZB[j] = Z[b.charCodeAt(j - 1)]; G[0][j] = G[0][j - 1] + (LB[j] = lone(b, j - 1)); }
    for (let i = 1, p = 9; i <= n; i++) {
      const x = Z[a.charCodeAt(i - 1)], wx = lone(a, i - 1), up = G[i - 1], row = G[i], bx = beat(x);
      row[0] = up[0] + wx;
      for (let j = 1; j <= m; j++) {
        const z = ZB[j]; let v = Math.min(up[j - 1] + S[x * 30 + z], up[j] + wx, row[j - 1] + LB[j]);
        // 相手に無い母音の向かいに、拍（ん・っ・伸ばし）がある時は軽い。同じ母音のくり返しなら .25（花咲か と アンダー）、違う母音なら .5
        if (bx && j > 1 && ZB[j - 1] < 5 && !beat(z)) v = Math.min(v, up[j - 2] + S[x * 30 + ZB[j - 1]] + (z % 5 === ZB[j - 1] ? .25 : .5));
        else if (!bx && i > 1 && p < 5 && beat(z)) v = Math.min(v, G[i - 2][j - 1] + S[p * 30 + z] + (x % 5 === p ? .25 : .5));
        row[j] = v;
      }
      p = x;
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
  // 「きっちり」で許す、途中のずれの合計。母音が5つまでの言葉は1音分に届かない所まで（くり返し1つか、似た母音への入れ替わり1つ）。6つで1音分、そこから母音が1つ増えるごとに半音分ずつ足す
  const allow = y => { const n = morae(y).filter(x => x.v).length; return n < 6 ? .75 : (n - 4) / 2; };

  // リストを少しずつ足せるように、空の db に add していく。idx は、最後の2母音と先頭の母音（125通り）ごとの語の番号。先頭の母音は、どの読み方でも変わらない
  const tail = v => N[v.charCodeAt(v.length - 2)] * 5 + N[v.charCodeAt(v.length - 1)], shelf = v => tail(v) * 5 + N[v.charCodeAt(0)];
  const create = () => ({ rows: [], idx: Array.from({ length: 125 }, () => []), map: new Map(), L: 1 });
  const PLAIN = [0], SIGN = new Map(), sign = n => { let c = SIGN.get(n); if (!c) SIGN.set(n, c = String.fromCharCode(256 + SIGN.size)); return c; };   // need の値ごとの1文字（下の見出し用）
  function add(db, rows) {
    const { idx, map: M } = db, one = new Map(), many = new Map(), needs = new Map();
    for (const r of rows) {
      const i = db.rows.push(r) - 1, old = M.get(r.s);
      if (old === undefined || r.f > db.rows[old].f) M.set(r.s, i);
      if (r.s.length > db.L) db.L = Math.min(24, r.s.length);
      // vs.v: 読み方の候補の母音列。0番がそのまま。vs.need: その読み方で飛ばしている音の種類と減点。vs.b: 長さ。同じものは1つを使い回してメモリを減らす
      const { y, cut } = sound(r.y, r.s), v0 = vowels(y, false), b = size, v = [v0], need = [0]; let vs;
      if (cut.length || maybe(r)) { for (const x of forms(y, r.s, cut)) if (x.v !== v0) { v.push(x.v); need.push(x.need); } }
      else if (EI.test(y)) { const u = vowels(y, true); if (u !== v0) { v.push(u); need.push(0); } }
      if (v.length > 1) {
        let n = '', k = String.fromCharCode(256 + b * 2); for (const x of need) n += sign(x); for (const x of v) k += x + ','; vs = many.get(k += n);
        if (!vs) { if (!needs.has(n)) needs.set(n, need); many.set(k, vs = { v, need: needs.get(n), b }); }
      }
      else { let k = one.get(v0); if (!k) one.set(v0, k = []); vs = k[b * 2]; if (!vs) k[b * 2] = vs = { v, need: PLAIN, b }; }
      r.vs = vs;
      let seen = 0;
      for (const x of v) if (x.length > 1) { const e = tail(x); if (!(seen >> e & 1)) { seen |= 1 << e; idx[shelf(x)].push(i); } }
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
    const o = Object.assign({ strict: true, names: true, places: true, talk: false, rough: false, minKnown: 0, limit: 60, min: 0, max: 99, sort: 'mix' }, opt), off = ALL & ~(o.drops ?? drops(o.strict));   // off: 飛ばさない音の種類
    const y = hira(yomi).replace(/[^ぁ-ゖー]/g, ''), { y: qy, cut } = sound(y, word), qm = morae(qy);
    const qs = forms(qy, word, cut).filter(q => !(q.need & off));
    if (!qs.length) return [];
    const seen = new Map(), endK = y.slice(-2), endC = word.slice(-1), end3 = y.slice(-3), endKanji = /[一-龠々]/.test(endC);
    const len = beats(qy), minR = o.strict ? .75 : .7, limit = (o.gap || (o.strict ? allow(qy) : 40)) + 1e-4, S = o.beat ?? o.strict ? PAIR : FREE; // 長さの比の下限と、ずれの上限
    for (const q of qs) {
      const qv = q.v, n = qv.length, qh = q.need >> 25 & 3, less = q.need >>> 27, T = Math.min(5, n), H = Math.min(3, n), lo = Math.max(2, n * .55, o.min), hi = Math.min(n * 1.7 + 1, o.max);
      for (const i of o.rows || db.idx[shelf(qv)]) {
        const r = db.rows[i], ratio = Math.min(len, r.vs.b) / Math.max(len, r.vs.b);
        if (ratio < minR || r.f < o.minKnown || (!o.names && r.k === 'P') || (!o.places && r.k === 'L') || (!o.talk && r.k === 'I') || (!o.rough && r.k === 'R')) continue;
        const vs = r.vs.v, need = r.vs.need; let ok = false;
        for (let j = 0; j < vs.length; j++) {
          if (need[j] & off) continue;
          const ev = vs[j], m = ev.length;
          if (!eq(ev, 0, qv, 0) || m < lo || m > hi || Math.abs(m - n) > 2 * limit) continue;
          if (!eq(ev, m - 1, qv, n - 1) || !eq(ev, m - 2, qv, n - 2)) continue;
          const gap = fill(qv, ev, S) + .25 * (qh + (need[j] >> 25 & 3));   // half・oku の音は、飛ばしても少しだけずれる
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
          // 100点満点。h=先頭から続けて合った数, t=後ろから続けて合った数。長さが近いほど上に、飛ばした分だけ少し下に
          const base = 40 * (1 - gap / Math.max(n, m)) + 35 * Math.min(t, T) / T + 20 * Math.min(h, H) / H - 30 * (1 - ratio) - (need[j] >>> 27) - less;
          const old = seen.get(r);
          if (!old || base > old.base) seen.set(r, { r, i, q, h, t, gap, base, qv, ev, j, split: NONE, drop: NONE });
        }
      }
    }
    let out = [...seen.values()]; const top = Math.max(1200, o.limit), cut1 = 20 / 3;
    // 知られている言葉を上に。ただし「経営状況」のような普通すぎる語ばかりにならないよう頭打ちにする
    for (const x of out) x.rough = x.base + (o.sort === 'hard' ? 0 : Math.min(4.5, x.r.f) * 2.6 - (x.r.f < 5 ? (x.r.k === 'P' ? 7 : x.r.k === 'L' ? 5 : 0) : 0));
    const best = () => out.sort((a, b) => b.rough - a.rough);
    // この先は手間がかかるので、あとで下げても上位に残りうる言葉だけにする。どの音を飛ばした読み方かも、ここで調べ直す
    if (best().length > top) { const low = out[top - 1].rough - cut1; out = out.filter(x => x.rough >= low); }
    for (const x of out) if (x.j) { const f = heard(x.r).find(f => f.v === x.ev && f.need === x.r.vs.need[x.j]); x.split = f.split; x.drop = f.d.map(d => d.i); }
    // 先頭が1音しか合わない言葉には、先頭の点を付けない（母音2つの言葉は、2つとも合っているので除く）
    for (const x of out) { const H = Math.min(3, x.qv.length); if (x.h < 2 && H > 2 && x.ev.length > 2 && onlyFirst(sounds(qy, x.q.split, x.q.d.map(d => d.i)), sounds(say(x.r.y, x.r.s), x.split, x.drop))) { x.base -= cut1; x.rough -= cut1; } }
    out = best().slice(0, top);
    for (const x of out) { x.score = x.base + 5 * consBonus(qm, say(x.r.y, x.r.s)); x.rank = x.score + x.rough - x.base; }
    if (o.sort === 'known') out.sort((a, b) => b.r.f - a.r.f || b.score - a.score); else out.sort((a, b) => b.rank - a.rank);
    // 同じ読み・同じ表記は1つだけ出す
    const readN = {}, fresh = r => !readN[r.y] && !readN['=' + r.s] && (readN[r.y] = readN['=' + r.s] = 1), first = out.filter(x => fresh(x.r));
    const list = first.slice(0, o.limit); list.total = first.length + [...seen.keys()].filter(fresh).length;   // total: 表示しきれない分も入れた件数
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
      rows.push({ s: p[0], y: p[1] || hira(p[0]), f: +p[2] / 10, k: p[3] || '', w: p[4] === '1', vs: null });   // w: ウィキペディアに記事がありそうな語
    }
    return rows;
  }
  root.Rhyme = { hira, say, sound, morae, vowels, DROPS, drops, weak, forms, beats, allow, create, add, search, read, parseCsv, paired };
})(globalThis);
