"""韻さがしの単語リストを作る。

  python tools/build.py            手元の data/ だけで _site/ を作る
  python tools/build.py --update   JMdict とネット用語辞書の最新版を取ってきて data/ も更新する

data/words-1〜3.csv   元の単語リスト（word,yomi,known,kind,src）。src の J は JMdict だけに載っている語
data/jmdict-added.csv 更新のときに JMdict から足した語。自動で増える
data/hyakka.csv       ニコニコ大百科とピクシブ百科事典の両方に載っている語（2026-08-20 版。src は N）。自動では増えない
data/slang.csv        スラングとミーム（word,yomi,known）。手で足すのはここ。known は省略すると 40
data/people.csv       人名（word,yomi,known）。手で足す。ページの「人名」のチェックで隠せる
data/phrases.csv      言い回し（word,yomi,known）。ページの「言い回し」にチェックを入れた時だけ読み込む。自動では増えない
data/rough.csv        言い回しのうち、下品な言葉や人をけなす言葉（word,yomi,known）。ページの「きつい言葉」にチェックを入れた時だけ読み込む
data/wiki.txt         日本語版ウィキペディアに同じ題名の記事がありそうな語（1行に1語）。検索結果のリンク先を決める。更新のときに作り直す
data/slang-candidates.txt  ネット用語辞書に新しく載った語の候補。自動では単語リストに入らない
"""
import argparse, bz2, collections, csv, datetime, gzip, hashlib, io, json, math, os, re, shutil, tarfile, unicodedata, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA, SITE, OUT = ROOT / 'data', ROOT / 'site', ROOT / '_site'
JMDICT_API = 'https://api.github.com/repos/scriptin/jmdict-simplified/releases/latest'
NICO_URL = 'https://raw.githubusercontent.com/GoodLight999/dic-nico-intersection-pixiv/master/public/dic-nico-intersection-pixiv-google.txt'
WIKI_URL = 'https://raw.githubusercontent.com/utuhiro78/mozcdic-ut-jawiki/main/mozcdic-ut-jawiki.txt.bz2'
# 最新の JMdict から消えた語をどうするか。False なら残して件数だけ記録する
DROP_REMOVED = False

FUNC = {'prt', 'aux', 'aux-v', 'aux-adj', 'conj', 'cop', 'suf', 'pref', 'n-suf', 'n-pref', 'ctr', 'unc'}   # 助詞や接尾辞など、単独で使わない語
KANA = re.compile('^[ぁ-ゖー]+$')
hira = lambda s: ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in s)   # engine.js の hira と同じ
def yomi(s):
    s = hira(s)
    for a, b in (('ゔぁ', 'ば'), ('ゔぃ', 'び'), ('ゔぇ', 'べ'), ('ゔぉ', 'ぼ'), ('ゔ', 'ぶ')): s = s.replace(a, b)
    return s
key = lambda s: hira(re.sub(r'[・ー\s!！?？。、…〜~☆★♪「」（）()]', '', s)).lower()   # 表記のゆれをまとめる
clamp = lambda x, a, b: max(a, min(b, x))


def read_words(path):
    if not path.exists(): return []
    with open(path, encoding='utf8', newline='') as f:
        return [dict(w=r['word'], y=r['yomi'] or hira(r['word']), f=int(r['known']), k=r['kind'], src=r['src']) for r in csv.DictReader(f)]


def read_hand(name):
    """手で足す表（slang.csv、people.csv、phrases.csv、rough.csv）を読む"""
    out = []
    for line in (DATA / name).read_text(encoding='utf8').splitlines():
        if not line.strip() or line.startswith('#'): continue
        p = [x.strip() for x in line.split(',')]
        y = yomi(p[1] if len(p) > 1 and p[1] else p[0])
        if not KANA.match(y): raise SystemExit(f'{name}: 読みがひらがなでない: {line}')
        out.append((p[0], y, int(p[2]) if len(p) > 2 and p[2] else 40))
    return out


