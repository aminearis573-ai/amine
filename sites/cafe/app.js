/* ============================================================
   Café Alouette — Frontend
   ============================================================ */

const API = 'http://localhost:3000/api';
let authMode = 'signin';
let token = null;
let user = null;

const views = document.querySelectorAll('.page-view');
const authDialog = document.getElementById('authDialog');
const passwordDialog = document.getElementById('passwordDialog');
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

document.getElementById('year').textContent = new Date().getFullYear();

document.querySelectorAll('dialog').forEach(d => {
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.querySelectorAll('[data-close]').forEach(btn => btn.addEventListener('click', () => d.close()));
});

function show(id) {
  views.forEach(v => v.classList.remove('active'));
  const v = document.getElementById('view-' + id);
  if (v) v.classList.add('active');
  document.querySelectorAll('a[data-route], a[href^="#"]').forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === '#' + id || a.dataset.route === id);
  });
  window.scrollTo(0, 0);
}

function router(id) {
  if (id === 'dashboard' && !isLoggedIn()) { openAuth('signin'); return; }
  show(id);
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

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = 'toast show';
  setTimeout(() => { t.classList.remove('show'); }, 3000);
}
function isLoggedIn() { return !!token && !!user; }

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

function openAuth(mode) {
  authMode = mode;
  authDialog.showModal();
  authError.classList.add('hidden'); authError.textContent = '';
  if (mode === 'signup') {
    authTitle.textContent = 'Créer un compte';
    authIntro.textContent = 'Inscrivez-vous à Café Alouette.';
    authNameField.classList.remove('hidden');
    authConfirmField.classList.remove('hidden');
    authSubmit.textContent = 'Créer mon compte';
    authSwitch.innerHTML = 'Déjà un compte ? <button type="button" data-auth-mode="signin" onclick="openAuth(\'signin\')">Se connecter</button>';
    passwordHint.textContent = 'Mot de passe : au moins 5 caractères.';
  } else if (mode === 'changepw') {
    authDialog.close(); passwordDialog.showModal();
    document.getElementById('passwordForm').reset();
    document.getElementById('passwordError').classList.add('hidden');
    return;
  } else {
    authTitle.textContent = 'Connexion';
    authIntro.textContent = 'Connectez-vous à Café Alouette.';
    authNameField.classList.add('hidden');
    authConfirmField.classList.add('hidden');
    authSubmit.textContent = 'Se connecter →';
    authSwitch.innerHTML = 'Pas encore de compte ? <button type="button" data-auth-mode="signup" onclick="openAuth(\'signup\')">Créer un compte</button>';
    passwordHint.textContent = '';
  }
}

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  authError.classList.add('hidden');
  const name = document.getElementById('authName').value.trim();
  const email = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPassword').value;
  const confirmPassword = document.getElementById('authConfirm').value;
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
    } catch { showAuthError('Erreur réseau.'); }
  } else {
    try {
      const r = await fetch(API + '/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await r.json();
      if (!r.ok) { showAuthError(data.error || 'Identifiants incorrects.'); return; }
      token = data.token; user = data.user;
      localStorage.setItem('ca_token', token);
      updateAuthUI();
      authDialog.close();
      toast('Bonjour ' + (user.name || '') + ' !');
      router('dashboard');
    } catch { showAuthError('Erreur réseau.'); }
  }
});

function showAuthError(msg) {
  authError.textContent = msg; authError.classList.remove('hidden');
}

