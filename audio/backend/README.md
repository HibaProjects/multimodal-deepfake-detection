# Backend audio : détection REAL / FAKE

Service qui analyse l'**audio** d'un fichier audio ou d'une vidéo et renvoie un verdict (`REAL`, `FAKE`, `INCERTAIN`...).
Modèle : wav2vec2-base fine-tuné sur FoR, ASVspoof 2019 LA et FakeAVCeleb.
Ce service ne regarde **pas** l'image : la partie vidéo est gérée ailleurs.

## Installation
```
conda create -n deepfake_env python=3.11 -y
conda activate deepfake_env
pip install -r requirements.txt
```
`torch` est lourd : sans carte graphique, la version CPU suffit (`pip install torch --index-url https://download.pytorch.org/whl/cpu`).
ffmpeg est nécessaire pour lire l'audio et extraire le son des vidéos ; `imageio-ffmpeg` en fournit un de secours automatiquement.

## Le modèle
Placer le fichier `best_forasv_favc.pth` (environ 377 Mo, **non versionné dans Git**) dans ce dossier.
Lien de téléchargement : *(https://drive.google.com/drive/folders/1f9fbENSJBB_2H8SCyAsZTDZJVB1KRJK0?usp=sharing)*. Autre emplacement : variable d'environnement `MODEL_PATH`.

## Lancer
```
uvicorn main:app --host 0.0.0.0 --port 8000
```
Attendre `Modèle audio chargé sur : cpu`. Documentation interactive : http://localhost:8000/docs

## API
- `GET /health` : état du service (`model_loaded`, `ffmpeg`).
- `POST /analyze/audio` : envoyer un fichier (champ `file`). Formats acceptés : wav, mp3, flac, ogg, m4a, aac, mp4, mov, avi, mkv, webm. Taille maximale : 100 Mo. Seules les 60 premières secondes sont analysées.

Exemple de réponse :
```json
{"verdict": "FAKE", "p_fake_moyenne": 0.977, "ratio_fake": 1.0, "p_max": 0.98,
 "probs_segments": [0.97, 0.98, 0.98], "segments": 3, "fichier": "exemple.mp4"}
```

## Verdicts possibles
| Verdict | Signification |
|---|---|
| `REAL` | probabilité de fake moyenne des segments < 0,05 |
| `FAKE` | probabilité de fake moyenne >= 0,30 |
| `INCERTAIN` | entre les deux (par exemple un deepfake partiel) |
| `PAS D'AUDIO` | pas de piste sonore, audio < 1 s ou fichier illisible (voir le champ `raison`) |
| `PAS DE PAROLE DÉTECTÉE` | audio présent mais silencieux |

Seuils réglables sans modifier le code : variables d'environnement `REAL_BELOW` (0,05) et `FAKE_ABOVE` (0,30).

## Performances mesurées
Notebook Kaggle (segments de 2 s) :

| Jeu de test | AUC | EER |
|---|---|---|
| FoR, moitié B | 0,998 | 1,8 % |
| ASVspoof 2019 LA eval (attaques non vues) | 0,973 | 7,3 % |
| FakeAVCeleb, locuteurs jamais vus | 0,9999 | 0,9 % |

Sur FakeAVCeleb, l'ancien modèle (sans ce dataset) obtenait AUC 0,911 / EER 16,4 %.
Via le backend : 20/20 vidéos de locuteurs de test FakeAVCeleb bien classées (10 reals, 10 fakes) ; 12/12 tests de cas limites.

## Limites à connaître
- FakeAVCeleb est un test **facile** pour ce modèle : un score proche de 1 n'est pas une garantie sur d'autres vidéos.
- Les seuils sont calibrés pour l'audio extrait de vidéos. Les fakes de type FoR (voix de synthèse sur enregistrement propre) obtiennent des probabilités basses : une partie passe en `REAL`.
- Les seuils viennent de données de réglage, pas du jeu de test. Les résultats de FoR et ASVspoof ont été lus plus d'une fois.
- Tests hors FakeAVCeleb (vidéos filmées, autres générateurs de voix) : *à compléter*.
- Sur CPU, l'analyse d'une vidéo prend plusieurs secondes.
-Tests hors FakeAVCeleb (échantillon très petit, à lire comme des exemples et non comme une précision) : 6 vidéos réelles filmées par l'équipe, toutes classées REAL ; 6 audios de synthèse vocale distincts, générés par des outils en ligne : 4 détectés (dont un en français), 2 classés REAL (une voix britannique et une voix à accent français lisant de l'anglais). Le système ne détecte donc pas tous les générateurs ou voix inconnus. Il n'a produit aucune fausse alerte sur les vidéos réelles testées.

## Fichiers
`main.py` (API), `model_audio.py` (modèle, extraction audio, règle de décision), `requirements.txt`.