def get(url, token=None):
    h = {'User-Agent': 'insagashi-build'}
    if token: h['Authorization'] = 'Bearer ' + token
    with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=300) as r: return r.read()


def load_jmdict(path):
    if path: raw = Path(path).read_bytes()
    else:
        rel = json.loads(get(JMDICT_API, os.environ.get('GITHUB_TOKEN')))
        url = next(a['browser_download_url'] for a in rel['assets'] if re.match(r'jmdict-eng-\d.*\.json\.tgz$', a['name']))
        raw = get(url)
    with tarfile.open(fileobj=io.BytesIO(raw)) as t:
        d = json.load(t.extractfile(next(m for m in t if m.name.endswith('.json'))))
    if len(d['words']) < 150000: raise SystemExit(f"JMdict の語数が少なすぎる: {len(d['words'])}")
    return d


def scorer():
    from fugashi import Tagger
    from wordfreq import get_frequency_dict
    fd, tg = get_frequency_dict('ja', 'best'), Tagger()
    z = lambda t: math.log10(fd[t] * 1e9) if t in fd else 0
    skip = {'助詞', '助動詞', '補助記号', '接尾辞', '接頭辞', '記号'}
    def score(s, common):
        zs = [z(x.surface) for x in tg(s) if x.feature.pos1 not in skip] or [0]
        F = clamp((min(zs) - 1.8) * 1.9, 0, 7.5)
        if s in fd: F = max(F, clamp((z(s) - 1.2) * 1.9, 0, 7.5))
        return int(round(clamp(.55 * F + .4 + (1 if common else 0), 1.1, 8) * 10))
    return score


def update_jmdict(words, added, path):
    d = load_jmdict(path)
    everything = {key(k['text']) for w in d['words'] for k in w['kanji'] + w['kana']}
    gone = [r['w'] for r in words + added if r['src'] == 'J' and key(r['w']) not in everything]
    if DROP_REMOVED:
        g = set(gone); words[:] = [r for r in words if r['src'] != 'J' or r['w'] not in g]; added[:] = [r for r in added if r['w'] not in g]
    have = {key(r['w']) for r in words + added}; per = collections.Counter(r['y'] for r in words + added)
    score, new = scorer(), []
    for w in d['words']:
        misc = {m for s in w['sense'] for m in s['misc']}
        if misc & {'arch', 'obs', 'rare'}: continue
        if {p for s in w['sense'] for p in s['partOfSpeech']} <= FUNC: continue
        if any(key(k['text']) in have for k in w['kanji'] + w['kana']): continue
        ks = [k for k in w['kana'] if not set(k['tags']) & {'sk', 'ok', 'ik'}]
        if not ks: continue
        k = ks[0]
        kj = [q for q in w['kanji'] if not set(q['tags']) & {'sK', 'iK', 'rK', 'oK'} and ('*' in k['appliesToKanji'] or q['text'] in k['appliesToKanji'])]
        s = k['text'] if not kj or 'uk' in misc else kj[0]['text']
        y = yomi(k['text'])
        if ',' in s or not KANA.match(y) or not 3 <= len(y) <= 20 or not re.search(r'[^\W\d_]', s): continue
        if per[y] >= (30 if len(y) <= 4 else 3): continue
        f = score(s, k['common'] or any(q['common'] for q in kj))
        if misc & {'net-sl', 'sl', 'm-sl'}: f = max(f, 30)
        new.append(dict(w=s, y=y, f=f, k='', src='J')); per[y] += 1; have.add(key(s))
    added += new
    return d['dictDate'], new, gone


