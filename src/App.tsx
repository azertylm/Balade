import { useCallback, useEffect, useRef, useState } from 'react';
import { AlphabetteHeader } from './components/AlphabetteHeader';
import { BaladeView } from './components/BaladeView';
import { speakFrench, stopSpeaking } from './utils/speech';
import type { BaladeData } from './types';

const STORAGE_KEYS = {
  THEME: 'curioz_theme_v1',
  BIG: 'curioz_big_v1',
  TTS_SPEED: 'curioz_tts_speed_v1',
  BALADES: 'curioz_balades_v1',
};

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.THEME) === 'dark';
    } catch {
      return false;
    }
  });

  const [isBig, setIsBig] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.BIG) === 'true';
    } catch {
      return false;
    }
  });

  const [ttsSpeed, setTtsSpeed] = useState<number>(() => {
    try {
      const saved = parseFloat(localStorage.getItem(STORAGE_KEYS.TTS_SPEED) || '1');
      return Number.isFinite(saved) && saved >= 0.75 && saved <= 1.5 ? saved : 1.0;
    } catch {
      return 1.0;
    }
  });

  const [savedBalades, setSavedBalades] = useState<BaladeData[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.BALADES) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [currentBalade, setCurrentBalade] = useState<BaladeData | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0b1220' : '#182334');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BIG, String(isBig));
    } catch {
      // ignore
    }
  }, [isBig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TTS_SPEED, String(ttsSpeed));
    } catch {
      // ignore
    }
  }, [ttsSpeed]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BALADES, JSON.stringify(savedBalades));
    } catch {
      // ignore quota errors
    }
  }, [savedBalades]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleSpeak = useCallback(
    (text: string) => {
      const ok = speakFrench(
        text,
        ttsSpeed,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false),
        () => notify('Lecture vocale interrompue.')
      );
      if (!ok) {
        notify('Synthèse vocale non supportée sur ce navigateur.');
      }
    },
    [ttsSpeed, notify]
  );

  const handleStopSpeaking = useCallback(() => {
    stopSpeaking();
    setIsSpeaking(false);
  }, []);

  const handleToggleSpeakPage = useCallback(() => {
    if (isSpeaking) {
      handleStopSpeaking();
      return;
    }

    let textToRead = '';
    if (currentBalade) {
      textToRead = `${currentBalade.title}. ${currentBalade.content}`;
    } else if (mainRef.current) {
      textToRead = mainRef.current.innerText.replace(/\s+/g, ' ').trim().slice(0, 1200);
    }

    if (textToRead) {
      handleSpeak(textToRead);
    }
  }, [isSpeaking, currentBalade, handleSpeak, handleStopSpeaking]);

  const handleSaveBalade = useCallback((entry: Omit<BaladeData, 'id'>) => {
    setSavedBalades((prev) => [
      { ...entry, id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
      ...prev,
    ]);
  }, []);

  const handleDeleteBalade = useCallback((id: string) => {
    setSavedBalades((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleEnableSimpleMode = useCallback(() => {
    setIsBig(true);
    notify('Mode simple activé : affichage agrandi et lecture facilitée.');
  }, [notify]);

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-[#09090b] text-slate-900 dark:text-zinc-100">
      {/* DOUBLE BARRE ALPHABETTE (STYLE INFO PERSO) */}
      <AlphabetteHeader
        isDark={isDark}
        onToggleDark={() => setIsDark((prev) => !prev)}
        isBig={isBig}
        onToggleBig={() => setIsBig((prev) => !prev)}
        onEnableSimpleMode={handleEnableSimpleMode}
        isSpeakingPage={isSpeaking}
        onToggleSpeakPage={handleToggleSpeakPage}
        onGoHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onNotify={notify}
      />

      {/* CONTENU PRINCIPAL BALADE UNIQUEMENT */}
      <main
        ref={mainRef}
        className={`curioz-content flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-12 ${
          isBig ? 'is-big' : ''
        }`}
      >
        <BaladeView
          currentBalade={currentBalade}
          onSetBalade={setCurrentBalade}
          savedBalades={savedBalades}
          onSaveBalade={handleSaveBalade}
          onDeleteBalade={handleDeleteBalade}
          onSpeak={handleSpeak}
          onStopSpeaking={handleStopSpeaking}
          isSpeaking={isSpeaking}
          ttsSpeed={ttsSpeed}
          onChangeTtsSpeed={setTtsSpeed}
          onNotify={notify}
        />
      </main>

      {/* TOAST DE NOTIFICATION ACCESSIBLE */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[112px] left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm shadow-xl border border-slate-700 dark:border-slate-300 text-center max-w-[90vw] no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
