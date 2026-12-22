/* ============================================================
   AmineVision — Architecture (site principal)
   Frontend : routeur, auth, contact, projets, admin, audit IA
   ============================================================ */

const API = 'http://localhost:3000/api';

let authMode = 'signin'; // 'signin' | 'signup' | 'changepw'
let token = null;
let user = null;

// ---------- Éléments DOM ----------
const views = document.querySelectorAll('.page-view');
const navLinks = document.querySelectorAll('.main-nav a, #menuWrap a[href^="#"]');
const authDialog = document.getElementById('authDialog');
const passwordDialog = document.getElementById('passwordDialog');
const projectDialog = document.getElementById('projectDialog');
const authForm = document.getElementById('authForm');
const authTitle = document.getElementById('authTitle');
const authIntro = document.getElementById('authIntro');
const authSubmit = document.getElementById('authSubmit');
const authSwitch = document.getElementById('authSwitch');
const authNameField = document.getElementById('authNameField');
const authConfirmField = document.getElementById('authConfirmField');
const authError = document.getElementById('authError');
const passwordHint = document.getElementById('passwordHint');

const authHeaderButton = document.getElementById('authHeaderButton');
const menuDashboard = document.getElementById('menuDashboard');
const menuSignin = document.getElementById('menuSignin');
const menuSignup = document.getElementById('menuSignup');
const logoutButton = document.getElementById('logoutButton');
const changePasswordButton = document.getElementById('changePasswordButton');
const userPill = document.getElementById('userPill');

// ---------- Initialisation ----------
document.getElementById('year').textContent = new Date().getFullYear();

// Fermeture des dialogs au clic sur le fond / bouton close
document.querySelectorAll('dialog').forEach(d => {
  d.addEventListener('click', (e) => {
    if (e.target === d) d.close();
  });
  d.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => d.close());
  });
});

// ---------- Utilitaires ----------
function show(id) {
  views.forEach(v => v.classList.remove('active'));
  const v = document.getElementById('view-' + id);
  if (v) v.classList.add('active');
  // Mise à jour active sur les liens
  document.querySelectorAll('a[data-route], a[href^="#"]').forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === '#' + id || a.dataset.route === id);
  });
  window.scrollTo(0, 0);
}

function router(id) {
  if (id === 'dashboard' && !isLoggedIn()) {
    openAuth('signin');
    return;
  }
  show(id);
  if (id === 'dashboard') loadDashboard();
  if (id === 'projets') loadProjects();
}

function toggleMenu() {
  const wrap = document.getElementById('menuWrap');
  const expanded = wrap.classList.toggle('hidden');
  document.getElementById('menuToggle').setAttribute('aria-expanded', String(!expanded));
}
function closeMenu() {
  document.getElementById('menuWrap').classList.add('hidden');
  document.getElementById('menuToggle').setAttribute('aria-expanded', 'false');
}

function toast(msg, type = 'ok') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show ' + (type === 'error' ? 'error' : '');
  setTimeout(() => { t.classList.remove('show'); }, 3000);
}

function isLoggedIn() { return !!token && !!user; }

// ---------- État auth UI ----------
function updateAuthUI() {
  if (isLoggedIn()) {
    authHeaderButton.textContent = 'Mon compte';
    authHeaderButton.onclick = () => { openAuth('changepw'); };
    menuDashboard.classList.remove('hidden');
    menuSignin.classList.add('hidden');
    menuSignup.classList.add('hidden');
    logoutButton.classList.remove('hidden');
    changePasswordButton.classList.remove('hidden');
    userPill.classList.remove('hidden');
    userPill.textContent = '👤 ' + (user && user.name ? user.name : 'Utilisateur');
  } else {
    authHeaderButton.textContent = 'Se connecter';
    authHeaderButton.onclick = () => openAuth('signin');
    menuDashboard.classList.add('hidden');
    menuSignin.classList.remove('hidden');
    menuSignup.classList.remove('hidden');
    logoutButton.classList.add('hidden');
    changePasswordButton.classList.add('hidden');
    userPill.classList.add('hidden');
    userPill.textContent = '';
  }
}

