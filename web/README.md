# Image2Playable · Browser edition

[Try it on itch.io](https://takafumina.itch.io/image2playable)

Turn a full-body A-pose drawing into a simple animated GLB in the browser. No API key, GPU server or Colab runtime is needed. The app processes the drawing locally.

Open `index.html` in a desktop browser with WebGL 2. Alternatively run `python3 -m http.server 8000 --bind 127.0.0.1` here and open http://127.0.0.1:8000/.

1. Pick a front-facing biped with separated arms and legs on white or transparent background. For a 2×2 sheet, use front and facing screen-right on top, back and facing screen-left below.
2. Adjust depth. Click the scene. Move with WASD or arrow keys, hold Shift to run and press Space to jump. Drag to orbit and scroll to zoom.
3. Save the GLB. The viewer adds vertical travel for jumps. Other players may need their own jump physics.

The mesh rounds a front silhouette. A single image gives an estimated back. Side textures can stretch around accessories, and the simplified skeleton has no separate wrist joints.

## 日本語

[ブラウザで試す](https://takafumina.itch.io/image2playable) · 上部の言語メニューで日本語と英語を切り替えられます。

白背景か透過背景で、手足が離れた二足キャラの全身画を選びます。四面図の上段は正面と画面右向き、下段は背面と画面左向きです。画像は端末内で処理します。

画面をクリックし、WASDまたは矢印で移動、Shiftで走行、Spaceでジャンプします。「GLBを保存」で書き出せます。ジャンプの上下移動は試走画面側で加えます。

正面の輪郭に厚みをつける簡易モデルです。正面画だけの場合は背面を推定します。小物の周りで絵が伸びることがあります。手首の独立した関節はありません。

## Development

The built app is included. To rebuild from this directory with Node.js and npm, run `npm install` then `npm run build`. For itch.io place index.html, app.js, image2playable.svg and all notice files at the ZIP root.

## Credits

- Original browser implementation and branding © 2026 Takafumi Nakanishi. No additional license for branding is granted here.
- Three.js, MIT, see [notice](THREE-LICENSE.txt). See also [HakoniwaCity notice](HAKONIWA-LICENSE.txt).
- Taka tuned game-motion reference by Takafumi Nakanishi, TakaBounce v8, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Adapted into four sampled motion clips for the browser skeleton. Retain attribution for these motions when sharing derived animations.

The original implementation is distributed under the [MIT license](../LICENSES/MIT.txt). See [motion terms](../MOTIONS_LICENSE.md) and [scope](../LICENSE). No Colab model weights are used by this app.

When sharing an exported animation, include a credit such as “Taka tuned game-motion reference by Takafumi Nakanishi, adapted for Image2Playable, https://creativecommons.org/licenses/by/4.0/” and describe your changes.

出力した動作を共有するときは、上の表記例に変更内容を添えてください。
入力する絵には自分で利用できるものを使ってください。
