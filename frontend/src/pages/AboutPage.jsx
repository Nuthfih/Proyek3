import React from 'react';
import { AlertTriangle, Lock } from 'lucide-react';
import IsyaratKuMascot from '../components/IsyaratKuMascot';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      {/* Header Tentang IsyaratKu */}
      <div className="flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:flex-row sm:items-center">
        <div className="flex shrink-0 items-center gap-3">
          <img
            src="/images/logo.png"
            alt="Logo IsyaratKu"
            className="h-16 w-16 object-contain"
          />
          <IsyaratKuMascot className="h-20 w-20 sm:hidden" variant="ily" />
        </div>
        <div className="flex-1">
          <span className="inline-block rounded-full bg-teal-50 px-3.5 py-1 text-xs font-bold text-teal-800">
            Tentang Aplikasi
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Tentang IsyaratKu
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            IsyaratKu adalah alat bantu komunikasi berbasis web yang menerjemahkan gestur abjad dan
            kata dasar SIBI (Sistem Isyarat Bahasa Indonesia) menjadi teks dan suara secara{' '}
            <span className="font-semibold text-slate-800">real-time</span> menggunakan kamera web
            standar.
          </p>
        </div>
        <IsyaratKuMascot className="hidden h-24 w-24 shrink-0 sm:block" variant="ily" />
      </div>

      {/* Cara Menggunakan */}
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Cara Menggunakan</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            {
              no: '1',
              step: 'Langkah 01',
              text: 'Izinkan akses kamera web pada peramban Anda.',
            },
            {
              no: '2',
              step: 'Langkah 02',
              text: 'Posisikan tangan sekitar 30 cm dari kamera dengan pencahayaan cukup.',
            },
            {
              no: '3',
              step: 'Langkah 03',
              text: 'Peragakan isyarat dan baca atau dengarkan hasil terjemahan secara langsung.',
            },
          ].map((item) => (
            <div
              key={item.no}
              className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
            >
              <div className="mb-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                {item.no}
              </div>
              <p className="text-xs leading-relaxed text-slate-700">{item.text}</p>
              <div className="mt-3 text-xs font-bold text-slate-500">{item.step}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Teknologi */}
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Teknologi</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            'OpenCV',
            'Google MediaPipe Hands (21 Landmark 3D)',
            'Random Forest & FFNN (Abjad)',
            'LSTM (Kata Dasar)',
            'Python FastAPI',
            'React + Tailwind CSS',
          ].map((tech) => (
            <span
              key={tech}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <span className="h-2 w-2 rounded-full bg-teal-600" />
              {tech}
            </span>
          ))}
        </div>
      </div>

      {/* Keterbatasan */}
      <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-6">
        <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <span>Keterbatasan</span>
        </div>
        <ul className="mt-3 space-y-2 text-xs font-medium text-amber-900/90">
          <li>• Hanya mengenali abjad dan kata dasar SIBI tertentu yang telah dilatih.</li>
          <li>
            • Akurasi dapat menurun pada kondisi cahaya rendah atau jarak tangan terlalu jauh (&gt;
            60 cm).
          </li>
          <li>• Alat bantu komunikasi, bukan pengganti juru bahasa isyarat profesional.</li>
        </ul>
      </div>

      {/* Privasi */}
      <div className="flex items-center gap-4 rounded-3xl border border-teal-200 bg-teal-50/70 p-6">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-700 text-white">
          <Lock className="h-5 w-5" />
        </div>
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-teal-800">Privasi</div>
          <div className="text-sm font-semibold text-slate-800">
            Video diproses langsung secara real-time dan tidak disimpan di server.
          </div>
        </div>
      </div>
    </div>
  );
}