// ---------- Dialogs auth ----------
function openAuth(mode) {
  authMode = mode;
  authDialog.showModal();
  authError.classList.add('hidden');
  authError.textContent = '';

  if (mode === 'signup') {
    authTitle.textContent = 'Créer un compte';
    authIntro.textContent = 'Inscrivez-vous à AmineVision.';
    authNameField.classList.remove('hidden');
    authConfirmField.classList.remove('hidden');
    authSubmit.textContent = 'Créer mon compte';
    authSwitch.innerHTML = 'Déjà un compte ? <button type="button" data-auth-mode="signin" onclick="openAuth(\'signin\')">Se connecter</button>';
    passwordHint.textContent = 'Mot de passe : au moins 5 caractères.';
  } else if (mode === 'changepw') {
    authDialog.close();
    passwordDialog.showModal();
    document.getElementById('passwordForm').reset();
    document.getElementById('passwordError').classList.add('hidden');
    return;
  } else {
    authTitle.textContent = 'Connexion';
    authIntro.textContent = 'Connectez-vous à votre espace AmineVision.';
    authNameField.classList.add('hidden');
    authConfirmField.classList.add('hidden');
    authSubmit.textContent = 'Se connecter →';
    authSwitch.innerHTML = 'Pas encore de compte ? <button type="button" data-auth-mode="signup" onclick="openAuth(\'signup\')">Créer un compte</button>';
    passwordHint.textContent = '';
  }
}

// Inscription / Connexion
authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  authError.classList.add('hidden');
  const name = document.getElementById('authName').value.trim();
  const email = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPassword').value;
  const confirmPassword = document.getElementById('authConfirm').value;

  // Validation côté client (complète la validation serveur)
  if (!email.includes('@')) { showAuthError('L’e-mail doit contenir un @.'); return; }
  if (password.length < 5) { showAuthError('Le mot de passe doit contenir au moins 5 caractères.'); return; }
  if (authMode === 'signup') {
    if (!name) { showAuthError('Le nom est obligatoire.'); return; }
    if (password !== confirmPassword) { showAuthError('Les mots de passe ne correspondent pas.'); return; }
    try {
      const r = await fetch(API + '/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, confirmPassword })
      });
      const data = await r.json();
      if (!r.ok) { showAuthError(data.error || 'Échec de l’inscription.'); return; }
      toast('Compte créé. Vous pouvez vous connecter.');
      openAuth('signin');
    } catch (err) { showAuthError('Erreur réseau.'); }
  } else {
    try {
      const r = await fetch(API + '/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await r.json();
      if (!r.ok) { showAuthError(data.error || 'Identifiants incorrects.'); return; }
      token = data.token;
      user = data.user;
      localStorage.setItem('av_token', token);
      updateAuthUI();
      authDialog.close();
      toast('Bonjour ' + (user.name || '') + ' !');
      router('dashboard');
    } catch (err) { showAuthError('Erreur réseau.'); }
  }
});

function showAuthError(msg) {
  authError.textContent = msg;
  authError.classList.remove('hidden');
}

// Déconnexion
async function handleLogout() {
  try { await fetch(API + '/auth/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + token } }); } catch {}
  token = null; user = null;
  localStorage.removeItem('av_token');
  updateAuthUI();
  toast('Déconnecté.');
  router('accueil');
  closeMenu();
}

async function handleChangePassword() {
  const form = document.getElementById('passwordForm');
  const err = document.getElementById('passwordError');
  err.classList.add('hidden');
  const currentPassword = document.getElementById('pwCurrent').value;
  const newPassword = document.getElementById('pwNew').value;
  const confirmPassword = document.getElementById('pwConfirm').value;
  if (!currentPassword || !newPassword || !confirmPassword) { err.textContent = 'Tous les champs sont obligatoires.'; err.classList.remove('hidden'); return; }
  if (newPassword.length < 5) { err.textContent = 'Le nouveau mot de passe doit contenir au moins 5 caractères.'; err.classList.remove('hidden'); return; }
  if (newPassword !== confirmPassword) { err.textContent = 'Les mots de passe ne correspondent pas.'; err.classList.remove('hidden'); return; }
  try {
    const r = await fetch(API + '/auth/password', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ currentPassword, newPassword, confirmPassword })
    });
    const data = await r.json();
    if (!r.ok) { err.textContent = data.error || 'Échec.'; err.classList.remove('hidden'); return; }
    toast('Mot de passe modifié.');
    passwordDialog.close();
  } catch { err.textContent = 'Erreur réseau.'; err.classList.remove('hidden'); }
}

