"""Teste le backend audio (le serveur doit tourner : uvicorn main:app --port 8000).

  python test_backend.py                                  # cas limites (fichiers du dossier courant)
  python test_backend.py --real DOSSIER_REAL --fake DOSSIER_FAKE    # précision sur des fichiers étiquetés

Dépendance : pip install requests
"""
import argparse, sys
from pathlib import Path
import requests

URL = "http://localhost:8000/analyze/audio"

def post(f):
    with open(f, "rb") as fh:
        r = requests.post(URL, files={"file": (f.name, fh)}, timeout=600)
    try:
        return r.status_code, r.json()
    except Exception:
        return r.status_code, {}

def edge_cases(folder):
    ok = total = 0
    def check(name, cond, detail):
        nonlocal ok, total
        total += 1; ok += bool(cond)
        print(f"[{'OK' if cond else 'ÉCHEC':5s}] {name:26s} {detail}")

    code, j = post(folder / "muet.mp4");              check("vidéo sans son", code == 200 and j.get("verdict") == "PAS D'AUDIO", f"{code} {j.get('verdict')} | {j.get('raison')}")
    code, j = post(folder / "trop_court.wav");        check("audio de 0,5 s", code == 200 and j.get("verdict") == "PAS D'AUDIO", f"{code} {j.get('verdict')} | {j.get('raison')}")
    code, j = post(folder / "silence.wav");           check("silence de 6 s", code == 200 and j.get("verdict") == "PAS DE PAROLE DÉTECTÉE", f"{code} {j.get('verdict')}")
    code, j = post(folder / "fichier_corrompu.wav");  check("fichier corrompu", code == 200 and j.get("verdict") == "PAS D'AUDIO", f"{code} {j.get('verdict')} | {str(j.get('raison'))[:80]}")
    code, j = post(folder / "format_non_supporte.txt"); check("format .txt refusé", code == 400, f"code HTTP {code}")
    code, j = post(folder / "bruit_blanc.wav");       check("bruit blanc (ne plante pas)", code == 200 and "verdict" in j, f"{code} {j.get('verdict')} p={j.get('p_fake_moyenne')}")
    code, j = post(folder / "long_90s.wav");          check("audio de 90 s (max 60 s)", code == 200 and 0 < j.get("segments", 0) <= 30, f"{code} {j.get('verdict')} | segments {j.get('segments')} (max 30)")

    ref = None
    for ext in ("wav", "mp3", "ogg", "flac", "m4a"):
        code, j = post(folder / f"audio_8s.{ext}")
        if ext == "wav": ref = j.get("verdict")
        check(f"même audio en .{ext}", code == 200 and j.get("verdict") == ref and ref not in (None, "PAS D'AUDIO"),
              f"{code} {j.get('verdict')} p={j.get('p_fake_moyenne')}")
    print(f"\n{ok}/{total} tests réussis")

def accuracy(real_dir, fake_dir):
    conf = {"REAL": {"REAL": 0, "FAKE": 0, "INCERTAIN": 0, "autre": 0}, "FAKE": {"REAL": 0, "FAKE": 0, "INCERTAIN": 0, "autre": 0}}
    for vrai, d in (("REAL", real_dir), ("FAKE", fake_dir)):
        for f in sorted(Path(d).glob("*.*")):
            code, j = post(f); v = j.get("verdict", "autre")
            conf[vrai][v if v in conf[vrai] else "autre"] += 1
            print(f"{vrai:4s} -> {v:10s} p_moy={j.get('p_fake_moyenne')} | {f.name}")
    print("\nMatrice (ligne = vérité) :")
    for vrai, row in conf.items():
        print(f"  {vrai:4s}: {row}")
    n = sum(sum(r.values()) for r in conf.values()); good = conf["REAL"]["REAL"] + conf["FAKE"]["FAKE"]
    print(f"Bien classés : {good}/{n} ({good / max(n, 1):.1%}) | INCERTAIN comptés comme erreurs")

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--real"); ap.add_argument("--fake")
    a = ap.parse_args()
    if a.real and a.fake:
        accuracy(a.real, a.fake)
    else:
        edge_cases(Path(__file__).resolve().parent)
