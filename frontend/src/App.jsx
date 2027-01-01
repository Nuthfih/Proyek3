import React, { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import CameraPermission from './pages/CameraPermission';
import TranslatorPage from './pages/TranslatorPage';
import LearnPage from './pages/LearnPage';
import HistoryPage from './pages/HistoryPage';
import AboutPage from './pages/AboutPage';
import { checkServerHealth } from './services/api';

export default function App() {
  const [activePage, setActivePage] = useState('home'); // 'home' | 'permission' | 'translator' | 'history' | 'about'
  const [cameraPermitted, setCameraPermitted] = useState(false);
  const [backendReady, setBackendReady] = useState(false);

  useEffect(() => {
    let active = true;
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'camera' })
        .then((status) => {
          if (!active) return;
          if (status.state === 'granted') {
            setCameraPermitted(true);
          }
          status.onchange = () => {
            if (active) setCameraPermitted(status.state === 'granted');
          };
        })
        .catch(() => {
          // Abaikan jika peramban tidak mendukung query izin kamera
        });
    }
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const pollHealth = () => {
      checkServerHealth()
        .then(() => {
          if (active) setBackendReady(true);
        })
        .catch(() => {
          if (active) setBackendReady(false);
        });
    };
    pollHealth();
    const timer = setInterval(pollHealth, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleNavigate = (target) => {
    if (target === 'translator' && !cameraPermitted) {
      setActivePage('permission');
    } else {
      setActivePage(target);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-slate-100/75 text-slate-800">
      <Navbar
        activePage={activePage}
        onNavigate={handleNavigate}
        backendReady={backendReady}
      />

      <main className="flex-1">
        <div key={activePage} className="animate-page-enter">
          {activePage === 'home' && (
            <HomePage
              onStartTranslate={() => handleNavigate('translator')}
              onOpenLearn={() => handleNavigate('learn')}
            />
          )}
          {activePage === 'permission' && (
            <CameraPermission
              onGranted={() => {
                setCameraPermitted(true);
                setActivePage('translator');
              }}
            />
          )}
          {activePage === 'translator' && (
            <TranslatorPage onViewAllHistory={() => handleNavigate('history')} />
          )}
          {activePage === 'learn' && (
            <LearnPage onStartTranslate={() => handleNavigate('translator')} />
          )}
          {activePage === 'history' && (
            <HistoryPage onStartTranslate={() => handleNavigate('translator')} />
          )}
          {activePage === 'about' && <AboutPage />}
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-600">
        © 2026 IsyaratKu — Penerjemah Bahasa Isyarat SIBI
      </footer>
    </div>
  );
}

