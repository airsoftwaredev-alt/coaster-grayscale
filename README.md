# coaster-grayscale

ふたば学園祭21 (FG21) レザーコースター企画向け、入稿用 PNG 自動変換ツール。

任意のカラー画像 (PNG/JPG/BMP/WEBP/SVG/PSD) を入力すると、先方サイトの入稿仕様にビタビタ準拠したグレースケール PNG を出力します。

**公開 URL**: https://airsoftwaredev-alt.github.io/coaster-grayscale/

## 出力仕様

| 項目 | 値 |
|---|---|
| 解像度 | 350dpi |
| カラーモード | グレースケール |
| スクエア | 1171×1171px (85×85mm) |
| サークル | 1240×1240px (φ90mm) |
| 階調 | 5 値 (黒 / 14% / 7% / 3% / 白) |

## 特徴

- **完全ブラウザ内処理**: 画像は外部送信なし。プライバシー安全
- **動的処理**: 入力画像の特性 (線画/写真/グラデ) を自動判定し、最適な処理を選択
- **5 値量子化 + ディザリング**: Floyd-Steinberg / Atkinson / Ordered 選択可
- **線幅警告**: 1mm 未満の細線を検出して警告
- **焼け色イメージ**: 革焼けの一般的な色味で仕上がりを擬似表示（目安）
- **仕様準拠検証**: 出力 PNG が規定値を満たすか機械的にチェック

## 使い方 (利用者向け)

1. 上記 URL にアクセス
2. 画像をドロップ or ファイル選択 or クリップボードからペースト
3. 形状 (スクエア / サークル) を選択
4. プレビューを確認、必要なら明るさ・コントラスト・ガンマ・ディザを調整
5. 「コースター入稿用 PNG をダウンロード」をクリック
6. 出力 PNG を先方の入稿フォームから送信

## 入稿元への組み込み (運営向け)

先方サイト (例: `fg21-dk2027-coaster`) に以下のリンクを追加するだけで利用できます。

```html
<a href="https://airsoftwaredev-alt.github.io/coaster-grayscale/" target="_blank">
  画像を入稿仕様に変換する
</a>
```

## 開発

```bash
npm install
npm run dev      # ローカル開発サーバ
npm run build    # 本番ビルド (dist/)
npm run preview  # ビルド成果物プレビュー
```

### スタック

- Vite + TypeScript (vanilla)
- Canvas API + OffscreenCanvas
- ag-psd (PSD 読み込み)

### ディレクトリ構成

```
src/
  main.ts                       UI ロジック・イベント配線
  loader.ts                     画像読み込み + 寸法正規化
  pipeline.ts                   処理パイプラインのオーケストレーター
  types.ts                      型定義 + 定数 (階調・焼け色)
  style.css
  processing/
    grayscale.ts                グレスケ化 + 明度/コントラスト/γ + CLAHE
    analyzer.ts                 特性自動判定 (線画/写真/グラデ)
    posterize.ts                5 値量子化 + 適応二値化
    dither.ts                   FS / Atkinson / Ordered ディザ
    thinness.ts                 線幅警告 (1mm 未満検出)
    burn_preview.ts             焼け色マッピング
    spec_validator.ts           仕様準拠検証
    png_export.ts               350dpi メタデータ埋め込み PNG エクスポート
public/
  samples/                      サンプル画像 5 種
```

### デプロイ

`main` ブランチへの push で GitHub Actions が自動デプロイします (`.github/workflows/deploy.yml`)。

## ライセンス

MIT
