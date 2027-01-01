<p align="center"><img src="docs/logo/image2playable.svg" alt="Image2Playable" width="620"></p>

<h1 align="center">Image2Playable</h1>

**[Launch the browser edition on itch.io](https://takafumina.itch.io/image2playable)** | [日本語](README.ja.md) | [Web source](web/)

## Browser edition 0.3.0

Image2Playable now compares the mesh with the input silhouettes and adjusts its cross sections automatically. Four-view projection keeps facial marks on the front and limits overlap at the temples. Shape IoU measures silhouette overlap only. Check texture and movement in the viewer. Screenshots below show 0.2.1.

[Open Image2Playable on itch.io](https://takafumina.itch.io/image2playable) or open the included [web/index.html](web/index.html) after downloading the repository. Choose **English** or **日本語** at the top right. Your artwork is processed on your device.

![Four views with the yellow robot, Settings above the preview and Save GLB below.](docs/media/web-en.png)

1. Choose **Single image** for a front-facing drawing or **Four views** for one 2 × 2 sheet.
2. Select a PNG, JPG or WebP. Generation starts automatically. Use a full-body biped on white or transparent with both arms angled down and out and the legs slightly apart. Leave visible gaps at the armpits and between the legs in front and back views.
3. Drag the preview to rotate. Select **Walk** or **Run** to check the limbs. Use **Settings** before or after generation to adjust depth and method.
4. Select **Save GLB**. The file contains idle, walk, run and jump. The viewer supplies the jump height.

For a four-view sheet, place the front and right-facing views on top, back and left-facing below. Align the heights and leave clear gutters. The [yellow robot sheet](docs/media/web-robot.png) illustrates the layout.

[![The yellow robot idles, walks, runs and jumps in the new preview.](docs/media/web-demo.gif)](docs/media/web-demo.mp4)

[Watch the 8-second demo (MP4)](docs/media/web-demo.mp4)

Single image estimates the hidden surfaces. By body part rounds the head and limbs individually. If a small feature disappears, try Classic silhouette. Four views adds side and back detail, although patterns can stretch near seams. See [web controls, tests and motion credits](web/README.md).

## Build a character in Colab and explore a town

The remaining instructions describe the Colab workflow. It uses GPU models for reconstruction and includes a fifth motion, jogging.

<p align="center">
  <a href="https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/01_Image_to_Taka_Motion_L4.ipynb"><img alt="Open In Colab" src="https://colab.research.google.com/assets/colab-badge.svg"></a>
  <a href="LICENSING.md"><img alt="Tutorial code: MIT" src="https://img.shields.io/badge/tutorial%20code-MIT-2ea44f"></a>
  <img alt="Output: GLB" src="https://img.shields.io/badge/output-GLB-blue">
  <img alt="Viewer: three.js" src="https://img.shields.io/badge/viewer-three.js-black">
</p>

<p align="center"><a href="docs/media/takanyan-run.mp4"><img src="docs/media/takanyan-run.webp" alt="Takanyan, a cat-eared character made from one picture, runs up a street towards the camera, is followed from behind as she runs and jumps, and then the camera pulls back until Tokyo Tower stands over the whole town" width="100%"></a></p>

<p align="center"><sub>This is <b>Takanyan</b>. She began as one 2D drawing; Image2Playable made everything else. Here she runs through a town built by <a href="https://github.com/ntakafumi/hakoniwa-city">HakoniwaCity</a>, and the last shot pulls back from her, without a cut, to Tokyo Tower over the whole town. <a href="docs/media/takanyan-run.mp4">Video, 15 s (MP4)</a></sub></p>

## From a drawing to a character you play

<p align="center"><img src="docs/media/pipeline.svg" alt="One picture, then a 3D model, then a skeleton, then five motions, then a character you play" width="100%"></p>

- **A 3D model from one image.** Shape and colour are generated from a single front-view picture (TRELLIS, or Pixal3D in notebook 03).
- **A skeleton without a rigger.** Bones and skin weights are inferred for the generated body (SkinTokens / TokenRig).
- **Motions that were tuned in a real game.** Idle, walk, jog, run and jump are moved onto the new skeleton, not faked with a sine wave. See [Who is Taka?](#who-is-taka)
- **Play at once.** A viewer in the browser: W A S D to move, Shift to run, Space to jump.
- **A file you keep.** The result is an animated GLB you can use elsewhere.

## Colab T4 pilot

[Open notebook 06 in Colab](https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/06_ImageToPlayable_Colab_T4.ipynb) and select **T4 GPU**.
Upload a picture to reconstruct a textured mesh with TripoSR, rig it with TokenRig and transfer the five Taka motion clips.
Use WASD or the arrow keys to move, hold Shift to run, and press Space to jump. Export the animated GLB from the notebook.

Basic-motion GLBs were produced on free Colab T4. Free T4 availability depends on Colab capacity.
The optional Kimodo section takes a text prompt, generates up to ten seconds of motion, and maps the result to a key such as **F**.
Takanyan's ten-second dance was generated and exported on Colab T4 using Compute Units. The F-key playback was checked in Chrome.
See [Validation](VALIDATION.md) for the tested scope and [Licensing](LICENSING.md) for upstream model terms.

## Start in three steps

1. **Put the source on Google Drive.** Download this repository (**Code → Download ZIP**), unpack it, and place the folder on your Drive as shown in [Set up](#set-up-put-the-source-on-google-drive).
2. **Open notebook 01 in Colab** and choose an **L4 GPU**. [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/01_Image_to_Taka_Motion_L4.ipynb)
3. **Give it your picture and run the cells in order.** At the end your character is standing in the viewer. Move it, then save the result ZIP.

A full body, facing front, arms held away from the body (an A or T pose) works best. Use only pictures you have the right to use. The details are in [What picture works](#what-picture-works-and-what-can-go-wrong).

## Then give your character a town

<table>
  <tr>
    <td width="52%"><a href="https://github.com/ntakafumi/hakoniwa-city"><img src="https://raw.githubusercontent.com/ntakafumi/hakoniwa-city/main/docs/media/hero.webp" alt="At dusk a character runs along a beach; the camera draws back until the whole coast and town are in view"></a></td>
    <td>
      <b><a href="https://github.com/ntakafumi/hakoniwa-city">HakoniwaCity</a></b> is the companion project: type a place name and get a 3D town you can run through, built from OpenStreetMap, in one HTML file.<br><br>
      Press <b>Character GLB</b> there and choose the file you made here. The streets, the crossings and the beach are now your character's.
    </td>
  </tr>
</table>

## Who is Taka?

Taka is the main character of **TakaBounce Campus 3D**, a 3D action game that the author of this repository (Takafumi Nakanishi) is developing. The game has not been released yet, so you cannot play it or look Taka up anywhere — this page is all you need.

"Taka's tuned motions" are the idle, walk, jog, run and jump that were adjusted by hand, over many rounds of play, until they felt right in that game. Image2Playable takes those five motions and puts them on *your* character: you bring one picture, and the character made from it moves the way the game's hero does. Only the motion record is included here; Taka's own 3D model and textures are not, and you do not need the game.

## The five motions

Idle, walk, jog, run and jump. `motions/taka-motion.json` records frame-by-frame bone directions, body orientations, speed information and the game jump trajectory. It contains no Taka mesh or textures. Motions are retargeted rather than replaced by sine-wave animation. Global amplitude stays at 1.0; neutral foot orientation, joint-local weights/deformation and floor clearance are corrected. Different body proportions still lead to different hand and foot positions.

## Which notebook do I open?

Start with **01** if you have a picture. The others are for when you already have part of the way done.

| Notebook | Purpose | Runtime | Open |
| --- | --- | --- | --- |
| [`01_Image_to_Taka_Motion_L4.ipynb`](01_Image_to_Taka_Motion_L4.ipynb) | Image generation, rigging, retargeting and controls | Colab L4 GPU | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/01_Image_to_Taka_Motion_L4.ipynb) |
| [`02_Existing_Rig_to_Taka_Motion.ipynb`](02_Existing_Rig_to_Taka_Motion.ipynb) | Retarget an existing rigged GLB | Colab CPU is sufficient | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/02_Existing_Rig_to_Taka_Motion.ipynb) |
| [`03_Pixal3D_Mesh_Refinement.ipynb`](03_Pixal3D_Mesh_Refinement.ipynb) | Generate from one PNG/JPEG with Pixal3D, then refine the texture | Colab L4 GPU | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/03_Pixal3D_Mesh_Refinement.ipynb) |
| [`04_GLB_to_Taka_Motion.ipynb`](04_GLB_to_Taka_Motion.ipynb) | Rig one static GLB and apply the same Taka motions as 02 | Colab L4 GPU | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/04_GLB_to_Taka_Motion.ipynb) |
| [`05_Paint3D_Texture_Refinement.ipynb`](05_Paint3D_Texture_Refinement.ipynb) | Refine the base colour of an existing GLB with Paint3D UV Tile | Colab L4 GPU | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/ntakafumi/ImageToPlayable/blob/main/05_Paint3D_Texture_Refinement.ipynb) |

