# Math2Code の使い方

## 起動

Node.js 24 と npm を使う．

```sh
npm ci
npm run dev
```

「ニューラルネット」の「全結合層」から始まる．左のトピックか，⌘K または Ctrl+K の検索で教材を選べる．

「強化学習」のPPOの式で $\hat A_t$ を選ぶと，アドバンテージの展開式とGAEの計算が開く．解説下の「GAE」から独立ページに移り，「PPO」で元の項に戻れる．検索欄には`\hat{A}_t`，`r_t(\theta)`，`torch.clamp` などを入力できる．

数式の左下にある「展開」を押すと，最も深い段が開く．←で原式に向かって1段戻り，→で1段進む．拡大中はShift＋←／→で左右に移動できる．

## 教材の追加と確認

[教材の書き方](../content/README.md)を参照する．教材は `content/` のYAMLから自動で読み込む．TypeScriptへの登録は不要．

```sh
npm run check
npm run build
npm run preview
```

`npm run check` とビルドは，数式の参照，TeXの描画，コードとの対応を検査する．`torch.optim.Muon` を含むPyTorch環境（検証版 2.14.1）では `python3 scripts/check_examples.py` で2通りの実装を実行し，出力を比較できる．このコマンドは教材に含まれるPythonを実行するため，内容を確認してから使う．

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

