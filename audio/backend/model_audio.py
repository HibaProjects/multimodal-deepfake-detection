"""Détection audio REAL / FAKE (wav2vec2 fine-tuné sur FoR + ASVspoof 2019).

Utilisation :
    from model_audio import AudioDetector
    det = AudioDetector("best_forasv.pth")
    print(det.predict("fichier.wav"))     # audio seul
    print(det.predict("video.mp4"))       # vidéo : la piste sonore est extraite

Dépendances : torch, transformers, numpy, et ffmpeg installé sur la machine.
"""
import os, subprocess
import numpy as np
import torch, torch.nn as nn
from transformers import Wav2Vec2Config, Wav2Vec2Model

SR = 16000
N = 2 * SR                      # segments de 2 s, comme à l'entraînement
# Règle de décision (calibrée sur les données de réglage FoR / ASVspoof / FakeAVCeleb, pas sur le test).
# On regarde la probabilité de fake MOYENNE des segments de 2 s :
#   < REAL_BELOW -> REAL | >= FAKE_ABOVE -> FAKE | entre les deux -> INCERTAIN (ex. deepfake partiel)
REAL_BELOW = float(os.getenv("REAL_BELOW", "0.05"))
FAKE_ABOVE = float(os.getenv("FAKE_ABOVE", "0.30"))
THRESHOLD = REAL_BELOW          # seuil par segment, utilisé seulement pour l'indicateur ratio_fake
MIN_RMS = 0.005                 # segments plus faibles = silence, ignorés


class W2VClassifier(nn.Module):
    def __init__(self):
        super().__init__()
        self.backbone = Wav2Vec2Model(Wav2Vec2Config())      # architecture wav2vec2-base, sans téléchargement
        self.layer_w = nn.Parameter(torch.zeros(self.backbone.config.num_hidden_layers + 1))
        self.head = nn.Sequential(nn.Dropout(0.2), nn.Linear(self.backbone.config.hidden_size, 1))

    def forward(self, x):
        hs = torch.stack(self.backbone(x, output_hidden_states=True).hidden_states, 0)
        w = torch.softmax(self.layer_w, 0)[:, None, None, None]
        return self.head((hs * w).sum(0).mean(1)).squeeze(-1)


def _ffmpeg_candidates():
    """Exécutables ffmpeg à essayer, dans l'ordre : variable FFMPEG_BIN, ffmpeg du PATH, ffmpeg de imageio-ffmpeg."""
    cands = []
    if os.getenv("FFMPEG_BIN"):
        cands.append(os.getenv("FFMPEG_BIN"))
    cands.append("ffmpeg")
    try:
        import imageio_ffmpeg
        cands.append(imageio_ffmpeg.get_ffmpeg_exe())
    except Exception:
        pass
    return cands


def read_audio(path, max_seconds=None):
    """Audio mono 16 kHz (float32) via ffmpeg. Renvoie (audio, erreur) : un seul des deux est None."""
    errors = []
    for exe in _ffmpeg_candidates():
        cmd = [exe, "-v", "error", "-i", str(path)]
        if max_seconds:
            cmd += ["-t", str(max_seconds)]                  # n'analyse que les premières secondes
        cmd += ["-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
        try:
            r = subprocess.run(cmd, capture_output=True)
        except (FileNotFoundError, OSError) as e:
            errors.append(f"[{exe}] impossible à lancer : {e}")
            continue
        err = r.stderr.decode("utf-8", errors="replace").strip()
        if r.returncode != 0:
            errors.append(f"[{exe}] code de retour {r.returncode} : {err[-200:] or 'aucun message'}")
            continue
        if len(r.stdout) == 0:
            return None, "aucune piste audio dans le fichier"
        w = np.frombuffer(r.stdout, dtype=np.float32)
        if len(w) < SR:
            return None, f"audio trop court ({len(w) / SR:.2f} s, minimum 1 s)"
        return w, None
    return None, "ffmpeg a échoué : " + " | ".join(errors)


class AudioDetector:
    def __init__(self, checkpoint, device=None):
        self.device = torch.device(device or ("cuda" if torch.cuda.is_available() else "cpu"))
        self.model = W2VClassifier()
        self.model.load_state_dict(torch.load(checkpoint, map_location="cpu"))   # strict : signale tout écart
        self.model.to(self.device).eval()

    @torch.no_grad()
    def predict(self, path, threshold=THRESHOLD, max_seconds=None):
        if not os.path.exists(path):
            raise FileNotFoundError(path)
        w, err = read_audio(path, max_seconds)
        if w is None:
            return {"verdict": "PAS D'AUDIO", "ratio_fake": None, "segments": 0, "raison": err}
        segs = [w[i:i + N] for i in range(0, len(w), N)]
        if len(segs) > 1 and len(segs[-1]) < SR:
            segs = segs[:-1]
        segs = [s for s in segs if np.sqrt((s ** 2).mean()) > MIN_RMS]
        if not segs:
            return {"verdict": "PAS DE PAROLE DÉTECTÉE", "ratio_fake": None, "segments": 0}
        batch = []
        for s in segs:
            s = np.pad(s, (0, N - len(s))) if len(s) < N else s
            batch.append((s - s.mean()) / (s.std() + 1e-6))
        x = torch.from_numpy(np.stack(batch).astype(np.float32)).to(self.device)
        probs = torch.cat([torch.sigmoid(self.model(x[i:i + 16]).float()).cpu()
                           for i in range(0, len(x), 16)]).numpy()
        ratio = float((probs >= threshold).mean())
        p_mean = float(probs.mean())
        verdict = "FAKE" if p_mean >= FAKE_ABOVE else "REAL" if p_mean < REAL_BELOW else "INCERTAIN"
        return {"verdict": verdict, "p_fake_moyenne": round(p_mean, 4), "ratio_fake": round(ratio, 3),
                "p_max": round(float(probs.max()), 4),
                "probs_segments": [round(float(p), 3) for p in probs], "segments": len(probs)}

if __name__ == "__main__":
    import sys
    print(AudioDetector(sys.argv[1]).predict(sys.argv[2]))