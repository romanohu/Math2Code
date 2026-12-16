# Math2Code の使い方

## 起動

Node.js 24 と npm を使う．

```sh
npm ci
npm run dev
```

「ニューラルネット」の「全結合層」から始まる．左のトピックか，⌘K または Ctrl+K の検索で教材を選べる．

「強化学習」のPPOの式で $\hat A_t$ を選ぶと，アドバンテージの展開式とGAEの計算が開く．解説下の「GAE」から独立ページに移り，「PPO」で元の項に戻れる．検索欄には`\hat{A}_t`，`r_t(\theta)`，`torch.clamp` などを入力できる．

「スクラッチ」はPython標準ライブラリだけで動く．PPOでは `torch.clamp(...)` が `clamp(...)`，`objective.mean()` が `mean(objective)` に対応する．点線の付いた関数名を選ぶと定義へ移り，行番号の位置に現れる矢印かEscで呼び出し元に戻る．「実行例」を開いてコピーすると，入力と呼び出しも含めて実行できる．

各関数は教材の入力に合わせて，数値やリストで計算する．`grad` や `backward` には，その教材の式を手で微分した結果を使う．

数式の左下にある「展開」を押すと，原式が開く．→で1段ずつ展開し，←で1段ずつ戻る．拡大中はShift＋←／→で左右に移動できる．

## 教材の追加と確認

[教材の書き方](../content/README.md)を参照する．教材は `content/` のYAMLから自動で読み込む．TypeScriptへの登録は不要．

```sh
npm run check
npm run build
npm run preview
```

`npm run check` とビルドは，数式の参照，TeXの描画，コードとの対応を検査する．次のコマンドは教材に含まれるPythonを実行するため，内容を確認してから使う．

- `python3 -I -S scripts/check_examples.py --scratch` で外部パッケージを読み込まずにスクラッチの実行例を検査する．
- `python3 scripts/check_examples.py` で両実装の出力を比較する．乱数を使う例は，出力の形や値の範囲などを検査する．`torch.optim.Muon` を含むPyTorch環境が必要である（検証版 2.14.1）．

## GitHub Pages

1. GitHubリポジトリの **Settings → Pages → Build and deployment** で **Source** に **GitHub Actions** を選ぶ．
2. `main` ブランチにプッシュするか，**Actions → GitHub Pages → Run workflow** で[公開ワークフロー](../.github/workflows/pages.yml)を実行する．
3. 完了すると，実行結果の `github-pages` 環境に公開URLが表示される．

公開するのは `dist/` のみである．アセットには相対パスを使い，ページと選択中の項は `#ppo/adv` のようにURLのフラグメントで保持する．リポジトリ名を含むURLでもサーバー側の書き換えは不要．[GitHub Pagesのワークフロー仕様](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## 主な参考資料

- [Proximal Policy Optimization Algorithms，式7](https://arxiv.org/abs/1707.06347)
- [High-Dimensional Continuous Control Using Generalized Advantage Estimation](https://arxiv.org/abs/1506.02438)
- [Attention Is All You Need，式1](https://arxiv.org/abs/1706.03762)
- [Adam: A Method for Stochastic Optimization](https://arxiv.org/abs/1412.6980)

