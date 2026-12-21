export default {
  id: 'musique', label: 'Musique', file: 'musique.json',
  fields: [
    { key: 'title', label: 'Titre', type: 'text', role: 'title', required: true },
    { key: 'kind', label: 'Type', type: 'select', options: ['Titre', 'Album', 'Playlist', 'Podcast'], role: 'line' },
    { key: 'sub', label: 'Artiste', type: 'text', role: 'line' },
    { key: 'link', label: 'Lien d\'écoute', type: 'url', role: 'link' },
    { key: 'rating', label: 'Note', type: 'rating', role: 'rating' },
    { key: 'note', label: 'Pourquoi vous le recommandez', type: 'textarea', role: 'note' }
  ]
};