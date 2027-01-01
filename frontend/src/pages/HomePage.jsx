import React from 'react';
import {
  Camera,
  BookOpen,
  Volume2,
  ShieldCheck,
  Search,
  ArrowRight,
  Lock,
} from 'lucide-react';
import IsyaratKuMascot from '../components/IsyaratKuMascot';
import Reveal from '../components/Reveal';

const LETTER_CARDS = [
  { letter: 'S', img: '/images/letters/S.webp' },
  { letter: 'I', img: '/images/letters/I.webp' },
  { letter: 'B', img: '/images/letters/B.webp' },
  { letter: 'I', img: '/images/letters/I.webp' },
];

const WORD_PILLS = ['HALO', 'SAYA', 'MAKAN', 'MINUM', 'TOLONG', 'TERIMA KASIH'];

export default function HomePage({ onStartTranslate, onOpenLearn }) {
  return (
    <div className="space-y-16 pb-16 sm:space-y-24 sm:pb-24">
      {/* ================= 1. CENTERED PHANTOM-STYLE HERO ================= */}
      <section className="mx-auto max-w-5xl px-4 pt-8 text-center sm:px-6 sm:pt-12 lg:pt-16">
        <div className="animate-fade-up mx-auto mb-4 flex items-center justify-center">
          <IsyaratKuMascot className="h-28 w-28 sm:h-32 sm:w-32" variant="menyapa" />
        </div>

        <h1 className="animate-fade-up mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl lg:text-[4.25rem] lg:leading-[1.05]">
          Bahasa isyarat jadi teks &amp; suara dalam sekejap.
        </h1>

        <p className="animate-fade-up mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-xl">
          IsyaratKu membantu komunikasi dua arah antara teman tuli dan teman dengar cukup dengan
          kamera web standar.
        </p>

        <div className="animate-fade-up mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onStartTranslate}
            className="inline-flex items-center gap-2.5 rounded-full bg-teal-700 px-8 py-4 text-sm font-bold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-teal-800 hover:shadow-lg active:scale-[0.98]"
          >
            <Camera className="h-4 w-4" />
            Mulai Menerjemahkan
          </button>
          <button
            type="button"
            onClick={onOpenLearn}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-7 py-4 text-sm font-bold text-slate-800 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-100 active:scale-[0.98]"
          >
            <BookOpen className="h-4 w-4 text-teal-700" />
            Buka Kamus Isyarat
          </button>
        </div>

        {/* Centerpiece Showcase Frame (ala Phantom app window) */}
        <div className="animate-fade-up mx-auto mt-12 max-w-4xl rounded-[2.25rem] border border-slate-200 bg-white p-3 shadow-xl transition-transform duration-300 hover:-translate-y-1 sm:p-5">
          <div className="grid items-center gap-4 rounded-[1.75rem] bg-slate-950 p-5 text-left text-white sm:grid-cols-12 sm:p-7">
            <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-800 bg-slate-900/90 p-5 sm:col-span-6">
              <div className="mb-3 flex w-full items-center justify-between text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 font-semibold text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  21 Landmark Aktif
                </span>
                <span className="font-mono text-slate-400">Real-Time</span>
              </div>
              <div className="flex h-40 w-full items-center justify-center rounded-2xl border border-dashed border-emerald-400/50 bg-slate-950/70 p-3">
                {/* Ilustrasi 21 Landmark Tangan MediaPipe Asli */}
                <svg viewBox="0 0 200 180" className="h-36 w-40" aria-label="Visualisasi 21 Landmark Tangan">
                  {/* Garis koneksi 21 titik sendi */}
                  <g stroke="#34D399" strokeWidth="2.5" strokeLinecap="round">
                    {/* Ibu jari: 0-1-2-3-4 */}
                    <line x1="100" y1="154" x2="72" y2="138" />
                    <line x1="72" y1="138" x2="52" y2="114" />
                    <line x1="52" y1="114" x2="38" y2="94" />
                    <line x1="38" y1="94" x2="28" y2="76" />
                    {/* Telunjuk: 0-5-6-7-8 */}
                    <line x1="100" y1="154" x2="76" y2="100" />
                    <line x1="76" y1="100" x2="68" y2="70" />
                    <line x1="68" y1="70" x2="63" y2="48" />
                    <line x1="63" y1="48" x2="59" y2="28" />
                    {/* Tengah: 5-9-10-11-12 */}
                    <line x1="76" y1="100" x2="96" y2="94" />
                    <line x1="96" y1="94" x2="96" y2="62" />
                    <line x1="96" y1="62" x2="96" y2="38" />
                    <line x1="96" y1="38" x2="96" y2="18" />
                    {/* Manis: 9-13-14-15-16 */}
                    <line x1="96" y1="94" x2="116" y2="98" />
                    <line x1="116" y1="98" x2="120" y2="68" />
                    <line x1="120" y1="68" x2="123" y2="46" />
                    <line x1="123" y1="46" x2="126" y2="28" />
                    {/* Kelingking: 13-17-18-19-20 & 0-17 */}
                    <line x1="116" y1="98" x2="134" y2="108" />
                    <line x1="134" y1="108" x2="144" y2="84" />
                    <line x1="144" y1="84" x2="152" y2="66" />
                    <line x1="152" y1="66" x2="158" y2="50" />
                    <line x1="100" y1="154" x2="134" y2="108" />
                  </g>
                  {/* 21 Titik Sendi */}
                  {[
                    [100, 154], // 0 Wrist
                    [72, 138], [52, 114], [38, 94], [28, 76], // 1-4 Thumb
                    [76, 100], [68, 70], [63, 48], [59, 28],  // 5-8 Index
                    [96, 94], [96, 62], [96, 38], [96, 18],   // 9-12 Middle
                    [116, 98], [120, 68], [123, 46], [126, 28], // 13-16 Ring
                    [134, 108], [144, 84], [152, 66], [158, 50], // 17-20 Pinky
                  ].map(([cx, cy], idx) => (
                    <circle
                      key={idx}
                      cx={cx}
                      cy={cy}
                      r={idx === 0 ? 5.5 : 3.8}
                      fill={idx === 0 ? '#F59E0B' : '#FFFFFF'}
                      stroke="#0F766E"
                      strokeWidth="1.5"
                    />
                  ))}
                </svg>
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-4 sm:col-span-6 sm:pl-2">
              <div>
                <span className="rounded-full bg-teal-700/30 px-3 py-1 text-xs font-semibold text-teal-300">
                  Hasil Terdeteksi
                </span>
                <div className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  HALO SAYA
                </div>
                <p className="mt-1.5 text-sm text-slate-300">
                  Tahan gestur sebentar untuk mengunci huruf atau kata menjadi kalimat utuh.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-900">
                  <Volume2 className="h-3.5 w-3.5 text-teal-700" />
                  Suarakan Teks
                </span>
                <span className="rounded-full border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200">
                  Simpan ke Riwayat
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 2. BENTO SHOWCASE (ala Phantom Tools / Spend & Save) ================= */}
      <Reveal>
        <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Satu aplikasi untuk terjemah dan belajar.
          </h2>
          <p className="mt-3 text-base text-slate-600 sm:text-lg">
            Semua yang dibutuhkan untuk komunikasi dua arah dalam tampilan yang ringan dan ramah.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-12">
          {/* Bento 1: Abjad SIBI (span 7) */}
          <div className="flex min-w-0 flex-col justify-between rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md sm:p-8 lg:col-span-7">
            <div>
              <span className="inline-block rounded-full bg-teal-50 px-3.5 py-1 text-xs font-bold text-teal-800">
                Mode Abjad A–Z
              </span>
              <h3 className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl">
                Kenali 26 huruf SIBI secara instan
              </h3>
              <p className="mt-2 max-w-md text-sm text-slate-600">
                Didukung model Random Forest dan FFNN yang terlatih pada 63 koordinat landmark
                tangan ternormalisasi.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 rounded-3xl bg-slate-50 p-3.5 sm:grid-cols-4 sm:p-4">
              {LETTER_CARDS.map((item, idx) => (
                <div
                  key={`${item.letter}-${idx}`}
                  className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-teal-300"
                >
                  <img
                    src={item.img}
                    alt={`Huruf ${item.letter}`}
                    className="h-16 w-full object-contain sm:h-20"
                  />
                  <span className="mt-2 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-extrabold text-teal-800">
                    {item.letter}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Bento 2: Kata Dasar (span 5) */}
          <div className="flex flex-col justify-between rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md sm:p-8 lg:col-span-5">
            <div>
              <span className="inline-block rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-700">
                Mode Kata Dasar
              </span>
              <h3 className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl">
                Gestur dinamis sehari-hari
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Mengenali gerakan kata dasar SIBI berurutan tanpa perlu mengeja huruf satu per satu.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-2 rounded-3xl bg-slate-50 p-5">
              {WORD_PILLS.map((word) => (
                <span
                  key={word}
                  className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                >
                  {word}
                </span>
              ))}
            </div>
          </div>

          {/* Bento 3: Suara TTS (span 5) */}
          <div className="flex flex-col justify-between rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md sm:p-8 lg:col-span-5">
            <div>
              <span className="inline-block rounded-full bg-amber-50 px-3.5 py-1 text-xs font-bold text-amber-800">
                Suara Otomatis
              </span>
              <h3 className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl">
                Bacakan hasil dengan suara
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Aktifkan mode suara Bahasa Indonesia agar lawan bicara langsung mendengar hasil
                terjemahan.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-slate-50 p-4 sm:p-5">
              <div className="flex items-center gap-1.5">
                {[18, 30, 44, 26, 38, 20, 34].map((h, i) => (
                  <span
                    key={i}
                    className={`animate-wave-bar w-2 rounded-full ${
                      i >= 5 ? 'bg-amber-400' : 'bg-teal-600'
                    }`}
                    style={{ height: `${h}px`, animationDelay: `${i * 0.14}s` }}
                  />
                ))}
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-sm">
                <Volume2 className="h-3.5 w-3.5" />
                Suarakan
              </span>
            </div>
          </div>

          {/* Bento 4: Kamus Belajar (span 7) */}
          <div className="flex min-w-0 flex-col justify-between rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md sm:p-8 lg:col-span-7">
            <div>
              <span className="inline-block rounded-full bg-teal-50 px-3.5 py-1 text-xs font-bold text-teal-800">
                Belajar Dua Arah
              </span>
              <h3 className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl">
                Teman dengar bisa belajar membalas isyarat
              </h3>
              <p className="mt-2 max-w-lg text-sm text-slate-600">
                Ketik kata di kolom pencarian kamus untuk melihat peragaan dan langkah posisi jari,
                lalu praktikkan langsung di depan kamera.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-slate-50 p-4 sm:p-5">
              <div className="flex min-w-[200px] flex-1 items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 sm:text-sm">
                <Search className="h-4 w-4 shrink-0 text-teal-700" />
                <span className="truncate">Cari kata: &ldquo;makan&rdquo;, &ldquo;tolong&rdquo;, &ldquo;halo&rdquo;...</span>
              </div>
              <button
                type="button"
                onClick={onOpenLearn}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-slate-900 px-5 py-3 text-xs font-bold text-white transition hover:bg-slate-800 sm:w-auto"
              >
                Coba Kamus
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>
      </Reveal>

      {/* ================= 3. PRIVASI & KEAMANAN (ala Phantom Security) ================= */}
      <Reveal delay={80}>
        <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-8 rounded-[2.5rem] border border-slate-200 bg-white p-8 shadow-sm sm:p-12 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Privasi Terjaga
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Video Anda tetap milik Anda.
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Bingkai kamera hanya diproses seketika untuk membaca posisi tangan dan tidak pernah
              direkam atau disimpan di server. Riwayat teks tersimpan aman di peramban Anda sendiri.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {['Tanpa Simpan Video', 'Riwayat Lokal', 'Cukup Kamera Web'].map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-bold text-slate-700"
                >
                  <Lock className="h-3 w-3 text-teal-700" />
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="flex justify-center lg:col-span-5">
            <div className="flex flex-col items-center rounded-3xl bg-teal-50/70 p-8 text-center">
              <IsyaratKuMascot className="h-40 w-40" variant="mantap" />
              <span className="mt-2 rounded-full bg-white px-4 py-1 text-xs font-bold text-teal-800 shadow-sm">
                Aman &amp; Ramah Pengguna
              </span>
            </div>
          </div>
        </div>
      </section>
      </Reveal>

      {/* ================= 4. CTA PENUTUP BESAR (ala Phantom Download CTA) ================= */}
      <Reveal delay={100}>
        <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-center rounded-[2.5rem] bg-teal-700 px-6 py-14 text-center text-white shadow-lg sm:px-12">
          <h2 className="max-w-2xl text-3xl font-extrabold tracking-tight sm:text-5xl">
            Siap berkomunikasi lebih mudah hari ini?
          </h2>
          <p className="mt-3 max-w-xl text-sm text-teal-50 sm:text-base">
            Alat bantu komunikasi ini melengkapi interaksi sehari-hari dan tidak menggantikan peran
            juru bahasa isyarat profesional.
          </p>
          <button
            type="button"
            onClick={onStartTranslate}
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-8 py-4 text-sm font-bold text-teal-900 shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-teal-50 hover:shadow-lg active:scale-[0.98]"
          >
            <Camera className="h-4 w-4" />
            Mulai Menerjemahkan
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
      </Reveal>
    </div>
  );
}
