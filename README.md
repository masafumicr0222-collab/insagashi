# 韻さがし

韻を踏める実在の言葉を探すページ。検索はすべてブラウザの中で動く。

https://masafumicr0222-collab.github.io/insagashi/

## 公開のしかた

1. GitHub で公開（Public）リポジトリを作る
2. リポジトリの Settings → Pages → Source を「GitHub Actions」にする
3. このフォルダを push する

`https://ユーザー名.github.io/リポジトリ名/` で開けるようになる。

## 自動更新

毎月2日の3時23分ごろ（日本時間）に `.github/workflows/update.yml` が動いて、次のことをする。

- 最新の JMdict を取ってきて、新しい語を足す
- ネット用語辞書に新しく載った語を `data/slang-candidates.txt` に書き出す（単語リストには入れない）
- 結果を `data/log.md` に記録して、ページを公開し直す

すぐ動かしたいときは、Actions の画面で「単語リストの更新と公開」を選んで Run workflow を押す。

## スラングやミームを足す

`data/slang.csv` に `単語,ひらがなの読み` を1行書いて push する。

    ドパガキ,どぱがき

候補は `data/slang-candidates.txt` から写せる。

## 韻の判定

`site/engine.js` が、読みを母音の並びに直して比べる。細かい条件と例外は、同じファイルの説明にある。

- きっちり：先頭の母音と最後の2母音が同じで、途中のずれが上限まで。上限は母音6つまでの言葉が1音分で、そこから母音が1つ増えるごとに半音分ずつ増える
- ゆるめ：先頭の母音と最後の2母音が同じ
- ずれの数え方：余った「い・う」は0.5、「あ・え・お」は1、「ん・っ・伸ばし」の付く音は1.3。別の母音に替わると1.4（「お」と「う」、「え」と「い」は0.7）
- 数えない音：ん・っ・ー と、同じ母音の伸ばし
- 飛ばせる音：無声化する「い・う」、外来語で足された母音（ク・ス・ト・ド・チ・ジ など）、「メント」のメ、「あい・おい・うい」の い。「〜リー」「〜ラル」などの前の弱い母音は「ゆるめ」だけ

## 設定

JMdict から消えた語は残していて、一覧は `data/jmdict-gone.txt` にある。外すなら `tools/build.py` の `DROP_REMOVED` を `True` にする。

## 手元で動かす

    pip install -r requirements.txt
    python tools/build.py
    python -m http.server -d _site

## ライセンス

単語リストは CC BY-SA 4.0。出典と条件の全文は `site/licenses.txt`。
