// Événements : liste (prochains d'abord) et calendrier mensuel
let ym = null, sel = null;
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export default {
  id: 'events', icon: 'calendar', noCard: true, label: 'Événements', file: 'events.json',
  fields: [
    { key: 'title', label: 'Événement', type: 'text', role: 'title', required: true },
    { key: 'kind', label: 'Catégorie', type: 'tags', role: 'tags', suggest: ['Concert', 'Expo', 'Sport', 'Festival', 'Théâtre', 'Soirée', 'Atelier', 'Conférence'] },
    { key: 'date', label: 'Date', type: 'date', role: 'line', required: true },
    { key: 'place', label: 'Lieu', type: 'text', role: 'line' },
    { key: 'sub', label: 'Organisateur', type: 'text', role: 'line' },
    { key: 'link', label: 'Billetterie ou infos', type: 'url', role: 'link' },
    { key: 'note', label: 'Détails', type: 'textarea', role: 'note' }
  ],
  sort: (a, b) => (a.date || '9999').localeCompare(b.date || '9999'),
  views: {
    Calendrier(items, box, h) {
      const now = new Date(), today = iso(now);
      ym ??= { y: now.getFullYear(), m: now.getMonth() };
      const draw = () => {
        box.innerHTML = '';
        const first = new Date(ym.y, ym.m, 1), start = new Date(ym.y, ym.m, 1 - ((first.getDay() + 6) % 7));
        const head = h.el('div', 'calh'), prev = h.el('button', 'ghost', '‹'), next = h.el('button', 'ghost', '›');
        prev.setAttribute('aria-label', 'Mois précédent'); next.setAttribute('aria-label', 'Mois suivant');
        prev.onclick = () => { ym.m--; if (ym.m < 0) { ym.m = 11; ym.y--; } draw(); };
        next.onclick = () => { ym.m++; if (ym.m > 11) { ym.m = 0; ym.y++; } draw(); };
        head.append(prev, h.el('strong', null, first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })), next);
        const g = h.el('div', 'calg');
        ['L', 'M', 'M', 'J', 'V', 'S', 'D'].forEach(d => g.append(h.el('div', 'dow', d)));
        for (let k = 0; k < 42; k++) {
          const d = new Date(start); d.setDate(start.getDate() + k);
          const key = iso(d), c = h.el('div', 'cald' + (d.getMonth() !== ym.m ? ' other' : '') + (key === today ? ' today' : ''));
          c.append(h.el('b', null, d.getDate()));
          items.filter(i => i.date === key).forEach(i => { const r = h.el('div', 'evrow'), b = h.el('button', 'evt', i.title); b.onclick = () => { sel = i.id; draw(); }; r.append(b, h.favBtn(i, true), h.shareBtn(i, true)); c.append(r); });
          g.append(c);
        }
        box.append(head, g);
        const cur = items.find(i => i.id === sel);
        if (cur) {
          const pn = h.el('div', 'evdet');
          pn.append(h.backFace({ title: cur.title, tags: h.tags(cur), meta: cur.date && h.fmtDate(cur.date), rows: [['Lieu', cur.place], ['Organisateur', cur.sub]], text: cur.note, links: [['Billetterie ou infos', cur.link]] }));
          box.append(pn);
        }
      };
      draw();
    }
  }
};
