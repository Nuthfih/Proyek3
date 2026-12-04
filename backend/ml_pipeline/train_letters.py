"""
[Jalur Abjad - Kontribusi Alif Satria Raghib]
Skrip pelatihan dan perbandingan model Random Forest vs Feedforward Neural Network (FFNN)
untuk pengenalan gestur statis Abjad SIBI (63 fitur landmark ternormalisasi).

Fitur:
- Pembagian data 70% latih, 15% validasi, 15% uji secara proporsional per kelas (Subbab 3.7).
- Augmentasi cermin horizontal (x -> -x) & jitter ringan HANYA pada data latih
  agar model mendukung kamera mirror/tangan kiri-kanan tanpa kebocoran data uji.
- Evaluasi lengkap: Akurasi, Precision, Recall, F1-Score, Latensi (ms), Ukuran Model (MB),
  Confusion Matrix (CSV & gambar PNG), serta daftar pasangan huruf yang paling sering tertukar (Uji T-08).
"""

import os
import sys
import csv
import json
import time
import numpy as np
import joblib
import torch
import torch.nn as nn
from torch.utils.data import TensorDataset, DataLoader
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    precision_recall_fscore_support,
    confusion_matrix,
    classification_report,
)

# Gunakan backend non-interaktif agar gambar confusion matrix dapat dibuat tanpa GUI
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.config import (
    LETTERS_CSV_PATH,
    RF_LETTER_MODEL_PATH,
    FFNN_LETTER_MODEL_PATH,
    LABELS_LETTER_JSON,
    EVALUATION_DIR,
    FEATURE_SIZE,
)
from app.predictor import SignFFNN


def load_letter_csv(csv_path: str):
    if not os.path.exists(csv_path):
        return np.empty((0, FEATURE_SIZE), dtype=np.float32), []

    features = []
    labels = []
    with open(csv_path, mode="r", encoding="utf-8") as f:
        reader = csv.reader(f)
        _ = next(reader, None)
        for row in reader:
            if len(row) == FEATURE_SIZE + 1:
                labels.append(row[0].strip().upper())
                features.append([float(x) for x in row[1:]])

    return np.array(features, dtype=np.float32), labels


def augment_training_landmarks(X_train: np.ndarray, y_train: np.ndarray):
    """
    Augmentasi HANYA pada data latih (mencegah data leakage):
    1. Data asli
    2. Cermin horizontal (x -> -x) agar tahan terhadap mirror webcam & tangan kiri/kanan
    3. Sedikit variasi Gaussian noise pada asli & cermin untuk ketahanan jarak/cahaya
    """
    rng = np.random.default_rng(42)

    X_flip = X_train.copy()
    X_flip[:, 0::3] *= -1.0  # Balik sumbu X pada 21 titik landmark

    noise_orig = rng.normal(0.0, 0.012, size=X_train.shape).astype(np.float32)
    noise_orig[:, 0:3] = 0.0  # Pergelangan tangan tetap (0, 0, 0)
    X_jitter_orig = X_train + noise_orig

    noise_flip = rng.normal(0.0, 0.012, size=X_flip.shape).astype(np.float32)
    noise_flip[:, 0:3] = 0.0
    X_jitter_flip = X_flip + noise_flip

    X_aug = np.vstack([X_train, X_flip, X_jitter_orig, X_jitter_flip])
    y_aug = np.concatenate([y_train, y_train, y_train, y_train])
    return X_aug, y_aug


