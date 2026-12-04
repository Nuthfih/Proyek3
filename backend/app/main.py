import asyncio
import time
import os
import numpy as np
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from .config import (
    FEATURE_SIZE,
    SEQUENCE_LENGTH,
    SIBI_LETTER_GUIDE,
    SIBI_WORD_GUIDE,
)
from .schemas import (
    LandmarkPoint,
    LetterPredictRequest,
    WordPredictRequest,
    PredictResponse,
)
from .extractor import HandLandmarkExtractor
from .predictor import SignPredictorManager

app = FastAPI(
    title="IsyaratKu API - Sistem Penerjemah Bahasa Isyarat SIBI",
    description=(
        "Layanan Backend REST API berbasis Python FastAPI, OpenCV, Google MediaPipe Hands, "
        "serta model Random Forest, FFNN, dan LSTM untuk penerjemahan gestur abjad dan kata dasar SIBI."
    ),
    version="1.0.0",
)

allowed_origins = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in allowed_origins if origin.strip()],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)

# Ambang deteksi tangan 0.65 agar tidak menangkap motif baju/bayangan sebagai tangan palsu
extractor = HandLandmarkExtractor(max_hands=1, min_confidence=0.65)
predictor = SignPredictorManager()


@app.get("/api/health")
def health_check():
    """Memeriksa kesiapan server, ketersediaan model, dan daftar label."""
    return {
        "status": "ready",
        "app_name": "IsyaratKu",
        "feature_size": FEATURE_SIZE,
        "sequence_length": SEQUENCE_LENGTH,
        "models_loaded": {
            "random_forest_letter": predictor.rf_model is not None,
            "ffnn_letter": predictor.ffnn_loaded,
            "lstm_word": predictor.lstm_loaded,
        },
        "letter_labels": predictor.letter_labels,
        "word_labels": predictor.word_labels,
        "letter_guide": SIBI_LETTER_GUIDE,
        "word_guide": SIBI_WORD_GUIDE,
    }


@app.get("/api/gestures")
def get_gestures_guide():
    """Mengembalikan daftar lengkap gestur Abjad dan Kata Dasar SIBI beserta panduannya."""
    return {
        "letters": [
            {"label": k, "description": v} for k, v in SIBI_LETTER_GUIDE.items()
        ],
        "words": [
            {"label": k, "description": v} for k, v in SIBI_WORD_GUIDE.items()
        ],
    }


@app.post("/api/predict/letter", response_model=PredictResponse)
def predict_letter_endpoint(payload: LetterPredictRequest):
    """
    Endpoint klasifikasi gestur statis / Abjad SIBI (Kontribusi Jalur Abjad).
    Menerima citra Base64 dari kamera web atau vektor 63 fitur langsung.
    """
    t_start = time.perf_counter()
    landmarks_out = []

    if payload.features is not None:
        if len(payload.features) != FEATURE_SIZE:
            raise HTTPException(
                status_code=400,
                detail=f"Panjang fitur harus {FEATURE_SIZE} koordinat (21 landmark x 3).",
            )
        features_63 = np.array(payload.features, dtype=np.float32)
        hand_detected = True
    elif payload.image_base64:
        frame = extractor.decode_base64_image(payload.image_base64)
        if frame is None:
            raise HTTPException(status_code=400, detail="Format citra Base64 tidak valid.")
        hand_detected, landmarks_raw, features_63 = extractor.extract_from_frame(frame)
        landmarks_out = [
            LandmarkPoint(x=lm.x, y=lm.y, z=lm.z) for lm in landmarks_raw
        ]
    else:
        raise HTTPException(
            status_code=400,
            detail="Harus menyertakan 'image_base64' atau 'features'.",
        )

    if not hand_detected:
        total_ms = (time.perf_counter() - t_start) * 1000.0
        return PredictResponse(
            hand_detected=False,
            label=None,
            confidence=0.0,
            passed_threshold=False,
            model_used=payload.model_type,
            inference_time_ms=round(total_ms, 2),
            landmarks=[],
            normalized_features=[],
            message="Tangan tidak terdeteksi pada bingkai.",
        )

    label, confidence, _ = predictor.predict_letter(features_63, model_type=payload.model_type)
    total_ms = (time.perf_counter() - t_start) * 1000.0
    passed = (label is not None) and (confidence >= payload.threshold)
    uses_ml = (
        (payload.model_type == "random_forest" and predictor.rf_model is not None)
        or (payload.model_type == "ffnn" and predictor.ffnn_loaded)
    )
    actual_model = payload.model_type if uses_ml else "heuristic"

    return PredictResponse(
        hand_detected=True,
        label=label if passed else None,
        confidence=round(confidence, 4),
        passed_threshold=passed,
        model_used=actual_model,
        inference_time_ms=round(total_ms, 2),
        landmarks=landmarks_out,
        normalized_features=features_63.tolist(),
        message="Prediksi berhasil" if passed else "Gestur tidak jelas atau di bawah ambang kepercayaan",
    )


