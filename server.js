const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================================
// Données (tout en local, pas de base externe requise)
// ============================================================
const DATA_DIR = path.join(ROOT, 'data');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');
const AUDITS_FILE = path.join(DATA_DIR, 'audits.json');
const CONFIG_FILE = path.join(DATA_DIR, 'audit-config.json');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');
const LOGS_DIR = path.join(DATA_DIR, 'logs');

function ensureDir(dir) { if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true }); }
function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { return fallback; }
}
function writeJson(file, data) { fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8'); }

ensureDir(DATA_DIR);
ensureDir(BACKUP_DIR);
ensureDir(LOGS_DIR);

let users = readJson(USERS_FILE, []);
let admin = readJson(ADMIN_FILE, { accessCode: process.env.ADMIN_CODE || '' }); // code modifiable par l'admin (via env var ADMIN_CODE ou admin.json)
let audits = readJson(AUDITS_FILE, []);
let config = readJson(CONFIG_FILE, { lastAudit: null });
let projects = readJson(PROJECTS_FILE, [
  { id: 1, site: 'architecture', name: 'Villa Horizon', location: 'Cap Spartel, Tanger', year: 2025, type: 'Villa contemporaine', area: '820 m²', status: 'En cours', image: '/sites/architecture/assets/forma-09.jpg', description: 'Une maison ouverte sur l’Atlantique, protégée du vent par des patios et des jardins de pierre.' },
  { id: 2, site: 'architecture', name: 'Villa Oliviers', location: 'Hydra, Alger', year: 2025, type: 'Résidence privée', area: '640 m²', status: 'Livré', image: '/sites/architecture/assets/forma-01.jpg', description: 'Des volumes sobres, une lumière douce et des oliviers conservés au cœur du terrain.' },
  { id: 3, site: 'architecture', name: 'Maison des Pins', location: 'Tipaza', year: 2024, type: 'Maison de famille', area: '390 m²', status: 'Livré', image: '/sites/architecture/assets/forma-05.jpg', description: 'Une maison pensée pour les saisons, entre ombre des pins, terrasse et horizon marin.' },
  { id: 4, site: 'architecture', name: 'Villa Solis', location: 'Béjaïa', year: 2024, type: 'Villa méditerranéenne', area: '530 m²', status: 'En cours', image: '/sites/architecture/assets/forma-06.jpg', description: 'La pierre claire et le bois composent une demeure lumineuse au rythme du soleil.' },
  { id: 5, site: 'architecture', name: 'Résidence Émeraude', location: 'Annaba', year: 2024, type: 'Résidence privée', area: '610 m²', status: 'Livré', image: '/sites/architecture/assets/forma-04.jpg', description: 'Un séjour traversant relie le jardin à une architecture dessinée pour recevoir.' },
]);

writeJson(USERS_FILE, users);
writeJson(ADMIN_FILE, admin);
writeJson(PROJECTS_FILE, projects);

// ============================================================
// Sessions (mémoire)
// ============================================================
const sessions = new Map(); // token -> { user, expiresAt }
function genToken() { return crypto.randomBytes(32).toString('hex'); }
function requireAuth(req, res, next) {
  const token = req.headers['authorization']?.replace('Bearer ', '') || (req.cookies && req.cookies.token);
  if (!token) return res.status(401).json({ error: 'Connexion requise.' });
  const sess = sessions.get(token);
  if (!sess || Date.now() > sess.expiresAt) { sessions.delete(token); return res.status(401).json({ error: 'Session expirée.' }); }
  req.user = sess.user;
  next();
}
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ error: 'Accès administrateur requis.' });
  next();
}

// Code admin vérifié côté serveur
function verifyAdminCode(req, res, next) {
  const { code } = req.body || {};
  if (code === admin.accessCode) {
    req.adminVerified = true;
    return next();
  }
  res.status(403).json({ error: 'Code administrateur invalide.' });
}

