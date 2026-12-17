# Video Deepfake Detection

Detects whether the **face** in a video was manipulated by AI (face swap, lip-sync). The sound of the video is
analysed by the audio module; the two scores are combined by the fusion module.

## Pipeline
video → 16 frames spread over the whole video → face detection (OpenCV YuNet, largest face) → square crop with
30% margin, 224 × 224 → **EfficientNet-B0** (ImageNet pretrained, 1 output) → fake probability per face →
**mean** over the faces = fake probability of the video → `FAKE` if ≥ 0.5, else `REAL`.

## Folders
| Folder | Content |
|---|---|
| `backend/` | FastAPI service: `POST /analyze/video` on port 8001 (`main.py`, `model_video.py`) |
| `notebooks/` | Training and evaluation on FakeAVCeleb (5-fold cross-validation by person, final model) |
| `tests_backend/` | `test_backend.py`: 13 edge cases + accuracy on labelled folders |
| `models/` | Where the weights are (Drive, not in Git) |
| `dataset/` | Datasets, labels and splits |
| `evaluation/` | All the results |

## Run the backend
```
cd backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8001
```
Put `video_efficientnet_b0_fakeav.pth` from the Drive in `backend/` first. Docs: http://localhost:8001/docs

Answer of `POST /analyze/video` (field `file`):
```json
{"verdict": "FAKE", "p_fake_mean": 0.9731, "ratio_fake": 1.0, "p_max": 0.995, "probs_frames": [0.97, 0.98, ...],
 "frames": 16, "faces": 16, "max_faces_in_a_frame": 1, "seconds": 1.1, "file": "example.mp4"}
```
Other verdicts: `NO FACE` (no face in the 16 frames: rely on the audio), `UNREADABLE` (not a video).

## Main results
| Test | Videos | Accuracy | AUC |
|---|---|---|---|
| FakeAVCeleb, 5-fold cross-validation by person | 1,000 | 99.7% | 0.99996 |
| Celeb-DF v2, 5-fold cross-validation by person | 400 | 91.2% | 0.970 |
| Celeb-DF model on FakeAVCeleb (no retraining) | 1,000 | 56.2% | 0.817 |

Details and limits: `evaluation/README.md`.

## Dataset
FakeAVCeleb (Khalid et al., NeurIPS 2021) and Celeb-DF v2 (Li et al., CVPR 2020). Both are available on request
and must not be redistributed: no video or face crop is stored in this repository.
