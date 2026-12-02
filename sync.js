// Live sync between your devices, using your own free Firebase project.
// How it works: every change is saved on the device first and put in an "outbox".
// When there is internet, the outbox is uploaded, and changes made on your other
// devices are downloaded within seconds. If the same entry was edited on two
// devices, the newest edit wins.
const B = 'https://www.gstatic.com/firebasejs/10.12.2/';
const AB = window.AB;
let uid = null, email = '', unsub = null, timer = null, flushing = false, again = false, booted = false;
window.ABSync = { kick: () => {}, signIn: () => {}, signOut: () => {} };

const ready = () => AB.ready ? Promise.resolve() : new Promise(r => window.addEventListener('ab-ready', r, { once: true }));
const msg = e => {
  const c = (e && e.code) || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login/.test(c)) return 'Mobile number or password is wrong.';
  if (/operation-not-allowed/.test(c)) return 'Sign-in is switched off in Firebase. Open Authentication → Sign-in method → Email/Password and turn it on (guide step 3d).';
  if (/too-many-requests/.test(c)) return 'Too many tries. Wait a few minutes and try again.';
  if (/network-request-failed|unavailable/.test(c)) return 'No internet right now. It will sync when you are back online.';
  if (/permission-denied/.test(c)) return 'This mobile number is not allowed in the database rules yet. Add it to the rules (guide step 3c) and tap Sync now.';
  if (/resource-exhausted/.test(c)) return 'Free daily limit reached. Sync resumes tomorrow; entries are safe on this device.';
  return (e && e.message) || 'Unknown problem';
};

async function boot() {
  if (booted) return;
  await ready();
  let firebaseConfig;
  try { ({ firebaseConfig } = await import('./firebase-config.js?v=' + Date.now())); }
  catch (e) {
    if (!navigator.onLine) { AB.status('offline', 'Sync starts when internet is available.'); window.addEventListener('online', boot, { once: true }); return; }
    AB.status('cfg', 'firebase-config.js has a typo. Check that every value is inside "quotes", each line ends with a comma, and the first and last lines were not changed.'); return;
  }
  if (!firebaseConfig || !firebaseConfig.apiKey || !firebaseConfig.projectId) { AB.status('off'); return; }
  if (!/^AIza/.test(firebaseConfig.apiKey)) { AB.status('cfg', 'The apiKey in firebase-config.js looks wrong. It should start with AIza. Copy it again from Firebase.'); return; }
  AB.status('wait');
  let A, Au, F;
  try {
    [A, Au, F] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'), import(B + 'firebase-firestore.js')]);
  } catch (e) {
    AB.status(navigator.onLine ? 'cfg' : 'offline', navigator.onLine ? 'Could not load the sync library from gstatic.com. Check your internet or try again later.' : 'Sync starts when internet is available.');
    window.addEventListener('online', boot, { once: true });
    return;
  }
  booted = true;
  const app = A.initializeApp(firebaseConfig);
  const auth = Au.getAuth(app);
  try { await Au.setPersistence(auth, Au.indexedDBLocalPersistence); } catch (e) {}
  const db = F.getFirestore(app);
  // One shared book for everyone allowed in the database rules.
  const col = () => F.collection(db, 'books', 'main', 'rec');

  // download: everything changed on the server since the last sync, then live updates
  function listen() {
    if (unsub) unsub();
    const last = AB.state().sync.last || 0;
    const q = F.query(col(), F.where('su', '>', F.Timestamp.fromMillis(last)), F.orderBy('su'));
    unsub = F.onSnapshot(q, snap => {
      const docs = []; let mx = AB.state().sync.last || 0;
      snap.docChanges().forEach(c => {
        if (c.type === 'removed') return;
        const d = c.doc.data({ serverTimestamps: 'none' });
        if (!d || !d.su) return; // our own upload, not confirmed yet
        mx = Math.max(mx, d.su.toMillis()); docs.push(d);
      });
      if (docs.length) AB.applyRemote(docs, mx);
      if (!flushing) AB.status(navigator.onLine ? 'ok' : 'offline', '', email);
    }, err => { AB.status('err', msg(err), email); unsub = null; setTimeout(() => uid && listen(), 30000); });
  }

  // upload: everything waiting in the outbox
  async function flush() {
    if (!uid) return;
    if (flushing) { again = true; return; }
    flushing = true; AB.status('busy', '', email);
    try {
      do {
        again = false;
        for (const key of Object.keys(AB.state().sync.out)) {
          const i = key.indexOf(':'), k = key.slice(0, i), id = key.slice(i + 1), r = AB.get(k, id);
          if (!r) { AB.done(key); continue; }
          const u = r.u || 0;
          await F.setDoc(F.doc(col(), k + '_' + id), { k, id, u, su: F.serverTimestamp(), data: JSON.parse(JSON.stringify(r)) });
          AB.done(key, u);
        }
      } while (again);
      AB.status('ok', '', email);
    } catch (e) {
      AB.status(navigator.onLine ? 'err' : 'offline', navigator.onLine ? msg(e) : '', email);
      setTimeout(() => kick(true), 30000);
    } finally { flushing = false; }
  }
  function kick(now) { clearTimeout(timer); timer = setTimeout(flush, now ? 0 : 800); }

  Au.onAuthStateChanged(auth, u => {
    if (unsub) { unsub(); unsub = null; }
    if (!u) { uid = null; email = ''; AB.status('out'); return; }
    uid = u.uid; email = u.email || '';
    AB.newUser('books/main');
    listen(); kick(true);
  });
  window.ABSync = {
    kick,
    signIn: (e, p) => Au.signInWithEmailAndPassword(auth, e, p).catch(err => AB.status('out', msg(err), '')),
    signOut: () => Au.signOut(auth)
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kick(true); });
}
boot();
