// رشيقة — accounts and saving.
// With a Firebase config in firebase-config.js, accounts and data live in Firebase (Auth + Firestore),
// so they come back on any device. Without one, the app runs in try-out mode and keeps data in this browser only.
(function () {
  const USER_DOMAIN = 'users.rashiqa.app'; // username-only accounts get an internal address; nothing is ever emailed to it
  const toEmail = id => (id.includes('@') ? id.trim().toLowerCase() : id.trim().toLowerCase().replace(/\s+/g, '') + '@' + USER_DOMAIN);

  const arMsg = code => ({
    'auth/invalid-email': 'الإيميل مكتوب غلط',
    'auth/user-not-found': 'ما في حساب بهاد الإيميل أو الاسم',
    'auth/wrong-password': 'كلمة السر غلط',
    'auth/invalid-credential': 'الإيميل أو كلمة السر غلط',
    'auth/email-already-in-use': 'في حساب بهاد الإيميل من قبل، جربي تسجلي دخول',
    'auth/weak-password': 'كلمة السر لازم تكون 6 أحرف أو أكثر',
    'auth/popup-closed-by-user': 'سكّرتي نافذة جوجل قبل ما تخلص',
    'auth/network-request-failed': 'في مشكلة بالإنترنت، جربي كمان مرة',
    'auth/too-many-requests': 'محاولات كتير، استني شوي وجربي',
    'auth/unauthorized-domain': 'لازم نضيف عنوان الموقع بـ Authorized domains بإعدادات Firebase',
    'auth/operation-not-allowed': 'الدخول بجوجل لسا مش مشغل بإعدادات Firebase',
    'auth/popup-blocked': 'المتصفح منع نافذة جوجل، جربي كمان مرة'
  }[code] || 'صار خطأ، جربي كمان مرة');

  // ---------- try-out mode (this browser only) ----------
  const ls = {
    get(k, d) { try { const v = localStorage.getItem('slim:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('slim:' + k, JSON.stringify(v)); } catch (e) { } }
  };
  async function hash(s) {
    try {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('slim|' + s));
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    } catch (e) { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0; return 'h' + h; }
  }
  const Local = {
    mode: 'local',
    async init() { },
    onAuth(cb) { this._cb = cb; const uid = ls.get('session', null); const u = uid && ls.get('accounts', {})[uid]; cb(u ? { uid, email: u.email, name: u.name } : null); },
    async signIn(id, pass) {
      const email = toEmail(id), accs = ls.get('accounts', {});
      const uid = Object.keys(accs).find(k => accs[k].email === email);
      if (!uid) throw new Error(arMsg('auth/user-not-found'));
      if (accs[uid].pass !== await hash(pass)) throw new Error(arMsg('auth/wrong-password'));
      ls.set('session', uid); this._cb({ uid, email, name: accs[uid].name });
    },
    async signUp(name, id, pass) {
      if (pass.length < 6) throw new Error(arMsg('auth/weak-password'));
      const email = toEmail(id), accs = ls.get('accounts', {});
      if (Object.values(accs).some(a => a.email === email)) throw new Error(arMsg('auth/email-already-in-use'));
      const uid = 'u' + Date.now().toString(36);
      accs[uid] = { email, name, pass: await hash(pass) }; ls.set('accounts', accs); ls.set('session', uid);
      this._cb({ uid, email, name });
    },
    async google() { throw new Error('الدخول بجوجل بيشتغل على موقع رشيقة الحقيقي. هون بتقدري تجربي بدون حساب.'); },
    async trial() { const uid = 'trial'; const accs = ls.get('accounts', {}); accs[uid] = accs[uid] || { email: '', name: 'تجربة' }; ls.set('accounts', accs); ls.set('session', uid); this._cb({ uid, email: '', name: accs[uid].name }); },
    async reset() { throw new Error('استرجاع كلمة السر بيشتغل بعد ربط Firebase.'); },
    async signOut() { ls.set('session', null); this._cb(null); },
    async getProfile(uid) { return ls.get('p:' + uid, null); },
    async saveProfile(uid, p) { ls.set('p:' + uid, p); },
    async getDay(uid, key) { return ls.get('d:' + uid + ':' + key, null); },
    async saveDay(uid, key, d) { ls.set('d:' + uid + ':' + key, d); },
    // collections: measures, inbody, labs, journal, media
    async list(uid, col) { const o = ls.get('c:' + uid + ':' + col, {}); return Object.keys(o).map(id => Object.assign({ id }, o[id])); },
    async get(uid, col, id) { const o = ls.get('c:' + uid + ':' + col, {}); return o[id] ? Object.assign({ id }, o[id]) : null; },
    async put(uid, col, id, data) { const o = ls.get('c:' + uid + ':' + col, {}); o[id] = data; try { localStorage.setItem('slim:c:' + uid + ':' + col, JSON.stringify(o)); } catch (e) { throw new Error('ما في مكان كافي على هاد الجهاز'); } },
    async del(uid, col, id) { const o = ls.get('c:' + uid + ':' + col, {}); delete o[id]; ls.set('c:' + uid + ':' + col, o); }
  };

  // ---------- Firebase mode ----------
  const V = '10.12.2';
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const Fire = {
    mode: 'firebase',
    async init(cfg) {
      for (const m of ['app', 'auth', 'firestore']) await load(`https://www.gstatic.com/firebasejs/${V}/firebase-${m}-compat.js`);
      firebase.initializeApp(cfg);
      this.auth = firebase.auth(); this.db = firebase.firestore();
      try { await this.db.enablePersistence({ synchronizeTabs: true }); } catch (e) { }
      try { await this.auth.getRedirectResult(); } catch (e) { }
    },
    onAuth(cb) { this.auth.onAuthStateChanged(u => cb(u ? { uid: u.uid, email: u.email, name: u.displayName } : null)); },
    async signIn(id, pass) { try { await this.auth.signInWithEmailAndPassword(toEmail(id), pass); } catch (e) { throw new Error(arMsg(e.code)); } },
    async signUp(name, id, pass) {
      try { const c = await this.auth.createUserWithEmailAndPassword(toEmail(id), pass); await c.user.updateProfile({ displayName: name }); }
      catch (e) { throw new Error(arMsg(e.code)); }
    },
    async google() {
      const pr = new firebase.auth.GoogleAuthProvider();
      const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
      try { if (standalone) await this.auth.signInWithRedirect(pr); else await this.auth.signInWithPopup(pr); }
      catch (e) {
        if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) return this.auth.signInWithRedirect(pr);
        throw new Error(arMsg(e.code));
      }
    },
    async reset(id) {
      const email = toEmail(id);
      if (email.endsWith(USER_DOMAIN)) throw new Error('استرجاع كلمة السر بيحتاج حساب بإيميل حقيقي.');
      try { await this.auth.sendPasswordResetEmail(email); } catch (e) { throw new Error(arMsg(e.code)); }
    },
    async signOut() { await this.auth.signOut(); },
    async getProfile(uid) { const d = await this.db.doc('users/' + uid).get(); return d.exists ? d.data() : null; },
    async saveProfile(uid, p) { await this.db.doc('users/' + uid).set(p); },
    async getDay(uid, key) { const d = await this.db.doc(`users/${uid}/days/${key}`).get(); return d.exists ? d.data() : null; },
    async saveDay(uid, key, d) { await this.db.doc(`users/${uid}/days/${key}`).set(d); },
    async list(uid, col) { const q = await this.db.collection(`users/${uid}/${col}`).get(); return q.docs.map(d => Object.assign({ id: d.id }, d.data())); },
    async get(uid, col, id) { const d = await this.db.doc(`users/${uid}/${col}/${id}`).get(); return d.exists ? Object.assign({ id: d.id }, d.data()) : null; },
    async put(uid, col, id, data) { await this.db.doc(`users/${uid}/${col}/${id}`).set(data); },
    async del(uid, col, id) { await this.db.doc(`users/${uid}/${col}/${id}`).delete(); }
  };

  window.SlimStore = async function () {
    const cfg = window.SLIM_FIREBASE_CONFIG;
    if (cfg && cfg.apiKey) {
      try { await Fire.init(cfg); return Fire; } catch (e) { console.warn('Firebase did not load, using try-out mode', e); }
    }
    await Local.init(); return Local;
  };
})();
