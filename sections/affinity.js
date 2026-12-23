// Affinités : proximité de goûts entre personnes (participation sur activation, des deux côtés).
// Les TAGS (genres, cuisines, types) pèsent plus que les éléments eux-mêmes ; la ville n'est jamais utilisée.
const W_TAG = .7, W_ITEM = .3, W_ACT = .1, MIN_ITEMS = 2;
const NS = 'http://www.w3.org/2000/svg';
const CX = 330, CY = 330, RMIN = 95, RMAX = 262;
const radius = s => RMIN + (1 - Math.max(0, Math.min(1, s))) * (RMAX - RMIN);
let mode = 'all', sel = null;
const S = (t, a = {}, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; };

// Poids d'une personne sur un élément : partage +1, favori +1, note (n-3)/2. Un poids <= 0 est ignoré.
export function vec(X, s, email, labels) {
  const tags = new Map(), items = new Map();
  X.itemsOf(s).forEach(i => {
    let w = 0;
    if (X.isSharer(i, email)) w += 1;
    if ((i.likes || []).includes(email)) w += 1;
    const r = X.ratingsMap(s, i)[email]; if (r) w += (r - 3) / 2;
    if (w <= 0) return;
    items.set(i.id, w);
    X.tagsOf(s, i).forEach(t => { const k = X.tn(t); if (!labels.has(k)) labels.set(k, t); tags.set(k, (tags.get(k) || 0) + w); });
  });
  return { tags, items, n: items.size };
}
const cos = (a, b) => { let d = 0, na = 0, nb = 0; a.forEach((v, k) => { na += v * v; if (b.has(k)) d += v * b.get(k); }); b.forEach(v => nb += v * v); return na && nb ? d / Math.sqrt(na * nb) : 0; };
const wjac = (a, b) => { let mn = 0, mx = 0; new Set([...a.keys(), ...b.keys()]).forEach(k => { const x = a.get(k) || 0, y = b.get(k) || 0; mn += Math.min(x, y); mx += Math.max(x, y); }); return mx ? mn / mx : 0; };

export function compare(X, V, a, b, acts) {
  const per = {}, common = []; let sum = 0, wsum = 0;
  X.SEC.forEach(s => {
    const va = V[s.id][a], vb = V[s.id][b];
    va.items.forEach((_, id) => { if (vb.items.has(id)) common.push([s, id]); });
    if (va.n < MIN_ITEMS || vb.n < MIN_ITEMS) return;
    const sc = W_TAG * cos(va.tags, vb.tags) + W_ITEM * wjac(va.items, vb.items), w = Math.min(va.n, vb.n);
    per[s.id] = sc; sum += sc * w; wsum += w;
  });
  if (!wsum) return { all: null, per, common };
  const A = new Set(acts(a)), B = acts(b), inter = B.filter(t => A.has(t)).length, uni = new Set([...A, ...B]).size;
  return { all: (1 - W_ACT) * sum / wsum + W_ACT * (uni ? inter / uni : 0), per, common };
}

