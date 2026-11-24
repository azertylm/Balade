import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart2,
  Crown,
  Heart,
  LayoutGrid,
  Moon,
  MoreHorizontal,
  Star,
  Sun,
  Volume2,
  VolumeX,
  X,
  Check,
  ExternalLink,
} from 'lucide-react';

interface SuiteApp {
  id: string;
  name: string;
  tagline: string;
  url: string;
  isNew?: boolean;
}

const SUITE_APPS: SuiteApp[] = [
  {
    id: 'balade',
    name: 'Balade',
    tagline: 'Balades culturelles audio-guide et anecdotes locales autour de vous.',
    url: 'https://alphabette.fr',
    isNew: true,
  },
  {
    id: 'info-perso',
    name: 'Info Perso',
    tagline: 'Vos fiches essentielles, numéros utiles et repères quotidiens.',
    url: 'https://alphabette.fr',
  },
  {
    id: 'mots-clairs',
    name: 'Mots Clairs',
    tagline: 'Traduction instantanée de courriers administratifs en français simple.',
    url: 'https://alphabette.fr',
    isNew: true,
  },
  {
    id: 'memo-voix',
    name: 'Mémo Voix',
    tagline: 'Dictée rapide de notes vocales et listes de courses locales.',
    url: 'https://alphabette.fr',
  },
  {
    id: 'atelier-lecture',
    name: 'Atelier Lecture',
    tagline: 'Confort de lecture grand format et synthèse vocale apaisée.',
    url: 'https://alphabette.fr',
    isNew: true,
  },
  {
    id: 'boussole-seniors',
    name: 'Boussole Numérique',
    tagline: 'Guides pas-à-pas pour rester autonome sur smartphone et web.',
    url: 'https://alphabette.fr',
  },
];

const FAVORITES_KEY = 'alphabette_favorites_v1';
const PINNED_KEY = 'alphabette_balade_pinned_v1';
const LANG_KEY = 'alphabette_lang_v1';

interface AlphabetteHeaderProps {
  isDark: boolean;
  onToggleDark: () => void;
  isBig: boolean;
  onToggleBig: () => void;
  onEnableSimpleMode: () => void;
  isSpeakingPage: boolean;
  onToggleSpeakPage: () => void;
  onGoHome: () => void;
  onNotify: (message: string) => void;
}

type ActiveModal =
  | null
  | 'apps'
  | 'news'
  | 'subscription'
  | 'donate'
  | 'install'
  | 'feedback'
  | 'language';

