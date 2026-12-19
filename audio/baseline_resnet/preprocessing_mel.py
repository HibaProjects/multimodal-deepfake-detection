import os
from pathlib import Path
import numpy as np
import pandas as pd
import librosa
from tqdm import tqdm

# ==========================================
# ⚙️ CONFIGURATION & PARAMÈTRES
# ==========================================
DATASET_ROOT = Path("/kaggle/input/datasets/mohammedabdeldayem/the-fake-or-real-dataset/for-2sec/for-2seconds") # Remplacez par le chemin de votre dataset
OUTPUT_DIR = Path("./processed_features_chunks")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

SAMPLE_RATE = 16000          # Fréquence cible (16 kHz)
DURATION_CHUNK = 2.0         # Durée de chaque segment (2 secondes)
CHUNK_LENGTH = int(SAMPLE_RATE * DURATION_CHUNK) # 32 000 échantillons par segment

# Paramètres du Mel-Spectrogramme
N_MELS = 128
N_FFT = 2048
HOP_LENGTH = 512
F_MAX = 8000

# ==========================================
# 🛠️ FONCTION DE DÉCOUPAGE ET EXTRACTION
# ==========================================
def process_long_audio_file(audio_path, output_dir, split, label):
    """
    Charge un audio long, le découpe en morceaux de 2s,
    extrait le Mel-spectrogramme de chaque morceau et les sauvegarde.
    """
    manifest_entries = []
    try:
        # 1. Chargement avec ré-échantillonnage et forçage du mode MONO (tableau 1D)
        y, _ = librosa.load(audio_path, sr=SAMPLE_RATE, mono=True)
        total_samples = len(y)
        
        # Cas 1 : L'audio est plus court ou égal à 2 secondes -> Padding direct
        if total_samples <= CHUNK_LENGTH:
            y_padded = np.pad(y, (0, CHUNK_LENGTH - total_samples), 'constant')
            chunks = [y_padded]
        else:
            # Cas 2 : L'audio est long -> Découpage séquentiel (fenêtrage sans chevauchement)
            chunks = []
            for start in range(0, total_samples, CHUNK_LENGTH):
                chunk = y[start:start + CHUNK_LENGTH]
                
                # Si le tout dernier morceau est plus court, on le complète avec des zéros
                if len(chunk) < CHUNK_LENGTH:
                    chunk = np.pad(chunk, (0, CHUNK_LENGTH - len(chunk)), 'constant')
                
                chunks.append(chunk)

        # Traitement de chaque segment de 2 secondes
        file_stem = Path(audio_path).stem
        for idx, chunk in enumerate(chunks):
            # Extraction du Mel-Spectrogramme
            mel_spec = librosa.feature.melspectrogram(
                y=chunk, 
                sr=SAMPLE_RATE, 
                n_mels=N_MELS, 
                n_fft=N_FFT, 
                hop_length=HOP_LENGTH, 
                fmax=F_MAX
            )
            mel_spec_db = librosa.power_to_db(mel_spec, ref=np.max)
            
            # 2. Sécurité anti-NaN / inf : Ignorer le chunk si les valeurs sont corrompues
            if np.isnan(mel_spec_db).any() or np.isinf(mel_spec_db).any():
                continue
            
            # Organisation des dossiers de sortie par split et par classe
            chunk_out_dir = output_dir / split / label
            chunk_out_dir.mkdir(parents=True, exist_ok=True)
            
            # Nom de sauvegarde unique pour chaque chunk (ex: audio_original_chunk_0.npy)
            save_path = chunk_out_dir / f"{file_stem}_chunk_{idx}.npy"
            np.save(save_path, mel_spec_db)
            
            # Enregistrement dans le manifeste
            manifest_entries.append({
                'file_name': f"{file_stem}_chunk_{idx}.npy",
                'original_file': Path(audio_path).name,
                'feature_path': str(save_path),
                'split': split,
                'label': label
            })
            
        return manifest_entries, True
    except Exception as e:
        print(f"❌ Erreur sur {audio_path}: {e}")
        return [], False

# ==========================================
# 🚀 PIPELINE PRINCIPAL
# ==========================================
def main():
    manifest_data = []
    splits = ["training", "validation", "testing"]
    classes = ["real", "fake"]
    
    print("🚀 Démarrage du découpage automatique des audios longs...")
    
    for split in splits:
        split_dir = DATASET_ROOT / split
        if not split_dir.exists():
            print(f"⚠️ Split introuvable (ignoré) : {split}")
            continue
            
        for label in classes:
            class_dir = split_dir / label
            if not class_dir.exists():
                print(f"⚠️ Classe introuvable (ignorée) : {split}/{label}")
                continue
                
            # Recherche de tous les formats audio possibles (.wav, .mp3, .flac)
            audio_files = (
                list(class_dir.glob("*.wav")) + 
                list(class_dir.glob("*.mp3")) + 
                list(class_dir.glob("*.flac"))
            )
            print(f"📂 Traitement de '{split}/{label}' ({len(audio_files)} fichiers trouvés)...")
            
            for audio_path in tqdm(audio_files):
                entries, success = process_long_audio_file(audio_path, OUTPUT_DIR, split, label)
                if success:
                    manifest_data.extend(entries)
                    
    # Génération du manifeste global consolidé
    df_manifest = pd.DataFrame(manifest_data)
    manifest_path = "processed_chunks_manifest.csv"
    df_manifest.to_csv(manifest_path, index=False)
    
    print(f"\n✨ Prétraitement et découpage terminés avec succès !")
    print(f"📊 Nombre total de segments de 2s générés : {len(df_manifest)}")
    print(f"📝 Fichier manifeste sauvegardé sous : {manifest_path}")

if __name__ == "__main__":
    main()