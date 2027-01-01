import React, { useMemo, useState } from 'react';
import {
  Search,
  PlayCircle,
  Camera,
  X,
  CheckCircle2,
  Clock,
  Volume2,
} from 'lucide-react';
import { isSpeechSupported, speakText } from '../services/speech';
import IsyaratKuMascot from '../components/IsyaratKuMascot';

/**
 * Daftar gestur SIBI untuk fitur Belajar / Kamus Video Peragaan.
 * Untuk menambahkan video nyata nanti, cukup letakkan file .mp4 di folder
 * `frontend/public/videos/words/` atau `frontend/public/videos/letters/`
 * sesuai `videoPath` masing-masing item.
 */
const SIBI_DICTIONARY = [
  // Kata Dasar
  {
    id: 'word-halo',
    label: 'HALO',
    category: 'Kata Dasar',
    videoPath: '/videos/words/halo.mp4',
    steps: [
      'Buka kelima jari tangan dengan telapak menghadap ke depan.',
      'Gerakkan tangan melambai perlahan ke kiri dan ke kanan.',
    ],
  },
  {
    id: 'word-saya',
    label: 'SAYA',
    category: 'Kata Dasar',
    videoPath: '/videos/words/saya.mp4',
    steps: [
      'Luruskan jari telunjuk sementara jari lain mengepal.',
      'Arahkan ujung telunjuk menunjuk ke dada sendiri.',
    ],
  },
  {
    id: 'word-makan',
    label: 'MAKAN',
    category: 'Kata Dasar',
    videoPath: '/videos/words/makan.mp4',
    steps: [
      'Kuncupkan ujung kelima jari hingga saling bertemu.',
      'Gerakkan tangan mendekat ke arah mulut sebanyak 1–2 kali.',
    ],
  },
  {
    id: 'word-minum',
    label: 'MINUM',
    category: 'Kata Dasar',
    videoPath: '/videos/words/minum.mp4',
    steps: [
      'Lengkungkan tangan membentuk huruf C seperti memegang gelas.',
      'Gerakkan tangan ke arah mulut seolah sedang minum.',
    ],
  },
  {
    id: 'word-tolong',
    label: 'TOLONG',
    category: 'Kata Dasar',
    videoPath: '/videos/words/tolong.mp4',
    steps: [
      'Kepalkan tangan dengan ibu jari tegak mengarah ke atas.',
      'Angkat tangan perlahan dari bawah ke atas.',
    ],
  },
  {
    id: 'word-terima-kasih',
    label: 'TERIMA KASIH',
    category: 'Kata Dasar',
    videoPath: '/videos/words/terima-kasih.mp4',
    steps: [
      'Buka telapak tangan rapat dan posisikan dekat dagu/mulut.',
      'Gerakkan telapak tangan maju ke depan mengarah ke lawan bicara.',
    ],
  },
  {
    id: 'word-sama-sama',
    label: 'SAMA-SAMA',
    category: 'Kata Dasar',
    videoPath: '/videos/words/sama-sama.mp4',
    steps: [
      'Rentangkan ibu jari dan jari kelingking (bentuk huruf Y), tiga jari tengah ditekuk.',
      'Gerakkan tangan maju-mundur secara bergantian.',
    ],
  },
  {
    id: 'word-selamat-pagi',
    label: 'SELAMAT PAGI',
    category: 'Kata Dasar',
    videoPath: '/videos/words/selamat-pagi.mp4',
    steps: [
      'Buka telapak tangan di sisi bawah depan dada.',
      'Angkat perlahan ke atas dengan gerakan menyapa.',
    ],
  },
  // Abjad A-Z
  ...[
    ['A', 'Kepalan tangan dengan ibu jari menempel tegak di sisi telunjuk'],
    ['B', 'Keempat jari lurus rapat ke atas, ibu jari ditekuk di depan telapak'],
    ['C', 'Kelima jari melengkung membentuk setengah lingkaran huruf C'],
    ['D', 'Telunjuk lurus ke atas, jari tengah-manis-kelingking menyentuh ibu jari'],
    ['E', 'Kelima jari ditekuk merapat ke arah telapak tangan'],
    ['F', 'Ujung telunjuk dan ibu jari bertemu, tiga jari lainnya lurus ke atas'],
    ['G', 'Telunjuk dan ibu jari lurus mengarah ke samping'],
    ['H', 'Telunjuk dan jari tengah lurus rapat mengarah ke samping'],
    ['I', 'Jari kelingking lurus ke atas, keempat jari lainnya mengepal'],
    ['J', 'Jari kelingking lurus lalu digerakkan mengayun membentuk huruf J'],
    ['K', 'Telunjuk dan jari tengah terbuka ke atas, ibu jari di antara keduanya'],
    ['L', 'Telunjuk lurus ke atas dan ibu jari terentang ke samping (sudut 90°)'],
    ['M', 'Ibu jari diselipkan di bawah tiga jari (telunjuk, tengah, manis)'],
    ['N', 'Ibu jari diselipkan di bawah dua jari (telunjuk dan tengah)'],
    ['O', 'Seluruh ujung jari bertemu ujung ibu jari membentuk bulatan O'],
    ['P', 'Posisi seperti huruf K namun diarahkan condong ke bawah'],
    ['Q', 'Telunjuk dan ibu jari mengarah ke bawah'],
    ['R', 'Jari telunjuk dan jari tengah lurus ke atas saling menyilang'],
    ['S', 'Kepalan tangan rapat dengan ibu jari menyilang di depan jari-jari'],
    ['T', 'Ibu jari diselipkan di antara jari telunjuk dan jari tengah'],
    ['U', 'Jari telunjuk dan jari tengah lurus rapat ke atas'],
    ['V', 'Jari telunjuk dan jari tengah lurus terbuka membentuk huruf V'],
    ['W', 'Tiga jari (telunjuk, tengah, manis) lurus terbuka membentuk huruf W'],
    ['X', 'Jari telunjuk ditekuk membentuk kait, jari lainnya mengepal'],
    ['Y', 'Ibu jari dan kelingking terentang keluar, tiga jari tengah ditekuk'],
    ['Z', 'Jari telunjuk lurus menggambar pola zig-zag huruf Z di udara'],
  ].map(([letter, desc]) => ({
    id: `letter-${letter.toLowerCase()}`,
    label: letter,
    category: 'Abjad',
    videoPath: `/videos/letters/${letter.toLowerCase()}.mp4`,
    steps: [desc],
  })),
];

