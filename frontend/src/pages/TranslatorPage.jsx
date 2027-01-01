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
  Zap,
} from 'lucide-react';
import { getPredictWebSocketUrl, predictLetter, predictWord } from '../services/api';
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
  { label: 'A', img: '/images/letters/A.webp', desc: 'Kepalan tangan, ibu jari menempel tegak di sisi telunjuk' },
  { label: 'B', img: '/images/letters/B.webp', desc: 'Keempat jari lurus rapat ke atas, ibu jari ditekuk di telapak' },
  { label: 'C', img: '/images/letters/C.webp', desc: 'Kelima jari melengkung membentuk huruf C' },
  { label: 'D', img: '/images/letters/D.webp', desc: 'Telunjuk lurus ke atas, 3 jari lain menyentuh ibu jari' },
  { label: 'E', img: '/images/letters/E.webp', desc: 'Kelima jari ditekuk merapat ke telapak tangan' },
  { label: 'F', img: '/images/letters/F.webp', desc: 'Ujung telunjuk & ibu jari bertemu, 3 jari lain lurus ke atas' },
  { label: 'G', img: '/images/letters/G.webp', desc: 'Telunjuk dan ibu jari lurus mengarah ke samping' },
  { label: 'H', img: '/images/letters/H.webp', desc: 'Telunjuk dan jari tengah lurus rapat ke samping' },
  { label: 'I', img: '/images/letters/I.webp', desc: 'Jari kelingking lurus ke atas, 4 jari lainnya mengepal' },
  { label: 'J', img: '/images/letters/J.webp', desc: 'Jari kelingking mengayun membentuk lengkungan J' },
  { label: 'K', img: '/images/letters/K.webp', desc: 'Telunjuk & tengah lurus terbuka, ibu jari di tengahnya' },
  { label: 'L', img: '/images/letters/L.webp', desc: 'Telunjuk lurus ke atas & ibu jari ke samping (90°)' },
  { label: 'M', img: '/images/letters/M.webp', desc: 'Ibu jari diselipkan di bawah 3 jari (telunjuk, tengah, manis)' },
  { label: 'N', img: '/images/letters/N.webp', desc: 'Ibu jari diselipkan di bawah 2 jari (telunjuk & tengah)' },
  { label: 'O', img: '/images/letters/O.webp', desc: 'Semua ujung jari bertemu ibu jari membentuk bulatan O' },
  { label: 'P', img: '/images/letters/P.webp', desc: 'Seperti huruf K namun diarahkan condong ke bawah' },
  { label: 'Q', img: '/images/letters/Q.webp', desc: 'Telunjuk dan ibu jari mengarah ke bawah' },
  { label: 'R', img: '/images/letters/R.webp', desc: 'Jari telunjuk dan jari tengah lurus menyilang' },
  { label: 'S', img: '/images/letters/S.webp', desc: 'Kepalan rapat, ibu jari menyilang di depan jari-jari' },
  { label: 'T', img: '/images/letters/T.webp', desc: 'Ibu jari diselipkan di antara telunjuk dan jari tengah' },
  { label: 'U', img: '/images/letters/U.webp', desc: 'Jari telunjuk dan jari tengah lurus rapat ke atas' },
  { label: 'V', img: '/images/letters/V.webp', desc: 'Jari telunjuk dan jari tengah lurus terbuka (V)' },
  { label: 'W', img: '/images/letters/W.webp', desc: 'Tiga jari (telunjuk, tengah, manis) lurus terbuka (W)' },
  { label: 'X', img: '/images/letters/X.webp', desc: 'Jari telunjuk ditekuk membentuk kait' },
  { label: 'Y', img: '/images/letters/Y.webp', desc: 'Ibu jari & kelingking terentang, 3 jari tengah ditekuk' },
  { label: 'Z', img: '/images/letters/Z.webp', desc: 'Jari telunjuk menggambar pola huruf Z di udara' },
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
  const [modelType, setModelType] = useState('ffnn'); // 'ffnn' (terbaik: 93.2%) | 'random_forest'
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
  const [connectionMode, setConnectionMode] = useState('connecting'); // 'websocket' | 'http' | 'connecting'
  const [isTrainedModel, setIsTrainedModel] = useState(null);

  // Indikator Visual Hold-Progress & Buffer Urutan
  const [holdState, setHoldState] = useState({
    status: 'idle', // 'idle' | 'buffering' | 'holding' | 'committed' | 'cooldown'
    candidate: '',
    count: 0,
    target: 5,
    bufferCount: 0,
    bufferTarget: 10,
    cooldownRemainingMs: 0,
  });

  // Pengaturan Filter Anti-Spam (Kebutuhan F-07)
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.75);
  const [cooldownMs, setCooldownMs] = useState(2000);

  // Penyangga huruf/kata (Kebutuhan F-07)
  const [translatedText, setTranslatedText] = useState('');
  const [copied, setCopied] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [recentHistory, setRecentHistory] = useState(() => getTranslationHistory().slice(0, 3));

  const wsRef = useRef(null);
  const wsConnectedRef = useRef(false);
  const wordBufferRef = useRef([]);
  const stabilityBufferRef = useRef([]);
  const noHandFramesRef = useRef(0);
  const lastAppendedRef = useRef({ label: '', time: 0, handReset: true });
  const lastCommitFlashRef = useRef({ label: '', time: 0 });
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const modelTypeRef = useRef(modelType);
  modelTypeRef.current = modelType;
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

  // Loop inferensi real-time berbasis WebSocket (/ws/predict) dengan HTTP fallback otomatis
  useEffect(() => {
    if (!cameraActive) {
      setConnectionMode('connecting');
      return;
    }

    let isRunning = true;
    let inFlight = false;
    let smoothedFps = 0;
    let lastFrameTime = performance.now();
    let loopTimer = null;
    let reconnectTimer = null;

    const resetHoldUI = (isWordMode) => {
      setHoldState({
        status: 'idle',
        candidate: '',
        count: 0,
        target: wsConnectedRef.current ? (isWordMode ? 4 : 5) : 3,
        bufferCount: 0,
        bufferTarget: isWordMode ? 10 : 1,
        cooldownRemainingMs: 0,
      });
    };

    const handleNoHandDetected = (isWordMode) => {
      noHandFramesRef.current += 1;
      if (noHandFramesRef.current >= 2) {
        wordBufferRef.current = [];
        stabilityBufferRef.current = [];
        lastAppendedRef.current.handReset = true;
        setDetectedLabel('-');
        setConfidence(0);
        setStatusMessage('');
        resetHoldUI(isWordMode);
      }
    };

    const processPredictionResponse = (res, isWordMode) => {
      const tNow = performance.now();
      const instFps = 1000 / Math.max(tNow - lastFrameTime, 1);
      lastFrameTime = tNow;
      smoothedFps = smoothedFps === 0 ? instFps : smoothedFps * 0.7 + instFps * 0.3;

      setHandDetected(Boolean(res.hand_detected));
      setLatencyMs(res.inference_time_ms || 0);
      setFps(Math.min(30, Math.round(smoothedFps)));
      if (typeof res.is_trained_model === 'boolean') {
        setIsTrainedModel(res.is_trained_model);
      }
      drawLandmarksOnCanvas(res.landmarks);

      const holdTarget = wsConnectedRef.current ? (isWordMode ? 4 : 5) : 3;
      const bufTarget = res.buffer_target || (isWordMode ? 10 : 1);
      const bufCount =
        typeof res.buffer_count === 'number'
          ? res.buffer_count
          : wordBufferRef.current.length;

      if (!res.hand_detected) {
        handleNoHandDetected(isWordMode);
        return;
      }

      noHandFramesRef.current = 0;

      // Tahap pengumpulan urutan gerakan pada Mode Kata Dasar
      if (isWordMode && !res.label && bufCount < bufTarget) {
        stabilityBufferRef.current = [];
        setConfidence(0);
        setStatusMessage(res.message || `Mengumpulkan gerakan (${bufCount}/${bufTarget})...`);
        setHoldState({
          status: 'buffering',
          candidate: '',
          count: 0,
          target: holdTarget,
          bufferCount: bufCount,
          bufferTarget: bufTarget,
          cooldownRemainingMs: 0,
        });
        return;
      }

      // Gestur belum jelas / di bawah ambang kepercayaan
      if (!res.label) {
        stabilityBufferRef.current = [];
        setConfidence(Math.round((res.confidence || 0) * 100));
        setStatusMessage(res.message || 'Gestur belum jelas');
        setHoldState({
          status: 'idle',
          candidate: '',
          count: 0,
          target: holdTarget,
          bufferCount: bufCount,
          bufferTarget: bufTarget,
          cooldownRemainingMs: 0,
        });
        return;
      }

      setStatusMessage('');
      const nowMs = Date.now();

      // Tampilkan flash konfirmasi "Masuk ke teks!" selama 750ms setelah dikunci
      if (
        lastCommitFlashRef.current.label &&
        nowMs - lastCommitFlashRef.current.time < 750
      ) {
        setHoldState({
          status: 'committed',
          candidate: lastCommitFlashRef.current.label,
          count: holdTarget,
          target: holdTarget,
          bufferCount: bufCount,
          bufferTarget: bufTarget,
          cooldownRemainingMs: 0,
        });
        return;
      }

      // Cek apakah masih dalam masa jeda anti-spam
      const elapsed = nowMs - lastAppendedRef.current.time;
      const isSameLabel = lastAppendedRef.current.label === res.label;
      let requiredGap = isWordMode
        ? cooldownRef.current
        : Math.min(cooldownRef.current, 1400);

      if (isSameLabel && !lastAppendedRef.current.handReset) {
        requiredGap = isWordMode
          ? Math.max(4000, cooldownRef.current * 2)
          : Math.max(2200, cooldownRef.current * 1.2);
      }

      if (lastAppendedRef.current.time > 0 && elapsed < requiredGap) {
        stabilityBufferRef.current = [];
        setDetectedLabel(res.label);
        setConfidence(Math.round((res.confidence || 0) * 100));
        setHoldState({
          status: 'cooldown',
          candidate: res.label,
          count: 0,
          target: holdTarget,
          bufferCount: bufCount,
          bufferTarget: bufTarget,
          cooldownRemainingMs: requiredGap - elapsed,
        });
        return;
      }

      // Akumulasi streak penahanan gestur (Hold-Progress)
      if (stabilityBufferRef.current[0] === res.label) {
        stabilityBufferRef.current.push(res.label);
      } else {
        stabilityBufferRef.current = [res.label];
      }

      const streak = stabilityBufferRef.current.length;
      if (streak >= 2) {
        setDetectedLabel(res.label);
        setConfidence(Math.round((res.confidence || 0) * 100));
      }

      if (streak < holdTarget) {
        setHoldState({
          status: 'holding',
          candidate: res.label,
          count: streak,
          target: holdTarget,
          bufferCount: bufCount,
          bufferTarget: bufTarget,
          cooldownRemainingMs: 0,
        });
        return;
      }

      // Hold selesai (100%) -> Kunci & tambahkan ke Teks Terjemahan
      setDetectedLabel(res.label);
      setConfidence(Math.round((res.confidence || 0) * 100));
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
      lastCommitFlashRef.current = { label: res.label, time: nowMs };
      stabilityBufferRef.current = [];
      setHoldState({
        status: 'committed',
        candidate: res.label,
        count: holdTarget,
        target: holdTarget,
        bufferCount: bufCount,
        bufferTarget: bufTarget,
        cooldownRemainingMs: 0,
      });
    };

    const captureFrameBase64 = () => {
      const video = videoRef.current;
      const capCanvas = captureCanvasRef.current;
      if (!video || !capCanvas || video.readyState < 2) return null;
      const capW = 480;
      const vidW = video.videoWidth || 640;
      const vidH = video.videoHeight || 480;
      const capH = Math.max(1, Math.round((capW * vidH) / vidW));
      capCanvas.width = capW;
      capCanvas.height = capH;
      if (overlayCanvasRef.current) {
        if (overlayCanvasRef.current.width !== vidW) overlayCanvasRef.current.width = vidW;
        if (overlayCanvasRef.current.height !== vidH) overlayCanvasRef.current.height = vidH;
      }
      const capCtx = capCanvas.getContext('2d');
      capCtx.save();
      capCtx.scale(-1, 1);
      capCtx.drawImage(video, -capW, 0, capW, capH);
      capCtx.restore();
      return capCanvas.toDataURL('image/jpeg', 0.78);
    };

    const scheduleNext = (delayMs) => {
      if (!isRunning) return;
      clearTimeout(loopTimer);
      loopTimer = setTimeout(sendFrame, delayMs);
    };

    const sendFrame = async () => {
      if (!isRunning || inFlight) return;
      const imageBase64 = captureFrameBase64();
      if (!imageBase64) {
        scheduleNext(80);
        return;
      }

      const currentMode = modeRef.current;
      const currentModelType = modelTypeRef.current;
      const activeThreshold = thresholdRef.current;

      // Jalur utama: WebSocket berlatensi rendah
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        inFlight = true;
        try {
          wsRef.current.send(
            JSON.stringify({
              image_base64: imageBase64,
              mode: currentMode,
              model_type: currentModelType,
              threshold: activeThreshold,
            })
          );
        } catch {
          inFlight = false;
          scheduleNext(100);
        }
        return;
      }

      // Jalur cadangan: HTTP REST API bila WebSocket belum tersambung
      inFlight = true;
      try {
        if (currentMode === 'letter') {
          const res = await predictLetter({
            imageBase64,
            modelType: currentModelType,
            threshold: activeThreshold,
          });
          if (isRunning) {
            setBackendError('');
            processPredictionResponse(res, false);
          }
        } else {
          const wordRes = await predictWord({
            imageBase64,
            sequenceFeatures: wordBufferRef.current.slice(-29),
            threshold: activeThreshold,
          });
          if (!isRunning) return;
          setBackendError('');
          if (wordRes.hand_detected && wordRes.normalized_features?.length === 63) {
            wordBufferRef.current.push(wordRes.normalized_features);
            if (wordBufferRef.current.length > 30) {
              wordBufferRef.current.shift();
            }
          }
          processPredictionResponse(
            {
              ...wordRes,
              buffer_count: wordBufferRef.current.length,
              buffer_target: 10,
            },
            true
          );
        }
      } catch {
        if (isRunning) {
          setBackendError('Server backend tidak merespons. Pastikan FastAPI berjalan di port 8000.');
        }
      } finally {
        inFlight = false;
        scheduleNext(110);
      }
    };

    const connectWebSocket = () => {
      if (!isRunning) return;
      try {
        const ws = new WebSocket(getPredictWebSocketUrl());
        wsRef.current = ws;

        ws.onopen = () => {
          if (!isRunning) {
            ws.close();
            return;
          }
          wsConnectedRef.current = true;
          setConnectionMode('websocket');
          inFlight = false;
          scheduleNext(15);
        };

        ws.onmessage = (event) => {
          if (!isRunning) return;
          try {
            const res = JSON.parse(event.data);
            if (res.reset_ack) return;
            inFlight = false;
            processPredictionResponse(res, modeRef.current === 'word');
            scheduleNext(25);
          } catch {
            inFlight = false;
            scheduleNext(40);
          }
        };

        ws.onerror = () => {
          wsConnectedRef.current = false;
        };

        ws.onclose = () => {
          wsConnectedRef.current = false;
          inFlight = false;
          if (!isRunning) return;
          setConnectionMode('http');
          scheduleNext(110);
          clearTimeout(reconnectTimer);
          reconnectTimer = setTimeout(connectWebSocket, 3000);
        };
      } catch {
        setConnectionMode('http');
        scheduleNext(110);
      }
    };

    connectWebSocket();

    return () => {
      isRunning = false;
      wsConnectedRef.current = false;
      clearTimeout(loopTimer);
      clearTimeout(reconnectTimer);
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
    };
  }, [cameraActive]);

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

  const sendServerBufferReset = () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({ reset_buffer: true }));
      } catch {
        // ignore
      }
    }
  };

  const handleReset = () => {
    if (translatedText.trim()) {
      handleSaveToHistory();
    }
    setTranslatedText('');
    setDetectedLabel('-');
    setConfidence(0);
    setStatusMessage('');
    wordBufferRef.current = [];
    stabilityBufferRef.current = [];
    lastAppendedRef.current = { label: '', time: 0, handReset: true };
    lastCommitFlashRef.current = { label: '', time: 0 };
    setHoldState((prev) => ({
      ...prev,
      status: 'idle',
      candidate: '',
      count: 0,
      bufferCount: 0,
      cooldownRemainingMs: 0,
    }));
    sendServerBufferReset();
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    wordBufferRef.current = [];
    stabilityBufferRef.current = [];
    noHandFramesRef.current = 0;
    lastAppendedRef.current = { label: '', time: 0, handReset: true };
    lastCommitFlashRef.current = { label: '', time: 0 };
    setDetectedLabel('-');
    setConfidence(0);
    setStatusMessage('');
    setHoldState({
      status: 'idle',
      candidate: '',
      count: 0,
      target: wsConnectedRef.current ? (newMode === 'word' ? 4 : 5) : 3,
      bufferCount: 0,
      bufferTarget: newMode === 'word' ? 10 : 1,
      cooldownRemainingMs: 0,
    });
    sendServerBufferReset();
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
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl border border-slate-200 bg-white p-3.5 shadow-sm">
            <div className="inline-flex rounded-full bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => switchMode('letter')}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  mode === 'letter'
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Abjad
              </button>
              <button
                type="button"
                onClick={() => switchMode('word')}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  mode === 'word'
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Kata Dasar
              </button>
            </div>

            {mode === 'letter' ? (
              <select
                value={modelType}
                onChange={(e) => setModelType(e.target.value)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="random_forest">Model: Random Forest</option>
                <option value="ffnn">Model: FFNN</option>
              </select>
            ) : (
              <span className="rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800">
                Model: LSTM (30 Bingkai)
              </span>
            )}

            <select
              value={selectedDeviceId}
              onChange={(e) => {
                setSelectedDeviceId(e.target.value);
                startCamera(e.target.value);
              }}
              className="max-w-[180px] truncate rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-700"
            >
              {devices.length === 0 && <option value="">Kamera Web Default</option>}
              {devices.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  {d.label || `Kamera Web ${i + 1}`}
                </option>
              ))}
            </select>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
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

          {/* Kotak Pratinjau Video + Overlay 21 Landmark (Latar Solid & Bersih) */}
          <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-950 shadow-md aspect-[4/3]">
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

            {/* Badge FPS, Latensi, & Koneksi WebSocket Kanan Atas (Uji T-09) */}
            {cameraActive && (
              <div className="absolute right-3 top-3 flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold backdrop-blur ${
                    connectionMode === 'websocket'
                      ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-950/80 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  <Zap className="h-3 w-3" />
                  {connectionMode === 'websocket' ? 'WS' : 'HTTP'}
                </span>
                <span className="rounded-full bg-slate-900/80 px-3 py-1 text-[11px] font-mono text-emerald-300 backdrop-blur">
                  {fps} FPS • {latencyMs} ms
                </span>
              </div>
            )}

            {/* Badge Bawah Video + Mini Hold-Progress Bar */}
            <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3">
              <div className="min-w-[180px] rounded-xl bg-slate-900/85 px-3 py-2 text-xs text-slate-200 backdrop-blur">
                <div className="flex items-center justify-between gap-3">
                  <span>
                    Isyarat:{' '}
                    <span className="font-bold text-emerald-300">
                      {holdState.candidate || detectedLabel}
                    </span>
                  </span>
                  {holdState.status === 'holding' && (
                    <span className="font-mono text-[11px] text-teal-300">
                      {holdState.count}/{holdState.target}
                    </span>
                  )}
                  {holdState.status === 'buffering' && (
                    <span className="font-mono text-[11px] text-amber-300">
                      {holdState.bufferCount}/{holdState.bufferTarget}
                    </span>
                  )}
                  {holdState.status === 'committed' && (
                    <span className="font-bold text-[11px] text-emerald-400">✓ Masuk!</span>
                  )}
                  {holdState.status === 'cooldown' && (
                    <span className="font-mono text-[11px] text-slate-400">
                      Jeda {(holdState.cooldownRemainingMs / 1000).toFixed(1)}s
                    </span>
                  )}
                </div>

                {/* Mini Bar Progres Tahan di HUD Kamera */}
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-700/80">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${
                      holdState.status === 'committed'
                        ? 'bg-emerald-400'
                        : holdState.status === 'buffering'
                        ? 'bg-amber-400'
                        : holdState.status === 'holding'
                        ? 'bg-teal-400'
                        : 'bg-slate-600'
                    }`}
                    style={{
                      width: `${
                        holdState.status === 'committed'
                          ? 100
                          : holdState.status === 'holding'
                          ? Math.round((holdState.count / Math.max(holdState.target, 1)) * 100)
                          : holdState.status === 'buffering'
                          ? Math.round(
                              (holdState.bufferCount / Math.max(holdState.bufferTarget, 1)) * 100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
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
          {!backendError && isTrainedModel === false && (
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
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => startCamera()}
                disabled={cameraActive}
                className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-teal-800 disabled:opacity-50"
              >
                <Camera className="h-3.5 w-3.5" />
                Mulai Kamera
              </button>
              <button
                type="button"
                onClick={stopCamera}
                disabled={!cameraActive}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <Square className="h-3.5 w-3.5" />
                Hentikan Kamera
              </button>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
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
          <div className="grid gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2">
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
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">Hasil Terdeteksi</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                REAL-TIME
              </span>
            </div>

            <div className="mt-4 flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
              {mode === 'letter' &&
              detectedLabel !== '-' &&
              SIBI_LETTER_GUIDE.some((g) => g.label === detectedLabel) ? (
                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-teal-200 bg-white p-1 shadow-sm">
                  <img
                    src={`/images/letters/${detectedLabel}.png`}
                    alt={`Huruf ${detectedLabel}`}
                    className="h-full w-full object-contain"
                  />
                  <span className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-md bg-teal-700 text-[11px] font-extrabold text-white shadow">
                    {detectedLabel}
                  </span>
                </div>
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-2xl font-extrabold text-white shadow-sm">
                  {detectedLabel.slice(0, 2)}
                </div>
              )}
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
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                    {mode === 'letter' ? 'Abjad Tunggal' : 'Kata Dasar'}
                  </span>
                  {isTrainedModel !== null && (
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                        isTrainedModel
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isTrainedModel ? 'Model ML Terlatih' : 'Mode Demo (Heuristik)'}
                    </span>
                  )}
                  {detectedLabel !== '-' && (
                    <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      • Status Valid
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {/* Bar Tingkat Kepercayaan */}
              <div>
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

              {/* Indikator Visual Hold-Progress (Kunci Gestur ke Teks) */}
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    {holdState.status === 'committed'
                      ? `✓ "${holdState.candidate}" masuk ke teks!`
                      : holdState.status === 'holding'
                      ? `Tahan gestur "${holdState.candidate}"...`
                      : holdState.status === 'buffering'
                      ? 'Mengumpulkan urutan gerakan...'
                      : holdState.status === 'cooldown'
                      ? 'Jeda anti-spam sebelum isyarat berikutnya'
                      : 'Progres Kunci Gestur (Hold)'}
                  </span>
                  <span
                    className={`font-mono text-[11px] font-bold ${
                      holdState.status === 'committed'
                        ? 'text-emerald-600'
                        : holdState.status === 'holding'
                        ? 'text-teal-700'
                        : holdState.status === 'buffering'
                        ? 'text-amber-700'
                        : 'text-slate-400'
                    }`}
                  >
                    {holdState.status === 'committed'
                      ? '100%'
                      : holdState.status === 'holding'
                      ? `${holdState.count}/${holdState.target}`
                      : holdState.status === 'buffering'
                      ? `${holdState.bufferCount}/${holdState.bufferTarget}`
                      : holdState.status === 'cooldown'
                      ? `${(holdState.cooldownRemainingMs / 1000).toFixed(1)} dtk`
                      : 'Siap'}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${
                      holdState.status === 'committed'
                        ? 'bg-emerald-500'
                        : holdState.status === 'holding'
                        ? 'bg-teal-600'
                        : holdState.status === 'buffering'
                        ? 'bg-amber-500'
                        : holdState.status === 'cooldown'
                        ? 'bg-slate-400'
                        : 'bg-slate-300'
                    }`}
                    style={{
                      width: `${
                        holdState.status === 'committed'
                          ? 100
                          : holdState.status === 'holding'
                          ? Math.round((holdState.count / Math.max(holdState.target, 1)) * 100)
                          : holdState.status === 'buffering'
                          ? Math.round(
                              (holdState.bufferCount / Math.max(holdState.bufferTarget, 1)) * 100
                            )
                          : holdState.status === 'cooldown'
                          ? Math.min(
                              100,
                              Math.round((holdState.cooldownRemainingMs / Math.max(cooldownMs, 1)) * 100)
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Kartu 2: Teks Terjemahan (Solid & Fokus Tinggi) */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">Teks Terjemahan</h2>
              <div className="flex items-center gap-2">
                {isSpeechSupported() && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <input
                      type="checkbox"
                      checked={autoSpeak}
                      onChange={(e) => setAutoSpeak(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    Auto Suara
                  </label>
                )}
                <button
                  type="button"
                  onClick={() => setTranslatedText((prev) => `${prev} `)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  + Spasi
                </button>
                <span className="text-xs font-medium text-slate-500">
                  {translatedText.length} karakter
                </span>
              </div>
            </div>

            <div className="mt-3 flex min-h-[100px] items-center rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 text-2xl font-extrabold tracking-wide text-slate-900 sm:text-3xl">
              {translatedText || (
                <span className="text-sm font-normal tracking-normal text-slate-500">
                  Peragakan isyarat di depan kamera untuk menyusun teks...
                </span>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
              <button
                type="button"
                onClick={handleToggleSpeak}
                disabled={!translatedText.trim() || !isSpeechSupported()}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-2.5 text-xs font-bold transition disabled:opacity-45 ${
                  isSpeaking
                    ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                    : 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                }`}
              >
                {isSpeaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                {isSpeaking ? 'Hentikan' : 'Suarakan'}
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                disabled={!translatedText}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-45"
              >
                <Delete className="h-3.5 w-3.5" />
                Hapus
              </button>
              <button
                type="button"
                onClick={handleReset}
                disabled={!translatedText}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-45"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
              <button
                type="button"
                onClick={handleSaveToHistory}
                disabled={!translatedText.trim()}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-2.5 text-xs font-bold text-teal-800 hover:bg-teal-100 disabled:opacity-45"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                Simpan
              </button>
              <button
                type="button"
                onClick={handleCopy}
                disabled={!translatedText}
                className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-full bg-teal-700 px-3 py-2.5 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-45 sm:col-span-1"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Tersalin' : 'Salin Teks'}
              </button>
            </div>
          </div>

          {/* Kartu 3: Riwayat Terbaru */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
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
      <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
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
                className={`flex flex-col rounded-xl border p-3 transition ${
                  isDetected
                    ? 'border-teal-600 bg-teal-50 ring-2 ring-teal-500/30'
                    : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/80'
                }`}
              >
                {g.img && (
                  <div className="mb-2.5 flex h-24 w-full items-center justify-center rounded-lg border border-slate-200/80 bg-white p-1.5">
                    <img
                      src={g.img}
                      alt={`Isyarat SIBI Huruf ${g.label}`}
                      loading="lazy"
                      className="h-full w-auto object-contain"
                    />
                  </div>
                )}
                <div className="flex items-start gap-2.5">
                  <span
                    className={`flex h-7 min-w-[28px] shrink-0 items-center justify-center rounded-lg px-1.5 text-xs font-extrabold ${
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
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

