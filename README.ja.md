<p align="center"><img src="docs/logo/image2playable.svg" alt="Image2Playable" width="620"></p>

<h1 align="center">Image2Playable</h1>

[English](README.md) · [itch.io 公開版](https://takafumina.itch.io/image2playable) · [Web版のソースと検証手順](web/README.md)

<picture>
  <source media="(min-width: 1210px)" srcset="docs/readme-030/ja-838.svg">
  <source media="(min-width: 930px)" srcset="docs/readme-030/ja-620.svg">
  <source media="(min-width: 500px)" srcset="docs/readme-030/ja-460.svg">
  <img width="100%" src="docs/readme-030/ja-324.svg" alt="絵を選ぶ → 回して確認 → GLBを保存">
</picture>

## 自分の絵で、手を振ってみよう ｜ Web版 0.3.2

**1枚絵または四面図から、13動作入りのGLBを作れます。** 画像はブラウザ内で処理します。GPUサーバーやColabの準備は不要です。

![四面図から作った黄色いロボットが手を振る。画面下に動作ボタン、右下にGLBを保存。](docs/media/web-ja.png)

### 最初の1分

1. [Web版のHTML](web/index.html) を **Download raw file** で保存し、WebGL 2対応のブラウザで開きます。右上で **日本語** を選びます。
2. [黄色いロボットの四面図](docs/media/web-robot.png) を保存し、**四面図から** を押してPNGを選びます。
3. ロボットをクリックして **1** で手振り、**6** でダンス、**0** で待機。スマートフォンでは画面下の動作ボタンをタップします。
4. **45°** や **右向き** で形を確認し、必要なら **設定** で方式や厚みを調整します。**GLBを保存** で全動作をまとめて書き出します。

### キーボード早見表

プレビューをクリックするとキー操作が有効になります。動作は繰り返し再生されます。

| キー | 動作 | キー | 動作 | キー | 動作 |
| --- | --- | --- | --- | --- | --- |
| `1` | 手振り | `2` | お辞儀 | `3` | 喜ぶ |
| `4` | 拍手 | `5` | 座る | `6` | ダンス |
| `7` | 記念撮影ポーズ | `8` | 指さし | `9` | ストレッチ |

**移動**　WASD・矢印で歩く / Shiftを押しながら走る / Spaceでジャンプ  
**解除**　0で待機 / Rで原姿勢に戻す

GLBには動作データが入ります。キー割り当てとジャンプの高さは再生側で設定します。指さしは腕の向きで表現し、座る動作は椅子の高さに自動追従しません。

画面左下の **88.7% → 95.9%** は、同じロボットの自動補正前後の輪郭一致率です。顔の模様や色の伸びは回転して確認してください。

### 自分の絵で試す

白か透明の背景に全身を描き、PNG・JPG・WebPで保存します。正面と背面は両腕を斜め下に開いたAポーズにし、脇と脚の間に隙間を残します。

- **1枚絵から** は正面画を選びます。見えない部分は推定します。
- **四面図から** は下の配置で全身の高さをそろえ、中央に余白を残した画像を1枚選びます。

| 左列 | 右列 |
| --- | --- |
| 正面 | 画面右向き |
| 背面 | 画面左向き |

[旧版の動作を見る（0.2.1、8秒、MP4）](docs/media/web-demo.mp4)

## Colab版で立体を生成して街を走る

ここからはGPUで形状を推定するColab版の説明です。
こちらはジョギングを含めた5種類の動作に対応します。

<p align="center">
  <a href="https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/01_Image_to_Taka_Motion_L4.ipynb"><img alt="Open In Colab" src="https://colab.research.google.com/assets/colab-badge.svg"></a>
  <a href="LICENSING.md"><img alt="教材コード: MIT" src="https://img.shields.io/badge/tutorial%20code-MIT-2ea44f"></a>
  <img alt="出力: GLB" src="https://img.shields.io/badge/output-GLB-blue">
  <img alt="表示: three.js" src="https://img.shields.io/badge/viewer-three.js-black">
</p>

<p align="center"><a href="docs/media/takanyan-run.mp4"><img src="docs/media/takanyan-run.webp" alt="絵 1 枚から作った猫耳のキャラクター「たかにゃん」が、通りをこちらへ走ってきて、後ろから追われながら走って跳び、最後はカメラが引いて、街の上に東京タワーの全体が見える" width="100%"></a></p>

<p align="center"><sub><b>たかにゃん</b>です。もとは 1 枚の 2D の絵で、あとはすべて Image2Playable が作りました。走っているのは <a href="https://github.com/ntakafumi/hakoniwa-city">HakoniwaCity</a> で作った町で、最後は切れ目なしにカメラが引いて、東京タワーの立つ街全体が見えます。<a href="docs/media/takanyan-run.mp4">動画、15 秒 (MP4)</a></sub></p>

## 絵から、動かせるキャラクターまで

<p align="center"><img src="docs/media/pipeline.svg" alt="絵 1 枚 → 3D モデル → 骨格 → 5 つの動き → 自分で動かす" width="100%"></p>

- **絵 1 枚から 3D モデル。** 正面の絵 1 枚から、形と色を作ります(TRELLIS。ノートブック 03 では Pixal3D)。
- **骨入れの作業なし。** できた体に合わせて、骨とスキンウェイトを推定します(SkinTokens / TokenRig)。
- **実際のゲームで調整した動き。** 待機・歩き・軽い走り・走り・ジャンプを、新しい骨格に移します。サイン波でごまかした動きではありません。[Takaとは](#takaとは) を見てください。
- **すぐ動かせる。** ブラウザの画面で、W A S D で移動、Shift で走る、Space でジャンプ。
- **手元に残るファイル。** 結果は動き付きの GLB で、ほかの場所でも使えます。

## ColabのT4試験版

[ノートブック06をColabで開き](https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/06_ImageToPlayable_Colab_T4.ipynb)、**T4 GPU** を選びます。
画像をアップロードすると、TripoSRがテクスチャ付きメッシュを作り、TokenRigが骨を入れ、Takaの基本動作5種を転写します。
矢印キーまたはWASDで移動し、Shiftを押しながら走り、Spaceで跳びます。動作付きGLBを保存できます。

基本動作のGLBは無料ColabのT4で確認しました。無料枠でのT4の割り当ては空き状況などに依存します。
追加機能では、Kimodoが文章から最大10秒の動きを生成し、**F** などのキーに割り当てられます。
たかにゃんの10秒ダンスはCompute Unitsを使ったColabのT4で生成・書き出しを行い、ChromeでFキー再生を確認しました。
[検証記録](VALIDATION.md)と[ライセンスの範囲](LICENSING.md)も参照してください。

## 3 つの手順ではじめる

1. **コードを Google Drive に置く。** このリポジトリをダウンロード(**Code → Download ZIP**)して展開し、[準備](#準備-コードを-google-drive-に置く) のとおりに Drive へ置きます。
2. **ノートブック 01 を Colab で開き**、GPU は **L4** を選びます。[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/01_Image_to_Taka_Motion_L4.ipynb)
3. **絵を渡して、セルを順に実行する。** 最後に、自分のキャラクターが画面に立っています。動かしてみて、結果の ZIP を保存します。

全身・正面・両腕が体から離れた姿勢(A ポーズか T ポーズ)の絵が、いちばんうまくいきます。使う権利のある絵だけを入れてください。詳しくは [うまくいく絵と、起こりうる失敗](#うまくいく絵と起こりうる失敗) にあります。

## 次は、キャラクターに町を

<table>
  <tr>
    <td width="52%"><a href="https://github.com/ntakafumi/hakoniwa-city"><img src="https://raw.githubusercontent.com/ntakafumi/hakoniwa-city/main/docs/media/hero.webp" alt="夕方の浜を走るキャラクターからカメラが引いて、海岸と町の全体が見える"></a></td>
    <td>
      <b><a href="https://github.com/ntakafumi/hakoniwa-city">HakoniwaCity</a></b> は姉妹プロジェクトです。地名を入れると、OpenStreetMap から、走り回れる 3D の町ができます。HTML 1 枚で動きます。<br><br>
      そこで「<b>キャラクター GLB</b>」を押して、ここで作ったファイルを選んでください。通りも、踏切も、浜も、あなたのキャラクターのものになります。
    </td>
  </tr>
</table>

## Takaとは

Takaは、このリポジトリの作者(中西崇文)が開発している3Dアクションゲーム **TakaBounce Campus 3D** の主人公です。このゲームはまだ公開していないので、遊ぶことも、Takaをどこかで調べることもできません。必要な説明はこのページにすべて書いています。

「Takaの動作」とは、そのゲームの中で何度も遊びながら手で調整してきた、待機・歩行・軽い走り・走行・ジャンプの5つの動きのことです。Image2Playableは、この5つの動きを**あなたのキャラクター**に移します。絵を1枚用意すれば、その絵から作ったキャラクターが、ゲームの主人公と同じ動きで歩き、走り、跳びます。ここに含まれるのは動きの記録だけで、Taka本体の3Dモデルやテクスチャは含みません。ゲーム本体も必要ありません。

## 5 つの動き

待機、歩行、軽い走り、走行、ジャンプの5動作を収録しています。
Takaのゲームで実行した各フレームの骨の方向と胴体の姿勢、速度情報、ジャンプ軌道を `motions/taka-motion.json` に保存しています。
Takaのメッシュやテクスチャは含みません。
簡易的なサイン波の歩行に置き換えず、各キャラの骨格へ移植します。
全体振幅は1.0を保ち、足首の初期向き、関節周辺のウェイトと局所変形、床との接地を補正します。
体型が異なるため、足先の位置までTakaと完全に一致するわけではありません。

## どのノートブックを開くか

絵から始めるなら **01** です。ほかは、途中までできている物がある場合に使います。

| Notebook | 用途 | 環境 | 開く |
| --- | --- | --- | --- |
| [`01_Image_to_Taka_Motion_L4.ipynb`](01_Image_to_Taka_Motion_L4.ipynb) | 画像から生成、リギング、Taka動作の移植、操作まで | Colab L4 GPU | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/01_Image_to_Taka_Motion_L4.ipynb) |
| [`02_Existing_Rig_to_Taka_Motion.ipynb`](02_Existing_Rig_to_Taka_Motion.ipynb) | 保存済みのリグ付きGLBへTaka動作を移す | Colab CPUで実行可能 | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/02_Existing_Rig_to_Taka_Motion.ipynb) |
| [`03_Pixal3D_Mesh_Refinement.ipynb`](03_Pixal3D_Mesh_Refinement.ipynb) | 画像1枚からPixal3Dで生成し、色と白線を補正 | Colab L4 GPU | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/03_Pixal3D_Mesh_Refinement.ipynb) |
| [`04_GLB_to_Taka_Motion.ipynb`](04_GLB_to_Taka_Motion.ipynb) | 指定したGLBをTokenRigでリグ付けし、02と同じTaka動作を移植 | Colab L4 GPU | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/04_GLB_to_Taka_Motion.ipynb) |
| [`05_Paint3D_Texture_Refinement.ipynb`](05_Paint3D_Texture_Refinement.ipynb) | Paint3DのUV Tileで既存GLBのベースカラーを調整 | Colab L4 GPU | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/05_Paint3D_Texture_Refinement.ipynb) |