// « Vous avez aimé A, vous pourriez aimer C » : C partage des tags avec un élément que j'ai aimé
export function recos(X, V, labels, C) {
  const me = X.me.email, out = [], today = new Date().toISOString().slice(0, 10);
  X.SEC.forEach(s => {
    const mv = V[s.id][me], liked = X.itemsOf(s).filter(i => (mv.items.get(i.id) || 0) >= 1);
    if (!liked.length) return;
    const lt = liked.map(i => ({ i, t: new Set(X.tagsOf(s, i).map(X.tn)), w: mv.items.get(i.id) }));
    X.itemsOf(s).forEach(c => {
      if (mv.items.has(c.id) || X.ratingsMap(s, c)[me] || X.isSharer(c, me)) return;
      if (s.id === 'events' && c.date && String(c.date) < today) return;
      const ct = new Set(X.tagsOf(s, c).map(X.tn)); if (!ct.size) return;
      let best = null;
      lt.forEach(l => {
        const inter = [...ct].filter(t => l.t.has(t)); if (!inter.length) return;
        const sim = inter.length / (ct.size + l.t.size - inter.length) * (.8 + .2 * Math.min(l.w, 2));
        if (!best || sim > best.sim) best = { l, sim, inter };
      });
      if (!best) return;
      const sh = X.sharersOf(c).map(x => x.by), aff = sh.map(e => C[e]?.all).filter(v => v != null);
      const rs = Object.values(X.ratingsMap(s, c)), g = rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 0;
      const score = best.sim * (1 + .15 * Math.min(sh.length, 4)) + (aff.length ? .3 * aff.reduce((a, b) => a + b, 0) / aff.length : 0) + (g >= 4 ? .1 : 0);
      out.push({ s, c, a: best.l.i, common: best.inter.map(k => labels.get(k) || k), score });
    });
  });
  out.sort((x, y) => y.score - x.score);
  const n = {};
  return out.filter(r => (n[r.s.id] = (n[r.s.id] || 0) + 1) <= 3).slice(0, 9);
}

function layout(P, secs) {
  if (mode === 'all') {
    const w = 2 * Math.PI / secs.length, by = {};
    P.forEach(p => {
      const best = secs.reduce((m, s) => (p.per[s.id] ?? -1) > (p.per[m.id] ?? -1) ? s : m, secs[0]);
      p.sec = secs.indexOf(best); (by[p.sec] = by[p.sec] || []).push(p);
    });
    Object.values(by).forEach(L => {
      L.sort((a, b) => b.score - a.score);
      L.forEach((p, j) => { p.t = -Math.PI / 2 + (p.sec + .5) * w + (j - (L.length - 1) / 2) * Math.min(.4, w * .8 / L.length); });
    });
  } else [...P].sort((a, b) => b.score - a.score).forEach((p, j) => { p.t = -Math.PI / 2 + j * 2.399963; });
  P.forEach(p => { p.r = radius(p.score); p.br = 20 + Math.min(p.common, 6) * 1.8; });
  const place = p => { p.x = CX + p.r * Math.cos(p.t); p.y = CY + p.r * Math.sin(p.t); };
  P.forEach(place);
  for (let it = 0; it < 50; it++) for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
    const A = P[a], B = P[b], d = Math.hypot(A.x - B.x, A.y - B.y), min = A.br + B.br + 8;
    if (d < min && d > 0) {
      const sg = Math.sign(A.x * B.y - A.y * B.x) || 1, push = (min - d) / 2;
      A.t -= sg * push / A.r; B.t += sg * push / B.r; place(A); place(B);
    }
  }
}

