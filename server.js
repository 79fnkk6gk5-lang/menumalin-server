// server.js
// Petit serveur intermédiaire entre ton app mobile et l'API Anthropic.
// Sa seule mission : garder ta vraie clé API secrète (jamais dans l'app),
// et transmettre les demandes de génération.
//
// Installation :
//   npm install
//   ANTHROPIC_API_KEY=ta_cle npm start
//
// Récupère ta clé sur console.anthropic.com (Settings > API Keys).
// C'est un abonnement séparé de Claude.ai, facturé à l'usage.

import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
// Modèle actuel recommandé pour un usage API classique (différent de l'alias
// interne "claude-sonnet-4-6" utilisé uniquement à l'intérieur des artefacts Claude.ai).
const MODEL = 'claude-sonnet-5';

if (!ANTHROPIC_API_KEY) {
  console.warn('ATTENTION : ANTHROPIC_API_KEY manquante. Définis-la dans tes variables d\'environnement avant de déployer.');
}

app.get('/', (req, res) => {
  res.send('Serveur MenuMalin — en ligne.');
});

app.post('/api/generate', async (req, res) => {
  const { system, user, max_tokens } = req.body || {};
  if (!user) {
    return res.status(400).json({ error: 'Le champ "user" est requis.' });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: max_tokens || 1000,
        system,
        messages: [{ role: 'user', content: user }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: errText });
    }

    const data = await response.json();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: 'Échec de la génération.' });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Serveur démarré sur le port ${port}`));