def update_nico(path, have):
    """新しく載った語のうち、言い回しと造語らしいものだけを候補ファイルに書く"""
    from fugashi import Tagger
    tg = Tagger(); raw = Path(path).read_bytes() if path else get(NICO_URL)
    lines = raw.decode('utf8').splitlines()
    date = next((l.split('createdAt:')[1].strip()[:10] for l in lines if 'createdAt:' in l), '?')
    items = {p[1]: yomi(p[0]) for p in (l.split('\t') for l in lines if not l.startswith('#')) if len(p) >= 2}
    if len(items) < 50000: raise SystemExit(f'ネット用語辞書の語数が少なすぎる: {len(items)}')
    seen_file = DATA / 'nico-seen.txt.gz'
    seen = set(gzip.decompress(seen_file.read_bytes()).decode('utf8').split('\n')) if seen_file.exists() else set()
    coined = re.compile(r'(厨|民$|勢$|垢|乙$|草$|不可避|豚$|キッズ|おじさん|おばさん|ニキ|ネキ|構文|炎上|推し|オタク|ガチ|クソ|糞|沼|課金|フラグ|デレ|ミーム|コラ$|レス$|スレ$|アンチ|脳$|煽|中毒|警察$|語録|顔$|案件|ニート|ぼっち|非モテ|童貞|廃人|ゲー$|詐欺|難民|飯$|テロ$|症候群|現象|虐)')
    cand = []
    for s, y in items.items():
        if s in seen or key(s) in have or not KANA.match(y) or not 3 <= len(y) <= 22 or re.fullmatch('[ -~]+', s): continue
        t = tg(re.sub(r'[!！?？。、…~〜ー☆★♪\s」）)]+$', '', s))
        if not t: continue
        l = t[-1].feature
        talk = len(t) >= 2 and len(y) >= 4 and (l.pos1 in ('助動詞', '感動詞', '動詞', '形容詞') or (l.pos1 == '助詞' and l.pos2 in ('終助詞', '接続助詞')))
        if talk or coined.search(s): cand.append((s, y))
    seen_file.write_bytes(gzip.compress('\n'.join(sorted(seen | set(items))).encode('utf8'), mtime=0))
    if cand:
        with open(DATA / 'slang-candidates.txt', 'a', encoding='utf8') as f:
            f.write(f'\n# {date} 版で増えた候補。入れたい行を slang.csv に写す\n' + ''.join(f"{s.replace(',', '、')},{y}\n" for s, y in cand))
    return date, len(cand)


def update_wiki(path, names):
    """names のうち、ウィキペディアの見出しにもある語を data/wiki.txt に書く。見出しの一覧は全角英数を半角にしてあるので、そろえて比べる"""
    raw = Path(path).read_bytes() if path else get(WIKI_URL)
    titles = {p[4] for p in (l.split('\t') for l in bz2.decompress(raw).decode('utf8').splitlines()) if len(p) > 4}
    if len(titles) < 1000000: raise ValueError(f'ウィキペディアの見出しが少なすぎる: {len(titles)}')
    norm = lambda s: unicodedata.normalize('NFKC', s).replace('~', '〜')
    hit = sorted({s for s in names if s in titles or norm(s) in titles})
    (DATA / 'wiki.txt').write_text('\n'.join(hit) + '\n', encoding='utf8')
    return len(hit)


def merge(words, added, slang, people):
    rows = [dict(r) for r in words + added]; at = {(r['w'], r['y']): r for r in rows}
    for kind, hand in (('', slang), ('P', people)):
        for s, y, f in hand:
            if (s, y) in at: at[s, y]['f'] = max(at[s, y]['f'], f)
            else: r = dict(w=s, y=y, f=f, k=kind, src=''); rows.append(r); at[s, y] = r
    return rows


