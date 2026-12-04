"""
[Jalur Abjad - Kontribusi Alif Satria Raghib]
Skrip ekstraksi massal dataset gambar abjad SIBI (format .jpg/.png) dari folder Kaggle
(contoh: backend/data/SIBI/<HURUF>/*.jpg) menjadi 63 fitur landmark 3D ternormalisasi
terhadap pergelangan tangan (Kebutuhan F-02 & F-03).

Output:
  - backend/data/letters/letters_landmarks.csv  (Sesuai Tabel 3.1 Proposal)
  - backend/evaluation/dataset_extraction_summary.csv
"""

import os
import sys
import csv
import time
import argparse
import cv2

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.config import DATA_DIR, LETTERS_CSV_PATH, EVALUATION_DIR, FEATURE_SIZE
from app.extractor import HandLandmarkExtractor


VALID_EXTS = (".jpg", ".jpeg", ".png", ".bmp", ".webp")


def extract_dataset(input_dir: str, output_csv: str, min_confidence: float = 0.35):
    if not os.path.isdir(input_dir):
        print(f"[ERROR] Folder dataset tidak ditemukan: {input_dir}")
        return

    os.makedirs(os.path.dirname(output_csv), exist_ok=True)
    os.makedirs(EVALUATION_DIR, exist_ok=True)

    extractor = HandLandmarkExtractor(max_hands=1, min_confidence=min_confidence)

    class_dirs = sorted(
        d for d in os.listdir(input_dir)
        if os.path.isdir(os.path.join(input_dir, d))
    )
    if not class_dirs:
        print(f"[ERROR] Tidak ada subfolder kelas huruf di dalam {input_dir}")
        return

    headers = ["label"] + [f"{axis}{i}" for i in range(21) for axis in ("x", "y", "z")]

    t_start = time.perf_counter()
    total_images = 0
    total_extracted = 0
    summary_rows = []

    print("=" * 70, flush=True)
    print(f"  EKSTRAKSI LANDMARK DATASET ABJAD SIBI ({len(class_dirs)} KELAS)", flush=True)
    print(f"  Sumber : {input_dir}", flush=True)
    print(f"  Output : {output_csv}", flush=True)
    print("=" * 70, flush=True)

    with open(output_csv, mode="w", newline="", encoding="utf-8") as f_out:
        writer = csv.writer(f_out)
        writer.writerow(headers)

        for cls_name in class_dirs:
            cls_path = os.path.join(input_dir, cls_name)
            img_files = sorted(
                fn for fn in os.listdir(cls_path)
                if fn.lower().endswith(VALID_EXTS)
            )
            cls_total = len(img_files)
            cls_ok = 0

            for fn in img_files:
                img_path = os.path.join(cls_path, fn)
                frame = cv2.imread(img_path)
                if frame is None:
                    continue

                detected, _, feat_63 = extractor.extract_from_frame(frame)
                if not detected:
                    # Fallback: beri padding tepi bila tangan terlalu mepet pinggir foto
                    padded = cv2.copyMakeBorder(
                        frame, 48, 48, 48, 48, cv2.BORDER_REPLICATE
                    )
                    detected, _, feat_63 = extractor.extract_from_frame(padded)

                if detected and len(feat_63) == FEATURE_SIZE:
                    writer.writerow([cls_name.upper()] + [round(float(v), 6) for v in feat_63])
                    cls_ok += 1

            total_images += cls_total
            total_extracted += cls_ok
            rate = (cls_ok / cls_total * 100.0) if cls_total > 0 else 0.0
            summary_rows.append([cls_name.upper(), cls_total, cls_ok, cls_total - cls_ok, f"{rate:.1f}%"])
            print(
                f"  Kelas [{cls_name.upper():2s}] : {cls_ok:3d}/{cls_total:3d} berhasil diekstrak ({rate:5.1f}%)",
                flush=True,
            )

    summary_csv = os.path.join(EVALUATION_DIR, "dataset_extraction_summary.csv")
    with open(summary_csv, mode="w", newline="", encoding="utf-8") as f_sum:
        w_sum = csv.writer(f_sum)
        w_sum.writerow(["Label", "Total_Images", "Extracted_Landmarks", "Skipped", "Success_Rate"])
        w_sum.writerows(summary_rows)

    elapsed = time.perf_counter() - t_start
    overall_rate = (total_extracted / total_images * 100.0) if total_images > 0 else 0.0
    print("=" * 70, flush=True)
    print(
        f"[SELESAI] {total_extracted}/{total_images} citra ({overall_rate:.1f}%) diekstrak dalam {elapsed:.1f} detik.",
        flush=True,
    )
    print(f"CSV Landmark  : {output_csv}", flush=True)
    print(f"Ringkasan CSV : {summary_csv}", flush=True)
    print("Langkah berikutnya: python backend/ml_pipeline/train_letters.py", flush=True)


def main():
    parser = argparse.ArgumentParser(description="Ekstraksi dataset gambar SIBI menjadi CSV 63 fitur landmark.")
    parser.add_argument(
        "--input",
        default=os.path.join(DATA_DIR, "SIBI"),
        help="Folder akar berisi subfolder kelas huruf (default: backend/data/SIBI)",
    )
    parser.add_argument(
        "--output",
        default=LETTERS_CSV_PATH,
        help="Path keluaran CSV landmark (default: backend/data/letters/letters_landmarks.csv)",
    )
    parser.add_argument(
        "--min-conf",
        type=float,
        default=0.35,
        help="Ambang kepercayaan deteksi MediaPipe saat ekstraksi dataset (default: 0.35)",
    )
    args = parser.parse_args()
    extract_dataset(args.input, args.output, args.min_conf)


if __name__ == "__main__":
    main()
