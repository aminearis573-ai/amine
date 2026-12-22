const imagePath = (number) => `assets/portfolio/forma-${String(number).padStart(2, '0')}.jpg`;

const projects = [
  { name: 'Villa Horizon', location: 'Cap Spartel, Tanger', year: '2025', type: 'Villa contemporaine', area: '820 m²', image: 9, description: 'Une maison ouverte sur l’Atlantique, protégée du vent par des patios et des jardins de pierre.' },
  { name: 'Villa Oliviers', location: 'Hydra, Alger', year: '2025', type: 'Résidence privée', area: '640 m²', image: 1, description: 'Des volumes sobres, une lumière douce et des oliviers conservés au cœur du terrain.' },
  { name: 'Maison des Pins', location: 'Tipaza', year: '2024', type: 'Maison de famille', area: '390 m²', image: 5, description: 'Une maison pensée pour les saisons, entre ombre des pins, terrasse et horizon marin.' },
  { name: 'Villa Solis', location: 'Béjaïa', year: '2024', type: 'Villa méditerranéenne', area: '530 m²', image: 6, description: 'La pierre claire et le bois composent une demeure lumineuse au rythme du soleil.' },
  { name: 'Résidence Émeraude', location: 'Annaba', year: '2024', type: 'Résidence privée', area: '610 m²', image: 4, description: 'Un séjour traversant relie le jardin à une architecture dessinée pour recevoir.' },
  { name: 'Maison Atlas', location: 'Blida', year: '2023', type: 'Maison individuelle', area: '310 m²', image: 2, description: 'Un intérieur généreux où les matières naturelles apportent calme et simplicité.' },
  { name: 'Villa des Roches', location: 'Oran', year: '2023', type: 'Villa en bord de mer', area: '470 m²', image: 8, description: 'Des cadrages précis sur le paysage et des espaces extérieurs protégés.' },
  { name: 'Loft Galerie', location: 'Alger Centre', year: '2022', type: 'Réhabilitation', area: '260 m²', image: 7, description: 'Un ancien atelier réinventé autour d’une grande pièce de vie et de la lumière.' },
  { name: 'Villa des Jardins', location: 'Tlemcen', year: '2022', type: 'Villa contemporaine', area: '550 m²', image: 3, description: 'Une maison ancrée dans son jardin, avec des matières franches et des lignes épurées.' },
  { name: 'Maison Belvédère', location: 'Constantine', year: '2021', type: 'Maison de famille', area: '345 m²', image: 10, description: 'Des espaces intimes et ouverts s’organisent autour d’une terrasse abritée.' }
];

const services = [
  ['01', 'Architecture sur mesure', 'De la première esquisse aux plans détaillés, nous concevons une architecture adaptée au lieu, au climat et à votre manière de vivre.', 'Étude de site', 'Esquisse & conception', 'Dossier architectural'],
  ['02', 'Architecture intérieure', 'Nous composons des intérieurs cohérents où lumière, circulation, couleurs et matières servent le confort au quotidien.', 'Plans d’aménagement', 'Choix des matières', 'Mobilier & éclairage'],
  ['03', 'Rénovation & réhabilitation', 'Nous révélons le potentiel d’un bâtiment existant, en respectant son histoire et en l’adaptant aux usages d’aujourd’hui.', 'Diagnostic de l’existant', 'Scénarios de rénovation', 'Plans de transformation'],
  ['04', 'Maîtrise d’œuvre', 'Nous coordonnons les intervenants, suivons l’avancement du chantier et veillons à la qualité d’exécution.', 'Consultation des entreprises', 'Coordination du chantier', 'Suivi des travaux'],
  ['05', 'Conseil & faisabilité', 'Avant de vous engager, nous analysons le terrain, le programme et les contraintes pour établir une vision claire du projet.', 'Visite conseil', 'Étude de faisabilité', 'Estimation prévisionnelle']
];

const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const featured = document.querySelector('#featuredProjects');
const portfolio = document.querySelector('#portfolioGrid');
const serviceList = document.querySelector('#serviceListContent');
const visionGrid = document.querySelector('#visionGrid');
const dashboardRows = document.querySelector('#projectRows');
const toast = document.querySelector('#toast');
let currentUser = null;
let authMode = 'signin';
let toastTimer;
let projectRecords = [];

