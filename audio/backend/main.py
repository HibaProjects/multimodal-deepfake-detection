"""Backend FastAPI pour le modèle audio REAL / FAKE.

Lancer :  uvicorn main:app --host 0.0.0.0 --port 8000
Docs interactives : http://localhost:8000/docs
"""
import os, shutil, tempfile, threading
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from model_audio import AudioDetector

CHECKPOINT = os.getenv("MODEL_PATH", "best_forasv_favc.pth")
MAX_MB = int(os.getenv("MAX_UPLOAD_MB", "100"))          # taille maximale d'un fichier
MAX_SECONDS = int(os.getenv("MAX_SECONDS", "60"))        # durée analysée (accélère la réponse)
ALLOWED = {".wav", ".mp3", ".flac", ".ogg", ".m4a", ".aac", ".mp4", ".mov", ".avi", ".mkv", ".webm"}

state = {}
lock = threading.Lock()                                   # un seul calcul à la fois (mémoire GPU/CPU)


@asynccontextmanager
async def lifespan(app):
    if shutil.which("ffmpeg") is None:
        print("ATTENTION : ffmpeg est introuvable, installe-le (voir README).")
    state["detector"] = AudioDetector(CHECKPOINT)          # chargé UNE fois au démarrage
    print("Modèle audio chargé sur :", state["detector"].device)
    yield
    state.clear()


app = FastAPI(title="Détection deepfake audio", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": "detector" in state, "ffmpeg": shutil.which("ffmpeg") is not None}


@app.post("/analyze/audio")
def analyze_audio(file: UploadFile = File(...)):
    """Accepte un fichier audio OU une vidéo (la piste sonore est extraite). Renvoie le verdict audio."""
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED:
        raise HTTPException(400, f"Format non supporté ({ext or 'inconnu'}). Formats acceptés : {sorted(ALLOWED)}")

    with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
        path, size = tmp.name, 0
        while chunk := file.file.read(1024 * 1024):
            size += len(chunk)
            if size > MAX_MB * 1024 * 1024:
                tmp.close(); os.remove(path)
                raise HTTPException(413, f"Fichier trop gros (max {MAX_MB} Mo).")
            tmp.write(chunk)
    try:
        with lock:
            result = state["detector"].predict(path, max_seconds=MAX_SECONDS)
        result["fichier"] = file.filename
        return result
    except Exception as e:
        raise HTTPException(500, f"Erreur d'analyse : {e}")
    finally:
        if os.path.exists(path):
            os.remove(path)