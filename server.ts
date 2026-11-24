import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-4-hydrogen';

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(operation: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      const isTransient =
        message.includes('503') ||
        message.includes('500') ||
        message.includes('ETIMEDOUT') ||
        message.includes('ECONNRESET');
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
    }
  }
  throw lastError;
}

function handleApiError(res: Response, err: unknown, fallbackMessage: string): void {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw === 'MISSING_API_KEY') {
    res.status(503).json({
      error:
        "Le service IA n'est pas encore configuré sur le serveur. Vérifiez la clé GEMINI_API_KEY dans Settings > Secrets.",
    });
    return;
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    res.status(403).json({
      error:
        'Clé API Gemini invalide ou accès refusé. Vérifiez votre clé dans Settings > Secrets.',
    });
    return;
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    res.status(429).json({
      error: 'Quota IA temporairement atteint. Réessayez dans quelques instants.',
    });
    return;
  }
  console.error('[Balade API Error]', raw);
  res.status(502).json({ error: fallbackMessage });
}

async function handleBaladeRequest(req: Request, res: Response): Promise<void> {
  try {
    const locationFromBody = typeof req.body?.location === 'string' ? req.body.location : '';
    const locationFromQuery = typeof req.query?.location === 'string' ? req.query.location : '';
    const rawLocation = (locationFromBody || locationFromQuery).trim();

    if (!rawLocation || rawLocation.length > 140) {
      res.status(400).json({ error: 'Veuillez indiquer un nom de lieu valide (1 à 140 caractères).' });
      return;
    }

    const ai = createGeminiClient();
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Raconte-moi une capsule audio-guide passionnante et véridique sur ce lieu : ${rawLocation}.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            "Tu es un guide culturel passionné, chaleureux et rigoureux de l'application Balade. Tu rédiges en français une capsule destinée à être écoutée à voix haute (110 à 150 mots), centrée sur une anecdote historique insolite, une légende locale ou un détail architectural remarquable du lieu. Réponds uniquement en JSON valide.",
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: 'Titre court et évocateur de la capsule (max 70 caractères).',
              },
              text: {
                type: Type.STRING,
                description:
                  'Récit fluide de 110 à 150 mots séparé en 2 courts paragraphes, agréable à écouter à voix haute.',
              },
              cue: {
                type: Type.STRING,
                description:
                  'Un détail concret à observer sur place ou en levant les yeux (1 phrase courte).',
              },
            },
            required: ['title', 'text', 'cue'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    if (!parsed.title || !parsed.text) {
      throw new Error('Réponse JSON incomplète');
    }
    res.json({
      title: String(parsed.title),
      text: String(parsed.text),
      cue: typeof parsed.cue === 'string' ? parsed.cue : '',
    });
  } catch (err) {
    handleApiError(res, err, 'Impossible de générer la capsule culturelle pour le moment.');
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Désactiver le cache proxy sur les routes API
  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'balade-alphabette' });
  });

  // BALADE : L'Oreille Locale (POST et GET acceptés pour résister aux redirections proxy)
  app.post('/api/balade', handleBaladeRequest);
  app.get('/api/balade', handleBaladeRequest);
  app.post('/api/curioz/balade', handleBaladeRequest);
  app.get('/api/curioz/balade', handleBaladeRequest);

  // Garantit qu'aucune route /api/* ne renvoie jamais index.html (<!doctype html>)
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Route API introuvable.' });
  });

  // Gestionnaire d'erreurs Express en JSON pour /api/*
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Balade Express API Error]', err);
    res.status(400).json({ error: 'Requête API invalide.' });
  });

  // Serve Vite middleware in dev or static dist in prod
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Balade — Alphabette prêt sur http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Erreur démarrage serveur:', err);
  process.exit(1);
});
