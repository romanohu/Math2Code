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

[内積](linear/dot-product.yaml) が短い例である．ページ，式，コードを1つのYAMLにまとめる．例えば [ReLU6](activation/relu6.yaml) は [ReLU](activation/relu.yaml) の `@relu` と `@actX` を再利用している．

- **ページ**　ファイル名は英小文字で始め，英小文字，数字，ハイフンを使う．`order` の小さい順に並ぶ．前提になる概念を先に置き，難易度が近い手法は発表年を目安にする．ページを開くと，`root` で指定した式全体の解説と実装を最初に表示する．`legend` には主式に現れる1〜4項を指定する．共有部品だけのファイルでは `page` を省略できる．[方策の例](rl/policy.yaml)
- **数式ID**　全教材で一意の英数字を使い，英字で始める．`self` は予約語である．名前や記号が同じでも意味が異なる場合は区別する．例えばPPOのクリップ幅とLayerNormの安定化項は別の量である．
- **式の組み立て**　`symbol` が他の式から挿入されるTeX，`formula` が選択時の展開式である．`formula` を省くと `symbol` を表示する．長い項には一覧用の `short` も指定できる．TeXはシングルクォートで囲む．
- **コード**　`torch` と `scratch` はそれぞれ単独で動く実装にする．末尾の `# @id` が選択と連動し，表示とコピー時には取り除かれる．`# @id1 @id2` で複数項を対応付けられる．

## スクラッチと実行例

`example.scratch` はPython標準ライブラリだけで書く．テンソルは数値やリストで表し，`torch.clamp(x, low, high)` は `clamp(x, low, high)`，`x.mean()` は `mean(x)` のように関数名をそろえる．

- 共有関数を呼ぶと，必要な定義だけが再帰的に取り込まれる．[PPO](rl/ppo.yaml) の `clamp` は [scratch.py](scratch.py)，`mean` は [標本平均](statistics/sample-mean.yaml) の定義を使う．
- 他の教材からも使う関数は，教材の `example` に `shared: true` を付け，`scratch` にトップレベルの関数を1つ定義する．専用の教材がない基本演算は [scratch.py](scratch.py) に書き，必要なモジュールは関数内で読み込む．
- `example.sample` にはPyTorchの入力と `print` を書く．単純な `torch.tensor(...)` は中の値に，`torch.zeros(...)` などは同名の共有関数に置き換わる．テンソルのメソッドを使う場合や呼び出し方が異なる場合は，`example.scratchSample` にPython用の実行例を書く．

## 参照とリンク

[PPOの例](rl/ppo.yaml)のように `page.paper` に `title` と `url` を指定すると，見出しに「原論文」リンクが付く．arXivの概要ページを優先し，なければ著者や出版社の公開ページ，DOIのHTTPSリンクを使う．手法の基礎となった研究には `label: 基礎論文` を添える．論文に先立つ提案者の解説や講義資料には `label: 原典` を使う．該当する資料がなければ `paper` を省略する．

| 記法 | 動作 |
| --- | --- |
| `@adv` | 共通定義の記号を挿入し，クリックで展開する．別ファイルのIDも使える． |
| `@self` | `formula` にその項自身の `symbol` を挿入する．主式では，ページを開いたときに強調する左辺などに使う． |
| `@self{@jacobian @tangent}` | [JVP](calculus/jvp.yaml)のように，左辺全体を強調しながら個々の記号も選べるようにする． |
| `@delta{\delta_{t+\ell}}` | 添字など，その場所での表記だけを変更する．説明とコードは `delta` を共有する． |
| `\allowbreak` | 狭い画面での改行位置を示す．[PPO](rl/ppo.yaml)の式が例である． |
| `related: [softmax]` | 数式の一部として参照せずに，関連するページの主式IDにリンクする． |
| `example.uses: [entmax, tsallis]` | [entmax損失](loss/entmax-loss.yaml) のように，指定した数式IDの関数を同じ実装方法で取り込む．インポートは先頭に集め，実行例はこのページのものだけを使う． |
| `paper: '@attention'` | 同じ論文を使う場合，論文名とURLを定義したページの主式IDを参照する． |

`symbol` の中にも参照を書ける．[GroupNorm](nn/group-norm.yaml) の `@grpScale` のように，分母や根号をまとめて選べる項として定義し，その中で分散や定数を参照する．

例えばPPOの `@raw` は `@ratio\cdot @adv` に展開される．`adv` はGAEの主式なので，GAEページへのリンクと，GAEからPPOへの逆向きのリンクが自動で付く．`related` への重複登録は不要である．

選択した項に独立ページがあれば，その項を定義したファイルの実装を表示する．それ以外は表示中のページでタグ付けした行を優先し，該当行がなければ定義元の実装を使う．

## 数式の展開

主式の `@id` を，参照先の `@self=...` の右辺で順に置き換える．例えば[PPO](rl/ppo.yaml)の `@ratio` は方策の確率の比になり，次の段でそれぞれの方策を展開する．展開できる項があるページだけに「展開」ボタンが付く．

- `expanded` には，添字の変更や改行が必要な場合に展開用の式全体を書く．[GAE](rl/gae.yaml)では `@delta{...}` の中で報酬と状態価値の時刻をそろえている．参照は主式からたどれるIDを使う．
- `inline: false` で他の式への代入を止める．[共分散行列](distribution/multivariate-normal.yaml)の対称性のように，式が記号の性質を表す場合に使う．
- `inline: true` で，右辺に参照がない定義なども代入の対象にする．例は[MSE](loss/mse.yaml)の `pred` である．

追加後はリポジトリ直下で `npm run check` と `python3 -I -S scripts/check_examples.py --scratch` を実行する．PyTorchが使える環境では `python3 scripts/check_examples.py` で両実装の出力を比較できる．`npm run dev` ではYAMLと共有関数の変更も再読み込みされる．

