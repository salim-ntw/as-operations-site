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
  fr: '+33 7 49 84 74 10',
  dz: '+213 6 55 73 93 26',
  mail: 'ahcenesahki@as-operation.com',
  instagram: 'asoperations',
  tiktok: 'asoperations',
  linkedin: 'company/asoperations'
};
```

Le footer, la fenêtre « Parlons projet » et les liens WhatsApp se mettent à jour automatiquement.

## Bilingue EN / FR

Le site est **en anglais par défaut**. Un bouton « FR / EN » dans la barre de navigation bascule EN ⇄ FR (et réciproquement).

- Tous les textes (page, démo ERP, méthode, formulaire, message prérempli WhatsApp) vivent dans le dictionnaire `STR` en haut du `<script>` de `index.html` : chaque clé a une entrée `en:` et une entrée `fr:`.
- Le texte repéré en HTML via `data-i18n="clé"` (texte simple), `data-i18n-html="clé"` (contient du balisage) et `data-i18n-attr="attribut:clé"` (aria-label, placeholder…).
- Le choix est mémorisé dans `localStorage` (`as-lang`), appliqué dès l'ouverture de la page ; sans choix, c'est l'anglais.
- Les emails envoyés par `/api/contact` restent en français côté serveur (`server.js`), quel que soit le choix du visiteur.

## Modifier la scène 3D

```bash
npm install
npm run build:3d   # recompile src/lap3d/main.js -> lap3d.js
```

## Mettre en ligne

### Dokploy (conteneur Docker)

Le dépôt contient tout ce qu'il faut : un `Dockerfile` qui sert le site et l'API du formulaire (`/api/contact`) dans un seul conteneur Node.

1. Dans Dokploy, créer une application de type **Docker Compose** (ou « Application ») à partir du repo GitHub (`salim-ntw/as-operations-site`).
2. Renseigner les variables d'environnement (voir `.env.example`) : `MAIL_TO`, `MAIL_FROM` et **soit** `SMTP_HOST/PORT/USER/PASS`, **soit** `RESEND_API_KEY`. Optionnel : `WA_TOKEN`, `WA_PHONE_ID`, `WA_TO` (WhatsApp Cloud API) et `WA_FALLBACK` (numéro WhatsApp France en digits, ex. `33612345678`).
3. Exposer le port interne `3000` et brancher le domaine.

Comportement du formulaire :

- **Par email** : la demande est envoyée sur `MAIL_TO` (SMTP ou Resend).
- **Envoyer sur WhatsApp** : la demande arrive aussi par email, et le chat WhatsApp prérempli s'ouvre côté visiteur (aucune config requise). Si l'API Cloud de Meta est configurée, l'équipe reçoit en plus un message WhatsApp.
- **Sans configuration email** : l'API répond une erreur claire et le site retombe sur les liens directs (`mailto:` / `wa.me`) comme avant — rien ne casse.

### Hébergement statique (GitHub Pages, Hostinger, Netlify…)

Le site reste déployable tel quel :

- **GitHub Pages** : Settings → Pages → Source « Deploy from a branch » → `main` / `(root)`.
- **Hostinger, OVH, Netlify, Vercel…** : envoyer le contenu du dossier tel quel (pas de build nécessaire).

Sans API, le formulaire retombe automatiquement sur les liens directs WhatsApp / email.

## À faire

- [ ] Remplacer les coordonnées d'exemple par les vraies
- [ ] Pages « Mentions légales » et « Confidentialité »
- [ ] Nom de domaine
