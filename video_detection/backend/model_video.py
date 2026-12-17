"""Video deepfake detection REAL / FAKE (EfficientNet-B0 on face crops, trained on FakeAVCeleb).

Usage:
    from model_video import VideoDetector
    det = VideoDetector("video_efficientnet_b0_fakeav.pth")
    print(det.predict("video.mp4"))

Only the IMAGE of the video is analysed (the faces). The sound is handled by the audio backend.

Dependencies: torch, torchvision, opencv-python (>= 4.8), numpy, pillow.
"""
import os
import urllib.request
from pathlib import Path

import cv2
import numpy as np
import torch
import torch.nn as nn
from PIL import Image
from torchvision import transforms
from torchvision.models import efficientnet_b0

HERE = Path(__file__).resolve().parent
FACE_DETECTOR = Path(os.getenv("FACE_DETECTOR", HERE / "face_detection_yunet_2023mar.onnx"))
DETECTOR_URL = ("https://github.com/opencv/opencv_zoo/raw/main/models/face_detection_yunet/"
                "face_detection_yunet_2023mar.onnx")

N_FRAMES = int(os.getenv("N_FRAMES", "16"))      # frames spread evenly over the video, as in training
IMAGE_SIZE = 224                                 # EfficientNet-B0 input
FACE_MARGIN = 0.3                                # margin around the face (keeps the edges of the deepfake)
DETECT_MAX_SIDE = 640                            # frames are shrunk to this size to find the face faster
# Decision rule (5-fold cross-validation by person on FakeAVCeleb):
# mean fake probability of the faces >= THRESHOLD -> FAKE, otherwise REAL
THRESHOLD = float(os.getenv("THRESHOLD", "0.5"))

EVAL_TF = transforms.Compose([
    transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize((0.485, 0.456, 0.406), (0.229, 0.224, 0.225)),   # ImageNet
])


def build_model():
    """EfficientNet-B0 with 1 output, exactly as in training (no download needed)."""
    model = efficientnet_b0(weights=None)
    model.classifier[1] = nn.Linear(model.classifier[1].in_features, 1)
    return model


def get_device(device=None):
    if device:
        return torch.device(device)
    if torch.cuda.is_available():
        return torch.device("cuda")
    if torch.backends.mps.is_available():
        return torch.device("mps")          # Mac Apple Silicon
    return torch.device("cpu")


def load_face_detector():
    """YuNet face detector (OpenCV). Downloaded once (230 KB) if the file is missing."""
    if not FACE_DETECTOR.exists() or FACE_DETECTOR.stat().st_size < 100_000:
        urllib.request.urlretrieve(DETECTOR_URL, FACE_DETECTOR)
    return cv2.FaceDetectorYN.create(str(FACE_DETECTOR), "", (320, 320), 0.7, 0.3, 50)


def read_frames(path, n_frames=N_FRAMES):
    """n_frames evenly spread over the video. Returns (frames, error): one of the two is None."""
    cap = cv2.VideoCapture(str(path))
    if not cap.isOpened():
        return None, "file cannot be read as a video"
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    fps = cap.get(cv2.CAP_PROP_FPS) or 0
    frames = []
    if total > 0:
        for i in np.unique(np.linspace(0, total - 1, n_frames).astype(int)):
            cap.set(cv2.CAP_PROP_POS_FRAMES, int(i))
            ok, frame = cap.read()
            if ok and frame is not None:
                frames.append((int(i), frame))
    if not frames:                       # some files report no frame count: read them in order
        cap.release()
        cap = cv2.VideoCapture(str(path))
        all_frames = []
        while len(all_frames) < 3000:
            ok, frame = cap.read()
            if not ok:
                break
            all_frames.append(frame)
        for i in np.unique(np.linspace(0, len(all_frames) - 1, n_frames).astype(int)) if all_frames else []:
            frames.append((int(i), all_frames[i]))
    cap.release()
    if not frames:
        return None, "no image could be read from the file (corrupt or not a video)"
    return {"frames": frames, "fps": fps, "total": total or len(frames)}, None


class VideoDetector:
    def __init__(self, checkpoint, device=None):
        self.device = get_device(device)
        self.model = build_model()
        self.model.load_state_dict(torch.load(checkpoint, map_location="cpu"))   # strict: reports any mismatch
        self.model.to(self.device).eval()
        self.detector = load_face_detector()

    def crop_face(self, frame):
        """Largest face of the frame, square crop with margin, 224 x 224. Returns (face, n_faces)."""
        h_img, w_img = frame.shape[:2]
        scale = min(1.0, DETECT_MAX_SIDE / max(h_img, w_img))
        small = cv2.resize(frame, (int(w_img * scale), int(h_img * scale))) if scale < 1 else frame
        self.detector.setInputSize((small.shape[1], small.shape[0]))
        _, faces = self.detector.detect(small)
        if faces is None or len(faces) == 0:
            return None, 0
        x, y, w, h = max(faces, key=lambda f: f[2] * f[3])[:4] / scale
        cx, cy, side = x + w / 2, y + h / 2, max(w, h) * (1 + FACE_MARGIN)
        x0, y0 = int(max(0, cx - side / 2)), int(max(0, cy - side / 2))
        x1, y1 = int(min(w_img, cx + side / 2)), int(min(h_img, cy + side / 2))
        if x1 <= x0 or y1 <= y0:
            return None, len(faces)
        face = cv2.resize(frame[y0:y1, x0:x1], (IMAGE_SIZE, IMAGE_SIZE), interpolation=cv2.INTER_AREA)
        return face, len(faces)

    @torch.no_grad()
    def predict(self, path, threshold=THRESHOLD):
        if not os.path.exists(path):
            raise FileNotFoundError(path)
        video, err = read_frames(path)
        if video is None:
            return {"verdict": "UNREADABLE", "p_fake_mean": None, "frames": 0, "reason": err}

        crops, frame_ids, max_faces = [], [], 0
        for frame_id, frame in video["frames"]:
            face, n = self.crop_face(frame)
            max_faces = max(max_faces, n)
            if face is not None:
                crops.append(face)
                frame_ids.append(frame_id)
        if not crops:
            return {"verdict": "NO FACE", "p_fake_mean": None, "frames": len(video["frames"]), "faces": 0,
                    "reason": "no face found in the sampled frames"}

        batch = torch.stack([EVAL_TF(Image.fromarray(cv2.cvtColor(c, cv2.COLOR_BGR2RGB))) for c in crops])
        probs = torch.cat([torch.sigmoid(self.model(batch[i:i + 16].to(self.device)).squeeze(1).float()).cpu()
                           for i in range(0, len(batch), 16)]).numpy()
        p_mean = float(probs.mean())
        fps = video["fps"]
        return {
            "verdict": "FAKE" if p_mean >= threshold else "REAL",
            "p_fake_mean": round(p_mean, 4),
            "ratio_fake": round(float((probs >= threshold).mean()), 3),
            "p_max": round(float(probs.max()), 4),
            "probs_frames": [round(float(p), 3) for p in probs],
            "frame_numbers": frame_ids,
            "times_s": [round(f / fps, 2) for f in frame_ids] if fps else None,
            "frames": len(video["frames"]),
            "faces": len(crops),
            "max_faces_in_a_frame": int(max_faces),
        }


if __name__ == "__main__":
    import sys
    print(VideoDetector(sys.argv[1]).predict(sys.argv[2]))