Notebook 03 takes one PNG/JPEG, removes the background when needed, runs CUDA Pixal3D, and uses the saved source camera to refine the base colour. It saves `model.refined.glb`, the original generated GLB, and comparison images. Notebook 04 takes one static GLB and applies the same TokenRig settings as 01 and the same Taka motion reference as 02.

Notebook 05 is standalone. Open the notebook in Colab, select an L4 GPU, and upload one GLB when prompted.
The GLB must have one mesh primitive, its existing UVs, a PNG base-colour image and a separate metallic-roughness image.
The notebook applies Paint3D UV Tile to the existing colours at 1024 × 1024 and returns an updated GLB, PNGs and the run configuration.
See the [model and dependency terms](LICENSING.md#notebook-05).

## Set up: put the source on Google Drive

Copy the GitHub source tree to:

```text
My Drive/Colab Notebooks/GameCreation/MotionStudio/10_ImageToCharacter/
  01_Image_to_Taka_Motion_L4.ipynb
  02_Existing_Rig_to_Taka_Motion.ipynb
  03_Pixal3D_Mesh_Refinement.ipynb
  reference/
  tools/
  motions/taka-motion.json
  integration/
  MOTIONS_LICENSE.md
```

If using the downloadable source ZIP, extract it before placing the folder on Drive.
Notebooks 01–04 do not ask you to upload the source ZIP or generate source files from
embedded code. They execute the ordinary source files on mounted Drive.

## Run it, step by step

1. Open a notebook from Drive in Google Colab.
2. Select an L4 GPU for notebook 01; notebook 02 does not need a GPU.
3. Mount Drive in the first cell and set `PROJECT_DIR` to the source-tree folder.
4. Run the environment setup cell.
5. Set `IMAGE_PATH` or `RIG_PATH` to a Drive file. Leave it empty to choose an input file for upload.
6. Run retargeting and viewer cells, then inspect the result.
7. Save the result ZIP under `PROJECT_DIR/outputs/<run-id>/`. Downloading it to your PC is optional.

Default source path:

```python
PROJECT_DIR = '/content/drive/MyDrive/Colab Notebooks/GameCreation/MotionStudio/10_ImageToCharacter'
```

Other paths, including shared drives, can be used. Code and the Taka motion reference
are read directly from Drive. Dependencies, model weights, intermediate results and
the local viewer run in Colab's temporary storage. The source tree is not rewritten.
Weights are obtained from official sources. No paid generation API is used, but Colab
compute may incur charges.

## Controls in the viewer

WASD moves; Shift runs; Space jumps. Drag and wheel control the camera. Buttons preview each motion in place and select front/side/back views. Pause and the slider inspect an exact pose. The recording button saves a walk/run/jump WebM or MP4 (browser dependent).

The jump trajectory is already baked into the GLB and is not added again by the viewer. Validation warnings remain in the diagnostic JSON. Failed transfers are not replaced with another character or simple fallback animations.

## What picture works, and what can go wrong

Use an authorized full-body, front-facing A/T-pose image with separated arms. Unseen surfaces and depth are inferred. Rigging failures, collapsed joints, foot sliding and intersections can remain, particularly with unusual proportions and clothing. Direction checks do not guarantee visual quality or collision-free geometry.

## What is in the box

- `reference/`: L4 setup, TRELLIS generation, TokenRig and viewer
- `tools/colab_runtime.py`: notebook input, process, viewer and result-saving helpers
- `tools/`: semantic mapping, motion transfer, foot calibration, joint-local correctives and validation
- `motions/taka-motion.json`: animation reference without Taka geometry
- `build_notebook.py`: generate notebooks
- `check_release.py`: source and release checks

## Licences: read this before any commercial use

Original independent tutorial code and documentation: MIT. The Blender API script `tools/animate10.py`: GPL-3.0-or-later. Full texts are in `LICENSES/`. Combinations with Blender must comply with the applicable GPL terms. Ordinary GLB or video output does not automatically become GPL-licensed.

**The image-generation environment in notebook 01 is not commercially unrestricted.** The pinned nvdiffrast and Gaussian rasterizer components limit use to non-commercial research and evaluation. Commercial asset production or generation services require appropriate separate permissions or replacement and validation of the restricted components. MIT/GPL licensing of the tutorial does not remove upstream use restrictions.

Notebook 02 reopens completed results without rerunning image generation. This does not settle permissions for the original generation purpose, input artwork or motion data.
See [LICENSING.md](LICENSING.md), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), and the separate motion terms in [MOTIONS_LICENSE.md](MOTIONS_LICENSE.md).
Takanyan and Taka images, meshes, textures and the game environment are not bundled.

