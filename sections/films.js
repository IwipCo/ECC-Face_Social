// Films & séries : API TMDB (clé gratuite, usage non commercial, attribution obligatoire)
const IMG = 'https://image.tmdb.org/t/p/';
async function call(h, path, q = {}) {
  const k = h.cfg.tmdb;
  if (!k) throw new Error('Ajoutez votre clé TMDB dans Réglages (Services).');
  const u = new URL('https://api.themoviedb.org/3' + path), o = {};
  Object.entries({ language: 'fr-FR', ...q }).forEach(([a, b]) => u.searchParams.set(a, b));
  if (k.length > 40) o.headers = { Authorization: 'Bearer ' + k }; else u.searchParams.set('api_key', k);
  const r = await fetch(u, o);
  if (!r.ok) throw new Error('TMDB : erreur ' + r.status + (r.status === 401 ? ' (clé invalide)' : ''));
  return r.json();
}
export default {
  id: 'films', icon: 'film', label: 'Films & séries', file: 'films.json', image: 'poster',
  official: i => i.vote ? i.vote + ' · TMDB' : '',
  fields: [
    { key: 'title', label: 'Titre', type: 'text', role: 'title', required: true },
    { key: 'sub', label: 'Réalisation', type: 'text', role: 'line' },
    { key: 'kind', label: 'Type et genres', type: 'tags', role: 'tags', pin: ['Film', 'Série'], suggest: ['Film', 'Série', 'Documentaire', 'Animation'] },
    { key: 'date', label: 'Sortie', type: 'date', role: 'line' },
    { key: 'link', label: 'Lien TMDB', type: 'url', role: 'link' },
    { key: 'rating', label: 'Ma note', type: 'rating', role: 'rating' },
    { key: 'note', label: 'Pourquoi vous le recommandez', type: 'textarea', role: 'note' }
  ],
  async search(q, h) {
    // Lien TMDB collé directement : ajout sans passer par la liste de résultats
    const m = q.match(/themoviedb\.org\/(movie|tv)\/(\d+)/);
    if (m) return [{ _type: m[1], _id: m[2], _label: 'Depuis le lien TMDB', _auto: true }];
    const d = await call(h, '/search/multi', { query: q });
    return d.results.filter(x => x.media_type === 'movie' || x.media_type === 'tv').slice(0, 8).map(x => ({
      _id: x.id, _type: x.media_type,
      _label: (x.title || x.name) + ' (' + ((x.release_date || x.first_air_date || '').slice(0, 4) || '?') + ') · ' + (x.media_type === 'tv' ? 'Série' : 'Film'),
      _img: x.poster_path && IMG + 'w92' + x.poster_path
    }));
  },
  async pick(r, h) {
    const d = await call(h, '/' + r._type + '/' + r._id, { append_to_response: 'credits,videos', include_video_language: 'fr,en,null' });
    const tv = r._type === 'tv', vids = (d.videos?.results || []).filter(v => v.site === 'YouTube');
    const v = vids.find(v => v.type === 'Trailer') || vids[0], n = d.number_of_seasons;
    return {
      title: d.title || d.name, kind: [tv ? 'Série' : 'Film', ...(d.genres || []).slice(0, 4).map(g => g.name)],
      sub: tv ? (d.created_by || []).map(p => p.name).join(', ') : (d.credits?.crew || []).filter(p => p.job === 'Director').map(p => p.name).join(', '),
      date: d.release_date || d.first_air_date || '', link: 'https://www.themoviedb.org/' + r._type + '/' + d.id,
      poster: d.poster_path ? IMG + 'w500' + d.poster_path : '',
      cast: (d.credits?.cast || []).slice(0, 6).map(p => p.name).join(', '),
      overview: d.overview || '', trailer: v ? 'https://www.youtube.com/watch?v=' + v.key : '',
      vote: d.vote_count ? d.vote_average.toFixed(1) + '/10 (' + d.vote_count + ' votes)' : '',
      genres: (d.genres || []).map(g => g.name).join(', '),
      runtime: tv ? (n ? n + ' saison' + (n > 1 ? 's' : '') : '') : (d.runtime ? Math.floor(d.runtime / 60) + 'h' + String(d.runtime % 60).padStart(2, '0') : '')
    };
  },
  back(i, h) {
    // Bande-annonce YouTube intégrée (mode confidentialité renforcée) ; le lien reste en secours si l'intégration est refusée
    const m = (i.trailer || '').match(/[?&]v=([\w-]{11})/);
    let player = null;
    if (m) {
      player = h.el('iframe');
      player.src = 'https://www.youtube-nocookie.com/embed/' + m[1];
      player.title = 'Bande-annonce'; player.loading = 'lazy'; player.allowFullscreen = true;
      player.allow = 'accelerometer; encrypted-media; picture-in-picture; fullscreen';
      player.referrerPolicy = 'strict-origin-when-cross-origin';
      player.style.cssText = 'width:100%;aspect-ratio:16/9;border:0;border-radius:8px;margin-top:.8rem';
    }
    return h.backFace({
      title: i.title,
      tags: h.tags(i), meta: [i.date && i.date.slice(0, 4), i.runtime].filter(Boolean).join(' · '),
      rows: [['Réalisation', i.sub], ['Avec', i.cast]],
      text: i.overview, extra: player,
      links: [['Bande-annonce sur YouTube', i.trailer], ['Fiche TMDB', i.link]],
      foot: 'Ce produit utilise l’API TMDB mais n’est ni approuvé ni certifié par TMDB.'
    });
  }
};
