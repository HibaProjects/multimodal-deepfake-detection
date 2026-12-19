from pathlib import Path
import soundfile as sf
import pandas as pd
import time

# ==========================================
# 1. CONFIGURATION INITIALE
# ==========================================
# Chemin racine du dataset (à adapter selon votre environnement, ex: Kaggle ou local)
DATASET_ROOT = Path("/kaggle/input/METTRE_LE_NOM_EXACT_DU_DATASET")

# Cibler uniquement le sous-dossier 'for-2sec' pour l'audit détaillé (~17k fichiers)
target_dir = DATASET_ROOT / "for-2sec"

# Initialisation du chronomètre et de la liste pour stocker les résultats
start_time = time.time()
results = []
extension_counts = {}

print(f"⚡ Démarrage de l'audit et de l'inspection sur : {target_dir}")

# ==========================================
# 2. VÉRIFICATION ET COLLECTE DES FICHIERS
# ==========================================
if not target_dir.exists():
    print(f"❌ Erreur : Le dossier '{target_dir}' n'existe pas. Vérifiez le chemin exact !")
else:
    print(f"✅ Dossier racine trouvé avec succès !\n")
    
    # Extensions audio à rechercher pour l'audit
    extensions = ("*.wav", "*.mp3", "*.flac", "*.ogg")
    audio_files = []
    
    # Recherche récursive de tous les fichiers audio correspondants
    for ext in extensions:
        found = list(target_dir.rglob(ext))
        audio_files.extend(found)
        
    print(f"📁 {len(audio_files)} fichiers audio trouvés. Analyse d'intégrité en cours...\n")
    
    sample_checked = False
    
    # ==========================================
    # 3. BOUCLE D'AUDIT FICHIER PAR FICHIER
    # ==========================================
    for i, file_path in enumerate(audio_files):
        # Comptage des extensions pour les statistiques globales
        file_ext = file_path.suffix.lower()
        extension_counts[file_ext] = extension_counts.get(file_ext, 0) + 1
        
        # Affichage d'une indication d'avancement toutes les 2000 itérations
        if i % 2000 == 0 and i > 0:
            print(f"   -> {i} fichiers analysés...")
            
        status = "VALID"
        error_msg = ""
        duration = 0.0
        sr = 0
        
        # Extraction du contexte (subset, split, label) depuis l'arborescence du fichier
        parts = file_path.relative_to(DATASET_ROOT).parts
        subset = parts[0] if len(parts) > 0 else "unknown"
        
        split, label = "unknown", "unknown"
        for part in parts:
            if part in ['training', 'validation', 'testing']:
                split = part
            if part in ['real', 'fake']:
                label = part
                
        # ==========================================
        # 4. CONTRÔLES DE SÉCURITÉ ET D'INTÉGRITÉ
        # ==========================================
        try:
            # Vérification si le fichier est vide (0 octet)
            if file_path.stat().st_size == 0:
                raise ValueError("Fichier vide (0 octet)")
                
            # Lecture ultra-rapide des métadonnées (sans charger tout l'audio en RAM)
            info = sf.info(file_path)
            duration = info.duration
            sr = info.samplerate
            
            # Vérification de la durée
            if duration == 0:
                raise ValueError("Durée audio nulle")
                
            # Inspecter et afficher un premier échantillon testé pour valider les propriétés techniques
            if not sample_checked:
                print(f"   🎧 Échantillon testé : {file_path.name}")
                print(f"      - Taux d'échantillonnage d'origine : {sr} Hz")
                print(f"      - Durée de l'échantillon : {duration:.2f} secondes")
                sample_checked = True
                
        except Exception as e:
            # Si le fichier est corrompu ou illisible, on le note sans planter le script
            status = "INVALID"
            error_msg = str(e)
            
        # Enregistrement des métadonnées du fichier dans la liste des résultats
        results.append({
            'subset': subset, 
            'split': split, 
            'label': label,
            'file_name': file_path.name, 
            'path': str(file_path),
            'status': status, 
            'error': error_msg,
            'duration': round(duration, 2), 
            'sample_rate': sr
        })

    # ==========================================
    # 5. GÉNÉRATION DU RAPPORT ET EXPORT CSV
    # ==========================================
    df_audit = pd.DataFrame(results)
    print(f"\n✨ Audit bouclé en {time.time() - start_time:.2f} secondes !")
    
    # Affichage du résumé des formats détectés
    print("\n📊 RÉSUMÉ DES TYPES DE FICHIERS AUDIO TROUVÉS :")
    if extension_counts:
        for ext, count in extension_counts.items():
            print(f"   - Format {ext} : {count} fichiers")
    else:
        print("   ⚠️ Aucun fichier audio reconnu.")
        
    print(f"🎯 Total général : {len(audio_files)} fichiers audio détectés.")
    
    # Affichage du bilan des statuts d'intégrité
    print("\n📈 Bilan des statuts (VALID vs INVALID) :")
    print(df_audit['status'].value_counts())
    
    # Sauvegarde du rapport final pour le binôme au format CSV
    output_filename = "audit_report_for_2sec.csv"
    df_audit.to_csv(output_filename, index=False)
    print(f"\n💾 Rapport complet sauvegardé sous '{output_filename}'")