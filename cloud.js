/* PatternEdge cloud workspace — Phase E cloud-safety patch.
   Deploy note: this file ships as cloud.js (index.html references cloud.js). */
(() => {
  let client, org, rev = null;
  const q = id => document.getElementById(id),
    status = t => { q('cloudStatus').textContent = t },
    CONFIG_KEY = 'patternedge-cloud-config';

  async function run(fn) { try { await fn() } catch (e) { status(e.message || String(e)) } }
  function check(r) { if (r.error) throw r.error; return r.data }
  function saveConfig(url, key) { try { localStorage.setItem(CONFIG_KEY, JSON.stringify({ url, key })) } catch {} }
  function loadConfig() {
    try {
      const raw = localStorage.getItem(CONFIG_KEY);
      if (!raw) return null;
      const c = JSON.parse(raw);
      if (c && typeof c.url === 'string' && typeof c.key === 'string') return c;
    } catch {}
    return null;
  }

  /* Counts helper: teams, games, players, films, confirmed highlights.
     Confirmed highlights = sum of film.highlights lengths; if that sum is
     zero, fall back to scanCandidates with status 'confirmed'. */
  function counts(d) {
    d = d || {};
    const teams = Array.isArray(d.teams) ? d.teams : [],
      games = Array.isArray(d.games) ? d.games : [];
    let players = 0, films = 0, highlights = 0, confirmed = 0;
    teams.forEach(t => { players += Array.isArray(t && t.players) ? t.players.length : 0 });
    games.forEach(g => {
      (Array.isArray(g && g.films) ? g.films : []).forEach(f => {
        films++;
        highlights += Array.isArray(f && f.highlights) ? f.highlights.length : 0;
        confirmed += (Array.isArray(f && f.scanCandidates) ? f.scanCandidates : [])
          .filter(c => c && c.status === 'confirmed').length;
      });
    });
    return { teams: teams.length, games: games.length, players, films, highlights: highlights || confirmed };
  }
  function fmt(c) {
    return c.teams + ' teams, ' + c.games + ' games, ' + c.players + ' players, ' +
      c.films + ' films, ' + c.highlights + ' confirmed highlights';
  }
  async function fetchRow() {
    return check(await client.from('coaching_snapshots').select('payload,revision').eq('org_id', org).maybeSingle());
  }

  async function connect() {
    const url = q('cloudUrl').value.trim(), key = q('cloudKey').value.trim();
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) || !key) throw Error('Enter hosted Supabase URL and public key');
    if (key.startsWith('sb_secret_')) throw Error('Use a public key only');
    if (key.split('.').length === 3) {
      const p = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (p.role !== 'anon') throw Error('Use anon key only');
    } else if (!key.startsWith('sb_publishable_')) throw Error('Use publishable key');
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    client = createClient(url, key, { auth: { persistSession: true } });
    saveConfig(url, key);
    org = null; rev = null;
    status('Connected. Sign in or register.');
  }

  async function list() {
    const rows = check(await client.from('organizations').select('id,name'));
    q('cloudOrg').replaceChildren(...rows.map(x => new Option(x.name, x.id)));
    org = q('cloudOrg').value;
    rev = null;
    status("Signed in. Upload saves this device's data to the cloud; Load replaces this device's data with the cloud copy.");
  }

  q('cloudOrg').onchange = () => { org = q('cloudOrg').value; rev = null };
  q('cloudConnect').onclick = () => run(connect);
  q('cloudRegister').onclick = () => run(async () => {
    check(await client.auth.signUp({ email: q('cloudEmail').value, password: q('cloudPassword').value, options: { emailRedirectTo: location.origin + location.pathname } }));
    q('cloudPassword').value = '';
    status('Registration submitted. Confirm email if required, then sign in.');
  });
  q('cloudLogin').onclick = () => run(async () => {
    check(await client.auth.signInWithPassword({ email: q('cloudEmail').value, password: q('cloudPassword').value }));
    q('cloudPassword').value = '';
    await list();
  });
  q('cloudLogout').onclick = () => run(async () => {
    check(await client.auth.signOut());
    org = null; rev = null;
    q('cloudOrg').replaceChildren();
    status('Signed out. Local coaching data remains on this device.');
  });
  q('cloudCreate').onclick = () => run(async () => {
    check(await client.rpc('create_org', { n: q('cloudName').value }));
    await list();
  });

  q('cloudLoad').onclick = () => run(async () => {
    if (!org) throw Error('Select organization');
    const row = await fetchRow();
    if (!row) { rev = 0; status('Empty organization. Ready for first upload.'); return }
    const local = counts(db), cloud = counts(row.payload);
    if (!confirm(
      'Load cloud revision ' + row.revision + ' onto this device?\n\n' +
      'This device: ' + fmt(local) + '\n' +
      'Cloud: ' + fmt(cloud) + '\n\n' +
      "Loading replaces this device's data with the cloud copy."
    )) return;
    const richer = [];
    if (local.teams > cloud.teams) richer.push('teams (' + local.teams + ' here vs ' + cloud.teams + ' in the cloud)');
    if (local.games > cloud.games) richer.push('games (' + local.games + ' here vs ' + cloud.games + ' in the cloud)');
    if (local.highlights > cloud.highlights) richer.push('confirmed highlights (' + local.highlights + ' here vs ' + cloud.highlights + ' in the cloud)');
    if (richer.length && !confirm(
      'This device has more ' + richer.join(', ') + ' than the cloud copy.\n\n' +
      'Loading will remove that extra data from this device.\n\n' +
      "A recovery checkpoint of this device's current data will be saved first. " +
      'You can bring it back later in Settings → Restore checkpoint.\n\nContinue?'
    )) return;
    try { const slim = JSON.parse(JSON.stringify(db)); (function walk(o){ if(o && typeof o==='object'){ if(typeof o.thumb==='string' && o.thumb.startsWith('data:')) o.thumb=''; for(const k in o) walk(o[k]); } })(slim); localStorage.setItem('patternedge-recovery-v1', JSON.stringify(slim)) }
    catch { throw Error('Recovery checkpoint failed; export backup and free storage before loading.') }
    if (!Array.isArray(row.payload.teams) || !Array.isArray(row.payload.games) || !Array.isArray(row.payload.patterns)) throw Error('Invalid backup');
    db = row.payload;
    save();
    rev = row.revision;
    status('Loaded revision ' + rev + ". Your previous device data was saved as a recovery checkpoint — Settings → Restore checkpoint brings it back.");
  });

  q('cloudSave').onclick = () => run(async () => {
    if (!org) throw Error('Select organization');
    /* Fetch the current cloud row for counts and the concurrency revision
       WITHOUT replacing this device's data, so a first upload never forces
       a destructive Load first. */
    const row = await fetchRow();
    const baseRev = row ? row.revision : 0;
    const local = counts(db), cloud = counts(row ? row.payload : null);
    let msg =
      "Upload this device's data to the cloud?\n\n" +
      'This device: ' + fmt(local) + '\n' +
      'Cloud (revision ' + baseRev + '): ' + fmt(cloud) + '\n\n' +
      "Uploading replaces the cloud copy. This device's data is not changed. " +
      'Verify no other organization data is included.';
    const cloudRicher = [];
    if (cloud.games > local.games) cloudRicher.push('games (' + cloud.games + ' in the cloud vs ' + local.games + ' here)');
    if (cloud.highlights > local.highlights) cloudRicher.push('confirmed highlights (' + cloud.highlights + ' in the cloud vs ' + local.highlights + ' here)');
    if (cloudRicher.length) msg += '\n\nWarning: the cloud copy has more ' + cloudRicher.join(', ') +
      ' than this device. Uploading will replace that cloud copy.';
    if (!confirm(msg)) return;
    rev = check(await client.rpc('save_snapshot', { o: org, p: db, r: baseRev }));
    status('Uploaded revision ' + rev + '; original video files excluded.');
  });

  (function init() {
    const cfg = loadConfig();
    if (!cfg) return;
    q('cloudUrl').value = cfg.url;
    q('cloudKey').value = cfg.key;
    run(async () => {
      await connect();
      const { data } = await client.auth.getSession();
      if (data && data.session) await list();
    });
  })();
})();
