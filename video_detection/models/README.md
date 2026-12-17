# Video model weights

Not stored in Git (`*.pth` and `*.onnx` are ignored). Download them from the team Drive, folder **video backend**,
and put them in `../backend/`:

| File | Size | Content |
|---|---|---|
| `video_efficientnet_b0_fakeav.pth` | 16 MB | EfficientNet-B0 trained on FakeAVCeleb (1,000 videos). Used by the backend. |
| `face_detection_yunet_2023mar.onnx` | 230 KB | OpenCV YuNet face detector (downloaded automatically if missing). |

Earlier model, kept for comparison (not used by the backend): `video_efficientnet_b0_final.pth`, trained on Celeb-DF v2 (400 videos).
