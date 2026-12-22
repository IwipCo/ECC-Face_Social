// Musique : API Deezer (sans clé ; pas de CORS, donc JSONP) + lecteur Deezer intégré
const D = 'https://api.deezer.com';
export default {
  id: 'musique', icon: 'music', label: 'Musique', file: 'musique.json', image: 'cover',
  fields: [
    { key: 'title', label: 'Titre', type: 'text', role: 'title', required: true },
    { key: 'sub', label: 'Artiste', type: 'text', role: 'line' },
    { key: 'kind', label: 'Type et style', type: 'tags', role: 'tags', suggest: ['Titre', 'Album', 'Playlist', 'Podcast'] },
    { key: 'album', label: 'Album', type: 'text', role: 'line' },
    { key: 'date', label: 'Date de sortie', type: 'date', role: 'line' },
    { key: 'link', label: 'Lien Deezer', type: 'url', role: 'link' },
    { key: 'rating', label: 'Ma note', type: 'rating', role: 'rating' },
    { key: 'note', label: 'Pourquoi vous le recommandez', type: 'textarea', role: 'note' }
  ],
  async search(q, h) {
    const e = encodeURIComponent(q);
    const [t, a] = await Promise.all([h.jsonp(D + '/search?limit=6&q=' + e), h.jsonp(D + '/search/album?limit=4&q=' + e)]);
    return [
      ...(a.data || []).map(x => ({ _type: 'album', _id: x.id, _alb: x.id, _label: x.title + ' · ' + x.artist.name + ' (album)', _img: x.cover_small })),
      ...(t.data || []).map(x => ({ _type: 'track', _id: x.id, _alb: x.album.id, _t: x, _label: x.title + ' · ' + x.artist.name + ' (' + x.album.title + ')', _img: x.album.cover_small }))
    ];
  },
  async pick(r, h) {
    const al = await h.jsonp(D + '/album/' + r._alb), t = r._t;
    return {
      title: t ? t.title : al.title, kind: [t ? 'Titre' : 'Album', ...(al.genres?.data || []).slice(0, 3).map(g => g.name)], sub: al.artist?.name || '', album: al.title,
      date: al.release_date || '', genre: (al.genres?.data || []).map(g => g.name).join(', '),
      link: t ? t.link : al.link, cover: al.cover_big || al.cover_medium || '', dzType: r._type, dzId: r._id
    };
  },
  back(i, h) {
    let player = null;
    if (/^\d+$/.test(String(i.dzId)) && (i.dzType === 'track' || i.dzType === 'album')) {
      player = h.el('iframe');
      player.src = `https://widget.deezer.com/widget/${h.dark ? 'dark' : 'light'}/${i.dzType}/${i.dzId}`;
      player.title = 'Lecteur Deezer'; player.height = i.dzType === 'album' ? 300 : 150;
      player.allow = 'encrypted-media; clipboard-write'; player.loading = 'lazy';
      player.style.cssText = 'width:100%;border:0;border-radius:8px;margin-top:.8rem';
    }
    return h.backFace({
      title: i.title, tags: h.tags(i), meta: i.date && h.fmtDate(i.date),
      rows: [['Artiste', i.sub], ['Album', i.album], ['Style', i.genre]],
      extra: player, links: [['Ouvrir sur Deezer', i.link]]
    });
  }
};
