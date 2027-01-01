// 韻エンジン: 読み仮名 → 拍の並び → 点数
// 1拍ずつ向かい合わせて比べる。ん・っ・伸ばし（ー と、ああ・いい・うう・ええ・おお・おう）には母音が無いが、1拍ぶんの場所は取る
//   向かいに拍があれば釣り合う（コ|モ|ド|オ|オ|ト|カ|ゲ と ほ|ん|の|ちょ|っ|と|だ|け は、8拍どうしで全部合う）
//   向かいに何も無ければ、ん と っ は、その拍が抜けた分だけずれる（簡単に回答 は9拍なので、6拍の かかり太鼓 とは「全部一致」にならない）。っ は半拍とみなして、ん の半分
//   ただし、余るのが1つだけなら、耳ではほとんど気にならない（伊能忠敬 と 日本の漫画家）。だから、最初の1つは半分の重さにして、2つ目からは元の重さで数える
//   伸ばしは、言い方で長くも短くもなるので、向かいに何も無くてもずれない（東京タワー は「とーきょーたわー」でも「ときょたわ」でもよい）
// えい は「えー」と「え・い」の両方で試す
// 「思う」の う（動詞の終わり）は、お の後でも、伸ばしと う の両方で試す。「言う」は「ゆう」と読み、この う も両方で試す
// 次の言葉の頭の あいうえお（重ね|印刷、足の|裏、腕が|上がる）は、伸ばしにせず、いつも1つの音として数える（kireme）
// 飛ばせる音は、消えるわけの違いで分ける（KINDS）。どれを飛ばすかは、ページの「飛ばす音を選ぶ」で「きっちり」と「ゆるめ」のそれぞれに決められる。先頭の拍は飛ばさない
//   iki・half: 息だけになる「い段・う段」（無声化）。前後の子音の組み合わせごとの、実際に声が消える割合（RATE）で分ける。iki は7割より多い所、half は4〜7割の所で、half は少しずれる（0.25）と数える
//   ai・oku: あい・おい・うい の い のうち、前の音にくっつくもの。アクセントの一覧で、その い に山が来る割合を数えて、3つに分けた
//     ai（いつもくっつく。山が来るのは約1%）: 会（かい）・水（すい）のような漢字の読みの い と、若い者・青い鳥 のような形容詞の い
//     oku（ときどき離れる。約3割）: 祝い酒・迷い子 のような動詞の送りがな、恋人・鎧戸 のような おい、趣意書・特異点 のように1字で い と読む漢字。half と同じく、少しずれる（0.25）と数える
//     残す（約6割）: 桃色・遺産 のように、そこから次の言葉が始まる い
//   す〜ど: カタカナで足した音。英語には無い母音で、英語っぽく言えば消える。消えても1拍ぶんの長さは残るので、相手の同じ場所に ん・っ・ー などの拍がある時に釣り合う（フィ[ル]タ と い[ん]マン）
//   moto: カタカナの う段 で、もとの言葉にもある音（アンダルシア の ル、ヒグマ の グ）。moto.js の一覧で見分ける。相手の同じ場所に拍がある時だけ飛ばす
//   mae: 最後の母音のすぐ前にある い・う（みそづけ の づ、パエリア の リ）。片方の言葉でだけ飛ばす
//     後に言う言葉で軽い音が1つ増えるのは気にならない（関西予選 → ザマア味噌付け）。先に言った音が後の言葉で消えるのは、拍がそろっていれば気にならない（ザマア味噌付け → 花いちもんめ）が、
//     拍が減る時（→ ささやき声）と、代わりに最後に ん・っ・伸ばし が余る時（→ 関西本線）は合わない
//     だから、合う順番も一緒に返す。ord は 1: 出てきた言葉を後に言う時だけ合う（後）、-1: 出てきた言葉を先に言う時だけ合う（先）、0: どちらの順でも合う
//     相手の同じ場所に拍があれば 0.5、無ければ 0.75 ずれると数える。最後の2つの母音の間の拍が、相手より2つ以上多い言葉（映画館内 に対する 生活番組）は出さない
//   me・er: 英語では弱い母音。ン の前（メント の メ、シーズン の ズ）と、〜リー・〜ラル などの前の母音
//   end・endo: 言葉の最後にある、足した音。end は う・い（メンソール の ル）、endo は ト・ド（カースト の ト）。ラップの行の終わりで余る音は い・う がほとんどで、あ・え・お は見つからないという調べ（Kawahara 2007）から、endo は、はじめは飛ばさない
//   owari: 言葉の最後にある、息だけになる う・い（この人です の す、不可欠 の つ、攻撃 の き）。う段は す・つ・く・ふ・ぷ だけで、最後まで声が出る ず・ぐ・ぶ・る・む・ぬ は残す（負け知らず・負ける）。い段は、音読みの き・ち だけで、もとは子音で終わる音に い を足したもの（ババ抜き・山口 は残す）
//     ラップの韻など321語で、最後の音を消すと合う言葉は、足した音 36語中8、音読みの き・く・ち・つ 27語中5、動詞・です の う段 31語中5 と、どれも5語に1語ほど。ほかの音は 227語中6 で、まぐれと変わらない。動詞の る・む も入っているが、はっきり聞こえて合わないと感じるので残す（神が負ける と 始まらねえ）
//     いつも弱いわけではないので、mae と同じ重さ（相手の同じ場所に拍があれば 0.5、無ければ 0.75）でずれると数えて、消さずに合う言葉を上にする。はじめは飛ばさない（ページの「最後を弱く」で使う）
// はじめの設定は、「きっちり」が iki・half・ai・oku と、足した音（相手の同じ場所に拍がある時だけ）。「ゆるめ」は endo・owari のほか全部。英字で書く部分もカタカナとみなす
// 途中のずれの重さ（1 = 母音1つ分。表は W）
//   向かいに何も無い拍: 母音 1（すぐ隣と同じ母音のくり返しなら 0.5。ん・っ の付いた音は、くり返しでも 1）、ん 0.5（最初の1つは 0.25）、っ 0.25（最初の1つは 0.125）、伸ばし 0、飛ばした音 0.25〜0.5
//     ん ＞ っ ＞ 伸ばし の順は、商標の「似ている・似ていない」の審決を数えた調べとも合う（パテント 2012年9月号。1拍足した時に別の名前とされた割合は、ん 37%、っ 30%、伸ばし 23%）
//   母音の向かいに ん・っ・伸ばし: すぐ前と同じ母音なら 0、違う母音なら ん・っ 0.25、伸ばし 0.5（さい を さー にはしない）
//   母音の向かいに別の母音: 1.5（お↔う と え↔い は 0.75）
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
  // ---- 言葉の切れ目 ----
  // 前の音から伸びて見える あいうえお でも、次の言葉の頭なら、伸ばす音ではなく1つの音として数える（重ね|印刷、足の|裏、腕が|上がる、第|一）
  // TOP2 は、漢字の読みの頭の2音（う・い は上の HEAD・HEADI も使う）。STEM は、そのうち送りがなが続く時だけの読み（移す は うつ、移動 は い）
  // TOP1 は、送りがなが続く時だけの1音の読み（上がる・合う）。すぐ漢字が続く1音の読みは、い は LEAD の言葉、ほかは ALONE と PAIR1
  const TOP2 = heads('いん印員院因引飲隠陰音淫韻咽姻胤允寅蔭隕 いつ乙 いで出 いち市 いぬ狗 いなり稲 いも藷 うえ飢 うむ産 うみ産 あい愛藍相哀間挨曖合会藹 あお青蒼碧葵仰 あか赤朱紅垢明茜緋 あき秋明昭章彰晃顕晶暁朗亮陽彬聡啓旭商飽厭空 あく悪握 あけ明朱暁曙緋 あげ上揚挙 あご顎 あさ朝麻浅字 あざ薊字痣欺鮮 あし足葦脚芦 あじ味鯵鰺 あす明飛 あず小梓東預 あせ汗焦 あそ遊阿 あた辺値価頭与温暖熱当中新 あだ仇徒 あつ熱厚暑圧敦篤淳集扱温渥惇 あっ圧悪 あと跡後痕 あな穴孔窟 あに兄 あね姉 あば暴荒 あぶ油脂虻危炙焙浴 あま天甘尼雨余海 あみ網編 あめ雨飴 あや彩綾文絢怪礼斐綺操危殺謝誤 あゆ鮎歩 あら荒新粗嵐洗争改表現霰著 あり有蟻在 ある歩主有 あわ合粟泡淡慌哀併 あん安案暗餡庵杏行按鮟晏 えい映英営永鋭栄影泳衛詠 えき駅液益易役疫 えだ枝 えび海蝦 えみ笑 えら選偉 えり襟衿 えん円園縁演煙炎塩延遠援宴艶厭淵怨 えが描 えつ越悦閲謁 えっ越悦 おい老甥笈 おう王応央黄欧往皇横桜押殴翁奥凹鴎鷗鶯鸚旺謳扇 おお大太多覆被仰狼 おか岡丘犯冒侵陸 おき沖置起興隠 おく奥送贈遅億憶屋臆後 おけ桶 おこ怒行興起怠 おさ長納収治修押抑幼 おし押教惜 おそ恐襲遅 おち落 おっ夫追乙 おと音男弟落乙貶脅劣訪衰陥囮 おど踊躍脅驚 おな同 おに鬼 おの斧己各 おび帯脅 おぼ覚溺朧 おみ臣 おも思重面想主表趣 おや親 およ泳及 おり折檻織降居澱 おれ俺 おろ愚下卸颪 おわ終尾 おん音温恩御隠穏苑怨遠女');
  for (const H of [HEAD, HEADI]) for (const c in H) TOP2[c] = (TOP2[c] || []).concat(H[c]);
  const STEM = heads('うつ写映移打撃討器 うた疑 うと疎 うな促 うば奪 うや敬 うし失後 うら占恨羨 うれ嬉憂熟 うる潤麗熟 うか浮伺 うご動 いと営厭愛 いか怒 いの祈 いそ急忙 いた痛至傷炒悼戴頂 いだ抱懐 いど挑 いま戒 いや卑癒 いら苛 いわ祝曰言 いえ癒言 いお言 いき行憤 いく行 いぶ燻 いじ弄 おく送贈遅憶後 おこ怒行興起怠 おさ納収治修抑幼 おし教惜 おそ恐襲遅 おと落貶脅劣訪衰陥 おど脅驚 おぼ覚溺 おも想表趣 およ泳及 おろ愚下 おわ終 おび脅 あか明 あき空飽商厭 あく飽 あた与温暖中 あつ集扱 あば暴荒 あぶ危炙焙浴 あま余 あや危操殺謝誤怪 あら争改表現洗 ある歩 あわ合慌哀併 えら選偉 えが描');
  const TOP1 = { あ: '上合当明揚荒開空編飽逢会挙遭浴褪亜阿有', い: '入行居生言出逝射要煎鋳凍医意異位委移遺依衣威椅偉胃慰違囲井以癒活', う: '受売打埋浮得撃植請討憂失倦享宇右羽雨鵜卯有', え: '得絵江会恵柄餌', お: '落起終追押置折負帯惜降老織推怖堕生下逐圧捺措尾緒小男雄夫御汚' };
  const ALONE = { あ: '亜阿', い: '', う: '宇羽雨鵜卯', え: '絵江恵会', お: '小尾緒汚於' }, PAIR1 = { 右: '翼折岸脳腕派往', 有: '無象珠頂' };
  // LEAD の2字目の漢字の、読みの頭（医療 の り、意識 の し）
  const SECOND = {}; for (const x of 'み味民 し識思志匠趣師者歯書失質色種臭植信心縮嘱食装裳新謝 け見形敬憲 が外学癌賀 と図東藤 ぎ義議業 こ向固骨構恨国行降光 よ欲様予 じ地児常住譲上持人 き気棄局教拠 や訳薬約 そ想送存相候 り療留力料 か科憾嚇潰下階管 む務 だ大達 い院 さ産作彩酸 で伝 た体端託丹 ぞ族贈存 ぶ物文袋吹 ひ品 え影液炎 ご言後碁心 せ跡性世籍設勢政線 ど動度年戸 へ変壁 れ例霊 ろ論炉労 め名 お音 て転 ら頼来 ぜ然前 な内直那奈 ち置腸 は牌張反 に任 あ圧安 げ厳 ふ風服怖 る類 ほ法 わ和 も問 づ筒 ば場 ざ酒座 ま間万 の残 ね眠 す子 ず豆'.split(' ')) for (const c of x.slice(1)) SECOND[c] = (SECOND[c] || '') + x[0];
  // 切れ目に見えても、漢字の読みの途中の所。前の漢字の読みが続いている（走馬灯・青梅）か、その漢字のほかの読み（運動後 の どう、検討中 の とう、先生 の せい。値は、すぐ前のかな）
  const INNER = { 動: 'ど', 洞: 'ど', 討: 'と', 生: 'せ', 勢: 'せ', 命: 'め', 営: 'え', 牛: 'ゅ', 右: 'ゆ', 有: 'ゆ' }, NOTOP = /[相冬当走壮闘]馬|河内|[青淡]海|青梅|[杜東藤]氏/;
  // かなとカタカナで書いた切れ目（気がある・夢いっぱい、レア|アイテム・ライト|オン）。バレエ・リュウ・ヒイラギ のような伸ばしと分けるため、後ろの言葉の頭で選ぶ
  const KIRE = [
    /[がはわなかやらさだ]あ(?=る|っ[たて]|り|れ|げ|なた|た[りま]|と|の|いつ|らわ)/g, /[^ぁ-ゖー]にい(?=る|く|け|こ[うえ]|た(?!か)|て|っ[たて]|い)/g, /.い(?=っぱい|たずら|ちご|じめ|じわる|ろいろ|ろんな)/g,
    /のお(?=.)|をお|もお(?=.)|とお(?=[もじんねばに]|やじ|さけ|っぱい)/g, /のう(?=[たちえみまそわど](?![ゃゅょん]))|[うくすつぬふむるぐずぶぷおこそとのほもよろごぞどぼぽょ]う(?=さぎ|どん|らら|いるす|いすき|いんぐ|えあ|っど)|[とど]う(?=るふ)/g,
    // かなで書いた言葉: くり返し（うろうろ、イケイケ）、漢字の後の あ・お（穴あけ、田中あい。婆あ・思おう・愛おしい は別）、いただく、海へいく
    /(?:^|[^ぁ-ゖー]|[のとがをにでも])([あいうえお])(?!\1)([ぁ-ゖ])(?=\1\2)./g, /(?![婆母嬶])[一-龠々]あ(?!あ)(?=[ぁ-ゖ一-龠])|(?!愛)[一-龠々]お(?![うお])(?=[ぁ-ゖ一-龠])|[てで一-龠々]い(?=ただ[いくきけこ])|[一-龠々]い(?=じ[りる]|ずみ)|[躁抗抑憂]う(?=つ)|色う(?=つり)|[一-龠々こくちら]へい(?=った|って|く|きた|こう)/g,
    // ひとつの言葉としてかなで書くもの（ためいき、やきいも、にじいろ、サンショウウオ）
    /(?:ため)い(?=き)|(?:やき|べに|えび|むし)い(?=も)|(?:にじ|はい|ゆめ|とき|とび|あめ)い(?=ろ)|(?:せ|け|だ)いい(?=ち)|とりい(?=そぎ)|(?:ちょう|っぽう|だんご|かぶと|ぞう)う(?=お)|(?:おお|ふくろ)う(?=なぎ)|おおう(?=ち)|せとう(?=ち)|(?:わた|にわか|みずな)あ(?=め)|すなあ(?=そび)|(?:ごま|なたねあ)あ(?=ぶら)|(?:くろ|しろ)お(?=び)|(?:やま|うみ|すな)あ(?=らし)|しまあ(?=じ)/g,
    /[カサタナハマヤラワガザダバパャァ]ア(?=ップ|クセ|クシ|ジア|ース|イ[テドスコロ]|プリ|ドバ|ニメ|ルプ|ルミ|ルカ|ルバ|ート|ーテ|ーム|ーバ|ール|ーキ|ラ[モブビー]|メリ|カデ|リー|ンド|ンチ|ンテ|ンサ|ンダ|フ[リタ]|ウト|レ[ンル]|ナ[ログリ]|クア|クト|スリ|ジサ|ザラ|ワー)|アア(?=ップ|クセ|クシ|ジア|ース|イ[テドスコロ]|プリ|ドバ|ニメ|ルプ|ルミ|ート|ラモ|メリ|カデ|リー|ンド|ンチ|フリ|ウト|レン)/g,
    /[イキシチニヒミリギジヂビピィ]イ(?=ン[ァ-ヺ]|ベン|メー|ラス|ルカ|オン|ース|ーグ|スト|ズム|エ[ロス]|レ[ブギ]|チゴ|タリ|ギリ|ヤー|ヤホ|ケメ|ニ[シン]|ェイ|スラ|スタ|ソギ|ノシ)/g,
    /[ウクスツヌフムユルグズヅブプゥュヴオコソトノホモヨロゴゾドボポォョ]ウ(?=ッ[ドズ]|エス|エブ|エア|エ[ーディ]|イルス|イング|イン[ドナガザクターズ]|イスキ|イーク|イーン|ルト|ーマ|ーロ|サギ|クレ|クライ)|[クスツムルグズトドコノロ]ウ(?=ルフ)/g,
    /[エケセテネヘメレゲゼデベペェ]エ(?=ン[タジドト]|アロ|ク[スセ]|キス|キ[スゾ]|スト|リア|ージェ|ー[スルデ]|レ[クガメ]|フェ|ディ|イリ|ネル|スプ|ッ[グセ]|ピソ|ビ)/g,
    /[コソトノホモヨロゴゾドボポォョ]オ(?=ー|フ|キシ|イル|レン|ン|プ|ペ|ブ|デッ|ニオ|リ[エジン]|ク[トタ]|アシ|ス[カマロ])|[ァ-ヺ]オオ(?=ン|ー|フ|プ)/g];
  const FLAT = 8, HIRA = /[ぁ-ゖ]/, KATA2 = /[ァ-ヶー]/, SIGNS = /[^ぁ-ゖァ-ヶー一-龠々a-zA-Zａ-ｚＡ-Ｚ0-9０-９]/;
  // 文字ごとに、頭に来うる音（1: あ 2: い 4: う 8: え 16: お）。どれにも当たらない言葉を早く外すため
  const TOPV = new Uint8Array(65536), BITS = { あ: 1, い: 2, う: 4, え: 8, お: 16 };
  for (const c in TOP2) for (const h of TOP2[c]) TOPV[c.charCodeAt(0)] |= BITS[h[0]];
  for (const v in TOP1) for (const c of TOP1[v] + ALONE[v]) TOPV[c.charCodeAt(0)] |= BITS[v];
  for (const c in LEAD) TOPV[c.charCodeAt(0)] |= 2;
  [...'あいうえおアイウエオ'].forEach((c, n) => { TOPV[c.charCodeAt(0)] = 1 << n % 5; }); TOPV['々'.charCodeAt(0)] = 31;
  // 表記の a 番目から b の前までが、読みの一部分 z になりうるか。かなはそのまま、漢字は1字に1〜4音で、合わせて1字2音ぶん＋2音まで。英字や & は6音まで
  const FIXED = { は: '[はわ]', へ: '[へえ]', を: '[をお]', ゖ: '[がかこけ]', ゕ: '[がかこ]', づ: '[づず]', ぢ: '[ぢじ]' };
  function covers(t, a, b, z) {
    let re = '^', max = 2;
    for (let i = a; i < b; i++) { const x = t[i]; if (/[ぁ-ゖー]/.test(x)) { re += FIXED[x] || x; max++; } else if (/[一-龠々]/.test(x)) { re += '.{1,4}'; max += 2; } else if (!/[・\s]/.test(x)) { re += '.{0,6}'; max += 4; } }
    return z.length <= max && new RegExp(re + '$').test(z);
  }
  // 切れ目の後ろの音の場所。最後の1音は、伸ばしと聞き分けられないので入れない（広尾・地位）
  function kireme(y, s) {
    let a = 0, b = 0;
    for (let p = y.length - 2; p > 0; p--) { const n = 'あいうえお'.indexOf(y[p]); if (n >= 0 && drawl(V[y[p - 1]], y[p])) a |= 1 << n; }
    if (!a || !s) return NONE;
    for (let i = s.length - 1; i > 0; i--) b |= TOPV[s.charCodeAt(i)];
    if (!(a & b)) return NONE;
    const t = hira(s), o = [], kana = x => x && HIRA.test(x);
    const put = (p, key, prev) => { if (p > 0 && p < y.length - 1 && drawl(V[y[p - 1]], key[0]) && (!prev || prev === y[p - 1]) && !o.includes(p)) o.push(p); };
    // i 番目の漢字を key と読む場所。いくつもある時は、漢字1字を2音とみた場所に近いほう
    const kanji = (i, key, prev) => {
      let at = -1, far = 99, want = 0, any = false;
      for (let p = y.indexOf(key, 1); p > 0; p = y.indexOf(key, p + 1)) any = any || (p < y.length - 1 && drawl(V[y[p - 1]], key[0]));
      if (!any) return;
      for (let k = 0; k < i; k++) want += t[k] >= '一' || t[k] === '々' ? 2 : /[ぁ-ゖー]/.test(t[k]) ? 1 : 0;
      for (let p = y.indexOf(key, 1); p > 0; p = y.indexOf(key, p + 1)) if (Math.abs(p - want) < far && (!prev || prev === y[p - 1]) && covers(t, 0, i, y.slice(0, p)) && covers(t, i, t.length, y.slice(p))) { at = p; far = Math.abs(p - want); }
      const x = y[at - 1];
      if (at < 0 || (!prev && ((INNER[t[i]] || '').includes(x) || (key[0] === 'う' && 'ょゅ'.includes(x) && y[at + 1] !== 'ん'))) || (key.length < 2 && y[at + 1] === key)) return;   // ょう・ゅう は伸ばし（地上駅。飲酒運転 は別）。再生医療 の せい の い は、生 の読み
      put(at, key, prev);
    };
    for (let i = 1; i < t.length; i++) {
      const c = t[i] === '々' ? t[i - 1] : t[i], n = t[i + 1] || '', bit = TOPV[c.charCodeAt(0)] & a;
      if (c < '一' || !bit || NOTOP.test(t[i - 1] + c)) continue;
      const prev = kana(t[i - 1]) ? 'ゖゕ'.includes(t[i - 1]) ? 'が' : t[i - 1] : '', okuri = kana(n);
      for (const h of TOP2[c] || NONE) if (BITS[h[0]] & a && (okuri || !(STEM[c] || NONE).includes(h))) kanji(i, h, prev);
      for (const v in TOP1) if (BITS[v] & a) {
        if (okuri) { if (TOP1[v].includes(c)) kanji(i, v + n, prev); }
        else if (n && v === 'い') { if (LEAD[c] && LEAD[c].includes(n)) for (const k of SECOND[n] || '') kanji(i, v + k, prev); else if (c === '委' && n === '員') kanji(i, 'いいん', prev); }
        else if (n && (ALONE[v].includes(c) || (v === 'う' && PAIR1[c] && PAIR1[c].includes(n)))) kanji(i, v, prev);
      }
    }
    // かなで書いた所は、読みにそのまま出る
    const spell = i => { const key = kana(t[i + 1]) || t[i + 1] === 'ー' ? t.slice(i, i + 2) : t[i], prev = kana(t[i - 1]) ? t[i - 1] : ''; for (let p = y.indexOf(key, 1); p > 0; p = y.indexOf(key, p + 1)) if (prev || (covers(t, 0, i, y.slice(0, p)) && covers(t, i, t.length, y.slice(p)))) put(p, key, prev); };
    for (let i = 1; i < s.length - 1; i++) if ('あいうえお'.includes(t[i]) && (SIGNS.test(s[i - 1]) || (s[i] !== t[i] && !KATA2.test(s[i - 1])))) spell(i);   // ・ や空白の後と、漢字・ひらがなの後のカタカナ
    KIRE.forEach((r, k) => { for (const m of (k < FLAT ? t : s).matchAll(r)) spell(m.index + m[0].length - 1); });
    return o.length ? o.sort((p, q) => p - q) : NONE;
  }

  // 発音に近い読み（言う → ゆう。長さは変わらない）、伸ばさずにも読める う の場所、いつも伸ばさない所（言葉の切れ目）
  function sound(y, s) {
    let cut = NONE;
    if (s && (y.includes('いう') || OU.test(y)) && LOOK.test(s)) {
      const [iu, u] = spots(y, s); cut = u;
      if (iu.length) { y = [...y].map((c, i) => iu.includes(i) ? 'ゆ' : c).join(''); for (const i of iu) cut.push(i + 1); }
    }
    const kire = kireme(y, s);
    if (cut.length) cut = cut.filter(i => !kire.includes(i)).sort((a, b) => a - b);
    return { y, cut, kire };
  }
  const say = (y, s) => sound(y, s).y, haku = (y, s) => { const { y: z, kire } = sound(y, s); return morae(z, kire); };   // haku: 言葉の拍の並び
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
  // 拍の並び → 文字列。1拍を1字にする。aiueo は母音のある拍。ほかは母音の無い拍で、「種類 × すぐ前の母音」で字を分ける（SETS）
  //   AIUEO: ん　12345: っ　67890: 伸ばし　fghjk: 息だけの音　lmnpq: くっつく い　rstvw: 英語で弱い音か、最後の音　FGHJK: 足した音　LMNPQ: もとの言葉にもある音（fghjk から後は、飛ばした所）
  const SETS = ['aiueo', 'AIUEO', '12345', '67890', 'fghjk', 'lmnpq', 'rstvw', 'FGHJK', 'LMNPQ'];
  const skip = new Uint8Array(256), VOWEL = { a: 0, i: 1, u: 2, e: 3, o: 4 };
  function line(m, d) {
    for (const x of d) skip[x.i] = x.kind & (DROPS.ai | DROPS.oku) ? 5 : x.kind & AIRY ? 4 : x.kind & WEAK ? 6 : x.kind & DROPS.moto ? 8 : 7;
    let o = '', p = 0;
    for (let i = 0; i < m.length; i++) {
      const x = m[i];
      if (x.v && !skip[i]) o += SETS[0][p = VOWEL[x.v]]; else o += SETS[x.v ? skip[i] : x.k === 'ん' ? 1 : x.k === 'っ' ? 2 : 3][p];
    }
    for (const x of d) skip[x.i] = 0;
    return o;
  }
  // 速い版: 飛ばす音の無い言葉の、拍の文字列だけ。長さ（beats）も一緒に数えて size に残す
  let size = 0;
  // かなの文字番号 → 1〜5 = あ〜お段、+8 = 小さい字、+16 = う、+32 = い・あ・え・お（伸ばしになりうる字）、64 = ん、65 = っ、66 = ー
  const KIND = new Uint8Array(192), LOW = ['', 'a', 'i', 'u', 'e', 'o'], at = c => c.charCodeAt(0) - 0x3040;
  LOW.forEach((v, n) => { if (v) for (const c of ROW[v]) KIND[at(c)] = n + (SMALL.includes(c) ? 8 : c === 'う' ? 16 : 'あいえお'.includes(c) ? 32 : 0); });
  KIND[at('ん')] = 64; KIND[at('っ')] = 65; KIND[at('ー')] = 66;
  function vowels(y, split) {
    let o = '', p = 0, g = 1;                 // p: いまの拍の母音（まだ o に足していない）、g: 最後に足した母音
    size = 0;
    for (let i = 0; i < y.length; i++) {
      const k = KIND[y.charCodeAt(i) - 0x3040], v = k & 7;
      if (k > 63) { if (p) o += LOW[g = p]; p = 0; o += SETS[k - 63][g - 1]; size += .5; continue; }
      if (!v) continue;
      if (k & 16 && i + 1 < y.length) { const z = KIND[y.charCodeAt(i + 1) - 0x3040], q = z & 7; if (z & 8 && q !== 3 && WA.includes(y[i + 1])) { if (p) o += LOW[g = p]; p = q; size++; i++; continue; } }
      if (p) {
        if (k & 8) { p = v; continue; }
        // 伸ばし: ああ・いい・うう・ええ・おお・おう、分けないときの えい
        if ((k & 48) && (v === p || (v === 3 && p === 5) || (v === 2 && p === 4 && !split))) { o += LOW[g = p]; p = 0; o += SETS[3][g - 1]; size += .5; continue; }
      }
      if (p) o += LOW[g = p]; p = v; size++;
    }
    return o + LOW[p];
  }

  // ---- 飛ばせる音 ----
  // 種類の番号が、そのまま need のビット（下から27個）になる。その上の3ビットに、少しずれると数える音の数を入れる（half・oku は1、mae・owari は2。1つ 0.25）
  const KINDS = 'iki half ai oku mae moto me er end endo owari す ず つ く ぐ ふ ぷ ぶ む ぬ る ち じ しゅ と ど'.split(' '), DROPS = {}, TOP = KINDS.length, ALL = (1 << TOP) - 1, HALF = 1 << TOP;
  KINDS.forEach((k, n) => { DROPS[k] = 1 << n; });
  const AIRY = DROPS.iki | DROPS.half | DROPS.ai | DROPS.oku | DROPS.mae | DROPS.owari, WEAK = DROPS.me | DROPS.er | DROPS.end | DROPS.endo, SOME = DROPS.half | DROPS.oku;   // SOME: 「ときどき」消える音
  const drops = strict => ALL & ~(DROPS.endo | DROPS.owari | (strict ? WEAK | DROPS.moto : 0));   // はじめの設定。「きっちり」の足した音は、向かいに拍がある時だけ（search の beat）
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
  // 音読みの最後の き・ち（2音の読みと、その漢字）。息（いき）・関（せき）・蜂（はち）のような訓読みは入れない
  const ONKI = {};
  for (const x of 'てき的敵滴適笛擲摘擢狄荻迪 えき駅液益易役疫繹腋奕 せき石析席跡積籍績責蹟戚赤夕斥隻惜晰汐昔碩蹠磧皙寂脊 しき式識織色拭 げき撃劇激隙戟檄 いき域閾 れき歴暦礫靂瀝轢 へき壁癖璧碧僻 りき力 じき食直 べき冪 でき溺滌 いち一壱 にち日 しち七質 じち質 きち吉 はち八鉢 ばち八鉢罰撥 らち埒'.split(' ')) ONKI[x.slice(0, 2)] = x.slice(2);
  const YOWA = new Set('すつくふぷ');   // 足した音ではない時に、言葉の最後で弱くなる う段。息だけになる音だけ
  const light = (y, s) => YOWA.has(y.slice(-1)) || (!!s && (ONKI[y.slice(-2)] || '').includes(s.slice(-1)));   // 最後の音が弱い言葉か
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

  // 飛ばせる音の一覧。kind は種類
  function marks(m, y, s, mask) {
    const out = [], pos = [], air = breath(m); let p = 0, own = null, ini = null;
    for (const x of m) { pos.push(p); p += x.k.length; }
    const push = (i, ...k) => out.push({ i, kind: k.reduce((a, x) => a | DROPS[x], 0) });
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
    // 最後の母音のすぐ前にある い・う
    const u = lastV - 1; if (u > firstV && (m[u].v === 'i' || m[u].v === 'u') && !out.some(o => o.i === u)) push(u, 'mae');
    // 言葉の最後にある、足した音（メンソール の ル、カースト の ト）。後ろに何も無い時だけ
    const e = lastV, x = m[e], id = mask ? mask[pos[e]] : 0;
    if (e < m.length - 1 || e < firstV + 3) return out;
    if (id && id < 100 && mask[pos[e - 1]] === id) {
      if (INS.has(x.k) ? plus(m, e, pos, orig(id)) : x.k === 'と' || x.k === 'ど' ? /^[んっーすくぷふる]$/.test(m[e - 1].k) : (x.k === 'ち' || x.k === 'じ') ? soft(y, pos[e] + 1, m[e - 1].k, id, s) : x.k === 'しゅ' && m[e - 1].k === 'っ') push(e, 'とど'.includes(x.k) ? 'endo' : 'end', x.k);
    }
    // 足した音ではない、最後の弱い う・い（この人です の す、攻撃 の き）
    if (light(y, s) && !out.some(o => o.i === e)) push(e, 'owari');
    return out;
  }
  // 飛ばす種類の組 use で、飛ばせる音の場所
  const weak = (m, y, s, use) => marks(m, y, s, s && LOAN.test(s) ? loan(y, s) : null).filter(x => !(x.kind & ~use)).map(x => x.i);

  // その言葉の読み方の候補。y は発音に近い読み、cut は伸ばさずに読める う の場所。0番はそのまま、あとは えい・おう を割ったもの・飛ばせる音を飛ばしたもの（3つまで）。need は、その読み方で飛ばしている音の種類
  function forms(y, s, cut, kire = NONE) {
    const ei = eis(y).filter(i => !kire.includes(i)), ways = [kire];
    if (ei.length) ways.push(kire.concat(ei));
    if (cut.length) for (const w of ways.slice()) ways.push(w.concat(cut));
    const mask = s && LOAN.test(s) ? loan(y, s) : null, out = [], all = ways.map(split => { const m = morae(y, split); return { split, m, w: marks(m, y, s, mask) }; });
    // 同じ拍の並びは、要る種類がより少ないものがまだ無いときだけ足す。need には、少しずれると数える音の数も入れる
    const try1 = (a, d) => {
      let need = 0, more = 0; const e = a.m.length - 1;
      for (const x of d) { need |= x.kind; more += x.kind & SOME ? HALF : x.kind & (DROPS.mae | DROPS.owari) ? 2 * HALF : 0; }
      if (need & DROPS.owari && d.some(x => x.i === e - 1 || (x.i === e - 2 && !a.m[e - 1].v))) return;   // となりの音と続けては消えない
      if (need & DROPS.mae && need & (DROPS.end | DROPS.endo | DROPS.owari)) return;   // 最後の音も飛ばすと、mae は「最後の母音のすぐ前」ではなくなる
      const v = line(a.m, d);
      if (put(EE, v).m > 1 && !out.some(x => x.v === v && !(x.need & ALL & ~need))) out.push({ v, d, split: a.split, need: need + more });
    };
    for (const a of all) go(a, a.w);
    function go(a, w) {
      const few = w.filter(x => !(x.kind & (DROPS.mae | DROPS.owari))).length < 6;   // 3つ飛ばした読み方も作るのは、飛ばせる音が多すぎない時だけ
      try1(a, []);
      for (let i = 0; i < w.length; i++) try1(a, [w[i]]);
      for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) { try1(a, [w[i], w[j]]); if (few) for (let k = j + 1; k < w.length; k++) try1(a, [w[i], w[j], w[k]]); }
    }
    return out;
  }
  const GLIDE = new RegExp(`[${ROW.a}${ROW.o}${ROW.u}]い.`);
  const NEXTV = new RegExp(`[${ROW.i}${ROW.u}][^んっー${SMALL}][${SMALL}]?[んっーあいうえお]*$`);   // 最後の母音のすぐ前が い・う かもしれない読み
  const maybe = r => light(r.y, r.s) || LOAN.test(r.s) || NEXTV.test(r.y) || /(?:[しすひふちつきくぴぷ]|[しちき]ゅ)っ?[かきくけこさしすせそたちつてとぱぴぷぺぽ]/.test(r.y) || GLIDE.test(r.y);

  // ---- 比べ方 ----
  const N = new Uint8Array(128), Z = new Uint8Array(128), K = SETS.length * 5, LAST = K, KK = K + 5;   // N: 母音の番号、Z: 字の番号（SETS の順）。LAST から5つは、言葉の最後の ん
  SETS.forEach((s, n) => { for (let i = 0; i < 5; i++) { const c = s.charCodeAt(i); N[c] = i; Z[c] = n * 5 + i; } });
  // 重さは、8 で母音1つ分の整数。配列は SETS の順（1番から: ん・っ・伸ばし・息だけの音・くっつく い・英語で弱い音・足した音・もとの言葉にもある音）
  const W = {
    one: 8, rep: 4,                     // 向かいに何も無い母音。すぐ隣と同じ母音のくり返しなら rep
    alone: [0, 4, 2, 0, 2, 4, 4, 4],    // 向かいに何も無い、母音の無い拍。もとの言葉にもある音は、向かいに拍が無いと飛ばせない
    first: [0, 2, 1],                   // 向かいに何も無い ん・っ のうち、最初の1つだけは半分
    near: 6, sub: 12,                    // 母音の向かいに別の母音。お↔う と え↔い は near
    same: [0, 0, 0, 0, 2, 4, 4, 4, 4],  // 母音の向かいに、母音の無い拍。すぐ前と同じ母音の時
    other: [0, 2, 2, 4, 6, 8, 8, 8, 8], // 　〃　違う母音の時
    drawl: [0, 0, 0, 0, 0, 2, 2, 2, 2], // 伸ばしの向かいに、母音の無い拍。ほかの、母音の無い拍どうしは 0（か[い]しゃ と か|ん|しゃ）
    end: 2                              // 言葉の最後の ん の向かいが母音の時に足す（火山 と 感謝）
  };
  // 重さは UNIT 倍して足し、下の桁で「種類の違う拍が向かい合った数」と「向かいに何も無い伸ばしの数」を数える（並び順だけに使う。ん の向かいも ん の言葉と、拍の数が同じ言葉が、少し上に来る）
  const UNIT = 256, NO = 1 << 20, MAX = 129, close = (a, b) => a === b ? 0 : 'uou iei'.includes('aiueo'[a] + 'aiueo'[b]) ? W.near : W.sub;
  const TAB = new Int32Array(KK * KK);
  for (let a = 0; a < KK; a++) for (let b = 0; b < KK; b++) {
    const last = Math.max(a, b) >= LAST, x = a < LAST ? a / 5 | 0 : 1, z = b < LAST ? b / 5 | 0 : 1, v = a % 5, w = b % 5; let c, e = 0;
    if (!x && !z) c = close(v, w);
    else if (x && z) { c = x === 3 ? W.drawl[z] : z === 3 ? W.drawl[x] : 0; e = x === z ? 0 : 1; }
    else { const k = x || z; c = (v === w ? W.same : W.other)[k] + (last ? W.end : 0); e = k === 3 && v === w ? 0 : 1; }
    TAB[a * KK + b] = c * UNIT + e;
  }
  const only = pair => Int32Array.from({ length: K }, (_, a) => { const x = a / 5 | 0; return x === 8 || (x === 7 && pair) ? NO : W.alone[x] * UNIT + (x === 3 ? 1 : 0); });
  const FREE = only(false), PAIR = only(true);   // PAIR: 足した音は、向かいに拍がある時だけ飛ばす。もとの言葉にもある音は、どちらでもそうする
  const side = () => ({ z: new Uint8Array(MAX), w: new Int32Array(MAX), h: new Int32Array(MAX), v: new Uint8Array(MAX), n: 0, m: 0 }), QQ = side(), EE = side();   // z: 拍の番号、w: 向かいに何も無い時の重さ、h: 最初の1つの時の軽い重さ（ん・っ だけ）、v: 母音だけ、n: 拍の数、m: 母音の数
  function put(o, s) {
    let m = 0; const n = Math.min(MAX - 1, s.length);
    for (let i = 0; i < n; i++) { const c = o.z[i] = Z[s.charCodeAt(i)]; if (c < 5) o.v[m++] = c; }
    o.n = n; o.m = m; return o;
  }
  function weigh(o, S) {
    const { z, w, h, v, n, m } = o;
    for (let i = 0, k = 0; i < n; i++) {
      const c = z[i]; h[i] = c > 4 && c < 15 ? W.first[c / 5 | 0] * UNIT : NO;
      if (c > 4) { w[i] = S[c]; continue; }
      const next = i + 1 < n ? z[i + 1] : 0;   // ん・っ の付いた音は、くり返しでも軽くしない
      w[i] = UNIT * (!(next > 4 && next < 15) && ((k && v[k - 1] === c) || (k + 1 < m && v[k + 1] === c)) ? W.rep : W.one); k++;
    }
    const e = z[n - 1]; if (e > 4 && e < 10) z[n - 1] = LAST + e - 5;
  }
  const grid = () => Array.from({ length: MAX }, () => new Int32Array(MAX)), G = grid(), H = grid(), EASE = (W.alone[1] - W.first[1]) * UNIT;   // G: 軽い重さを使う前、H: 使った後
  // ずれの合計。top を超えると分かったら、そこでやめる
  function fill(a, b, top) {
    const n = a.n, m = b.n, A = a.z, B = b.z, wa = a.w, wb = b.w, r0 = G[0];
    for (let j = 0; j < m; j++) r0[j + 1] = r0[j] + wb[j];
    for (let i = 0; i < n; i++) {
      const x = A[i] * KK, w = wa[i], up = G[i], row = G[i + 1]; let low = row[0] = up[0] + w, left = low;
      for (let j = 0; j < m; j++) {
        let v = up[j] + TAB[x + B[j]]; const u = up[j + 1] + w; left += wb[j];
        if (u < v) v = u; if (left < v) v = left;
        row[j + 1] = left = v; if (v < low) low = v;
      }
      if (low > top) return NO;
    }
    return G[n][m];
  }
  // 向かいに何も無い ん・っ の、最初の1つを軽くした時のずれ。fill の続きとして呼ぶ
  function ease(a, b) {
    const n = a.n, m = b.n, A = a.z, B = b.z, wa = a.w, wb = b.w, ha = a.h, hb = b.h, h0 = H[0], g0 = G[0]; h0[0] = NO;
    for (let j = 0; j < m; j++) { const u = h0[j] + wb[j], v = g0[j] + hb[j]; h0[j + 1] = u < v ? u : v; }
    for (let i = 0; i < n; i++) {
      const x = A[i] * KK, w = wa[i], h = ha[i], gu = G[i], hu = H[i], g = G[i + 1], row = H[i + 1];
      let v = hu[0] + w, u = gu[0] + h; if (u < v) v = u; row[0] = v;
      for (let j = 0; j < m; j++) {
        v += wb[j];
        u = g[j] + hb[j]; if (u < v) v = u;
        u = hu[j] + TAB[x + B[j]]; if (u < v) v = u;
        u = hu[j + 1] + w; if (u < v) v = u;
        u = gu[j + 1] + h; if (u < v) v = u;
        row[j + 1] = v;
      }
    }
    return Math.min(G[n][m], H[n][m]);
  }
  // 並べ方を後ろからたどる。[a の拍, b の拍] の列で、向かいに何も無ければ -1
  function way(a, b) {
    const o = []; let i = a.n, j = b.n, L = H[i][j] < G[i][j] ? H : G;
    while (i || j) {
      const g = L[i][j];
      if (i && j && L[i - 1][j - 1] + TAB[a.z[i - 1] * KK + b.z[j - 1]] === g) o.push([--i, --j]);
      else if (i && L[i - 1][j] + a.w[i - 1] === g) o.push([--i, -1]);
      else if (j && L[i][j - 1] + b.w[j - 1] === g) o.push([-1, --j]);
      else { L = G; if (i && G[i - 1][j] + a.h[i - 1] === g) o.push([--i, -1]); else o.push([-1, --j]); }   // ここで軽い重さを使った
    }
    return o;
  }
  // 端から続けて合った母音の数。拍の並べ方で数えたものと、ん・っ・伸ばし を抜いて母音だけで数えたものの、多いほう
  function run(a, b, p, back) {
    let t = 0, s = 0;
    for (let k = 0; k < p.length; k++) {
      const [i, j] = p[back ? k : p.length - 1 - k], x = i < 0 ? 9 : a.z[i], z = j < 0 ? 9 : b.z[j];
      if (i < 0 ? z < 5 : j < 0 ? x < 5 : TAB[a.z[i] * KK + b.z[j]] >= UNIT) break;
      if (x < 5) t++;
    }
    const top = Math.min(a.m, b.m);
    while (s < top && (back ? a.v[a.m - 1 - s] === b.v[b.m - 1 - s] : a.v[s] === b.v[s])) s++;
    return Math.max(t, s);
  }
  // 母音のずれだけの合計（飛ばした音の分も入れる）。どちらかが ん・っ・伸ばし の所は数えない
  function vowelGap(a, b, p) {
    const soft = z => z >= LAST || (z > 4 && z < 20); let s = 0;
    for (const [i, j] of p) { const x = i < 0 ? 0 : a.z[i], z = j < 0 ? 0 : b.z[j]; if (!soft(x) && !soft(z)) s += (i < 0 ? b.w[j] : j < 0 ? a.w[i] : TAB[x * KK + z]) >> 8; }
    return s / W.one;
  }
  // b のどの拍が a と合っているか（色を塗る所）
  function paired(a, b, pair) {
    const S = pair ? PAIR : FREE, x = put(QQ, a), y = put(EE, b), on = Array(y.n).fill(false); weigh(x, S); weigh(y, S); fill(x, y, NO); ease(x, y);
    for (const [i, j] of way(x, y)) if (i >= 0 && j >= 0) on[j] = TAB[x.z[i] * KK + y.z[j]] < UNIT;
    return on;
  }

  function consBonus(qm, em) {
    const e = em.filter(x => x.v), q = qm.filter(x => x.v);
    let s = 0;
    const cmp = (x, y) => !x || !y || x.v !== y.v ? 0 : x.c === y.c ? 1 : (NEAR[x.c + y.c] || NEAR[y.c + x.c]) ? .5 : 0;
    for (let i = 1; i <= 3; i++) s += cmp(q[q.length - i], e[e.length - i]);
    for (let i = 0; i < 2; i++) s += cmp(q[i], e[i]);
    return s / 5;
  }
  // 言葉の長さ。比べる言葉を先にしぼる時に使う。ふつうの音は1、「ん・っ・ー」と伸ばしは半分で数える
  const beats = m => m.reduce((a, x) => a + (x.v ? 1 : .5), 0);
  // 「きっちり」で許す、途中のずれの合計。[母音のずれだけの上限, 全部の上限]
  //   母音のずれ（飛ばした音の分も入れる）: 母音が5つまでの言葉は1音分に届かない所まで（くり返し1つか、似た母音への入れ替わり1つ）。6つで1音分、そこから母音が1つ増えるごとに半音分ずつ足す
  //   全部: その上に、ん・っ・伸ばし が1〜2つで0.25、3〜4つで0.5のように足す。足した分は、母音のずれには使えない（ぷ が抜ける サプライヤー は、サラリーマン に入れない）
  const allow = m => { const n = m.filter(x => x.v).length, base = n < 6 ? .75 : (n - 4) / 2; return [base, base + (m.length - n + 1 >> 1) / 4]; };

  // リストを少しずつ足せるように、空の db に add していく。idx は、最後の2母音と先頭の母音（125通り）ごとの語の番号。先頭の母音は、どの読み方でも変わらない
  const tail = o => o.v[o.m - 2] * 5 + o.v[o.m - 1], shelf = o => tail(o) * 5 + o.v[0];
  const create = () => ({ rows: [], idx: Array.from({ length: 125 }, () => []), map: new Map(), L: 1 });
  const PLAIN = [0], SIGN = new Map(), sign = n => { let c = SIGN.get(n); if (!c) SIGN.set(n, c = String.fromCharCode(256 + SIGN.size)); return c; };   // need の値ごとの1文字（下の見出し用）
  function add(db, rows) {
    const { idx, map: M } = db, one = new Map(), many = new Map(), needs = new Map();
    for (const r of rows) {
      const i = db.rows.push(r) - 1, old = M.get(r.s);
      if (old === undefined || r.f > db.rows[old].f) M.set(r.s, i);
      if (r.s.length > db.L) db.L = Math.min(24, r.s.length);
      // vs.v: 読み方の候補の、拍の並び。0番がそのまま。vs.need: その読み方で飛ばしている音の種類。vs.b: 長さ。同じものは1つを使い回してメモリを減らす
      const { y, cut, kire } = sound(r.y, r.s), m = kire.length ? morae(y, kire) : null, v0 = m ? line(m, NONE) : vowels(y, false), b = m ? beats(m) : size, v = [v0], need = [0]; let vs;
      if (cut.length || maybe(r)) { for (const x of forms(y, r.s, cut, kire)) if (x.v !== v0) { v.push(x.v); need.push(x.need); } }
      else if (EI.test(y)) { const u = m ? line(morae(y, kire.concat(eis(y))), NONE) : vowels(y, true); if (u !== v0) { v.push(u); need.push(0); } }
      if (v.length > 1) {
        let n = '', k = String.fromCharCode(256 + b * 2); for (const x of need) n += sign(x); for (const x of v) k += x + ','; vs = many.get(k += n);
        if (!vs) { if (!needs.has(n)) needs.set(n, need); many.set(k, vs = { v, need: needs.get(n), b }); }
      }
      else { let k = one.get(v0); if (!k) one.set(v0, k = []); vs = k[b * 2]; if (!vs) k[b * 2] = vs = { v, need: PLAIN, b }; }
      r.vs = vs;
      let seen = 0;
      for (const x of v) if (put(EE, x).m > 1) { const e = tail(EE); if (!(seen >> e & 1)) { seen |= 1 << e; idx[shelf(EE)].push(i); } }
    }
    return db;
  }

  const heard = r => { const { y, cut, kire } = sound(r.y, r.s); return forms(y, r.s, cut, kire); };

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

  // 最後が くっつく い の言葉（館内・時代・見合い）
  const GLUED = new RegExp(`[${ROW.a}${ROW.o}${ROW.u}${ROW.e}]い$`);
  // 最後の2つの母音の間にある、母音の無い拍の数
  const between = o => { let i = o.n - 1, k = 0; while (o.z[i] > 4) i--; while (o.z[--i] > 4) k++; return k; };
  // mae を飛ばす時、後に言う言葉の、最後の2つの母音の間にあってよい拍の数。o は先に言う言葉で、y はその読み。くっつく い で終わる言葉は、間に音が入ると語尾がくずれるので、1つも増やさない（映画館内 と 寝屋川まつり）
  const fits = (o, y) => o.v[o.m - 1] === 1 && GLUED.test(y) ? 0 : between(o) + 1;
  function search(db, word, yomi, opt) {
    const o = Object.assign({ strict: true, names: true, places: true, talk: false, rough: false, minKnown: 0, limit: 60, min: 0, max: 99, sort: 'mix' }, opt), off = ALL & ~(o.drops ?? drops(o.strict));   // off: 飛ばさない音の種類
    const y = hira(yomi).replace(/[^ぁ-ゖー]/g, ''), { y: qy, cut, kire } = sound(y, word), qm = morae(qy, kire);
    const qs = forms(qy, word, cut, kire).filter(q => !(q.need & off));
    if (!qs.length) return [];
    // 順番の記号は、逆の順で言うと、後の言葉で拍が減るか、最後に ん・っ・伸ばし が余る組にだけ付ける。shape: [拍の数, 最後の母音の後ろの拍の数]
    const shape = m => { let e = 0; while (e < m.length && !m[m.length - 1 - e].v) e++; return [m.length, e]; }, mine = shape(qm);
    const oneWay = (r, ord) => { const its = shape(haku(r.y, r.s)), [a, b] = ord > 0 ? [its, mine] : [mine, its]; return b[0] < a[0] || b[1] > a[1]; };
    // 見つかった読み方（dirs。1: 後に言う、2: 先に言う）から、記号を決める。1: 後だけ、-1: 先だけ、0: どちらの順でも合う
    const turn = x => { if (!x.ord) return; const w = x.dirs, late = w & 1 || !oneWay(x.r, -1), early = w & 2 || !oneWay(x.r, 1); x.ord = late && early ? 0 : late ? 1 : -1; };
    const seen = new Map(), endK = y.slice(-2), endC = word.slice(-1), end3 = y.slice(-3), endKanji = /[一-龠々]/.test(endC);
    const len = beats(qm), minR = o.strict ? .75 : .7, [base1, all1] = o.gap ? [o.gap, o.gap] : o.strict ? allow(qm) : [40, 40], limit = all1 + 1e-4, S = o.beat ?? o.strict ? PAIR : FREE; // 長さの比の下限と、ずれの上限
    for (const q of qs) {
      const a = put(QQ, q.v), n = a.m, qh = q.need >> TOP & 7, T = Math.min(5, n), H = Math.min(3, n), lo = Math.max(2, n * .55, o.min), hi = Math.min(n * 1.7 + 1, o.max), at = tail(a), v0 = a.v[0], room = limit * W.one | 0;
      const first = q.need & DROPS.mae, mid = first ? between(a) : fits(a, qy);   // first: 踏みたい言葉の mae を飛ばす時。出てきた言葉のほうを先に言う
      weigh(a, S);
      for (const i of o.rows || db.idx[shelf(a)]) {
        const r = db.rows[i], ratio = Math.min(len, r.vs.b) / Math.max(len, r.vs.b);
        if (ratio < minR || r.f < o.minKnown || (!o.names && r.k === 'P') || (!o.places && r.k === 'L')) continue;
        const vs = r.vs.v, need = r.vs.need; let ok = false;
        for (let j = 0; j < vs.length; j++) {
          const late = need[j] & DROPS.mae, ord = late ? 1 : first ? -1 : 0, lv = ((q.need | need[j]) & DROPS.owari ? 2 : 0) + (ord ? 1 : 0);
          if (need[j] & off || (late && first) || seen.get(r)?.lv < lv) continue;   // mae や owari を飛ばさなくても合う言葉は、飛ばさない読み方のまま（この2つは、言葉を足すだけで、ほかの言葉の点を変えない）
          const b = put(EE, vs[j]), m = b.m, more = (qh + (need[j] >> TOP & 7)) * W.one / 4;   // half・oku・mae・owari の音は、飛ばしても少しだけずれる
          if (b.v[0] !== v0 || tail(b) !== at || m < lo || m > hi || Math.abs(b.n - a.n) + more > room || (ord > 0 && between(b) > mid) || (ord < 0 && mid > fits(b, r.y))) continue;
          weigh(b, S);
          if (fill(a, b, (room - more + 1) * UNIT - 1 + EASE) === NO) continue;
          const sum = ease(a, b), gap = ((sum >> 8) + more) / W.one;
          if (gap > limit) continue;
          if (!ok) {
            if (r.y === y || r.y.includes(y) || (r.y.length > 3 && y.includes(r.y))) break;
            // 「〜駅」「〜ギター」のように同じ言葉で終わるだけのものは外す
            if (r.s.endsWith(endC) && (endKanji ? r.y.endsWith(endK) : r.y.endsWith(end3))) break;
            ok = true;
          }
          const p = way(a, b); if (base1 < all1 && vowelGap(a, b, p) + more / W.one > base1) continue;
          const t = run(a, b, p, true), h = run(a, b, p, false);
          // 100点満点。h=先頭から続けて合った数, t=後ろから続けて合った数。長さが近いほど上に（拍の数が同じなら、同じ長さとみなす）
          const even = Math.max(ratio, Math.min(a.n, b.n) / Math.max(a.n, b.n)), base = 40 * (1 - gap / Math.max(n, m)) + 35 * Math.min(t, T) / T + 20 * Math.min(h, H) / H - 30 * (1 - even) - (sum & 255);
          let old = seen.get(r); if (old && old.lv > lv) { seen.delete(r); old = null; }   // 同じ点の時の並びも、mae や owari が無い時と同じにする
          const dirs = (old ? old.dirs : 0) | (ord > 0 ? 1 : ord < 0 ? 2 : 0); if (old) old.dirs = dirs;
          if (!old || base > old.base) seen.set(r, { r, i, q, h, t, gap, base, ord, lv, dirs, N: n, M: m, ev: vs[j], j, split: NONE, drop: NONE });
        }
      }
    }
    // order: 出す言葉の種類（1: 後、-1: 先、0: 普通）。3つとも出す時は、ここでは何もしない
    if (o.order && o.order.length < 3) for (const [r, x] of seen) { turn(x); if (!o.order.includes(x.ord)) seen.delete(r); }
    let out = [...seen.values()]; const top = Math.max(1200, o.limit), cut1 = 20 / 3;
    // 知られている言葉を上に。ただし「経営状況」のような普通すぎる語ばかりにならないよう頭打ちにする
    for (const x of out) x.rough = x.base + (o.sort === 'hard' ? 0 : Math.min(4.5, x.r.f) * 2.6 - (x.r.f < 5 ? (x.r.k === 'P' ? 7 : x.r.k === 'L' ? 5 : 0) : 0));
    const best = () => out.sort((a, b) => b.rough - a.rough);
    // この先は手間がかかるので、あとで下げても上位に残りうる言葉だけにする。どの音を飛ばした読み方かも、ここで調べ直す
    if (best().length > top) { const low = out[top - 1].rough - cut1; out = out.filter(x => x.rough >= low); }
    for (const x of out) if (!x.j) x.split = sound(x.r.y, x.r.s).kire; else { const f = heard(x.r).find(f => f.v === x.ev && f.need === x.r.vs.need[x.j]); x.split = f.split; x.drop = f.d.map(d => d.i); }
    // 先頭が1音しか合わない言葉には、先頭の点を付けない（母音2つの言葉は、2つとも合っているので除く）
    for (const x of out) { const H = Math.min(3, x.N); if (x.h < 2 && H > 2 && x.M > 2 && onlyFirst(sounds(qy, x.q.split, x.q.d.map(d => d.i)), sounds(say(x.r.y, x.r.s), x.split, x.drop))) { x.base -= cut1; x.rough -= cut1; } }
    out = best().slice(0, top);
    for (const x of out) { x.score = x.base + 5 * consBonus(qm, haku(x.r.y, x.r.s)); x.rank = x.score + x.rough - x.base; }
    if (o.sort === 'known') out.sort((a, b) => b.r.f - a.r.f || b.score - a.score); else out.sort((a, b) => b.rank - a.rank);
    // 同じ読み・同じ表記は1つだけ出す
    const readN = {}, fresh = r => !readN[r.y] && !readN['=' + r.s] && (readN[r.y] = readN['=' + r.s] = 1), first = out.filter(x => fresh(x.r));
    out.forEach(turn);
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
      rows.push({ s: p[0], y: p[1] || hira(p[0]), f: +p[2] / 10, k: p[3] || '', vs: null });
    }
    return rows;
  }
  root.Rhyme = { kireme, haku, hira, say, sound, morae, vowels, DROPS, drops, weak, forms, beats, allow, create, add, search, read, parseCsv, paired };
})(globalThis);
