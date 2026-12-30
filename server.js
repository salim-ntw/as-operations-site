// AS Operations — serveur : site statique + API « projet demande » (email + WhatsApp)
// Dokploy : un seul conteneur, PORT est fourni par la plateforme.
import http from 'node:http';
import sirv from 'sirv';
import nodemailer from 'nodemailer';

const PORT = Number(process.env.PORT || 3000);

// --- Destinataire des demandes ---
const MAIL_TO = process.env.MAIL_TO || 'contact@as-operation.com';

// --- Email : SMTP (nodemailer) ou Resend (API) — l'un des deux doit être configuré ---
const smtpReady = !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
const transporter = smtpReady ? nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === '1' || Number(process.env.SMTP_PORT || 587) === 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
}) : null;
const resendReady = !!process.env.RESEND_API_KEY;
const MAIL_FROM = process.env.MAIL_FROM || process.env.SMTP_USER || '';

// --- WhatsApp (optionnel) : Cloud API — envoie la demande directement à l'équipe.
//     Business-initiés : message texte libre uniquement dans la fenêtre 24 h, sinon
//     template approuvé (WA_TEMPLATE). Sans config, le site ouvre le chat wa.me
//     prérempli côté visiteur (WA_FALLBACK) ---
const WA_TOKEN = process.env.WA_TOKEN || '';
const WA_PHONE_ID = process.env.WA_PHONE_ID || '';
const WA_TO = (process.env.WA_TO || '').replace(/\D/g, '');
const WA_TEMPLATE = process.env.WA_TEMPLATE || '';
const WA_LANG = process.env.WA_LANG || 'fr';
const WA_API = process.env.WA_API_VERSION || 'v22.0';
const WA_FALLBACK = (process.env.WA_FALLBACK || '').replace(/\D/g, '');
let lastContact = '';

// --- Anti-spam : 5 demandes max par IP et par 10 minutes ---
const hits = new Map();
const RATE_MAX = 5, RATE_MS = 10 * 60 * 1000;
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < RATE_MS);
  list.push(now);
  hits.set(ip, list);
  return list.length > RATE_MAX;
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

// Rejette les fichiers de config du dépôt : seul le site est servi.
const blocked = /^\/(package(-lock)?\.json|server\.js|README\.md|Dockerfile|\.dockerignore|src|node_modules)(\/|$)/;
const serve = sirv('.', {
  dev: false,
  gzip: true,
  maxAge: 3600,
  setHeaders: (res, pathname) => {
    // média : cache long et immutable (noms de fichiers jamais modifiés à chaud) ;
    // HTML : pas de cache pour déployer les mises à jour immédiatement.
    const media = /\.(mp4|jpe?g|png|webp|avif|svg|ico|woff2?)$/.test(pathname);
    res.setHeader('Cache-Control',
      pathname === '/' || pathname === '/index.html' ? 'no-cache'
        : media ? 'public, max-age=2592000, immutable' : 'public, max-age=3600');
  }
});

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > 32e3) { reject(Object.assign(new Error('too large'), { code: 413 })); return req.destroy(); }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const limit = (v, n) => (v || '').toString().trim().slice(0, n);

async function sendMail(subject, text) {
  if (resendReady) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: MAIL_FROM, to: [MAIL_TO], reply_to: lastContact, subject, text })
    });
    if (!r.ok) throw new Error(`resend ${r.status}: ${await r.text()}`);
    return;
  }
  await transporter.sendMail({ from: MAIL_FROM, to: MAIL_TO, replyTo: lastContact, subject, text });
}