const QUICK_WORDS = ['MAKAN', 'MINUM', 'HALO', 'TERIMA KASIH', 'TOLONG'];

export default function LearnPage({ onStartTranslate }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedItem, setSelectedItem] = useState(
    () => SIBI_DICTIONARY.find((d) => d.label === 'MAKAN') || SIBI_DICTIONARY[0]
  );
  const [videoErrorMap, setVideoErrorMap] = useState({});
  const [playbackRate, setPlaybackRate] = useState(1);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SIBI_DICTIONARY.filter((item) => {
      const matchCat =
        selectedCategory === 'Semua' || item.category === selectedCategory;
      const matchText =
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.steps.some((s) => s.toLowerCase().includes(q));
      return matchCat && matchText;
    });
  }, [searchQuery, selectedCategory]);

  const handleSelectItem = (item) => {
    setSelectedItem(item);
  };

  const handleQuickSearch = (word) => {
    setSearchQuery(word);
    setSelectedCategory('Semua');
    const found = SIBI_DICTIONARY.find((d) => d.label === word);
    if (found) setSelectedItem(found);
  };

  const isPlaceholder = Boolean(videoErrorMap[selectedItem.id]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      {/* Header & Pencarian */}
      <div className="animate-fade-up rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <IsyaratKuMascot className="hidden h-20 w-20 shrink-0 sm:block" variant="belajar" />
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Kamus &amp; Video Peragaan SIBI
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
                Ketik kata atau huruf yang ingin kamu sampaikan ke teman tuli, lalu pelajari video
                peragaan dan langkah gerakannya.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartTranslate}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-teal-700 px-6 py-3 text-xs font-bold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-teal-800 hover:shadow-lg active:scale-[0.98] sm:w-auto"
          >
            <Camera className="h-4 w-4" />
            Coba Praktik di Penerjemah
          </button>
        </div>

        {/* Kolom Pencarian + Filter Kategori */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:flex-1">
            <Search className="pointer-events-none absolute left-4 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                const exact = SIBI_DICTIONARY.find(
                  (d) => d.label.toLowerCase() === val.trim().toLowerCase()
                );
                if (exact) setSelectedItem(exact);
              }}
              placeholder="Ketik kata atau huruf (contoh: makan, minum, halo, A)..."
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-11 pr-10 text-sm text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                title="Bersihkan pencarian"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 rounded-full bg-slate-100 p-1 sm:inline-flex">
            {['Semua', 'Kata Dasar', 'Abjad'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  selectedCategory === cat
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Tombol Cepat Kata Populer */}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-slate-500">Populer:</span>
          {QUICK_WORDS.map((word) => (
            <button
              key={word}
              type="button"
              onClick={() => handleQuickSearch(word)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                selectedItem.label === word
                  ? 'border-teal-600 bg-teal-50 text-teal-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {word}
            </button>
          ))}
        </div>
      </div>

      {/* Konten Utama: Video Peragaan (Kiri) + Daftar Kata (Kanan) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Kolom Kiri: Pemutar Video Peragaan */}
        <div className="animate-fade-up stagger-1 min-w-0 space-y-4 lg:col-span-7">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-11 min-w-[44px] items-center justify-center rounded-2xl bg-teal-700 px-3 text-base font-extrabold text-white shadow-sm">
                  {selectedItem.label.length <= 2
                    ? selectedItem.label
                    : selectedItem.label.slice(0, 1)}
                </span>
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                    {selectedItem.category === 'Abjad'
                      ? `Huruf ${selectedItem.label}`
                      : selectedItem.label}
                  </h2>
                  <span className="text-xs text-slate-500">
                    Kategori: {selectedItem.category} SIBI
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isSpeechSupported() && (
                  <button
                    type="button"
                    onClick={() => speakText(selectedItem.label)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-[11px] font-bold text-indigo-800 transition hover:bg-indigo-100"
                    title="Dengar pengucapan"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Dengar Suara
                  </button>
                )}
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[11px] font-bold ${
                  isPlaceholder
                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                {isPlaceholder ? (
                  <>
                    <Clock className="h-3 w-3" />
                    {selectedItem.category === 'Abjad' ? 'Panduan Gambar' : 'Segera Hadir'}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3 w-3" />
                    Video Siap Diputar
                  </>
                )}
              </span>
              </div>
            </div>

            {/* Area Pemutar Video */}
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 aspect-video">
              {!isPlaceholder ? (
                <video
                  key={selectedItem.id}
                  src={selectedItem.videoPath}
                  controls
                  loop
                  playsInline
                  ref={(el) => {
                    if (el) el.playbackRate = playbackRate;
                  }}
                  onError={() =>
                    setVideoErrorMap((prev) => ({ ...prev, [selectedItem.id]: true }))
                  }
                  className="h-full w-full object-contain"
                />
              ) : selectedItem.category === 'Abjad' ? (
                <div className="flex h-full w-full flex-col items-center justify-center bg-slate-50 p-6 text-center">
                  <img
                    src={`/images/letters/${selectedItem.label}.webp`}
                    alt={`Isyarat SIBI Huruf ${selectedItem.label}`}
                    className="h-44 w-auto object-contain sm:h-52"
                  />
                  <span className="mt-3 text-xs font-semibold text-slate-600">
                    Ilustrasi posisi tangan huruf {selectedItem.label} (SIBI)
                  </span>
                </div>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-white">
                  <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-600/20 text-teal-300 ring-1 ring-teal-400/30">
                    <PlayCircle className="h-9 w-9" />
                  </div>
                  <div className="text-base font-bold text-white">
                    Peragaan Isyarat &ldquo;{selectedItem.label}&rdquo;
                  </div>
                  <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-300">
                    Video peragaan untuk kata ini sedang disiapkan. Sementara itu, ikuti panduan
                    langkah gerakan di bawah ini untuk mempraktikkannya.
                  </p>
                </div>
              )}
            </div>

            {/* Kontrol Kecepatan Video */}
            {!isPlaceholder && (
              <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                <span>Kecepatan putar video:</span>
                <div className="inline-flex gap-1 rounded-full bg-slate-100 p-1">
                  {[0.5, 0.75, 1, 1.25].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => setPlaybackRate(rate)}
                      className={`rounded-full px-3 py-1 font-bold transition ${
                        playbackRate === rate
                          ? 'bg-teal-700 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {rate}x
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Panduan Langkah Gerakan */}
            <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-teal-800">
                Panduan Cara Memperagakan
              </div>
              <ol className="mt-2.5 space-y-2 text-sm text-slate-700">
                {selectedItem.steps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-700 text-[11px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Daftar Hasil Pencarian */}
        <div className="animate-fade-up stagger-2 min-w-0 lg:col-span-5">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold tracking-tight text-slate-800">
                Daftar Isyarat ({filteredItems.length})
              </h2>
              <span className="text-xs text-slate-500">Klik untuk melihat peragaan</span>
            </div>

            {filteredItems.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
                <IsyaratKuMascot className="mb-2 h-20 w-20" variant="wave" />
                <p className="text-sm font-bold text-slate-700">
                  Isyarat &ldquo;{searchQuery}&rdquo; tidak ditemukan
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Coba kata lain seperti &ldquo;makan&rdquo;, &ldquo;minum&rdquo;,
                  &ldquo;halo&rdquo;, atau huruf A–Z.
                </p>
              </div>
            ) : (
              <div className="max-h-[470px] space-y-2 overflow-y-auto pr-1">
                {filteredItems.map((item) => {
                  const isActive = selectedItem.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectItem(item)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all duration-150 ${
                        isActive
                          ? 'border-teal-600 bg-teal-50 ring-1 ring-teal-500/30'
                          : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:bg-slate-50 hover:shadow-sm'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {item.category === 'Abjad' ? `Huruf ${item.label}` : item.label}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            {item.category}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {item.steps[0]}
                        </p>
                      </div>
                      <PlayCircle
                        className={`h-5 w-5 shrink-0 ${
                          isActive ? 'text-teal-700' : 'text-slate-400'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
