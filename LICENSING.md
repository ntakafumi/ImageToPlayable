# License scope and generation restrictions

## Independent code and Blender scripts

The original independent tutorial code and documentation are MIT-licensed.
`tools/animate10.py`, which calls the Blender Python API, is provided under GPL-3.0-or-later.
The complete GPL text and the script source are included. MIT helper modules remain MIT-licensed and retain their notices; when combined with Blender, comply with the GPL requirements for that combination.
Blender and bpy binaries are downloaded separately and are not included in this repository.
See [Blender's licensing explanation](https://www.blender.org/about/license/) and [FAQ](https://www.blender.org/support/faq/).
A GPL-licensed production tool does not automatically make its ordinary GLB or video outputs GPL-licensed.

## Restricted dependencies in notebook 01

TRELLIS and SkinTokens code and the selected model cards identify their own licenses as MIT.
This does not describe the entire execution environment.
The mesh-generation path downloads, builds and uses the following restricted components:

| Component and pinned source | Terms relevant to use |
| --- | --- |
| [nvdiffrast, 253ac4f](https://raw.githubusercontent.com/NVlabs/nvdiffrast/253ac4fcea7de5f396371124af597e6cc957bfae/LICENSE.txt) | NVIDIA Source Code License, section 3.3: non-commercial research or evaluation, without direct or indirect monetary gain |
| [diff-gaussian-rasterization inside mip-splatting, dda02ab](https://raw.githubusercontent.com/autonomousvision/mip-splatting/dda02ab5ecf45d6edb8c540d9bb65c7e451345a9/submodules/diff-gaussian-rasterization/LICENSE.md) | Gaussian-Splatting License: non-commercial research and evaluation; other uses require permission |

Run this image-generation configuration only within the upstream permissions you hold.
For commercial production, obtain appropriate permissions or replace and validate the restricted components.
Downloading these dependencies separately does not remove their use restrictions.
Adding this notice does not authorize an otherwise prohibited use.

Notebook 02 can reopen an already completed result without executing the image-generation stage.
This distinction does not retrospectively authorize the purpose for which an asset was generated.

## Motions, characters and outputs

The Taka reference contains the creator's newly generated and subsequently adjusted motions, not MotionBricks sample-dataset clips, as confirmed by the creator.
Its separate license is specified in MOTIONS_LICENSE.md.
No third-party motion dataset, model weights, Taka/Takanyan meshes, textures or game environment are bundled.

Code licensing, permission to run a generation tool, and rights in an input or output are distinct.
Neither MIT nor GPL grants rights to someone else's input artwork, character or motion data.
The research-use terms above concern use of the respective software; they do not by themselves establish a new copyright license for every generated output.
Do not interpret this distinction as permission to use a research-only tool for commercial asset production.

## Notebook 03

Notebook 03 runs a pinned pixal3d.cpp CUDA build and downloads pinned
[Pixal3D single-view GGUF weights](https://huggingface.co/raven38/pixal3d-sv-q8_0-v1/tree/46d399ac986f45a0d7f5b1ca5058614d8729a131).
The Pixal3D and runtime notices are retained. DINOv3 uses its separate license
with use restrictions, redistribution conditions and research attribution
requirements. The NAF component retains Apache-2.0. Background removal uses the
MIT BiRefNet-lite ONNX conversion and MIT ONNX Runtime.
AssetFurnace's adapted texture routines retain Apache-2.0 and their notice.
This route does not install the restricted TRELLIS rasterizers used by notebook 01.

## Notebook 04

Notebook 04 starts with one static GLB and reuses the TokenRig and motion-transfer
paths from notebooks 01 and 02. Its setup does not build the TRELLIS
mesh-generation path listed above. The TokenRig code and published checkpoints,
third-party rigging dependencies, input assets, and the separate CC BY 4.0 motion license
retain their own terms.

## Notebook 05

The repository's MIT license covers the original notebook code. Notebook 05 retrieves the pinned Apache-2.0 Paint3D code and downloads checkpoints from their upstream model repositories at runtime. This source package contains only the notebook and related documentation for 05. See the [checkpoint and runtime notices](THIRD_PARTY_NOTICES.md#notebook-05-paint3d).

Apply the upstream model terms to your use. The Realistic Vision conversion's model card is tagged Apache-2.0, while the original publisher lists CreativeML Open RAIL-M. Account for the original model's use restrictions when using the conversion. Permission to publish an input GLB or a generated texture, character, or video also depends on the rights in the input artwork, mesh, and animation and on any terms from its earlier generation steps.

## Notebook 06 dependencies

- [TripoSR source](https://github.com/VAST-AI-Research/TripoSR) and [official weights](https://huggingface.co/stabilityai/TripoSR) identify MIT terms. The upstream notice is in `LICENSES/TripoSR-MIT.txt`.
- [SkinTokens / TokenRig source](https://github.com/VAST-AI-Research/SkinTokens) and [published weights](https://huggingface.co/VAST-AI/SkinTokens) identify MIT terms. The upstream notice is in `LICENSES/SkinTokens-MIT.txt`.
- The optional text-to-motion feature downloads [Kimodo source](https://github.com/nv-tlabs/kimodo/tree/e1c219c99b4b94ba48be1fb6a1cbc64ecee4c954), the [Kimodo-SOMA-RP-v1.2 checkpoint](https://huggingface.co/nvidia/Kimodo-SOMA-RP-v1.2) under the NVIDIA Open Model License, and [Meta Llama 3 8B Instruct](https://huggingface.co/meta-llama/Meta-Llama-3-8B-Instruct) under the Meta Llama 3 Community License and applicable use policy.
- The text encoder also uses the upstream LLM2Vec [MNTP](https://huggingface.co/McGill-NLP/LLM2Vec-Meta-Llama-3-8B-Instruct-mntp) and [supervised](https://huggingface.co/McGill-NLP/LLM2Vec-Meta-Llama-3-8B-Instruct-mntp-supervised) adapters. Consult both distributions' terms.

These dependencies are obtained at run time. This repository's tutorial-code license does not relicense upstream dependencies, character designs, input art or generated motion. Taka's reference motion retains its separate terms in `MOTIONS_LICENSE.md`.
