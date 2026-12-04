import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Square,
  Copy,
  RotateCcw,
  Delete,
  Check,
  Lock,
  Info,
  BookmarkPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { predictLetter, predictWord } from '../services/api';
import { addTranslationHistory, getTranslationHistory } from '../services/storage';
import { isSpeechSupported, speakText, stopSpeaking } from '../services/speech';

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const SIBI_LETTER_GUIDE = [
  { label: 'A', desc: 'Kepalan tangan, ibu jari menempel tegak di sisi telunjuk' },
  { label: 'B', desc: 'Keempat jari lurus rapat ke atas, ibu jari ditekuk di telapak' },
  { label: 'C', desc: 'Kelima jari melengkung membentuk huruf C' },
  { label: 'D', desc: 'Telunjuk lurus ke atas, 3 jari lain menyentuh ibu jari' },
  { label: 'E', desc: 'Kelima jari ditekuk merapat ke telapak tangan' },
  { label: 'F', desc: 'Ujung telunjuk & ibu jari bertemu, 3 jari lain lurus ke atas' },
  { label: 'G', desc: 'Telunjuk dan ibu jari lurus mengarah ke samping' },
  { label: 'H', desc: 'Telunjuk dan jari tengah lurus rapat ke samping' },
  { label: 'I', desc: 'Jari kelingking lurus ke atas, 4 jari lainnya mengepal' },
  { label: 'J', desc: 'Jari kelingking mengayun membentuk lengkungan J' },
  { label: 'K', desc: 'Telunjuk & tengah lurus terbuka, ibu jari di tengahnya' },
  { label: 'L', desc: 'Telunjuk lurus ke atas & ibu jari ke samping (90°)' },
  { label: 'M', desc: 'Ibu jari diselipkan di bawah 3 jari (telunjuk, tengah, manis)' },
  { label: 'N', desc: 'Ibu jari diselipkan di bawah 2 jari (telunjuk & tengah)' },
  { label: 'O', desc: 'Semua ujung jari bertemu ibu jari membentuk bulatan O' },
  { label: 'P', desc: 'Seperti huruf K namun diarahkan condong ke bawah' },
  { label: 'Q', desc: 'Telunjuk dan ibu jari mengarah ke bawah' },
  { label: 'R', desc: 'Jari telunjuk dan jari tengah lurus menyilang' },
  { label: 'S', desc: 'Kepalan rapat, ibu jari menyilang di depan jari-jari' },
  { label: 'T', desc: 'Ibu jari diselipkan di antara telunjuk dan jari tengah' },
  { label: 'U', desc: 'Jari telunjuk dan jari tengah lurus rapat ke atas' },
  { label: 'V', desc: 'Jari telunjuk dan jari tengah lurus terbuka (V)' },
  { label: 'W', desc: 'Tiga jari (telunjuk, tengah, manis) lurus terbuka (W)' },
  { label: 'X', desc: 'Jari telunjuk ditekuk membentuk kait' },
  { label: 'Y', desc: 'Ibu jari & kelingking terentang, 3 jari tengah ditekuk' },
  { label: 'Z', desc: 'Jari telunjuk menggambar pola huruf Z di udara' },
];

const SIBI_WORD_GUIDE = [
  { label: 'HALO', desc: 'Telapak tangan terbuka (5 jari) digerakkan melambai ke kiri-kanan' },
  { label: 'SAYA', desc: 'Jari telunjuk lurus diarahkan menunjuk ke dada sendiri' },
  { label: 'MAKAN', desc: 'Ujung kelima jari menguncup rapat (O) digerakkan ke arah mulut' },
  { label: 'MINUM', desc: 'Tangan membentuk huruf C (seperti memegang gelas) ke arah mulut' },
  { label: 'TOLONG', desc: 'Ibu jari tegak di atas kepalan (A) digerakkan naik ke atas' },
  { label: 'TERIMA KASIH', desc: 'Telapak tangan terbuka dari dekat dagu digerakkan maju ke depan' },
  { label: 'SAMA-SAMA', desc: 'Ibu jari & kelingking terbuka (Y) digerakkan maju-mundur' },
  { label: 'SELAMAT PAGI', desc: 'Telapak tangan terbuka diangkat menyapa dari bawah ke atas' },
];

