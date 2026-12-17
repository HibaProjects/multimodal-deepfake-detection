"""FastAPI backend for the video model REAL / FAKE.

Run:  uvicorn main:app --host 0.0.0.0 --port 8001
Interactive docs: http://localhost:8001/docs
(port 8001 so that it can run next to the audio backend on port 8000)
"""
import os, tempfile, threading, time
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from model_video import VideoDetector

CHECKPOINT = os.getenv("MODEL_PATH", "video_efficientnet_b0_fakeav.pth")
MAX_MB = int(os.getenv("MAX_UPLOAD_MB", "200"))          # maximum file size
ALLOWED = {".mp4", ".mov", ".avi", ".mkv", ".webm", ".m4v"}

state = {}
lock = threading.Lock()                                   # one analysis at a time (GPU/CPU memory)


@asynccontextmanager
async def lifespan(app):
    state["detector"] = VideoDetector(CHECKPOINT)          # loaded ONCE at startup
    print("Video model loaded on:", state["detector"].device)
    yield
    state.clear()


app = FastAPI(title="Video deepfake detection", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.get("/health")
def health():
    detector = state.get("detector")
    return {"status": "ok", "model_loaded": detector is not None,
            "model": os.path.basename(CHECKPOINT), "device": str(detector.device) if detector else None}


@app.post("/analyze/video")
def analyze_video(file: UploadFile = File(...)):
    """Accepts a video. Analyses the faces in 16 frames and returns the video verdict."""
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED:
        raise HTTPException(400, f"Unsupported format ({ext or 'unknown'}). Accepted formats: {sorted(ALLOWED)}")

    with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
        path, size = tmp.name, 0
        while chunk := file.file.read(1024 * 1024):
            size += len(chunk)
            if size > MAX_MB * 1024 * 1024:
                tmp.close(); os.remove(path)
                raise HTTPException(413, f"File too large (max {MAX_MB} MB).")
            tmp.write(chunk)
    try:
        start = time.time()
        with lock:
            result = state["detector"].predict(path)
        result["seconds"] = round(time.time() - start, 2)
        result["file"] = file.filename
        return result
    except Exception as e:
        raise HTTPException(500, f"Analysis error: {e}")
    finally:
        if os.path.exists(path):
            os.remove(path)