document.getElementById('passwordForm').addEventListener('submit', (e) => {
  e.preventDefault(); handleChangePassword();
});

// Restauration session au chargement
(async () => {
  const stored = localStorage.getItem('av_token');
  if (stored) {
    token = stored;
    try {
      const r = await fetch(API + '/auth/me', { headers: { Authorization: 'Bearer ' + token } });
      if (r.ok) { user = (await r.json()).user; }
      else { token = null; localStorage.removeItem('av_token'); }
    } catch { token = null; }
  }
  updateAuthUI();
  router('accueil');
})();

// ---------- Contact ----------
document.getElementById('contactMessageForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const feedback = document.getElementById('contactFeedback');
  feedback.classList.add('hidden');
  const name = document.getElementById('contactName').value.trim();
  const email = document.getElementById('contactEmail').value.trim();
  const message = document.getElementById('contactMessage').value.trim();
  if (!email.includes('@')) { feedback.textContent = 'E-mail invalide.'; feedback.className = 'form-feedback error'; feedback.classList.remove('hidden'); return; }
  try {
    const r = await fetch(API + '/contact', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, message })
    });
    const data = await r.json();
    if (!r.ok) { feedback.textContent = data.error || 'Échec.'; feedback.className = 'form-feedback error'; feedback.classList.remove('hidden'); return; }
    feedback.textContent = 'Message envoyé avec succès.';
    feedback.className = 'form-feedback';
    feedback.classList.remove('hidden');
    document.getElementById('contactMessageForm').reset();
  } catch { feedback.textContent = 'Erreur réseau.'; feedback.className = 'form-feedback error'; feedback.classList.remove('hidden'); }
});

// ---------- Projets ----------
async function loadProjects() {
  const featured = document.getElementById('featuredProjects');
  const grid = document.getElementById('portfolioGrid');
  featured.innerHTML = '<p>Chargement…</p>';
  grid.innerHTML = '';
  try {
    const r = await fetch(API + '/projects');
    const projects = await r.json();
    if (!projects || projects.length === 0) {
      featured.innerHTML = '<p>Aucun projet pour le moment.</p>';
      return;
    }
    // Projet mis en avant (le premier)
    const p0 = projects[0];
    featured.innerHTML = `
      <article>
        <img src="${p0.image || '/assets/forma-09.jpg'}" alt="${escapeHtml(p0.name)}" loading="lazy">
        <div>
          <h3>${escapeHtml(p0.name)}</h3>
          <p>${escapeHtml(p0.description || '')}</p>
          <div class="meta">${escapeHtml(p0.location)} • ${escapeHtml(p0.area)} • ${escapeHtml(p0.status)}</div>
        </div>
      </article>`;
    // Grille du reste
    projects.slice(1).forEach(p => {
      grid.innerHTML += `
        <div class="card">
          <img src="${p.image || '/assets/forma-01.jpg'}" alt="${escapeHtml(p.name)}" loading="lazy">
          <div class="card-body">
            <h3>${escapeHtml(p.name)}</h3>
            <span class="place">${escapeHtml(p.location)}</span>
            <span class="status">${escapeHtml(p.status)}</span>
            <p style="font-size:0.95rem;color:var(--text-muted);margin-top:0.5rem;">${escapeHtml(p.area)}</p>
          </div>
        </div>`;
    });
  } catch (err) {
    featured.innerHTML = '<p>Impossible de charger les projets.</p>';
  }
}