03はPNGまたはJPEGを1枚受け取り、必要に応じた背景除去、Pixal3Dでの生成、元画像の色投影、白線補正を順に実行します。最終出力は `model.refined.glb` です。04は静的なGLBを1本受け取り、01と同じ設定のTokenRigで骨を入れ、02と同じTakaの動作を移します。

05は単体で実行できます。
ColabでL4 GPUを選び、入力欄が出たらGLBを1本アップロードします。
単一プリミティブで、UV座標、PNGのベースカラー、別画像の金属度と粗さを持つGLBが対象です。
既存の色を1024 × 1024で調整し、差し替えたGLB、PNG、実行設定をZIPにまとめます。
[モデルと依存ライブラリの利用条件](LICENSING.md#notebook-05)

## 準備: コードを Google Drive に置く

GitHubのコード一式を、Google Driveの次のフォルダーへ配置します。
ダウンロードZIPを使う場合は、事前に解凍してフォルダーを置いてください。
Colabで教材ZIPをアップロードしたり、Notebookからソースを生成したりする必要はありません。

```text
マイドライブ/Colab Notebooks/GameCreation/MotionStudio/10_ImageToCharacter/
├── 01_Image_to_Taka_Motion_L4.ipynb
├── 02_Existing_Rig_to_Taka_Motion.ipynb
├── 03_Pixal3D_Mesh_Refinement.ipynb
├── reference/
├── tools/
├── motions/taka-motion.json
├── integration/
├── MOTIONS_LICENSE.md
└── README.ja.md
```

Notebookだけを別の場所で開くこともできますが、参照するコード一式はDriveへ配置してください。

## 実行の手順(くわしく)

1. Drive内のNotebookをGoogle Colabで開きます。
2. 01の場合はGPUのL4を選びます。02はGPU不要です。
3. 最初のセルでDriveをマウントし、`PROJECT_DIR` にコード一式のあるフォルダーを指定します。
4. セルを順番に実行し、専用環境を準備します。
5. `IMAGE_PATH` または `RIG_PATH` にDrive上の入力ファイルを指定します。空欄ならファイル選択画面が開きます。
6. 動作移植と表示のセルを実行し、各方向から確認します。
   02に `character-taka-result.zip` を指定した場合は、ハッシュと5動作を検査し、再移植せず保存済みの同じキャラを表示します。
7. 保存セルでDriveの `outputs/実行ID/` へ結果ZIPを保存します。PCへのダウンロードは任意です。

標準の `PROJECT_DIR` は次の場所です。共有ドライブなど別の配置先も指定できます。

```python
PROJECT_DIR = '/content/drive/MyDrive/Colab Notebooks/GameCreation/MotionStudio/10_ImageToCharacter'
```

ソースと動作参照はDriveから直接読み込みます。
環境、モデル重み、途中結果、表示用ファイルはColabの一時領域へ置き、Drive上のソースは書き換えません。
モデル重みは公式配布元から取得し、有料の生成APIは使いません。Colabの計算資源は別途料金がかかる場合があります。

## 画面での操作

| 入力 | 動作 |
| --- | --- |
| WASD | 歩いて移動 |
| Shift＋WASD | 走って移動 |
| Space | ジャンプ |
| マウスドラッグ／ホイール | 視点の回転／ズーム |
| 各動作ボタン | その場で再生 |
| 正面／横／背面 | カメラの切り替え |
| 一時停止とスライダー | 特定の姿勢を確認 |
| 録画 | 歩行→走行→ジャンプのWebMまたはMP4を保存（ブラウザー依存） |

ジャンプの上下移動はGLBに記録済みで、ビューアーでは二重に加算しません。
変形検査の警告は診断JSONに残します。
移植に失敗した場合に、保存済みの別キャラや簡易動作で代用する処理はありません。

## うまくいく絵と、起こりうる失敗

全身、正面、両腕が胴体から離れたA/Tポーズを推奨します。
利用と変換の権限がある画像を入力してください。
見えない背面や厚みは推定されます。
推定骨格、短い手足、複雑な服装によっては、関節の潰れ、足滑り、めり込みが残る場合があります。
方向一致の検査に通っても、見た目の品質や衝突がないことを保証するものではありません。

## 入っているもの

- `reference/`：L4環境、TRELLIS生成、TokenRig、操作画面
- `tools/colab_runtime.py`：Notebookから呼び出す入力、実行、表示、保存処理
- `tools/`：骨格の対応、Taka動作の移植、足首と局所変形の補正、検査
- `motions/taka-motion.json`：メッシュを含まないTakaの動作参照データ
- `build_notebook.py`：Notebookの生成
- `check_release.py`：構文と配布物の検査

## ライセンス: 商用で使う前に必ず読んでください

独立した教材コードと文書はMIT、Blender Python APIを使う `tools/animate10.py` はGPL-3.0-or-laterで提供します。
ライセンス本文は `LICENSES/` に同梱しています。
MITの補助コードをBlenderと組み合わせる場合も、その組み合わせに適用されるGPLの条件に従ってください。
通常のGLBや動画の出力が、それだけでGPLになるという意味ではありません。

**01の画像生成環境全体は、商用利用自由ではありません。**
実際に使うnvdiffrastとGaussian rasterizerには、非商用の研究と評価に利用を限定する条件があります。
商用の生成サービスや商用素材制作へ利用する場合は、必要な別許諾を得るか、該当ライブラリを置き換えて検証してください。
コードをMITやGPLで公開することは、この利用制限を解除しません。

02で完成結果を再表示する際は、画像生成処理を再実行しません。
生成時の利用目的や入力画像、動作データの権利まで自動的に解決するものではありません。
詳しくは [LICENSING.md](LICENSING.md) と [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) を参照してください。
収録動作データは [MOTIONS_LICENSE.md](MOTIONS_LICENSE.md) に従います。
たかにゃんとTakaの画像、モデル、テクスチャ、ゲーム背景は同梱していません。

### 03と04の権利関係

| ノートブック | 商用利用に関係する条件 |
| --- | --- |
| 03（Pixal3Dで生成して補正） | Pixal3Dの本体・重みとBiRefNet-liteの重みはMIT系です。DINOv3には独自の用途制限等があり、その条件に従う範囲で商用利用できます。NAFと元画像投影に利用したコードにはApache-2.0を適用します。 |
| 04（TokenRigと動作移植） | TokenRig本体と公式重みはMITです。04は01のTRELLIS画像生成用の依存関係を組み込みません。リグ入れに使う依存ライブラリと、付属するTaka動作（CC BY 4.0）にはそれぞれの条件が適用されます。 |

[ライセンスの適用範囲](LICENSING.md)、[第三者の通知](THIRD_PARTY_NOTICES.md)、[Taka動作の条件](MOTIONS_LICENSE.md)を確認してください。
入力画像やキャラに含まれる第三者の権利も別途確認してください。
Colabでの検証範囲は[検証記録](VALIDATION.md)に記載します。

## 背景の記事

Takaは制作者の3Dゲームのキャラクターで、骨格とスキニング、基本動作を用意しています。
生成された動作をTakaへ移す例は[「文章で人間を踊らせるKimodoをColabで試す」](https://zenn.dev/nakanishitf/articles/86ee54b68edee8)で紹介しています。

## 確かめたこと

Colab L4上で、画像からのメッシュ生成、リギング、5動作の移植、動作付きGLB出力まで実行しました。
保存済みリグからの再開経路と、ブラウザーでの5動作の読み込み、視点切り替え、一時停止による姿勢確認も確認しています。
動作データは以前の10N実験で使用した参照と同一です。
検証した例でも関節変形の警告は残っています。詳しくは [VALIDATION.md](VALIDATION.md) を参照してください。
