# Image2PlayableのT4検証セット

`06_ImageToPlayable_Colab_T4.ipynb` を開き、T4 GPUを選びます。

1. **画像を選ぶ。** `inputs/` からPNGを1枚選び、形状生成、骨入れ、Takaの基本動作の転写を実行します。無料枠の検証はCC0の冒険者から始められます。
2. **基本操作を試す。** 3Dプレビューをクリックし、矢印キーまたはWASDで移動、Shiftを押しながら移動で走り、Spaceで跳びます。この段階ではKimodoを使いません。
3. **プロンプトから追加動作を生成する。** 同じノートブックで `GENERATE_KIMODO` をオンにし、動きの指示を入力します。例として「A person performs a short dance in place, then returns to a relaxed stance.」を用意しました。ダンス、お辞儀、手を振る動きなど、指示は自由に変えられます。Hugging Faceで対象モデルへのアクセスが許可された読み取りトークンが必要です。
4. **キーを割り当てて試す。** 生成後に `ASSIGN_ACTION` をオンにし、たとえば `F` を指定します。画像の再生成や骨入れを省き、同じキャラに追加した動きを転写します。プレビューで通常の移動と、Fを押したときの動きを確かめます。
5. **HakoniwaCityへ持ち込む。** GLBを保存します。通常の移動は既存版でも試せます。追加キーを使う場合は別コピーのHakoniwaCityへ `HakoniwaCity-action-overlay/src/play.js` を適用し、`Character GLB` から読み込みます。追加キーはGLBに記録されます。対応版は地上で追加動作を1回再生し、その後に移動操作へ戻ります。公開版はこのセットでは変更していません。

W・A・S・D・P・Hは既存操作用です。追加動作にはそれ以外の英字キーを割り当てられます。

## 素材と検証範囲

公開サンプル候補はCC0のKenneyの冒険者です。たかにゃん、黄色いロボット、YouTubeキャラは手元の検証用です。
T4向けのKimodoは8B文章エンコーダーを4ビットで読み込みます。10秒のダンス生成と書き出しはCompute Unitsを使ったColab T4で確認しました。キー再生はChromeの検証用ビューアーで確認しました。
[Kenneyの素材ページ](https://kenney.nl/assets/toon-characters) · [NVIDIAのKimodo実装](https://github.com/nv-tlabs/kimodo)