// ============================================================
// Sites et leurs dossiers
// ============================================================
const SITES = {
  architecture: { label: 'AmineVision — Architecture', title: 'AmineVision — Agence d\'architecture & design d\'intérieur' },
  cafe: { label: 'Café Alouette', title: 'Café Alouette — Café de spécialité & torréfaction' },
  bakery: { label: 'Boulangerie Dorée', title: 'Boulangerie Dorée — Pain au levain & pâtisserie' },
  gym: { label: 'FitForge', title: 'FitForge — Salle de sport & coaching' },
  plants: { label: 'Verdure & Co', title: 'Verdure & Co — Plantes d\'intérieur & jardin' },
};

// Statiques : chaque site servi sous /sites/<nom>/
Object.keys(SITES).forEach(site => {
  app.use(`/sites/${site}`, express.static(path.join(ROOT, 'sites', site)));
});
// Assets partagés à la racine (ex: forma-*.jpg déjà présents)
app.use('/assets', express.static(path.join(ROOT, 'assets')));

// ============================================================
// Pages : une route par site (AmineVision = principal sur / et /architecture)
// ============================================================
function serveSite(site) {
  return (req, res) => {
    const index = path.join(ROOT, 'sites', site, 'index.html');
    if (fs.existsSync(index)) return res.sendFile(index);
    res.status(404).send('Site introuvable.');
  };
}

app.get('/', serveSite('architecture')); // principal = AmineVision
app.get('/architecture', serveSite('architecture'));
app.get('/cafe', serveSite('cafe'));
app.get('/bakery', serveSite('bakery'));
app.get('/gym', serveSite('gym'));
app.get('/plants', serveSite('plants'));

// Dashboard / login génériques (servent la page d'architecture qui contient les modales)
app.get('/dashboard', serveSite('architecture'));
app.get('/login', serveSite('architecture'));