async function handleLogout() {
  try { await fetch(API + '/auth/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + token }); } catch {}
  token = null; user = null; localStorage.removeItem('ca_token');
  updateAuthUI(); toast('Déconnecté.'); router('accueil'); closeMenu();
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
    toast('Mot de passe modifié.'); passwordDialog.close();
  } catch { err.textContent = 'Erreur réseau.'; err.classList.remove('hidden'); }
}
document.getElementById('passwordForm').addEventListener('submit', (e) => { e.preventDefault(); handleChangePassword(); });

(async () => {
  const stored = localStorage.getItem('ca_token');
  if (stored) {
    token = stored;
    try {
      const r = await fetch(API + '/auth/me', { headers: { Authorization: 'Bearer ' + token } });
      if (r.ok) user = (await r.json()).user;
      else { token = null; localStorage.removeItem('ca_token'); }
    } catch { token = null; }
  }
  updateAuthUI();
  router('accueil');
})();

// Contact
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

// Données statiques menu & torréfaction
const MENU = [
  { name: 'Espresso', desc: 'Corsé et intense, extrait à la demande.', price: '2,50 €' },
  { name: 'Cappuccino', desc: 'Espresso, lait mousseux et une touche de cacao.', price: '3,80 €' },
  { name: 'Latte macchiato', desc: 'Lait chaud, espresso et fine mousse.', price: '4,20 €' },
  { name: 'Filtre doux', desc: 'Café de spécialité en filtration lente.', price: '3,20 €' },
  { name: 'Pain au chocolat', desc: 'Pâtisserie maison, beurre AOP.', price: '2,90 €' },
  { name: 'Tarte citron meringuée', desc: 'Tarte citronnée et meringue toastée.', price: '4,50 €' },
];
const PROCESS = [
  { num: '1', title: 'Sélection', text: 'Nous choisissons les meilleurs grains verts auprès de producteurs engagés.' },
  { num: '2', title: 'Torréfaction', text: 'Torréfaction artisanale en petites quantités pour révéler les arômes.' },
  { num: '3', title: 'Refroidissement', text: 'Refroidissement rapide pour stopper la cuisson à point.' },
  { num: '4', title: 'Dégustation', text: 'Chaque lot est goûté pour garantir une qualité constante.' },
];

function renderMenu() {
  const grid = document.getElementById('menuGrid');
  grid.innerHTML = MENU.map(m => `
    <div class="card">
      <img src="/assets/forma-06.jpg" alt="${m.name}" loading="lazy">
      <div class="card-body">
        <h3>${m.name}</h3>
        <p style="font-size:0.95rem;color:var(--text-muted);margin-bottom:auto;">${m.desc}</p>
        <span class="price">${m.price}</span>
      </div>
    </div>`).join('');
}
function renderProcess() {
  const list = document.getElementById('processList');
  list.innerHTML = PROCESS.map(p => `
    <div class="step">
      <span class="num">${p.num}</span>
      <h3>${p.title}</h3>
      <p>${p.text}</p>
    </div>`).join('');
}

// Dashboard fictif
async function loadDashboard() {
  const rows = document.getElementById('orderRows');
  const orderCount = document.getElementById('orderCount');
  const loyaltyCount = document.getElementById('loyaltyCount');
  rows.innerHTML = '<tr><td colspan="4">Aucune commande pour le moment.</td></tr>';
  orderCount.textContent = '00';
  loyaltyCount.textContent = '00';
}
document.getElementById('orderSearch').addEventListener('input', (e) => {
  const q = e.target.value.toLowerCase();
  document.querySelectorAll('#orderRows tr').forEach(tr => {
    tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
});

// Admin (code vérifié côté serveur)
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
    token = data.token; user = { id: 'admin', name: 'Administrateur', email: 'admin@cafealouette.com', role: 'admin' };
    localStorage.setItem('ca_token', token);
    updateAuthUI();
    msg.textContent = 'Code vérifié. Accès administrateur activé.';
    msg.className = 'form-feedback';
    msg.classList.remove('hidden');
    toast('Accès administrateur activé.');
  } catch { msg.textContent = 'Erreur réseau.'; msg.className = 'form-feedback error'; msg.classList.remove('hidden'); }
});

document.getElementById('editAdminCodeBtn').addEventListener('click', () => {
  const form = document.getElementById('adminCodeForm');
  const hidden = form.classList.contains('hidden');
  form.classList.toggle('hidden', !hidden);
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

// Audit IA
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
      'Images vérifiées : ' + report.images.length,
      'Liens vérifiés : ' + report.links.length,
      'Sauvegarde : ' + (report.backup ? report.backup : 'non effectuée'),
      'Erreurs : ' + report.errors.length,
      '',
      report.fixed.length ? 'Détails :\n' + report.fixed.join('\n') : 'Tout est en ordre.'
    ];
    resDiv.textContent = lines.join('\n');
    toast('Audit terminé.');
  } catch { resDiv.textContent = 'Erreur réseau.'; resDiv.className = 'form-feedback error'; resDiv.classList.remove('hidden'); }
});

document.getElementById('aiRestart').addEventListener('click', async () => {
  const resDiv = document.getElementById('guardianResult');
  resDiv.textContent = "L'IA analyse et prépare le redémarrage…";
  resDiv.className = 'form-feedback';
  resDiv.classList.remove('hidden');
  try {
    const r = await fetch(API + '/ai/restart', { method: 'POST', headers: { Authorization: 'Bearer ' + token } });
    const data = await r.json();
    resDiv.textContent = data.message;
    toast(data.note || 'IA terminée.');
  } catch { resDiv.textContent = 'Erreur réseau.'; resDiv.className = 'form-feedback error'; resDiv.classList.remove('hidden'); }
});

// Initialisation contenu
renderMenu();
renderProcess();
