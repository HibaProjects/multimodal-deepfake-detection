# Training of the video model (`training_video_fakeavceleb.ipynb`)

This notebook trains and evaluates the final video deepfake model (REAL / FAKE) used by the backend (`../backend/`).
It was run on a **Mac M4** (GPU `mps`); it also works on Kaggle or Colab (GPU `cuda`) or on CPU (slower).

## What the notebook does
1. Finds FakeAVCeleb_v1.2 on the computer (the folder that contains `RealVideo-RealAudio`).
2. Selects 1,000 videos and splits the **people** into 5 groups.
3. Crops the faces: 16 frames per video, YuNet face detector, largest face, 30% margin, 224 × 224.
4. Tests the earlier Celeb-DF model on FakeAVCeleb **without retraining** (generalisation).
5. Runs a **5-fold cross-validation by person** (each group is the test once).
6. Trains the final model on all 1,000 videos and saves `models/video_efficientnet_b0_fakeav.pth` (16 MB).

The same steps exist as a script: `python -m src.video.train prepare | evaluate | cv | final`.

## Requirements
- FakeAVCeleb_v1.2 unzipped in `data/raw/` (or anywhere in Downloads / Desktop / Documents).
- `models/face_detection_yunet_2023mar.onnx` (OpenCV YuNet, 230 KB).
- For step 4 only: `models/video_efficientnet_b0_final.pth` (the Celeb-DF model).
- Python packages: torch, torchvision, opencv-python, pandas, scikit-learn, matplotlib, pillow.

## Use
1. Put the notebook in `notebooks/` of the project.
2. Run every cell from top to bottom. Indicative time on a Mac M4: about 1.5 h (cropping 1–2 min, cross-validation about 1 h, final model about 15 min).
3. Do not version the `.pth` in Git: put it on the Drive and add the link in the README of `../backend/`.

## Data and splits
| Category | Face | Voice | Video label | Use |
|---|---|---|---|---|
| RealVideo-RealAudio | real | real | REAL | all 500 videos |
| FakeVideo-RealAudio | fake | real | FAKE | 250 videos (max 2 per person) |
| FakeVideo-FakeAudio | fake | fake | FAKE | 250 videos (max 2 per person) |
| RealVideo-FakeAudio | real | fake | REAL | 200 videos, side test only (the face is real) |

- Split **by person** (the `idXXXXX` folder): 500 people in 5 groups of 100. A person is never in training and test at the same time.
- 19,171 face crops; every video had a face.

## Training settings
EfficientNet-B0 (ImageNet), 3 epochs, batch 32, AdamW (lr 1e-4, weight decay 1e-4), BCE loss,
augmentation: horizontal flip + colour jitter (0.2). Video score = mean of the 16 face scores, threshold 0.5.
3 epochs were kept after comparing 3 and 5 epochs on Celeb-DF (no meaningful difference).

## Results of the reference run
| Test | Videos | Accuracy | AUC | False alarms | Missed fakes |
|---|---|---|---|---|---|
| FakeAVCeleb, 5-fold cross-validation | 1,000 | 99.7% | 0.99996 | 0 / 500 | 3 / 500 |
| Celeb-DF model on FakeAVCeleb, no retraining | 1,000 | 56.2% | 0.817 | 0 / 500 | 438 / 500 |

- Every group of people scored between 99.1% and 100%.
- The 3 missed fakes are all `FakeVideo-RealAudio`.
- Training loss in each fold: about 0.10 → 0.02 → 0.01; about 4 minutes per epoch on the Mac M4.

## How to read these results
- **FakeAVCeleb is close to saturated**: many detectors reach about 99% once trained on it, because its fakes leave visible traces.
- **Generalisation is the real difficulty**: the Celeb-DF model never raised a false alarm but missed most FakeAVCeleb fakes (different methods: FaceSwap, FSGAN, Wav2Lip).
- The numbers can vary slightly from one run to another: quote them as "about".

## Files
- `training_video_fakeavceleb.ipynb`: the notebook described here.
- `../backend/`: service that loads `video_efficientnet_b0_fakeav.pth` and exposes `POST /analyze/video`.

## Dataset
Khalid, H., Tariq, S., Kim, M., Woo, S. S. *FakeAVCeleb: A Novel Audio-Video Multimodal Deepfake Dataset.* NeurIPS 2021 Datasets and Benchmarks. Access by request form; the videos must not be redistributed.
