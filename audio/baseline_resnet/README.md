# Baseline : ResNet18 sur mel-spectrogrammes

Première approche du projet, gardée comme **point de comparaison** avec le modèle final (wav2vec2, voir `../training/`).
Elle n'est **pas utilisée** par le backend.

## Principe
1. L'audio de FoR (for-2sec) est découpé en segments de 2 s à 16 kHz.
2. Chaque segment devient un mel-spectrogramme : 128 bandes mel, `n_fft` 2048, `hop_length` 512, fréquence maximale 8 kHz.
3. Un ResNet18 pré-entraîné, dont la première couche est adaptée à une image à un seul canal, classe le spectrogramme en REAL ou FAKE.

## Contenu du dossier
| Fichier | Rôle |
|---|---|
| `baseline_resnet.ipynb` | notebook Kaggle complet : audit du dataset, prétraitement, entraînement et évaluation du ResNet18 |
| `preprocessing_mel.py`  | découpe en segments, calcule les mel-spectrogrammes et écrit le manifeste CSV |
| `dataset_dataloader.py`| charge les spectrogrammes pour l'entraînement |

Remarques :
- `preprocessing_mel.py` contient un **chemin Kaggle écrit en dur** (`/kaggle/input/...`) : à adapter pour l'exécuter ailleurs.

## Données et entraînement
- Segments : 13 956 en entraînement, 2 826 en validation, 1 088 en test (17 870 au total), spectrogrammes de forme 128 × 63.
- Modèle : ResNet18 pré-entraîné ; première couche adaptée à un canal (moyenne des poids RGB) ; tête = dropout 0,4 + une sortie.
- Entraînement : batch 32, 12 epochs au plus, learning rate 5e-5 (réduit de moitié quand la loss de validation stagne), AdamW avec weight decay 1e-2, label smoothing 0,05.
- Augmentation : masques fréquentiels et temporels légers, bruit gaussien.
- Choix du checkpoint : plus basse loss de validation (obtenue à l'epoch 3).
- Les métriques du notebook utilisent un **seuil fixé à 0,02**, réglé à la main.

## Résultat mesuré (FoR, moitié B du test)
Protocole identique à celui du modèle final : seuil choisi sur la moitié A, mesure sur la moitié B.

| Mesure | Valeur |
|---|---|
| AUC | 0,814 |
| EER | 25,9 % |
| Accuracy au seuil choisi sur A (0,029) | 74,1 % |
| Accuracy au seuil 0,5 | 51,3 % (9 fakes détectés sur 272) |

Comparaison sur la même moitié B : wav2vec2 entraîné sur FoR seul AUC 0,877 ; wav2vec2 final AUC 0,998.

## À ne pas citer
Un chiffre d'accuracy de 82 % apparaît dans les premiers essais. Il a été mesuré sur **tout** le test avec un seuil réglé dessus : il n'est pas comparable aux mesures ci-dessus et ne doit pas figurer dans le rapport.

## Pourquoi cette approche a été remplacée
- Sur des fakes d'un autre générateur que ceux vus à l'entraînement, les probabilités du ResNet restaient très basses : à un seuil de 0,5, presque aucun fake n'était détecté.
- L'écart avec le modèle pré-entraîné sur la parole (wav2vec2) est net sur la même évaluation.
