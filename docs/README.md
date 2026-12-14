# Math2Code の使い方

## 起動

Node.js 24 と npm を使います．

```sh
npm ci
npm run dev
```

PPOの式で $\hat A_t$ を選ぶと，アドバンテージの展開式とGAEの計算が開きます．解説下の「GAE」から独立ページに移り，「PPO」で元の項に戻れます．検索は ⌘K または Ctrl+K で開きます．`\hat{A}_t`，`r_t(\theta)`，`torch.clamp` などを入力できます．

## 教材の追加と確認

[教材の書き方](../content/README.md)を参照してください．教材は `content/` のYAMLから自動収集します．画面側のTypeScriptに登録する作業はありません．

```sh
npm run check
npm run build
npm run preview
```

`npm run check` とビルドは，数式の参照，TeXの描画，コードとの対応を検査します．PyTorchをインストールした環境では `python3 scripts/check_examples.py` で2通りの実装を実行し，出力を比較できます．このコマンドは教材に含まれるPythonを実行するため，内容を確認してから使ってください．

## GitHub Pages

1. GitHubリポジトリの **Settings → Pages → Build and deployment** で **Source** に **GitHub Actions** を選びます．
2. `main` ブランチにプッシュするか，**Actions → GitHub Pages → Run workflow** で[公開ワークフロー](../.github/workflows/pages.yml)を実行します．
3. 完了すると，実行結果の `github-pages` 環境に公開URLが表示されます．

公開するのは `dist/` のみです．アセットには相対パスを使い，ページと選択中の項は `#ppo/adv` のようにURLのフラグメントで保持します．リポジトリ名付きのURLに直接アクセスしてもサーバー側の書き換えは不要です．[GitHub Pagesのワークフロー仕様](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## 主な参考資料

- [Proximal Policy Optimization Algorithms，式7](https://arxiv.org/abs/1707.06347)
- [High-Dimensional Continuous Control Using Generalized Advantage Estimation](https://arxiv.org/abs/1506.02438)
- [Attention Is All You Need，式1](https://arxiv.org/abs/1706.03762)
- [Adam: A Method for Stochastic Optimization](https://arxiv.org/abs/1412.6980)