def write_site(rows, extra, meta):
    if OUT.exists(): shutil.rmtree(OUT)
    shutil.copytree(SITE, OUT)
    part = {1: [], 2: [], 3: []}; wiki = set((DATA / 'wiki.txt').read_text(encoding='utf8').split('\n')); mark = lambda s: ',1' if s in wiki else ''   # 5列目。記事がありそうな語だけ 1
    for r in rows: part[1 if r['f'] >= 32 else 2 if r['f'] >= 19 else 3].append(r)
    for i, rs in part.items():
        rs.sort(key=lambda r: -r['f'])
        (OUT / f'words-{i}.csv').write_text('word,yomi,known,kind\n' + ''.join(f"{r['w']},{'' if hira(r['w']) == r['y'] else r['y']},{r['f']},{r['k']}{mark(r['w'])}\n" for r in rs), encoding='utf8')
    have = {r['w'] for r in rows}
    for name, kind, phrases in extra:
        ps = sorted((p for p in phrases if p[0] not in have), key=lambda p: -p[2])   # ほかの表にもある言葉は、そちらだけに出す
        (OUT / name).write_text('word,yomi,known,kind\n' + ''.join(f"{s},{'' if hira(s) == y else y},{f},{kind}{mark(s)}\n" for s, y, f in ps), encoding='utf8')
    man = str(len(rows) // 10000)
    ver = hashlib.sha256(b''.join((OUT / n).read_bytes() for n in ('moto.js', 'engine.js', 'worker.js'))).hexdigest()[:8]   # プログラムを変えたときだけ変わる番号
    for name in ('index.html', 'licenses.txt'):
        p = OUT / name; t = p.read_text(encoding='utf8')
        for a, b in (('{{語数}}', man), ('{{版}}', ver), ('{{JMdict版}}', meta['jmdict']), ('{{更新日}}', meta['updated'])): t = t.replace(a, b)
        p.write_text(t, encoding='utf8')


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--update', action='store_true')
    ap.add_argument('--jmdict', help='手元の jmdict-eng-*.json.tgz を使う'); ap.add_argument('--nico', help='手元のネット用語辞書を使う'); ap.add_argument('--wiki', help='手元の mozcdic-ut-jawiki.txt.bz2 を使う')
    a = ap.parse_args()
    words = [r for name in ('words-1', 'words-2', 'words-3', 'hyakka') for r in read_words(DATA / f'{name}.csv')]; n = len(words)
    added = read_words(DATA / 'jmdict-added.csv'); slang, people = read_hand('slang.csv'), read_hand('people.csv'); phrases, rough = read_hand('phrases.csv'), read_hand('rough.csv')
    meta = json.loads((DATA / 'meta.json').read_text(encoding='utf8'))
    if a.update:
        jd, new, gone = update_jmdict(words, added, a.jmdict)
        have = {key(r['w']) for r in words + added} | {key(s) for s, _, _ in slang + people}
        nd, nc = update_nico(a.nico, have)
        with open(DATA / 'jmdict-added.csv', 'w', encoding='utf8', newline='') as f:
            f.write('word,yomi,known,kind,src\n' + ''.join(f"{r['w']},{'' if hira(r['w']) == r['y'] else r['y']},{r['f']},{r['k']},{r['src']}\n" for r in added))
        (DATA / 'jmdict-gone.txt').write_text('\n'.join(gone) + '\n', encoding='utf8')
        today = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).date().isoformat()
        meta = dict(updated=today, jmdict=jd, nico=nd)
        (DATA / 'meta.json').write_text(json.dumps(meta, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    rows = merge(words, added, slang, people)
    if a.update or a.wiki:
        try: print('ウィキペディアに記事がありそうな語', update_wiki(a.wiki, [r['w'] for r in rows] + [p[0] for p in phrases + rough]))
        except Exception as e: print('ウィキペディアの見出しを取り込めなかった。前の data/wiki.txt を使う:', e)   # リンク先が決まらないだけなので、更新は続ける
    write_site(rows, [('phrases.csv', 'I', phrases), ('rough.csv', 'R', rough)], meta)
    if a.update:
        line = f"- {meta['updated']}：{len(rows)}語。JMdict {jd} 版から {len(new)}語を追加、消えていた語 {len(gone)}（{'外した' if DROP_REMOVED else '残した'}）。スラングの候補 {nc}（辞書は {nd} 版）\n"
        with open(DATA / 'log.md', 'a', encoding='utf8') as f: f.write(line)
        print(line, end='')
    print(f'元 {n} / JMdict追加 {len(added)} / スラング {len(slang)} / 人名 {len(people)} / 合計 {len(rows)}。ほかに言い回し {len(phrases)}、きつい言葉 {len(rough)}')


if __name__ == '__main__': main()