function renderProjects() {
  if (featured) featured.innerHTML = projects.slice(0, 3).map((project, index) => `
    <a class="featured-card" href="#projets" data-route="projets">
      <div class="featured-photo"><img src="${imagePath(project.image)}" alt="${escapeHTML(project.name)} — ${escapeHTML(project.type)}" loading="lazy"><span>0${index + 1} / 10</span></div>
      <div class="featured-card-info"><div><small>${escapeHTML(project.type)} · ÉTUDE CONCEPTUELLE</small><h3>${escapeHTML(project.name)}</h3></div><span>↗</span></div>
    </a>`).join('');

  if (portfolio) portfolio.innerHTML = projects.map((project, index) => `
    <article class="portfolio-card">
      <a class="portfolio-image" href="#contact" data-route="contact" aria-label="Parler du projet ${escapeHTML(project.name)}"><img src="${imagePath(project.image)}" alt="${escapeHTML(project.name)} — ${escapeHTML(project.type)} à ${escapeHTML(project.location)}" loading="lazy"><span class="project-index">${String(index + 1).padStart(2, '0')}</span><span class="project-open">↗</span></a>
      <div class="portfolio-copy"><div><span>ÉTUDE CONCEPTUELLE · ${escapeHTML(project.type)}</span><h2>${escapeHTML(project.name)}</h2><p>${escapeHTML(project.description)}</p></div><div class="portfolio-meta"><span>${escapeHTML(project.location)}</span><span>${escapeHTML(project.area)} · PROGRAMME INDICATIF</span></div></div>
    </article>`).join('');
}

function renderServices() {
  if (!serviceList) return;
  serviceList.innerHTML = services.map(([number, title, description, ...deliverables]) => `
    <article class="service-row"><span class="service-num">${number}</span><span class="service-icon" aria-hidden="true">${number}</span><div class="service-copy"><h3>${escapeHTML(title)}</h3><p>${escapeHTML(description)}</p><div class="service-deliverables">${deliverables.map(item => `<span>${escapeHTML(item)}</span>`).join('')}</div></div><a class="service-contact" href="#contact" data-route="contact" aria-label="Demander le service ${escapeHTML(title)}">↗</a></article>`).join('');
}

function renderVision() {
  if (!visionGrid) return;
  const transformations = [
    ['Maison des Pins', 'Ouvrir la pièce de vie sur le jardin'], ['Villa Horizon', 'Créer une continuité entre intérieur et terrasse'],
    ['Loft Galerie', 'Révéler le volume d’un ancien atelier'], ['Villa Solis', 'Rénover avec des matières naturelles'],
    ['Maison Atlas', 'Mieux distribuer les espaces de vie'], ['Villa des Roches', 'Protéger les vues et la lumière'],
    ['Résidence Émeraude', 'Moderniser les espaces de réception'], ['Maison Belvédère', 'Relier les pièces à une terrasse abritée'],
    ['Villa Oliviers', 'Préserver le jardin et simplifier les volumes'], ['Villa des Jardins', 'Faire entrer la lumière au cœur de la maison']
  ];
  visionGrid.innerHTML = transformations.map(([name, description], index) => {
    const beforeImage = projects[(index + 4) % projects.length].image;
    const afterImage = projects[index].image;
    return `<article class="transformation-card">
      <div class="compare">
        <img src="${imagePath(afterImage)}" alt="Visuel d’inspiration pour ${escapeHTML(name)}" loading="lazy">
        <div class="before-wrap"><img src="${imagePath(beforeImage)}" alt="Référence visuelle avant transformation pour ${escapeHTML(name)}" loading="lazy"></div>
        <span class="compare-tag before">AVANT · RÉFÉRENCE</span><span class="compare-tag after">APRÈS · INTENTION</span><span class="compare-handle" aria-hidden="true">↔</span>
        <input class="compare-range" type="range" min="0" max="100" value="55" aria-label="Comparer les visuels de ${escapeHTML(name)}">
      </div>
      <div class="transformation-copy"><span>ÉTUDE ${String(index + 1).padStart(2, '0')} · VISUELS D’INSPIRATION</span><h3>${escapeHTML(name)}</h3><p>${escapeHTML(description)}. Une étude de volumes et de lumière qui privilégie une circulation plus fluide et des matières pérennes.</p></div>
    </article>`;
  }).join('');
}

function notify(message, isError = false) {
  toast.textContent = message;
  toast.classList.toggle('error', isError);
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 4200);
}

