import React, { useState } from 'react';
import { Camera, Sun, Maximize2, Grid, Lock, AlertCircle } from 'lucide-react';
import IsyaratKuMascot from '../components/IsyaratKuMascot';

export default function CameraPermission({ onGranted }) {
  const [errorMessage, setErrorMessage] = useState('');
  const [requesting, setRequesting] = useState(false);

  const handleRequestPermission = async () => {
    setErrorMessage('');
    setRequesting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
      });
      stream.getTracks().forEach((t) => t.stop());
      onGranted();
    } catch {
      setErrorMessage(
        'Izin akses kamera ditolak atau kamera tidak ditemukan. Silakan aktifkan izin kamera pada pengaturan peramban Anda untuk melanjutkan.'
      );
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
      <div className="animate-fade-up w-full rounded-[2rem] border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-10">
        <div className="mx-auto mb-3 flex justify-center">
          <IsyaratKuMascot className="h-28 w-28" variant="kamera" />
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Izinkan Akses Kamera
        </h1>
        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-slate-600">
          Kamera digunakan hanya untuk mendeteksi gestur tangan Anda secara langsung. Video tidak
          disimpan.
        </p>

        {errorMessage && (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-left text-xs font-medium text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        <button
          type="button"
          disabled={requesting}
          onClick={handleRequestPermission}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-teal-700 px-8 py-4 text-sm font-bold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-teal-800 hover:shadow-lg active:scale-[0.98] disabled:opacity-60 sm:w-auto"
        >
          <Camera className="h-4 w-4" />
          {requesting ? 'Meminta Izin Kamera...' : 'Izinkan Kamera & Mulai'}
        </button>

        <div className="mt-8 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3">
          <div className="animate-fade-up stagger-1 flex flex-col items-center rounded-2xl border border-slate-100 bg-slate-50 p-4 text-center transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-sm">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <Sun className="h-4 w-4" />
            </div>
            <div className="text-xs font-bold text-slate-800">Pencahayaan cukup</div>
            <div className="mt-0.5 text-xs text-slate-600">Hindari cahaya dari belakang</div>
          </div>

          <div className="animate-fade-up stagger-2 flex flex-col items-center rounded-2xl border border-slate-100 bg-slate-50 p-4 text-center transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-sm">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 text-teal-700">
              <Maximize2 className="h-4 w-4" />
            </div>
            <div className="text-xs font-bold text-slate-800">Jarak sekitar 30 cm</div>
            <div className="mt-0.5 text-xs text-slate-600">Pastikan seluruh jari terlihat</div>
          </div>

          <div className="animate-fade-up stagger-3 flex flex-col items-center rounded-2xl border border-slate-100 bg-slate-50 p-4 text-center transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-sm">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <Grid className="h-4 w-4" />
            </div>
            <div className="text-xs font-bold text-slate-800">Latar belakang polos</div>
            <div className="mt-0.5 text-xs text-slate-600">Memudahkan deteksi tangan</div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-1.5 text-xs font-medium text-slate-600">
          <Lock className="h-3.5 w-3.5 text-teal-700" />
          <span>Video diproses langsung dan tidak disimpan</span>
        </div>
      </div>
    </div>
  );
}