export const AlphabetteHeader: React.FC<AlphabetteHeaderProps> = ({
  isDark,
  onToggleDark,
  isBig,
  onToggleBig,
  onEnableSimpleMode,
  isSpeakingPage,
  onToggleSpeakPage,
  onGoHome,
  onNotify,
}) => {
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '["balade"]');
      return Array.isArray(saved) ? saved : ['balade'];
    } catch {
      return ['balade'];
    }
  });
  const [isPinned, setIsPinned] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PINNED_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [language, setLanguage] = useState<string>(() => {
    try {
      return localStorage.getItem(LANG_KEY) || 'FR';
    } catch {
      return 'FR';
    }
  });
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackRating, setFeedbackRating] = useState<number>(5);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setActiveModal(null);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const toggleFavorite = (appId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(appId)
        ? prev.filter((id) => id !== appId)
        : [...prev, appId];
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const togglePin = () => {
    const next = !isPinned;
    setIsPinned(next);
    try {
      localStorage.setItem(PINNED_KEY, String(next));
    } catch {
      // ignore
    }
    setMenuOpen(false);
    onNotify(next ? 'Balade épinglée dans vos favoris.' : 'Épingle retirée.');
  };

  const handleLanguageSelect = (code: string, label: string) => {
    setLanguage(code);
    try {
      localStorage.setItem(LANG_KEY, code);
    } catch {
      // ignore
    }
    setActiveModal(null);
    onNotify(`Langue sélectionnée : ${label} (${code})`);
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) {
      onNotify('Écrivez quelques mots avant d’envoyer votre avis.');
      return;
    }
    setFeedbackText('');
    setActiveModal(null);
    onNotify('Merci pour votre retour sur Balade !');
  };

  const newApps = SUITE_APPS.filter((a) => a.isNew);

  return (
    <>
      <header className="sticky top-0 z-40 w-full no-print select-none">
        {/* 1. BARRE SUPÉRIEURE (Top Bar Écosystème) — Dimensions fixes en px */}
        <div className="w-full bg-[#182334] dark:bg-[#0b1220] text-white h-[46px] sm:h-[50px] px-[8px] sm:px-[16px] flex items-center justify-between gap-[6px] flex-nowrap">
          {/* Bloc de gauche : Logo + .eu + Toutes les applis + NEW */}
          <div className="flex items-center gap-[5px] sm:gap-[10px] min-w-0 flex-nowrap">
            <a
              href="https://alphabette.fr"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Accueil Alphabette.fr"
              className="flex items-center gap-[6px] shrink-0 rounded-[8px] py-[2px] pr-[2px] hover:opacity-90 transition-opacity"
            >
              <span className="w-[24px] h-[24px] sm:w-[28px] sm:h-[28px] rounded-full bg-[#3355d1] text-white flex items-center justify-center font-extrabold text-[14px] sm:text-[16px] leading-none shrink-0">
                a
              </span>
              <span className="text-[14px] sm:text-[17px] font-bold tracking-tight lowercase text-white whitespace-nowrap leading-none">
                alphabette
              </span>
            </a>

            <a
              href="https://alphabette.eu"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Laboratoire alphabette.eu"
              className="w-[32px] h-[32px] sm:w-[36px] sm:h-[36px] rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-[11.5px] sm:text-[13px] font-semibold shrink-0 transition-colors"
            >
              .eu
            </a>

            <button
              type="button"
              onClick={() => setActiveModal('apps')}
              aria-label="Toutes les applis de la suite Alphabette"
              className="w-[32px] h-[32px] sm:w-auto sm:h-[36px] sm:px-[10px] rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center gap-[6px] shrink-0 transition-colors cursor-pointer"
            >
              <LayoutGrid className="w-[16px] h-[16px] sm:w-[17px] sm:h-[17px] shrink-0" />
              <span className="hidden sm:inline text-[12.5px] font-semibold whitespace-nowrap">
                Toutes les applis
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModal('news')}
              aria-label="Nouveautés de la suite Alphabette"
              className="w-[32px] h-[32px] sm:w-[36px] sm:h-[36px] rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <span className="px-[4px] py-[2px] rounded-[4px] bg-gradient-to-br from-sky-200 to-sky-400 text-[#0f172a] text-[8.5px] sm:text-[9px] font-extrabold uppercase tracking-tight leading-none">
                NEW
              </span>
            </button>
          </div>

          {/* Bloc de droite : Bouton Abonnement */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveModal('subscription')}
              aria-label="Informations sur l'abonnement Alphabette"
              className="h-[34px] sm:h-[36px] px-[9px] sm:px-[14px] rounded-full bg-white/10 hover:bg-white/20 border-[1.5px] border-[#f59e0b] flex items-center justify-center gap-[5px] whitespace-nowrap transition-colors cursor-pointer"
            >
              <Crown className="w-[13px] h-[13px] sm:w-[14px] sm:h-[14px] text-[#f59e0b] shrink-0" />
              <span className="text-[12px] sm:text-[13.5px] font-bold text-[#fbbf24] leading-none">
                Abonnement
              </span>
            </button>
          </div>
        </div>

        {/* 2. BARRE INFÉRIEURE (Barre d'Application & Accessibilité) — Dimensions fixes en px */}
        <div className="w-full bg-[#ffffff] dark:bg-[#0f172a] border-b border-[#e2e8f0] dark:border-[#334155] h-[54px] sm:h-[58px] px-[10px] sm:px-[16px] flex items-center justify-between gap-[6px] flex-nowrap">
          {/* Bloc de gauche : Titre & sous-titre */}
          <div className="min-w-0 flex-1 flex items-center">
            <button
              type="button"
              onClick={onGoHome}
              className="text-left min-w-0 max-w-full group cursor-pointer rounded-[6px]"
              aria-label="Revenir à l'accueil de Balade"
            >
              <div className="flex items-center gap-[5px] min-w-0">
                <span className="text-[15px] sm:text-[20px] font-extrabold tracking-tight text-[#3f51b5] dark:text-white truncate leading-[1.15]">
                  Balade
                </span>
                {isPinned && (
                  <Star
                    className="w-[13px] h-[13px] text-[#f59e0b] fill-[#f59e0b] shrink-0"
                    aria-label="Application épinglée"
                  />
                )}
              </div>
              <p className="text-[8.5px] sm:text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#64748b] dark:text-[#94a3b8] truncate leading-[1.2] mt-[1px]">
                L’OREILLE LOCALE
              </p>
            </button>
          </div>

          {/* Bloc de droite : 5 boutons d'accessibilité & options */}
          <div className="flex items-center gap-[4px] sm:gap-[7px] shrink-0 flex-nowrap">
            {/* 1. Bouton Don */}
            <button
              type="button"
              onClick={() => setActiveModal('donate')}
              aria-label="Soutenir Alphabette par un don"
              className="w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-[10px] sm:rounded-[11px] bg-[#db2777] hover:bg-[#be185d] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Heart className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px] fill-current" />
            </button>

            {/* 2. Bouton BIG */}
            <button
              type="button"
              onClick={onToggleBig}
              aria-pressed={isBig}
              aria-label={isBig ? 'Désactiver le mode grand texte BIG' : 'Activer le mode grand texte BIG'}
              className={`h-[34px] sm:h-[38px] px-[8px] sm:px-[11px] rounded-[10px] sm:rounded-[11px] text-white flex items-center justify-center gap-[3px] sm:gap-[4px] shrink-0 transition-colors cursor-pointer ${
                isBig
                  ? 'bg-[#312e81] ring-2 ring-[#818cf8]'
                  : 'bg-[#4338ca] hover:bg-[#3730a3]'
              }`}
            >
              <span className="text-[12px] sm:text-[14px] font-extrabold leading-none">BIG</span>
              <BarChart2 className="w-[14px] h-[14px] sm:w-[15px] sm:h-[15px] shrink-0" />
            </button>

            {/* 3. Bouton Mode Nuit / Jour */}
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={isDark ? 'Passer en mode jour' : 'Passer en mode nuit'}
              className="w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-full bg-[#f1f5f9] dark:bg-[#1e293b] hover:bg-[#e2e8f0] dark:hover:bg-[#334155] border border-[#e2e8f0] dark:border-[#334155] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px] text-[#fbbf24]" />
              ) : (
                <Moon className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px] text-[#334155]" />
              )}
            </button>

            {/* 4. Bouton Lecture à haute voix */}
            <button
              type="button"
              onClick={onToggleSpeakPage}
              aria-pressed={isSpeakingPage}
              aria-label={
                isSpeakingPage
                  ? 'Arrêter la lecture à haute voix'
                  : 'Lire le contenu principal à haute voix'
              }
              className={`w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-full border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                isSpeakingPage
                  ? 'bg-[#047857] border-[#047857] text-white'
                  : 'bg-[#f1f5f9] dark:bg-[#1e293b] hover:bg-[#e2e8f0] dark:hover:bg-[#334155] border-[#e2e8f0] dark:border-[#334155] text-[#334155] dark:text-[#e2e8f0]'
              }`}
            >
              {isSpeakingPage ? (
                <VolumeX className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" />
              ) : (
                <Volume2 className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" />
              )}
            </button>

            {/* 5. Bouton Plus d'options (...) */}
            <div className="relative shrink-0" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Plus d'options"
                className="w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-full bg-[#f1f5f9] dark:bg-[#1e293b] hover:bg-[#e2e8f0] dark:hover:bg-[#334155] border border-[#e2e8f0] dark:border-[#334155] text-[#334155] dark:text-[#e2e8f0] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <MoreHorizontal className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Options supplémentaires"
                  className="absolute right-0 mt-[8px] w-[260px] rounded-[14px] bg-white dark:bg-[#0f172a] border border-[#e2e8f0] dark:border-[#334155] shadow-xl py-[6px] z-50 text-[14px] text-[#0f172a] dark:text-[#f8fafc]"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={togglePin}
                    className="w-full px-[14px] py-[10px] text-left flex items-center justify-between hover:bg-[#f1f5f9] dark:hover:bg-[#1e293b] transition-colors cursor-pointer"
                  >
                    <span className="font-medium">⭐ Épingler cette appli</span>
                    {isPinned && (
                      <span className="text-[11px] font-bold text-[#d97706] dark:text-[#fbbf24]">
                        Active
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setActiveModal('subscription');
                    }}
                    className="w-full px-[14px] py-[10px] text-left flex items-center justify-between hover:bg-[#f1f5f9] dark:hover:bg-[#1e293b] transition-colors cursor-pointer"
                  >
                    <span className="font-medium">👤 Mon inscription</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onEnableSimpleMode();
                    }}
                    className="w-full px-[14px] py-[10px] text-left flex items-center justify-between hover:bg-[#f1f5f9] dark:hover:bg-[#1e293b] transition-colors cursor-pointer"
                  >
                    <span className="font-medium">🧘 Mode simple</span>
                    {isBig && (
                      <span className="text-[11px] font-bold text-[#4338ca] dark:text-[#818cf8]">
                        Actif
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setActiveModal('install');
                    }}
                    className="w-full px-[14px] py-[10px] text-left flex items-center justify-between hover:bg-[#f1f5f9] dark:hover:bg-[#1e293b] transition-colors cursor-pointer"
                  >
                    <span className="font-medium">📱 Installer sur mon téléphone</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setActiveModal('feedback');
                    }}
                    className="w-full px-[14px] py-[10px] text-left flex items-center justify-between hover:bg-[#f1f5f9] dark:hover:bg-[#1e293b] transition-colors cursor-pointer"
                  >
                    <span className="font-medium">💬 Donner mon avis</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      window.print();
                    }}
                    className="w-full px-[14px] py-[10px] text-left flex items-center justify-between hover:bg-[#f1f5f9] dark:hover:bg-[#1e293b] transition-colors cursor-pointer"
                  >
                    <span className="font-medium">🖨️ Imprimer</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setActiveModal('language');
                    }}
                    className="w-full px-[14px] py-[10px] text-left flex items-center justify-between hover:bg-[#f1f5f9] dark:hover:bg-[#1e293b] transition-colors cursor-pointer"
                  >
                    <span className="font-medium">🌐 Langue</span>
                    <span className="text-[12px] font-bold text-[#475569] dark:text-[#94a3b8]">
                      {language}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ==================== MODALES AUTONOMES DOUBLE BARRE ==================== */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 p-6 shadow-2xl text-slate-900 dark:text-slate-100 space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODALE : TOUTES LES APPLIS */}
            {activeModal === 'apps' && (
              <>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold tracking-tight">Toutes les applis</h2>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    aria-label="Fermer"
                    className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Ajoutez vos applications Alphabette préférées en favori avec l’étoile.
                </p>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {SUITE_APPS.map((app) => {
                    const isFav = favorites.includes(app.id);
                    return (
                      <div
                        key={app.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <a
                          href={app.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-w-0 flex-1 group"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-sm group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                              {app.name}
                            </span>
                            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                            {app.tagline}
                          </p>
                        </a>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(app.id)}
                          aria-label={
                            isFav
                              ? `Retirer ${app.name} des favoris`
                              : `Ajouter ${app.name} aux favoris`
                          }
                          className="w-10 h-10 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-lg shrink-0 cursor-pointer"
                        >
                          {isFav ? '⭐' : '☆'}
                        </button>
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm cursor-pointer"
                >
                  Fermer
                </button>
              </>
            )}

            {/* MODALE : NOUVEAUTÉS */}
            {activeModal === 'news' && (
              <>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold tracking-tight">Nouveautés</h2>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    aria-label="Fermer"
                    className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Les dernières applications lancées dans l’écosystème Alphabette.
                </p>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {newApps.map((app) => {
                    const isFav = favorites.includes(app.id);
                    return (
                      <div
                        key={app.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-sm">{app.name}</p>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                            {app.tagline}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(app.id)}
                          aria-label={
                            isFav
                              ? `Retirer ${app.name} des favoris`
                              : `Ajouter ${app.name} aux favoris`
                          }
                          className="w-10 h-10 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-lg shrink-0 cursor-pointer"
                        >
                          {isFav ? '⭐' : '☆'}
                        </button>
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm cursor-pointer"
                >
                  Fermer
                </button>
              </>
            )}

            {/* MODALE : ABONNEMENT & MON INSCRIPTION */}
            {activeModal === 'subscription' && (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Crown className="w-5 h-5 text-amber-500" />
                    <h2 className="text-lg font-extrabold tracking-tight">
                      Abonnement Alphabette
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    aria-label="Fermer"
                    className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  Lancement de l’abonnement payant le <strong>7 mai</strong> pour soutenir des
                  applications indépendantes, sans publicité et respectueuses de vos données.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-900">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Formule 1 appli
                    </p>
                    <p className="text-2xl font-extrabold mt-1 tabular-nums">15 € / an</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      Accès complet à une application au choix.
                    </p>
                  </div>
                  <div className="rounded-xl border border-amber-500 p-4 bg-amber-50/70 dark:bg-amber-950/20">
                    <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                      Pass Intégral
                    </p>
                    <p className="text-2xl font-extrabold mt-1 tabular-nums">40 € / an</p>
                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">
                      Accès illimité à toutes les applis Alphabette.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm cursor-pointer"
                >
                  Fermer
                </button>
              </>
            )}

            {/* MODALE : DON / SOUTIEN */}
            {activeModal === 'donate' && (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Heart className="w-5 h-5 text-pink-600 fill-pink-600" />
                    <h2 className="text-lg font-extrabold tracking-tight">Soutenir Alphabette</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    aria-label="Fermer"
                    className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  Alphabette développe des outils accessibles, sobres et sans traqueurs. Votre
                  soutien aide à financer l’hébergement indépendant et les nouvelles fonctionnalités.
                </p>
                <div className="flex gap-2">
                  <a
                    href="https://alphabette.fr"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[44px] rounded-xl bg-[#db2777] hover:bg-[#be185d] text-white font-bold text-sm flex items-center justify-center gap-2"
                  >
                    Faire un don sur alphabette.fr
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-sm cursor-pointer"
                >
                  Fermer
                </button>
              </>
            )}

            {/* MODALE : INSTALLER SUR MON TÉLÉPHONE */}
            {activeModal === 'install' && (
              <>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold tracking-tight">
                    Installer sur mon téléphone
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    aria-label="Fermer"
                    className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <p className="font-bold text-slate-900 dark:text-white">Sur Android (Chrome)</p>
                    <p className="mt-1">
                      Touchez le menu <strong>⋮</strong> en haut à droite, puis sélectionnez{' '}
                      <strong>« Ajouter à l’écran d’accueil »</strong> ou{' '}
                      <strong>« Installer l’application »</strong>.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <p className="font-bold text-slate-900 dark:text-white">Sur iPhone (Safari)</p>
                    <p className="mt-1">
                      Touchez l’icône <strong>Partager</strong> en bas de l’écran, puis choisissez{' '}
                      <strong>« Sur l’écran d’accueil »</strong>.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm cursor-pointer"
                >
                  Compris
                </button>
              </>
            )}

            {/* MODALE : DONNER MON AVIS */}
            {activeModal === 'feedback' && (
              <form onSubmit={handleSubmitFeedback} className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold tracking-tight">Donner mon avis</h2>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    aria-label="Fermer"
                    className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    Votre note
                  </p>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setFeedbackRating(n)}
                        aria-label={`${n} sur 5`}
                        className={`w-10 h-10 rounded-xl border text-base cursor-pointer transition-colors ${
                          n <= feedbackRating
                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {n <= feedbackRating ? '⭐' : '☆'}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="alphabetteFeedback" className="block text-sm font-bold mb-1.5">
                    Une suggestion ou un retour sur Balade ?
                  </label>
                  <textarea
                    id="alphabetteFeedback"
                    rows={3}
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Dites-nous ce qui vous plaît ou ce que nous pouvons améliorer..."
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm cursor-pointer"
                >
                  Envoyer mon avis
                </button>
              </form>
            )}

            {/* MODALE : LANGUE */}
            {activeModal === 'language' && (
              <>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold tracking-tight">Langue</h2>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    aria-label="Fermer"
                    className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="space-y-2">
                  {[
                    { code: 'FR', label: 'Français' },
                    { code: 'EN', label: 'English' },
                    { code: 'ES', label: 'Español' },
                  ].map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => handleLanguageSelect(opt.code, opt.label)}
                      className={`w-full min-h-[46px] px-4 rounded-xl border flex items-center justify-between text-sm font-bold cursor-pointer transition-colors ${
                        language === opt.code
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span className="flex items-center gap-1.5 text-xs">
                        {opt.code}
                        {language === opt.code && <Check className="w-4 h-4" />}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};