function escapeHtml(t) {
  if (t == null) return '';
  return String(t).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;" }[c]));
}

// ---------- Ajouter un projet (dashboard) ----------
document.getElementById('addProjectButton').addEventListener('click', () => {
  if (!isLoggedIn()) { openAuth('signin'); return; }
  projectDialog.showModal();
  document.getElementById('projectForm').reset();
  document.getElementById('projectError').classList.add('hidden');
});

document.getElementById('cancelProject').addEventListener('click', () => projectDialog.close());

document.getElementById('projectForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = document.getElementById('projectError');
  err.classList.add('hidden');
  const body = {
    name: document.getElementById('pName').value.trim(),
    location: document.getElementById('pLoc').value.trim(),
    type: document.getElementById('pType').value.trim(),
    area: document.getElementById('pArea').value.trim(),
    status: document.getElementById('pStatus').value,
    description: document.getElementById('pDesc').value.trim(),
    site: 'architecture'
  };
  if (!body.name || !body.location || !body.type) { err.textContent = 'Nom, localisation et type obligatoires.'; err.classList.remove('hidden'); return; }
  try {
    const r = await fetch(API + '/projects', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body)
    });
    const data = await r.json();
    if (!r.ok) { err.textContent = data.error || 'Échec.'; err.classList.remove('hidden'); return; }
    toast('Projet ajouté.');
    projectDialog.close();
    loadProjects();
    loadDashboard();
  } catch { err.textContent = 'Erreur réseau.'; err.classList.remove('hidden'); }
});

// ---------- Dashboard ----------
async function loadDashboard() {
  if (!isLoggedIn()) return;
  const rows = document.getElementById('projectRows');
  const total = document.getElementById('projectCount');
  const active = document.getElementById('activeCount');
  rows.innerHTML = '<tr><td colspan="4">Chargement…</td></tr>';
  try {
    const r = await fetch(API + '/projects');
    const projects = await r.json();
    total.textContent = projects.length;
    active.textContent = projects.filter(p => p.status === 'En cours').length;
    rows.innerHTML = '';
    projects.forEach(p => {
      rows.innerHTML += `
        <tr>
          <td>${escapeHtml(p.name)}</td>
          <td>${escapeHtml(p.location)}</td>
          <td>${escapeHtml(p.area)}</td>
          <td><span class="status">${escapeHtml(p.status)}</span></td>
        </tr>`;
    });
  } catch {
    rows.innerHTML = '<tr><td colspan="4">Impossible de charger les projets.</td></tr>';
  }
}

