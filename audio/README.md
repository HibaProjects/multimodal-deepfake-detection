# Partie audio : détection de deepfake (REAL / FAKE)

Cette partie du projet *multimodal-deepfake-detection* analyse l'**audio** d'un fichier audio ou d'une vidéo.
Elle ne regarde pas l'image : la partie vidéo est développée à part, et les deux verdicts sont ensuite interprétés ensemble.

## Résumé
- **Modèle final** : wav2vec2-base fine-tuné, segments de 2 s à 16 kHz, entraîné sur FoR + ASVspoof 2019 LA + FakeAVCeleb.
- **Service** : API FastAPI (`backend/`) qui renvoie `REAL`, `FAKE`, `INCERTAIN`, `PAS D'AUDIO` ou `PAS DE PAROLE DÉTECTÉE`.
- **Point fort** : très bons scores sur les générateurs vus à l'entraînement, aucune fausse alerte sur les vidéos réelles testées.
- **Limite** : les fakes d'autres générateurs ou voix ne sont pas tous détectés (voir « Limites »).

## Organisation du dossier
| Dossier | Contenu | À lire pour |
|---|---|---|
| `data_audit/` | `audit_script.py`, `audit_report_for_2sec.csv` : contrôle du dataset FoR avant l'entraînement | comprendre l'état des données |
| `baseline_resnet/` | prétraitement en mel-spectrogrammes et chargeur de données de la première approche (ResNet18) | la comparaison avec le modèle final |
| `training/` | `entrainement_final.ipynb` : entraînement et évaluation du modèle final (Kaggle, GPU) | reproduire l'entraînement |
| `backend/` | `main.py`, `model_audio.py`, `requirements.txt`, `README.md` : service d'analyse | utiliser le modèle |

Ordre de lecture conseillé : ce fichier, puis `training/`, puis `backend/README.md`.

## Démarrage rapide (backend)
1. Télécharger `best_forasv_favc.pth` (environ 377 Mo) : *https://drive.google.com/drive/folders/1f9fbENSJBB_2H8SCyAsZTDZJVB1KRJK0?usp=sharing*. Le placer dans `backend/`.
2. Installer et lancer, depuis `backend/` :
   ```
   pip install -r requirements.txt
   uvicorn main:app --host 0.0.0.0 --port 8000
   ```
3. Tester : http://localhost:8000/docs (`POST /analyze/audio`).
Détails, formats acceptés et réglages : `backend/README.md`.

## Données utilisées
| Dataset | Rôle | Remarque |
|---|---|---|
| The Fake-or-Real (FoR), version for-2sec | entraînement et test | voix réelles et voix de synthèse, clips de 2 s |
| ASVspoof 2019 LA | entraînement, développement, test (attaques non vues) | issu du corpus VCTK ; licence ODC-By, citer le dataset |
| FakeAVCeleb v1.2 | entraînement, développement, test (locuteurs jamais vus) | audio extrait de vidéos ; catégories RealVideo-RealAudio (réel) et RealVideo-FakeAudio (faux) |

Références officielles et licences : *à compléter dans le rapport* (vérifier les conditions d'utilisation de chaque dataset).

## Résultats
Protocole : le choix du modèle et des seuils se fait sur des données de réglage (moitié A de FoR, ASVspoof dev, FakeAVCeleb dev).
Les mesures finales se font sur d'autres données : moitié B de FoR, ASVspoof eval (attaques non vues) et FakeAVCeleb test (locuteurs jamais vus).
FoR-B et ASVspoof eval ont été lus plusieurs fois pendant le développement ; FakeAVCeleb test est resté vierge jusqu'à la fin.

### Évolution des modèles (FoR, moitié B, même protocole)
| Modèle | AUC | EER |
|---|---|---|
| ResNet18 sur mel-spectrogrammes (baseline) | 0,814 | 25,9 % |
| wav2vec2, FoR seul | 0,877 | 24,3 % |
| wav2vec2, FoR + ASVspoof | 0,992 | 5,2 % |
| **wav2vec2 final, + FakeAVCeleb** | **0,998** | **1,8 %** |

### Modèle final, trois jeux de test
| Jeu de test | AUC | EER |
|---|---|---|
| FoR, moitié B | 0,998 | 1,8 % |
| ASVspoof 2019 LA eval (attaques non vues) | 0,973 | 7,3 % |
| FakeAVCeleb test (locuteurs jamais vus) | 0,9999 | 0,9 % |

Effet de FakeAVCeleb : sur son test, le modèle entraîné sans lui obtenait AUC 0,911 / EER 16,4 %.

### Tests du backend
- 12/12 tests de cas limites (vidéo muette, audio trop court, silence, fichier corrompu, mauvais format, audio de 90 s, cinq formats audio).
- 20/20 vidéos de locuteurs de test FakeAVCeleb bien classées (10 réelles, 10 fausses).
- Essais hors dataset (échantillon très petit, à lire comme des exemples et non comme une précision) :
  6 vidéos réelles filmées par l'équipe, toutes classées REAL ; 6 audios de synthèse vocale distincts générés avec des outils en ligne,
  4 détectés (dont un en français) et 2 classés REAL (une voix britannique et une voix à accent français lisant de l'anglais).

## Limites
- **FakeAVCeleb est un test facile** pour ce modèle : un score proche de 1 n'est pas une garantie sur d'autres vidéos.
- **Généralisation partielle** : des fakes issus d'autres générateurs ou voix passent en `REAL` (2 sur 6 dans les essais). La cause exacte n'est pas établie.
- **Seuils** : calibrés pour l'audio extrait de vidéos ; les fakes de type FoR obtiennent des probabilités basses et sont plus souvent manqués.
- **Langue** : entraîné sur de l'anglais ; un fake en français a été détecté dans les essais, mais la couverture des autres langues n'a pas été mesurée.
- **Petits échantillons** : les essais hors dataset ne permettent pas de donner un taux de détection.
- **Performances** : sur CPU, l'analyse d'une vidéo prend plusieurs secondes ; seules les 60 premières secondes sont analysées.

## Pistes d'amélioration
- Entraîner avec des fakes de plusieurs générateurs, langues et accents.
- Utiliser un modèle de base multilingue.
- Mesurer les performances sur un vrai jeu de vidéos hors dataset, plus grand.
- Fusion avec le modèle vidéo : au niveau des verdicts (en place) ou des caractéristiques internes (non réalisée).

