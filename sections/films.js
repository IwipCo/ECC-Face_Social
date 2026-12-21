export default {
  id: 'films', label: 'Films & séries', file: 'films.json',
  fields: [
    { key: 'title', label: 'Titre', type: 'text', role: 'title', required: true },
    { key: 'kind', label: 'Type', type: 'select', options: ['Film', 'Série', 'Documentaire', 'Animation'], role: 'line' },
    { key: 'sub', label: 'Réalisateur ou casting', type: 'text', role: 'line' },
    { key: 'link', label: 'Lien', type: 'url', role: 'link' },
    { key: 'rating', label: 'Note', type: 'rating', role: 'rating' },
    { key: 'note', label: 'Pourquoi vous le recommandez', type: 'textarea', role: 'note' }
  ]
};
