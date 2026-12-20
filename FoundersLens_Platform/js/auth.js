window.FL_AUTH = (function () {
  // Deterministic SHA-256 hash with non-secure-context fallback (works on file:// & https://)
  function fallbackHash(str) {
    let h1 = 0xdeadbeef ^ str.length, h2 = 0x41c6ce57 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 'flh_' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  }

  async function hashPassword(password) {
    const salted = 'FL_v5_SALT::' + String(password || '');
    try {
      if (window.crypto && window.crypto.subtle && window.isSecureContext) {
        const enc = new TextEncoder().encode(salted);
        const buf = await window.crypto.subtle.digest('SHA-256', enc);
        return 'sha_' + Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (_) {}
    return fallbackHash(salted);
  }

  function makeSyncHash(password) {
    return fallbackHash('FL_v5_SALT::' + String(password || ''));
  }

  function seedDefaultUsers() {
    const now = new Date().toISOString();
    return [
      {
        id: 'usr_admin_01',
        name: 'FoundersLens Admin',
        email: 'admin@founderslens.app',
        company: 'FoundersLens HQ',
        role: 'admin',
        plan: 'accelerator',
        credits: 9999,
        auditsRun: 14,
        status: 'active',
        passHash: makeSyncHash('Admin@FL2026'),
        passAlgo: 'sync',
        createdAt: now,
        lastLoginAt: now
      },
      {
        id: 'usr_founder_01',
        name: 'Zainab Khalid',
        email: 'founder@founderslens.app',
        company: 'SchemaDock Labs',
        role: 'user',
        plan: 'pro',
        credits: 5,
        auditsRun: 2,
        status: 'active',
        passHash: makeSyncHash('Founder@2026'),
        passAlgo: 'sync',
        createdAt: now,
        lastLoginAt: now
      },
      {
        id: 'usr_founder_02',
        name: 'Hamza Tariq',
        email: 'hamza@bazaarpulse.ai',
        company: 'BazaarPulse AI',
        role: 'user',
        plan: 'starter',
        credits: 2,
        auditsRun: 1,
        status: 'active',
        passHash: makeSyncHash('Founder@2026'),
        passAlgo: 'sync',
        createdAt: now,
        lastLoginAt: now
      }
    ];
  }

  function getUsers() {
    try {
      const raw = localStorage.getItem(FL_CONFIG.STORAGE_KEYS.USERS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (_) {}
    const seeded = seedDefaultUsers();
    saveUsers(seeded);
    return seeded;
  }

  function saveUsers(list) {
    try {
      localStorage.setItem(FL_CONFIG.STORAGE_KEYS.USERS, JSON.stringify(list));
    } catch (_) {}
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(FL_CONFIG.STORAGE_KEYS.SESSION) || sessionStorage.getItem(FL_CONFIG.STORAGE_KEYS.SESSION);
      if (!raw) return null;
      const sess = JSON.parse(raw);
      const user = getUsers().find(u => u.id === sess.userId);
      if (!user || user.status === 'suspended') {
        logout();
        return null;
      }
      return user;
    } catch (_) {
      return null;
    }
  }

  function setSession(user, remember) {
    const payload = JSON.stringify({
      userId: user.id,
      role: user.role,
      email: user.email,
      issuedAt: new Date().toISOString()
    });
    try {
      localStorage.removeItem(FL_CONFIG.STORAGE_KEYS.SESSION);
      sessionStorage.removeItem(FL_CONFIG.STORAGE_KEYS.SESSION);
      if (remember !== false) localStorage.setItem(FL_CONFIG.STORAGE_KEYS.SESSION, payload);
      else sessionStorage.setItem(FL_CONFIG.STORAGE_KEYS.SESSION, payload);
    } catch (_) {}
  }

  function logout() {
    try {
      localStorage.removeItem(FL_CONFIG.STORAGE_KEYS.SESSION);
      sessionStorage.removeItem(FL_CONFIG.STORAGE_KEYS.SESSION);
    } catch (_) {}
  }

  function isAdmin(user) {
    const u = user || getSession();
    return Boolean(u && u.role === 'admin');
  }

  function validatePasswordStrength(pw) {
    const s = String(pw || '');
    let score = 0;
    if (s.length >= 8) score++;
    if (/[A-Z]/.test(s)) score++;
    if (/[a-z]/.test(s)) score++;
    if (/[0-9]/.test(s)) score++;
    if (/[^A-Za-z0-9]/.test(s)) score++;
    const label = score <= 2 ? 'Weak' : (score === 3 ? 'Fair' : (score === 4 ? 'Strong' : 'Institutional'));
    return { score, label, ok: s.length >= 6 };
  }

  async function verifyPassword(user, plainPassword) {
    if (!user) return false;
    if (user.passAlgo === 'sync') {
      return user.passHash === makeSyncHash(plainPassword);
    }
    const h = await hashPassword(plainPassword);
    return user.passHash === h || user.passHash === makeSyncHash(plainPassword);
  }

  async function login(email, password, remember = true) {
    const normEmail = String(email || '').trim().toLowerCase();
    if (!normEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normEmail)) {
      return { ok: false, error: 'Enter a valid email address.' };
    }
    if (!password) {
      return { ok: false, error: 'Enter your account password.' };
    }
    const users = getUsers();
    const user = users.find(u => u.email.toLowerCase() === normEmail);
    if (!user) {
      return { ok: false, error: 'No account found with that email. Check spelling or sign up.' };
    }
    if (user.status === 'suspended') {
      return { ok: false, error: 'This account has been suspended by an administrator.' };
    }
    const valid = await verifyPassword(user, password);
    if (!valid) {
      return { ok: false, error: 'Incorrect password. Please try again.' };
    }
    user.lastLoginAt = new Date().toISOString();
    saveUsers(users);
    setSession(user, remember);
    return { ok: true, user };
  }

  async function signup({ name, email, company, password, confirmPassword }) {
    const cleanName = String(name || '').trim();
    const normEmail = String(email || '').trim().toLowerCase();
    const cleanCompany = String(company || '').trim();
    if (cleanName.length < 2) return { ok: false, error: 'Enter your full name (min 2 characters).' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normEmail)) return { ok: false, error: 'Enter a valid work or personal email.' };
    if (String(password || '').length < 6) return { ok: false, error: 'Password must be at least 6 characters long.' };
    if (password !== confirmPassword) return { ok: false, error: 'Passwords do not match.' };

    const users = getUsers();
    if (users.some(u => u.email.toLowerCase() === normEmail)) {
      return { ok: false, error: 'An account with this email already exists. Sign in instead.' };
    }

    const passHash = await hashPassword(password);
    const now = new Date().toISOString();
    const newUser = {
      id: 'usr_' + Date.now(),
      name: cleanName,
      email: normEmail,
      company: cleanCompany || 'Independent Founder',
      role: 'user',
      plan: 'starter',
      credits: 3,
      auditsRun: 0,
      status: 'active',
      passHash,
      passAlgo: passHash.startsWith('sha_') ? 'sha' : 'sync',
      createdAt: now,
      lastLoginAt: now
    };
    users.unshift(newUser);
    saveUsers(users);
    setSession(newUser, true);
    return { ok: true, user: newUser };
  }

  async function resetPassword(email, newPassword) {
    const normEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normEmail)) return { ok: false, error: 'Enter a valid email address.' };
    if (String(newPassword || '').length < 6) return { ok: false, error: 'New password must be at least 6 characters.' };
    const users = getUsers();
    const user = users.find(u => u.email.toLowerCase() === normEmail);
    if (!user) return { ok: false, error: 'No account found with that email.' };
    const passHash = await hashPassword(newPassword);
    user.passHash = passHash;
    user.passAlgo = passHash.startsWith('sha_') ? 'sha' : 'sync';
    saveUsers(users);
    return { ok: true, user };
  }

  async function updateProfile(userId, patch) {
    const users = getUsers();
    const user = users.find(u => u.id === userId);
    if (!user) return { ok: false, error: 'User not found.' };
    if (patch.name && String(patch.name).trim().length >= 2) user.name = String(patch.name).trim();
    if (patch.company !== undefined) user.company = String(patch.company).trim() || 'Independent Founder';
    if (patch.newPassword) {
      if (String(patch.newPassword).length < 6) return { ok: false, error: 'New password must be at least 6 characters.' };
      const passHash = await hashPassword(patch.newPassword);
      user.passHash = passHash;
      user.passAlgo = passHash.startsWith('sha_') ? 'sha' : 'sync';
    }
    saveUsers(users);
    return { ok: true, user };
  }

  // ---- CREDIT & ADMIN MANAGEMENT OPERATIONS ----
  function consumeCredit(userId) {
    const users = getUsers();
    const user = users.find(u => u.id === userId);
    if (!user) return { ok: false, error: 'Session invalid.' };
    if (user.role === 'admin' || user.plan === 'accelerator') {
      user.auditsRun = (user.auditsRun || 0) + 1;
      saveUsers(users);
      return { ok: true, user, remaining: 'Unlimited' };
    }
    if ((user.credits || 0) <= 0) {
      return { ok: false, error: 'Zero audit credits remaining. Upgrade your plan or request credits from Admin.' };
    }
    user.credits = Math.max(0, (user.credits || 0) - 1);
    user.auditsRun = (user.auditsRun || 0) + 1;
    saveUsers(users);
    return { ok: true, user, remaining: user.credits };
  }

  function adminUpdateUser(userId, updates) {
    if (!isAdmin()) return { ok: false, error: 'Admin privileges required.' };
    const users = getUsers();
    const target = users.find(u => u.id === userId);
    if (!target) return { ok: false, error: 'User not found.' };
    if (updates.credits !== undefined) target.credits = Math.max(0, parseInt(updates.credits, 10) || 0);
    if (updates.addCredits !== undefined) target.credits = Math.max(0, (target.credits || 0) + (parseInt(updates.addCredits, 10) || 0));
    if (updates.plan && FL_CONFIG.PLANS[updates.plan]) target.plan = updates.plan;
    if (updates.status && (updates.status === 'active' || updates.status === 'suspended')) {
      if (target.id === getSession()?.id && updates.status === 'suspended') {
        return { ok: false, error: 'Cannot suspend your own active admin account.' };
      }
      target.status = updates.status;
    }
    if (updates.role && (updates.role === 'admin' || updates.role === 'user')) {
      if (target.id === getSession()?.id && updates.role !== 'admin') {
        return { ok: false, error: 'Cannot demote your own active admin account.' };
      }
      target.role = updates.role;
    }
    saveUsers(users);
    return { ok: true, user: target };
  }

  async function adminCreateUser({ name, email, company, password, role, plan, credits }) {
    if (!isAdmin()) return { ok: false, error: 'Admin privileges required.' };
    const normEmail = String(email || '').trim().toLowerCase();
    if (!normEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normEmail)) return { ok: false, error: 'Invalid email.' };
    const users = getUsers();
    if (users.some(u => u.email.toLowerCase() === normEmail)) return { ok: false, error: 'Email already registered.' };
    const passHash = await hashPassword(password || 'Founder@2026');
    const now = new Date().toISOString();
    const u = {
      id: 'usr_' + Date.now(),
      name: String(name || 'New Account').trim(),
      email: normEmail,
      company: String(company || 'Venture').trim(),
      role: role === 'admin' ? 'admin' : 'user',
      plan: FL_CONFIG.PLANS[plan] ? plan : 'starter',
      credits: Math.max(0, parseInt(credits, 10) || 3),
      auditsRun: 0,
      status: 'active',
      passHash,
      passAlgo: passHash.startsWith('sha_') ? 'sha' : 'sync',
      createdAt: now,
      lastLoginAt: null
    };
    users.unshift(u);
    saveUsers(users);
    return { ok: true, user: u };
  }

  function adminDeleteUser(userId) {
    if (!isAdmin()) return { ok: false, error: 'Admin privileges required.' };
    if (userId === getSession()?.id) return { ok: false, error: 'Cannot delete your own active admin account.' };
    const users = getUsers().filter(u => u.id !== userId);
    saveUsers(users);
    return { ok: true };
  }

  return {
    getUsers,
    getSession,
    isAdmin,
    logout,
    login,
    signup,
    resetPassword,
    updateProfile,
    consumeCredit,
    validatePasswordStrength,
    adminUpdateUser,
    adminCreateUser,
    adminDeleteUser
  };
})();