def save_confusion_matrix_plot(cm: np.ndarray, labels: list, title: str, out_png: str):
    fig, ax = plt.subplots(figsize=(11, 9))
    im = ax.imshow(cm, interpolation="nearest", cmap=plt.cm.Blues)
    ax.figure.colorbar(im, ax=ax, fraction=0.046, pad=0.04)

    ax.set(
        xticks=np.arange(len(labels)),
        yticks=np.arange(len(labels)),
        xticklabels=labels,
        yticklabels=labels,
        title=title,
        ylabel="Label Aktual (SIBI)",
        xlabel="Label Prediksi",
    )
    plt.setp(ax.get_xticklabels(), rotation=45, ha="right", rotation_mode="anchor", fontsize=8)
    plt.setp(ax.get_yticklabels(), fontsize=8)

    thresh = cm.max() / 2.0 if cm.max() > 0 else 0.5
    for i in range(cm.shape[0]):
        for j in range(cm.shape[1]):
            if cm[i, j] > 0:
                ax.text(
                    j,
                    i,
                    format(cm[i, j], "d"),
                    ha="center",
                    va="center",
                    color="white" if cm[i, j] > thresh else "black",
                    fontsize=7,
                )

    fig.tight_layout()
    fig.savefig(out_png, dpi=150)
    plt.close(fig)


def get_top_confused_pairs(cm: np.ndarray, labels: list, top_k: int = 10):
    pairs = []
    for i in range(len(labels)):
        for j in range(len(labels)):
            if i != j and cm[i, j] > 0:
                pairs.append((int(cm[i, j]), labels[i], labels[j]))
    pairs.sort(reverse=True)
    return pairs[:top_k]


