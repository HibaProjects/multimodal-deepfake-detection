# Video model: results

All tests split videos **by person**: the model is always scored on people it has never seen.

## FakeAVCeleb
| Model | Test | Videos | Accuracy | Precision | Recall | AUC | False alarms | Missed fakes |
|---|---|---|---|---|---|---|---|---|
| FakeAVCeleb model | 5-fold cross-validation | 1,000 | **99.7%** | 1.000 | 0.994 | 0.99996 | 0 / 500 | 3 / 500 |
| Celeb-DF model | no retraining | 1,000 | 56.2% | 1.000 | 0.124 | 0.817 | 0 / 500 | 438 / 500 |

- Per group of people: 99.1% to 100%.
- The 3 missed fakes are all `FakeVideo-RealAudio`.
- Real face + fake voice (`RealVideo-FakeAudio`, Celeb-DF model): 199 / 200 called REAL, the expected answer for a face-only model.

## Celeb-DF v2
| Test | Videos | Accuracy | AUC |
|---|---|---|---|
| 5-fold cross-validation by person (3 epochs) | 400 | 91.2% (95% CI 88.5–94.0) | 0.970 (0.956–0.983) |
| Single split, test set | 64 | 90.6% | 0.980 |
| People never used in training | 170 | 88.2% | 0.963 |
| YouTube-real (all real) | 100 | 91 called REAL | — |

3 vs 5 epochs: no meaningful difference (91.2% vs 90.5%), 3 kept.

## Backend tests (`../tests_backend/test_backend.py`)
| Case | Result |
|---|---|
| no face, corrupt file, .txt and .wav refused, single frame, two faces, vertical video, low resolution | all handled correctly |
| **same clip in mp4 / mov / avi / mkv / webm** | **scores differ: 0.42 (H.264 mp4) to 0.99 (mov, avi, webm)** |

The format test shows that the model is sensitive to **compression**: the same faces get different scores
depending on the codec. This is a known shortcut risk (real and fake videos of a dataset may be compressed
differently). It is being measured on real videos (notebook 14) before deciding on retraining with compression augmentation.

## How to read these results
- **FakeAVCeleb is close to saturated**: many detectors reach about 99% once trained on it.
- **Generalisation is the real difficulty**: the Celeb-DF model never raised a false alarm on FakeAVCeleb but missed most fakes, made with other methods (FaceSwap, FSGAN, Wav2Lip).
- Speed: about 1 s per video on a Mac M4 GPU, about 2 s on CPU.

## Limits
- New deepfake methods can be missed.
- Compression and codec change the score.
- Blurry or very low-resolution real videos can be flagged as fake.
- Only the largest face of each frame is analysed.
