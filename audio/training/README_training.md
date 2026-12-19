# Entraînement du modèle audio (`entrainement_final.ipynb`)

Ce notebook entraîne et évalue le modèle final de détection de deepfake audio (REAL / FAKE) utilisé par le backend (`../backend/`).
Il est écrit pour **Kaggle** (GPU).

## Ce que fait le notebook
1. Charge trois datasets, découpés en segments de 2 s à 16 kHz.
2. Fine-tune **wav2vec2-base** (somme pondérée apprise des couches + tête linéaire), avec de légères augmentations (décalage, inversion de polarité, bruit).
3. Choisit le meilleur checkpoint sur des données de réglage, puis mesure le modèle sur des jeux de test séparés.
4. Sauvegarde le modèle dans `/kaggle/working/best_forasv_favc.pth` (environ 377 Mo).

## Pré-requis
- Compte Kaggle, **GPU activé**, **Internet activé**.
- Datasets à ajouter au notebook (*Add Input*) :
  - The Fake-or-Real, version `for-2sec` ;
  - ASVspoof 2019 (dossier `LA`, avec ses protocoles) ;
  - FakeAVCeleb_v1.2.
- Adapter le chemin `FOR_ROOT` dans la cellule de configuration si le chemin du dataset FoR est différent.

## Utilisation
1. Importer le notebook dans Kaggle et ajouter les trois datasets.
2. *Run All*. Durée indicative : de quelques dizaines de minutes à plus d'une heure selon le GPU attribué.
3. Télécharger `best_forasv_favc.pth` depuis le panneau *Output* **avant de fermer la session** : `/kaggle/working` est vidé quand la session s'arrête.
4. Ne pas versionner le fichier dans Git (trop gros) : le placer sur un Drive et mettre le lien dans le README du dossier `audio/`.

## Données et découpages
| Dataset | Entraînement | Réglage (choix du checkpoint et des seuils) | Test final |
|---|---|---|---|
| FoR (for-2sec) | train | test, moitié A | test, moitié B |
| ASVspoof 2019 LA | train, équilibré real/fake | dev | eval (attaques non vues) |
| FakeAVCeleb | locuteurs d'entraînement | locuteurs de dev | locuteurs de test (jamais vus) |

- FakeAVCeleb : seules les catégories `RealVideo-RealAudio` (réel) et `RealVideo-FakeAudio` (faux) sont utilisées. Les dossiers `FakeVideo-*` réutilisent à priori l'audio des précédents (à vérifier) et fausseraient le test.
- Le découpage de FakeAVCeleb se fait **par locuteur**.
- Les segments silencieux sont ignorés, comme dans le backend.

## Résultats de l'exécution de référence
| Jeu de test | AUC | EER |
|---|---|---|
| FoR, moitié B | 0,998 | 1,8 % |
| ASVspoof 2019 LA eval (attaques non vues) | 0,973 | 7,3 % |
| FakeAVCeleb test (locuteurs jamais vus) | 0,9999 | 0,9 % |

Comparaisons :
- FoR moitié B, même protocole : ResNet18 sur mel-spectrogrammes AUC 0,814 ; wav2vec2 entraîné sur FoR seul AUC 0,877 ; wav2vec2 final AUC 0,998.
- Test FakeAVCeleb : le modèle entraîné sans FakeAVCeleb obtenait AUC 0,911 / EER 16,4 %.

Les chiffres peuvent varier légèrement d'une exécution à l'autre (GPU, ordre des opérations) : les citer comme « environ ».

## Comment lire ces résultats
- **FoR-B et ASVspoof eval ont été lus plusieurs fois** pendant le développement. Seul le test FakeAVCeleb est resté vierge jusqu'à la fin.
- **FakeAVCeleb est un test facile pour ce modèle** (AUC proche de 1). Il montre que le modèle gère l'audio de vidéos et les fakes de ce dataset, pas qu'il détecte n'importe quel deepfake.
- **Les probabilités n'ont pas la même échelle selon le domaine** : les clips FoR demandent un seuil proche de 0,02, les vidéos FakeAVCeleb un seuil plus élevé. Un seuil unique est un compromis. Le notebook affiche le balayage des seuils (étape 8). Le backend décide sur la probabilité moyenne des segments : REAL en dessous de 0,05, FAKE à partir de 0,30, INCERTAIN entre les deux.

## Limites
- **Il ne détecte pas tous les générateurs ni toutes les voix.** Dans des essais hors dataset (6 vidéos réelles filmées par l'équipe, 6 audios de synthèse vocale en ligne), aucune fausse alerte sur les vidéos réelles, mais 2 audios synthétiques sur 6 n'ont pas été détectés (échantillon très petit, à lire comme des exemples et non comme un taux).
- **Les voix produites par les outils les plus récents ne sont pas garanties.** Un détecteur reconnaît des traces de générateurs qu'il a vus pendant l'entraînement. Les outils évoluent plus vite que les datasets, donc un résultat `REAL` ne prouve pas qu'un audio est authentique.
- **Langue** : entraîné sur de l'anglais. Un fake en français a été détecté dans les essais, mais la couverture des autres langues n'a pas été mesurée.
- **Risque de raccourcis** : si les reals et les fakes d'un dataset diffèrent par l'enregistrement ou l'encodage, le modèle peut apprendre ces différences plutôt que la voix synthétique.

## Pour aller plus loin : détecter des voix plus récentes
Aucune garantie n'est possible, mais la méthode suivante améliore les chances :
1. **Élargir les fakes d'entraînement** avec un dataset multilingue à nombreux générateurs, par exemple MLAAD (Multi-Language Audio Anti-Spoofing Dataset, Müller et al. ; la version 9 annonce 140 modèles de synthèse vocale en 51 langues). Ses fakes sont complétés par des reals du corpus M-AILABS. Vérifier son accès actuel et sa licence.
2. **Construire un jeu de voix récentes** : générer des fakes avec plusieurs outils actuels (3 voix par outil, plusieurs langues), en notant l'outil, la voix, la langue et la phrase de chaque fichier. Ne jamais imiter la voix d'une personne réelle sans son accord, et respecter les conditions d'utilisation des outils.
3. **Mettre les deux classes dans les mêmes conditions** : faire passer reals et fakes par les mêmes encodages (mp3, AAC, bruit léger), pour éviter que le modèle apprenne la compression.
4. **Découper par outil**, pas au hasard : garder 2 ou 3 outils entiers hors de l'entraînement pour mesurer la généralisation.
5. **Garder les essais hors dataset en test uniquement** (les 12 fichiers déjà évalués ne doivent jamais servir à l'entraînement).
6. **Fine-tuner avec un learning rate bas** sur le mélange (données existantes + voix récentes), puis comparer avant/après sur les jeux de test et vérifier l'absence d'oubli sur FoR, ASVspoof et FakeAVCeleb.
7. **Mettre à jour régulièrement** : chaque outil non détecté est ajouté à l'entraînement, puis le modèle est réentraîné brièvement.
8. Envisager un modèle de base plus grand ou multilingue (par exemple XLS-R), au prix de plus de mémoire et de temps.

## Fichiers liés
- `../backend/` : service qui charge `best_forasv_favc.pth` et expose `POST /analyze/audio`.
- `../baseline_resnet/` : première approche (mel-spectrogrammes + ResNet18), gardée pour la comparaison.
- `../data_audit/` : audit du dataset FoR.
