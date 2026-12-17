"""Tests the video backend (the server must be running: uvicorn main:app --port 8001).

  python test_backend.py                                  # edge cases (files in this folder)
  python test_backend.py --real REAL_FOLDER --fake FAKE_FOLDER    # accuracy on labelled videos

Dependency: pip install requests
The face in the test videos is the public-domain NASA portrait from scikit-image ("astronaut").
"""
import argparse
from pathlib import Path
import requests

URL = "http://localhost:8001/analyze/video"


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
        total += 1
        ok += bool(cond)
        print(f"[{'OK' if cond else 'FAIL':4s}] {name:32s} {detail}")

    code, j = post(folder / "sans_visage.mp4")
    check("video without a face", code == 200 and j.get("verdict") == "NO FACE", f"{code} {j.get('verdict')} | {j.get('reason')}")
    code, j = post(folder / "fichier_corrompu.mp4")
    check("corrupt file", code == 200 and j.get("verdict") == "UNREADABLE", f"{code} {j.get('verdict')} | {j.get('reason')}")
    code, j = post(folder / "format_non_supporte.txt")
    check(".txt refused", code == 400, f"HTTP code {code}")
    code, j = post(folder / "audio_seul.wav")
    check("audio file refused (audio backend)", code == 400, f"HTTP code {code}")
    code, j = post(folder / "une_image.mp4")
    check("video of a single frame", code == 200 and j.get("faces") == 1, f"{code} {j.get('verdict')} | faces {j.get('faces')}")
    code, j = post(folder / "deux_visages.mp4")
    check("two faces (largest one used)", code == 200 and j.get("max_faces_in_a_frame", 0) >= 2 and j.get("faces") == 16,
          f"{code} {j.get('verdict')} | faces in a frame: {j.get('max_faces_in_a_frame')}")
    code, j = post(folder / "video_verticale.mp4")
    check("vertical video", code == 200 and j.get("faces") == 16, f"{code} {j.get('verdict')} | faces {j.get('faces')}")
    code, j = post(folder / "basse_resolution.mp4")
    check("low resolution 96 px (no crash)", code == 200 and "verdict" in j, f"{code} {j.get('verdict')} p={j.get('p_fake_mean')}")

    ref = None
    for ext in ("mp4", "mov", "avi", "mkv", "webm"):
        code, j = post(folder / f"visage_3s.{ext}")
        if ext == "mp4":
            ref = j.get("verdict")
        check(f"same video in .{ext}", code == 200 and j.get("verdict") == ref and ref in ("REAL", "FAKE") and j.get("faces") == 16,
              f"{code} {j.get('verdict')} p={j.get('p_fake_mean')} faces={j.get('faces')}")
    print(f"\n{ok}/{total} tests passed")


def accuracy(real_dir, fake_dir):
    conf = {"REAL": {"REAL": 0, "FAKE": 0, "other": 0}, "FAKE": {"REAL": 0, "FAKE": 0, "other": 0}}
    for truth, d in (("REAL", real_dir), ("FAKE", fake_dir)):
        for f in sorted(Path(d).glob("*.*")):
            code, j = post(f)
            v = j.get("verdict", "other")
            conf[truth][v if v in conf[truth] else "other"] += 1
            print(f"{truth:4s} -> {v:10s} p_mean={j.get('p_fake_mean')} | {f.name}")
    print("\nMatrix (row = truth):")
    for truth, row in conf.items():
        print(f"  {truth:4s}: {row}")
    n = sum(sum(r.values()) for r in conf.values())
    good = conf["REAL"]["REAL"] + conf["FAKE"]["FAKE"]
    print(f"Correct: {good}/{n} ({good / max(n, 1):.1%}) | NO FACE / UNREADABLE counted as errors")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--real")
    ap.add_argument("--fake")
    a = ap.parse_args()
    if a.real and a.fake:
        accuracy(a.real, a.fake)
    else:
        edge_cases(Path(__file__).resolve().parent)
