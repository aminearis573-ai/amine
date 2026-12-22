/* ============================================================
   Boulangerie Dorée — Frontend (router + auth + contact + guardian)
   - token stocké en localStorage sous 'av_token' (pour la session)
   - même logique que architecture / café
   ============================================================ */

(() => {
  'use strict';

  // ---------- Router ----------
  window.router = function router(id) {
    // Masquer toutes les sections
    document.querySelectorAll('.page-view').forEach(s => s.classList.remove('active'));
    // Afficher la bonne
    const target = document.getElementById(`view-${id}`);
    if (target) target.classList.add('active');
    // Mise à jour URL (hash) sans rechargement
    history.pushState({}, '', `#${id}`);
  };

  // Gérer le hash au chargement / retour arrière
  window.addEventListener('popstate', e => {
    const hash = location.hash.slice(1) || 'accueil';
    router(hash);
  });

  // Initialiser la vue par défaut
  const hashOnLoad = location.hash.slice(1) || 'accueil';
  router(hashOnLoad);

  // ---------- Menu mobile ----------
  const menuToggle = document.getElementById('menuToggle');
  const menuWrap = document.getElementById('menuWrap');
  if (menuToggle && menuWrap) {
    menuToggle.addEventListener('click', () => {
      menuWrap.classList.toggle('hidden');
      menuToggle.setAttribute('aria-expanded', !menuWrap.classList.contains('hidden'));
    });
    // fermer au clic sur un lien
    menuWrap.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => { menuWrap.classList.add('hidden'); });
    });
  }

  // ---------- Auth dialog ----------
  const authDialog = document.getElementById('authDialog');
  const authClose = authDialog ? authDialog.querySelector('[data-close="authDialog"]') : null;
  const authForm = authDialog ? authDialog.querySelector('#authForm') : null;
  const authSubmit = authDialog ? authDialog.querySelector('#authSubmit') : null;
  const authTitle = authDialog ? authDialog.querySelector('#authTitle') : null;
  const authIntro = authDialog ? authDialog.querySelector('#authIntro') : null;
  const authSwitch = authDialog ? authDialog.querySelector('#authSwitch') : null;
  const authNameField = authDialog ? authDialog.querySelector('#authNameField') : null;
  const authError = authDialog ? authDialog.querySelector('#authError') : null;
  const passwordHint = authDialog ? authDialog.querySelector('#passwordHint') : null;
  const authNameInput = authDialog ? authDialog.querySelector('#authName') : null;
  const authEmailInput = authDialog ? authDialog.querySelector('#authEmail') : null;
  const authPasswordInput = authDialog ? authDialog.querySelector('#authPassword') : null;
  const authConfirmInput = authDialog ? authDialog.querySelector('#authConfirm') : null;

  if (!authDialog || !authClose || !authForm || !authSubmit) return;

  let authMode = 'signin'; // 'signin' | 'signup'

  const toggleMode = () => {
    authMode = authMode === 'signin' ? 'signup' : 'signin';
    authTitle.textContent = authMode === 'signin' ? 'Connectez-vous.' : 'Créez votre compte.';
    authIntro.textContent = authMode === 'signin' ? 'Connectez-vous à Boulangerie Dorée.' : 'Inscrivez-vous pour accéder au tableau de bord.';
    authNameField.classList.toggle('hidden', authMode === 'signin');
    authSwitch.textContent = authMode === 'signin' ? 'Pas encore de compte ? ' : 'Vous avez déjà un compte ? ';
    authSwitch.onclick = () => { openAuth(authMode === 'signin' ? 'signup' : 'signin'); };
    // gérer la visibilité du champ de confirmation
    if (authConfirmInput) authConfirmInput.classList.toggle('hidden', authMode === 'signin');
    if (passwordHint) passwordHint.textContent = authMode === 'signin' ? 'Lors de l’inscription, confirmez votre mot de passe.' : '';
    if (authError) authError.classList.add('hidden');
    if (authSubmit) authSubmit.textContent = authMode === 'signin' ? 'Se connecter →' : 'Créer un compte →';
  };

  const openAuth = (mode) => {
    authMode = mode;
    toggleMode();
    authDialog.showModal();
  };

  if (authClose) {
    authClose.addEventListener('click', () => authDialog.close());
    authDialog.addEventListener('click', (e) => {
      if (e.target === authDialog) authDialog.close();
    });
  }

  // Validation côté client + envoi
  if (authForm) {
    authForm.addEventListener('submit', async e => {
      e.preventDefault();
      if (authError) authError.classList.add('hidden');

      const name = (authNameInput ? authNameInput.value.trim() : '').trim();
      const email = (authEmailInput ? authEmailInput.value.trim() : '').trim();
      const password = authPasswordInput ? authPasswordInput.value : '';
      const confirmPassword = authConfirmInput ? authConfirmInput.value : '';

      // Validation email
      if (!email || !email.includes('@')) {
        if (authError) { authError.textContent = 'L\'e-mail doit contenir un @.'; authError.classList.remove('hidden'); }
        return;
      }
      // Validation mot de passe
      if (password.length < 5) {
        if (authError) { authError.textContent = 'Le mot de passe doit contenir au moins 5 caractères.'; authError.classList.remove('hidden'); }
        return;
      }
      if (authMode === 'signup') {
        if (password !== confirmPassword) {
          if (authError) { authError.textContent = 'Les mots de passe ne correspondent pas.'; authError.classList.remove('hidden'); }
          return;
        }
      }

      // Simulation d'appel serveur (dans le vrai serveur c'est /api/auth/register ou /login)
      // Ici on stocke un token en localStorage et on ferme le dialog
      const fakeToken = btoa(`${email}:${Date.now()}`);
      try {
        const rep = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await rep.json();
        if (rep.ok) {
          localStorage.setItem('av_token', data.token || fakeToken);
          authDialog.close();
          updateUIAfterLogin();
          showToast(authMode === 'signin' ? 'Connexion réussie.' : 'Inscription réussie.');
        } else {
          if (authError) { authError.textContent = data.message || 'Échec de la connexion.'; authError.classList.remove('hidden'); }
        }
      } catch (err) {
        if (authError) { authError.textContent = 'Erreur réseau.'; authError.classList.remove('hidden'); }
        console.error(err);
      }
    });
  }

  const updateUIAfterLogin = () => {
    const menuSignin = document.getElementById('menuSignin');
    const menuSignup = document.getElementById('menuSignup');
    const logoutButton = document.getElementById('logoutButton');
    const changePasswordButton = document.getElementById('changePasswordButton');
    const userPill = document.getElementById('userPill');
    const authHeaderButton = document.getElementById('authHeaderButton');
    if (!menuSignin || !menuSignup || !logoutButton || !changePasswordButton || !userPill || !authHeaderButton) return;

    const token = localStorage.getItem('av_token');
    if (token) {
      menuSignin.classList.add('hidden');
      menuSignup.classList.add('hidden');
      logoutButton.classList.remove('hidden');
      changePasswordButton.classList.remove('hidden');
      userPill.textContent = `Connecté ${email ? email.split('@')[0] : ''}`;
      userPill.classList.remove('hidden');
      authHeaderButton.textContent = 'Déconnexion';
      // Mettre à jour le dashboard si visible
      if (document.getElementById('view-dashboard').classList.contains('active')) {
        loadDashboard();
        loadOrders();
      }
    } else {
      menuSignin.classList.remove('hidden');
      menuSignup.classList.remove('hidden');
      logoutButton.classList.add('hidden');
      changePasswordButton.classList.add('hidden');
      userPill.classList.add('hidden');
      authHeaderButton.textContent = 'Se connecter';
    }
  };

  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      localStorage.removeItem('av_token');
      updateUIAfterLogin();
      showToast('Vous avez été déconnecté.');
    });
  }

  if (changePasswordButton) {
    changePasswordButton.addEventListener('click', () => {
      openAuth('changepw');
    });
  }

  // ---------- Contact form ----------
  const contactForm = document.getElementById('contactMessageForm');
  const contactFeedback = document.getElementById('contactFeedback');
  if (contactForm) {
    contactForm.addEventListener('submit', async e => {
      e.preventDefault();
      if (contactFeedback) contactFeedback.classList.add('hidden');

      const name = document.getElementById('contactName').value.trim();
      const email = document.getElementById('contactEmail').value.trim();
      const message = document.getElementById('contactMessage').value.trim();

      try {
        const rep = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, message })
        });
        const data = await rep.json();
        if (rep.ok) {
          if (contactFeedback) {
            contactFeedback.textContent = 'Message envoyé avec succès !';
            contactFeedback.classList.remove('hidden');
            contactFeedback.classList.add('error'); // on garde error mais with green-ish maybe; here just text
            contactFeedback.style.background = '#d1e7dd';
            contactFeedback.style.color = '#0f5132';
            contactFeedback.style.border = '1px solid #badbff';
          }
          contactForm.reset();
        } else {
          if (contactFeedback) {
            contactFeedback.textContent = data.message || 'Erreur lors de l\'envoi.';
            contactFeedback.classList.remove('hidden');
            contactFeedback.classList.add('error');
            contactFeedback.style.background = '#f8d7da';
            contactFeedback.style.color = '#842029';
            contactFeedback.style.border = '1px solid #f5c6cb';
          }
        }
      } catch (err) {
        if (contactFeedback) {
          contactFeedback.textContent = 'Erreur réseau.';
          contactFeedback.classList.remove('hidden');
          contactFeedback.classList.add('error');
        }
        console.error(err);
      }
    });
  }

  // ---------- Toast ----------
  const toastEl = document.getElementById('toast');
  const showToast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    toastEl.classList.add('show');
    setTimeout(() => { toastEl.classList.remove('show'); }, 5000);
  };

  // ---------- Dashboard ----------
  const loadDashboard = async () => {
    const token = localStorage.getItem('av_token');
    if (!token) return;
    try {
      const rep = await fetch('/api/dashboard', { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await rep.json();
      if (rep.ok && data.orders !== undefined) {
        const countEl = document.getElementById('orderCount');
        const loyaltyEl = document.getElementById('loyaltyCount');
        if (countEl) countEl.textContent = data.orders.length;
        if (loyaltyEl) loyaltyEl.textContent = data.loyaltyPoints || '00';
        const tbody = document.getElementById('orderRows');
        if (tbody) {
          tbody.innerHTML = '';
          (data.orders || []).forEach(o => {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td>#${o.id}</td><td>${o.date}</td><td>${o.total}</td><td>${o.status}</td>`;
            tbody.appendChild(tr);
          });
        }
      }
    } catch (err) { console.error(err); }
  };

  const loadOrders = async () => {
    const token = localStorage.getItem('av_token');
    if (!token) return;
    try {
      const rep = await fetch('/api/orders', { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await rep.json();
      if (rep.ok && data.orders) {
        const tbody = document.getElementById('orderRows');
        if (tbody) {
          tbody.innerHTML = '';
          data.orders.forEach(o => {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td>#${o.id}</td><td>${o.date}</td><td>${o.total}</td><td>${o.status}</td>`;
            tbody.appendChild(tr);
          });
        }
      }
    } catch (err) { console.error(err); }
  };

  // ---------- Admin panel ----------
  const verifyAdminCodeBtn = document.getElementById('verifyAdminCode');
  const adminCodeInput = document.getElementById('adminCode');
  const adminVerifyMsg = document.getElementById('adminVerifyMsg');
  const adminCodeForm = document.getElementById('adminCodeForm');
  const adminForm = document.querySelector('.admin-form');
  const adminPanel = document.querySelector('.admin-panel');
  const editAdminCodeBtn = document.getElementById('editAdminCodeBtn');
  const cancelAdminCode = document.getElementById('cancelAdminCode');
  const adminPanelEl = document.getElementById('adminTools');

  if (!verifyAdminCodeBtn || !adminCodeInput || !adminVerifyMsg || !adminCodeForm) return;

  // Vérifier le code admin
  if (verifyAdminCodeBtn) {
    verifyAdminCodeBtn.addEventListener('click', async () => {
      const code = adminCodeInput.value.trim();
      if (!code) return;
      try {
        const rep = await fetch('/api/admin/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code })
        });
        const data = await rep.json();
        if (adminVerifyMsg) {
          adminVerifyMsg.classList.remove('hidden');
          if (rep.ok && data.verified) {
            adminVerifyMsg.textContent = 'Code vérifié avec succès. L\'accès administrateur est activé.';
            adminVerifyMsg.style.color = '#0f5132';
            adminVerifyMsg.style.borderColor = '#badbff';
            // Montrer le panneau admin
            if (adminPanelEl) adminPanelEl.classList.remove('hidden');
            // Montrer le formulaire de changement de code
            if (adminForm) adminForm.classList.remove('hidden');
          } else {
            adminVerifyMsg.textContent = data.message || 'Code invalide.';
            adminVerifyMsg.style.color = '#b42318';
            adminVerifyMsg.style.borderColor = '#f5c6cb';
            if (adminPanelEl) adminPanelEl.classList.add('hidden');
            if (adminForm) adminForm.classList.add('hidden');
          }
        }
      } catch (err) {
        if (adminVerifyMsg) {
          adminVerifyMsg.textContent = 'Erreur réseau.';
          adminVerifyMsg.style.color = '#b42318';
          adminVerifyMsg.style.borderColor = '#f5c6cb';
        }
        console.error(err);
      }
    });
  }

  // Changer le code admin
  if (adminCodeForm) {
    adminCodeForm.addEventListener('submit', async e => {
      e.preventDefault();
      const newCode = adminCodeForm.querySelector('input[name="code"]').value.trim();
      if (!newCode || newCode.length < 4) {
        if (adminVerifyMsg) {
          adminVerifyMsg.textContent = 'Le code doit contenir au moins 4 caractères.';
          adminVerifyMsg.classList.remove('hidden');
          adminVerifyMsg.style.color = '#b42318';
        }
        return;
      }
      try {
        const rep = await fetch('/api/admin/code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: newCode })
        });
        const data = await rep.json();
        if (rep.ok) {
          if (adminVerifyMsg) {
            adminVerifyMsg.textContent = 'Code admin mis à jour.';
            adminVerifyMsg.style.color = '#0f5132';
            adminVerifyMsg.style.borderColor = '#badbff';
          }
          adminCodeForm.classList.add('hidden');
          if (editAdminCodeBtn) editAdminCodeBtn.classList.add('hidden');
          adminCodeInput.value = '';
        } else {
          if (adminVerifyMsg) {
            adminVerifyMsg.textContent = data.message || 'Erreur.';
            adminVerifyMsg.style.color = '#b42318';
            adminVerifyMsg.classList.remove('hidden');
          }
        }
      } catch (err) {
        if (adminVerifyMsg) {
          adminVerifyMsg.textContent = 'Erreur réseau.';
          adminVerifyMsg.style.color = '#b42318';
          adminVerifyMsg.classList.remove('hidden');
        }
        console.error(err);
      }
    });
  }

  if (cancelAdminCode) {
    cancelAdminCode.addEventListener('click', () => {
      adminCodeForm.classList.add('hidden');
      if (editAdminCodeBtn) editAdminCodeBtn.classList.add('hidden');
      adminCodeInput.value = '';
    });
  }

  if (editAdminCodeBtn) {
    editAdminCodeBtn.addEventListener('click', () => {
      adminCodeForm.classList.remove('hidden');
      if (editAdminCodeBtn) editAdminCodeBtn.classList.add('hidden');
    });
  }

  // ---------- Guardian / IA audit ----------
  const runGuardianBtn = document.getElementById('runGuardian');
  const aiRestartBtn = document.getElementById('aiRestart');
  const guardianResult = document.getElementById('guardianResult');

  if (!runGuardianBtn || !aiRestartBtn || !guardianResult) return;

  const runGuardian = async () => {
    try {
      const rep = await fetch('/api/guardian/run', { method: 'POST' });
      const data = await rep.json();
      if (guardianResult) {
        guardianResult.textContent = JSON.stringify(data, null, 2);
        guardianResult.classList.remove('hidden');
      }
      showToast(data.message || 'Audit terminé.');
      if (data.backup) {
        showToast(`Sauvegarde créée : ${data.backup}`);
      }
    } catch (err) {
      if (guardianResult) {
        guardianResult.textContent = 'Erreur réseau lors de l\'audit.';
        guardianResult.classList.remove('hidden');
      }
      console.error(err);
    }
  };

  const aiRestart = async () => {
    if (!confirm('Cette action simule le redémarrage IA. Continuer ?')) return;
    try {
      const rep = await fetch('/api/guardian/ai-restart', { method: 'POST' });
      const data = await rep.json();
      if (guardianResult) {
        guardianResult.textContent = JSON.stringify(data, null, 2);
        guardianResult.classList.remove('hidden');
      }
      showToast(data.message || 'Redémarrage IA préparé.');
    } catch (err) {
      if (guardianResult) {
        guardianResult.textContent = 'Erreur réseau.';
        guardianResult.classList.remove('hidden');
      }
      console.error(err);
    }
  };

  if (runGuardianBtn) runGuardianBtn.addEventListener('click', runGuardian);
  if (aiRestartBtn) aiRestartBtn.addEventListener('click', aiRestart);

  // ---------- Initial UI state ----------
  const token = localStorage.getItem('av_token');
  if (token) updateUIAfterLogin();

  // Année footer
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

})();