function chart(X, P, secs, pick, tip) {
  const svg = S('svg', { viewBox: '0 0 660 660', role: 'img', 'aria-label': 'Carte des affinités : plus une personne est proche du centre, plus vos goûts sont proches' });
  [.75, .5, .25].forEach((v, k) => {
    S('circle', { class: 'ring', cx: CX, cy: CY, r: radius(v) }, svg);
    S('text', { x: CX, y: CY - radius(v) - 4, 'text-anchor': 'middle' }, svg).textContent = ['très proche', 'proche', 'éloigné'][k];
  });
  if (mode === 'all') secs.forEach((s, k) => {
    const w = 2 * Math.PI / secs.length, a = -Math.PI / 2 + k * w, am = a + w / 2;
    S('line', { class: 'spoke', x1: CX + 60 * Math.cos(a), y1: CY + 60 * Math.sin(a), x2: CX + (RMAX + 8) * Math.cos(a), y2: CY + (RMAX + 8) * Math.sin(a) }, svg);
    const g = S('g', { transform: `translate(${CX + 298 * Math.cos(am) - 10},${CY + 298 * Math.sin(am) - 10})`, stroke: 'currentColor', fill: 'none', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', style: 'color:var(--muted)' }, svg);
    g.innerHTML = (X.ICONS[s.icon] || '') + '<title>' + s.label.replace(/&/g, '&amp;') + '</title>';
  });
  const me = S('g', { class: 'me' }, svg);
  S('circle', { cx: CX, cy: CY, r: 34 }, me);
  S('text', { x: CX, y: CY + 5, 'text-anchor': 'middle' }, me).textContent = 'Vous';
  P.forEach((p, k) => {
    const name = X.nameOf(p.email), g = S('g', { class: 'bub' + (sel === p.email ? ' on' : ''), tabindex: 0, role: 'button', 'aria-label': name + ', ' + Math.round(p.score * 100) + ' %' }, svg);
    S('title', {}, g).textContent = name + ' · ' + Math.round(p.score * 100) + ' %';
    S('circle', { class: 'b', cx: p.x, cy: p.y, r: p.br, 'fill-opacity': .5 + .5 * p.score }, g);
    const src = X.avatarSrc(p.email);
    if (src) {
      S('circle', { cx: p.x, cy: p.y, r: p.br }, S('clipPath', { id: 'cp' + k }, svg));
      S('image', { href: src, x: p.x - p.br, y: p.y - p.br, width: 2 * p.br, height: 2 * p.br, 'clip-path': `url(#cp${k})`, preserveAspectRatio: 'xMidYMid slice' }, g);
    } else S('text', { x: p.x, y: p.y + 6 }, g).textContent = (name[0] || '?').toUpperCase();
    S('text', { class: 'nm', x: p.x, y: p.y + p.br + 13, 'text-anchor': 'middle' }, g).textContent = name.length > 14 ? name.slice(0, 13) + '…' : name;
    g.onclick = () => pick(p.email);
    g.addEventListener('mouseenter', () => tip.show(p, g)); g.addEventListener('mouseleave', tip.hide);
    g.addEventListener('focus', () => tip.show(p, g)); g.addEventListener('blur', tip.hide);
    g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(p.email); } };
  });
  return svg;
}

const pct = v => Math.round(v * 100) + ' %';
function bar(X, label, v) {
  const r = X.el('div', 'irow'), b = X.el('div', 'abar'), i = X.el('i');
  i.style.width = pct(v); b.append(i); r.append(X.el('b', null, label), b); return r;
}

// Ce qui rapproche deux personnes : goûts (tags) communs, éléments communs, rubriques proches, activités communes
export function why(X, V, C, labels, e, secList, nt = 4, ni = 3) {
  const me = X.me.email, tg = new Map(), ids = new Set(secList.map(s => s.id));
  secList.forEach(s => V[s.id][me].tags.forEach((w, k) => { const o = V[s.id][e].tags.get(k); if (o) tg.set(k, (tg.get(k) || 0) + Math.min(w, o)); }));
  const items = C[e].common.filter(([s]) => ids.has(s.id)).map(([s, id]) => { const i = X.itemsOf(s).find(x => x.id === id); return i ? { t: X.titleOf(s, i), s: s.label } : null; }).filter(Boolean);
  const theirs = new Set((X.profOf(e).activities || []).map(X.tn));
  return {
    tags: [...tg].sort((a, b) => b[1] - a[1]).slice(0, nt).map(([k]) => labels.get(k) || k),
    items: items.slice(0, ni), more: Math.max(0, items.length - ni),
    secs: Object.entries(C[e].per).sort((a, b) => b[1] - a[1]).map(([id, v]) => [X.SEC.find(s => s.id === id)?.label, v]),
    acts: (X.profOf(me).activities || []).filter(a => theirs.has(X.tn(a)))
  };
}