@app.post("/api/predict/word", response_model=PredictResponse)
def predict_word_endpoint(payload: WordPredictRequest):
    """
    Endpoint klasifikasi gestur dinamis / Kata Dasar SIBI dengan LSTM (Kontribusi Jalur Kata Dasar).
    Mengekstrak bingkai kamera terbaru dan langsung memprediksi kata dasar dari urutan bingkai.
    """
    t_start = time.perf_counter()
    landmarks_out = []
    features_63 = np.zeros(FEATURE_SIZE, dtype=np.float32)
    hand_detected = False

    if payload.image_base64:
        frame = extractor.decode_base64_image(payload.image_base64)
        if frame is None:
            raise HTTPException(status_code=400, detail="Format citra Base64 tidak valid.")
        hand_detected, landmarks_raw, features_63 = extractor.extract_from_frame(frame)
        landmarks_out = [
            LandmarkPoint(x=lm.x, y=lm.y, z=lm.z) for lm in landmarks_raw
        ]

        # Jika citra kamera dikirim namun tangan tidak terdeteksi pada frame saat ini,
        # jangan gunakan sequence lama untuk menebak kata (mencegah deteksi hantu).
        if not hand_detected:
            total_ms = (time.perf_counter() - t_start) * 1000.0
            return PredictResponse(
                hand_detected=False,
                label=None,
                confidence=0.0,
                passed_threshold=False,
                model_used="lstm",
                inference_time_ms=round(total_ms, 2),
                landmarks=[],
                normalized_features=[],
                message="Tangan tidak terdeteksi pada bingkai.",
            )

    # Gabungkan riwayat sequence_features dengan bingkai terbaru jika tangan terdeteksi
    seq_list = list(payload.sequence_features) if payload.sequence_features else []
    if hand_detected:
        seq_list.append(features_63.tolist())

    if not hand_detected and not payload.sequence_features:
        total_ms = (time.perf_counter() - t_start) * 1000.0
        return PredictResponse(
            hand_detected=False,
            label=None,
            confidence=0.0,
            passed_threshold=False,
            model_used="lstm",
            inference_time_ms=round(total_ms, 2),
            landmarks=[],
            normalized_features=[],
            message="Tangan tidak terdeteksi pada bingkai.",
        )

    # Memerlukan minimal 10 bingkai (~1 detik gestur yang disengaja) atau sequence pengujian langsung
    min_seq_len = 10 if payload.image_base64 else 1
    if len(seq_list) >= min_seq_len:
        seq_arr = np.array(seq_list[-SEQUENCE_LENGTH:], dtype=np.float32)
        if seq_arr.ndim == 2 and seq_arr.shape[1] == FEATURE_SIZE:
            label, confidence, _ = predictor.predict_word(seq_arr)
            total_ms = (time.perf_counter() - t_start) * 1000.0
            passed = (label is not None) and (confidence >= payload.threshold)
            actual_model = "lstm" if predictor.lstm_loaded else "heuristic"
            return PredictResponse(
                hand_detected=True,
                label=label if passed else None,
                confidence=round(confidence, 4),
                passed_threshold=passed,
                model_used=actual_model,
                inference_time_ms=round(total_ms, 2),
                landmarks=landmarks_out,
                normalized_features=features_63.tolist() if hand_detected else [],
                message="Prediksi kata dasar berhasil" if passed else "Gestur tidak jelas atau di bawah ambang kepercayaan",
            )

    total_ms = (time.perf_counter() - t_start) * 1000.0
    return PredictResponse(
        hand_detected=hand_detected,
        label=None,
        confidence=0.0,
        passed_threshold=False,
        model_used="lstm",
        inference_time_ms=round(total_ms, 2),
        landmarks=landmarks_out,
        normalized_features=features_63.tolist() if hand_detected else [],
        message=f"Mengumpulkan urutan bingkai ({len(seq_list)}/{min_seq_len})...",
    )


