// Livres & BD : API Open Library (libre, sans clé)
const OL = 'https://openlibrary.org';
export default {
  id: 'livres', icon: 'book', label: 'Livres & BD', file: 'livres.json', image: 'cover',
  official: i => i.vote ? i.vote + ' · Open Library' : '',
  fields: [
    { key: 'title', label: 'Titre', type: 'text', role: 'title', required: true },
    { key: 'sub', label: 'Auteur ou autrice', type: 'text', role: 'line' },
    { key: 'kind', label: 'Type et genres', type: 'tags', role: 'tags', suggest: ['Roman', 'BD', 'Manga', 'Essai', 'Jeunesse', 'Policier', 'Science-fiction'] },
    { key: 'year', label: 'Première parution', type: 'text', role: 'line' },
    { key: 'link', label: 'Lien', type: 'url', role: 'link' },
    { key: 'rating', label: 'Ma note', type: 'rating', role: 'rating' },
    { key: 'note', label: 'Pourquoi vous le recommandez', type: 'textarea', role: 'note' }
  ],
  async search(q) {
    const r = await fetch(OL + '/search.json?limit=8&fields=key,title,author_name,first_publish_year,cover_i,subject,publisher,number_of_pages_median,ratings_average,ratings_count&q=' + encodeURIComponent(q));
    if (!r.ok) throw new Error('Open Library : erreur ' + r.status);
    return (await r.json()).docs.map(d => ({
      _d: d, _img: d.cover_i && `https://covers.openlibrary.org/b/id/${d.cover_i}-S.jpg`,
      _label: d.title + (d.author_name ? ' · ' + d.author_name[0] : '') + (d.first_publish_year ? ' (' + d.first_publish_year + ')' : '')
    }));
  },
  async pick(r) {
    const d = r._d; let summary = '';
    try { const t = (await (await fetch(OL + d.key + '.json')).json()).description; summary = typeof t === 'string' ? t : t?.value || ''; } catch {}
    const sj = d.subject || [], low = sj.join(' ').toLowerCase();
    return {
      title: d.title, sub: (d.author_name || []).slice(0, 2).join(', '),
      kind: [/manga/.test(low) ? 'Manga' : /comic|bande dessin|graphic novel/.test(low) ? 'BD' : ''].filter(Boolean),
      year: d.first_publish_year ? String(d.first_publish_year) : '', link: OL + d.key,
      cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : '',
      summary: summary.slice(0, 800), subjects: sj.slice(0, 6).join(', '),
      publisher: (d.publisher || [])[0] || '', pages: d.number_of_pages_median ? String(d.number_of_pages_median) : '',
      vote: d.ratings_average ? d.ratings_average.toFixed(1) + '/5 (' + d.ratings_count + ' notes)' : ''
    };
  },
  back: (i, h) => h.backFace({
    title: i.title, tags: h.tags(i), meta: i.year,
    rows: [['Auteur', i.sub], ['Éditeur', i.publisher], ['Pages', i.pages], ['Thèmes', i.subjects]],
    text: i.summary, links: [['Fiche Open Library', i.link]], foot: 'Données : Open Library (openlibrary.org).'
  })
};
