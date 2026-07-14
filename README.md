# Train Journey HUD

時刻表をセットした後、端末内だけで乗車進行・次駅・乗換番線を表示するPWAモックです。

## ローカル起動

```bash
npm install
npm run dev
```

## ビルド

```bash
npm run build
npm run preview
```

## GitHub Pages

リポジトリ名は `even-train-hud` を想定しています。

1. GitHubでPublicリポジトリ `even-train-hud` を作成
2. このフォルダをpush
3. Settings → Pages → Source を `GitHub Actions` に設定
4. Actionsのデプロイ完了後、公開URLへアクセス

別のリポジトリ名を使う場合は `vite.config.ts` の `base` を変更してください。