function detail(X, V, C, labels, e) {
  const c = C[e], d = X.el('div', 'pinfo'), w = why(X, V, C, labels, e, X.SEC, 8, 8);
  const h = X.el('h3', 't'), a = X.el('a', null, X.nameOf(e)); a.href = X.profileHref(e); h.append(a); d.append(h);
  if (c.all != null) d.append(bar(X, 'Affinité', c.all));
  X.SEC.forEach(s => { if (c.per[s.id] != null) d.append(bar(X, s.label, c.per[s.id])); });
  const chips = (label, list) => { const r = X.el('div', 'irow'), ch = X.el('span', 'chips'); list.forEach(t => ch.append(X.chip(t))); r.append(X.el('b', null, label), ch); d.append(r); };
  if (w.tags.length) chips('Goûts communs', w.tags);
  if (w.items.length) {
    const r = X.el('div', 'irow'), l = X.el('span');
    l.textContent = w.items.map(i => i.t + ' (' + i.s + ')').join(' · ') + (w.more ? ' · +' + w.more : '');
    r.append(X.el('b', null, 'En commun'), l); d.append(r);
  }
  if (w.acts.length) chips('Activités communes', w.acts);
  return d;
}

function recCard(X, r) {
  const me = X.me.email, li = X.el('li', 'item');
  const others = i => X.sharersOf(i).map(x => x.by).filter(b => b !== me).map(X.nameOf);
  const A = others(r.a), Cc = others(r.c);
  li.append(X.el('p', 'tag', r.s.label));
  li.append(X.el('p', null, 'Vous avez aimé « ' + X.titleOf(r.s, r.a) + ' »' + (A.length ? ', partagé par ' + A.join(', ') : '') + '.'));
  const p = X.el('p', 'sub'); p.append('Vous pourriez aimer ', X.el('strong', null, '« ' + X.titleOf(r.s, r.c) + ' »'), Cc.length ? ' (partagé par ' + Cc.join(', ') + ')' : ''); li.append(p);
  const ch = X.el('div', 'chips'); ch.append('Points communs : '); r.common.slice(0, 5).forEach(t => ch.append(X.chip(t))); li.append(ch);
  if (!r.s.noCard) { li.classList.add('click'); li.onclick = () => X.openCard(r.s, r.c); }
  return li;
}

function tooltip(X, box, V, C, labels, secs) {
  const el = X.el('div', 'atip'); el.hidden = true; box.append(el);
  const line = (k, v) => { const d = X.el('div'); d.append(X.el('b', null, k + ' : '), v); return d; };
  return {
    hide: () => { el.hidden = true; },
    show: (p, g) => {
      const list = mode === 'all' ? secs : secs.filter(s => s.id === mode), w = why(X, V, C, labels, p.email, list);
      el.replaceChildren(X.el('strong', null, X.nameOf(p.email) + ' · ' + pct(p.score)));
      if (w.tags.length) el.append(line('Goûts communs', w.tags.join(', ')));
      if (w.items.length) el.append(line('En commun', w.items.map(i => '« ' + i.t + ' »').join(', ') + (w.more ? ' (+' + w.more + ')' : '')));
      if (mode === 'all' && w.secs.length > 1) el.append(line('Plus proches en', w.secs.slice(0, 2).map(([l, v]) => l + ' ' + pct(v)).join(', ')));
      if (w.acts.length) el.append(line('Activités communes', w.acts.join(', ')));
      if (!w.tags.length && !w.items.length) el.append(X.el('div', null, 'Peu de recoupements directs : proximité due à des goûts voisins.'));
      el.append(X.el('div', 'muted', 'Cliquez pour le détail'));
      el.hidden = false;
      const b = box.getBoundingClientRect(), r = g.getBoundingClientRect(), tw = el.offsetWidth, th = el.offsetHeight;
      let x = r.left - b.left + r.width / 2 - tw / 2; x = Math.max(0, Math.min(x, b.width - tw));
      let y = r.top - b.top - th - 8; if (y < 0) y = r.bottom - b.top + 8;
      el.style.left = x + 'px'; el.style.top = y + 'px';
    }
  };
}