function sendWhatsApp(templateParams) {
  const body = WA_TEMPLATE && templateParams
    ? {
        messaging_product: 'whatsapp',
        to: WA_TO,
        type: 'template',
        template: {
          name: WA_TEMPLATE,
          language: { code: WA_LANG },
          components: [{ type: 'body', parameters: templateParams.map(text => ({ type: 'text', text: text || '—' })) }]
        }
      }
    : { messaging_product: 'whatsapp', to: WA_TO, type: 'text', text: { body: templateParams.join('\n') } };
  return fetch(`https://graph.facebook.com/${WA_API}/${WA_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${WA_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }).then(async r => {
    if (!r.ok) throw new Error(`whatsapp ${r.status}: ${await r.text()}`);
  });
}

async function handleContact(req, res) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress || '?';
  if (rateLimited(ip)) return sendJson(res, 429, { error: 'Trop de messages envoyés. Réessayez plus tard.' });

  let b;
  try {
    const raw = await readBody(req);
    b = JSON.parse(raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw);
  } catch (e) {
    return sendJson(res, e.code || 400, { error: 'Requête invalide.' });
  }

  const via = b.via === 'mail' ? 'mail' : 'wa';
  const nom = limit(b.nom, 120), co = limit(b.co, 160), ent = limit(b.ent, 160);
  const besoin = limit(b.besoin, 60), msg = limit(b.msg, 4000);
  if (!nom || !co) return sendJson(res, 400, { error: 'Indiquez votre nom et votre e-mail ou téléphone.' });
  lastContact = co;

  const waText = `Projet : ${besoin}\nNom : ${nom}${ent ? `\nEntreprise : ${ent}` : ''}\nContact : ${co}\n\n${msg || '(sans message)'}`;
  const mailText = `Nouvelle demande via le site asoperations.fr\n\nBesoin : ${besoin}\nNom : ${nom}\nEntreprise : ${ent || '—'}\nContact : ${co}\nCanal choisi : ${via === 'mail' ? 'Email' : 'WhatsApp'}\n\nMessage :\n${msg || '(sans message)'}`;
  const mailSubject = `Projet : ${besoin} — ${nom}`;

  let mailOk = false, waOk = false, waError = null;
  const mailConfigured = smtpReady || resendReady;

  if (mailConfigured && MAIL_FROM) {
    try { await sendMail(mailSubject, mailText); mailOk = true; }
    catch (e) { console.error('mail:', e.message); }
  } else {
    console.error('config: ni SMTP_* ni RESEND_API_KEY — la demande ne peut pas être envoyée.');
  }

  if (via === 'wa') {
    if (WA_TOKEN && WA_PHONE_ID && WA_TO) {
      // Template approuvé si configuré (envoi toujours possible), sinon message texte
      // (fonctionne si le destinataire a écrit au numéro dans les 24 dernières heures).
      const params = WA_TEMPLATE ? [nom, ent, besoin, co, msg] : null;
      try { await sendWhatsApp(params); waOk = true; }
      catch (e) { console.error('whatsapp:', e.message); }
    }
  }

  // Pour WhatsApp : on redirige le visiteur vers son chat prérempli quand aucun
  // envoi n'a abouti (Cloud API absente ou en erreur) — ça marche sans Meta.
  const redirect = via === 'wa' && !waOk && WA_FALLBACK
    ? `https://wa.me/${WA_FALLBACK}?text=${encodeURIComponent(waText)}`
    : undefined;

  if ((via === 'mail' && !mailOk) || (via === 'wa' && !mailOk && !waOk && !redirect)) {
    const unconfigured = !smtpReady || !MAIL_FROM;
    console.error(unconfigured
      ? 'config: envoyeur email absent (renseigne SMTP_HOST/PORT/USER/PASS dans Dokploy)'
      : 'config ok mais envoi en echec — voir log mail ci-dessus');
    return sendJson(res, 503, { error: unconfigured
      ? `Le service email n'est pas encore configuré sur le serveur. Écrivez-nous directement à ${MAIL_TO} — réponse rapide.`
      : 'Envoi impossible pour le moment. Réessayez, ou contactez-nous directement.' });
  }

  sendJson(res, 200, { ok: true, redirect, sent: waOk });
}

http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    const path = req.url.split('?')[0];
    if (req.method === 'GET' && req.url === '/health') return sendJson(res, 200, { ok: true });
    if (blocked.test(path)) return sendJson(res, 404, { error: 'Introuvable.' });
    if (req.method === 'POST' && path === '/api/contact') return await handleContact(req, res);
    return serve(req, res);
  } catch (e) {
    console.error(e);
    sendJson(res, 500, { error: 'Erreur interne.' });
  }
}).listen(PORT, () => {
  console.log(`as-operations-site sur http://0.0.0.0:${PORT}`);
  if (!smtpReady && !resendReady) console.warn('⚠ Aucune config email — renseigne SMTP_* ou RESEND_API_KEY + MAIL_FROM');
});
