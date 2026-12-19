import torch
from torch.utils.data import Dataset, DataLoader
import pandas as pd
import numpy as np
from pathlib import Path

# ==========================================
# 📦 CLASSE PYTORCH DATASET PERSONNALISÉE
# ==========================================
class AudioMelDataset(Dataset):
    def __init__(self, manifest_path="processed_chunks_manifest.csv", split="training"):
        """
        Dataset PyTorch pour charger les spectrogrammes Mel (.npy) 
        à partir du fichier manifeste CSV généré lors du prétraitement.
        
        Args:
            manifest_path (str): Chemin vers le fichier CSV manifeste.
            split (str): Le split à charger ("training", "validation", ou "testing").
        """
        self.df = pd.read_csv(manifest_path)
        
        # Filtrer les données selon le split demandé (training, validation, testing)
        self.df = self.df[self.df['split'] == split].reset_index(drop=True)
        
        # Dictionnaire de conversion des labels textuels en entiers pour PyTorch
        self.label_mapping = {"real": 0, "fake": 1}

    def __len__(self):
        return len(self.df)

    def __getitem__(self, idx):
        row = self.df.iloc[idx]
        feature_path = row['feature_path']
        
        # 1. Charger le spectrogramme Mel (.npy)
        mel_spec = np.load(feature_path)
        
        # 2. Conversion en tenseur PyTorch et ajout de la dimension canal (C=1)
        # Forme initiale : (n_mels, time_steps) -> Forme finale : (1, n_mels, time_steps)
        spectrogram = torch.tensor(mel_spec, dtype=torch.float32).unsqueeze(0)
        
        # 3. Récupérer et convertir le label en entier (0 = real, 1 = fake)
        label_str = row['label']
        label = self.label_mapping.get(label_str, 0)
        label = torch.tensor(label, dtype=torch.long)
            
        return spectrogram, label


# ==========================================
# 🚀 FONCTION DE CRÉATION DES DATALOADERS
# ==========================================
def get_dataloaders(manifest_path="processed_chunks_manifest.csv", batch_size=32):
    """
    Crée et retourne les DataLoaders pour l'entraînement, la validation et le test.
    """
    # 1. Instanciation des Datasets pour chaque split
    train_dataset = AudioMelDataset(manifest_path, split="training")
    val_dataset = AudioMelDataset(manifest_path, split="validation")
    test_dataset = AudioMelDataset(manifest_path, split="testing")
    
    print(f"📊 Statistiques des datasets :")
    print(f"   - Entraînement : {len(train_dataset)} segments")
    print(f"   - Validation   : {len(val_dataset)} segments")
    print(f"   - Test         : {len(test_dataset)} segments")

    # 2. Création des DataLoaders PyTorch
    # shuffle=True uniquement pour l'entraînement pour casser l'ordre des données
    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True, num_workers=2, pin_memory=True)
    val_loader = DataLoader(val_dataset, batch_size=batch_size, shuffle=False, num_workers=2, pin_memory=True)
    test_loader = DataLoader(test_dataset, batch_size=batch_size, shuffle=False, num_workers=2, pin_memory=True)
    
    return train_loader, val_loader, test_loader


# ==========================================
# 🧪 TEST RAPIDE (Sanity Check)
# ==========================================
if __name__ == "__main__":
    # Test de chargement rapide des DataLoaders
    try:
        train_loader, val_loader, test_loader = get_dataloaders(batch_size=16)
        
        # Récupération d'un seul batch pour vérifier les dimensions
        for inputs, labels in train_loader:
            print("\n✅ Test du DataLoader réussi !")
            print(f"   - Dimensions du batch d'images (inputs) : {inputs.shape}")  # Attendu : [16, 1, 128, T]
            print(f"   - Dimensions du batch de labels : {labels.shape}")          # Attendu : [16]
            break
    except Exception as e:
        print(f"\n⚠️ Impossible de lancer le test (vérifiez que le fichier manifeste CSV existe) : {e}")