async function api(url, options = {}) {
  const response = await fetch(url, { credentials: 'same-origin', ...options, headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Une erreur est survenue. Réessayez.');
  return payload;
}

function setUser(user) {
  currentUser = user || null;
  const signedIn = Boolean(currentUser);
  document.querySelector('#authHeaderButton').classList.toggle('hidden', signedIn);
  document.querySelector('#userPill').classList.toggle('hidden', !signedIn);
  document.querySelector('#menuSignin').classList.toggle('hidden', signedIn);
  document.querySelector('#menuSignup').classList.toggle('hidden', signedIn);
  document.querySelector('#logoutButton').classList.toggle('hidden', !signedIn);
  document.querySelector('#changePasswordButton').classList.toggle('hidden', !signedIn);
  if (signedIn) {
    document.querySelector('#userName').textContent = user.name.split(' ')[0];
    document.querySelector('#userInitials').textContent = user.name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  }
}

function navigate(route) {
  const allowed = ['accueil', 'projets', 'services', 'vision', 'contact', 'dashboard'];
  if (!allowed.includes(route)) route = 'accueil';
  if (route === 'dashboard' && !currentUser) {
    openAuth('signin');
    notify('Connectez-vous pour ouvrir votre espace client.');
    route = 'accueil';
  }
  document.querySelectorAll('.page-view').forEach(page => page.classList.toggle('active', page.id === `view-${route}`));
  document.querySelectorAll('.main-nav [data-route]').forEach(link => link.classList.toggle('active', link.dataset.route === route));
  document.querySelectorAll('.footer-bottom nav [data-route]').forEach(link => link.classList.toggle('active', link.dataset.route === route));
  document.querySelector('#dotsMenu').classList.add('hidden');
  document.querySelector('#menuToggle').setAttribute('aria-expanded', 'false');
  if (location.hash !== `#${route}`) history.pushState(null, '', `#${route}`);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (route === 'dashboard' && currentUser) loadDashboard();
}

function openAuth(mode = 'signin') {
  setAuthMode(mode);
  document.querySelector('#authError').classList.add('hidden');
  document.querySelector('#authDialog').showModal();
}

function setAuthMode(mode) {
  authMode = mode;
  const signup = mode === 'signup';
  document.querySelector('#authTitle').textContent = signup ? 'Créer votre espace.' : 'Bienvenue.';
  document.querySelector('#authIntro').textContent = signup ? 'Créez un compte pour accéder à votre espace AmineVision.' : 'Connectez-vous à votre espace AmineVision.';
  document.querySelector('#authNameField').classList.toggle('hidden', !signup);
  document.querySelector('#authConfirmField').classList.toggle('hidden', !signup);
  document.querySelector('#authNameField input').required = signup;
  document.querySelector('#authConfirmField input').required = signup;
  document.querySelector('#passwordHint').classList.toggle('hidden', !signup);
  document.querySelector('#authSubmit').innerHTML = signup ? 'Créer mon compte <span>→</span>' : 'Se connecter <span>→</span>';
  document.querySelector('#authSwitch').innerHTML = signup
    ? 'Vous avez déjà un compte ? <button type="button" data-auth-mode="signin">Se connecter</button>'
    : 'Pas encore de compte ? <button type="button" data-auth-mode="signup">Créer un compte</button>';
  document.querySelector('#authForm').reset();
}

function renderDashboard(rows) {
  projectRecords = rows;
  const active = rows.filter(row => row.status === 'En cours').length;
  document.querySelector('#projectCount').textContent = String(rows.length).padStart(2, '0');
  document.querySelector('#activeCount').textContent = String(active).padStart(2, '0');
  const query = document.querySelector('#projectSearch').value.trim().toLowerCase();
  const filtered = rows.filter(row => `${row.name} ${row.loc} ${row.status}`.toLowerCase().includes(query));
  dashboardRows.innerHTML = filtered.length ? filtered.map(row => `<tr><td>${escapeHTML(row.name)}</td><td>${escapeHTML(row.loc)}</td><td>${escapeHTML(row.area)}</td><td><span class="status-pill ${row.status === 'Livré' ? 'done' : ''}">${escapeHTML(row.status)}</span></td></tr>`).join('') : '<tr><td colspan="4">Aucun projet correspondant.</td></tr>';
}

async function loadDashboard() {
  try { renderDashboard(await api('/api/projects')); }
  catch (error) { notify(error.message, true); }
}

document.addEventListener('click', async (event) => {
  const routeLink = event.target.closest('[data-route]');
  if (routeLink) {
    event.preventDefault();
    navigate(routeLink.dataset.route);
    return;
  }
  const authLink = event.target.closest('[data-open-auth]');
  if (authLink) { event.preventDefault(); openAuth(authLink.dataset.openAuth); return; }
  const modeButton = event.target.closest('[data-auth-mode]');
  if (modeButton) { setAuthMode(modeButton.dataset.authMode); return; }
  const closeButton = event.target.closest('[data-close]');
  if (closeButton) document.querySelector(`#${closeButton.dataset.close}`).close();
});

document.querySelector('#menuToggle').addEventListener('click', () => {
  const menu = document.querySelector('#dotsMenu');
  const isOpening = menu.classList.contains('hidden');
  menu.classList.toggle('hidden', !isOpening);
  document.querySelector('#menuToggle').setAttribute('aria-expanded', String(isOpening));
});
document.addEventListener('click', event => {
  if (!event.target.closest('.menu-wrap')) {
    document.querySelector('#dotsMenu').classList.add('hidden');
    document.querySelector('#menuToggle').setAttribute('aria-expanded', 'false');
  }
});
window.addEventListener('hashchange', () => {
  const route = location.hash.slice(1) || 'accueil';
  if (['accueil', 'projets', 'services', 'vision', 'contact', 'dashboard'].includes(route)) navigate(route);
});
window.addEventListener('popstate', () => navigate(location.hash.slice(1) || 'accueil'));

document.querySelector('#authForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  const errorBox = document.querySelector('#authError');
  errorBox.classList.add('hidden');
  if (authMode === 'signup' && data.password !== data.confirmPassword) {
    errorBox.textContent = 'Les deux mots de passe ne correspondent pas.';
    errorBox.classList.remove('hidden');
    return;
  }
  try {
    const result = await api(authMode === 'signup' ? '/api/auth/register' : '/api/auth/login', { method: 'POST', body: JSON.stringify(data) });
    setUser(result.user);
    document.querySelector('#authDialog').close();
    notify(authMode === 'signup' ? 'Votre compte est créé.' : 'Vous êtes connecté.');
    navigate('dashboard');
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.classList.remove('hidden');
  }
});

document.querySelector('#logoutButton').addEventListener('click', async () => {
  try { await api('/api/auth/logout', { method: 'POST', body: '{}' }); }
  catch { /* The local view still returns to the welcome page if the server is restarting. */ }
  setUser(null);
  navigate('accueil');
  notify('Vous êtes déconnecté.');
});

document.querySelector('#changePasswordButton').addEventListener('click', () => {
  document.querySelector('#dotsMenu').classList.add('hidden');
  document.querySelector('#passwordForm').reset();
  document.querySelector('#passwordError').classList.add('hidden');
  document.querySelector('#passwordDialog').showModal();
});

document.querySelector('#passwordForm').addEventListener('submit', async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  const errorBox = document.querySelector('#passwordError');
  if (data.newPassword !== data.confirmPassword) {
    errorBox.textContent = 'Les deux nouveaux mots de passe ne correspondent pas.';
    errorBox.classList.remove('hidden');
    return;
  }
  try {
    await api('/api/auth/password', { method: 'POST', body: JSON.stringify(data) });
    document.querySelector('#passwordDialog').close();
    notify('Mot de passe modifié avec succès.');
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.classList.remove('hidden');
  }
});