WORD_MIN_FRAMES = 10
MAX_WS_BASE64_LEN = 2_000_000


def _process_ws_frame(
    image_base64: str,
    mode: str,
    model_type: str,
    threshold: float,
    word_buffer: list,
    no_hand_streak: int,
):
    """
    Memproses 1 bingkai kamera pada koneksi WebSocket secara sinkron (dijalankan di thread pool).
    Mengembalikan tuple (response_dict, updated_no_hand_streak).
    """
    t_start = time.perf_counter()
    active_model_name = "lstm" if mode == "word" else model_type
    trained_active = predictor.is_trained_model_active(mode, model_type)

    frame = extractor.decode_base64_image(image_base64)
    if frame is None:
        return {
            "hand_detected": False,
            "label": None,
            "confidence": 0.0,
            "passed_threshold": False,
            "model_used": active_model_name,
            "is_trained_model": trained_active,
            "inference_time_ms": round((time.perf_counter() - t_start) * 1000.0, 2),
            "landmarks": [],
            "buffer_count": len(word_buffer),
            "buffer_target": WORD_MIN_FRAMES if mode == "word" else 1,
            "message": "Format citra Base64 tidak valid.",
        }, no_hand_streak

    hand_detected, landmarks_raw, features_63 = extractor.extract_from_frame(frame)
    landmarks_dicts = [{"x": lm.x, "y": lm.y, "z": lm.z} for lm in landmarks_raw]

    if not hand_detected:
        no_hand_streak += 1
        if no_hand_streak >= 2:
            word_buffer.clear()
        return {
            "hand_detected": False,
            "label": None,
            "confidence": 0.0,
            "passed_threshold": False,
            "model_used": active_model_name,
            "is_trained_model": trained_active,
            "inference_time_ms": round((time.perf_counter() - t_start) * 1000.0, 2),
            "landmarks": [],
            "buffer_count": len(word_buffer),
            "buffer_target": WORD_MIN_FRAMES if mode == "word" else 1,
            "message": "Tangan tidak terdeteksi pada bingkai.",
        }, no_hand_streak

    no_hand_streak = 0

    if mode == "letter":
        label, confidence, _ = predictor.predict_letter(features_63, model_type=model_type)
        passed = (label is not None) and (confidence >= threshold)
        return {
            "hand_detected": True,
            "label": label if passed else None,
            "confidence": round(confidence, 4),
            "passed_threshold": passed,
            "model_used": model_type,
            "is_trained_model": trained_active,
            "inference_time_ms": round((time.perf_counter() - t_start) * 1000.0, 2),
            "landmarks": landmarks_dicts,
            "buffer_count": 1,
            "buffer_target": 1,
            "message": "Prediksi berhasil" if passed else "Gestur tidak jelas atau di bawah ambang kepercayaan",
        }, no_hand_streak

    # Mode Kata Dasar: simpan urutan bingkai langsung di buffer sesi WebSocket
    word_buffer.append(features_63)
    if len(word_buffer) > SEQUENCE_LENGTH:
        del word_buffer[:-SEQUENCE_LENGTH]

    buf_len = len(word_buffer)
    if buf_len < WORD_MIN_FRAMES:
        return {
            "hand_detected": True,
            "label": None,
            "confidence": 0.0,
            "passed_threshold": False,
            "model_used": "lstm",
            "is_trained_model": trained_active,
            "inference_time_ms": round((time.perf_counter() - t_start) * 1000.0, 2),
            "landmarks": landmarks_dicts,
            "buffer_count": buf_len,
            "buffer_target": WORD_MIN_FRAMES,
            "message": f"Mengumpulkan urutan gerakan ({buf_len}/{WORD_MIN_FRAMES})...",
        }, no_hand_streak

    seq_arr = np.array(word_buffer[-SEQUENCE_LENGTH:], dtype=np.float32)
    label, confidence, _ = predictor.predict_word(seq_arr)
    passed = (label is not None) and (confidence >= threshold)
    return {
        "hand_detected": True,
        "label": label if passed else None,
        "confidence": round(confidence, 4),
        "passed_threshold": passed,
        "model_used": "lstm",
        "is_trained_model": trained_active,
        "inference_time_ms": round((time.perf_counter() - t_start) * 1000.0, 2),
        "landmarks": landmarks_dicts,
        "buffer_count": buf_len,
        "buffer_target": WORD_MIN_FRAMES,
        "message": "Prediksi kata dasar berhasil" if passed else "Gestur tidak jelas atau di bawah ambang kepercayaan",
    }, no_hand_streak


