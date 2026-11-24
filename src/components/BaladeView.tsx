import React, { useState } from 'react';
import {
  Compass,
  MapPin,
  Search,
  Volume2,
  Square,
  Bookmark,
  Mic,
  Eye,
  X,
  Loader2,
  AlertCircle,
  RotateCcw,
  Trash2,
  Download,
  Printer,
} from 'lucide-react';
import type { BaladeData } from '../types';
import { startFrenchDictation } from '../utils/speech';

interface BaladeViewProps {
  currentBalade: BaladeData | null;
  onSetBalade: (data: BaladeData) => void;
  savedBalades: BaladeData[];
  onSaveBalade: (entry: Omit<BaladeData, 'id'>) => void;
  onDeleteBalade: (id: string) => void;
  onSpeak: (text: string) => void;
  onStopSpeaking: () => void;
  isSpeaking: boolean;
  ttsSpeed: number;
  onChangeTtsSpeed: (speed: number) => void;
  onNotify: (msg: string) => void;
}

const QUICK_LOCATIONS = [
  'La Grande-Motte',
  'Lille - Wazemmes',
  'Montmartre, Paris',
  'Vieux-Lyon',
];

export const BaladeView: React.FC<BaladeViewProps> = ({
  currentBalade,
  onSetBalade,
  savedBalades,
  onSaveBalade,
  onDeleteBalade,
  onSpeak,
  onStopSpeaking,
  isSpeaking,
  ttsSpeed,
  onChangeTtsSpeed,
  onNotify,
}) => {
  const [locationInput, setLocationInput] = useState(currentBalade?.location || '');
  const [loading, setLoading] = useState(false);
  const [geolocating, setGeolocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSearchedLoc, setLastSearchedLoc] = useState<string>('');

  // Modal anecdote personnelle
  const [anecdoteOpen, setAnecdoteOpen] = useState(false);
  const [anecdotePlace, setAnecdotePlace] = useState('');
  const [anecdoteBody, setAnecdoteBody] = useState('');
  const [isRecordingAnecdote, setIsRecordingAnecdote] = useState(false);

  const fetchBalade = async (rawLoc: string) => {
    const cleanLoc = rawLoc.trim();
    if (!cleanLoc) {
      onNotify('Indiquez une ville, un quartier ou un monument.');
      return;
    }

    setLastSearchedLoc(cleanLoc);
    setLocationInput(cleanLoc);
    setLoading(true);
    setError(null);
    onStopSpeaking();

    try {
      const requestBalade = async (method: 'POST' | 'GET') => {
        const res =
          method === 'POST'
            ? await fetch('/api/balade', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Accept: 'application/json',
                },
                cache: 'no-store',
                body: JSON.stringify({ location: cleanLoc }),
              })
            : await fetch(`/api/balade?location=${encodeURIComponent(cleanLoc)}`, {
                method: 'GET',
                headers: { Accept: 'application/json' },
                cache: 'no-store',
              });

        const contentType = res.headers.get('content-type') || '';
        const rawText = await res.text();
        const looksLikeJson =
          contentType.includes('application/json') || rawText.trim().startsWith('{');

        if (!looksLikeJson) {
          return { ok: false, isHtml: true, data: null as Record<string, string> | null };
        }

        const parsed = JSON.parse(rawText) as Record<string, string>;
        return { ok: res.ok, isHtml: false, data: parsed };
      };

      let result = await requestBalade('POST');
      if (result.isHtml) {
        // Repli automatique en GET si un proxy a redirigé la requête POST
        result = await requestBalade('GET');
      }

      if (result.isHtml || !result.data) {
        throw new Error(
          "Le serveur API a renvoyé une page HTML au lieu des données attendues. Rechargez la page puis réessayez."
        );
      }

      if (!result.ok) {
        throw new Error(result.data.error || 'Erreur lors de la création de la capsule.');
      }

      const balade: BaladeData = {
        id: Date.now().toString(),
        location: cleanLoc,
        title: result.data.title,
        content: result.data.text,
        cue: result.data.cue || undefined,
        date: new Date().toLocaleDateString('fr-FR'),
      };
      onSetBalade(balade);
      onSpeak(`${balade.title}. ${balade.content}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Service indisponible.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGeolocate = () => {
    if (!('geolocation' in navigator)) {
      onNotify('Géolocalisation non supportée sur ce navigateur. Saisissez un lieu.');
      return;
    }
    setGeolocating(true);
    setError(null);
    onNotify('Localisation en cours...');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=fr`
          );
          const geo = await res.json();
          const place =
            geo.address?.suburb ||
            geo.address?.neighbourhood ||
            geo.address?.city ||
            geo.address?.town ||
            geo.address?.village ||
            `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;
          const city = geo.address?.city || geo.address?.town || geo.address?.village;
          const label = city && place !== city ? `${place}, ${city}` : place;
          setGeolocating(false);
          await fetchBalade(label);
        } catch {
          setGeolocating(false);
          await fetchBalade(`${latitude.toFixed(3)}, ${longitude.toFixed(3)}`);
        }
      },
      () => {
        setGeolocating(false);
        onNotify('Position non autorisée. Vous pouvez saisir votre lieu manuellement.');
      },
      { timeout: 8000 }
    );
  };

  const handleSaveCurrent = () => {
    if (!currentBalade) return;
    onSaveBalade({
      location: currentBalade.location,
      title: currentBalade.title,
      content: currentBalade.content,
      cue: currentBalade.cue,
      date: currentBalade.date,
    });
    onNotify('Balade enregistrée sur votre appareil.');
  };

  const handleDictateAnecdote = () => {
    startFrenchDictation({
      onStart: () => {
        setIsRecordingAnecdote(true);
        onNotify('Dictée active : parlez maintenant...');
      },
      onTranscript: (text) => {
        setAnecdoteBody((prev) => (prev ? `${prev} ${text}` : text));
      },
      onEnd: () => setIsRecordingAnecdote(false),
      onUnsupported: () => onNotify('Dictée vocale non disponible sur ce navigateur.'),
      onError: () => {
        setIsRecordingAnecdote(false);
        onNotify('Impossible de capter la voix. Vérifiez le micro.');
      },
    });
  };

  const handleSubmitAnecdote = (e: React.FormEvent) => {
    e.preventDefault();
    const place = anecdotePlace.trim() || locationInput.trim() || 'Mon quartier';
    const body = anecdoteBody.trim();
    if (!body) {
      onNotify('Écrivez ou dictez votre anecdote avant de valider.');
      return;
    }
    onSaveBalade({
      location: place,
      title: `Mon anecdote à ${place}`,
      content: body,
      date: new Date().toLocaleDateString('fr-FR'),
      isUserAnecdote: true,
    });
    setAnecdoteBody('');
    setAnecdoteOpen(false);
    onNotify('Anecdote enregistrée dans vos balades.');
  };

  const handleExportJSON = () => {
    if (savedBalades.length === 0) {
      onNotify('Aucune balade enregistrée à exporter.');
      return;
    }
    const blob = new Blob([JSON.stringify(savedBalades, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `balade-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Balades exportées en JSON.');
  };

  return (
    <div className="space-y-8">
      <section aria-labelledby="heading-balade" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Colonne gauche : Contrôles d'exploration */}
        <div className="lg:col-span-5 space-y-5 no-print">
          <div className="rounded-2xl bg-white dark:bg-[#141418] border border-slate-200 dark:border-zinc-800 p-5 sm:p-6 space-y-5">
            <div>
              <p className="curioz-meta text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                L’Oreille Locale · Audio-guide culturel
              </p>
              <h2
                id="heading-balade"
                className="curioz-h2 text-2xl sm:text-[26px] font-extrabold tracking-tight text-slate-900 dark:text-white mt-1"
              >
                Écoutez les secrets autour de vous
              </h2>
              <p className="curioz-body text-slate-600 dark:text-zinc-400 mt-1.5">
                Géolocalisez-vous ou choisissez un quartier pour entendre une anecdote insolite ou un
                détail d’architecture.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGeolocate}
              disabled={geolocating || loading}
              className="w-full min-h-[52px] rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-zinc-950 font-bold px-5 py-3 flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {geolocating ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <MapPin className="w-5 h-5" />
              )}
              <span>{geolocating ? 'Localisation...' : 'Me géolocaliser maintenant'}</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200 dark:bg-zinc-800" />
              <span className="curioz-meta text-xs font-medium text-slate-500 dark:text-zinc-400">
                ou saisir un lieu
              </span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-zinc-800" />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchBalade(locationInput);
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <label htmlFor="curioz-location-input" className="sr-only">
                Ville, quartier ou monument
              </label>
              <input
                id="curioz-location-input"
                type="text"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                placeholder="Ex : La Grande-Motte, Lille, Paris..."
                className="curioz-input flex-1 min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white font-medium placeholder:text-slate-400 dark:placeholder:text-zinc-500"
              />
              <button
                type="submit"
                disabled={loading}
                className="min-h-[48px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 shrink-0 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Explorer</span>
              </button>
            </form>

            <div>
              <p className="curioz-meta text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-2">
                Escales rapides
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_LOCATIONS.map((place) => (
                  <button
                    key={place}
                    type="button"
                    disabled={loading}
                    onClick={() => fetchBalade(place)}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg text-sm font-semibold border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 hover:border-emerald-600 dark:hover:border-emerald-400 text-slate-800 dark:text-zinc-200 transition-colors cursor-pointer"
                  >
                    {place}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Déposer sa propre anecdote */}
          <div className="rounded-2xl bg-white dark:bg-[#141418] border border-dashed border-emerald-600/50 dark:border-emerald-500/40 p-5 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-start sm:items-center lg:items-start xl:items-center justify-between gap-4">
            <div>
              <h3 className="curioz-h3 font-bold text-slate-900 dark:text-white">
                Vous connaissez un secret local ?
              </h3>
              <p className="curioz-meta text-sm text-slate-600 dark:text-zinc-400 mt-0.5">
                Dictez ou rédigez votre propre anecdote pour la garder sur votre appareil.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAnecdotePlace(locationInput);
                setAnecdoteOpen(true);
              }}
              className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              <span>Déposer une anecdote</span>
            </button>
          </div>
        </div>

        {/* Colonne droite : Scène Audio-guide */}
        <div className="lg:col-span-7">
          {loading && (
            <div className="rounded-2xl bg-white dark:bg-[#141418] border border-slate-200 dark:border-zinc-800 p-8 flex flex-col items-center justify-center text-center min-h-[300px] space-y-3">
              <Loader2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 animate-spin" />
              <p className="curioz-h3 font-bold text-slate-900 dark:text-white">
                Préparation de votre capsule sur {lastSearchedLoc}...
              </p>
              <p className="curioz-meta text-sm text-slate-500 dark:text-zinc-400">
                Recherche d’un détail insolite ou architectural à écouter.
              </p>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-2xl bg-white dark:bg-[#141418] border border-rose-300 dark:border-rose-800 p-6 space-y-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="font-bold text-slate-900 dark:text-white">
                    Impossible de charger cette balade
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-zinc-400">{error}</p>
                </div>
              </div>
              {lastSearchedLoc && (
                <button
                  type="button"
                  onClick={() => fetchBalade(lastSearchedLoc)}
                  className="min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-zinc-950 font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Réessayer</span>
                </button>
              )}
            </div>
          )}

          {!loading && !error && currentBalade && (
            <article className="print-card rounded-2xl bg-white dark:bg-[#141418] border border-slate-200 dark:border-zinc-800 p-6 sm:p-7 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="curioz-meta text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {currentBalade.location} · {currentBalade.date}
                  </p>
                  <h3 className="curioz-h3 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                    {currentBalade.title}
                  </h3>
                </div>
                <Compass className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" />
              </div>

              <div className="curioz-body text-slate-800 dark:text-zinc-200 whitespace-pre-line leading-relaxed">
                {currentBalade.content}
              </div>

              {currentBalade.cue && (
                <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/50 p-4 flex items-start gap-3">
                  <Eye className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="curioz-meta text-xs font-bold text-emerald-900 dark:text-emerald-300">
                      À observer autour de vous
                    </p>
                    <p className="curioz-body text-sm text-slate-800 dark:text-zinc-200 mt-0.5">
                      {currentBalade.cue}
                    </p>
                  </div>
                </div>
              )}

              {/* Contrôles audio + vitesse + sauvegarde */}
              <div className="pt-4 border-t border-slate-200 dark:border-zinc-800 flex flex-wrap items-center gap-2.5 no-print">
                <button
                  type="button"
                  onClick={() => onSpeak(`${currentBalade.title}. ${currentBalade.content}`)}
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-zinc-950 font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>{isSpeaking ? 'Relire' : 'Écouter'}</span>
                </button>

                <button
                  type="button"
                  onClick={onStopSpeaking}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </button>

                <div className="flex items-center gap-1 bg-slate-100 dark:bg-zinc-900 p-1 rounded-xl">
                  {[0.85, 1.0, 1.25].map((speed) => (
                    <button
                      key={speed}
                      type="button"
                      onClick={() => onChangeTtsSpeed(speed)}
                      aria-label={`Vitesse de lecture ${speed}x`}
                      className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                        Math.abs(ttsSpeed - speed) < 0.05
                          ? 'bg-white dark:bg-zinc-700 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {speed === 1 ? '1x' : `${speed}x`}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleSaveCurrent}
                  className="min-h-[44px] px-4 rounded-xl border border-emerald-700 dark:border-emerald-400 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 font-bold text-sm inline-flex items-center gap-2 ml-auto transition-colors cursor-pointer"
                >
                  <Bookmark className="w-4 h-4" />
                  <span>Sauvegarder</span>
                </button>
              </div>
            </article>
          )}

          {!loading && !error && !currentBalade && (
            <div className="rounded-2xl bg-white dark:bg-[#141418] border border-slate-200 dark:border-zinc-800 p-8 sm:p-10 text-center space-y-3 min-h-[300px] flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="curioz-h3 text-lg font-extrabold text-slate-900 dark:text-white">
                Prêt pour votre première capsule audio ?
              </h3>
              <p className="curioz-body text-sm text-slate-600 dark:text-zinc-400 max-w-md">
                Lancez la géolocalisation, saisissez une adresse ou touchez une escale rapide à
                gauche pour déclencher votre audio-guide culturel.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Section Balades & Anecdotes enregistrées localement */}
      {savedBalades.length > 0 && (
        <section aria-labelledby="heading-saved-balades" className="space-y-4 pt-2 border-t border-slate-200 dark:border-zinc-800">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
            <div>
              <p className="curioz-meta text-xs font-semibold text-slate-500 dark:text-zinc-400 tabular-nums">
                Stockage local · {savedBalades.length} balade{savedBalades.length > 1 ? 's' : ''} enregistrée{savedBalades.length > 1 ? 's' : ''}
              </p>
              <h2
                id="heading-saved-balades"
                className="curioz-h3 text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white"
              >
                Mes balades et anecdotes
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportJSON}
                className="min-h-[40px] px-3.5 rounded-xl border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-900 text-slate-800 dark:text-zinc-200 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exporter JSON</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[40px] px-3.5 rounded-xl border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-900 text-slate-800 dark:text-zinc-200 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimer</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedBalades.map((item) => (
              <article
                key={item.id}
                className="print-card rounded-2xl bg-white dark:bg-[#141418] border border-slate-200 dark:border-zinc-800 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {item.isUserAnecdote ? 'Anecdote' : 'Balade'} · {item.location}
                    </span>
                    <span className="text-slate-500 dark:text-zinc-400 tabular-nums shrink-0">
                      {item.date}
                    </span>
                  </div>
                  <h3 className="curioz-h3 text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="curioz-body text-sm text-slate-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed">
                    {item.content}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center gap-2 no-print">
                  <button
                    type="button"
                    onClick={() => onSpeak(`${item.title}. ${item.content}`)}
                    className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Écouter</span>
                  </button>
                  <button
                    type="button"
                    onClick={onStopSpeaking}
                    className="min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>Stop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteBalade(item.id);
                      onNotify('Balade supprimée.');
                    }}
                    className="min-h-[40px] px-3 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-bold text-xs inline-flex items-center gap-1 ml-auto cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Supprimer</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Modal Déposer une anecdote */}
      {anecdoteOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="anecdote-modal-title"
          onClick={() => setAnecdoteOpen(false)}
        >
          <form
            onSubmit={handleSubmitAnecdote}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#141418] border border-slate-200 dark:border-zinc-700 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 id="anecdote-modal-title" className="text-lg font-extrabold text-slate-900 dark:text-white">
                Déposer une anecdote locale
              </h3>
              <button
                type="button"
                onClick={() => setAnecdoteOpen(false)}
                aria-label="Fermer"
                className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="anecdotePlaceInput" className="block text-sm font-bold">
                Lieu ou quartier
              </label>
              <input
                id="anecdotePlaceInput"
                type="text"
                value={anecdotePlace}
                onChange={(e) => setAnecdotePlace(e.target.value)}
                placeholder="Ex : Port de La Grande-Motte"
                className="w-full min-h-[46px] px-4 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="anecdoteBodyInput" className="text-sm font-bold">
                  Votre histoire
                </label>
                <button
                  type="button"
                  onClick={handleDictateAnecdote}
                  className={`min-h-[38px] px-3 rounded-lg font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isRecordingAnecdote
                      ? 'bg-rose-600 text-white recording-pulse'
                      : 'bg-emerald-700 dark:bg-emerald-500 text-white dark:text-zinc-950'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>{isRecordingAnecdote ? 'Écoute...' : 'Dicter'}</span>
                </button>
              </div>
              <textarea
                id="anecdoteBodyInput"
                rows={4}
                value={anecdoteBody}
                onChange={(e) => setAnecdoteBody(e.target.value)}
                placeholder="Racontez une légende, un souvenir ou un détail insolite..."
                className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-zinc-950 font-bold text-sm cursor-pointer"
            >
              Enregistrer dans mes balades
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
