// Restaurants : recherche Nominatim (OpenStreetMap) + carte Leaflet
// Politique Nominatim : 1 requête/s pour toute l'appli, pas d'autocomplétion (la recherche ne part qu'au clic ou à Entrée).
const LC = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
const LJ = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
let last = null; // position de la carte conservée entre deux rafraîchissements
export default {
  id: 'resto', icon: 'utensils', label: 'Restaurants', file: 'resto.json',
  fields: [
    { key: 'title', label: 'Nom', type: 'text', role: 'title', required: true },
    { key: 'sub', label: 'Type de cuisine', type: 'text', role: 'line' },
    { key: 'place', label: 'Adresse', type: 'text', role: 'line' },
    { key: 'link', label: 'Site web', type: 'url', role: 'link' },
    { key: 'rating', label: 'Ma note', type: 'rating', role: 'rating' },
    { key: 'note', label: 'Plat à tester, conseils', type: 'textarea', role: 'note' }
  ],
  async search(q) {
    const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&extratags=1&limit=8&accept-language=fr&q=' + encodeURIComponent(q));
    if (!r.ok) throw new Error('Nominatim : erreur ' + r.status);
    return (await r.json()).map(p => ({ _p: p, _label: (p.name || p.display_name.split(',')[0]) + ' · ' + p.display_name.split(',').slice(1, 4).join(',').trim() }));
  },
  pick(r) {
    const p = r._p, a = p.address || {}, x = p.extratags || {};
    const street = [a.house_number, a.road].filter(Boolean).join(' '), city = a.city || a.town || a.village || a.municipality || '';
    return {
      title: p.name || p.display_name.split(',')[0],
      sub: (x.cuisine || '').replace(/_/g, ' ').split(';').join(', '),
      place: [street, [a.postcode, city].filter(Boolean).join(' ')].filter(Boolean).join(', '),
      link: x.website || x['contact:website'] || '', phone: x.phone || x['contact:phone'] || '', hours: x.opening_hours || '',
      lat: +p.lat, lon: +p.lon, osm: `https://www.openstreetmap.org/${p.osm_type}/${p.osm_id}`
    };
  },
  back: (i, h) => h.backFace({
    title: i.title, rows: [['Cuisine', i.sub], ['Adresse', i.place], ['Téléphone', i.phone], ['Horaires (OSM)', i.hours]],
    links: [['Site web', i.link], i.lat ? ['Voir sur la carte', `https://www.openstreetmap.org/?mlat=${i.lat}&mlon=${i.lon}#map=17/${i.lat}/${i.lon}`] : [], ['Fiche OpenStreetMap', i.osm]],
    foot: 'Données © contributeurs OpenStreetMap.'
  }),
  views: {
    async Carte(items, box, h) {
      const pts = items.filter(i => i.lat && i.lon), m = h.el('div', 'map');
      box.append(m);
      if (pts.length < items.length) box.append(h.el('p', 'help', (items.length - pts.length) + ' sans position : ajoutez-les via la recherche pour les voir sur la carte.'));
      await h.loadCss(LC); await h.loadScript(LJ);
      if (!m.isConnected) return;
      const map = L.map(m), g = [];
      box._cleanup = () => map.remove();
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
      pts.forEach(i => {
        const c = L.circleMarker([i.lat, i.lon], { radius: 9, color: '#fff', weight: 2, fillColor: '#d81b60', fillOpacity: .95 }).addTo(map);
        const p = h.el('div'), b = h.el('button', 'linkbtn', i.title);
        b.onclick = () => h.open(i); p.append(b, h.el('div', null, i.sub || ''), h.favBtn(i), h.shareBtn(i));
        c.bindPopup(p); g.push([i.lat, i.lon]);
      });
      if (last) map.setView(last.c, last.z);
      else g.length ? map.fitBounds(g, { padding: [30, 30], maxZoom: 15 }) : map.setView([46.6, 2.4], 5);
      map.on('moveend', () => { last = { c: map.getCenter(), z: map.getZoom() }; });
    }
  }
};
