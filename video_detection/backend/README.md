# Video backend: REAL / FAKE detection

Service that analyses the **faces** of a video and returns a verdict (`REAL`, `FAKE`, `NO FACE`...).
Model: EfficientNet-B0 (ImageNet pretrained), fine-tuned on face crops from FakeAVCeleb.
This service does **not** listen to the sound: the audio part is handled by the audio backend (port 8000).

## Installation
```
conda create -n deepfake_env python=3.11 -y
conda activate deepfake_env
pip install -r requirements.txt
```
`torch` is heavy: without a graphics card the CPU version is enough (`pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu`).
On a Mac with an Apple chip the model runs on the GPU (`mps`) automatically.

## The model
Put these files in this folder (**not versioned in Git**):
- `video_efficientnet_b0_fakeav.pth` (16 MB): the trained model. Download link: *to complete (Drive)*. Other location: environment variable `MODEL_PATH`.
- `face_detection_yunet_2023mar.onnx` (230 KB): the OpenCV YuNet face detector. Downloaded automatically at the first start if missing.

## Run
```
uvicorn main:app --host 0.0.0.0 --port 8001
```
Wait for `Video model loaded on: mps` (or `cpu`). Interactive docs: http://localhost:8001/docs

## API
- `GET /health`: service status (`model_loaded`, `model`, `device`).
- `POST /analyze/video`: send a file (field `file`). Accepted formats: mp4, mov, avi, mkv, webm, m4v. Maximum size: 200 MB.

Example answer:
```json
{"verdict": "FAKE", "p_fake_mean": 0.9731, "ratio_fake": 1.0, "p_max": 0.995,
 "probs_frames": [0.97, 0.98, 0.96, ...], "frame_numbers": [0, 13, 26, ...], "times_s": [0.0, 0.52, 1.04, ...],
 "frames": 16, "faces": 16, "max_faces_in_a_frame": 1, "seconds": 1.1, "file": "example.mp4"}
```

## How a video is analysed
1. 16 frames are taken, evenly spread over the whole video.
2. In each frame, the YuNet detector finds the faces; the **largest** face is kept.
3. The face is cropped as a square with a 30% margin (deepfake traces are often at the edges of the face), resized to 224 × 224.
4. EfficientNet-B0 gives each face a fake probability.
5. The video score is the **mean** of the face probabilities.

## Possible verdicts
| Verdict | Meaning |
|---|---|
| `REAL` | mean fake probability of the faces < 0.5 |
| `FAKE` | mean fake probability of the faces >= 0.5 |
| `NO FACE` | no face found in the 16 frames (the decision must rely on the audio) |
| `UNREADABLE` | the file cannot be read as a video (see the field `reason`) |

Threshold adjustable without changing the code: environment variable `THRESHOLD` (0.5).

## Measured performance
Notebook `../notebooks/` (videos split **by person**: the model is always tested on people it has never seen):

| Test | Videos | Accuracy | AUC | False alarms | Missed fakes |
|---|---|---|---|---|---|
| FakeAVCeleb, 5-fold cross-validation | 1,000 | 99.7% | 0.99996 | 0 / 500 | 3 / 500 |
| Celeb-DF v2, 5-fold cross-validation (Celeb-DF model) | 400 | 91.2% | 0.970 | 19 / 200 | 16 / 200 |
| Celeb-DF model on FakeAVCeleb, no retraining | 1,000 | 56.2% | 0.817 | 0 / 500 | 438 / 500 |

Real face + fake voice (`RealVideo-FakeAudio`): 199 / 200 called `REAL`, which is the expected answer for the face. The voice is the audio model's job.
Speed: about 1 s per video on a Mac M4 GPU, about 2 s on CPU (longer for 4K phone videos).

## Limits to know
- FakeAVCeleb is an **easy** test once the model is trained on it: a score close to 1 is not a guarantee on other videos.
- **Generalisation**: the model trained on Celeb-DF only reached 56% on FakeAVCeleb. A detector recognises the traces of the generators it has seen; new deepfake methods can be missed.
- Blurry or very low-resolution real videos can be flagged as fake.
- Only the **largest** face of each frame is analysed: a fake face next to a bigger real face can be missed.
- No face in the video: no video verdict (`NO FACE`).

## Tests
`../tests_backend/test_backend.py`: 13 edge cases (no face, corrupt file, .txt and .wav refused, single frame, two faces,
vertical video, low resolution, the same video in mp4 / mov / avi / mkv / webm). Result: 13/13.

## Files
`main.py` (API), `model_video.py` (model, frame reading, face detection, decision rule), `requirements.txt`.