// Recherche projets
document.getElementById('projectSearch').addEventListener('input', (e) => {
  const q = e.target.value.toLowerCase();
  document.querySelectorAll('#projectRows tr').forEach(tr => {
    tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
});

// ---------- Administration (code vérifié côté serveur) ----------
document.getElementById('verifyAdminCode').addEventListener('click', async () => {
  const code = document.getElementById('adminCode').value.trim();
  const msg = document.getElementById('adminVerifyMsg');
  msg.classList.add('hidden');
  if (!code) { msg.textContent = 'Saisissez un code.'; msg.className = 'form-feedback error'; msg.classList.remove('hidden'); return; }
  try {
    const r = await fetch(API + '/admin/verify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code })
    });
    const data = await r.json();
    if (!r.ok) { msg.textContent = data.error || 'Code invalide.'; msg.className = 'form-feedback error'; msg.classList.remove('hidden'); return; }
    token = data.token;
    user = { id: 'admin', name: 'Administrateur', email: 'admin@aminevision.com', role: 'admin' };
    localStorage.setItem('av_token', token);
    updateAuthUI();
    msg.textContent = 'Code vérifié. Accès administrateur activé.';
    msg.className = 'form-feedback';
    msg.classList.remove('hidden');
    toast('Accès administrateur activé.');
  } catch { msg.textContent = 'Erreur réseau.'; msg.className = 'form-feedback error'; msg.classList.remove('hidden'); }
});

// Changer le code admin
document.getElementById('editAdminCodeBtn').addEventListener('click', () => {
  const form = document.getElementById('adminCodeForm');
  const hidden = form.classList.contains('hidden');
  form.classList.toggle('hidden', !hidden);
  if (!hidden) form.classList.add('hidden');
  document.getElementById('cancelAdminCode').classList.toggle('hidden', hidden);
});
document.getElementById('cancelAdminCode').addEventListener('click', () => {
  document.getElementById('adminCodeForm').classList.add('hidden');
  document.getElementById('cancelAdminCode').classList.add('hidden');
});
document.getElementById('adminCodeForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = document.getElementById('adminCodeError');
  err.classList.add('hidden');
  const code = document.querySelector('#adminCodeForm input[name="code"]').value.trim();
  if (!code || code.length < 4) { err.textContent = 'Le code doit faire au moins 4 caractères.'; err.classList.remove('hidden'); return; }
  try {
    const r = await fetch(API + '/admin/code', {
      method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ code })
    });
    const data = await r.json();
    if (!r.ok) { err.textContent = data.error || 'Échec.'; err.classList.remove('hidden'); return; }
    toast('Code admin mis à jour.');
    document.getElementById('adminCodeForm').classList.add('hidden');
    document.getElementById('cancelAdminCode').classList.add('hidden');
    document.getElementById('adminCode').value = code;
  } catch { err.textContent = 'Erreur réseau.'; err.classList.remove('hidden'); }
});

// ---------- Audit IA (gardien, tous les 5 mois) ----------
document.getElementById('runGuardian').addEventListener('click', async () => {
  const resDiv = document.getElementById('guardianResult');
  resDiv.classList.add('hidden');
  resDiv.textContent = 'Analyse en cours…';
  resDiv.className = 'form-feedback';
  resDiv.classList.remove('hidden');
  try {
    const r = await fetch(API + '/guardian/run', { headers: { Authorization: 'Bearer ' + token } });
    const report = await r.json();
    if (!r.ok) { resDiv.textContent = 'Échec de l’audit.'; resDiv.className = 'form-feedback error'; return; }
    const lines = [
      '🛡️ Audit IA — ' + new Date(report.date).toLocaleString(),
      'Images vérifiées : ' + report.images.length + ' (' + report.images.filter(i => i.status === 'ok').length + ' OK, ' + report.images.filter(i => i.status === 'manquant').length + ' manquantes)',
      'Liens vérifiés : ' + report.links.length + ' (' + report.links.filter(l => l.status === 'ok').length + ' OK, ' + report.links.filter(l => l.status === 'cassé').length + ' cassés)',
      'Sauvegarde : ' + (report.backup ? report.backup : 'non effectuée'),
      'Erreurs : ' + report.errors.length,
      '',
      report.fixed.length ? 'Détails :\n' + report.fixed.join('\n') : 'Tout est en ordre.'
    ];
    resDiv.textContent = lines.join('\n');
    toast('Audit terminé. Rapport généré.');
  } catch { resDiv.textContent = 'Erreur réseau lors de l’audit.'; resDiv.className = 'form-feedback error'; resDiv.classList.remove('hidden'); }
});

document.getElementById('aiRestart').addEventListener('click', async () => {
  const resDiv = document.getElementById('guardianResult');
  resDiv.textContent = "L'IA analyse et prépare le redémarrage…";
  resDiv.className = 'form-feedback';
  resDiv.classList.remove('hidden');
  try {
    const r = await fetch(API + '/ai/restart', { method: 'POST', headers: { Authorization: 'Bearer ' + token } });
    const data = await r.json();
    resDiv.textContent = data.message + '\n\n' + (data.report ? JSON.stringify(data.report, null, 2) : '');
    toast(data.note || 'IA terminée.');
  } catch { resDiv.textContent = 'Erreur réseau.'; resDiv.className = 'form-feedback error'; resDiv.classList.remove('hidden'); }
});
