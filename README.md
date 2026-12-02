# AS Operations — site vitrine

Site d'AS Operations : logiciels sur mesure, ERP & CRM, fidélité digitale et IA pour les commerces et les entreprises (France & Algérie).

## Contenu

| Fichier | Rôle |
|---|---|
| `index.html` | Toute la page (HTML, CSS et JavaScript dans un seul fichier) |
| `lap3d.js` | MacBook 3D (three.js) avec la démo ERP jouable, déjà compilé |
| `hero-1080.mp4`, `hero-720.mp4`, `poster.jpg` | Vidéo d'en-tête (720p servi sur mobile) |
| `v-*.mp4`, `v-*.jpg` | Vidéos de la section « Ce que nous construisons » (Mixkit, licence gratuite usage commercial) |
| `logo-aso.png`, `logo-as-mark.png` | Logo complet et monogramme « AS » de la barre de navigation |
| `brand/` | Logo en haute définition, fond transparent |
| `src/lap3d/main.js` | Source de la scène 3D |

## Lancer en local

Le site est statique : il suffit de servir le dossier.

```bash
npx serve .
# ou
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000. (Ouvrir `index.html` directement fonctionne aussi, sauf quelques textures 3D.)

## Modifier les coordonnées

Tous les contacts (téléphones France et Algérie, email, Instagram, TikTok, LinkedIn) se changent à **un seul endroit** dans `index.html` :

```js
const CONTACT = {
  fr: '+33 6 00 00 00 00',
  dz: '+213 5 00 00 00 00',
  mail: 'contact@asoperations.fr',
  instagram: 'asoperations',
  tiktok: 'asoperations',
  linkedin: 'company/asoperations'
};
```

Le footer, la fenêtre « Parlons projet » et les liens WhatsApp se mettent à jour automatiquement.

## Modifier la scène 3D

```bash
npm install
npm run build:3d   # recompile src/lap3d/main.js -> lap3d.js
```

## Mettre en ligne

- **GitHub Pages** : Settings → Pages → Source « Deploy from a branch » → `main` / `(root)`.
- **Hostinger, OVH, Netlify, Vercel…** : envoyer le contenu du dossier tel quel (pas de build nécessaire).

## À faire

- [ ] Remplacer les coordonnées d'exemple par les vraies
- [ ] Pages « Mentions légales » et « Confidentialité »
- [ ] Nom de domaine
