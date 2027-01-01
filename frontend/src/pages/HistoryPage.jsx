import React, { useState } from 'react';
import { Trash2, Copy, Search, ArrowRight, Volume2 } from 'lucide-react';
import {
  getTranslationHistory,
  deleteHistoryItem,
  clearAllHistory,
} from '../services/storage';
import { isSpeechSupported, speakText } from '../services/speech';
import IsyaratKuMascot from '../components/IsyaratKuMascot';

export default function HistoryPage({ onStartTranslate }) {
  const [items, setItems] = useState(() => getTranslationHistory());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('Semua'); // 'Semua' | 'Abjad' | 'Kata Dasar'
  const [copiedId, setCopiedId] = useState(null);

  const handleCopyItem = async (item) => {
    try {
      await navigator.clipboard.writeText(item.text);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1500);
    } catch {
      // Abaikan jika izin clipboard ditolak browser
    }
  };

  const filteredItems = items.filter((item) => {
    const matchMode = filterMode === 'Semua' || item.mode === filterMode;
    const matchSearch = item.text.toLowerCase().includes(searchQuery.toLowerCase());
    return matchMode && matchSearch;
  });

  const handleDeleteOne = (id) => {
    setItems(deleteHistoryItem(id));
  };

  const handleClearAll = () => {
    setItems(clearAllHistory());
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {/* Header Riwayat (Gambar 3.7 & 3.8) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Riwayat Terjemahan</h1>
          <p className="mt-1 text-xs text-slate-500">
            Riwayat disimpan di peramban ini (Web LocalStorage) dan tidak dikirim ke server
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={handleClearAll}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Hapus Semua
          </button>
        )}
      </div>

      {/* Bar Pencarian & Filter */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari teks..."
            className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-xs text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-full bg-slate-100 p-1">
          {['Semua', 'Abjad', 'Kata Dasar'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setFilterMode(m)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                filterMode === m
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Kondisi Kosong (Gambar 3.8) vs Daftar Riwayat (Gambar 3.7) */}
      {filteredItems.length === 0 ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
          <div className="mb-3">
            <IsyaratKuMascot className="h-24 w-24" variant="wave" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900">Belum ada riwayat terjemahan</h2>
          <p className="mt-1 max-w-sm text-xs text-slate-600">
            Hasil terjemahan Anda akan muncul di sini setelah Anda menyimpannya pada halaman
            Penerjemah.
          </p>
          <button
            type="button"
            onClick={onStartTranslate}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-teal-700 px-6 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800"
          >
            Mulai Menerjemahkan
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white px-6 py-4 shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <span className="rounded bg-teal-50 px-2 py-0.5 font-semibold text-teal-800">
                    {item.mode}
                  </span>
                  <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                    • {item.confidence}%
                  </span>
                  <span>
                    {new Date(item.createdAt).toLocaleString('id-ID', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                  <span>• {item.charCount} karakter</span>
                </div>
                <div className="mt-1.5 text-base font-bold text-slate-900">{item.text}</div>
              </div>

              <div className="flex items-center gap-2">
                {isSpeechSupported() && (
                  <button
                    type="button"
                    onClick={() => speakText(item.text)}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-800 hover:bg-indigo-100"
                    title="Bacakan dengan suara"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Suara
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleCopyItem(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedId === item.id ? 'Tersalin' : 'Salin'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteOne(item.id)}
                  className="inline-flex items-center rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  title="Hapus"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

