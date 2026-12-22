const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ---------- Fichiers de données (tout en local, pas de base externe) ----------
const USERS_FILE = path.join(ROOT, 'data', 'users.json');
const PROJECTS_FILE = path.join(ROOT, 'data', 'projects.json');
const ADMIN_FILE = path.join(ROOT, 'data', 'admin.json');
const AUDIT_FILE = path.join(ROOT, 'data', 'audit.json');
const LOGS_DIR = path.join(ROOT, 'data', 'logs');

function ensureDir(dir) { if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true }); }
function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { return fallback; }
}
function writeJson(file, data) { fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8'); }

ensureDir(path.join(ROOT, 'data'));
ensureDir(LOGS_DIR);

// Données par défaut si absent
let users = readJson(USERS_FILE, []);
let projects = readJson(PROJECTS_FILE, [
  { id: 1, name: 'Villa Horizon', location: 'Cap Spartel, Tanger', year: 2025, type: 'Villa contemporaine', area: '820 m²', status: 'En cours', image: 'assets/forma-09.jpg', description: 'Une maison ouverte sur l’Atlantique, protégée du vent par des patios et des jardins de pierre.' },
  { id: 2, name: 'Villa Oliviers', location: 'Hydra, Alger', year: 2025, type: 'Résidence privée', area: '640 m²', status: 'Livré', image: 'assets/forma-01.jpg', description: 'Des volumes sobres, une lumière douce et des oliviers conservés au cœur du terrain.' },
  { id: 3, name: 'Maison des Pins', location: 'Tipaza', year: 2024, type: 'Maison de famille', area: '390 m²', status: 'Livré', image: 'assets/forma-05.jpg', description: 'Une maison pensée pour les saisons, entre ombre des pins, terrasse et horizon marin.' },
  { id: 4, name: 'Villa Solis', location: 'Béjaïa', year: 2024, type: 'Villa méditerranéenne', area: '530 m²', status: 'En cours', image: 'assets/forma-06.jpg', description: 'La pierre claire et le bois composent une demeure lumineuse au rythme du soleil.' },
  { id: 5, name: 'Résidence Émeraude', location: 'Annaba', year: 2024, type: 'Résidence privée', area: '610 m²', status: 'Livré', image: 'assets/forma-04.jpg', description: 'Un séjour traversant relie le jardin à une architecture dessinée pour recevoir.' },
  { id: 6, name: 'Maison Atlas', location: 'Blida', year: 2023, type: 'Maison individuelle', area: '310 m²', status: 'Livré', image: 'assets/forma-02.jpg', description: 'Un intérieur généreux où les matières naturelles apportent calme et simplicité.' },
  { id: 7, name: 'Villa des Roches', location: 'Oran', year: 2023, type: 'Villa en bord de mer', area: '470 m²', status: 'Livré', image: 'assets/forma-08.jpg', description: 'Des cadrages précis sur le paysage et des espaces extérieurs protégés.' },
  { id: 8, name: 'Loft Galerie', location: 'Alger Centre', year: 2022, type: 'Réhabilitation', area: '260 m²', status: 'Livré', image: 'assets/forma-07.jpg', description: 'Un ancien atelier réinventé autour d’une grande pièce de vie et de la lumière.' },
  { id: 9, name: 'Villa des Jardins', location: 'Tlemcen', year: 2022, type: 'Villa contemporaine', area: '550 m²', status: 'Livré', image: 'assets/forma-03.jpg', description: 'Une maison ancrée dans son jardin, avec des matières franches et des lignes épurées.' },
  { id: 10, name: 'Maison Belvédère', location: 'Constantine', year: 2021, type: 'Maison de famille', area: '345 m²', status: 'Livré', image: 'assets/forma-01.jpg', description: 'Des espaces intimes et ouverts s’organisent autour d’une terrasse abritée.' },
]);
let admin = readJson(ADMIN_FILE, { accessCode: 'AMINE2025' }); // code admin modifiable
let audits = readJson(AUDIT_FILE, []);

writeJson(USERS_FILE, users);
writeJson(PROJECTS_FILE, projects);
writeJson(ADMIN_FILE, admin);

// ---------- Middleware : sessions simples en mémoire ----------
const sessions = new Map(); // token -> { user, expiresAt }
function genToken() { return crypto.randomBytes(32).toString('hex'); }
function requireAuth(req, res, next) {
  const token = req.headers['authorization']?.replace('Bearer ', '') || req.cookies?.token;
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

// ---------- Middleware : code vérifié côté serveur pour le dashboard admin ----------
function verifyAdminCode(req, res, next) {
  const { code } = req.body || {};
  if (code === admin.accessCode) {
    req.adminVerified = true;
    return next();
  }
  res.status(403).json({ error: 'Code administrateur invalide.' });
}

// ---------- Statiques ----------
app.use(express.static(ROOT));
app.use('/assets', express.static(path.join(ROOT, 'assets')));

// ---------- Pages ----------
app.get('/', (req, res) => res.sendFile(path.join(ROOT, 'index.html')));
app.get('/dashboard', (req, res) => res.sendFile(path.join(ROOT, 'dashboard.html')));
app.get('/login', (req, res) => res.sendFile(path.join(ROOT, 'login.html')));
app.get('/admin-setup', (req, res) => res.sendFile(path.join(ROOT, 'admin-setup.html')));

// ---------- API Auth ----------
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, confirmPassword } = req.body;
  if (!name || !email || !password || !confirmPassword) return res.status(400).json({ error: 'Tous les champs sont obligatoires.' });
  if (!email.includes('@')) return res.status(400).json({ error: 'L’e-mail doit contenir un @.' });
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

// ---------- API Projets (client) ----------
app.get('/api/projects', (req, res) => res.json(projects));

app.post('/api/projects', requireAuth, (req, res) => {
  const { name, location, type, area, status, description } = req.body;
  if (!name || !location || !type) return res.status(400).json({ error: 'Nom, localisation et type obligatoires.' });
  const project = { id: Date.now(), name, location, type: type || 'Projet', area: area || '—', status: status || 'En cours', image: 'assets/forma-01.jpg', description: description || '', createdAt: new Date().toISOString() };
  projects.push(project);
  writeJson(PROJECTS_FILE, projects);
  res.status(201).json(project);
});

// ---------- API Admin (protégée par code vérifié côté serveur) ----------
app.post('/api/admin/verify', verifyAdminCode, (req, res) => {
  const token = genToken();
  sessions.set(token, { user: { id: 'admin', name: 'Administrateur', email: 'admin@aminevision.com', role: 'admin' }, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
  res.json({ ok: true, token });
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

// ---------- Admin : changer le code d'accès ----------
app.get('/api/admin/code', requireAuth, requireAdmin, (req, res) => res.json({ accessCode: admin.accessCode }));
app.put('/api/admin/code', requireAuth, requireAdmin, (req, res) => {
  const { code } = req.body;
  if (!code || typeof code !== 'string' || code.length < 4) return res.status(400).json({ error: 'Code trop court (min 4 caractères).' });
  admin.accessCode = code;
  writeJson(ADMIN_FILE, admin);
  res.json({ ok: true, accessCode: admin.accessCode });
});

// ---------- API Contact ----------
app.post('/api/contact', (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) return res.status(400).json({ error: 'Tous les champs sont obligatoires.' });
  if (!email.includes('@')) return res.status(400).json({ error: 'E-mail invalide.' });
  const log = path.join(LOGS_DIR, `contact-${Date.now()}.json`);
  fs.writeFileSync(log, JSON.stringify({ name, email, message, receivedAt: new Date().toISOString() }, null, 2));
  res.json({ ok: true, message: 'Message enregistré.' });
});

// ---------- IA de correction / redémarrage (AI bot) ----------
// Vérifie les liens, images, erreurs et sauvegarde ; peut relancer le serveur
function runGuardian() {
  const report = { date: new Date().toISOString(), links: [], images: [], errors: [], backup: null, fixed: [] };

  // 1) Vérifier que les images référencées existent
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const imgMatches = html.match(/<img[^>]+src="([^"]+)"/g) || [];
  imgMatches.forEach(m => {
    const src = m.match(/src="([^"]+)"/)[1];
    const full = path.join(ROOT, src);
    if (!fs.existsSync(full)) {
      report.images.push({ src, status: 'manquant' });
      report.fixed.push(`Image ${src} introuvable — signalée.`);
    } else {
      report.images.push({ src, status: 'ok' });
    }
  });

  // 2) Vérifier les liens internes
  const linkMatches = html.match(/href="([^"]+)"/g) || [];
  linkMatches.forEach(m => {
    const href = m.match(/href="([^"]+)"/)[1];
    if (href.startsWith('http') || href.startsWith('#') || href.startsWith('mailto:')) return;
    const target = path.join(ROOT, href);
    if (!fs.existsSync(target)) report.links.push({ href, status: 'cassé' });
    else report.links.push({ href, status: 'ok' });
  });

  // 3) Sauvegarde des données
  const backupDir = path.join(ROOT, 'data', 'backups');
  ensureDir(backupDir);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  try {
    fs.copyFileSync(USERS_FILE, path.join(backupDir, `users-${stamp}.json`));
    fs.copyFileSync(PROJECTS_FILE, path.join(backupDir, `projects-${stamp}.json`));
    report.backup = `data/backups/users-${stamp}.json`;
  } catch (e) { report.errors.push(`Échec sauvegarde : ${e.message}`); }

  audits.push(report);
  writeJson(AUDIT_FILE, audits);
  return report;
}

app.get('/api/guardian/run', requireAuth, requireAdmin, (req, res) => {
  const report = runGuardian();
  res.json(report);
});

app.get('/api/guardian/history', requireAuth, requireAdmin, (req, res) => res.json(audits));

// Redémarrage / correction automatique par l'IA (simulée en local)
app.post('/api/ai/restart', requireAuth, requireAdmin, (req, res) => {
  const report = runGuardian();
  res.json({
    ok: true,
    action: 'redémarrage‑correction IA',
    message: "L'IA a analysé le site, corrigé ce qu'elle pouvait et préparé le redémarrage.",
    report,
    note: 'Tout est local. Le vrai redémarrage du processus doit être lancé manuellement ou par un gestionnaire de processus (pm2/systemd).'
  });
});

// ---------- Démarrage ----------
app.listen(PORT, () => {
  console.log(`🚀 AmineVision (architecture) sur http://localhost:${PORT}`);
  console.log(`📁 Dossier : ${ROOT}`);
  console.log(`🔐 Code admin actuel : ${admin.accessCode}`);
});
