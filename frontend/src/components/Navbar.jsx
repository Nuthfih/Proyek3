import React, { useState } from 'react';
import { Menu, X, Camera } from 'lucide-react';

export default function Navbar({ activePage, onNavigate, backendReady }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { id: 'home', label: 'Beranda' },
    { id: 'translator', label: 'Penerjemah' },
    { id: 'learn', label: 'Belajar' },
    { id: 'history', label: 'Riwayat' },
    { id: 'about', label: 'Tentang' },
  ];

  const handleSelect = (id) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header className="sticky top-4 z-30 px-4 sm:px-6">
      <div className="mx-auto flex max-w-5xl items-center justify-between rounded-full border border-slate-200/90 bg-white/90 px-3 py-2 shadow-[0_8px_30px_rgb(0,0,0,0.06)] backdrop-blur-md">
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex items-center gap-2.5 pl-2 text-left"
        >
          <img
            src="/images/logo.png"
            alt="Logo IsyaratKu"
            className="h-8 w-8 object-contain"
          />
          <span className="text-base font-extrabold tracking-tight text-slate-900">
            IsyaratKu
          </span>
        </button>

        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const isActive =
              activePage === item.id ||
              (item.id === 'translator' && activePage === 'permission');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <span
            className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold lg:inline-flex ${
              backendReady
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
            title={backendReady ? 'Server backend aktif' : 'Server backend belum terhubung'}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                backendReady ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            {backendReady ? 'Siap' : 'Offline'}
          </span>

          <button
            type="button"
            onClick={() => handleSelect('translator')}
            className="hidden items-center gap-1.5 rounded-full bg-teal-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-teal-800 sm:inline-flex"
          >
            <Camera className="h-3.5 w-3.5" />
            Buka Kamera
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 md:hidden"
            aria-label="Menu navigasi"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="animate-pop-in mx-auto mt-2 max-w-5xl rounded-3xl border border-slate-200 bg-white p-4 shadow-lg md:hidden">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive =
                activePage === item.id ||
                (item.id === 'translator' && activePage === 'permission');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`rounded-full px-4 py-2.5 text-left text-sm font-semibold transition ${
                    isActive
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                backendReady
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  backendReady ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {backendReady ? 'Server Siap' : 'Server Offline'}
            </span>
            <button
              type="button"
              onClick={() => handleSelect('translator')}
              className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-4 py-2 text-xs font-bold text-white"
            >
              <Camera className="h-3.5 w-3.5" />
              Buka Kamera
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
