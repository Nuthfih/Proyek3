/**
 * Utilitas Text-to-Speech (TTS) berbasis Web Speech API peramban.
 * Tidak memerlukan layanan eksternal dan mendukung pelafalan Bahasa Indonesia (id-ID).
 */

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakText(text, { rate = 1, onEnd, onError } = {}) {
  const clean = (text || '').trim();
  if (!clean || !isSpeechSupported()) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'id-ID';
    utterance.rate = rate;

    const voices = window.speechSynthesis.getVoices?.() || [];
    const idVoice = voices.find((v) => v.lang?.toLowerCase().startsWith('id'));
    if (idVoice) {
      utterance.voice = idVoice;
    }

    if (onEnd) utterance.onend = onEnd;
    if (onError) utterance.onerror = onError;

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Abaikan jika browser membatasi
  }
}