export function render(box, X) {
  const again = () => render(box, X), me = X.me.email;
  box.innerHTML = ''; box.className = 'aff';
  box.append(X.el('h2', 'pname', 'Affinités'));
  if (!me) { box.append(X.el('p', 'help', 'Renseignez votre profil pour utiliser les affinités.')); return; }
  box.append(X.el('p', 'sub', 'Proximité de goûts, calculée surtout à partir des types (genres, cuisines, catégories) de ce que vous partagez, aimez et notez, puis des éléments en commun. La ville n’est jamais utilisée.'));
  const secs = X.SEC, labels = new Map(), V = {};
  const peers = X.affinityPeers();
  secs.forEach(s => { V[s.id] = {}; [me, ...peers].forEach(e => V[s.id][e] = vec(X, s, e, labels)); });
  const acts = e => (X.profOf(e).activities || []).map(X.tn), C = {};

  if (!X.me.affinity) {
    const pn = X.el('div', 'pinfo'), b = X.el('button', 'primary', 'Activer mes affinités');
    pn.append(X.el('p', null, 'Fonction désactivée : vous ne voyez pas les affinités des autres et ils ne voient pas les vôtres. Les scores ne sont jamais montrés aux personnes qui n’ont pas activé l’option (aussi réglable dans Réglages).'));
    b.onclick = () => X.setAffinity(true); pn.append(b); box.append(pn);
  } else {
    peers.forEach(e => C[e] = compare(X, V, me, e, acts));
    if (mode !== 'all' && !secs.some(s => s.id === mode)) mode = 'all';
    const modes = X.el('div', 'chips');
    [['all', 'Toutes les rubriques'], ...secs.map(s => [s.id, s.label])].forEach(([k, t]) => { const b = X.chip(t, () => { mode = k; again(); }); b.setAttribute('aria-pressed', mode === k); modes.append(b); });
    box.append(modes);
    const score = e => mode === 'all' ? C[e].all : C[e].per[mode] ?? null;
    const P = peers.filter(e => score(e) != null).map(e => ({ email: e, score: score(e), per: C[e].per, common: C[e].common.length }));
    const lacking = peers.filter(e => score(e) == null);
    if (!peers.length) box.append(X.el('p', 'empty', 'Personne d’autre n’a encore activé les affinités.'));
    layout(P, secs);
    const tip = tooltip(X, box, V, C, labels, secs);
    box.append(chart(X, P, secs, e => { sel = sel === e ? null : e; again(); }, tip));
    if (sel && C[sel]) box.append(detail(X, V, C, labels, sel));
    if (P.length) {
      const ul = X.el('ul');
      [...P].sort((a, b) => b.score - a.score).forEach(p => {
        const li = X.el('li', 'arow'), nm = X.el('span', null, X.nameOf(p.email)), bb = X.el('div', 'abar'), i = X.el('i');
        i.style.width = pct(p.score); bb.append(i); li.append(X.avatarEl(p.email, 'sm'), X.el('span'), X.el('b', null, pct(p.score)));
        li.children[1].append(nm, bb); li.onclick = () => { sel = sel === p.email ? null : p.email; again(); }; ul.append(li);
      });
      box.append(ul);
    }
    if (lacking.length) box.append(X.el('p', 'help', 'Pas assez de données pour comparer' + (mode === 'all' ? '' : ' dans cette rubrique') + ' : ' + lacking.map(X.nameOf).join(', ') + ' (il faut au moins ' + MIN_ITEMS + ' éléments partagés, aimés ou notés de chaque côté).'));
  }

  const R = recos(X, V, labels, C);
  box.append(X.el('h3', 'sec', 'Idées pour vous'));
  if (!R.length) box.append(X.el('p', 'empty', 'Partagez, aimez ou notez quelques éléments pour recevoir des suggestions.'));
  else { const ul = X.el('ul'); R.forEach(r => ul.append(recCard(X, r))); box.append(ul); }
}
