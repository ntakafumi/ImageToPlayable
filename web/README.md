# Image2Playable 0.2.1

イラストからボーンと4動作（待機・歩行・走行・ジャンプ）を含むGLBを生成します。右上の「日本語」「English」で切り替えます。端末の保存領域が利用できる場合は言語を記憶します。画像は端末のブラウザ内で処理します。

## 操作

1. 「1枚絵から」または「四面図から」を選択します。
2. 自分の画像1ファイル（PNG、JPG、WebP、40メガピクセル以内）を選ぶと自動で変換します。
3. プレビューで形と動きを確認し「GLBを保存」を押します。プレビューにはWebGL 2が必要です。

「設定」は変換の前後に使えます。1枚絵では部位別か従来の輪郭方式、四面図では4方向か正背面のみを選べます。厚みはスライダーで調整します。変換後に「再生成する」を押すと同じ絵に設定が反映されます。

## 絵の準備

背景は白または透明にし、頭から足先まで全身を描きます。正面と背面には、腕を斜め下に開き、脇と脚の間に隙間を残したAポーズを使います。輪郭による簡易判定のため、大きな袖や小物で手足が隠れると正しく認識できない場合があります。

1枚絵は正面の全身画です。見えない側面と背面は推定です。四面図の場合は次の配置で、4方向の絵を同じ大きさの区画に並べた1枚の画像を用意してください。

| 段 | 左 | 右 |
| --- | --- | --- |
| 上 | 正面 | 画面の右を向く横顔 |
| 下 | 背面 | 画面の左を向く横顔 |

各方向でキャラクターの高さをそろえ、中央の境界に余白をとり、文字や枠線を入れないでください。四面図でも側面や継ぎ目のテクスチャにずれが出る場合があります。

## Quick start

Select English in the top right. Choose Single image or Four views, then select a single PNG, JPG or WebP file. Generation starts automatically. Check the preview and click Save GLB. Settings lets you adjust the modeling method, view projection and depth before or after conversion.

Use a full-body front view on white or transparent. For a four-view sheet, place front and right-facing views on top, then back and left-facing views below. Keep figures the same height and leave clear gutters. Use an A-pose with visible gaps under both arms and between the legs in front and back views. The silhouette check can be affected by clothing and accessories. Your image is processed locally.

## ビルドとテスト

配布済みの単体HTMLを開く場合はビルド不要です。ソースを変更する場合はNode.js 24とnpmを使います。

```sh
npm ci
npm run build
npx playwright install chromium
npm test
```

テストはAポーズの判定、埋め込み画面での言語切り替え、入力形式、設定、通信への依存を検査します。引数に手元の正面画と四面図のパスを順に渡すと、GLBのダウンロード、ボーン・動作の有無とglTF Validatorの結果も検査します。

```sh
npm test -- /path/to/front.png /path/to/sheet.png
```

ビルド結果は web/index.html です。リポジトリの web で次を実行すると、同じHTMLと配布用のライセンス表記を含むitch.io用のZIPを作れます。

```sh
out=$(mktemp -d)
mkdir -p "$out/licenses"
cp index.html "$out/"
cp HAKONIWA-LICENSE.txt THREE-LICENSE.txt ../LICENSES/MIT.txt ../MOTIONS_LICENSE.md "$out/licenses/"
(cd "$out" && zip -r Image2Playable_itch.zip index.html licenses)
cp "$out/Image2Playable_itch.zip" ../../
```

Open index.html directly in a WebGL 2 browser. To rebuild in web, run npm ci, npm run build, npx playwright install chromium, then npm test. The generated file embeds the renderer, motion and logo. Use the same index.html on itch.io. Click the preview and use WASD or the arrow keys to move, Shift to run and Space to jump.

## Credits

Image2Playable © 2026 Takafumi Nakanishi. The original image2playable.svg is included unmodified. The branding is separate from the code license. See the [code license](../LICENSES/MIT.txt), [Three.js](THREE-LICENSE.txt), [HakoniwaCity](HAKONIWA-LICENSE.txt) and [motion terms](../MOTIONS_LICENSE.md).

Taka tuned game-motion reference by Takafumi Nakanishi. Adapted for Image2Playable with sampled local rotations, loop blending, joint fitting and ground correction. CC BY 4.0 https://creativecommons.org/licenses/by/4.0/

動作を共有する際はこの動作クレジット、ライセンスURLと追加の変更点を添えてください。動作参照データは本ソースでは web/taka-motion.json にあり、配布用HTMLに埋め込まれます。