### Commercial-use scope of notebooks 03 and 04

| Notebook | Relevant terms |
| --- | --- |
| 03 (Pixal3D generation and refinement) | The selected Pixal3D components and BiRefNet-lite weights have permissive licenses. DINOv3 uses its own license, which allows commercial use subject to conditions including use restrictions. NAF and the adapted texture-projection code are Apache-2.0. |
| 04 (TokenRig and motion transfer) | The published TokenRig code and checkpoints are MIT. The rig-only setup skips the TRELLIS image-generation path used in 01. The rigging dependencies and the bundled Taka motion reference (CC BY 4.0) keep their own terms. |

See [LICENSING.md](LICENSING.md), [third-party notices](THIRD_PARTY_NOTICES.md) and [motion terms](MOTIONS_LICENSE.md). Clear rights to the input artwork and any third-party content separately. See [validation](VALIDATION.md) for what has run on Colab.

## Background reading

Taka is the author's game character with an existing rig, skinning and developed basic animations. See the [Kimodo article](https://zenn.dev/nakanishitf/articles/86ee54b68edee8) for motion-retargeting context.

## What has been tested

The mesh-generation, rigging, five-motion retargeting and animated-GLB export stages were run on a Colab L4. The existing-rig resume path was also run. Browser loading, view changes and paused pose inspection were checked. The motion reference is byte-identical to the previous 10N experiment. Joint-deformation warnings remain in the tested examples; see [VALIDATION.md](VALIDATION.md).

Completed `character-taka-result.zip` files can be reopened in notebook 02. The model hash, motion reference, five clips and direction report are checked before reuse; the existing animation is not applied twice.