export default function TranslatorPage({ onViewAllHistory }) {
  const videoRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const captureCanvasRef = useRef(null);

  const [mode, setMode] = useState('letter'); // 'letter' | 'word'
  const [modelType, setModelType] = useState('random_forest'); // 'random_forest' | 'ffnn'
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [showLandmarks, setShowLandmarks] = useState(true);

  // State hasil deteksi real-time
  const [handDetected, setHandDetected] = useState(false);
  const [detectedLabel, setDetectedLabel] = useState('-');
  const [confidence, setConfidence] = useState(0);
  const [latencyMs, setLatencyMs] = useState(0);
  const [fps, setFps] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [backendError, setBackendError] = useState('');
  const [actualModelUsed, setActualModelUsed] = useState('');

  // Pengaturan Filter Anti-Spam (Kebutuhan F-07)
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.75);
  const [cooldownMs, setCooldownMs] = useState(2000);

  // Penyangga huruf/kata (Kebutuhan F-07)
  const [translatedText, setTranslatedText] = useState('');
  const [copied, setCopied] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [recentHistory, setRecentHistory] = useState(() => getTranslationHistory().slice(0, 3));

  const wordBufferRef = useRef([]);
  const stabilityBufferRef = useRef([]);
  const noHandFramesRef = useRef(0);
  const lastAppendedRef = useRef({ label: '', time: 0, handReset: true });
  const showLandmarksRef = useRef(showLandmarks);
  showLandmarksRef.current = showLandmarks;
  const thresholdRef = useRef(confidenceThreshold);
  thresholdRef.current = confidenceThreshold;
  const cooldownRef = useRef(cooldownMs);
  cooldownRef.current = cooldownMs;
  const autoSpeakRef = useRef(autoSpeak);
  autoSpeakRef.current = autoSpeak;

  const refreshDevices = async () => {
    try {
      const list = await navigator.mediaDevices?.enumerateDevices();
      if (!list) return;
      const cams = list.filter((d) => d.kind === 'videoinput');
      setDevices(cams);
      if (cams.length > 0) {
        setSelectedDeviceId((prev) => prev || cams[0].deviceId);
      }
    } catch {
      // Abaikan jika browser membatasi enumerasi perangkat
    }
  };

  useEffect(() => {
    refreshDevices();
  }, []);

  const startCamera = async (deviceIdOverride) => {
    setCameraError('');
    const targetDeviceId =
      deviceIdOverride !== undefined ? deviceIdOverride : selectedDeviceId;

    try {
      // Hentikan stream lama jika masih ada sebelum membuka stream baru
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach((t) => t.stop());
      }

      const constraints = {
        video: targetDeviceId
          ? { deviceId: { ideal: targetDeviceId }, width: { ideal: 640 }, height: { ideal: 480 } }
          : { width: { ideal: 640 }, height: { ideal: 480 } },
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (!videoRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      videoRef.current.srcObject = stream;
      try {
        await videoRef.current.play();
      } catch (playErr) {
        // Abaikan AbortError akibat double-mount React StrictMode
        if (playErr?.name !== 'AbortError') {
          throw playErr;
        }
      }

      setCameraError('');
      setCameraActive(true);
      refreshDevices();
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setCameraError('Kamera tidak dapat diakses. Pastikan izin kamera telah diberikan.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setHandDetected(false);
    clearOverlayCanvas();
  };

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearOverlayCanvas = () => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const drawLandmarksOnCanvas = (landmarks) => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!showLandmarksRef.current || !landmarks || landmarks.length === 0) return;

    const w = canvas.width;
    const h = canvas.height;
    const pts = landmarks.map((lm) => ({ x: lm.x * w, y: lm.y * h }));

    // Bounding box hijau di sekitar tangan
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const minX = Math.max(0, Math.min(...xs) - 18);
    const maxX = Math.min(w, Math.max(...xs) + 18);
    const minY = Math.max(0, Math.min(...ys) - 18);
    const maxY = Math.min(h, Math.max(...ys) + 18);

    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.strokeRect(minX, minY, maxX - minX, maxY - minY);

    // Garis kerangka 21 landmark
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.5;
    HAND_CONNECTIONS.forEach(([i, j]) => {
      if (pts[i] && pts[j]) {
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[j].x, pts[j].y);
        ctx.stroke();
      }
    });

    // Titik sendi
    pts.forEach((p, idx) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, idx === 0 ? 5 : 4, 0, Math.PI * 2);
      ctx.fillStyle = idx === 0 ? '#f59e0b' : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#0f766e';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
  };

  // Loop inferensi real-time (~10-12 FPS sesuai kriteria keberhasilan proposal)
  useEffect(() => {
    if (!cameraActive) return;

    let isRunning = true;
    let inFlight = false;
    let lastFrameTime = performance.now();

    const interval = setInterval(async () => {
      if (!isRunning || inFlight || !videoRef.current) return;
      const video = videoRef.current;
      if (video.readyState < 2) return;

      inFlight = true;
      const tNow = performance.now();
      const currentFps = 1000 / Math.max(tNow - lastFrameTime, 1);
      lastFrameTime = tNow;

      try {
        const capW = 480;
        const vidW = video.videoWidth || 640;
        const vidH = video.videoHeight || 480;
        const capH = Math.max(1, Math.round((capW * vidH) / vidW));

        const capCanvas = captureCanvasRef.current;
        capCanvas.width = capW;
        capCanvas.height = capH;
        if (overlayCanvasRef.current) {
          if (overlayCanvasRef.current.width !== vidW) overlayCanvasRef.current.width = vidW;
          if (overlayCanvasRef.current.height !== vidH) overlayCanvasRef.current.height = vidH;
        }

        const capCtx = capCanvas.getContext('2d');
        // Flip horizontal agar natural seperti cermin
        capCtx.save();
        capCtx.scale(-1, 1);
        capCtx.drawImage(video, -capW, 0, capW, capH);
        capCtx.restore();

        const imageBase64 = capCanvas.toDataURL('image/jpeg', 0.80);

        const activeThreshold = thresholdRef.current;

        const handleNoHandDetected = () => {
          noHandFramesRef.current += 1;
          if (noHandFramesRef.current >= 2) {
            wordBufferRef.current = [];
            stabilityBufferRef.current = [];
            lastAppendedRef.current.handReset = true;
            setDetectedLabel('-');
            setConfidence(0);
            setStatusMessage('');
          }
        };

        const handleStablePrediction = (res, isWordMode) => {
          noHandFramesRef.current = 0;

          if (!res.label) {
            stabilityBufferRef.current.push(null);
            if (stabilityBufferRef.current.length > 4) {
              stabilityBufferRef.current.shift();
            }
            setConfidence(Math.round((res.confidence || 0) * 100));
            setStatusMessage(res.message || '');
            return;
          }

          setStatusMessage('');
          stabilityBufferRef.current.push(res.label);
          if (stabilityBufferRef.current.length > 4) {
            stabilityBufferRef.current.shift();
          }

          // Tampilkan ke kartu hasil hanya jika minimal 2 frame berurutan sepakat (anti-kedip)
          const lastTwoMatch =
            stabilityBufferRef.current.length >= 2 &&
            stabilityBufferRef.current.slice(-2).every((v) => v === res.label);
          if (lastTwoMatch) {
            setDetectedLabel(res.label);
            setConfidence(Math.round((res.confidence || 0) * 100));
          }

          // Masukkan ke teks terjemahan hanya jika stabil selama 3 frame berurutan
          const lastThreeMatch =
            stabilityBufferRef.current.length >= 3 &&
            stabilityBufferRef.current.slice(-3).every((v) => v === res.label);

          if (!lastThreeMatch) return;

          const nowMs = Date.now();
          const elapsed = nowMs - lastAppendedRef.current.time;
          const isSameLabel = lastAppendedRef.current.label === res.label;
          const minGlobalGap = isWordMode
            ? cooldownRef.current
            : Math.min(cooldownRef.current, 1400);

          if (elapsed < minGlobalGap) return;

          // Untuk kata dasar yang sama persis, wajib turunkan tangan / jeda lebih lama agar tidak spam "HALO HALO"
          if (isSameLabel && !lastAppendedRef.current.handReset) {
            const repeatWait = isWordMode
              ? Math.max(4000, cooldownRef.current * 2)
              : Math.max(2200, cooldownRef.current * 1.2);
            if (elapsed < repeatWait) return;
          }

          setTranslatedText((prev) => {
            if (!isWordMode) return prev + res.label;
            return prev ? `${prev} ${res.label}` : res.label;
          });
          if (autoSpeakRef.current) {
            speakText(res.label);
          }
          lastAppendedRef.current = {
            label: res.label,
            time: nowMs,
            handReset: false,
          };
        };

        if (mode === 'letter') {
          const res = await predictLetter({
            imageBase64,
            modelType,
            threshold: activeThreshold,
          });
          if (!isRunning) return;

          setBackendError('');
          setActualModelUsed(res.model_used || '');
          setHandDetected(res.hand_detected);
          setLatencyMs(res.inference_time_ms || 0);
          setFps(Math.min(30, Math.round(currentFps)));
          drawLandmarksOnCanvas(res.landmarks);

          if (res.hand_detected) {
            handleStablePrediction(res, false);
          } else {
            handleNoHandDetected();
          }
        } else {
          // Mode Kata Dasar: kirim citra terbaru + riwayat sequence sekaligus dalam 1 request
          const wordRes = await predictWord({
            imageBase64,
            sequenceFeatures: wordBufferRef.current.slice(-29),
            threshold: activeThreshold,
          });
          if (!isRunning) return;

          setBackendError('');
          setActualModelUsed(wordRes.model_used || '');
          setHandDetected(wordRes.hand_detected);
          setLatencyMs(wordRes.inference_time_ms || 0);
          setFps(Math.min(30, Math.round(currentFps)));
          drawLandmarksOnCanvas(wordRes.landmarks);

          if (wordRes.hand_detected && wordRes.normalized_features?.length === 63) {
            wordBufferRef.current.push(wordRes.normalized_features);
            if (wordBufferRef.current.length > 30) {
              wordBufferRef.current.shift();
            }
            handleStablePrediction(wordRes, true);
          } else {
            handleNoHandDetected();
          }
        }
      } catch {
        if (isRunning) {
          setBackendError('Server backend tidak merespons. Pastikan FastAPI berjalan di port 8000.');
        }
      } finally {
        inFlight = false;
      }
    }, 110);

    return () => {
      isRunning = false;
      clearInterval(interval);
    };
  }, [cameraActive, mode, modelType]);

  const handleBackspace = () => {
    setTranslatedText((prev) => {
      if (mode === 'word') {
        const parts = prev.trim().split(' ');
        parts.pop();
        return parts.join(' ');
      }
      return prev.slice(0, -1);
    });
  };

  const handleSaveToHistory = () => {
    if (!translatedText.trim()) return;
    const updated = addTranslationHistory({
      text: translatedText,
      mode,
      confidence: confidence / 100 || 0.92,
    });
    setRecentHistory(updated.slice(0, 3));
  };

  const handleReset = () => {
    if (translatedText.trim()) {
      handleSaveToHistory();
    }
    setTranslatedText('');
    setDetectedLabel('-');
    setConfidence(0);
    wordBufferRef.current = [];
    stabilityBufferRef.current = [];
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    wordBufferRef.current = [];
    stabilityBufferRef.current = [];
    noHandFramesRef.current = 0;
    lastAppendedRef.current = { label: '', time: 0, handReset: true };
    setDetectedLabel('-');
    setConfidence(0);
    setStatusMessage('');
  };

  const handleCopy = async () => {
    if (!translatedText) return;
    try {
      await navigator.clipboard.writeText(translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Abaikan jika izin clipboard ditolak browser
    }
  };

  const handleToggleSpeak = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    if (!translatedText.trim()) return;
    setIsSpeaking(true);
    const started = speakText(translatedText, {
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
    if (!started) setIsSpeaking(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <canvas ref={captureCanvasRef} className="hidden" />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* ================= KOLOM KIRI: KAMERA & KONTROL (Gambar 3.6) ================= */}
        <div className="space-y-4 lg:col-span-7">
          {/* Baris Pilihan Mode, Kamera, Model, dan Status */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => switchMode('letter')}
                className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                  mode === 'letter'
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                A Abjad
              </button>
              <button
                type="button"
                onClick={() => switchMode('word')}
                className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                  mode === 'word'
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ✋ Kata Dasar
              </button>
            </div>

            {mode === 'letter' ? (
              <select
                value={modelType}
                onChange={(e) => setModelType(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                <option value="random_forest">Model: Random Forest</option>
                <option value="ffnn">Model: FFNN</option>
              </select>
            ) : (
              <span className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-medium text-teal-800">
                Model: LSTM (30 Bingkai)
              </span>
            )}

            <select
              value={selectedDeviceId}
              onChange={(e) => {
                setSelectedDeviceId(e.target.value);
                startCamera(e.target.value);
              }}
              className="max-w-[180px] truncate rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
            >
              {devices.length === 0 && <option value="">Kamera Web Default</option>}
              {devices.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  {d.label || `Kamera Web ${i + 1}`}
                </option>
              ))}
            </select>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                cameraActive
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  cameraActive ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              />
              {cameraActive ? 'Kamera Aktif' : 'Nonaktif'}
            </span>
          </div>

          {/* Kotak Pratinjau Video + Overlay 21 Landmark */}
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-md aspect-[4/3]">
            <video
              ref={videoRef}
              playsInline
              muted
              className="h-full w-full object-contain -scale-x-100"
            />
            <canvas
              ref={overlayCanvasRef}
              width={640}
              height={480}
              className="pointer-events-none absolute inset-0 h-full w-full object-contain"
            />

            {/* Badge Status Kiri Atas */}
            <div className="absolute left-3 top-3 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 px-3 py-1 text-xs font-medium text-white backdrop-blur">
                <span
                  className={`h-2 w-2 rounded-full ${
                    handDetected ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {handDetected
                  ? `Deteksi SIBI Aktif (${mode === 'letter' ? 'Abjad' : 'Kata Dasar'})`
                  : 'Menunggu Tangan di Depan Kamera...'}
              </span>
            </div>

            {/* Badge FPS & Latensi Kanan Atas (Uji T-09) */}
            {cameraActive && (
              <div className="absolute right-3 top-3 rounded-full bg-slate-900/80 px-3 py-1 text-[11px] font-mono text-emerald-300 backdrop-blur">
                {fps} FPS • {latencyMs} ms
              </div>
            )}

            {/* Badge Bawah Video */}
            <div className="absolute bottom-3 left-3 rounded-lg bg-slate-900/80 px-3 py-1 text-xs text-slate-200 backdrop-blur">
              Isyarat Terakhir: <span className="font-bold text-emerald-300">{detectedLabel}</span>
            </div>

            {cameraError && !cameraActive && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-900/90 p-6 text-center text-sm text-red-300">
                {cameraError}
              </div>
            )}
          </div>

          {/* Peringatan Koneksi Backend / Mode Heuristik */}
          {backendError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {backendError}
            </div>
          )}
          {!backendError && actualModelUsed === 'heuristic' && (
            <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs text-sky-800">
              <span className="font-semibold">Info:</span> Model ML terlatih belum tersedia di{' '}
              <code>backend/models/</code>, sistem sementara menggunakan mode heuristik geometris.
            </div>
          )}

          {/* Banner Panduan Posisi Gestur */}
          <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
            <Info className="h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <span className="font-bold">Panduan Posisi Gestur: </span>
              Posisikan tangan sekitar 30 cm dari kamera dengan pencahayaan cukup dan latar belakang
              polos.
            </div>
          </div>

          {/* Tombol Mulai/Hentikan Kamera & Saklar Tampilkan Landmark */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => startCamera()}
                disabled={cameraActive}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
              >
                <Camera className="h-3.5 w-3.5" />
                Mulai Kamera
              </button>
              <button
                type="button"
                onClick={stopCamera}
                disabled={!cameraActive}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <Square className="h-3.5 w-3.5" />
                Hentikan Kamera
              </button>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={showLandmarks}
                onChange={(e) => setShowLandmarks(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              Tampilkan Landmark (21 Titik)
            </label>
          </div>

          {/* Pengaturan Filter Anti-Spam & Ambang Kepercayaan */}
          <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Ambang Kepercayaan</span>
                <span className="font-bold text-teal-700">
                  {Math.round(confidenceThreshold * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.60"
                max="0.95"
                step="0.05"
                value={confidenceThreshold}
                onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                className="mt-1.5 h-1.5 w-full cursor-pointer accent-teal-700"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Jeda Anti-Spam</span>
                <span className="font-bold text-teal-700">{(cooldownMs / 1000).toFixed(1)} dtk</span>
              </div>
              <input
                type="range"
                min="1000"
                max="4000"
                step="500"
                value={cooldownMs}
                onChange={(e) => setCooldownMs(parseInt(e.target.value, 10))}
                className="mt-1.5 h-1.5 w-full cursor-pointer accent-teal-700"
              />
            </div>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
            <Lock className="h-3.5 w-3.5 text-teal-700" />
            <span>Video diproses langsung dan tidak disimpan</span>
          </div>
        </div>

        {/* ================= KOLOM KANAN: HASIL, TEKS, & RIWAYAT (Gambar 3.6) ================= */}
        <div className="space-y-4 lg:col-span-5">
          {/* Kartu 1: Hasil Terdeteksi */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">Hasil Terdeteksi</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                REAL-TIME
              </span>
            </div>

            <div className="mt-4 flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-2xl font-extrabold text-white shadow-sm">
                {detectedLabel.slice(0, 2)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-base font-bold text-slate-900">
                  {detectedLabel === '-'
                    ? 'Belum Ada Isyarat'
                    : mode === 'letter'
                    ? `Huruf ${detectedLabel} (SIBI)`
                    : `Kata "${detectedLabel}" (SIBI)`}
                </div>
                <div className="mt-0.5 text-xs text-slate-600">
                  {detectedLabel === '-'
                    ? statusMessage ||
                      (mode === 'letter'
                        ? 'Peragakan salah satu huruf Abjad SIBI (A–Z) di depan kamera'
                        : 'Peragakan gerakan Kata Dasar SIBI di depan kamera')
                    : (mode === 'letter'
                        ? SIBI_LETTER_GUIDE.find((g) => g.label === detectedLabel)?.desc
                        : SIBI_WORD_GUIDE.find((g) => g.label === detectedLabel)?.desc) ||
                      'Gestur SIBI terdeteksi'}
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className="rounded bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                    {mode === 'letter' ? 'Abjad Tunggal' : 'Kata Dasar'}
                  </span>
                  {detectedLabel !== '-' && (
                    <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      • Status Valid
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">Tingkat kepercayaan</span>
                <span className="font-bold text-teal-800">{confidence}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all duration-200"
                  style={{ width: `${Math.min(100, Math.max(0, confidence))}%` }}
                />
              </div>
            </div>
          </div>

          {/* Kartu 2: Teks Terjemahan */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-800">Teks Terjemahan</h2>
              <div className="flex items-center gap-2">
                {isSpeechSupported() && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100">
                    <input
                      type="checkbox"
                      checked={autoSpeak}
                      onChange={(e) => setAutoSpeak(e.target.checked)}
                      className="h-3 w-3 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    Auto Suara
                  </label>
                )}
                <button
                  type="button"
                  onClick={() => setTranslatedText((prev) => `${prev} `)}
                  className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                >
                  + Spasi
                </button>
                <span className="text-xs text-slate-400">{translatedText.length} karakter</span>
              </div>
            </div>

            <div className="mt-3 flex min-h-[84px] items-center rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xl font-bold tracking-wide text-slate-900">
              {translatedText || (
                <span className="text-sm font-normal text-slate-400">
                  Peragakan isyarat di depan kamera untuk menyusun teks...
                </span>
              )}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
              <button
                type="button"
                onClick={handleToggleSpeak}
                disabled={!translatedText.trim() || !isSpeechSupported()}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                  isSpeaking
                    ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                    : 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                }`}
              >
                {isSpeaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                {isSpeaking ? 'Hentikan' : 'Suarakan'}
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Delete className="h-3.5 w-3.5" />
                Hapus
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
              <button
                type="button"
                onClick={handleSaveToHistory}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                Simpan
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Tersalin' : 'Salin Teks'}
              </button>
            </div>
          </div>

          {/* Kartu 3: Riwayat Terbaru */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">Riwayat Terbaru</h2>
              <button
                type="button"
                onClick={onViewAllHistory}
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                Lihat Semua
              </button>
            </div>

            {recentHistory.length === 0 ? (
              <p className="mt-4 text-center text-xs text-slate-400 py-4">
                Belum ada riwayat terjemahan yang disimpan.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {recentHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{item.text}</span>
                        <span className="rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800">
                          {item.mode}
                        </span>
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                          {item.confidence}%
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {new Date(item.createdAt).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        • {item.charCount} karakter
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(item.text).catch(() => {});
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                      title="Salin"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================= PANEL DAFTAR GESTUR & PANDUAN SIBI ================= */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Daftar Gestur & Panduan SIBI ({mode === 'letter' ? 'Mode Abjad A–Z' : 'Mode Kata Dasar'})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Peragakan posisi jari di bawah ini di depan kamera. Kartu akan menyala hijau saat isyarat Anda terdeteksi.
            </p>
          </div>
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => switchMode('letter')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                mode === 'letter'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Abjad (26 Huruf)
            </button>
            <button
              type="button"
              onClick={() => switchMode('word')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                mode === 'word'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kata Dasar (8 Kata)
            </button>
          </div>
        </div>

        <div
          className={`mt-4 grid gap-2.5 ${
            mode === 'letter'
              ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          {(mode === 'letter' ? SIBI_LETTER_GUIDE : SIBI_WORD_GUIDE).map((g) => {
            const isDetected = detectedLabel === g.label;
            return (
              <div
                key={g.label}
                className={`flex items-start gap-2.5 rounded-xl border p-3 transition ${
                  isDetected
                    ? 'border-teal-600 bg-teal-50 ring-2 ring-teal-500/30'
                    : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/80'
                }`}
              >
                <span
                  className={`flex h-8 min-w-[32px] shrink-0 items-center justify-center rounded-lg px-2 text-xs font-extrabold ${
                    isDetected
                      ? 'bg-teal-700 text-white'
                      : 'bg-white text-teal-800 border border-slate-200'
                  }`}
                >
                  {g.label}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">
                    {mode === 'letter' ? `Huruf ${g.label}` : g.label}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-600">{g.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