document.querySelector('#contactMessageForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const feedback = document.querySelector('#contactFeedback');
  feedback.classList.add('hidden');
  const data = Object.fromEntries(new FormData(form));
  try {
    await api('/api/contact', { method: 'POST', body: JSON.stringify(data) });
    form.reset();
    feedback.textContent = 'Merci. Votre message a bien été enregistré.';
    feedback.className = 'form-feedback success';
  } catch (error) {
    feedback.textContent = error.message;
    feedback.className = 'form-feedback error';
  }
});

document.querySelector('#addProjectButton').addEventListener('click', () => {
  document.querySelector('#projectForm').reset();
  document.querySelector('#projectError').classList.add('hidden');
  document.querySelector('#projectDialog').showModal();
});
document.querySelector('#projectForm').addEventListener('submit', async event => {
  event.preventDefault();
  const errorBox = document.querySelector('#projectError');
  try {
    await api('/api/projects', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))) });
    document.querySelector('#projectDialog').close();
    await loadDashboard();
    notify('Projet ajouté au tableau de bord.');
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.classList.remove('hidden');
  }
});
document.querySelector('#projectSearch').addEventListener('input', () => renderDashboard(projectRecords));

visionGrid?.addEventListener('input', event => {
  if (!event.target.matches('.compare-range')) return;
  const compare = event.target.closest('.compare');
  const value = Number(event.target.value);
  compare.querySelector('.before-wrap').style.width = `${value}%`;
  compare.querySelector('.before-wrap img').style.setProperty('--compare-width', `${10000 / Math.max(value, 1)}%`);
  compare.querySelector('.compare-handle').style.left = `${value}%`;
});
document.querySelector('#year').textContent = String(new Date().getFullYear());
renderProjects();
renderServices();
renderVision();
api('/api/auth/me').then(({ user }) => {
  setUser(user);
  const route = location.hash.slice(1) || 'accueil';
  navigate(route);
}).catch(() => setUser(null));
