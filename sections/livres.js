export default {
  id: 'livres', label: 'Livres & BD', file: 'livres.json',
  fields: [
    { key: 'title', label: 'Titre', type: 'text', role: 'title', required: true },
    { key: 'kind', label: 'Type', type: 'select', options: ['Roman', 'BD', 'Manga', 'Essai', 'Jeunesse'], role: 'line' },
    { key: 'sub', label: 'Auteur ou autrice', type: 'text', role: 'line' },
    { key: 'link', label: 'Lien', type: 'url', role: 'link' },
    { key: 'rating', label: 'Note', type: 'rating', role: 'rating' },
    { key: 'note', label: 'Pourquoi vous le recommandez', type: 'textarea', role: 'note' }
  ]
};
