import React, { useState } from 'react';
import { Trash2, Copy, Search, ArrowRight, Volume2, Download } from 'lucide-react';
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

  const handleExportTxt = () => {
    if (filteredItems.length === 0) return;
    const lines = filteredItems.map((item) => {
      const time = new Date(item.createdAt).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
      return `[${time}] (${item.mode} • ${item.confidence}%) ${item.text}`;
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'riwayat-isyaratku.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      {/* Header + Pencarian & Filter Menyatu (Ala Phantom) */}
      <div className="animate-fade-up rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Riwayat Terjemahan
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Tersimpan aman di perangkat ini dan tidak dikirim ke server.
            </p>
          </div>

          {items.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportTxt}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5 text-teal-700" />
                Unduh .txt
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus Semua
              </button>
            </div>
          )}
        </div>

        {/* Bar Pencarian & Filter */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="relative w-full sm:flex-1">
            <Search className="pointer-events-none absolute left-4 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari hasil terjemahan..."
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-11 pr-4 text-sm text-slate-800 transition focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-full bg-slate-100 p-1 sm:flex sm:items-center">
            {['Semua', 'Abjad', 'Kata Dasar'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setFilterMode(m)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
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
      </div>

      {/* Kondisi Kosong vs Daftar Aktivitas Riwayat */}
      {filteredItems.length === 0 ? (
        <div className="animate-fade-up stagger-1 flex flex-col items-center justify-center rounded-[2rem] border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
          <div className="mb-3">
            <IsyaratKuMascot className="h-24 w-24" variant="semangat" />
          </div>
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
            {items.length === 0 ? 'Belum ada riwayat terjemahan' : 'Riwayat tidak ditemukan'}
          </h2>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-600">
            {items.length === 0
              ? 'Hasil terjemahan Anda akan muncul di sini setelah Anda menyimpannya pada halaman Penerjemah.'
              : 'Coba ubah kata kunci pencarian atau pilih filter mode lainnya.'}
          </p>
          {items.length === 0 ? (
            <button
              type="button"
              onClick={onStartTranslate}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-teal-700 px-7 py-3.5 text-xs font-bold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-teal-800 hover:shadow-lg active:scale-[0.98]"
            >
              Mulai Menerjemahkan
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilterMode('Semua');
              }}
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Reset Filter
            </button>
          )}
        </div>
      ) : (
        <div className="animate-fade-up stagger-1 overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Aktivitas Tersimpan ({filteredItems.length})
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center sm:gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-xs font-extrabold text-teal-800 sm:h-11 sm:w-11">
                    {item.mode === 'Abjad' ? 'A–Z' : 'Kata'}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="[overflow-wrap:anywhere] text-base font-extrabold tracking-tight text-slate-900 sm:truncate sm:text-lg">
                      {item.text}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span className="font-semibold text-teal-700">{item.mode}</span>
                      <span>•</span>
                      <span className="font-semibold text-emerald-700">{item.confidence}%</span>
                      <span>•</span>
                      <span>
                        {new Date(item.createdAt).toLocaleString('id-ID', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                      <span>• {item.charCount} huruf</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 sm:shrink-0">
                  {isSpeechSupported() && (
                    <button
                      type="button"
                      onClick={() => speakText(item.text)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-bold text-teal-800 transition hover:bg-teal-100"
                      title="Bacakan dengan suara"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Suara
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopyItem(item)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedId === item.id ? 'Tersalin' : 'Salin'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteOne(item.id)}
                    className="inline-flex items-center rounded-full border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    title="Hapus"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

