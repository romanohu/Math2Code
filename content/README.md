# 教材の書き方

`content/<トピックID>/<ページID>.yaml` を追加すると，メニュー，検索，数式の分解，ページ間のリンクが生成される．トピックの順番は [topics.yaml](topics.yaml) で指定する．分野の先頭に `divider: true` を付けると，直前に区切りが入る．

## 既存の式をページにする

まず `rg '^  [a-zA-Z0-9]+:' content -g '*.yaml'` などで定義を探す．例えば [TD誤差](rl/td-error.yaml) では [gae.yaml](rl/gae.yaml) の `delta` を次のように参照している．

```yaml
page:
  name: TD誤差
  english: Temporal Difference Error
  order: 15
  root: delta
  legend: [reward, gamma, value]
```

これだけでGAEのTD誤差から新しいページへ移動でき，移動先からGAEの該当箇所へ戻れる．定義と実装例は `gae.yaml` にあるものを使う．同じ主式には1ページを割り当てる．

## 新しい式を追加する

解説は常体で書き，句読点には「，」「．」を使う．

[内積](linear/dot-product.yaml) が短い例である．ページ，式，コードを1つのYAMLにまとめる．例えば `content/activation/relu6.yaml` を作るときは，[ReLU](activation/relu.yaml) の `relu` と `actX` を再利用できる．

```yaml
page:
  name: ReLU6
  english: Capped Rectified Linear Unit
  order: 11
  root: relu6
  legend: [relu, actX]

formulas:
  relu6:
    name: 上限付きReLU
    symbol: '\operatorname{ReLU6}'
    formula: '@self(@actX)=\min(6,@relu(@actX))'
    text: ReLUの出力が6を超えたら6に切り詰める．

example:
  torch: |
    import torch
    import torch.nn.functional as F

    def relu6(x):  # @actX
        return F.relu6(x)  # @relu6 @relu
  scratch: |
    import torch

    def relu6(x):  # @actX
        positive = torch.where(x > 0, x, 0.0)  # @relu
        return torch.where(positive < 6, positive, 6.0)  # @relu6
  sample: |
    x = torch.tensor([-1., 2., 8.])
    print(relu6(x))
```

- **ページ**　ファイル名は英小文字で始め，英小文字，数字，ハイフンを使う．`order` の小さい順に並ぶ．前提になる概念を先に置き，難易度が近い手法は発表年を目安にする．`legend` は主式に現れる1〜4項で，先頭の項と主式が同じ実装例を使う場合はその項を，別の実装例を使う場合は主式を最初に表示する．共有部品だけのファイルでは `page` を省略できる．[方策の例](rl/policy.yaml)
- **数式ID**　全教材で一意の英数字を使い，英字で始める．`self` は予約語である．名前や記号が同じでも意味が異なる場合は区別する．例えばPPOのクリップ幅とLayerNormの安定化項は別の量である．
- **式の組み立て**　`symbol` が他の式から挿入されるTeX，`formula` が選択時の展開式である．`formula` を省くと `symbol` を表示する．長い項には一覧用の `short` も指定できる．TeXはシングルクォートで囲む．
- **コード**　`torch` と `scratch` はそれぞれ単独で動く実装にする．末尾の `# @id` が選択と連動し，表示とコピー時には取り除かれる．`# @id1 @id2` で複数項を対応付けられる．`sample` は両方で使う入力例で，結果を `print` する．

## 参照とリンク

[PPOの例](rl/ppo.yaml)のように `page.paper` に `title` と `url` を指定すると，見出しに「原論文」リンクが付く．arXivの概要ページを優先し，なければ著者や出版社の公開ページ，DOIのHTTPSリンクを使う．手法の基礎となった研究には `label: 基礎論文` を添える．論文に先立つ提案者の解説や講義資料には `label: 原典` を使う．該当する資料がなければ `paper` を省略する．

| 記法 | 動作 |
| --- | --- |
| `@adv` | 共通定義の記号を挿入し，クリックで展開する．別ファイルのIDも使える． |
| `@self` | `formula` にその項自身の `symbol` を挿入する． |
| `@delta{\delta_{t+\ell}}` | 添字など，その場所での表記だけを変更する．説明とコードは `delta` を共有する． |
| `\allowbreak` | 狭い画面での改行位置を示す．[PPO](rl/ppo.yaml)の式が例である． |
| `related: [softmax]` | 数式の一部として参照せずに，関連するページの主式IDにリンクする． |
| `paper: '@attention'` | 同じ論文を使う場合，論文名とURLを定義したページの主式IDを参照する． |

`symbol` の中にも参照を書ける．[GroupNorm](nn/group-norm.yaml) の `@grpScale` のように，分母や根号をまとめて選べる項として定義し，その中で分散や定数を参照する．

例えばPPOの `@raw` は `@ratio\,@adv` に展開される．`adv` はGAEの主式なので，GAEページへのリンクと，GAEからPPOへの逆向きのリンクが自動で付く．`related` への重複登録は不要である．

選択した項に独立ページがあれば，その項を定義したファイルの実装を表示する．それ以外は表示中のページでタグ付けした行を優先し，該当行がなければ定義元の実装を使う．

追加後はリポジトリ直下で `npm run check` を実行する．PyTorchが使える環境では `python scripts/check_examples.py` で両実装の出力を比較できる．`npm run dev` ではYAMLの変更も再読み込みされる．