@app.websocket("/ws/predict")
async def websocket_predict_endpoint(websocket: WebSocket):
    """
    Streaming real-time berlatensi rendah via WebSocket (Gambar 3.1 Proposal).
    Menjaga buffer urutan 30 bingkai per sesi agar tidak perlu mengirim ulang 1.890 float setiap frame.
    """
    await websocket.accept()
    word_buffer: list = []
    no_hand_streak = 0

    try:
        while True:
            data = await websocket.receive_json()

            if data.get("reset_buffer"):
                word_buffer.clear()
                no_hand_streak = 0
                if not data.get("image_base64"):
                    await websocket.send_json({"reset_ack": True})
                    continue

            image_base64 = data.get("image_base64")
            if not isinstance(image_base64, str) or len(image_base64) > MAX_WS_BASE64_LEN:
                await websocket.send_json({
                    "hand_detected": False,
                    "label": None,
                    "confidence": 0.0,
                    "passed_threshold": False,
                    "model_used": data.get("model_type", "ffnn"),
                    "is_trained_model": False,
                    "inference_time_ms": 0.0,
                    "landmarks": [],
                    "buffer_count": len(word_buffer),
                    "buffer_target": WORD_MIN_FRAMES,
                    "message": "Payload gambar kosong atau melebihi batas ukuran.",
                })
                continue

            mode = "word" if data.get("mode") == "word" else "letter"
            model_type = "random_forest" if data.get("model_type") == "random_forest" else "ffnn"
            try:
                threshold = float(data.get("threshold", 0.75))
            except (TypeError, ValueError):
                threshold = 0.75
            threshold = max(0.0, min(1.0, threshold))

            if mode == "letter" and word_buffer:
                word_buffer.clear()

            response_dict, no_hand_streak = await asyncio.to_thread(
                _process_ws_frame,
                image_base64,
                mode,
                model_type,
                threshold,
                word_buffer,
                no_hand_streak,
            )
            await websocket.send_json(response_dict)
    except WebSocketDisconnect:
        word_buffer.clear()
    except Exception:
        word_buffer.clear()
        try:
            await websocket.close()
        except Exception:
            pass
