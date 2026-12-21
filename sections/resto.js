export default {
  id: 'resto', label: 'Restaurants', file: 'resto.json',
  fields: [
    { key: 'title', label: 'Nom', type: 'text', role: 'title', required: true },
    { key: 'sub', label: 'Type de cuisine', type: 'text', role: 'line' },
    { key: 'place', label: 'Adresse ou ville', type: 'text', role: 'line' },
    { key: 'link', label: 'Site ou carte', type: 'url', role: 'link' },
    { key: 'rating', label: 'Note', type: 'rating', role: 'rating' },
    { key: 'note', label: 'Plat à tester, conseils', type: 'textarea', role: 'note' }
  ]
};