const API_BASE = import.meta.env.VITE_API_URL || '';

export function getPredictWebSocketUrl() {
  if (import.meta.env.VITE_WS_URL) {
    return import.meta.env.VITE_WS_URL;
  }
  if (API_BASE) {
    return API_BASE.replace(/^http/, 'ws').replace(/\/$/, '') + '/ws/predict';
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws/predict`;
}

export async function checkServerHealth() {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) throw new Error('Server tidak merespons');
  return res.json();
}

export async function predictLetter({ imageBase64, modelType = 'ffnn', threshold = 0.75 }) {
  const res = await fetch(`${API_BASE}/api/predict/letter`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      image_base64: imageBase64,
      model_type: modelType,
      threshold,
    }),
  });
  if (!res.ok) throw new Error('Gagal memproses prediksi abjad');
  return res.json();
}

export async function predictWord({ imageBase64 = null, sequenceFeatures = null, threshold = 0.75 }) {
  const res = await fetch(`${API_BASE}/api/predict/word`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      image_base64: imageBase64,
      sequence_features: sequenceFeatures,
      threshold,
    }),
  });
  if (!res.ok) throw new Error('Gagal memproses prediksi kata dasar');
  return res.json();
}
