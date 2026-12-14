# 教材の書き方

`content/<トピックID>/<ページID>.yaml` を追加すると，メニュー，検索，数式の分解，ページ間のリンクが生成されます．トピックの順番は [topics.yaml](topics.yaml) で指定します．

## 既存の式をページにする

まず `rg '^  [a-zA-Z0-9]+:' content -g '*.yaml'` などで定義を探します．例えば [gae.yaml](rl/gae.yaml) の `delta` を独立したページにするには，次の内容を `content/rl/td-error.yaml` に保存します．

```yaml
page:
  name: TD誤差
  english: Temporal Difference Error
  order: 25
  root: delta
  legend: [reward, gamma, value]
```

これだけでGAEのTD誤差から新しいページへ移動でき，移動先からGAEの該当箇所へ戻れます．定義と実装例は `gae.yaml` にあるものを使います．同じ主式には1ページを割り当てます．

## 新しい式を追加する

[内積](linear/dot-product.yaml) が短い例です．ページ，式，コードを1つのYAMLにまとめます．以下は `content/nn/relu.yaml` にそのまま保存できる例です．

```yaml
page:
  name: ReLU
  english: Rectified Linear Unit
  order: 40
  root: relu
  legend: [reluInput]

formulas:
  relu:
    name: 正規化線形関数
    symbol: '\operatorname{ReLU}'
    formula: '@self(@reluInput)=\max(0,@reluInput)'
    text: 負の入力を0にし，正の入力はそのまま返します．
    keywords: 活性化関数 ランプ関数

  reluInput:
    name: 入力
    symbol: 'x'
    text: 各要素に独立に関数を適用します．

example:
  torch: |
    import torch

    def relu(x):  # @reluInput
        return torch.relu(x)  # @relu
  scratch: |
    import torch

    def relu(x):  # @reluInput
        return torch.where(x > 0, x, 0.0)  # @relu
  sample: |
    x = torch.tensor([-1., 0., 2.])
    print(relu(x))
```

- **ページ**　ファイル名は英小文字で始め，英小文字，数字，ハイフンを使います．`order` の小さい順に並びます．`legend` は主式に現れる1〜4項で，先頭が初期選択です．共有部品だけのファイルでは `page` を省略できます．[方策の例](rl/policy.yaml)
- **数式ID**　全教材で一意の英数字を使い，英字で始めます．`self` は予約語です．名前や記号が同じでも意味が異なる場合は区別します．例えばPPOのクリップ幅とLayerNormの安定化項は別の量です．
- **式の組み立て**　`symbol` が他の式から挿入されるTeX，`formula` が選択時の展開式です．`formula` を省くと `symbol` を表示します．長い項には一覧用の `short` も指定できます．TeXはシングルクォートで囲みます．
- **コード**　`torch` と `scratch` はそれぞれ単独で動く実装にします．末尾の `# @id` が選択と連動し，表示とコピー時には取り除かれます．`# @id1 @id2` で複数項を対応付けられます．`sample` は両方で使う入力例で，結果を `print` します．

## 参照とリンク

[PPOの例](rl/ppo.yaml)のように `page.paper` に `title` と `url` を指定すると，見出しに「原論文」リンクが付きます．arXivの概要ページを優先し，なければ著者や出版社の公開ページ，DOIのHTTPSリンクを使います．手法の基礎となった研究には `label: 基礎論文` を添えます．該当する論文がなければ `paper` を省略します．

| 記法 | 動作 |
| --- | --- |
| `@adv` | 共通定義の記号を挿入し，クリックで展開します．別ファイルのIDも使えます． |
| `@self` | `formula` にその項自身の `symbol` を挿入します． |
| `@delta{\delta_{t+\ell}}` | 添字など，その場所での表記だけを変更します．説明とコードは `delta` を共有します． |
| `\allowbreak` | 狭い画面での改行位置を示します．[PPO](rl/ppo.yaml)の式が例です． |
| `related: [softmax]` | 数式の一部として参照せずに，関連するページの主式IDにリンクします． |

`symbol` の中にも参照を書けます．例えばPPOの `@raw` は `@ratio\,@adv` に展開されます．`adv` はGAEの主式なので，GAEページへのリンクと，GAEからPPOへの逆向きのリンクが自動で付きます．`related` への重複登録は不要です．

選択した項に独立ページがあれば，その項を定義したファイルの実装を表示します．それ以外は表示中のページでタグ付けした行を優先し，該当行がなければ定義元の実装を使います．

追加後はリポジトリ直下で `npm run check` を実行します．`npm run dev` ではYAMLの変更も再読み込みされます．