def main():
    os.makedirs(os.path.dirname(RF_LETTER_MODEL_PATH), exist_ok=True)
    os.makedirs(EVALUATION_DIR, exist_ok=True)

    X, raw_labels = load_letter_csv(LETTERS_CSV_PATH)
    if len(X) < 10:
        print(f"[ERROR] Data pada {LETTERS_CSV_PATH} belum cukup ({len(X)} sampel).")
        print("Silakan jalankan 'python backend/ml_pipeline/import_sibi_images.py' terlebih dahulu.")
        return

    unique_labels = sorted(list(set(raw_labels)))
    label_to_idx = {lbl: idx for idx, lbl in enumerate(unique_labels)}
    y = np.array([label_to_idx[lbl] for lbl in raw_labels], dtype=np.int64)

    with open(LABELS_LETTER_JSON, "w", encoding="utf-8") as f:
        json.dump(unique_labels, f, indent=2, ensure_ascii=False)

    # Pembagian data 70% latih, 15% validasi, 15% uji (Subbab 3.7 Proposal)
    X_train, X_temp, y_train, y_temp = train_test_split(
        X, y, test_size=0.30, random_state=42, stratify=y
    )
    X_val, X_test, y_val, y_test = train_test_split(
        X_temp, y_temp, test_size=0.50, random_state=42, stratify=y_temp
    )

    # Augmentasi hanya diterapkan pada X_train
    X_train_aug, y_train_aug = augment_training_landmarks(X_train, y_train)

    print("=" * 70, flush=True)
    print(f"[INFO] Jumlah Kelas Abjad : {len(unique_labels)} -> {unique_labels}", flush=True)
    print(
        f"[INFO] Split Data Asli    : Latih={len(X_train)}, Validasi={len(X_val)}, Uji={len(X_test)}",
        flush=True,
    )
    print(f"[INFO] Data Latih + Aug   : {len(X_train_aug)} sampel (asli + cermin + jitter)", flush=True)
    print("=" * 70, flush=True)

    # =========================================================================
    # 1. PELATIHAN & EVALUASI RANDOM FOREST
    # =========================================================================
    print("\n--- [1/2] Melatih Model Random Forest (Abjad SIBI) ---", flush=True)
    y_train_aug_names = np.array([unique_labels[i] for i in y_train_aug])
    rf_clf = RandomForestClassifier(
        n_estimators=150,
        max_depth=25,
        min_samples_leaf=1,
        random_state=42,
        n_jobs=-1,
    )
    rf_clf.fit(X_train_aug, y_train_aug_names)
    joblib.dump(rf_clf, RF_LETTER_MODEL_PATH, compress=3)
    rf_size_mb = os.path.getsize(RF_LETTER_MODEL_PATH) / (1024 * 1024)

    # Ukur waktu inferensi tunggal per bingkai pada data uji
    t0 = time.perf_counter()
    rf_pred_names = []
    for i in range(len(X_test)):
        rf_pred_names.append(rf_clf.predict(X_test[i : i + 1])[0])
    rf_latency_ms = ((time.perf_counter() - t0) * 1000.0) / len(X_test)
    rf_preds = np.array([label_to_idx[name] for name in rf_pred_names], dtype=np.int64)

    rf_acc = accuracy_score(y_test, rf_preds)
    rf_prec, rf_rec, rf_f1, _ = precision_recall_fscore_support(
        y_test, rf_preds, average="weighted", zero_division=0
    )

    # =========================================================================
    # 2. PELATIHAN & EVALUASI FFNN (Feedforward Neural Network)
    # =========================================================================
    print("--- [2/2] Melatih Model FFNN (Abjad SIBI) ---", flush=True)
    torch.manual_seed(42)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    ffnn = SignFFNN(
        input_size=FEATURE_SIZE,
        num_classes=len(unique_labels),
        dropout=0.25,
    ).to(device)
    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.Adam(ffnn.parameters(), lr=0.0015, weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
        optimizer, mode="max", factor=0.5, patience=8
    )

    train_loader = DataLoader(
        TensorDataset(torch.tensor(X_train_aug), torch.tensor(y_train_aug)),
        batch_size=32,
        shuffle=True,
    )

    best_val_acc = 0.0
    epochs = 90
    X_val_t = torch.tensor(X_val, device=device)

    for epoch in range(1, epochs + 1):
        ffnn.train()
        for bx, by in train_loader:
            bx, by = bx.to(device), by.to(device)
            optimizer.zero_grad()
            loss = criterion(ffnn(bx), by)
            loss.backward()
            optimizer.step()

        ffnn.eval()
        with torch.no_grad():
            val_out = ffnn(X_val_t)
            val_preds = torch.argmax(val_out, dim=1).cpu().numpy()
            val_acc = accuracy_score(y_val, val_preds)
            scheduler.step(val_acc)
            if val_acc >= best_val_acc:
                best_val_acc = val_acc
                torch.save(ffnn.state_dict(), FFNN_LETTER_MODEL_PATH)

        if epoch % 15 == 0 or epoch == epochs:
            print(f"  Epoch [{epoch:02d}/{epochs}] | Val Acc: {val_acc*100:.2f}% | Best Val: {best_val_acc*100:.2f}%", flush=True)

    ffnn.load_state_dict(torch.load(FFNN_LETTER_MODEL_PATH, map_location=device, weights_only=True))
    ffnn.eval()
    ffnn_size_mb = os.path.getsize(FFNN_LETTER_MODEL_PATH) / (1024 * 1024)

    # Ukur waktu inferensi tunggal per bingkai pada data uji
    t0 = time.perf_counter()
    ffnn_preds = []
    with torch.no_grad():
        for i in range(len(X_test)):
            tx = torch.tensor(X_test[i : i + 1], device=device)
            out = ffnn(tx)
            ffnn_preds.append(int(torch.argmax(out, dim=1).item()))
    ffnn_latency_ms = ((time.perf_counter() - t0) * 1000.0) / len(X_test)
    ffnn_preds = np.array(ffnn_preds, dtype=np.int64)

    ffnn_acc = accuracy_score(y_test, ffnn_preds)
    ffnn_prec, ffnn_rec, ffnn_f1, _ = precision_recall_fscore_support(
        y_test, ffnn_preds, average="weighted", zero_division=0
    )

    # =========================================================================
    # 3. SIMPAN LAPORAN PERBANDINGAN, CONFUSION MATRIX (CSV + PNG), & UJI T-08
    # =========================================================================
    comp_csv = os.path.join(EVALUATION_DIR, "letter_models_comparison.csv")
    with open(comp_csv, mode="w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow([
            "Model", "Accuracy", "Precision", "Recall", "F1_Score",
            "Avg_Latency_ms", "Model_Size_MB"
        ])
        writer.writerow([
            "Random Forest", f"{rf_acc:.4f}", f"{rf_prec:.4f}", f"{rf_rec:.4f}",
            f"{rf_f1:.4f}", f"{rf_latency_ms:.3f}", f"{rf_size_mb:.3f}"
        ])
        writer.writerow([
            "FFNN", f"{ffnn_acc:.4f}", f"{ffnn_prec:.4f}", f"{ffnn_rec:.4f}",
            f"{ffnn_f1:.4f}", f"{ffnn_latency_ms:.3f}", f"{ffnn_size_mb:.3f}"
        ])

    cm_rf = confusion_matrix(y_test, rf_preds)
    cm_ffnn = confusion_matrix(y_test, ffnn_preds)

    np.savetxt(os.path.join(EVALUATION_DIR, "confusion_matrix_rf_letter.csv"), cm_rf, delimiter=",", fmt="%d")
    np.savetxt(os.path.join(EVALUATION_DIR, "confusion_matrix_ffnn_letter.csv"), cm_ffnn, delimiter=",", fmt="%d")

    save_confusion_matrix_plot(
        cm_rf,
        unique_labels,
        f"Confusion Matrix — Random Forest Abjad SIBI (Akurasi: {rf_acc*100:.2f}%)",
        os.path.join(EVALUATION_DIR, "confusion_matrix_rf_letter.png"),
    )
    save_confusion_matrix_plot(
        cm_ffnn,
        unique_labels,
        f"Confusion Matrix — FFNN Abjad SIBI (Akurasi: {ffnn_acc*100:.2f}%)",
        os.path.join(EVALUATION_DIR, "confusion_matrix_ffnn_letter.png"),
    )

    # Simpan laporan klasifikasi per huruf (precision, recall, f1 per kelas)
    with open(os.path.join(EVALUATION_DIR, "classification_report_rf.txt"), "w", encoding="utf-8") as f:
        f.write(classification_report(y_test, rf_preds, target_names=unique_labels, zero_division=0))
    with open(os.path.join(EVALUATION_DIR, "classification_report_ffnn.txt"), "w", encoding="utf-8") as f:
        f.write(classification_report(y_test, ffnn_preds, target_names=unique_labels, zero_division=0))

    # Uji T-08: Pasangan huruf yang paling sering tertukar
    rf_confused = get_top_confused_pairs(cm_rf, unique_labels)
    ffnn_confused = get_top_confused_pairs(cm_ffnn, unique_labels)
    with open(os.path.join(EVALUATION_DIR, "top_confused_pairs.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["Model", "Actual_Letter", "Predicted_Letter", "Error_Count"])
        for cnt, a, p in rf_confused:
            w.writerow(["Random Forest", a, p, cnt])
        for cnt, a, p in ffnn_confused:
            w.writerow(["FFNN", a, p, cnt])

    print("\n" + "=" * 70, flush=True)
    print("  HASIL PERBANDINGAN MODEL ABJAD SIBI (Uji T-03 & T-08)", flush=True)
    print("=" * 70, flush=True)
    print(
        f"1. Random Forest -> Akurasi: {rf_acc*100:.2f}% | Prec: {rf_prec:.4f} | Rec: {rf_rec:.4f} | "
        f"F1: {rf_f1:.4f} | Latensi: {rf_latency_ms:.3f} ms | Ukuran: {rf_size_mb:.2f} MB",
        flush=True,
    )
    print(
        f"2. FFNN          -> Akurasi: {ffnn_acc*100:.2f}% | Prec: {ffnn_prec:.4f} | Rec: {ffnn_rec:.4f} | "
        f"F1: {ffnn_f1:.4f} | Latensi: {ffnn_latency_ms:.3f} ms | Ukuran: {ffnn_size_mb:.2f} MB",
        flush=True,
    )
    print("\nPasangan huruf tertukar terbanyak (RF)  :", rf_confused[:5], flush=True)
    print("Pasangan huruf tertukar terbanyak (FFNN):", ffnn_confused[:5], flush=True)
    print(f"\nModel tersimpan di  : {RF_LETTER_MODEL_PATH} & {FFNN_LETTER_MODEL_PATH}", flush=True)
    print(f"Evaluasi & PNG di   : {EVALUATION_DIR}", flush=True)


if __name__ == "__main__":
    main()