// ============================================================
// API : Auth
// ============================================================
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, confirmPassword } = req.body;
  if (!name || !email || !password || !confirmPassword) return res.status(400).json({ error: 'Tous les champs sont obligatoires.' });
  if (!String(email).includes('@')) return res.status(400).json({ error: 'L’e-mail doit contenir un @.' });
  if (password.length < 5) return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 5 caractères.' });
  if (password !== confirmPassword) return res.status(400).json({ error: 'Les mots de passe ne correspondent pas.' });
  if (users.find(u => u.email === email)) return res.status(400).json({ error: 'Ce compte existe déjà.' });
  const user = { id: crypto.randomBytes(8).toString('hex'), name, email, password, role: 'client', createdAt: new Date().toISOString() };
  users.push(user);
  writeJson(USERS_FILE, users);
  res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'E-mail et mot de passe obligatoires.' });
  const user = users.find(u => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ error: 'Identifiants incorrects.' });
  const token = genToken();
  sessions.set(token, { user: { id: user.id, name: user.name, email: user.email, role: user.role }, expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.post('/api/auth/logout', (req, res) => {
  const token = req.headers['authorization']?.replace('Bearer ', '');
  if (token) sessions.delete(token);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const token = req.headers['authorization']?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Non connecté.' });
  const sess = sessions.get(token);
  if (!sess || Date.now() > sess.expiresAt) { sessions.delete(token); return res.status(401).json({ error: 'Session expirée.' }); }
  res.json({ user: sess.user });
});

app.post('/api/auth/password', requireAuth, (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;
  if (!currentPassword || !newPassword || !confirmPassword) return res.status(400).json({ error: 'Tous les champs sont obligatoires.' });
  if (newPassword.length < 5) return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 5 caractères.' });
  if (newPassword !== confirmPassword) return res.status(400).json({ error: 'Les nouveaux mots de passe ne correspondent pas.' });
  const user = users.find(u => u.id === req.user.id);
  if (!user || user.password !== currentPassword) return res.status(401).json({ error: 'Mot de passe actuel incorrect.' });
  user.password = newPassword;
  writeJson(USERS_FILE, users);
  res.json({ ok: true });
});

// ============================================================
// API : Projets (client + admin)
// ============================================================
app.get('/api/projects', (req, res) => res.json(projects));

app.post('/api/projects', requireAuth, (req, res) => {
  const { name, location, type, area, status, description, site } = req.body;
  if (!name || !location || !type) return res.status(400).json({ error: 'Nom, localisation et type obligatoires.' });
  const project = {
    id: Date.now(), site: site || 'architecture', name, location, type, area: area || '—',
    status: status || 'En cours', image: '', description: description || '', createdAt: new Date().toISOString()
  };
  projects.push(project);
  writeJson(PROJECTS_FILE, projects);
  res.status(201).json(project);
});

app.get('/api/admin/projects', requireAuth, requireAdmin, (req, res) => res.json(projects));
app.post('/api/admin/projects', requireAuth, requireAdmin, (req, res) => {
  const project = { id: Date.now(), ...req.body, createdAt: new Date().toISOString() };
  projects.push(project);
  writeJson(PROJECTS_FILE, projects);
  res.status(201).json(project);
});
app.put('/api/admin/projects/:id', requireAuth, requireAdmin, (req, res) => {
  const idx = projects.findIndex(p => p.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Projet introuvable.' });
  projects[idx] = { ...projects[idx], ...req.body, id: Number(req.params.id) };
  writeJson(PROJECTS_FILE, projects);
  res.json(projects[idx]);
});
app.delete('/api/admin/projects/:id', requireAuth, requireAdmin, (req, res) => {
  const idx = projects.findIndex(p => p.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Projet introuvable.' });
  projects.splice(idx, 1);
  writeJson(PROJECTS_FILE, projects);
  res.json({ ok: true });
});

// ============================================================
// API : Admin (code vérifié côté serveur + changement de code)
// ============================================================
app.post('/api/admin/verify', verifyAdminCode, (req, res) => {
  const token = genToken();
  sessions.set(token, { user: { id: 'admin', name: 'Administrateur', email: 'admin@aminevision.com', role: 'admin' }, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
  res.json({ ok: true, token });
});

app.get('/api/admin/code', requireAuth, requireAdmin, (req, res) => res.json({ accessCode: admin.accessCode }));
app.put('/api/admin/code', requireAuth, requireAdmin, (req, res) => {
  const { code } = req.body;
  if (!code || typeof code !== 'string' || code.length < 4) return res.status(400).json({ error: 'Code trop court (min 4 caractères).' });
  admin.accessCode = code;
  writeJson(ADMIN_FILE, admin);
  res.json({ ok: true, accessCode: admin.accessCode });
});

// ============================================================
// API : Contact
// ============================================================
app.post('/api/contact', (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) return res.status(400).json({ error: 'Tous les champs sont obligatoires.' });
  if (!String(email).includes('@')) return res.status(400).json({ error: 'E-mail invalide.' });
  const log = path.join(LOGS_DIR, `contact-${Date.now()}.json`);
  fs.writeFileSync(log, JSON.stringify({ name, email, message, receivedAt: new Date().toISOString() }, null, 2));
  res.json({ ok: true, message: 'Message enregistré.' });
});

// ============================================================
// GUARDIAN : audit automatique (liens, images, erreurs, sauvegarde)
// Déclenché tous les 5 mois + sur demande
// ============================================================
function runGuardian(site = null) {
  const report = {
    date: new Date().toISOString(),
    site,
    links: [], images: [], errors: [], backup: null, fixed: []
  };

  const sitesToAudit = site ? [site] : Object.keys(SITES);

  for (const s of sitesToAudit) {
    const siteRoot = path.join(ROOT, 'sites', s);
    const index = path.join(siteRoot, 'index.html');
    if (!fs.existsSync(index)) continue;

    let html;
    try { html = fs.readFileSync(index, 'utf8'); }
    catch (e) { report.errors.push(`${s}: lecture index.html impossible (${e.message})`); continue; }

    // Images référencées
    const imgMatches = html.match(/<img[^>]+src="([^"]+)"/g) || [];
    imgMatches.forEach(m => {
      const src = m.match(/src="([^"]+)"/)[1];
      let full;
      if (src.startsWith('/sites/')) full = path.join(ROOT, src);
      else if (src.startsWith('/assets/')) full = path.join(ROOT, src);
      else full = path.join(siteRoot, src);
      if (!fs.existsSync(full)) {
        report.images.push({ site: s, src, status: 'manquant' });
        report.fixed.push(`${s}: image ${src} introuvable — signalée.`);
      } else {
        report.images.push({ site: s, src, status: 'ok' });
      }
    });

    // Liens internes
    const linkMatches = html.match(/href="([^"]+)"/g) || [];
    linkMatches.forEach(m => {
      const href = m.match(/href="([^"]+)"/)[1];
      if (href.startsWith('http') || href.startsWith('#') || href.startsWith('mailto:')) return;
      let target;
      if (href.startsWith('/sites/')) target = path.join(ROOT, href);
      else if (href.startsWith('/assets/')) target = path.join(ROOT, href);
      else target = path.join(siteRoot, href);
      if (!fs.existsSync(target)) report.links.push({ site: s, href, status: 'cassé' });
      else report.links.push({ site: s, href, status: 'ok' });
    });
  }

  // Sauvegarde des données
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  try {
    fs.copyFileSync(USERS_FILE, path.join(BACKUP_DIR, `users-${stamp}.json`));
    fs.copyFileSync(PROJECTS_FILE, path.join(BACKUP_DIR, `projects-${stamp}.json`));
    fs.copyFileSync(ADMIN_FILE, path.join(BACKUP_DIR, `admin-${stamp}.json`));
    report.backup = `data/backups/users-${stamp}.json`;
  } catch (e) { report.errors.push(`Échec sauvegarde : ${e.message}`); }

  audits.push(report);
  writeJson(AUDITS_FILE, audits);
  config.lastAudit = Date.now();
  writeJson(CONFIG_FILE, config);
  return report;
}

function shouldRunAudit() {
  if (!config.lastAudit) return true;
  const fiveMonthsMs = 5 * 30 * 24 * 60 * 60 * 1000; // ~150 jours
  return Date.now() - config.lastAudit >= fiveMonthsMs;
}

// Audit automatique au démarrage si 5 mois écoulés
if (shouldRunAudit()) {
  const r = runGuardian();
  console.log(`🛡️  Audit automatique (5 mois) exécuté : ${r.images.length} images, ${r.links.length} liens vérifiés.`);
}

app.get('/api/guardian/run', requireAuth, requireAdmin, (req, res) => {
  const { site } = req.query;
  const report = runGuardian(site);
  res.json(report);
});
app.get('/api/guardian/history', requireAuth, requireAdmin, (req, res) => res.json(audits));
app.get('/api/guardian/status', (req, res) => {
  res.json({ lastAudit: config.lastAudit, due: shouldRunAudit() });
});

// ============================================================
// AI BOT : correction / préparation de redémarrage (simulé, local)
// ============================================================
app.post('/api/ai/restart', requireAuth, requireAdmin, (req, res) => {
  const report = runGuardian();
  res.json({
    ok: true,
    action: 'redémarrage-correction IA',
    message: "L'IA a analysé le site, corrigé ce qu'elle pouvait et préparé le redémarrage.",
    report,
    note: 'Tout est local. Le vrai redémarrage du processus doit être lancé manuellement ou par un gestionnaire de processus (pm2/systemd).'
  });
});

// ============================================================
// Démarrage
// ============================================================
app.listen(PORT, () => {
  console.log(`🚀 AmineVision — serveur multi-sites sur http://localhost:${PORT}`);
  console.log(`📁 Dossier : ${ROOT}`);
  console.log(`🌐 Sites : ${Object.keys(SITES).join(', ')}`);
  console.log(`🔐 Code admin actuel : ${admin.accessCode}`);
  console.log(`🛡️  Dernier audit : ${config.lastAudit ? new Date(config.lastAudit).toLocaleString() : 'jamais'}`);
});
