/* Gotta Catch 'em All — Pokédex delle carte. Vanilla JS, nessun build step. */
(() => {
  'use strict';

  // PMDCollab portraits packed in one 40x30 atlas (40px cells)
  const ATLAS = { cols: 40, rows: 30 };
  const spritePos = e => `--sx:${(e.si % ATLAS.cols) / (ATLAS.cols - 1) * 100}%;--sy:${Math.floor(e.si / ATLAS.cols) / (ATLAS.rows - 1) * 100}%`;
  const sprite = e => `<i class="sp" style="${spritePos(e)}"></i>`;
  const PTCG = 'https://api.pokemontcg.io/v2/cards';
  const TCGDEX = 'https://api.tcgdex.net/v2';
  const LS = { col: 'pdx.collection.v3', gh: 'pdx.github.v1', ui: 'pdx.ui.v3', price: 'pdx.prices.v2' };
  const GROUPS = [
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(g => ({ id: 'g' + g, tab: 'Gen ' + ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][g - 1],
      title: ['Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unima', 'Kalos', 'Alola', 'Galar', 'Paldea'][g - 1], cols: 4,
      // version colours of each generation's pair of games, used for the waves and the cover
      theme: [['#e3350d', '#3b6fd8', '#f2b807'], ['#d4a017', '#9aa7b8', '#4bb3c7'], ['#c8102e', '#1f5fbf', '#2fae63'], ['#5b8fd9', '#d98bb3', '#a77bd1'],
        ['#2b2b2b', '#e9e9e9', '#3fb6a8'], ['#1f76d2', '#e0283a', '#2fae63'], ['#f28a1a', '#7a4fd6', '#1fb5a6'], ['#14a3d9', '#d6267a', '#f2b807'], ['#e3350d', '#7b3fd1', '#f29e0d']][g - 1] })),
    { id: 'mega', tab: 'Mega', title: 'Megaevoluzioni', cols: 3, theme: ['#7b3fd1', '#e0479e', '#38c6d9'] },
    { id: 'regional', tab: 'Regionali', title: 'Forme regionali', cols: 3, theme: ['#2fae63', '#1f76d2', '#f2b807'] },
    { id: 'missing', tab: 'Mancanti', title: 'Pokémon mancanti', cols: 0, theme: ['#f2b807', '#e3350d', '#1f5fbf'] },
    { id: 'doppie', tab: 'Doppie', title: 'Doppie', cols: 0, theme: ['#2fae63', '#1f76d2', '#f2b807'] },
    { id: 'pocket', tab: 'Pokédex Pocket', title: 'Pokédex Pocket', cols: 0, theme: ['#14a3d9', '#7b3fd1', '#f2b807'] },
    { id: 'bubi', tab: 'Sezione Bubi', title: 'Sezione Bubi', cols: 0, theme: ['#4a7fe0', '#e9466f', '#5bbdbd'] },
  ];
  const DESIRE = { Strong: { l: 'Tanto', o: 0 }, Medium: { l: 'Medio', o: 1 }, Weak: { l: 'Poco', o: 2 } };
  const TYPE_COLORS = { Normal: '#9a9a6e', Fire: '#e5662c', Water: '#4a7fe0', Electric: '#e6b412', Grass: '#4fa83d', Ice: '#5bbdbd',
    Fighting: '#b8322a', Poison: '#9640a0', Ground: '#c9a14a', Flying: '#8a74d8', Psychic: '#e9466f', Bug: '#8fa31a',
    Rock: '#a8902f', Ghost: '#62508c', Dragon: '#5c34e8', Dark: '#5a4638', Steel: '#8e8eaa', Fairy: '#d9709a' };
  const TYPE_IT = { Normal: 'Normale', Fire: 'Fuoco', Water: 'Acqua', Electric: 'Elettro', Grass: 'Erba', Ice: 'Ghiaccio',
    Fighting: 'Lotta', Poison: 'Veleno', Ground: 'Terra', Flying: 'Volante', Psychic: 'Psico', Bug: 'Coleottero', Rock: 'Roccia',
    Ghost: 'Spettro', Dragon: 'Drago', Dark: 'Buio', Steel: 'Acciaio', Fairy: 'Folletto' };
  const STAT_LABELS = ['PS', 'Attacco', 'Difesa', 'Att. Sp.', 'Dif. Sp.', 'Velocità'];
  const ART_RC = new Set(['AR', 'SAR', 'CHR', 'CSR', 'MA']);
  // full arts: the only cards that count towards completing the Pokédex
  const FA_RC = new Set(['AR', 'SAR', 'MUR', 'MA', 'CHR', 'CSR', 'SSR', 'SEC']);   // no SR / UR
  const SKIP_SETS = new Set(['sv3pt5', 'SV2a']);   // 151 (INT and JP) left out of the full arts by choice
  const isFA = c => FA_RC.has(c.rc) && !SKIP_SETS.has(c.sid) && !/VMAX/.test(c.n);   // and no VMAX cards
  const RC_LABEL = { Common: 'Comune', Uncommon: 'Non comune', Rare: 'Rara', RR: 'Doppia rara', RRR: 'Tripla rara', AR: 'Art rare', SAR: 'Special art rare',
    SR: 'Super rara', UR: 'Secret / Hyper rare', MUR: 'Mega hyper rare', MA: 'Mega attack rare', CHR: 'Character rare', CSR: 'Character super rare',
    S: 'Shiny', SSR: 'Shiny super rare', ACE: 'ACE SPEC', K: 'Radiante', PR: 'Promo', CC: 'Classic collection', AMZ: 'Amazing rare', SEC: 'Secret (numero oltre il totale del set)' };
  const RFILTERS = [
    ['all', 'Tutte le full art', () => true],
    ['art', 'AR / CHR', r => ['AR', 'CHR'].includes(r)],
    ['sar', 'SAR / CSR', r => ['SAR', 'CSR'].includes(r)],
    ['secret', 'MA / MUR / SSR / SEC', r => ['MUR', 'SSR', 'MA', 'SEC'].includes(r)],
  ];
  const LANGS = { int: ['ITA', 'ENG', 'FRA', 'DEU', 'ESP', 'POR'], jp: ['JPN', 'KOR', 'CHN'] };

  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch {} },
  };
  const eur = n => (n || 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
  const dexStr = n => '#' + String(n).padStart(4, '0');
  const uid = () => Math.random().toString(36).slice(2, 10);

  let ENTRIES = [], BY_ID = new Map(), SETS = [], META = {};
  let remote = null, col = { version: 2, updated: null, cards: {} }, dirty = false;
  const ui = Object.assign({ group: 'g1', filter: 'all', view: 'grid', face: 'card', tap: 'col', q: '', src: 'all', rf: 'all', langInt: 'ITA', langJp: 'JPN' }, store.get(LS.ui, {}));
  const priceCache = store.get(LS.price, {});   // cid -> {p, t}
  let current = null, selUid = null, photoMode = false;

  /* ---------------- collection model ---------------- */
  // col.cards[entryId] = { cover: <uid>, list: [ {uid, cid?, src?, set, sid?, number, rarity, rc, lang, variant, year, img, price, value, art} ] }
  function migrate(c) {
    const out = { version: 2, updated: c.updated || null, pricesUpdated: c.pricesUpdated, cards: {}, targets: (c.targets || []).map(t => Object.assign({ uid: uid() }, t)), bubi: c.bubi || {}, pocketCover: c.pocketCover || {}, doppie: (c.doppie || []).map(d => Object.assign({ uid: uid() }, d)) };
    for (const [k, v] of Object.entries(c.cards || {})) {
      if (v && Array.isArray(v.list)) {
        v.list.forEach(x => { x.uid = x.uid || uid(); });
        if (typeof v.cover === 'number') v.cover = v.list[v.cover]?.uid;
        if (!String(v.cover).startsWith('sprite') && !v.list.some(x => x.uid === v.cover)) v.cover = v.list[0]?.uid;
        if (v.list.length) out.cards[k] = v;
      } else if (v) {
        const x = Object.assign({ uid: uid(), rc: v.rarity }, v);
        out.cards[k] = { cover: x.uid, list: [x] };
      }
    }
    return out;
  }
  const ts = v => v ? new Date(v).getTime() || 0 : 0;
  // copy newer prices (e.g. from the automatic update on GitHub) into a collection without touching anything else
  function mergePrices(dst, src) {
    for (const [k, e] of Object.entries(src.cards || {})) {
      const d = dst.cards?.[k]; if (!d) continue;
      for (const x of e.list || []) {
        const y = d.list.find(z => z.uid === x.uid);
        if (y && x.price != null && ts(x.priceAt) > ts(y.priceAt)) { y.price = x.price; y.priceAt = x.priceAt; if (x.tdx) y.tdx = x.tdx; }
      }
    }
    if (ts(src.pricesUpdated) > ts(dst.pricesUpdated)) dst.pricesUpdated = src.pricesUpdated;
    return dst;
  }
  const isArt = x => x.rc ? FA_RC.has(x.rc) : !!x.art;   // rarity decides; manual cards without one use the flag
  const mine = id => (col.cards[id]?.list || []).filter(isArt);   // only full arts count
  const isOwned = id => mine(id).length > 0;
  const cover = id => { const e = col.cards[id], l = mine(id); return e && (l.find(x => x.uid === e.cover) || l[0]); };
  ui.face = 'card'; ui.filter = 'all'; if (ui.group === 'target') ui.group = 'missing';
  const targets = () => col.targets || (col.targets = []);
  const isTaken = t => !!t.taken || (t.eid && mine(t.eid).some(x => (t.cid && x.cid === t.cid) ||
    (x.set && t.set && x.number && t.number && x.set.toLowerCase() === t.set.toLowerCase() && x.number.split('/')[0].replace(/^0+/, '') === t.number.split('/')[0].replace(/^0+/, ''))));
  const cardValue = x => +(x.value ?? x.price ?? 0) || 0;

  /* ---------------- load ---------------- */
  async function load() {
    fetch('data/meta.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).then(m => { META = m; }).catch(() => {});
    const [p, c, s] = await Promise.all([
      fetch('data/pokedex.json').then(r => r.json()),
      fetch('data/collection.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch('data/sets.json').then(r => r.json()).catch(() => []),
    ]);
    // photos found outside TCGdex (tools/find_images.py): fill owned cards that have none, display only
    // imgfix.json: corrected photos (TCGdex shows the wrong card) – they replace the saved one unless you picked another photo
    Promise.all(['data/extraimg.json', 'data/imgfix.json'].map(u => fetch(u, { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).catch(() => ({})))).then(([x, fx]) => {
      let n = 0;
      for (const e of Object.values(col.cards)) for (const c of e.list) {
        if (!c.cid) continue;
        if (fx[c.cid] && !c.imgFrom && c.img !== fx[c.cid]) { c.img = fx[c.cid]; n++; }
        else if (!c.img && x[c.cid]) { c.img = x[c.cid]; n++; }
      }
      if (n) renderAll();
    });
    ENTRIES = p; ENTRIES.forEach(e => BY_ID.set(e.id, e)); SETS = s;
    remote = migrate(c || {});
    const local = store.get(LS.col, null) || store.get('pdx.collection.v2', null);
    if (local && local.dirty && (!remote.updated || local.updated >= remote.updated)) { col = mergePrices(migrate(local.data), remote); if (!col.targets?.length && remote.targets?.length) col.targets = structuredClone(remote.targets); if (!col.doppie?.length && remote.doppie?.length) col.doppie = structuredClone(remote.doppie); dirty = true; }
    else { col = structuredClone(remote); dirty = false; store.del(LS.col); }
    $('#setList').innerHTML = SETS.map(x => `<option value="${esc(x.name)}">${esc(x.year)}</option>`).join('');
    initGithubFields();
    renderAll();
    loadArt().then(() => { renderTotals(); renderTabs(); });   // the Mancanti tab counts only Pokémon that have a full art to buy
  }
  function persist() {
    col.updated = new Date().toISOString(); dirty = true;
    store.set(LS.col, { dirty: true, updated: col.updated, data: col });
    renderSync();
  }

  /* ---------------- header ---------------- */
  function renderTotals() {
    const main = ENTRIES.filter(e => e.group.startsWith('g'));
    const all = ENTRIES.flatMap(e => mine(e.id));
    $('#totals').innerHTML = `
      <div><dt>Pokédex</dt><dd>${main.filter(e => isOwned(e.id)).length}<small>/ ${main.length}</small></dd></div>
      <div><dt>Carte</dt><dd>${all.length}</dd></div>
      <div><dt>Mancanti</dt><dd>${ENTRIES.filter(wanted).length}</dd></div>
      <div><dt>Valore</dt><dd>${eur(all.reduce((s, x) => s + cardValue(x), 0))}</dd></div>`;
  }
  function renderTabs() {
    $('#tabs').innerHTML = GROUPS.map(g => {
      if (g.id === 'bubi') {
        const n = BUBI ? BUBI.cards.filter(bubiOwned).length : Object.keys(col.bubi || {}).length, tot = BUBI ? BUBI.cards.length : 0;
        const pct = tot ? Math.round(n / tot * 100) : 0;
        return `<button class="tab" role="tab" data-group="bubi" aria-selected="${ui.group === 'bubi'}"><b>Sezione Bubi</b><span>${tot ? `${n}/${tot}` : `${n} carte`}</span><i class="meter"><i style="width:${pct}%"></i></i></button>`;
      }
      if (g.id === 'doppie') {
        const q = (col.doppie || []).reduce((s, d) => s + (+d.qty || 1), 0);
        return `<button class="tab" role="tab" data-group="doppie" aria-selected="${ui.group === 'doppie'}"><b>Doppie</b><span>${q} carte</span><i class="meter"><i style="width:0"></i></i></button>`;
      }
      if (g.id === 'pocket') {
        const n = POCKET ? Object.keys(POCKET).length : 0;
        return `<button class="tab" role="tab" data-group="pocket" aria-selected="${ui.group === 'pocket'}"><b>Pokédex Pocket</b><span>${n ? n + ' Pokémon' : 'TCG Pocket'}</span><i class="meter"><i style="width:${Math.round(n / 1025 * 100)}%"></i></i></button>`;
      }
      if (g.id === 'missing') {
        const miss = ENTRIES.filter(wanted).length, pct = Math.round(ENTRIES.filter(e => isOwned(e.id)).length / (ENTRIES.filter(e => isOwned(e.id)).length + miss || 1) * 100);
        return `<button class="tab tab-target" role="tab" data-group="missing" aria-selected="${ui.group === 'missing'}">
          <b>Mancanti</b><span>${miss} da trovare</span><i class="meter"><i style="width:${pct}%"></i></i></button>`;
      }
      const list = ENTRIES.filter(e => e.group === g.id), n = list.filter(e => isOwned(e.id)).length;
      const pct = list.length ? Math.round(n / list.length * 100) : 0;
      return `<button class="tab" role="tab" data-group="${g.id}" aria-selected="${ui.group === g.id}">
        <b>${g.tab}</b><span>${n}/${list.length} · ${pct}%</span><i class="meter"><i style="width:${pct}%"></i></i></button>`;
    }).join('');
    requestAnimationFrame(() => {   // bring the active tab into view horizontally only: scrollIntoView would also scroll the page
      const box = $('#tabs'), t = box.querySelector('.tab[aria-selected="true"]'); if (!t) return;
      const l = t.offsetLeft - box.offsetLeft, r = l + t.offsetWidth;
      if (l < box.scrollLeft) box.scrollLeft = l - 8; else if (r > box.scrollLeft + box.clientWidth) box.scrollLeft = r - box.clientWidth + 8;
    });
  }
  function renderSync() {
    $('#dirtyDot').hidden = !dirty;
    const t = col.updated ? new Date(col.updated).toLocaleString('it-IT', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
    $('#syncState').textContent = dirty ? 'Modifiche salvate nel browser, non ancora su GitHub' : `Aggiornato ${t}`;
  }

  /* ---------------- grid / binder ---------------- */
  function matches(e) {
    if (ui.q) {
      const q = ui.q.toLowerCase().replace(/^#0*/, '');
      if (!(e.name.toLowerCase().includes(q) || String(e.dex) === q)) return false;
    }
    return true;
  }
  const typeVars = e => { const a = TYPE_COLORS[e.types[0]] || '#888', b = TYPE_COLORS[e.types[1]] || a; return `--t1:${a};--t2:${b}`; };
  const badImg = new Set();

  // best full-art rarity owned for a Pokémon, shown as the badge in the top-right corner
  const ART_ORDER = ['MA', 'SAR', 'CSR', 'AR', 'CHR'];
  function artBadge(id) {
    const arts = mine(id).filter(isArt);
    if (!arts.length) return '';
    const best = ART_ORDER.find(r => arts.some(x => x.rc === r)) || 'AR';
    return `<span class="badge-art" title="${esc(RC_LABEL[best] || 'Full art')}">${best}</span>`;
  }
  function pocket(e) {
    const c = cover(e.id), n = mine(e.id).length;
    const label = e.group === 'regional' ? `${e.name} di ${e.region}` : e.name;
    const no = e.group.startsWith('g') ? dexStr(e.dex) : (e.region || dexStr(e.dex));
    const art = c ? artBadge(e.id) : '';
    if (!c) return `<button class="pocket missing" data-id="${e.id}" aria-label="${esc(label)}, mancante">
        <span class="no">${esc(no)}</span><span class="spr">${sprite(e)}</span><span class="nm">${esc(e.name)}</span></button>`;
    const meta = [c.rc, c.lang, c.set].filter(Boolean).join(' · ');
    const img = c.img && !badImg.has(c.img) ? `<img class="card" loading="lazy" decoding="async" alt="" src="${esc(c.img)}">` : '';
    const count = n > 1 ? `<span class="badge-n" title="${n} carte">${n}</span>` : '';
    return `<button class="pocket owned${img ? ' has-img' : ''}" style="${typeVars(e)}" data-id="${e.id}" aria-label="${esc(label)}, ${n} ${n > 1 ? 'carte' : 'carta'}">
      <span class="no">${esc(no)}</span><span class="spr">${sprite(e)}</span>
      <span class="meta">${esc(meta)}</span><span class="nm">${esc(e.name)}</span>${img}${art}${count}</button>`;
  }

  function renderContent() {
    const g = GROUPS.find(x => x.id === ui.group) || GROUPS[0];
    applyTheme(g);
    document.body.classList.toggle('on-target', g.id === 'missing');
    document.body.classList.toggle('on-bubi', g.id === 'bubi');
    document.body.classList.toggle('on-list', g.id === 'doppie' || g.id === 'pocket');
    document.body.classList.toggle('on-doppie', g.id === 'doppie');
    if (g.id === 'missing') { renderMissing(); return; }
    if (g.id === 'doppie') { renderDoppie(); return; }
    if (g.id === 'pocket') { renderPocket(); return; }
    if (g.id === 'bubi') { renderBubi(); return; }
    const all = ENTRIES.filter(e => e.group === g.id), list = all.filter(matches);
    const n = all.filter(e => isOwned(e.id)).length;
    const range = g.id.startsWith('g') ? `${dexStr(all[0].dex)}–${dexStr(all[all.length - 1].dex)}` : `${all.length} forme`;
    $('#sectionHead').innerHTML = `<h2>${g.title}</h2><p>${range} · ${n} di ${all.length} con una full art</p>`;
    if (!list.length) {
      $('#content').innerHTML = `<p class="empty">Nessun Pokémon trovato per “${esc(ui.q)}” in questa sezione.</p>`;
      return;
    }
    if (ui.view === 'grid' || ui.q) { $('#content').innerHTML = `<div class="grid">${list.map(pocket).join('')}</div>`; return; }
    const per = g.cols * g.cols, pages = new Map();
    // a binder page keeps every pocket filled: Pokémon hidden by the filter still show (as their black & white sprite), only dimmed
    const shown = new Set(list.map(e => e.page));
    for (const e of all) { if (!shown.has(e.page)) continue; if (!pages.has(e.page)) pages.set(e.page, new Array(per).fill(null)); pages.get(e.page)[e.pos - 1] = e; }
    const keep = new Set(list.map(e => e.id));
    const sorted = [...pages.entries()].sort((a, b) => a[0] - b[0]);
    $('#content').innerHTML = `<div class="album-nav" id="albumNav"><button type="button" class="btn quiet small" data-turn="-1" aria-label="Pagina precedente">‹</button><span id="albumPos"></span><button type="button" class="btn quiet small" data-turn="1" aria-label="Pagina successiva">›</button></div><div class="pages" id="pages">${sorted.map(([p, slots]) => {
      const inPage = all.filter(e => e.page === p), own = inPage.filter(e => isOwned(e.id)).length;
      return `<section class="page" aria-label="Pagina ${p}"><div class="page-label"><b>Pagina ${p}</b><span>${own}/${inPage.length}</span></div>
        <div class="pockets c${g.cols}">${slots.map(e => e ? (keep.has(e.id) ? pocket(e) : pocket(e).replace('class="pocket ', 'class="pocket dim ')) : '<div class="pocket void" aria-hidden="true"></div>').join('')}</div></section>`;
    }).join('')}</div>`;
    initAlbum();
  }

  /* ---------------- album: swipe pages like a real binder (phones) ---------------- */
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const albumAt = {};          // group -> binder page currently open in the album, kept across re-renders
  let albumPaint = null;
  window.addEventListener('resize', () => albumPaint && albumPaint());
  function initAlbum() {
    const box = $('#pages'); if (!box) { albumPaint = null; return; }
    const pages = [...box.children];
    const want = pages.findIndex(p => p.getAttribute('aria-label') === `Pagina ${albumAt[ui.group]}`);
    if (want > 0) box.scrollLeft = want * box.clientWidth;
    const paint = () => {
      const w = box.clientWidth || 1, x = box.scrollLeft;
      const idx = Math.round(x / w);
      if (matchMedia('(max-width: 820px)').matches && pages[idx]) albumAt[ui.group] = pages[idx].getAttribute('aria-label').replace('Pagina ', '');
      $('#albumPos').textContent = `Pagina ${pages[idx]?.getAttribute('aria-label').replace('Pagina ', '') || ''} · ${idx + 1} di ${pages.length}`;
      if (reduceMotion || !matchMedia('(max-width: 820px)').matches) { pages.forEach(p => p.style.transform = ''); return; }
      pages.forEach((p, i) => {
        const d = Math.max(-1, Math.min(1, (i * w - x) / w));   // -1 left .. 0 centre .. 1 right
        p.style.transformOrigin = d < 0 ? 'right center' : 'left center';
        p.style.transform = `perspective(1400px) rotateY(${d * -24}deg)`;   // rotate only: no scaling, so the page never moves up or down
        p.style.filter = `brightness(${1 - Math.abs(d) * .25})`;
      });
    };
    box.addEventListener('scroll', () => { if (box.scrollTop) box.scrollTop = 0; requestAnimationFrame(paint); }, { passive: true });
    albumPaint = paint;
    $('#albumNav').addEventListener('click', ev => { const b = ev.target.closest('[data-turn]'); if (b) box.scrollBy({ left: +b.dataset.turn * box.clientWidth, behavior: 'smooth' }); });
    paint();
  }

  /* ---------------- theme: version-coloured waves ---------------- */
  function applyTheme(g) {
    const [a, b, c] = g.theme || GROUPS[0].theme, r = document.documentElement.style;
    r.setProperty('--w1', a); r.setProperty('--w2', b); r.setProperty('--w3', c);
  }

  /* ---------------- Mancanti: Pokémon without a full art ---------------- */
  let ARTIDX = null, ARTP = null, artLoading = null, missGen = 'all';
  const loadArt = () => artLoading || (artLoading = Promise.all([
    fetch('data/artindex.json').then(r => r.json()).catch(() => ({})),
    fetch('data/artprices.json').then(r => r.json()).catch(() => ({ p: {} })),
  ]).then(([i, p]) => {
    ARTIDX = i; ARTP = p.p || {};
    const t = Date.parse(p.updated) || 0;   // seed the price cache, live prices still refresh the cards on screen
    for (const [cid, v] of Object.entries(ARTP)) if (!priceCache[cid] || priceCache[cid].t < t) priceCache[cid] = { p: v, t };
  }));
  const eur0 = n => n == null ? '' : n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: n < 10 ? 2 : 0 });
  // a Pokémon is "mancante" only if you have no full art of it AND at least one exists to buy (Floette, Florges… are left out)
  const wanted = e => !isOwned(e.id) && (!ARTIDX || (ARTIDX[e.id]?.[0] || 0) > 0);
  function missingList() {
    const q = (ui.q || '').toLowerCase().replace(/^#0*/, '');
    return ENTRIES.filter(e => wanted(e) && (missGen === 'all' || e.group === missGen) && (!q || e.name.toLowerCase().includes(q) || String(e.dex) === q));
  }
  const loadScript = src => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
  // PDF of the Mancanti on screen (section + search): each Pokémon with a box to tick, then its full arts, cheapest first
  async function exportMissing() {
    toast('Preparo il PDF…');
    try {
      const [list] = await Promise.all([fetch('data/artlist.json').then(r => r.json()), window.jspdf ? 0 : loadScript('lib/jspdf.umd.min.js'), loadArt()]);
      const ents = missingList(), doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
      const W = 210, H = 297, M = 12, GAP = 8, CW = (W - 2 * M - GAP) / 2, TOP = M + 4, BOT = H - M - 4, HL = 5.4, CL = 4.3;
      const clean = t => String(t).replace(/♀/g, ' F').replace(/♂/g, ' M').replace(/[^\x20-\x7E\u00A0-\u00FF€–·]/g, '');
      const euro = n => n == null ? '' : n.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
      const num = (no, tot) => { if (!tot) return no; const t = String(tot); return /^\d+$/.test(no) ? `${no}/${t.padStart(no.length, '0')}` : `${no}/${t}`; };
      const sec = { all: 'Tutti', mega: 'Mega', regional: 'Regionali' }[missGen] || `Gen ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][+missGen.slice(1) - 1]}`;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text("Gotta Catch 'em All · Pokémon mancanti", M, M + 4);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(110);
      doc.text(clean(`${sec}${ui.q ? ` · ricerca “${ui.q}”` : ''} · ${ents.length} Pokémon · prezzi indicativi Cardmarket · ${new Date().toLocaleDateString('it-IT')}`), M, M + 10);
      let col = 0, y = M + 18, page = 1;
      const next = () => { if (col === 0) { col = 1; y = page === 1 ? M + 18 : TOP; } else { doc.addPage(); page++; col = 0; y = TOP; } };
      for (const e of ents) {
        const cards = list[e.id] || [], x = M + col * (CW + GAP);
        const need = HL + Math.min(cards.length, 3) * CL + 2;   // keep the name with at least its first cards
        if (y + need > BOT) next();
        let X = M + col * (CW + GAP);
        const nm = e.group === 'regional' ? `${e.name} di ${e.region}` : e.name, no = e.group.startsWith('g') ? dexStr(e.dex) : e.group === 'mega' ? '' : '';
        doc.setDrawColor(60); doc.setLineWidth(0.3); doc.rect(X, y - 3, 3.4, 3.4);
        doc.setTextColor(20); doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.text(clean(`${no} ${nm}`.trim()), X + 5.2, y);
        const ps = cards.map(c => c[5]).filter(p => p != null);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(120);
        doc.text(cards.length ? `${cards.length} full art${ps.length ? ` · ${euro(Math.min(...ps))} – ${euro(Math.max(...ps))}` : ''}` : 'nessuna full art', X + CW, y, { align: 'right' });
        y += HL;
        for (const c of cards) {
          if (y + CL > BOT) { next(); X = M + col * (CW + GAP); }
          doc.setFontSize(8); doc.setTextColor(40);
          doc.text(clean(`[${c[0] === 'jp' ? 'JP' : 'INT'}] ${c[1]} ${num(c[2], c[3])}`), X + 5.2, y, { maxWidth: CW - 24 });
          doc.setTextColor(150); doc.setFontSize(6.5); doc.text(c[4], X + CW - 17, y, { align: 'right' });
          doc.setTextColor(20); doc.setFontSize(8); doc.text(c[5] != null ? euro(c[5]) : '—', X + CW, y, { align: 'right' });
          y += CL;
        }
        y += 2;
      }
      const n = doc.getNumberOfPages();
      for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(7); doc.setTextColor(150); doc.text(`${i} / ${n}`, W - M, H - 6, { align: 'right' }); }
      const name = `pokemon-mancanti-${new Date().toISOString().slice(0, 10)}.pdf`, file = new File([doc.output('blob')], name, { type: 'application/pdf' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'Pokémon mancanti' }).catch(() => {});
      else doc.save(name);
    } catch (err) { console.error(err); toast('Non sono riuscito a creare il PDF'); }
  }
  async function renderMissing() {
    if (!ARTIDX) {
      $('#sectionHead').innerHTML = '<h2>Pokémon mancanti</h2><p>Carico le full art…</p>'; $('#content').innerHTML = '';
      await loadArt(); if (ui.group !== 'missing') return;
    }
    const q = (ui.q || '').toLowerCase().replace(/^#0*/, '');
    const miss = ENTRIES.filter(wanted);
    const groups = [['all', 'Tutti'], ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(g => ['g' + g, ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][g - 1]]), ['mega', 'Mega'], ['regional', 'Regionali']];
    $('#sectionHead').innerHTML = `<div class="mhead"><h2>Pokémon mancanti</h2><button type="button" class="btn quiet" id="missPdf">⤓ Esporta PDF</button></div><p>${miss.length} Pokémon di cui esiste una full art che non hai · tocca un Pokémon per vedere le full art e segnare quella che compri</p>
      <div class="seg small" role="radiogroup" aria-label="Sezione" id="missGen">${groups.map(([k, l]) => `<button role="radio" data-mg="${k}" aria-checked="${missGen === k}">${l} <small>${k === 'all' ? miss.length : miss.filter(e => e.group === k).length}</small></button>`).join('')}</div>`;
    const list = missingList();
    if (!list.length) { $('#content').innerHTML = `<p class="empty">${q ? `Nessun Pokémon mancante per “${esc(ui.q)}”.` : 'Nessun Pokémon mancante qui: sezione completa!'}</p>`; return; }
    $('#content').innerHTML = `<ul class="mlist">${list.map(e => {
      const [n, lo, hi] = ARTIDX[e.id] || [0, null, null];
      const no = e.group.startsWith('g') ? dexStr(e.dex) : e.group === 'mega' ? 'Mega' : e.region;
      const cost = lo == null ? '' : ` · ${lo === hi ? eur0(lo) : `${eur0(lo)} – ${eur0(hi)}`}`;
      return `<li><button type="button" class="mrow${n ? '' : ' none'}" data-id="${e.id}"><span class="spr">${sprite(e)}</span>
        <span class="m-main"><b>${esc(e.group === 'regional' ? `${e.name} di ${e.region}` : e.name)} <small>${esc(no)}</small></b>
        <span>${n ? `${n} full art${cost}` : 'Nessuna full art in catalogo'}</span></span></button></li>`;
    }).join('')}</ul>`;
  }

  /* ---------------- targets ---------------- */
  let tFilter = 'todo', tEdit = null, tReplace = null, targetQuick = false;
  function renderTargets() {
    const all = targets(), q = (ui.q || '').toLowerCase();
    const taken = all.filter(isTaken).length;
    $('#sectionHead').innerHTML = `<h2>Carte target</h2><p>${taken} prese su ${all.length} · aggiungine dal catalogo di un Pokémon scegliendo “Target”</p>
      <div class="seg small" role="radiogroup" aria-label="Mostra" id="tSeg">${[['todo', 'Da prendere'], ['done', 'Prese'], ['all', 'Tutte']].map(([k, l]) => `<button role="radio" data-t="${k}" aria-checked="${tFilter === k}">${l}</button>`).join('')}</div>`;
    let list = all.filter(t => (tFilter === 'all' || (tFilter === 'done') === isTaken(t)) && (!q || `${t.name} ${t.set}`.toLowerCase().includes(q)));
    list.sort((a, b) => (DESIRE[a.desire]?.o ?? 3) - (DESIRE[b.desire]?.o ?? 3) || (a.year || '').localeCompare(b.year || '') || a.name.localeCompare(b.name));
    if (!list.length) { $('#content').innerHTML = `<p class="empty">${tFilter === 'done' ? 'Nessun target preso, per ora.' : 'Nessun target da prendere. Aggiungine uno dal catalogo di un Pokémon.'}</p>`; return; }
    $('#content').innerHTML = `<ul class="tlist">${list.map(t => {
      const e = BY_ID.get(t.eid), done = isTaken(t), p = t.cid ? priceCache[t.cid] : null;
      const where = e ? `Pagina ${e.page} · tasca ${e.pos}${e.group === 'mega' ? ' (Mega)' : e.group === 'regional' ? ' (Regionali)' : ''}` : '';
      return `<li class="trow${done ? ' done' : ''}" data-uid="${t.uid}">
        <button type="button" class="t-img" data-act="open" aria-label="Apri ${esc(t.name)}">${t.img && !badImg.has(t.img) ? `<img loading="lazy" alt="" src="${esc(t.img)}" data-ph="${esc(t.set || t.name)}">` : spritePh(t.set || t.name, e)}</button>
        <div class="t-main">
          <b>${esc(t.name)}</b>
          <span>${esc(t.set || '—')}${t.number ? ' · ' + esc(t.number) : ''}${t.year ? ' · ' + esc(t.year) : ''}</span>
          <span class="t-tags">${rcBadge(t.rc)}${t.lang ? `<span class="lang">${esc(t.lang)}</span>` : ''}${t.desire ? `<span class="desire d-${esc(t.desire)}">${DESIRE[t.desire]?.l || esc(t.desire)}</span>` : ''}${where ? `<span class="where-t">${where}</span>` : ''}</span>
        </div>
        <div class="t-side">
          <span class="price" data-price="${esc(t.cid || '')}">${p ? (p.p != null ? eur(p.p) : '—') : (t.cid ? '' : '—')}</span>
          <span class="t-state">${done ? '✓ Presa' : 'Da prendere'}</span>
          <span class="t-btns"><button type="button" class="btn quiet small" data-act="edit" aria-expanded="${tEdit === t.uid}">Modifica</button><button type="button" class="btn quiet small" data-act="del" aria-label="Togli dai target">Togli</button></span>
        </div>${tEdit === t.uid ? targetForm(t) : ''}</li>`;
    }).join('')}</ul>`;
    loadPrices(list.filter(t => t.cid && !isTaken(t)).map(t => { const [src, ...r] = t.cid.split(':'); return { src, id: r.join(':'), tdx: t.tdx }; }));
  }
  const opts = (list, v) => list.map(([k, l]) => `<option value="${esc(k)}"${k === (v || '') ? ' selected' : ''}>${esc(l)}</option>`).join('');
  function targetForm(t) {
    const L = ['', 'ITA', 'JPN', 'ENG', 'KOR', 'FRA', 'DEU', 'ESP', 'POR', 'CHN'].map(x => [x, x || '—']);
    const RC = ['', 'Common', 'Uncommon', 'Rare', 'RR', 'RRR', 'AR', 'SAR', 'SR', 'UR', 'MA', 'MUR', 'CHR', 'CSR', 'S', 'SSR', 'ACE', 'PR'].map(x => [x, x || '—']);
    return `<form class="t-edit card-form" data-uid="${t.uid}" autocomplete="off">
      <label>Desiderio<select name="desire">${opts([['Strong', 'Tanto'], ['Medium', 'Medio'], ['Weak', 'Poco']], t.desire)}</select></label>
      <label>Lingua<select name="lang">${opts(L, t.lang)}</select></label>
      <label>Rarità<select name="rc">${opts(RC, t.rc)}</select></label>
      <label class="wide">Espansione<input name="set" list="setList" value="${esc(t.set || '')}"></label>
      <label>Numero<input name="number" value="${esc(t.number || '')}"></label>
      <label>Anno<input name="year" inputmode="numeric" value="${esc(t.year || '')}"></label>
      <label>Variante<input name="variant" value="${esc(t.variant || '')}"></label>
      <label class="wide">Note<input name="note" value="${esc(t.note || '')}" placeholder="es. solo PSA 10, max 50 €"></label>
      <label class="wide">Immagine (URL)<input name="img" value="${esc(t.img || '')}"></label>
      <label class="check wide"><input type="checkbox" name="taken"${t.taken ? ' checked' : ''}> Segna come presa anche se non è nella collezione</label>
      <div class="row wide"><button type="button" class="btn quiet small" data-act="swap">Scegli un'altra carta dal catalogo</button><button type="button" class="btn primary small" data-act="close">Fatto</button></div>
    </form>`;
  }
  function saveTargetForm(f) {
    const t = targets().find(z => z.uid === f.dataset.uid); if (!t) return;
    for (const el of f.elements) {
      if (!el.name) continue;
      if (el.type === 'checkbox') { if (el.checked) t.taken = true; else delete t.taken; }
      else if (el.value.trim()) t[el.name] = el.value.trim(); else delete t[el.name];
    }
    persist(); renderTabs();
  }
  /* ---------------- Sezione Bubi ---------------- */
  let BUBI = null, bubiLoading = null;
  const bubiKey = c => c.src + ':' + c.id;
  // owned if ticked here, or (for Pokémon cards) already in the collection
  const bubiOwned = c => !!col.bubi?.[bubiKey(c)] || (c.src !== 'pocket' && ENTRIES.some(e => (e.dex === 134 || e.dex === 282) && mine(e.id).some(x => x.cid === bubiKey(c))));
  let bubiPick = null;                       // the 9 cards on screen, re-drawn with "Rimescola"
  function drawBubi() {
    const q = (ui.q || '').toLowerCase();
    const pool = BUBI.cards.filter(c => !badImg.has(c.sm) && (ui.filter !== 'owned' || bubiOwned(c)) && (ui.filter !== 'missing' || !bubiOwned(c)) &&
      (!q || `${BUBI.labels[c.k]} ${c.n} ${c.set}`.toLowerCase().includes(q)));
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    bubiPick = pool.slice(0, 9).map(bubiKey);
  }
  async function renderBubi(reshuffle) {
    if (!BUBI) {
      $('#sectionHead').innerHTML = '<h2>Sezione Bubi</h2><p>Carico l’album…</p>'; $('#content').innerHTML = '';
      bubiLoading = bubiLoading || fetch('data/bubi.json').then(r => r.json()).then(j => { BUBI = j; renderTabs(); });
      await bubiLoading; if (ui.group !== 'bubi') return;
    }
    if (reshuffle || !bubiPick) drawBubi();
    const own = BUBI.cards.filter(bubiOwned).length;
    $('#sectionHead').innerHTML = `<h2>Sezione Bubi</h2><p>${own} di ${BUBI.cards.length} full art nella tua collezione · tocca una carta per segnarla come tua</p>
      <button type="button" class="btn primary small" id="bubiShuffle">↻ Rimescola</button>`;
    const cards = bubiPick.map(k => BUBI.cards.find(c => bubiKey(c) === k)).filter(Boolean);
    if (!cards.length) { $('#content').innerHTML = '<p class="empty">Niente da mostrare con questo filtro.</p>'; return; }
    $('#content').innerHTML = `<div class="bubi-grid nine">${cards.map(c => {
      const key = bubiKey(c), o = bubiOwned(c), p = c.src === 'pocket' ? null : priceCache[key];
      return `<div class="cwrap"><button type="button" class="bcard${o ? ' have' : ''}" data-key="${esc(key)}" aria-pressed="${o}" aria-label="${esc(BUBI.labels[c.k])}${o ? ', nella collezione' : ''}">
        <span class="cand-img"><img class="bimg" alt="" src="${esc(c.img)}">${o ? '<i class="tick">✓</i>' : ''}</span>
        <span class="cand-info"><b>${esc(BUBI.labels[c.k])}</b><span>${esc(c.set)} · ${esc(c.no)}${c.tot ? '/' + c.tot : ''} · ${esc((c.date || '').slice(0, 4))}</span>
        <span class="cand-row">${rcBadge(c.rc)}<span class="price" data-price="${esc(key)}">${c.src === 'pocket' ? 'TCG Pocket' : p ? (p.p != null ? eur(p.p) : '—') : ''}</span></span></span></button><button type="button" class="zoom" data-zoom="${esc(c.img)}" aria-label="Ingrandisci la carta">⤢</button></div>`;
    }).join('')}</div><div class="bubi-more"><button type="button" class="btn primary" data-shuffle>↻ Rimescola</button></div>`;
  }
  /* ---------------- Doppie ---------------- */
  const doppie = () => col.doppie || (col.doppie = []);
  let dEdit = null;
  function renderDoppie() {
    const q = (ui.q || '').toLowerCase();
    const all = doppie(), tot = all.reduce((s, d) => s + (+d.qty || 1), 0);
    const val = all.reduce((s, d) => s + (+(d.value ?? d.price ?? priceCache[d.cid]?.p ?? 0) || 0) * (+d.qty || 1), 0);
    const dv = ui.dview || 'album';
    $('#sectionHead').innerHTML = `<h2>Doppie</h2><p>${tot} carte doppie (${all.length} diverse)${val ? ' · circa ' + eur(val) : ''} · aggiungine con + o dal catalogo scegliendo “Doppia”</p>
      <div class="seg small" role="radiogroup" aria-label="Vista" id="dviewSeg"><button role="radio" data-dv="album" aria-checked="${dv === 'album'}">Album</button><button role="radio" data-dv="list" aria-checked="${dv === 'list'}">Lista</button></div>`;
    const list = all.filter(d => !q || `${d.name} ${d.set} ${d.where}`.toLowerCase().includes(q))
      .sort((a, b) => (a.page ?? 999) - (b.page ?? 999) || (a.pos ?? 0) - (b.pos ?? 0) || String(a.where || '').localeCompare(String(b.where || '')) || a.name.localeCompare(b.name));
    if (!list.length) { $('#content').innerHTML = '<p class="empty">Nessuna doppia. Usa il + per aggiungerne una.</p>'; return; }
    if (dv === 'album') { renderDoppieAlbum(list); return; }
    $('#content').innerHTML = `<ul class="tlist">${list.map(d => {
      const e = BY_ID.get(d.eid), p = d.cid ? priceCache[d.cid] : null;
      return `<li class="trow drow" data-uid="${d.uid}">
        <span class="t-img-wrap"><button type="button" class="t-img" data-act="open" aria-label="Apri ${esc(d.name)}">${d.img && !badImg.has(d.img) ? `<img loading="lazy" alt="" src="${esc(d.img)}" data-ph="${esc(d.set || d.name)}">` : spritePh(d.set || d.name, e)}</button>${d.img ? `<button type="button" class="zoom" data-zoom="${esc(d.img)}" aria-label="Ingrandisci la carta">⤢</button>` : ''}</span>
        <div class="t-main">
          <b>${esc(d.name)}</b>
          <span>${esc(d.set || '—')}${d.number ? ' · ' + esc(d.number) : ''}${d.year ? ' · ' + esc(d.year) : ''}${d.variant ? ' · ' + esc(d.variant) : ''}</span>
          <span class="t-tags">${rcBadge(d.rc)}${d.lang ? `<span class="lang">${esc(d.lang)}</span>` : ''}${d.where ? `<span class="where-t">${esc(d.where)}</span>` : ''}</span>
        </div>
        <div class="t-side">
          <span class="price" data-price="${esc(d.cid || '')}">${d.value != null ? eur(d.value) : p ? (p.p != null ? eur(p.p) : '—') : (d.cid ? '' : '—')}</span>
          <span class="qty"><button type="button" class="btn quiet small" data-act="minus" aria-label="Una in meno">−</button><b>${+d.qty || 1}</b><button type="button" class="btn quiet small" data-act="plus" aria-label="Una in più">+</button></span>
          <span class="t-btns"><button type="button" class="btn quiet small" data-act="edit">Modifica</button><button type="button" class="btn quiet small" data-act="del">Togli</button></span>
        </div>${dEdit === d.uid ? doppiaForm(d) : ''}</li>`;
    }).join('')}</ul>`;
    loadPrices(list.filter(d => d.cid).map(d => { const [src, ...r] = d.cid.split(':'); return { src, id: r.join(':'), tdx: d.tdx }; }));
  }
  // album: 5×5 pages, a doppia you own twice takes two pockets
  function renderDoppieAlbum(list) {
    const slots = list.flatMap(d => Array.from({ length: Math.max(1, +d.qty || 1) }, () => d));
    const pages = []; for (let i = 0; i < slots.length; i += 25) pages.push(slots.slice(i, i + 25));
    const pocketOf = d => {
      const e = BY_ID.get(d.eid), img = d.img && !badImg.has(d.img);
      return `<button type="button" class="pocket owned${img ? ' has-img' : ''} dpocket" ${e ? `style="${typeVars(e)}"` : ''} data-duid="${d.uid}" aria-label="${esc(d.name)} · ${esc(d.set || '')}">
        ${e ? `<span class="spr">${sprite(e)}</span>` : ''}<span class="meta">${esc(d.set || '')}</span><span class="nm">${esc(d.name)}</span>
        ${img ? `<img class="card" loading="lazy" decoding="async" alt="" src="${esc(d.img)}">` : ''}${ART_RC.has(d.rc) ? `<span class="badge-art">${esc(d.rc)}</span>` : ''}</button>`;
    };
    $('#content').innerHTML = `<div class="album-nav" id="albumNav"><button type="button" class="btn quiet small" data-turn="-1" aria-label="Pagina precedente">‹</button><span id="albumPos"></span><button type="button" class="btn quiet small" data-turn="1" aria-label="Pagina successiva">›</button></div>
      <div class="pages pages5" id="pages">${pages.map((pg, i) => `<section class="page" aria-label="Pagina ${i + 1}"><div class="page-label"><b>Pagina ${i + 1}</b><span>${pg.length}/25</span></div>
        <div class="pockets c5">${pg.map(pocketOf).join('')}${Array.from({ length: 25 - pg.length }, () => '<div class="pocket void" aria-hidden="true"></div>').join('')}</div></section>`).join('')}</div>`;
    initAlbum();
  }
  // a small sheet for one doppia: picture, details, quantity, change picture, edit, remove
  function openDoppia(uidD) {
    const d = doppie().find(z => z.uid === uidD); if (!d) return;
    const e = BY_ID.get(d.eid), p = d.cid ? priceCache[d.cid] : null;
    $('#dsBody').innerHTML = `
      <div class="ds-card">${d.img && !badImg.has(d.img) ? `<img alt="" src="${esc(d.img)}" data-ph="${esc(d.set || d.name)}">${`<button type="button" class="zoom" data-zoom="${esc(d.img)}" aria-label="Ingrandisci la carta">⤢</button>`}` : spritePh(d.set || d.name, e)}</div>
      <div class="ds-info">
        <h2>${esc(d.name)}</h2>
        <p>${esc(d.set || '—')}${d.number ? ' · ' + esc(d.number) : ''}${d.year ? ' · ' + esc(d.year) : ''}${d.variant ? ' · ' + esc(d.variant) : ''}</p>
        <p class="t-tags">${rcBadge(d.rc)}${d.lang ? `<span class="lang">${esc(d.lang)}</span>` : ''}${d.where ? `<span class="where-t">${esc(d.where)}</span>` : ''}</p>
        <p class="ds-price">${d.value != null ? eur(d.value) : p?.p != null ? eur(p.p) + ' <small>Cardmarket</small>' : ''}</p>
        <div class="row"><span class="qty"><button type="button" class="btn quiet small" data-dsa="minus" aria-label="Una in meno">−</button><b>${+d.qty || 1}</b><button type="button" class="btn quiet small" data-dsa="plus" aria-label="Una in più">+</button></span></div>
        <div class="row">${d.eid ? '<button type="button" class="btn quiet small" data-dsa="photo">Cambia foto</button>' : ''}${d.imgFrom ? '<button type="button" class="btn quiet small" data-dsa="photoReset">Foto originale</button>' : ''}<button type="button" class="btn quiet small" data-dsa="edit">Modifica</button><button type="button" class="btn danger small" data-dsa="del">Togli</button></div>
        <div id="dsForm"></div>
      </div>`;
    $('#dsheet').dataset.uid = d.uid;
    if (!$('#dsheet').open) $('#dsheet').showModal();
  }
  function doppiaForm(d) {
    const L = ['', 'ITA', 'JPN', 'ENG', 'KOR', 'FRA', 'DEU', 'ESP', 'POR', 'CHN'].map(x => [x, x || '—']);
    const RC = ['', 'Common', 'Uncommon', 'Rare', 'RR', 'RRR', 'AR', 'SAR', 'SR', 'UR', 'MA', 'MUR', 'CHR', 'CSR', 'S', 'SSR', 'ACE', 'PR'].map(x => [x, x || '—']);
    return `<form class="t-edit d-edit card-form" data-uid="${d.uid}" autocomplete="off">
      <label>Quantità<input name="qty" inputmode="numeric" value="${esc(d.qty || 1)}"></label>
      <label>Lingua<select name="lang">${opts(L, d.lang)}</select></label>
      <label>Rarità<select name="rc">${opts(RC, d.rc)}</select></label>
      <label class="wide">Dove si trova<input name="where" value="${esc(d.where || '')}" placeholder="es. Raccoglitore doppie · pagina 2, tasca 4"></label>
      <label class="wide">Espansione<input name="set" list="setList" value="${esc(d.set || '')}"></label>
      <label>Numero<input name="number" value="${esc(d.number || '')}"></label>
      <label>Anno<input name="year" inputmode="numeric" value="${esc(d.year || '')}"></label>
      <label>Valore €<input name="value" inputmode="decimal" value="${esc(d.value ?? '')}"></label>
      <label class="wide">Variante<input name="variant" value="${esc(d.variant || '')}"></label>
      <label class="wide">Immagine (URL)<input name="img" value="${esc(d.img || '')}"></label>
      <div class="row wide"><button type="button" class="btn primary small" data-act="dclose">Fatto</button></div>
    </form>`;
  }
  function saveDoppiaForm(f) {
    const d = doppie().find(z => z.uid === f.dataset.uid); if (!d) return;
    for (const el of f.elements) {
      if (!el.name) continue;
      const v = el.value.trim();
      if (el.name === 'qty') d.qty = Math.max(1, parseInt(v, 10) || 1);
      else if (el.name === 'value') { const n = parseFloat(v.replace(',', '.')); if (isNaN(n)) delete d.value; else d.value = n; }
      else if (v) d[el.name] = v; else delete d[el.name];
    }
    persist(); renderTabs();
  }
  function addDoppia(c) {
    const cid = c.src + ':' + c.id, have = doppie().find(d => d.cid === cid);
    if (have) { have.qty = (+have.qty || 1) + 1; persist(); refreshAfterEdit(); toast(`Doppia: ora ne hai ${have.qty} (${c.set} ${c.no})`); return; }
    doppie().push({ uid: uid(), name: current.name, eid: current.id, cid, src: c.src, tdx: c.tdx, img: c.img || null, set: c.set,
      number: c.no + (c.tot ? '/' + c.tot : ''), rc: c.rc, year: (c.date || '').slice(0, 4), lang: c.src === 'jp' ? ui.langJp : ui.langInt, qty: 1 });
    persist(); refreshAfterEdit();
    toast(`Aggiunta alle doppie: ${c.set} ${c.no}`);
  }

  /* ---------------- Pokédex Pocket ---------------- */
  let POCKET = null, pocketLoading = null, pocketGen = 'g1';
  async function renderPocket() {
    if (!POCKET) {
      $('#sectionHead').innerHTML = '<h2>Pokédex Pocket</h2><p>Carico le carte di TCG Pocket…</p>'; $('#content').innerHTML = '';
      pocketLoading = pocketLoading || fetch('data/pocketdex.json').then(r => r.json()).then(j => { POCKET = j; renderTabs(); });
      await pocketLoading; if (ui.group !== 'pocket') return;
    }
    const q = (ui.q || '').toLowerCase().replace(/^#0*/, '');
    const covers = col.pocketCover || {};
    const shown = e => pocketShown(e.id);
    const groups = [...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(g => ['g' + g, ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][g - 1]]), ['mega', 'Mega'], ['regional', 'Regionali']];
    const pg = String(pocketGen).startsWith('g') || pocketGen === 'mega' || pocketGen === 'regional' ? pocketGen : 'g' + pocketGen;
    const withFa = Object.values(POCKET).filter(l => l.some(c => c.fa)).length;
    $('#sectionHead').innerHTML = `<h2>Pokédex Pocket</h2><p>${withFa} Pokémon con una full art di TCG Pocket (prima l'immersiva ★★★, poi la ★★ arcobaleno, poi la ★) · tocca un Pokémon per scegliere quale carta mostrare</p>
      <div class="seg small" role="radiogroup" aria-label="Generazione" id="pocketGen">${groups.map(([k, l]) => `<button role="radio" data-pg="${k}" aria-checked="${!q && pg === k}">${l} <small>${ENTRIES.filter(e => e.group === k && shown(e)).length}</small></button>`).join('')}</div>`;
    let list = q ? ENTRIES.filter(e => e.name.toLowerCase().includes(q) || String(e.dex) === q) : ENTRIES.filter(e => e.group === pg);
    if (ui.filter === 'owned') list = list.filter(shown); if (ui.filter === 'missing') list = list.filter(e => !shown(e));
    if (!list.length) { $('#content').innerHTML = '<p class="empty">Niente da mostrare.</p>'; return; }
    $('#content').innerHTML = `<div class="grid">${list.map(e => {
      const cards = POCKET[e.id] || [], c = shown(e);
      const no = e.group.startsWith('g') ? dexStr(e.dex) : (e.region || dexStr(e.dex));
      if (!c) return `<${cards.length ? 'button type="button"' : 'div'} class="pocket missing" ${cards.length ? `data-pocket="${e.id}"` : ''} aria-label="${esc(e.name)}${cards.length ? `, ${cards.length} carte Pocket, nessuna esposta` : ', nessuna carta Pocket'}"><span class="no">${esc(no)}</span><span class="spr">${sprite(e)}</span><span class="nm">${esc(e.name)}</span>${cards.length ? `<span class="badge-n" title="Carte disponibili">${cards.length}</span>` : ''}</${cards.length ? 'button' : 'div'}>`;
      return `<button type="button" class="pocket owned has-img" style="${typeVars(e)}" data-pocket="${e.id}" aria-label="${esc(e.name)}, ${esc(c.rc)} ${esc(c.set)}">
        <span class="no">${esc(no)}</span><span class="spr">${sprite(e)}</span><span class="nm">${esc(e.name)}</span>
        <img class="card" loading="lazy" decoding="async" alt="" src="${esc(c.img)}"><span class="badge-art">${c.rc}${c.rb ? '<i class="rb"></i>' : ''}</span></button>`;
    }).join('')}</div>`;
  }
  // which Pocket card is on show for an entry: your choice, otherwise its best full art, otherwise none (sprite)
  function pocketShown(eid) {
    const cards = POCKET?.[eid] || [], pick = (col.pocketCover || {})[eid];
    if (pick === 'sprite') return null;
    return cards.find(c => c.id === pick) || cards.find(c => c.fa) || null;
  }
  let pocketEid = null;
  function openPocket(eid) {
    const cards = POCKET?.[eid] || []; if (!cards.length) return;
    pocketEid = eid;
    const cur = pocketShown(eid), at = Math.max(0, cards.findIndex(c => c === cur));
    openZoom(cards.map(c => ({ img: c.img, sm: c.sm, id: c.id, label: `${c.rc}${c.rc === '★★' ? (c.rb ? ' arcobaleno' : ' bordo argentato') : ''} · ${c.set} · ${c.no}` })), at, true);
  }

  function toggleBubi(key) {
    const c = BUBI.cards.find(z => bubiKey(z) === key); if (!c) return;
    col.bubi = col.bubi || {};
    if (col.bubi[key]) { delete col.bubi[key]; toast('Tolta dalla Sezione Bubi'); }
    else { col.bubi[key] = { at: new Date().toISOString(), lang: c.src === 'jp' ? 'JPN' : c.src === 'pocket' ? 'Pocket' : ui.langInt, price: priceCache[key]?.p ?? null }; toast(`✓ ${c.n} · ${c.set}`); }
    const y = window.scrollY; persist(); renderBubi(false); renderTabs(); window.scrollTo(0, y);
  }
  function addTarget(c) {
    if (tReplace) {   // swapping the card of an existing target
      const t = targets().find(z => z.uid === tReplace); tReplace = null;
      if (t) Object.assign(t, { name: current.name, eid: current.id, cid: c.src + ':' + c.id, src: c.src, tdx: c.tdx, img: c.img || null,
        set: c.set, number: c.no + (c.tot ? '/' + c.tot : ''), rc: c.rc, year: (c.date || '').slice(0, 4) });
      ui.tap = 'col'; syncControls(); persist(); dlg.close();
      renderTabs(); renderContent();
      toast('Carta del target aggiornata'); return;
    }
    const cid = c.src + ':' + c.id;
    if (targets().some(t => t.cid === cid)) { toast('È già tra i target'); return; }
    targets().push({ uid: uid(), name: current.name, eid: current.id, cid, src: c.src, tdx: c.tdx, img: c.img || null,
      set: c.set, number: c.no + (c.tot ? '/' + c.tot : ''), rc: c.rc, year: (c.date || '').slice(0, 4), lang: c.src === 'jp' ? ui.langJp : ui.langInt, desire: 'Medium' });
    persist(); renderCatalog(); refreshAfterEdit();
    toast(`Aggiunta ai target: ${c.set} ${c.no}`);
  }
  function renderAll() { const y = window.scrollY; renderTotals(); renderTabs(); renderContent(); renderSync(); syncControls(); window.scrollTo(0, y); }
  function syncControls() {
    document.querySelectorAll('#filterSeg button').forEach(b => b.setAttribute('aria-checked', b.dataset.filter === ui.filter));
    document.querySelectorAll('#viewSeg button').forEach(b => b.setAttribute('aria-checked', b.dataset.view === ui.view));
    document.querySelectorAll('#faceSeg button').forEach(b => b.setAttribute('aria-checked', b.dataset.face === ui.face));
    const { q, ...keep } = ui; store.set(LS.ui, keep);
  }
  let refreshT, openY = null;
  function refreshAfterEdit() {
    clearTimeout(refreshT);
    refreshT = setTimeout(() => { const y = openY ?? window.scrollY; renderTotals(); renderTabs(); renderContent(); window.scrollTo(0, y); requestAnimationFrame(() => window.scrollTo(0, y)); }, 120);
  }

  document.addEventListener('error', ev => {
    const img = ev.target;
    if (img.tagName !== 'IMG') return;
    const src = img.getAttribute('src');
    if (img.classList.contains('card')) { badImg.add(src); img.closest('.pocket')?.classList.remove('has-img'); img.remove(); }
    else if (img.dataset.ph != null) { badImg.add(src); const t = document.createElement('template'); t.innerHTML = spritePh(img.dataset.ph || 'Foto non disponibile'); img.replaceWith(t.content.firstChild); }
  }, true);

  /* ---------------- detail ---------------- */
  const dlg = $('#detail'), form = $('#cardForm');

  function openDetail(id) {
    current = BY_ID.get(id); if (!current) return;
    if (photoMode) setPhotoMode(false);
    selUid = cover(id)?.uid || null;
    fillPoke(); renderMine(); fillForm();
    if (!dlg.open) dlg.showModal();
    dlg.querySelector('.mine').scrollTop = 0;
    loadCatalog();
  }
  function fillPoke() {
    const e = current;
    $('#dSprite').setAttribute('style', spritePos(e));
    $('#dSprite').closest('.poke-art').classList.toggle('ghost', !isOwned(e.id));
    $('#dNo').textContent = dexStr(e.dex) + (e.region ? ` · forma di ${e.region}` : e.group === 'mega' ? ' · megaevoluzione' : '');
    $('#dName').textContent = e.name;
    $('#dTypes').innerHTML = e.types.map(t => `<span class="type" style="--c:${TYPE_COLORS[t] || '#888'}">${TYPE_IT[t] || t}</span>`).join('');
    $('#dWhere').textContent = `Raccoglitore: pagina ${e.page}, tasca ${e.pos}`;
  }

  const spritePh = (ph, e = current) => `<div class="img-ph sprite-ph" style="${e ? typeVars(e) : ''}">${e ? `<span class="spr">${sprite(e)}</span>` : ''}<span class="ph-t">${esc(ph)}</span></div>`;
  const thumb = (src, ph, cls = '') => src && !badImg.has(src) ? `<img class="${cls}" loading="lazy" alt="" src="${esc(src)}" data-ph="${esc(ph)}">` : spritePh(ph);
  const rcBadge = rc => rc ? `<span class="rc rc-${esc(rc)}${ART_RC.has(rc) ? ' art' : ''}" title="${esc(RC_LABEL[rc] || rc)}">${esc(rc)}</span>` : '';

  function renderMine() {
    const l = mine(current.id), cv = cover(current.id);
    $('#mineCount').textContent = l.length ? `${l.length} ${l.length > 1 ? 'carte' : 'carta'} · ${eur(l.reduce((s, x) => s + cardValue(x), 0))}` : '';
    $('#mineList').innerHTML = l.length ? l.map(x => `
      <div class="own${x.uid === selUid ? ' sel' : ''}" data-uid="${x.uid}">
        <button type="button" class="own-pick" data-act="select" aria-label="Modifica ${esc(x.set || 'carta')}">${thumb(x.img, x.set || 'Carta')}</button>
        <button type="button" class="star${x.uid === cv?.uid ? ' on' : ''}" data-act="cover" aria-pressed="${x.uid === cv?.uid}" title="${x.uid === cv?.uid ? 'Anteprima nel raccoglitore' : 'Usa come anteprima'}">★</button>
        ${x.img && !badImg.has(x.img) ? `<button type="button" class="zoom" data-zoom="${esc(x.img)}" aria-label="Ingrandisci la carta">⤢</button>` : ''}
        <span class="own-meta">${rcBadge(x.rc)} ${esc(x.lang || '')}<br>${esc(x.set || '—')} ${esc(x.number || '')}</span>
      </div>`).join('') : `<p class="none">Nessuna carta registrata. Scegline una dal catalogo qui sotto: foto, rarità e valore si compilano da soli.</p>`;
    $('#editWrap').hidden = !l.length || !selUid;
  }

  function fillForm() {
    const x = mine(current.id).find(c => c.uid === selUid);
    $('#editWrap').hidden = !x;
    if (!x) return;
    $('#editTitle').textContent = [x.set, x.number].filter(Boolean).join(' · ') || 'Carta aggiunta a mano';
    for (const el of form.elements) {
      if (!el.name) continue;
      if (el.type === 'checkbox') el.checked = !!isArt(x);
      else if (el.name === 'value') { el.value = x.value ?? ''; el.placeholder = x.price != null ? `Cardmarket ${eur(x.price)}` : 'es. 4,50'; }
      else el.value = x[el.name] ?? '';
    }
    const ls = form.elements.lang;
    $('#priceNote').textContent = x.price != null ? `Prezzo Cardmarket (trend): ${eur(x.price)}${x.priceAt ? ' · ' + new Date(x.priceAt).toLocaleDateString('it-IT') : ''}. Lascia vuoto “Valore” per usarlo.` : x.cid ? 'Prezzo Cardmarket non disponibile per questa carta.' : '';
    ls.value = x.lang || '';
    $('#photoReset').hidden = !x.imgFrom;
    $('#photoFrom').textContent = x.imgFrom ? 'Scegli un\'altra foto' : 'Usa la foto di un\'altra carta';
  }

  function readForm() {
    const x = mine(current.id).find(c => c.uid === selUid); if (!x) return;
    for (const el of form.elements) {
      if (!el.name) continue;
      if (el.type === 'checkbox') x.art = el.checked;
      else if (el.name === 'value') { const v = parseFloat(el.value.replace(',', '.')); if (isNaN(v)) delete x.value; else x.value = v; }
      else if (el.value.trim()) x[el.name] = el.value.trim(); else delete x[el.name];
    }
    if (form.elements.rc.value) x.rc = form.elements.rc.value;
    if (x.set && !x.year) { const s = SETS.find(z => z.name === x.set); if (s) x.year = String(s.year); }
    persist(); renderMine(); refreshAfterEdit();
  }

  function addCard(x) {
    const entry = col.cards[current.id] || (col.cards[current.id] = { cover: null, list: [] });
    entry.list.push(x);
    if (!entry.cover || entry.list.length === 1) entry.cover = x.uid;
    selUid = x.uid;
    persist(); fillPoke(); renderMine(); fillForm(); renderCatalog(); refreshAfterEdit();
    const hit = targets().find(t => t.eid === current.id && !t.taken && isTaken(t) && (t.cid === x.cid || !t.cid));
    if (hit) setTimeout(() => toast(`🎯 Target preso: ${hit.set || hit.name}`), 900);
  }
  function removeCard(u) {
    const entry = col.cards[current.id]; if (!entry) return;
    entry.list = entry.list.filter(x => x.uid !== u);
    if (!entry.list.length) delete col.cards[current.id];
    else if (entry.cover === u) entry.cover = entry.list[0].uid;
    selUid = entry.list?.length ? (entry.list.find(x => x.uid === entry.cover) || entry.list[0]).uid : null;
    persist(); fillPoke(); renderMine(); fillForm(); renderCatalog(); refreshAfterEdit();
    toast('Carta rimossa');
  }
  function setCover(u) { col.cards[current.id].cover = u; persist(); renderMine(); refreshAfterEdit(); toast('Anteprima aggiornata'); }

  function step(dir) {
    const list = ENTRIES.filter(e => e.group === current.group && matches(e));
    const i = list.findIndex(e => e.id === current.id);
    const nx = list[(i + dir + list.length) % list.length];
    if (nx) openDetail(nx.id);
  }

  /* ---------------- catalog ---------------- */
  let catalog = [], catToken = 0, catLimit = 60;
  const catCache = new Map();
  async function fetchCatalog(dex) {
    if (!catCache.has(dex)) catCache.set(dex, fetch(`data/cards/${String(dex).padStart(4, '0')}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }));
    return catCache.get(dex);
  }
  function relevant(e, list) {
    const MEGA = /^(M |Mega |メガ)/, REG = /Alolan|Galarian|Hisuian|Paldean|アローラ|ガラル|ヒスイ|パルデア/;
    if (e.group === 'mega') {
      const suf = (e.name.match(/ (X|Y|Z)$/) || [])[1];
      // only Mega cards, never the normal form; X / Y / Z must match as a letter on its own ("EX" is not X)
      const has = (c, l) => new RegExp(`(?<![A-Za-z])${l}(?![A-Z])`).test(c.n.replace(/^M /, ''));
      const megas = list.filter(c => MEGA.test(c.n));
      if (!suf) return megas;
      const own = megas.filter(c => has(c, suf));
      return own.length ? own : megas.filter(c => !['X', 'Y', 'Z'].some(l => l !== suf && has(c, l)) && !has(c, suf));
    }
    if (e.group === 'regional') {
      const k = { Alola: /Alolan|アローラ/, Galar: /Galarian|ガラル/, Hisui: /Hisuian|ヒスイ/, Paldea: /Paldean|パルデア/ }[e.region];
      return list.filter(c => k.test(c.n));   // only the regional form, never the normal one
    }
    const base = list.filter(c => !MEGA.test(c.n) && !REG.test(c.n));
    return base.length ? base : list;
  }
  async function loadCatalog() {
    const e = current, tk = ++catToken; catLimit = 60;
    $('#catGrid').innerHTML = ''; $('#catNote').textContent = 'Carico il catalogo…'; $('#catMore').hidden = true;
    try {
      const list = relevant(e, await fetchCatalog(e.dex));
      if (tk !== catToken) return;
      const key = c => (c.date || '9999') + '|' + c.set + '|' + String(parseInt(c.no, 10) || 0).padStart(5, '0') + c.no;
      catalog = list.slice().sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0); renderCatalog();
    } catch { if (tk === catToken) $('#catNote').textContent = 'Catalogo non disponibile. Puoi aggiungere la carta a mano.'; }
  }
  function filteredCatalog() {
    const f = $('#catFilter').value.trim().toLowerCase(), rf = (RFILTERS.find(r => r[0] === ui.rf) || RFILTERS[0])[2];
    const any = ui.tap === 'doppia' || photoMode;
    return catalog.filter(c => (ui.src === 'all' || c.src === ui.src) && (any ? ui.rf === 'all' || rf(c.rc) : isFA(c) && rf(c.rc)) &&
      (!f || `${c.set} ${c.setJa || ''} ${c.sid} ${c.no} ${c.r} ${c.n}`.toLowerCase().includes(f)));
  }
  function renderCatalog() {
    if (!current) return;
    document.querySelectorAll('#srcSeg button').forEach(b => b.setAttribute('aria-checked', b.dataset.src === ui.src));
    $('#rarityFilter').value = ui.rf;
    const list = filteredCatalog(), ownedC = new Set(mine(current.id).map(x => x.cid).filter(Boolean)), targC = new Set(targets().map(t => t.cid));
    document.querySelectorAll('#tapSeg button').forEach(b => b.setAttribute('aria-checked', b.dataset.tap === ui.tap));
    const fa = catalog.filter(c => isFA(c)), nInt = fa.filter(c => c.src === 'int').length, nJp = fa.length - nInt;
    const ps = fa.map(c => priceCache[c.src + ':' + c.id]?.p).filter(p => p != null), any = ui.tap === 'doppia' || photoMode;
    $('#catNote').textContent = any ? `${list.length} carte (tutte le rarità), dalla più vecchia alla più nuova.` : fa.length
      ? `${fa.length} full art (${nInt} internazionali, ${nJp} giapponesi)${ps.length ? ` · da ${eur(Math.min(...ps))} a ${eur(Math.max(...ps))}` : ''}${list.length < fa.length ? ` · ${list.length} con questo filtro` : ''}. Tocca quella che hai comprato per aggiungerla.`
      : 'Nessuna full art in catalogo per questo Pokémon.';
    $('#catGrid').innerHTML = list.slice(0, catLimit).map(c => {
      const cid = c.src + ':' + c.id, p = priceCache[cid];
      const tot = c.tot ? `/${c.tot}` : '';
      return `<div class="cwrap"><button type="button" class="cand${ownedC.has(cid) ? ' have' : ''}" data-cid="${esc(cid)}">
        <span class="cand-img">${thumb(c.sm, `${c.set} ${c.no}`)}${c.alt ? '<i class="alt" title="Foto della versione internazionale">EN</i>' : ''}${ownedC.has(cid) ? '<i class="tick" aria-label="Già nella collezione">✓</i>' : ''}${targC.has(cid) ? '<i class="tgt" title="Tra i target">◎</i>' : ''}</span>
        <span class="cand-info"><b>${esc(c.set)}</b><span>${esc(c.no)}${tot} · ${esc((c.date || '').slice(0, 4))} · ${c.src === 'jp' ? 'JP' : 'INT'}</span>
        <span class="cand-row">${rcBadge(c.rc)}<span class="price" data-price="${esc(cid)}">${p ? (p.p != null ? eur(p.p) : '—') : ''}</span></span></span></button>${c.img ? `<button type="button" class="zoom" data-zoom="${esc(c.img)}" aria-label="Ingrandisci la carta">⤢</button>` : ''}</div>`;
    }).join('');
    $('#catMore').hidden = list.length <= catLimit;
    $('#catMore').textContent = `Mostra altre ${Math.min(60, list.length - catLimit)}`;
    loadPrices(list.slice(0, catLimit));
  }
  function paintPrice(cid) {
    const el = document.querySelector(`[data-price="${CSS.escape(cid)}"]`); const p = priceCache[cid];
    if (el && p) el.textContent = p.p != null ? eur(p.p) : '—';
  }
  function savePrices() {
    if (!store.set(LS.price, priceCache)) { // trim oldest if storage is full
      Object.entries(priceCache).sort((a, b) => a[1].t - b[1].t).slice(0, 2000).forEach(([k]) => delete priceCache[k]); store.set(LS.price, priceCache);
    }
  }
  const fresh = p => p && Date.now() - p.t < 1000 * 60 * 60 * 24 * 3;

  // Cardmarket prices (EUR) from TCGdex card detail, fetched only for the cards on screen.
  // International cards without a TCGdex match fall back to pokemontcg.io.
  const cmPrice = cm => cm ? (cm.trend || cm.avg || cm.avg30 || cm['trend-holo'] || cm['avg-holo'] || null) : null;
  async function fetchPrice(c) {
    if (c.src === 'jp' || c.tdx) {
      const r = await fetch(`${TCGDEX}/${c.src === 'jp' ? 'ja' : 'en'}/cards/${encodeURIComponent(c.src === 'jp' ? c.id : c.tdx)}`);
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      return cmPrice(j.pricing?.cardmarket) ?? cmPrice(j.variants_detailed?.find(v => v.pricing?.cardmarket)?.pricing.cardmarket) ?? null;
    }
    const r = await fetch(`${PTCG}/${encodeURIComponent(c.id)}`);
    if (!r.ok) throw new Error(r.status);
    const pr = (await r.json()).data?.cardmarket?.prices;
    return pr ? (pr.trendPrice || pr.averageSellPrice || null) : null;
  }
  const pQueue = new Map(); let pRunning = 0, pSaveT;
  function loadPrices(list) { list.forEach(c => { const cid = c.src + ':' + c.id; if (!fresh(priceCache[cid])) pQueue.set(cid, c); }); pumpPrices(); }
  function pumpPrices() {
    while (pRunning < 6 && pQueue.size) {
      const [cid, c] = pQueue.entries().next().value; pQueue.delete(cid); pRunning++;
      fetchPrice(c).then(p => { priceCache[cid] = { p, t: Date.now() }; }, () => {}).then(() => {
        paintPrice(cid); pRunning--;
        clearTimeout(pSaveT); pSaveT = setTimeout(savePrices, 800); pumpPrices();
      });
    }
  }
  async function priceFor(c) {
    const cid = c.src + ':' + c.id;
    if (fresh(priceCache[cid])) return priceCache[cid].p;
    try { const p = await fetchPrice(c); priceCache[cid] = { p, t: Date.now() }; savePrices(); return p; } catch { return null; }
  }

  function setPhotoMode(on) {
    photoMode = on; $('#photoBanner').hidden = !on; dlg.classList.toggle('photo-mode', on);
    if (on) { ui.src = 'all'; renderCatalog(); $('#photoBanner').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }
  let photoDoppia = null;     // uid of a doppia whose picture we are choosing
  function borrowPhoto(c) {
    if (photoDoppia) {
      const d = doppie().find(z => z.uid === photoDoppia); photoDoppia = null;
      if (!c.img) { toast('Questa carta non ha foto: scegline un\'altra'); return; }
      if (d) { if (!d.imgFrom) d.imgOwn = d.img ?? null; d.img = c.img; d.imgFrom = c.src + ':' + c.id; }
      persist(); setPhotoMode(false); dlg.close(); ui.group = 'doppie'; renderTabs(); renderContent(); toast(`Foto della doppia presa da ${c.set} ${c.no}`);
      return;
    }
    const x = mine(current.id).find(z => z.uid === selUid); if (!x) return;
    if (!c.img) { toast('Questa carta non ha foto: scegline un\'altra'); return; }
    if (!x.imgFrom) x.imgOwn = x.img ?? null;
    x.img = c.img; x.imgFrom = c.src + ':' + c.id;
    persist(); setPhotoMode(false); renderMine(); fillForm(); refreshAfterEdit();
    toast(`Foto presa da ${c.set} ${c.no}`);
    $('#mineList').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function pickCatalog(cid) {
    const c = catalog.find(x => x.src + ':' + x.id === cid); if (!c) return;
    if (photoMode) { borrowPhoto(c); return; }
    if (ui.tap === 'target') { addTarget(c); return; }
    if (ui.tap === 'doppia') { addDoppia(c); return; }
    const lang = c.src === 'jp' ? ui.langJp : ui.langInt;
    const x = { uid: uid(), cid, src: c.src, tdx: c.tdx, set: c.set + (c.src === 'jp' && !/\(/.test(c.set) ? ` (${c.sid})` : ''), sid: c.sid,
      number: c.no + (c.tot ? '/' + c.tot : ''), rarity: c.r, rc: c.rc, lang, year: (c.date || '').slice(0, 4), img: c.img || null,
      art: isFA(c), price: priceCache[cid]?.p ?? null, priceAt: priceCache[cid] ? priceCache[cid].t : null };
    addCard(x);
    toast(`✓ Aggiunta a “Le mie carte”: ${c.set} ${c.no} · ${lang}`);
    const tile = document.querySelector(`.cand[data-cid="${CSS.escape(cid)}"]`);
    if (tile) { tile.classList.add('just'); setTimeout(() => tile.classList.remove('just'), 1200); }
    if (!fresh(priceCache[cid])) priceFor(c).then(p => { x.price = p; x.priceAt = Date.now(); persist(); if (current && selUid === x.uid) fillForm(); renderMine(); refreshAfterEdit(); paintPrice(cid); });
  }
  function addManual() {
    addCard({ uid: uid(), lang: ui.langInt, art: true });
    form.elements.set.focus();
  }

  /* ---------------- refresh all prices ---------------- */
  function renderDataDates() {
    const d = v => v ? new Date(v).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) : 'mai';
    $('#dataDates').textContent = `Catalogo aggiornato: ${d(META.catalogUpdated)} · Prezzi aggiornati: ${d(col.pricesUpdated)}`;
  }
  async function dispatchUpdate() {
    const c = saveGhFields();
    if (!c.token || !c.owner || !c.repo) return 'Catalogo: per aggiornarlo subito serve il token GitHub (con permesso Actions). Altrimenti si aggiorna da solo il 1° e il 15 del mese.';
    try {
      const r = await fetch(`https://api.github.com/repos/${c.owner}/${c.repo}/actions/workflows/update.yml/dispatches`, {
        method: 'POST', headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${c.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ref: c.branch || 'main' }) });
      if (r.status === 204) return 'Catalogo: aggiornamento avviato su GitHub, pronto tra circa 5 minuti (ricarica la pagina).';
      if (r.status === 403 || r.status === 404) return 'Catalogo: il token non può avviare l’aggiornamento. Aggiungi il permesso “Actions: Read and write” al token.';
      return `Catalogo: GitHub ha risposto ${r.status}.`;
    } catch { return 'Catalogo: GitHub non raggiungibile.'; }
  }
  async function refreshPrices() {
    const btn = $('#refreshPrices'), out = $('#priceStatus'); btn.disabled = true;
    const dispatched = dispatchUpdate();
    const todo = ENTRIES.flatMap(e => mine(e.id)).filter(x => x.cid);
    let done = 0, i = 0;
    const worker = async () => {
      while (i < todo.length) {
        const x = todo[i++];
        const [src, ...rest] = x.cid.split(':'); const id = rest.join(':');
        delete priceCache[x.cid];
        const p = await priceFor({ src, id, tdx: x.tdx });
        if (p != null) { x.price = p; x.priceAt = Date.now(); }
        out.textContent = `Aggiorno i prezzi: ${++done} di ${todo.length}…`;
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    col.pricesUpdated = new Date().toISOString();
    persist(); renderAll(); renderDataDates();
    out.textContent = `Prezzi aggiornati per ${todo.length} carte. ${await dispatched}`; btn.disabled = false;
  }

  /* ---------------- GitHub sync ---------------- */
  function ghDefaults() {
    const h = location.hostname, seg = location.pathname.split('/').filter(Boolean)[0];
    return h.endsWith('.github.io') ? { owner: h.split('.')[0], repo: seg || h, branch: 'main' } : { owner: '', repo: '', branch: 'main' };
  }
  const ghCfg = () => Object.assign(ghDefaults(), store.get(LS.gh, {}));
  function initGithubFields() { const c = ghCfg(); $('#ghOwner').value = c.owner || ''; $('#ghRepo').value = c.repo || ''; $('#ghBranch').value = c.branch || 'main'; $('#ghToken').value = c.token || ''; }
  function saveGhFields() {
    const c = { owner: $('#ghOwner').value.trim(), repo: $('#ghRepo').value.trim(), branch: $('#ghBranch').value.trim() || 'main', token: $('#ghToken').value.trim() };
    store.set(LS.gh, c); return c;
  }
  const b64 = str => { const b = new TextEncoder().encode(str); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
  async function gh(path, opts = {}) {
    const c = saveGhFields();
    if (!c.owner || !c.repo) throw new Error('Indica utente e repository.');
    const r = await fetch(`https://api.github.com/repos/${c.owner}/${c.repo}/contents/${path}${opts.method ? '' : `?ref=${encodeURIComponent(c.branch)}`}`, {
      ...opts, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', ...(c.token ? { Authorization: `Bearer ${c.token}` } : {}), ...(opts.headers || {}) } });
    if (!r.ok) {
      const msg = { 401: 'Token non valido o scaduto.', 403: 'Il token non ha il permesso di scrittura su questo repository.', 404: 'Repository o file non trovato (o token senza accesso).', 409: 'Conflitto: il file è cambiato, ricarica e riprova.', 422: 'Dati rifiutati da GitHub.' }[r.status];
      throw new Error(msg || `Errore GitHub ${r.status}`);
    }
    return r.json();
  }
  async function ghSave() {
    const st = $('#ghStatus'), c = saveGhFields();
    if (!c.token) { st.textContent = 'Serve un token per salvare su GitHub.'; return; }
    $('#ghSave').disabled = true; st.textContent = 'Salvataggio in corso…';
    try {
      let sha; try { const f = await gh('data/collection.json'); sha = f.sha; try { mergePrices(col, migrate(JSON.parse(unb64(f.content)))); } catch {} } catch (e) { if (!/non trovato/.test(e.message)) throw e; }
      col.updated = new Date().toISOString();
      const n = ENTRIES.reduce((s, e) => s + mine(e.id).length, 0);
      await gh('data/collection.json', { method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: `Aggiorna collezione (${n} carte)`, content: b64(JSON.stringify(col, null, 1)), branch: c.branch, ...(sha ? { sha } : {}) }) });
      remote = structuredClone(col); dirty = false; store.del(LS.col); renderSync();
      st.textContent = 'Salvato su GitHub. Il sito pubblico si aggiorna entro un paio di minuti.'; toast('Salvato su GitHub');
    } catch (e) { st.textContent = e.message; }
    $('#ghSave').disabled = false;
  }
  async function ghPull() {
    const st = $('#ghStatus'); st.textContent = 'Scarico da GitHub…';
    try {
      const f = await gh('data/collection.json');
      col = migrate(JSON.parse(unb64(f.content))); remote = structuredClone(col); dirty = false; store.del(LS.col);
      renderAll(); st.textContent = 'Collezione ricaricata da GitHub.';
    } catch (e) { st.textContent = e.message; }
  }

  /* ---------------- export / import ---------------- */
  function download(name, text, type) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function exportCsv() {
    const head = ['Sezione', 'Pokedex #', 'Nome', 'Regione', 'Gen', 'Pagina', 'Posizione', 'Anteprima', 'Art Flag', 'Rarità', 'Lingua', 'Variante', 'Expansion', 'Year', 'Card #', 'Valore', 'Prezzo Cardmarket', 'Immagine'];
    const q = v => { v = v == null ? '' : String(v); return /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
    const num = v => v != null ? String(v).replace('.', ',') : '';
    const rows = [];
    for (const e of ENTRIES) {
      const g = GROUPS.find(x => x.id === e.group), l = mine(e.id), cv = cover(e.id);
      if (!l.length) rows.push([g.tab, e.dex, e.name, e.region, e.gen, e.page, e.pos, '', '', '', '', '', '', '', '', '', '', '']);
      for (const x of l) rows.push([g.tab, e.dex, e.name, e.region, e.gen, e.page, e.pos, x.uid === cv?.uid && !String(col.cards[e.id].cover).startsWith('sprite') ? 'TRUE' : 'FALSE', isArt(x) ? 'TRUE' : 'FALSE', x.rc, x.lang, x.variant, x.set, x.year, x.number, num(x.value), num(x.price), x.img]);
    }
    download('pokedex.csv', '﻿' + [head, ...rows].map(r => r.map(q).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
  }

  let toastT;
  function toast(msg) {
    const t = $('#toast');
    // an open <dialog> sits in the top layer and would hide the toast: show it inside the dialog instead
    const host = document.querySelector('dialog[open]') || document.body;
    if (t.parentNode !== host) host.appendChild(t);
    t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400);
  }

  /* ---------------- events ---------------- */
  $('#tabs').addEventListener('click', ev => { const b = ev.target.closest('.tab'); if (!b) return; ui.group = b.dataset.group; renderTabs(); renderContent(); syncControls(); window.scrollTo({ top: 0 }); });
  $('#content').addEventListener('click', ev => { const b = ev.target.closest('.bcard'); if (b) toggleBubi(b.dataset.key); });
  $('#content').addEventListener('click', ev => {
    const pk = ev.target.closest('[data-pocket]'); if (pk) { openPocket(pk.dataset.pocket); return; }
    const row = ev.target.closest('.drow'); if (!row) return;
    const d = doppie().find(z => z.uid === row.dataset.uid); if (!d) return;
    const act = ev.target.closest('[data-act]')?.dataset.act;
    if (act === 'plus' || act === 'minus') { d.qty = Math.max(1, (+d.qty || 1) + (act === 'plus' ? 1 : -1)); persist(); renderDoppie(); renderTabs(); }
    else if (act === 'del') { col.doppie = doppie().filter(z => z !== d); persist(); renderDoppie(); renderTabs(); toast('Tolta dalle doppie'); }
    else if (act === 'edit' || act === 'dclose') { dEdit = dEdit === d.uid || act === 'dclose' ? null : d.uid; renderDoppie(); }
    else if (act === 'open' && d.eid) openDetail(d.eid);
  });
  $('#content').addEventListener('change', ev => { const f = ev.target.closest('.d-edit'); if (f) saveDoppiaForm(f); });
  $('#content').addEventListener('click', ev => { const b = ev.target.closest('.dpocket'); if (b) openDoppia(b.dataset.duid); });
  $('#sectionHead').addEventListener('click', ev => { const b = ev.target.closest('[data-dv]'); if (b) { ui.dview = b.dataset.dv; syncControls(); renderDoppie(); } });
  $('#dsheet').addEventListener('click', ev => {
    const sh = $('#dsheet'); if (ev.target === sh) { sh.close(); return; }
    const a = ev.target.closest('[data-dsa]')?.dataset.dsa; if (!a) return;
    const d = doppie().find(z => z.uid === sh.dataset.uid); if (!d) return;
    if (a === 'plus' || a === 'minus') { d.qty = Math.max(1, (+d.qty || 1) + (a === 'plus' ? 1 : -1)); persist(); openDoppia(d.uid); refreshAfterEdit(); }
    else if (a === 'del') { col.doppie = doppie().filter(z => z !== d); persist(); sh.close(); refreshAfterEdit(); toast('Tolta dalle doppie'); }
    else if (a === 'edit') { $('#dsForm').innerHTML = doppiaForm(d); }
    else if (a === 'photoReset') { d.img = d.imgOwn ?? null; delete d.imgOwn; delete d.imgFrom; persist(); openDoppia(d.uid); refreshAfterEdit(); }
    else if (a === 'photo') { sh.close(); photoDoppia = d.uid; openDetail(d.eid); setTimeout(() => setPhotoMode(true), 150); }
  });
  $('#dsheet').addEventListener('change', ev => { const f = ev.target.closest('.d-edit'); if (f) { saveDoppiaForm(f); refreshAfterEdit(); } });
  $('#dsheet').addEventListener('click', ev => { if (ev.target.closest('[data-act="dclose"]')) openDoppia($('#dsheet').dataset.uid); });
  $('#sectionHead').addEventListener('click', ev => { const b = ev.target.closest('[data-pg]'); if (b) { pocketGen = b.dataset.pg; $('#search').value = ''; ui.q = ''; renderPocket(); } });
  $('#tapSeg').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; ui.tap = b.dataset.tap; syncControls(); renderCatalog(); });
  $('#content').addEventListener('click', ev => {
    const tb = ev.target.closest('#tSeg button'); if (tb) { tFilter = tb.dataset.t; renderTargets(); return; }
    const row = ev.target.closest('.trow'); if (!row) return;
    const t = targets().find(z => z.uid === row.dataset.uid); if (!t) return;
    const act = ev.target.closest('[data-act]')?.dataset.act;
    if (act === 'del') { col.targets = targets().filter(z => z !== t); persist(); renderTargets(); renderTabs(); toast('Tolta dai target'); }
    else if (act === 'edit' || act === 'close') { tEdit = tEdit === t.uid || act === 'close' ? null : t.uid; renderTargets(); }
    else if (act === 'swap') {
      if (!t.eid) { toast('Questo target non è collegato a un Pokémon'); return; }
      tReplace = t.uid; ui.tap = 'target'; syncControls(); openDetail(t.eid);
      setTimeout(() => $('.finder').scrollIntoView({ behavior: 'smooth', block: 'start' }), 350);
      toast('Tocca la carta che vuoi come target');
    }
    else if (act === 'open' && t.eid) openDetail(t.eid);
  });
  $('#content').addEventListener('change', ev => { const f = ev.target.closest('.t-edit'); if (f) saveTargetForm(f); });
  $('#content').addEventListener('submit', ev => { if (ev.target.closest('.t-edit')) ev.preventDefault(); });
  $('#sectionHead').addEventListener('click', async ev => {
    if (!ev.target.closest('#bubiShuffle')) return;
    shuffleBubiKeepPlace();
  });
  async function shuffleBubiKeepPlace() {
    const y = window.scrollY, box = $('#content');
    box.style.minHeight = box.offsetHeight + 'px';          // keep the page height while the new cards load
    await renderBubi(true);
    window.scrollTo(0, y);
    setTimeout(() => { box.style.minHeight = ''; }, 1500);
  }
  $('#content').addEventListener('click', ev => { if (ev.target.closest('[data-shuffle]')) shuffleBubiKeepPlace(); });
  document.addEventListener('error', ev => {
    const img = ev.target; if (!img.classList?.contains('bimg')) return;
    const key = img.closest('.bcard')?.dataset.key; const c = BUBI?.cards.find(z => bubiKey(z) === key); if (!c) return;
    badImg.add(c.sm); badImg.add(c.img);
    const next = BUBI.cards.find(z => !badImg.has(z.img) && !bubiPick.includes(bubiKey(z)));
    bubiPick = bubiPick.map(k => k === key ? (next ? bubiKey(next) : null) : k).filter(Boolean); renderBubi(false);
  }, true);
  $('#sectionHead').addEventListener('click', ev => {
    const tb = ev.target.closest('#tSeg button'); if (tb) { tFilter = tb.dataset.t; renderTargets(); }
    const mg = ev.target.closest('#missGen button'); if (mg) { missGen = mg.dataset.mg; renderMissing(); }
    if (ev.target.closest('#missPdf')) exportMissing();
  });
  $('#viewSeg').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; ui.view = b.dataset.view; syncControls(); renderContent(); });
  let qT; $('#search').addEventListener('input', ev => {
    clearTimeout(qT); qT = setTimeout(() => {
      ui.q = ev.target.value.trim();
      if (ui.q && !['missing', 'bubi', 'pocket', 'doppie'].includes(ui.group) && !ENTRIES.some(e => e.group === ui.group && matches(e))) { const hit = ENTRIES.find(matches); if (hit) { ui.group = hit.group; renderTabs(); syncControls(); } }
      renderContent();
    }, 140);
  });
  $('#content').addEventListener('click', ev => { const p = ev.target.closest('.pocket[data-id], .mrow[data-id]'); if (p) { ui.tap = 'col'; syncControls(); openDetail(p.dataset.id); } });
  $('#mineList').addEventListener('click', ev => {
    const own = ev.target.closest('.own'); if (!own) return;
    const act = ev.target.closest('[data-act]')?.dataset.act;
    if (act === 'cover') setCover(own.dataset.uid);
    else { selUid = own.dataset.uid; renderMine(); fillForm(); }
  });
  $('#removeCard').addEventListener('click', () => { if (selUid) removeCard(selUid); });
  $('#photoFrom').addEventListener('click', () => setPhotoMode(true));
  $('#photoCancel').addEventListener('click', () => setPhotoMode(false));
  $('#photoReset').addEventListener('click', () => {
    const x = mine(current.id).find(z => z.uid === selUid); if (!x) return;
    x.img = x.imgOwn ?? null; delete x.imgOwn; delete x.imgFrom;
    persist(); renderMine(); fillForm(); refreshAfterEdit(); toast('Foto originale ripristinata');
  });
  dlg.addEventListener('close', () => { setPhotoMode(false); photoDoppia = null; if (tReplace || targetQuick) { tReplace = null; targetQuick = false; ui.tap = 'col'; syncControls(); if (ui.group === 'doppie') renderDoppie(); } if (ui.group === 'missing') refreshAfterEdit(); });
  form.addEventListener('change', readForm);
  form.addEventListener('submit', ev => ev.preventDefault());
  $('#catGrid').addEventListener('click', ev => { const b = ev.target.closest('.cand'); if (b) pickCatalog(b.dataset.cid); });
  $('#catFilter').addEventListener('input', () => { catLimit = 60; renderCatalog(); });
  $('#rarityFilter').addEventListener('change', ev => { ui.rf = ev.target.value; catLimit = 60; syncControls(); renderCatalog(); });
  $('#srcSeg').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; ui.src = b.dataset.src; catLimit = 60; syncControls(); renderCatalog(); });
  $('#catMore').addEventListener('click', () => { catLimit += 60; renderCatalog(); });
  $('#addManual').addEventListener('click', addManual);
  $('#langInt').addEventListener('change', ev => { ui.langInt = ev.target.value; syncControls(); });
  $('#langJp').addEventListener('change', ev => { ui.langJp = ev.target.value; syncControls(); });
  $('#dPrev').addEventListener('click', () => step(-1));
  $('#dNext').addEventListener('click', () => step(1));
  dlg.addEventListener('keydown', ev => { if (ev.target.matches('input, select, textarea')) return; if (ev.key === 'ArrowRight') step(1); if (ev.key === 'ArrowLeft') step(-1); });
  dlg.addEventListener('click', ev => { if (ev.target === dlg) dlg.close(); });
  $('#openSettings').addEventListener('click', () => { initGithubFields(); renderDataDates(); $('#settings').showModal(); });
  $('#settings').addEventListener('click', ev => { if (ev.target === $('#settings')) $('#settings').close(); });
  ['#ghOwner', '#ghRepo', '#ghBranch', '#ghToken'].forEach(s => $(s).addEventListener('change', saveGhFields));
  $('#ghSave').addEventListener('click', ghSave);
  $('#ghPull').addEventListener('click', ghPull);
  $('#refreshPrices').addEventListener('click', refreshPrices);
  $('#exportJson').addEventListener('click', () => download('collection.json', JSON.stringify(col, null, 1), 'application/json'));
  $('#exportCsv').addEventListener('click', exportCsv);
  $('#importJson').addEventListener('change', async ev => {
    const f = ev.target.files[0]; if (!f) return;
    try { const j = JSON.parse(await f.text()); if (!j.cards) throw 0; col = migrate(j); persist(); renderAll(); toast('Collezione importata'); }
    catch { toast('File non valido: serve un collection.json esportato da qui'); }
    ev.target.value = '';
  });
  $('#resetLocal').addEventListener('click', () => {
    if (!dirty) { toast('Nessuna modifica locale da scartare'); return; }
    const b = $('#resetLocal');
    if (b.dataset.armed) { col = structuredClone(remote); dirty = false; store.del(LS.col); renderAll(); toast('Modifiche locali scartate'); delete b.dataset.armed; b.textContent = 'Scarta modifiche locali'; }
    else { b.dataset.armed = '1'; b.textContent = 'Tocca di nuovo per confermare'; setTimeout(() => { delete b.dataset.armed; b.textContent = 'Scarta modifiche locali'; }, 4000); }
  });

  // language pickers in the catalog header
  $('#langInt').innerHTML = LANGS.int.map(l => `<option${l === ui.langInt ? ' selected' : ''}>${l}</option>`).join('');
  $('#langJp').innerHTML = LANGS.jp.map(l => `<option${l === ui.langJp ? ' selected' : ''}>${l}</option>`).join('');
  $('#rarityFilter').innerHTML = RFILTERS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('');

  /* ---------------- quick add (+) ---------------- */
  const quick = $('#quick');
  function renderQuick() {
    const q = $('#qInput').value.trim().toLowerCase().replace(/^#0*/, '');
    if (!q) { $('#qList').innerHTML = '<p class="hint">Inizia a scrivere un nome o un numero del Pokédex.</p>'; return; }
    const hits = ENTRIES.filter(e => e.name.toLowerCase().includes(q) || String(e.dex) === q || (e.region || '').toLowerCase().includes(q))
      .sort((a, b) => (a.name.toLowerCase().startsWith(q) ? 0 : 1) - (b.name.toLowerCase().startsWith(q) ? 0 : 1) || a.dex - b.dex).slice(0, 30);
    $('#qList').innerHTML = hits.length ? hits.map(e => {
      const g = GROUPS.find(x => x.id === e.group), n = mine(e.id).length;
      return `<button type="button" class="q-item" data-id="${e.id}"><span class="q-spr${n ? '' : ' ghost'}">${sprite(e)}</span>
        <span class="q-txt"><b>${esc(e.name)}${e.region ? ' · ' + esc(e.region) : ''}</b><span>${dexStr(e.dex)} · ${g.tab} · Pagina ${e.page}, tasca ${e.pos}</span></span>
        <span class="q-n">${n ? n + (n > 1 ? ' carte' : ' carta') : 'Mancante'}</span></button>`;
    }).join('') : `<p class="hint">Nessun Pokémon trovato per “${esc(q)}”.</p>`;
  }
  $('#fab').addEventListener('click', () => {
    $('#qTitle').textContent = ui.group === 'target' ? 'Aggiungi un target' : ui.group === 'doppie' ? 'Aggiungi una doppia' : 'Aggiungi una carta';
    $('#qInput').value = ''; renderQuick(); quick.showModal(); setTimeout(() => $('#qInput').focus(), 50);
  });
  $('#qInput').addEventListener('input', renderQuick);
  quick.addEventListener('click', ev => {
    if (ev.target === quick) { quick.close(); return; }
    const it = ev.target.closest('.q-item'); if (!it) return;
    const e = BY_ID.get(it.dataset.id); quick.close();
    if (ui.group === 'target' || ui.group === 'doppie') {   // from Target / Doppie: what you pick goes to that list, not to your collection
      targetQuick = true; ui.tap = ui.group === 'target' ? 'target' : 'doppia'; syncControls();
    } else if (ui.group !== e.group) { ui.group = e.group; renderTabs(); renderContent(); syncControls(); }
    openDetail(e.id);
    setTimeout(() => $('.finder').scrollIntoView({ behavior: 'smooth', block: 'start' }), 350);
    toast(`${e.name}: pagina ${e.page}, tasca ${e.pos}`);
  });

  /* ---------------- personal background ---------------- */
  const BG_KEY = 'pdx.bg.v1';
  function applyBg() { let d = null; try { d = localStorage.getItem(BG_KEY); } catch {} $('#bgPhoto').style.backgroundImage = d ? `url("${d}")` : ''; document.body.classList.toggle('has-photo', !!d); }
  $('#bgFile').addEventListener('change', ev => {
    const f = ev.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      try { localStorage.setItem(BG_KEY, c.toDataURL('image/jpeg', .8)); applyBg(); toast('Sfondo aggiornato'); } catch { toast('Immagine troppo grande per questo browser'); }
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f); ev.target.value = '';
  });
  $('#bgClear').addEventListener('click', () => { try { localStorage.removeItem(BG_KEY); } catch {} applyBg(); toast('Sfondo rimosso'); });
  applyBg();

  /* ---------------- safe areas (iPhone notch / home bar) ----------------
     Measured once in the normal page and stored as --sat/--sab, because inside full-screen sheets
     iOS does not always apply env(safe-area-inset-*). In the home-screen app we never go below the status bar height. */
  function measureSafeArea() {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);
    let top = probe.getBoundingClientRect().height, bottom = parseFloat(getComputedStyle(probe).paddingBottom) || 0;
    probe.remove();
    const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    if (standalone) { top = Math.max(top, 47); bottom = Math.max(bottom, 20); }
    document.documentElement.style.setProperty('--sat', top + 'px');
    document.documentElement.style.setProperty('--sab', bottom + 'px');
    document.documentElement.classList.toggle('standalone', !!standalone);
  }
  measureSafeArea();
  // freeze the page behind an open sheet so a swipe inside the sheet never drags the page
  // the page height where a sheet was opened: re-renders behind the sheet and closing it always come back here
  const syncModal = () => {
    const open = !!document.querySelector('dialog[open]'), was = document.documentElement.classList.contains('modal-open');
    if (open && !was) openY = window.scrollY;
    document.documentElement.classList.toggle('modal-open', open);
    if (!open && was && openY != null) { const y = openY; openY = null; requestAnimationFrame(() => window.scrollTo(0, y)); }
  };
  document.querySelectorAll('dialog').forEach(d => { d.addEventListener('close', syncModal); new MutationObserver(syncModal).observe(d, { attributes: true, attributeFilter: ['open'] }); });
  (async () => {
    try {
      const mine = (document.querySelector('script[src^="app.js"]')?.getAttribute('src').match(/v=(\d+)/) || [])[1];
      const html = await fetch('./?check=' + Date.now(), { cache: 'no-store' }).then(r => r.text());
      const live = (html.match(/app\.js\?v=(\d+)/) || [])[1];
      if (mine && live && live !== mine && sessionStorage.getItem('pdx.reloaded') !== live) {
        sessionStorage.setItem('pdx.reloaded', live); location.reload();
      }
    } catch {}
  })();
  window.addEventListener('orientationchange', () => setTimeout(measureSafeArea, 300));

  /* ---------------- zoom a card ---------------- */
  const zoomDlg = $('#zoomDlg'), zoomImg = $('#zoomImg');
  let zoomSet = [], zoomAt = 0;
  function showZoom(i) {
    zoomAt = i; const z = zoomSet[i];
    zoomImg.classList.remove('big'); zoomImg.src = z.img;
    $('#zoomStrip').innerHTML = zoomSet.length > 1 ? zoomSet.map((x, k) => `<button type="button" class="zs${k === i ? ' on' : ''}" data-zi="${k}" aria-label="${esc(x.label || 'Carta ' + (k + 1))}"><img alt="" src="${esc(x.sm || x.img)}"></button>`).join('') : '';
    $('#zoomLabel').textContent = z.label || '';
    if (pocketEid) {
      const cur = pocketShown(pocketEid);
      $('#zoomUse').textContent = cur && cur.id === z.id ? '✓ Esposta nel Pokédex Pocket' : 'Mostra questa nel Pokédex Pocket';
      $('#zoomUse').disabled = !!(cur && cur.id === z.id);
    }
  }
  function openZoom(set, i = 0, chooser = false) {
    zoomSet = set; zoomDlg.classList.toggle('chooser', chooser); if (!chooser) pocketEid = null;
    showZoom(i); if (!zoomDlg.open) zoomDlg.showModal();
  }
  document.addEventListener('click', ev => {
    const z = ev.target.closest('[data-zoom]'); if (!z) return;
    ev.preventDefault(); ev.stopPropagation();
    openZoom([{ img: z.dataset.zoom }], 0);
  }, true);
  zoomImg.addEventListener('click', ev => {          // tap the card: 2x closer on that spot, tap again to go back
    ev.stopPropagation();
    if (zoomImg.classList.toggle('big')) {
      const r = zoomImg.getBoundingClientRect();
      zoomImg.style.transformOrigin = `${(ev.clientX - r.left) / r.width * 100}% ${(ev.clientY - r.top) / r.height * 100}%`;
    }
  });
  $('#zoomUse').addEventListener('click', ev => {
    ev.stopPropagation(); if (!pocketEid) return;
    col.pocketCover = col.pocketCover || {}; col.pocketCover[pocketEid] = zoomSet[zoomAt].id;
    persist(); showZoom(zoomAt); refreshAfterEdit(); toast('Carta esposta aggiornata');
  });
  $('#zoomSprite').addEventListener('click', ev => {
    ev.stopPropagation(); if (!pocketEid) return;
    col.pocketCover = col.pocketCover || {}; col.pocketCover[pocketEid] = 'sprite';
    persist(); zoomDlg.close(); refreshAfterEdit(); toast('Nel Pokédex Pocket vedrai lo sprite');
  });
  $('#zoomStrip').addEventListener('click', ev => { ev.stopPropagation(); const b = ev.target.closest('[data-zi]'); if (b) showZoom(+b.dataset.zi); });
  zoomDlg.addEventListener('click', () => zoomDlg.close());

  load().catch(err => { $('#content').innerHTML = `<p class="empty">Impossibile caricare i dati (${esc(err.message)}). Apri il sito tramite GitHub Pages o un server locale.</p>`; });
})();
