// 漢字まじりの言葉の読みを決める。文を言葉に区切る道のうち、点の合計がいちばん高いものを選ぶ。
// 点は yomi.txt にある：言葉ごとの使われやすさ、言葉の種類ごとの前後の字とのつながりやすさ、読みが2つ以上ある言葉の前後の字（「辛い」の つらい・からい など）
(root => {
  'use strict';
  const hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  // 字の種類：ひらがなは1字ずつ 0〜85、カタカナ 86、ー 87、漢字 88、数字 89、英字 90、文の端・そのほか 91
  const NP = 92, code = c => {
    if (!c) return 91;
    const n = c.charCodeAt(0);
    return n >= 0x3041 && n <= 0x3096 ? n - 0x3041 : n >= 0x30A1 && n <= 0x30F6 ? 86 : n === 0x30FC ? 87 : n >= 0x4E00 && n <= 0x9FFF || n >= 0x3005 && n <= 0x3007 ? 88 : /[0-9%]/.test(c) ? 89 : /[A-Za-z]/.test(c) ? 90 : 91;
  };
  const set = s => { const a = new Uint8Array(NP); for (const c of s) a[code(c)] = 1; return a; };
  // 形の変わる言葉は、続くひらがなが決まっている（書＋かきくけこい）
  const TAIL = {
    i: 'いかくけきしさみそげすうえっーがめなたぇぅゅ', k: 'かきくけこいっ', g: 'がぎぐげごい', s: 'さしすせそ', t: 'たちつてとっ', n: 'なにぬねのん', b: 'ばびぶべぼん', m: 'まみむめもん', r: 'らりるれろっん', w: 'わいうえおっ', S: 'すしさせずじぜぞそ',
    'Kく': 'るれんっ', 'Kこ': 'なられいずよさぬ',
  };
  // 後ろに付く形（時計の どけい、会社の がいしゃ）は、漢字・カタカナか、い段・え段のひらがなの後だけ
  const AFTER = set('いきしちにひみりぎじぢびぴえけせてねへめれげぜでべぺアー字0A');

  // ---- 数 ----
  const ONE = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'], KD = { 〇: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }, KU = { 十: 10, 百: 100, 千: 1000 }, KB = { 万: 1, 億: 2, 兆: 3 };
  const last = a => a[a.length - 1];
  function four(v, big) {
    const o = [], a = Math.floor(v / 1000), b = Math.floor(v / 100) % 10, c = Math.floor(v / 10) % 10, d = v % 10;
    if (a) o.push(a === 1 ? (big ? 'いっせん' : 'せん') : a === 3 ? 'さんぜん' : a === 8 ? 'はっせん' : ONE[a] + 'せん');
    if (b) o.push(b === 1 ? 'ひゃく' : b === 3 ? 'さんびゃく' : b === 6 ? 'ろっぴゃく' : b === 8 ? 'はっぴゃく' : ONE[b] + 'ひゃく');
    if (c) o.push((c === 1 ? '' : ONE[c]) + 'じゅう');
    if (d) o.push(ONE[d]);
    return o;
  }
  function say(v) {
    if (v === 0) return ['ぜろ'];
    const o = [];
    for (let k = 3; k >= 0; k--) {
      const p = Math.floor(v / 1e4 ** k) % 1e4;
      if (!p) continue;
      const f = four(p, k > 0);
      if (k === 3) soft(f, 't');
      o.push(...f);
      if (k) o.push(['', 'まん', 'おく', 'ちょう'][k]);
    }
    return o;
  }
  const cut = (o, a, b) => { const s = last(o); if (!s.endsWith(a)) return false; o[o.length - 1] = s.slice(0, -a.length) + b; return true; };
  // か・さ・た・は行の数え方の前で、いっ・ろっ・はっ・じゅっ になる
  const soft = (o, t) => cut(o, 'いち', 'いっ') || cut(o, 'はち', 'はっ') || cut(o, 'じゅう', 'じゅっ') || (t === 'k' || t === 'h') && (cut(o, 'ろく', 'ろっ') || cut(o, 'ひゃく', 'ひゃっ') || cut(o, 'びゃく', 'びゃっ') || cut(o, 'ぴゃく', 'ぴゃっ'));
  // 数え方：字:読み:3の時の形:4の時の形。k s t h は前がつまる
  const C = {};
  for (const [t, l] of Object.entries({
    k: '回:かい 回目:かいめ 回戦:かいせん 回転:かいてん 階:かい:がい 階建て:かいだて:がいだて 階級:かいきゅう 個:こ 個目:こめ 缶:かん 件:けん 軒:けん:げん 巻:かん ヶ月:かげつ ヶ月間:かげつかん ヶ月目:かげつめ ヶ国:かこく ヶ国語:かこくご ヶ所:かしょ ヶ条:かじょう ヶ年:かねん 脚:きゃく 曲:きょく 曲目:きょくめ 機:き 球:きゅう 球目:きゅうめ 級:きゅう 桁:けた 基:き 期:き 期生:きせい 局:きょく 画:かく 角:かく 角形:かくけい 角関係:かくかんけい 株:かぶ 石:こく:ごく キロ:きろ kg:きろ km:きろ カット:かっと 均:きん',
    s: '歳:さい 才:さい 歳児:さいじ 冊:さつ 冊目:さつめ 週:しゅう 週間:しゅうかん 週目:しゅうめ 章:しょう 勝:しょう 種:しゅ 種類:しゅるい 隻:せき 世紀:せいき 世代:せだい 戦:せん 戦目:せんめ 足:そく:ぞく 周:しゅう 周年:しゅうねん 周目:しゅうめ センチ:せんち cm:せんち cc:しーしー セット:せっと 節:せつ 社:しゃ 世:せい 者:しゃ 色:しょく 尺:しゃく 升:しょう 首:しゅ 帖:じょう',
    t: '点:てん 点差:てんさ 点目:てんめ 頭:とう 頭身:とうしん 等:とう 等賞:とうしょう 等分:とうぶん 通:つう 通り:とおり 丁:ちょう 丁目:ちょうめ 対:たい 体:たい 体目:たいめ 着:ちゃく 棟:とう 党:とう トン:とん 滴:てき 手目:てめ',
    h: '本:ほん:ぼん 本目:ほんめ:ぼんめ 本勝負:ほんしょうぶ:ぼんしょうぶ 本立て:ほんだて:ぼんだて 匹:ひき:びき 匹目:ひきめ:びきめ 杯:はい:ばい 杯目:はいめ:ばいめ 泊:はく:ぱく 発:はつ:ぱつ:ぱつ 発目:はつめ:ぱつめ:ぱつめ 分:ふん:ぷん:ぷん 分間:ふんかん:ぷんかん:ぷんかん 分前:ふんまえ:ぷんまえ:ぷんまえ 分後:ふんご:ぷんご:ぷんご 票:ひょう:びょう 敗:はい:ぱい 歩:ほ:ぽ 拍:はく:ぱく 品:ひん:ぴん 編:へん:ぺん 篇:へん:ぺん 版:はん:ぱん 班:はん:ぱん 俵:ひょう:びょう 遍:へん:べん',
    p: 'パーセント:ぱーせんと %:ぱーせんと ポイント:ぽいんと ページ:ぺーじ パック:ぱっく ピース:ぴーす',
    '-': '浪:ろう 枚:まい 枚目:まいめ 番:ばん 番目:ばんめ 番線:ばんせん 番手:ばんて 番地:ばんち 度:ど 度目:どめ 台:だい 台目:だいめ 代:だい 代目:だいめ 名:めい 名様:めいさま 話:わ 羽:わ:ば 部:ぶ 部作:ぶさく 倍:ばい 割:わり 段:だん 段目:だんめ 段階:だんかい 畳:じょう 両:りょう 両編成:りょうへんせい 問:もん 問目:もんめ 題:だい 秒:びょう 秒前:びょうまえ 秒間:びょうかん 行:ぎょう 行目:ぎょうめ 列:れつ 列目:れつめ 連:れん 連続:れんぞく 連覇:れんぱ 連勝:れんしょう 連敗:れんぱい 連休:れんきゅう 号:ごう 号室:ごうしつ 号線:ごうせん 号車:ごうしゃ 号機:ごうき 位:い 膳:ぜん 輪:りん 輪車:りんしゃ 割引:わりびき ドル:どる メートル:めーとる グラム:ぐらむ m:めーとる g:ぐらむ mm:みり mg:みりぐらむ ml:みりりっとる ミリ:みり リットル:りっとる 音:おん 弾:だん 大:だい 万円:まんえん 億円:おくえん 強:きょう 試合:しあい 打席:だせき 打点:だてん 作目:さくめ 次元:じげん 次会:じかい 階堂:かいどう 倍速:ばいそく 輪挿し:りんざし',
    4: '年:ねん 年間:ねんかん 年目:ねんめ 年生:ねんせい 年前:ねんまえ 年後:ねんご 年ぶり:ねんぶり 年代:ねんだい 年度:ねんど 年連続:ねんれんぞく 円:えん 円玉:えんだま 円硬貨:えんこうか',
    7: '時:じ 時間:じかん 時間目:じかんめ 時間後:じかんご 時間前:じかんまえ 時半:じはん',
    人: '人:にん 人目:にんめ 人組:にんぐみ 人前:にんまえ 人兄弟:にんきょうだい 人姉妹:にんしまい 人家族:にんかぞく 人用:にんよう 人乗り:にんのり 人部屋:にんべや 人分:にんぶん 人暮らし:にんぐらし',
    月: '月:がつ 月号:がつごう 月末:がつまつ 月生まれ:がつうまれ',
    日: '日: 日間:かん 日目:め 日後:ご 日前:まえ 日ぶり:ぶり 日分:ぶん 日連続:れんぞく',
    つ: 'つ: つ目:め つ星:ぼし',
  })) for (const w of l.split(' ')) { const [s, y, x3, x4] = w.split(':'); C[s] = { y, t, x3, x4 }; }
  const TSU = ['', 'ひとつ', 'ふたつ', 'みっつ', 'よっつ', 'いつつ', 'むっつ', 'ななつ', 'やっつ', 'ここのつ'], DAY = { 1: 'いちにち', 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか', 14: 'じゅうよっか', 17: 'じゅうしちにち', 19: 'じゅうくにち', 20: 'はつか', 24: 'にじゅうよっか', 27: 'にじゅうしちにち', 29: 'にじゅうくにち' };
  const P = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ' }, pa = y => (P[y[0]] || y[0]) + y.slice(1), ba = y => y.replace(/^ほ/, 'ぼ').replace(/^ひ/, 'び').replace(/^は(?=い)/, 'ば');
  function withCount(v, k) {
    const c = C[k], o = say(v), d = v % 10, t = c.t;
    if (t === '日') return v < 1 ? null : (DAY[v] || o.join('') + 'にち') + c.y;
    if (t === 'つ') return v > 0 && v < 10 ? TSU[v] + c.y : null;
    if (t === '月') return v < 1 || v > 12 ? null : (v === 4 ? 'し' : v === 7 ? 'しち' : v === 9 ? 'く' : o.join('')) + c.y;
    if (t === '人' && (v === 1 || v === 2)) return ['', 'ひとり', 'ふたり'][v] + c.y.slice(2);
    if ((t === '人' || t === '4' || t === '7') && d === 4) cut(o, 'よん', 'よ');
    if (t === '7') { if (d === 7) cut(o, 'なな', 'しち'); if (d === 9) cut(o, 'きゅう', 'く'); if (v === 0) o[0] = 'れい'; }
    const l = last(o);
    if ('ksth'.includes(t)) {
      if (c.x3 && /(さん|せん|まん|ぜん)$/.test(l)) return o.join('') + (t === 'h' && !l.endsWith('さん') ? ba(c.y) : c.x3);
      if (c.x4 && l.endsWith('よん')) return o.join('') + c.x4;
      const s = soft(o, t);
      return o.join('') + (s && t === 'h' ? pa(c.y) : c.y);
    }
    if (t === 'p') cut(o, 'じゅう', 'じゅっ');
    return o.join('') + (c.x3 && l.endsWith('さん') ? c.x3 : c.y);
  }
  // 何回・何百人・数年・数十本 など
  const NANI = { 十: 'じゅう', 百: 'びゃく', 千: 'ぜん', 万: 'まん', 億: 'おく', 兆: 'ちょう' }, SUU = { 十: 'じゅう', 百: 'ひゃく', 千: 'せん', 万: 'まん', 億: 'おく', 兆: 'ちょう' };
  const NOT = new Set('色 者 音 大 強 石 株 画 角 節 品 首 版 基 機 期 党 位 通り 通 手目 人前 人用 球 等 体 対 輪 弾 羽 箱 缶 脚 隻 丁 班'.split(' '));
  function some(t, i) {
    const n = t[i] === '何', U = n ? NANI : SUU, out = [], o = [n ? 'なん' : 'すう']; let j = i + 1;
    while (U[t[j]] && j < i + 4) { o.push((j === i + 1 ? U : SUU)[t[j]]); j++; }
    const un = j > i + 1;
    if (un) out.push({ j, y: o.join(''), k: 2 });
    for (let l = 5; l > 0; l--) {
      const k = t.slice(j, j + l), c = k.length === l && !NOT.has(k) && C[k], q = o.slice();
      if (!c || c.t === 'つ' || c.t === '月' && !n) continue;
      let y = c.y;
      if (c.t === '日') y = (n || un ? 'にち' : 'じつ') + c.y;
      else if ('ksth'.includes(c.t)) {
        if (!un) { if (n) y = c.x3 || y; } else if (c.t === 'h' && /(せん|ぜん|まん)$/.test(last(q))) y = ba(y); else if (soft(q, c.t) && c.t === 'h') y = pa(y);
      }
      out.push({ j: j + l, y: q.join('') + y, k: 5 });
    }
    return out;
  }
  // i 文字目から始まる数。k は 0 数字だけ、1 数字と数え方、2 漢数字だけ、3 漢数字と数え方、5 何・数 と数え方
  function numbers(t, i) {
    const out = [], ch = t[i], ar = /[0-9]/.test(ch);
    if ((ch === '何' || ch === '数') && !/[一-龠]/.test(t[i - 1] || '')) return some(t, i);
    if (!ar && !(ch in KD) && !(ch in KU) || i && (ar ? /[0-9.]/ : /[〇一二三四五六七八九十百千万億兆]/).test(t[i - 1])) return out;
    const each = s => [...s].map(c => c === '0' ? 'ぜろ' : ONE[+c]).join('');
    const tail = (f, a) => { for (let l = 5; l > 0; l--) { const k = t.slice(j, j + l), y = k.length === l && C[k] && !/[A-Za-z]{2}/.test(k.slice(-1) + (t[j + l] || '')) && f(k); if (y) out.push({ j: j + l, y, k: a }); } };
    let v, j = i;
    if (ar) {
      const m = /^\d+(?:,\d{3})*/.exec(t.slice(i))[0], q = /^\.(\d+)/.exec(t.slice(i + m.length)), num = m.replace(/,/g, '');
      j = i + m.length;
      if (num[0] === '0' && num.length > 1 || num.length > 8) return [{ j, y: each(num), k: 0 }];
      v = +num;
      if (q) {
        const o = say(v); soft(o, 't'); j += q[0].length;
        const y = (v === 0 ? 'れい' : o.join('')) + 'てん' + each(q[1]);
        out.push({ j, y, k: 0 }); tail(k => C[k].y && !'人日月つ'.includes(C[k].t) && y + C[k].y, 1);
        return out;
      }
      let tot = 0, sec = 0, cur = v;
      for (;;) {
        const c = t[j];
        if (cur !== null && cur < 10 && KU[c]) { sec += cur * KU[c]; cur = null; j++; }
        else if (KB[c] && (cur !== null || sec)) { tot += (sec + (cur || 0)) * 1e4 ** KB[c]; sec = 0; cur = null; j++; }
        else if (cur === null && /[0-9]/.test(c || '')) { const d = /^\d{1,4}/.exec(t.slice(j))[0]; cur = +d; j += d.length; } else break;
      }
      v = tot + sec + (cur || 0);
    } else {
      let tot = 0, sec = 0, d = null, plain = true, n = 0;
      for (; j < t.length; j++) {
        const c = t[j];
        if (c in KD) { d = d !== null && plain ? d * 10 + KD[c] : KD[c]; n++; }
        else if (c in KU) { plain = false; sec += (d === null ? 1 : d) * KU[c]; d = null; }
        else if (c in KB && j > i) { plain = false; tot += (sec + (d || 0)) * 1e4 ** KB[c]; sec = 0; d = null; } else break;
      }
      v = tot + sec + (d || 0);
    }
    if (v >= 1e16) return out;
    out.push({ j, y: say(v).join(''), k: ar ? 0 : 2 });
    tail(k => k === '日' && v === 1 && t[i - 1] === '月' ? 'ついたち' : k === '分' && /^の[0-9一二三四五六七八九十]/.test(t.slice(j + 1)) ? say(v).join('') + 'ぶん' : withCount(v, k), ar ? 1 : 3);
    return out;
  }
  const DIGITS = /^[0-9一二三四五六七八九十百千万億兆]+$/, COUNTED = /^[0-9一二三四五六七八九十百千万億兆]+[月日時年回個枚匹冊台秒階歳円世週曲名位度番本戦勝敗点号つ]$/, ISNUM = /^[一二三四五六七八九十百千][一二三四五六七八九十百千万億兆]*[月日時年回個枚匹冊台秒階歳円世週曲名位度番本人戦勝敗点号]?$/;
  const ABC = { A: 'えー', B: 'びー', C: 'しー', D: 'でぃー', E: 'いー', F: 'えふ', G: 'じー', H: 'えいち', I: 'あい', J: 'じぇー', K: 'けー', L: 'える', M: 'えむ', N: 'えぬ', O: 'おー', P: 'ぴー', Q: 'きゅー', R: 'あーる', S: 'えす', T: 'てぃー', U: 'ゆー', V: 'ぶい', W: 'だぶりゅー', X: 'えっくす', Y: 'わい', Z: 'ぜっと' };
  // 英字・カタカナのすぐ後の10までの数と、No.・ナンバー の後は、英語で読む（iPhone8、マリオカート8、No.1）。紙の大きさ（A4・B5）はのぞく。3D、1LDK も英語
  const EN = ['', 'わん', 'つー', 'すりー', 'ふぉー', 'ふぁいぶ', 'しっくす', 'せぶん', 'えいと', 'ないん', 'てん', 'いれぶん', 'とぅえるぶ', 'さーてぃーん', 'ふぉーてぃーん', 'ふぃふてぃーん', 'しっくすてぃーん', 'せぶんてぃーん'], NO = /^(?:(no|mr|vol|ver) ?|(ナンバー|ミスター))(10|[1-9])(?![0-9])/i, NOY = { no: 'なんばー', mr: 'みすたー', vol: 'ぼりゅーむ', ver: 'ばーじょん' };
  const GREEK = {}; 'α:あるふぁ β:べーた γ:がんま δ:でるた ε:いぷしろん ζ:ぜーた η:いーた θ:しーた ι:いおた κ:かっぱ λ:らむだ μ:みゅー ν:にゅー ξ:くさい ο:おみくろん π:ぱい ρ:ろー σ:しぐま τ:たう υ:うぷしろん φ:ふぁい χ:かい ψ:ぷさい ω:おめが'.split(' ').forEach(x => { GREEK[x[0]] = x.slice(2); });
  // くずした言い方：弱え→よええ、痛え→いてえ
  const SLANG = {}; 'かけさせたてなねまめやえられわえがげざぜだでばべこけそせとてのねもめよえろれごげぞぜどでぼべ'.replace(/(.)(.)/g, (_, a, b) => { SLANG[a] = b; });

  // ---- yomi.txt ----
  // 1行目は言葉の種類の名前。次に、種類ごとの点（名前 番号:点 …）。空の行のあとは、表記、読み＋種類（1字）＋点＋前後の字の点 …（タブ区切り）
  let D = null;
  function open(text) {
    const at = text.indexOf('\n\n'), head = text.slice(0, at).split('\n'), cls = head[0].split(' '), N = cls.length, d = { cls, N, E: new Map(), len: 1, id: {}, fix: new Map(), en: new Map() };
    const size = { UL: 243, UN: 8, UE: N * 9, L1: N * NP, L2: N * NP * NP, R1: N * NP, R2: N * NP * NP, B: N * N };
    for (const k in size) d[k] = new Int16Array(size[k]);
    for (let q = 1; q < head.length; q++) {
      const [k, ...v] = head[q].split(' ');
      if (k === '=' || k === 'A') { for (const x of v) d[k === 'A' ? 'en' : 'fix'].set(...x.split(':')); continue; }   // = 一覧の読みより、こちらを使う言葉（長谷川、異邦人）　A 英字の言葉（love:らぶ）
      let p = -1;
      for (const x of v) { const c = x.indexOf(':'); p += c > 0 ? parseInt(x.slice(0, c), 36) : 1; d[k][p] = +x.slice(c + 1); }   // 番号は、前の番号との差（36進）。差が1なら省く
    }
    cls.forEach((c, i) => { d.id[c] = i; });
    d.tail = cls.map(c => { const k = c === 'Y' ? c : c.replace('Y', ''); return TAIL[k] ? set(TAIL[k]) : null; });
    d.after = cls.map(c => c === 'Y' || c === 'M' || c === 'Q' || c.length === 2 && c[1] === 'Y');
    d.noun = cls.map(c => c.length === 1 && 'NVDAZzOCcLPFHTX'.includes(c));
    for (const l of text.slice(at + 2).split('\n')) { const p = l.indexOf('\t'); if (p < 1) continue; d.E.set(l.slice(0, p), l.slice(p + 1)); if (p > d.len) d.len = p; }
    D = d;
  }
  // 表記の行を、使う時に読みほぐす
  const KEY = [0, 2, 2, 3, 3, 2, 2, 2, 2, 1];   // 前後の字の印の長さ：1 前の字、2 次の字、3 前の2字、4 次の2字、5・6 ひらがなをはさんだ前・後ろの漢字、7・8 前・次の字の種類、9 それだけ
  function entry(s) {
    const r = D.E.get(s);
    if (typeof r !== 'string') return r;
    const a = r.split('\t').map(x => {
      const p = x.split(' '), m = /^([^!-~]+)(.)(-?\d+)$/.exec(p[0]), f = p.length > 1 ? new Map() : null;
      for (let i = 1; i < p.length; i++) { const n = KEY[+p[i][0]]; f.set(p[i].slice(0, n), +p[i].slice(n)); }
      return { y: m[1], c: m[2].charCodeAt(0) - 35, w: +m[3], f };
    });
    a.over = a.some(x => D.noun[x.c]);   // 一覧の読みより、こちらを使う
    D.E.set(s, a);
    return a;
  }
  // 辞書の見出しで、一覧にも無く、上の決め方でも読み違える言葉（虻蜂取らず）。yomi-2.txt の1行が 表記・タブ・読み
  let RARE = new Map();
  function more(text) { RARE = new Map(text.split('\n').filter(l => l).map(l => l.split('\t'))); }
  const KANA = /[ぁ-ん]/;
  // 一覧の言葉のうち、数のもの（「三回」）と、送りがなを切り離しても同じ読みになるもの（「笑った」）は、使わない
  function known(s, r) {
    if (ISNUM.test(s)) return true;
    for (let k = 1; k < s.length && k < 4 && KANA.test(s[s.length - k]); k++) {
      const b = s.slice(0, -k), e = s.slice(-k), a = entry(b);
      if (!r.y.endsWith(e)) break;
      if (a && a.some(x => x.y === r.y.slice(0, -k) && !D.after[x.c] && (!D.tail[x.c] || D.tail[x.c][code(e[0])]))) return true;
    }
    return false;
  }
  // 「胸突」は むなつき。「胸突き」と書いてあれば、送りがなの き を2回読まない（「お話しましょう」の し は、する の し）
  const daku = y => { const i = 'かきくけこさしすせそたちつてとはひふへほ'.indexOf(y[0]); return i < 0 ? y : 'がぎぐげござじずぜぞだぢづでどばびぶべぼ'[i] + y.slice(1); };   // 笑い話し：はなし → ばなし
  const okuri = (s, y, c, e) => s.length > 1 && c && KANA.test(c) && y.endsWith(c) && !(c === 'し' && /[まてたなよろちそか]/.test(e || '')) && (entry(s[s.length - 1]) || []).some(v => D.tail[v.c] && D.tail[v.c][code(c)] && (y.endsWith(v.y + c) || y.endsWith(daku(v.y) + c) && (!e || !KANA.test(e) || 'がをの'.includes(e) || c !== 'み' && 'にはもでとへや'.includes(e))));
  // 文のそれぞれの字から始まる言葉の候補。find は一覧を引く関数
  function pieces(t, find) {
    const d = D, n = t.length, cd = [...t.split('')].map(code), at = i => i < 0 || i >= n ? 91 : cd[i], ch = i => at(i) === 91 && (!t[i] || t[i] === ' ') ? '^' : t[i];
    const need = [0], left = [], right = [], out = [];
    for (let i = 0; i < n; i++) need.push(need[i] + (cd[i] >= 88 ? 1 : 0));
    for (let i = 1; i <= n; i++) if (cd[i - 1] < 86) for (let q = i - 2; q >= 0 && q >= i - 6; q--) if (cd[q] >= 86) { if (cd[q] < 91) left[i] = t[q]; break; }
    for (let j = 0; j < n; j++) if (cd[j] < 86) for (let q = j + 1; q < n && q <= j + 6; q++) if (cd[q] >= 86) { if (cd[q] < 91) right[j] = t[q]; break; }
    // めずらしい言葉は、前後に漢字が続かず、送りがなでもない時だけ使う（「虻蜂取らずの結果」では使い、「早生れ」の 早生 には使わない）
    const alone = (i, j, y) => cd[i - 1] !== 88 && cd[j] !== 88 && (KANA.test(t[j - 1]) ? j - i > 3 : !KANA.test(t[j] || '') || 'はがをにのもとへでやかなだよねさじ'.includes(t[j]) && t[j] !== y.slice(-1));
    for (let i = 0; i < n; i++) {
      const l = [], p1 = at(i - 1), p2 = at(i - 2), c1 = ch(i - 1), c2 = ch(i - 2);
      const put = (j, y, c, w, f) => {
        const n1 = at(j);
        if (d.tail[c] && !d.tail[c][n1] || d.after[c] && !AFTER[p1]) return;
        let s = w + d.L1[c * NP + p1] + d.L2[(c * NP + p2) * NP + p1] + d.R1[c * NP + n1] + d.R2[(c * NP + n1) * NP + at(j + 1)];
        if (f) {
          const q1 = ch(j), q2 = ch(j + 1), K = ['1' + c1, '2' + q1, '3' + c1 + c2, '4' + q1 + q2];
          if (left[i]) K.push('5' + left[i]);
          if (right[j]) K.push('6' + right[j]);
          if (p1 > 85 && p1 < 91) K.push('7' + (p1 - 86));
          if (n1 > 85 && n1 < 91) K.push('8' + (n1 - 86));
          if (c1 === '^' && q1 === '^') K.push('9');
          for (const k of K) s += f.get(k) || 0;
        }
        l.push({ i, j, y, c, s });
      };
      if (t[i] !== ' ') for (let j = i + 1; j <= Math.min(n, i + Math.max(d.len, 24)) && t[j - 1] !== ' '; j++) {
        if (need[j] === need[i] || cd[i] === 90 && p1 === 90 || cd[j - 1] === 90 && at(j) === 90) continue;   // 英字の途中では切らない
        const s = t.slice(i, j);
        if (/^[0-9]+$/.test(s)) continue;   // 数字は numbers で読む（1,000円 の 1 だけを切り出さない）
        const a = entry(s);
        if (s === '一日' && c1 === '月') { put(j, 'ついたち', d.id[0], d.UN[3], null); continue; }
        if (a) for (const x of a) put(j, okuri(s, x.y, t[j], t[j + 1]) ? x.y.slice(0, -1) : x.y, x.c, x.w + d.UE[x.c * 9 + Math.min(8, j - i)], x.f);
        if (a && a.over) continue;
        const r = find(s);
        if (r && !(r.rare && !alone(i, j, r.y)) && !known(s, r)) { const k = r.k === 'P' ? 1 : r.k === 'L' ? 2 : 0; put(j, okuri(s, r.y, t[j], t[j + 1]) ? r.y.slice(0, -1) : r.y, d.id[['x', 'xP', 'xL'][k]], d.UL[(Math.min(8, r.f | 0) * 9 + Math.min(8, s.length)) * 3 + k], null); }
      }
      // 辞書にも一覧にも無い「毒々」などは、前の字の読みをくり返す
      if (t[i + 1] === '々' && cd[i] === 88 && !entry(t.slice(i, i + 2)) && !find(t.slice(i, i + 2))) for (const x of entry(t[i]) || []) if (!d.tail[x.c]) put(i + 2, x.y + x.y, x.c, x.w + d.UE[x.c * 9 + 2], null);
      // 数と、それに付く数え方。数え方まで合う時は、数字だけの読みは使わない
      const Q = numbers(t, i), whole = Q.some(q => q.k & 1 && COUNTED.test(t.slice(i, q.j)));
      if (whole) for (let q = l.length - 1; q >= 0; q--) if (DIGITS.test(t.slice(i, l[q].j))) l.splice(q, 1);
      const m1 = /^(1[0-7]|[1-9])(?![0-9])/.exec(t.slice(i)), v1 = m1 ? +m1[1] : 0, w1 = t.slice(0, i), eng = v1 && (p1 === 90 ? (v1 < 11 ? !/(^|[^A-Za-z])[AB]$/.test(w1) : /[A-Za-z]{4}$/.test(w1)) : (p1 === 86 || p1 === 87) && v1 < 11 || /^(?:[2-4]D(?![a-z])|1L?DK)/.test(t.slice(i)));
      for (const q of Q) if (!whole || q.k & 1) put(q.j, eng && !q.k ? EN[v1] : q.y, d.id[0], d.UN[q.k], null);
      if (p1 !== 90) {
        const m = NO.exec(t.slice(i));
        if (m) put(i + m[0].length, (m[1] ? NOY[m[1].toLowerCase()] : hira(m[2])) + EN[m[3]], d.id.E, d.UN[4] + 90, null);
      }
      // 英字の言葉。表に無い大文字は、1字ずつ読む（4字以上で母音があるものは、言葉かもしれないので読まない）
      if (p1 !== 90 && cd[i] === 90) {
        const wi = /^[A-Za-z]+(?:-[A-Za-z]+)+/.exec(t.slice(i)), one = wi && d.en.get(wi[0].replace(/-/g, '').toLowerCase());   // Wi-Fi
        if (one) put(i + wi[0].length, one, d.id.E, d.UN[4] + 60, null);
        const w = /^[A-Za-z]+(?:'[A-Za-z]+)*/.exec(t.slice(i))[0], up = w === w.toUpperCase(), e = w.length > 1 && (d.fix.get(w) || !(up && w.length < 4 && find(w)) && d.en.get(w.toLowerCase()));
        if (e || w === 'a') put(i + w.length, w === 'a' ? 'あ' : e === 'ざ' && /^ [aeio]/i.test(t.slice(i + 3)) ? 'じ' : e, d.id.E, d.UN[4] + 30, null);   // the end は じえんど
        else if (w !== 'w' && (w.length === 1 || up && (w.length < 4 || w.length < 6 && !/[AEIOU]/.test(w)))) put(i + w.length, w.toUpperCase().split('').map(c => ABC[c]).join(''), d.id.E, d.UN[4], null);
      }
      out.push(l);
    }
    return out;
  }
  // 点の合計がいちばん高い区切り方
  function best(t, find) {
    const d = D, n = t.length, T = pieces(t, find), S = Array.from({ length: n + 1 }, () => new Map()), ga = i => /[0-9一-十何数百千]/.test(t[i - 1] || '') ? 'か' : 'が';
    const add = (j, c, s, b, g, y, bad) => { const o = S[j].get(c); if (!o || s > o.s) S[j].set(c, { c, s, b, g, y, bad }); };
    S[0].set(-1, { c: -1, s: 0, b: null, g: null, y: '', bad: 0 });
    for (let i = 0; i < n; i++) for (const o of S[i].values()) {
      const k = code(t[i]);
      if (k < 88) add(i + 1, -1, o.s, o, null, /[ヶヵ]/.test(t[i]) ? ga(i) : hira(t[i]), o.bad);
      else if (/[ \-'&.,+]/.test(t[i])) add(i + 1, -1, o.s - 1, o, null, t[i] === '&' ? 'あんど' : t[i] !== '+' ? '' : /^[0-9]\+[0-9]/.test(t.slice(i - 1)) ? 'たす' : 'ぷらす', o.bad);
      else if (GREEK[t[i].toLowerCase()]) add(i + 1, -1, o.s - 1, o, null, GREEK[t[i].toLowerCase()], o.bad);
      else if (t[i] === '〆') add(i + 1, -1, o.s - 40, o, null, 'しめ', o.bad);
      else add(i + 1, -1, o.s - 200, o, null, '', o.bad + 1);
      for (const g of T[i]) add(g.j, g.c, o.s + g.s + (o.c >= 0 ? d.B[o.c * d.N + g.c] : 0), o, g, g.y, o.bad);
    }
    let top = null, y = '';
    for (const o of S[n].values()) if (!top || o.s > top.s) top = o;
    const path = [];
    for (let o = top; o.b; o = o.b) path.unshift(o);
    for (const o of path) y += o.g && o.g.c === d.id.i && /[えぇ]/.test(t[o.g.j] || '') ? o.y.slice(0, -1) + (SLANG[o.y.slice(-1)] || o.y.slice(-1)) : o.y;
    return { y, ok: !top.bad, path, s: top.s };
  }

  // 字の形をそろえる：全角の英数字は半角に、のばす「〜」は「ー」に、くり返しの「ゝ」は前の字に、昔の字は今の字に、記号は間（空白）に
  const SAME = { 髙: '高', 﨑: '崎', 𠮷: '吉', 栁: '柳', 邉: '辺', 邊: '辺', 濵: '浜', 德: '徳', 桒: '桑', 槗: '橋', '℃': '度' };
  const plain = s => s.replace(/髙|﨑|𠮷|栁|邉|邊|濵|德|桒|槗|℃/g, c => SAME[c]).replace(/[Ⅰ-Ⅻⅰ-ⅻ]/g, c => (c.charCodeAt(0) - 0x215F) % 16).replace(/[\ud83c-\ud83e][\udc00-\udfff]/g, ' ').normalize('NFKC')
    .replace(/([ぁ-ゖァ-ヶ])([ゝゞヽヾ])/g, (_, a, b) => { const c = a.normalize('NFD')[0], g = (c + '\u3099').normalize('NFC'); return a + (/[ゞヾ]/.test(b) && g.length === 1 ? g : c); })
    .replace(/([一-龠々ぁ-んァ-ヶー])ん家(?![一-龠])/g, '$1んち').replace(/([0-9一二三四五六七八九十百千何数])[ヵケカか箇](?=[月所国年条])/g, '$1ヶ').replace(/\$([0-9][0-9,.]*)/g, '$1ドル').replace(/¥([0-9][0-9,.]*)/g, '$1円')
    .replace(/([ぁ-ゖァ-ヶー])[〜~]+/g, '$1ー').replace(/[,.](?![0-9])|(^|[^0-9])[,.]/g, '$1 ').replace(/[^ぁ-ゖァ-ヶー一-鿿々〆〇0-9A-Za-zΑ-Ωα-ω%\-'&.,+㐀-䶿豈-﫿\ud840-\ud88f\udc00-\udfff]+/g, ' ').trim();
  // 数字を漢数字に：24の瞳 → 二十四の瞳（一覧を引く時だけ）
  const counted = s => numbers(s, 0).some(q => q.j === s.length);   // 全体が数と数え方だけのもの（2分、800万）は、一覧の 二分・八百万 とは別の言葉
  const kan = s => s.replace(/[0-9]+/g, m => m.length > 4 || m[0] === '0' ? m : [...m].map((c, i) => { const u = ['', '十', '百', '千'][m.length - 1 - i]; return c === '0' ? '' : (c === '1' && u ? '' : '〇一二三四五六七八九'[+c]) + u; }).join(''));
  // ヴ は ば行 に（engine.js の hira と同じ）
  const vu = y => y.replace(/ゔ([ぁぃぇぉ])/g, (_, c) => 'ばびべぼ'['ぁぃぇぉ'.indexOf(c)]).replace(/ゔ/g, 'ぶ');
  // 打った言葉の読み。sure は、一覧にある読みやかなのとおりで、確かなもの。ok が false は、読めない字があったもの
  function read(db, text) {
    const at = w => { const i = db.map.get(w); return i === undefined ? null : db.rows[i]; };
    const t = text.replace(/[\s・、。,.!！?？「」『』]/g, ''), p = plain(text), fix = D.fix.get(p);
    if (/^[ぁ-ゖァ-ヶー]+$/.test(t)) return { y: vu(hira(t)), sure: true };
    if (fix) return { y: fix, sure: true };
    const whole = at(text.trim()) || at(t) || /[0-9]/.test(p) && !counted(p) && at(kan(p)), rare = RARE.get(p);
    if (whole) return { y: whole.y, sure: true };
    if (rare) return { y: rare, sure: true };
    // 言い回しの一覧は、読みの材料には使わない。英字は、大文字・小文字のちがいも引く
    const find = s => {
      const ok = w => { const r = at(w); return r && r.k !== 'I' && r.k !== 'R' ? r : null; }, r = ok(s), fix = s.length > 1 && D.fix.get(s), y = !r && s.length > 1 && (fix || RARE.get(s));
      if (r) return fix ? { y: fix, f: r.f, k: r.k } : r;
      if (y) return { y, f: 0, k: '', rare: true };
      if (/^[A-Za-z][A-Za-z'&.\-]+$/.test(s)) return D.en.has(s.toLowerCase()) ? null : ok(s.toLowerCase()) || ok(s.toUpperCase()) || ok(s[0].toUpperCase() + s.slice(1).toLowerCase());
      return /[0-9]/.test(s) && /[一-龠]/.test(s) && !counted(s) ? ok(kan(s)) : null;
    };
    const r = best(p, find);
    return { y: vu(r.y), sure: false, ok: r.ok };
  }
  root.Yomi = { open, more, read, best, plain, hira, numbers, entry, get data() { return D; } };
})(globalThis);
